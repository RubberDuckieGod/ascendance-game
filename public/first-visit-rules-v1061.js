// Ascendance v10.59: named First Visit feature registry + bounded shared reducer.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ascFirstVisit1061=api})(globalThis,()=>{
'use strict';
const dep=(path,key)=>typeof module==='object'&&module.exports?require(path):globalThis[key];
const catalog=dep('./first-visit-catalog-v1061.js','ascFirstVisitCatalog1061');
const status=()=>dep('./status-rules-33627.js','ascStatusRules33627');
const enemyWorld=()=>dep('./enemy-world-v1074.js','ascEnemyWorld1074');
const healRules=()=>dep('./healing-summons-rules-33627.js','ascHealingSummonsRules33627');
const resource=()=>dep('./party-resources-v1058.js','ascPartyResources1058');
const resourceExtras=()=>dep('./party-resource-extras-v1058.js','ascPartyResourceExtras1058');
const mechanics=()=>dep('./mechanics-rules-33621.js','ascMechanicsRules33621');
const lighting=()=>dep('./lighting-loot-rules-1061.js','ascLightingLoot1061');
const towerShield=()=>dep('./tower-shield-1061.js','ascTowerShield1061');
const whetstone=()=>dep('./whetstone-rules-1061.js','ascWhetstone1061');
const scoutCompass=()=>dep('./scout-compass-1061.js','ascScoutCompass1061');
const rawPlans={"100":"s:M2,x1","101":"s:y2","102":"s:rWeakened/Vulnerable|s:gRegrouped@l","103":"s:gBraced@r|s:gShielded@l","104":"h:h2|h:x1,d2","105":"h:gEntrenched@l","106":"s:gFocused@l|s:gProtected@l","107":"s:gWard@l|s:x1,RMana Burn/Hexed","108":"s:cShaken@n,d1|s:x1,rShaken","109":"s:gCountering@l","110":"s:rScorched/Burning|s:x1,h1","111":"s:gElevated@l|s:gShielded@l","112":"h:x1,rCracked Armor|h:d1,x1","113":"s:b1,V1","114":"h:h2|h:rBurning","115":"s:N3","116":"h:gShielded@l","117":"h:u?1,x1,ZU","118":"s:rDazed|s:gFocused@l","119":"s:x1,gInspired@l|s:x1,gGuarded@l","120":"s:rBleeding/Crippled","121":"s:a1,d1|s:gFocused@l","122":"s:gShielded@l|s:gProtected@l","123":"s:q2","124":"s:x1,d1,gFocused@l","125":"h:kL125","126":"h:kL126","127":"h:kL127","128":"h:kL128","129":"h:kL129","130":"h:kL130","131":"h:kL131","132":"s:gFocused@l|s:gProtected@l","133":"h:h1|h:rBleeding","134":"h:u1,d2,x1","135":"f:d1|z:d1,x1","136":"h:X1,rSlowed/Crippled","137":"h:a1,P3","138":"h:rPoisoned/Weakened","139":"s:b1,d2,x1","140":"h:a1,G10|h:x1,G5","141":"s:rBleeding|s:gProtected@l","142":"s:T2","143":"s:gEvasive@l|s:gElevated@l","144":"h:u1,V1","145":"o:X1,d1|l:d1,x1","146":"s:gShielded@l|s:gShielded@l,t1,gGuarded@l","147":"s:rShaken/Frightened","148":"s:x2,h3","149":"h:O3","150":"h:rBlinded|h:gCamouflaged@l","151":"h:B1,h1","152":"h:x1,rVulnerable/Cracked Armor","153":"s:h2|s:b1,d1","154":"s:rSilenced/Weakened","155":"s:gFocused@l|s:gShielded@l","156":"s:gFortified@l","157":"s:u?1,ZH","158":"s:h1|o:U1,h2","159":"s:rDazed/Staggered","160":"s:d2,t1,x1","161":"s:a1,d1,oShaken|s:gProtected@l","162":"h:kL162","163":"h:kL163","164":"h:kL164","165":"h:kL165","166":"h:kL166","167":"h:kL167","168":"s:rChilled|s:gEvasive@l","169":"s:gBraced@rl|s:gFocused@l","170":"h:a1,G5|h:u1,G10","171":"h:h2|h:rChilled","172":"h:gHidden@l","173":"h:a1,YD:LT004|h:p5,rBleeding","174":"s:x1,rChilled|s:h1,gWet@r","175":"s:x1,gSteadfast@l","176":"s:n3","177":"s:p5,gWard@l|h:rWet","178":"h:a1,E2","179":"j:d1,x1|s:h1","180":"h:rBurning,gWet@r|h:x1,rCorroded","181":"s:b1,Vrand","182":"h:x1,G10|h:p5,rCracked Armor","183":"s:cSilenced@l,d1","184":"h:F1|h:G5","185":"s:cRooted@r,gProtected@l","186":"s:u1,d2,x1","187":"h:p5,rBlinded/Exposed,J1","188":"h:m2,d1,x1","189":"s:p5,rDisarmed/Cracked Armor/Corroded","190":"s:h2|s:d1,x1","191":"s:x1,gUnstoppable@l","192":"h:h2|h:h1,H1","193":"h:gElevated@l","194":"s:t1,h2","195":"h:rChilled/Wet,h1","196":"h:p5,rFrightened/Panicked|h:p5,rFrightened/Panicked,b1,d1","197":"h:X1,rKnocked Down/Grappled/Restrained","198":"s:w3","199":"h:kL199","200":"h:kL200","201":"h:kL201","202":"h:kL202","203":"h:kL203","204":"h:kL204","205":"h:kL205","206":"h:kL206","207":"h:i207","208":"s:oScorched,h2","209":"s:W1","210":"h:x1,Q2","211":"h:p5,rPoisoned/Burning,gWet@r","212":"h:a1,G10","213":"s:x1,rBleeding|s:x1,gGuarded@l","214":"s:!Blinded,cBlinded@l,eConfused/Frightened","215":"h:rShaken|s:gProtected@l","216":"s:u2,Vtop","217":"s:x1,rBlinded|s:x1,gTrue Sight@l","218":"h:F1|h:F1,p5,d1","219":"h:a1,d1|h:a1,i219","220":"h:gRegrouped@l","221":"s:a1,gElevated@l,gTrue Sight@l","222":"s:t1,gProtected@l","223":"s:rInspired,gBarrier@l","224":"s:x1,gCamouflaged@l","225":"h:rBurning/Scorched,gWet@r","226":"s:i226","227":"h:U1,rCursed/Hexed","228":"s:x1,rSlowed/Crippled,gExhausted@n","229":"s:x2,V1","230":"s:!Scorched,rBurning,gScorched@d|s:rWet","231":"s:gEvasive@l|s:rDazed","232":"h:X1,gShielded@l","233":"o:X1,d1|l:d1,x1","234":"s:u1,rSilenced|s:x1,rWeakened","235":"h:d1,x1|h:CInspired,h2|h:CInspired,d1","001":"s:d1,x1","002":"s:gFocused@l","003":"h:h1|h:d1,x1","004":"s:rBurning/Corroded,gWet@r","005":"h:I2","006":"s:K1","007":"h:x1,h2|h:x1,rBleeding","008":"s:gVenomproof@l","009":"s:gUnstoppable@l","011":"s:rFrightened|s:x1,gWard@l","012":"s:gTrue Sight@l|s:I2","014":"s:gSteadfast@l","015":"s:rBleeding|s:gProtected@l","016":"h:rBurning/Corroded,h1","017":"s:gEvasive@l","018":"h:x1,rCracked Armor/Corroded","019":"s:gBraced@r|s:x1,rMarked","020":"s:gShielded@l","021":"s:x1,gInspired@l","022":"h:rPoisoned|h:h1","023":"h:d1,x1","024":"s:x1,rHexed|s:x1,gWard@l","025":"h:d2,x2","026":"s:x1,gEmpowered@l","027":"s:gColdproof@l","028":"h:x1,rPoisoned/Weakened","030":"s:x1,rPoisoned/Bleeding","031":"h:rCorroded|h:gProtected@n","032":"s:gConsecrated@l","033":"s:gFireproof@l","034":"s:I2","036":"h:F1","037":"s:gProtected@l","039":"h:rShaken|h:gInspired@n","040":"s:gFocused@l|s:gWard@l","041":"h:K2","042":"s:x1,gGuarded@l","043":"s:b1,d1","044":"s:gEntrenched@l","045":"h:gRegrouped@n","046":"s:b1,d2,x1","048":"h:x1,RBleeding/Burning","050":"s:x1,gSteadfast@l,gProtected@l","053":"s:K1|s:rShaken","054":"h:p5,RCracked Armor/Corroded|h:p5,gShielded@n","056":"s:u1,d2,x1","057":"s:rBurning/Corroded,gWet@r","058":"h:p5,h3|h:x1,h1","059":"s:p5,gSteadfast@l|s:p5,gConsecrated@l","060":"h:a1,G10|h:x1,h2","061":"s:gElevated@l|s:gEvasive@l","062":"h:p10,h2,d1","063":"s:rSilenced|s:gBlessed@l","064":"s:x1,RMarked/Exposed|s:gBraced@r","066":"s:b1,d1|s:rShaken","076":"s:p5,rPoisoned|s:gVenomproof@l","077":"s:gWet@rl,gEvasive@rl","078":"h:p5,Z0/0/5/5/5/15","080":"s:gSteadfast@l|s:gTrue Sight@l","081":"s:gUnstoppable@l","085":"s:rFrightened/Shaken|s:gInspired@l","092":"s:rSilenced/Mana Burn|s:gConsecrated@l","094":"s:x1,rSlowed|s:gProtected@l","096":"s:gCountering@l|s:gEvasive@l","098":"s:K2","099":"s:rChilled/Frozen|s:gRegenerating@l","079":"h:a1,h2,jFrightened","082":"o:X1,d1|l:d1,x1","083":"s:gShielded@l|s:gShielded@l,x1,h1","084":"h:v2","086":"s:x1,gTrue Sight@l|s:cExposed@d,d1","087":"s:q2|s:rFrightened/Shaken","097":"h:D3","069":"s:x1,gHidden@l|s:p5,d1","013":"s:A0|s:d1,x1","070":"h:A1|h:h1","072":"s:S2","074":"j:rFrightened/Shaken|j:!Frightened,!Shaken,d1,x1","095":"h:a1,YL:LT031","047":"h:kL047","051":"h:kL051","065":"h:kL065","067":"h:kL067","068":"h:kL068","073":"h:kL073","075":"h:kL075","088":"h:kL088","089":"h:kL089","091":"h:kL091","093":"h:kL093","010":"h:i010","029":"h:gProtected@n","035":"h:i035","038":"s:gSurefooted@n","049":"h:I3","052":"s:i052","055":"h:i055","071":"h:i071","090":"h:b1,h2|h:gShielded@n"};
const plans=Object.fromEntries(Object.entries(rawPlans).map(([id,raw])=>['L'+id,raw.split('|').map(s=>({target:s[0],steps:s.slice(2).split(',')}))]));
const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
const merchant=()=>dep('./merchant-terrain-rules-33627.js','ascMerchantTerrainRules33627');
const crafting=()=>dep('./downtime-rules-33622.js','ascDowntimeRules33622');
const enhancedEquipment=row=>dep('./equipment-instances-1061.js','ascEquipmentInstances1061')?.isMarked(row);
const encounterRules=()=>dep('./encounter-deck-rules-33624.js','ascEncounterDeckRules33624');
const encounterEffects=()=>dep('./encounter-effects-v1070.js','ascEncounterEffects1070');
const materialStock=()=>dep('./masterworks-downtime-rules-1061.js','ascMasterworksDowntime1061');
const equipmentStock=()=>dep('./equipment-instances-1061.js','ascEquipmentInstances1061');
const HUBS=new Set(['L051','L088','L125','L162','L199']);
const factions={L067:'crownWatch',L068:'archiveSeven',L073:'crownWatch',L075:'lanternConsortium',L088:'forgeCouncil',L089:'forgeCouncil',L091:'deepdelver',L093:'stoneSinger',L126:'eldergroveCircle',L127:'lanternApothecary',L128:'rootwardens',L129:'spiritCourt',L130:'eldergroveCircle',L163:'ashenportAdmiralty',L164:'tidewardens',L165:'freewake',L166:'beaconOrder',L200:'sunspireConcord',L202:'duneWardens',L203:'glasswrights',L204:'firstDawn',L206:'duneWardens'};
const crisisSites={c4SavedSites:['L126','L127','L129','L130'],c5SavedSites:['L163','L164','L165','L166'],c6SavedSites:['L200','L202','L203','L204']};
const instance=g=>String(g?.campaign?.instanceId32537||'legacy');
const siteKey=(g,h,rec)=>catalog[rec?.id]?.campaign&&!rec.deferred&&g.campaign?.downtime&&rec.key==='0,0'?'0,0':keyOf(g,h);
const siteHere=(g,rec)=>(g.partyHeroes||[]).filter(h=>live(g,h)&&siteKey(g,h,rec)===rec.key);
const facilityOK=(g,rec)=>{const t=g.tiles?.[rec.key],c=g.campaign||{};return !!t&&!t.damaged&&!t.destroyed&&!t.locked&&!t.sealed&&t.functional!==false&&!t.servicesSuspended&&c.facilityChanges?.[rec.id]?.disabledAll!==true&&c.c3SavedFacilities?.[rec.id]!==false&&!c.damagedSites?.includes?.(rec.id)&&!c.disabledServices?.includes?.(rec.id)};
function gateNeeded(t){return t?.id==='L029'&&!t.passageCleared1063&&!t.passageCleared||t?.id==='L049'&&!t.gatewayActivated1063&&!t.gatewayActivated}
function gateOptions(g,h,env={}){const k=keyOf(g,h),t=g.tiles?.[k],b=status().body(g,h);if(!t||!gateNeeded(t)||terminal(g)||!live(g,h)||!clear(t)||status().actionError(b)||Number(b.actions||0)-Number(b.attackOnlyActions||0)<1||env.requireActive&&env.turnHero!==h)return [];
 if(t.id==='L049'&&g.campaign?.currentQuest==='Q003')return [];
 return [{id:t.id,label:t.id==='L029'?'Clear Blocked Passage — 1 Action':'Activate Dormant Gateway — 1 Action'}]}
function gateInteract(g,h,id,env){if(!gateOptions(g,h,env).some(x=>x.id===id))return {error:'The gate interaction is not currently legal.'};const t=g.tiles[keyOf(g,h)],b=status().body(g,h);b.actions--;if(id==='L029'){t.passageCleared1063=true;t.passageCleared=true}else{t.gatewayActivated1063=true;t.gatewayActivated=true}log(g,'FIRST VISIT: '+(id==='L029'?'Blocked Passage cleared.':'Dormant Gateway activated.'));return {resolved:true,gate:true}}
function availableMove(g,h,key,mode,env={}){
 const ordinary=['052','207','219'].includes(mode);
 if(ordinary&&mechanics()?.freeMoveAllowed(g,h)===false)return null;
 const b=status().body(g,h),from=g.tiles?.[keyOf(g,h)],to=g.tiles?.[key];if(!live(g,h)||!from||!to||!legalNeighbor(g,h,key)||!clear(from)||status().movementError(b)||status().has(b,'Suppressed')||enemyWorld()?.movementEnded(g,h)||b.movementEndedRound===g.round||b.locationMovementEndedRound===g.round||b.partyMoveBlocked1058?.round===g.round||from.id==='L029'&&gateNeeded(from)||from.id==='L008'||from.c34Choked||from.c56Crushed||to.c56Crushed||from.movementBlocked||to.movementBlocked)return null;
 if(mode==='052'&&!/\bRoad\b/i.test([to.terrain,to.type,...(to.traits||[])].join(' ')))return null;
 if(mode==='207'&&!to.visited)return null;
 const difficult=from.id==='L038'||(from.traits||[]).includes('Difficult Terrain')||from.difficultTerrain||from.rubble1058;
 let terrain=mode==='rope'?0:Number(!!difficult&&!b.difficultPrepared),cost=terrain,ignore=null;
 const highway=from.id==='L052'&&from.royalHighwayRound1063!==g.round;
 const turnHero=env.turnHero??g.roomAuthority3300?.turnHero??g.activeHero??h;
 if(mode!=='rope'){
  cost+=Math.max(0,Number(b.nextMoveExtraAction||b.nextMoveExtraActions||0));
  if(cost>0&&merchant()?.terrainFree?.(g,h,from,false))ignore='terrain';
  else if(cost>0&&highway)ignore='road';
  if(ignore){cost--;terrain=Math.max(0,terrain-1)}
 }
 const moveActions=ordinary?1+terrain:0;
 if(ordinary){
  const bulky=towerShield()?.cost(g,h,turnHero)||0;
  if(bulky&&highway&&!ignore)ignore='road';
  else cost+=bulky;
  if(status().heavyMoveError?.(g,h,moveActions,turnHero))return null;
 }
 const encounters=typeof module==='object'&&module.exports?require('./encounter-effects-v1070.js'):globalThis.ascEncounterEffects1070;
 const arrows=encounters?.arrowsMove(g,keyOf(g,h),key,{roadUsed:ignore==='road'});
 cost+=arrows?.cost||0;if(Number(b.actions||0)-Number(b.attackOnlyActions||0)<cost)return null;
 return {hero:h,to:key,from:keyOf(g,h),cost,ignore,mode,moveActions,turnHero,...(arrows?{arrows}:{})};
}
function moveChoices(g,h,rec,mode,env){const choices=[];if(mode==='219'){for(const who of adjacentHeroes(g,h,rec)){const m=availableMove(g,who,rec.key,mode,env);if(m)choices.push({...m,label:who+' moves here'+(m.cost?' (pays '+m.cost+' extra '+(m.cost===1?'Action':'Actions')+')':'')})}}else for(const dest of healRules().neighbors(g,h)){const m=availableMove(g,h,dest.key,mode,env);if(m)choices.push({...m,label:'Move to '+(dest.t.name||dest.key)+(m.cost?' — '+m.cost+' additional '+(m.cost===1?'Action':'Actions'):'')})}return choices}
function performMove(g,rec,m,env){const next=availableMove(g,m.hero,m.to,m.mode,env);if(!next)return {error:'The Move is no longer legal.'};const b=status().body(g,m.hero),p=status().position(g,m.hero),from=g.tiles[next.from];b.actions-=next.cost;if(next.ignore==='terrain')merchant().terrainFree(g,m.hero,from,true);if(next.ignore==='road')from.royalHighwayRound1063=g.round;if(next.mode!=='rope'){delete b.nextMoveExtraAction;delete b.nextMoveExtraActions}b.difficultPrepared=false;if(next.moveActions){towerShield()?.record(g,m.hero,next.turnHero);status().recordMoveActions?.(g,m.hero,next.moveActions,next.turnHero)}const [x,y]=next.to.split(',').map(Number);p.x=x;p.y=y;const encounters=typeof module==='object'&&module.exports?require('./encounter-effects-v1070.js'):globalThis.ascEncounterEffects1070;encounters?.settleArrowsMove(g,m.hero,next.from,next.to,next.arrows);rec.outcome={...(rec.outcome||{}),fvMove:{hero:m.hero,from:next.from,to:next.to}};return {resolved:true}}
const stableCard=(c,i)=>String(c?.uid||c?.id||cardLabel(c))+':'+i;
function eligibleStatus(g,h,n){const b=status().body(g,h),m=b?.statusDurations33628?.[n];if(status().definitions.byName[n]?.Type!=='Beneficial'||!flag(b,n))return false;
 const sources=m?.sources||[m||{}];if(sources.some(s=>/equipment|^EQ\d/i.test(String(s?.source||s?.sourceToken||'')))||b.equipmentGrantedStatuses?.includes?.(n)||b.equipmentStatuses?.includes?.(n))return false;
 // A legacy untagged Status that is also explicitly granted by currently equipped gear is not safe to spend.
 if(!m?.sources?.length&&Object.values(g.equipped?.[h]||{}).flat().some(id=>(EQUIPMENT_STATUS_GRANTS[id]||[]).includes(n)))return false;return true}
function isBroken(r){return !!(r?.broken||r?.status==='Broken'||r?.conditions?.some(c=>status().name(c)==='Broken')||r?.statuses?.some(c=>status().name(c)==='Broken'))}
function repairRow(r){delete r.broken;if(r.status==='Broken')delete r.status;if(Array.isArray(r.conditions))r.conditions=r.conditions.filter(c=>status().name(c)!=='Broken');if(Array.isArray(r.statuses))r.statuses=r.statuses.filter(c=>status().name(c)!=='Broken')}
function canHeal(g,h){const b=status().body(g,h);return live(g,h)&&Number(b.hp)<status().maxHp(g,h)&&!b.noHealUntilTurnEnd&&b.noHealUntilRound!==g.round}
function consumableChoices(g,rec,h,env){const out=[],b=status().body(g,h),inventory=cards(g.inventory?.[h]).filter(r=>r.kind==='loot'&&r.qty>0&&!r.quest&&!r.bound),add=(id,target,label,extra={})=>out.push({key:id+':'+String(target)+':'+String(extra.enemyIndex??extra.to??extra.lighting?.choiceId??''),label:commonDef(id).name+' — '+label,type:'consume',id,target,...extra});
 for(const id of [...new Set(inventory.map(r=>r.id))]){const def=commonDef(id);if(!def?.consumable)continue;
 if(['LT001','LT002'].includes(id)&&canHeal(g,h))add(id,h,'Recover '+(id==='LT001'?2:4)+' Health');
 if(['LT004','LT005','LT006'].includes(id)){const n={LT004:'Bleeding',LT005:'Poisoned',LT006:'Burning'}[id];for(const who of here(g,rec.key))if(flag(status().body(g,who),n))add(id,who,'Remove '+n+' from '+who,{status:n})}
 if(id==='LT013'&&(canHeal(g,h)||flag(b,'Bleeding')))add(id,h,'Recover 1 Health and remove Bleeding');
 if(id==='LT015'&&status().smokeTurn?.(g))add(id,h,'Smoke at this Location until end of turn');
 if(id==='LT019'){const keys=[rec.key,...healRules().neighbors(g,h).map(x=>x.key).filter(k=>legalNeighbor(g,h,k))];for(const k of keys)cards(g.tiles?.[k]?.enemies).forEach((en,i)=>{if(Number(en.hp)>0)add(id,k,'Deal 2 damage to '+(en.name||en.id),{enemyIndex:i,enemyId:en.roomEnemyId3301||en.uid||en.id||String(i)})})}
 if(id==='LT021')add(id,h,'Place a Caltrops token');
  if(id==='LT023'||id==='LT024')for(const row of inventory.filter(r=>r.id===id)){
   const offer=lighting()?.options(g,h,row.key,{firstVisit:true});
   for(const option of offer?.options||[])add(id,row.key,option.label,{lighting:{itemKey:row.key,choiceId:option.id}});
  }
 if(id==='LT025')for(const m of moveChoices(g,h,rec,'rope',env))add(id,m.hero,m.label,{to:m.to,move:m});
 if(id==='LT028'){
  const quote=whetstone()?.options(g,h,undefined,{firstVisit:true});
  if(quote&&!quote.error)add(id,h,`Sharpen ${quote.weaponName} for the next Attack this turn`,{weaponId:quote.weaponId});
 }
 // Rations are not an independent immediate use: the printed trigger is Rest.
 }return out}
function ordinaryChoices(g,rec,h,env={}){const b=status().body(g,h),zz=z(g,h)||{},out=[],id=rec.id,add=(key,label,extra={})=>out.push({key,label,...extra});
 if(id==='L010'||id==='L071')return consumableChoices(g,rec,h,env);
 if(id==='L035'&&facilityOK(g,rec))for(const [ri,r]of cards(g.inventory?.[h]).entries()){const d=r.kind==='equipment'&&commonDef(r.id,'equipment');if(!d||!isBroken(r)||r.quest)continue;cards(zz.hand).forEach((c,i)=>add('repair:'+r.id+':'+ri+':'+stableCard(c,i),'Repair '+d.name+'; discard '+cardLabel(c),{type:'repair',row:ri,item:r.id,card:i}))}
 if(['L052','L207','L219'].includes(id))for(const m of moveChoices(g,h,rec,id.slice(1),env))add('move:'+m.hero+':'+m.to,m.label,{type:'move',move:m});
 if(id==='L055'){if(canHeal(g,h))add('heal','Recover 2 Health',{type:'coach'});if(flag(b,'Bleeding'))for(const who of here(g,rec.key).filter(x=>x!==h))cards(z(g,who)?.hand).forEach((c,i)=>add('coach:'+who+':'+stableCard(c,i),'Recover 2; '+who+' discards '+cardLabel(c)+' to remove Bleeding',{type:'coach',payer:who,card:i}))}
 if(id==='L226'&&drawCount(g,h)>0)for(const n of status().conditions(b).map(status().name).filter(n=>eligibleStatus(g,h,n)))add('status:'+n,'Remove '+n+'; draw 1 Hero card',{type:'status',status:n});
 return out
}
function discardHand(g,h,i){const q=z(g,h);if(!q||!q.hand?.[i])return false;q.discard.push(q.hand.splice(i,1)[0]);return true}
function applyOrdinary(g,rec,h,q,env){const b=status().body(g,h),t=g.tiles?.[rec.key],recover=(who,n)=>healRules().heal(g,who,n,{random:env.random},rec.owner||h);
 if(q.type==='repair'){const row=g.inventory[h][q.row];if(row?.id!==q.item||!isBroken(row)||!discardHand(g,h,q.card))return {error:'The repair is no longer available.'};repairRow(row)}
 else if(q.type==='coach'){if(q.payer){if(!discardHand(g,q.payer,q.card))return {error:'The other Hero’s hand changed.'};status().remove(b,'Bleeding')}recover(h,2)}
 else if(q.type==='status'){if(!eligibleStatus(g,h,q.status))return {error:'Status cannot pay this cost.'};status().remove(b,q.status);healRules().draw(g,h,1,{random:env.random})}
 else if(q.type==='move'){if(rec.id==='L219'){if(status().actionError(b)||Number(b.actions||0)-Number(b.attackOnlyActions||0)<1||env.requireActive&&env.turnHero!==h)return {error:'This option requires one general Action on your turn.'};b.actions--}const r=performMove(g,rec,q.move,env);if(r.error)return r}
 else if(q.type==='consume'){
  const n=q.id;if(n==='LT015'&&!status().smokeTurn?.(g))return {error:'The current Hero turn has ended.'};
  if(n==='LT021'){
   const result=mechanics().placeBoardLoot1061(g,h,n,undefined,{firstVisit:true});
   if(result.error)return result;
   if(rec.id==='L071')recover(h,1);
   return {resolved:true};
  }
  if(n==='LT028'){
   const result=whetstone().use(g,h,{weaponId:q.weaponId??g.equipped?.[h]?.Weapon},{firstVisit:true});
   if(result.error)return result;
   if(rec.id==='L071')recover(h,1);
   return {resolved:true};
  }
  if(q.lighting){
   const result=lighting().use(g,h,q.lighting,{firstVisit:true});
   if(result.error)return result;
   if(result.enemyChanged1074)rec.outcome={...rec.outcome,enemyChanged1074:true};
   if(rec.id==='L071')recover(h,1);
   return {resolved:true};
  }
  if(!removeLoot(g,h,n))return {error:'Consumable no longer owned.'};
  if(n==='LT001'||n==='LT002')recover(h,n==='LT001'?2:4);
  else if(q.status)status().remove(status().body(g,q.target),q.status);
  else if(n==='LT013'){recover(h,1);status().remove(b,'Bleeding')}
  else if(n==='LT015')status().placeSmoke(g,t);
  else if(n==='LT019'){const dest=g.tiles[q.target],en=dest?.enemies?.[q.enemyIndex];if(!en||Number(en.hp)<=0||String(en.roomEnemyId3301||en.uid||en.id||q.enemyIndex)!==String(q.enemyId))return {error:'Enemy target changed.'};const hpBefore=Number(en.hp),eid=en.roomEnemyId3301||en.uid||en.id;status().damage(en,2,{damageType:'physical'});const hpAfter=Number(en.hp),killed=hpAfter<=0;if(killed){dest.enemies.splice(q.enemyIndex,1);g.heroKills3259??={};g.heroKills3259[h]=Number(g.heroKills3259[h]||0)+1;if(h==='Aldric')g.kills=Number(g.kills||0)+1;const benefit=status().killEffects(b,{round:g.round,token:status().activationToken(g,h)});if(benefit.heal)recover(h,benefit.heal)}rec.outcome={...(rec.outcome||{}),fvDamage:[{enemyId:eid,hpBefore,hpAfter,tileBefore:q.target,tileAfter:q.target,removed:killed}]}}
  else if(n==='LT025'){const r=performMove(g,rec,q.move,env);if(r.error)return r}
  (g.lootDiscard??=[]).push(n);if(rec.id==='L071')recover(h,1)
 }
 return {resolved:true}
}

function campaignState(g,create=true){if(g.firstVisitCampaign1063?.instance===instance(g))return g.firstVisitCampaign1063;if(!create)return null;return g.firstVisitCampaign1063={instance:instance(g),used:{},deferred:{},returns:{}}}
function sacredForgeDiscovered(g){return !!g&&campaignState(g,false)?.sacredForge===true}
function rememberSacredForge(g,key){
 const tile=g?.tiles?.[key];
 if(!g?.campaign||tile?.id!=='L107'||tile.revealed===false||tile.unrevealed||tile.faceDown||sacredForgeDiscovered(g))return false;
 campaignState(g).sacredForge=true;
 return true;
}
function campaignUsed(g,id){return !!campaignState(g,false)?.used?.[id]}
function markUsed(g,rec){if(catalog[rec.id]?.campaign&&!rec.deferred){const st=campaignState(g);st.used[rec.id]={hero:rec.target||rec.owner||rec.hero,quest:g.campaign?.currentQuest,day:g.campaign?.day,declined:!!rec.declined}}}
function serviceSiteOpen(g,rec){const t=g.tiles?.[rec.key],c=g.campaign||{},id=rec.id;if(!t||t.id!==id||!clear(t)||c.campaignEnded||t.locked||t.sealed||t.serviceDisabled||t.servicesSuspended||t.servicesAvailable===false||t.damaged||t.destroyed||t.functional===false||c.servicesSuspended===true||c.serviceAccess?.[id]===false||c.facilityChanges?.[id]?.disabledAll)return false;
 if(c.disabledServices?.includes?.(id)||c.damagedSites?.includes?.(id)||c.destroyedSites?.includes?.(id))return false;
 if(HUBS.has(id)&&!c.downtime&&t.hubServicesAvailable!==true&&c.hubServicesAvailable!==true&&c.serviceAccess?.[id]!==true)return false;
 const faction=factions[id],score=Number(c.factionReputation3342?.[faction]||0);
 if(faction&&score<=-3||id==='L129'&&score<1)return false;
 if(c.tradeDisabled===true||c.commercePermitted===false||t.tradeDisabled===true||t.commercePermitted===false){if(['L047','L065','L073','L075','L089','L093','L127','L130','L131','L164','L165','L166','L167','L201','L202','L205'].includes(id))return false}
 if(id==='L073'&&score<1&&t.tradingPermitted!==true&&c.serviceAccess?.[id]!==true)return false;
 for(const [field,ids] of Object.entries(crisisSites))if(ids.includes(id)&&Array.isArray(c[field])&&!c[field].includes(id))return false;
 if(['L089','L090','L093'].includes(id)&&c.c3SavedFacilities?.[id]===false)return false;
 if(id==='L047'&&(!merchant()?.access(g,rec.hero||here(g,rec.key)[0])||c.currentQuest==='Q001'&&t.tradingPermitted===false))return false;
 return true
}
function serviceAvailable(g,rec){
 return !(['L088','L129'].includes(rec.id)&&g.campaign?.downtime!==true)&&serviceSiteOpen(g,rec);
}
const commonDef=(id,kind='loot')=>{const d=merchant()?.definition(id,kind);return d?.rarity==='Common'&&!d.quest?d:null};
const listed=d=>Number(String(d?.value??0).match(/\d+/)?.[0]||0);
function stockArrays(g,rec,kind){const t=g.tiles?.[rec.key],site=g.campaign?.merchantStock?.[rec.id]??g.merchantStock?.[rec.id]??t?.merchantStock;const explicit=Array.isArray(site)?site:Array.isArray(site?.[kind])?site[kind]:null;
 if(explicit)return [explicit];
 const active=g.activeMerchant;if(active?.locationKey===rec.key&&active.closed)return [];
 if(active?.locationKey===rec.key&&Array.isArray(active.stock))return [active.stock];
 const ret=campaignState(g,false)?.returns?.[rec.id]?.[kind],supply=kind==='equipment'?g.equipmentDecks?.Common:g.lootDeck;
 return [ret,supply].filter(Array.isArray)
}
function stocked(g,rec,kind){return [...new Set(stockArrays(g,rec,kind).flatMap(a=>a.filter(x=>(typeof x==='string'||Number(x?.qty??1)>0&&!x?.sealed&&!x?.scripted&&!x?.fixed)).map(lootId)))].filter(id=>commonDef(id,kind))}
function takeStock(g,rec,kind,id){for(const arr of stockArrays(g,rec,kind)){const i=arr.findIndex(x=>lootId(x)===id&&(typeof x==='string'||Number(x.qty??1)>0&&!x?.sealed&&!x?.scripted&&!x?.fixed));if(i<0)continue;const x=arr[i];if(typeof x==='object'&&Number(x.qty)>1)x.qty--;else arr.splice(i,1);return true}return false}
function returnStock(g,rec,kind,id){const t=g.tiles?.[rec.key],site=g.campaign?.merchantStock?.[rec.id]??g.merchantStock?.[rec.id]??t?.merchantStock;
 const explicit=Array.isArray(site)?site:Array.isArray(site?.[kind])?site[kind]:null;if(explicit){explicit.push(id);return}
 if(g.activeMerchant?.locationKey===rec.key&&Array.isArray(g.activeMerchant.stock)){g.activeMerchant.stock.push(id);return}
 const rows=campaignState(g).returns[rec.id]??={loot:[],equipment:[]};rows[kind].push(id)
}
function eqCount(g,h,id){return cards(g.inventory?.[h]).filter(x=>x.kind==='equipment'&&x.id===id).reduce((n,x)=>n+Number(x.qty||0),0)+Object.values(g.equipped?.[h]||{}).flat().filter(x=>x===id).length}
function canTake(g,h,id,kind){return kind==='loot'?canCarry(g,h,id):!!commonDef(id,kind)&&eqCount(g,h,id)===0}
function addKind(g,h,id,kind){if(kind==='loot')return addLoot(g,h,id);if(!canTake(g,h,id,kind))return false;g.inventory??={};(g.inventory[h]??=[]).push({key:'equipment:'+id,kind,id,qty:1});return true}
function removeKind(g,h,id,kind){if(kind==='loot')return removeLoot(g,h,id);const rows=cards(g.inventory?.[h]),i=rows.findIndex(x=>x.kind===kind&&x.id===id&&x.qty>0&&!enhancedEquipment(x)&&!x.broken&&!x.quest&&!x.cursed&&!x.bound);if(i<0)return false;if(--rows[i].qty===0)rows.splice(i,1);return true}
function priceFor(g,rec,h,id,kind,off,min){const d=commonDef(id,kind),c=g.campaign||{};let cost=listed(d),marks=[];
 const key=[c.activeEvent||'NONE',c.day||0,c.currentQuest||'NONE',c.history?.length||0].join(':'),used=c.repPerks3360?.downtime?.[key]||{},scores=c.factionReputation3342||{};
 if(c.downtime){for(const [yes,mark]of [[Number(g.reputation||0)>=1,'generalFriendlyBuy'],[Number(scores.freewake||0)>=1&&Number(rec.id.slice(1))>=162&&Number(rec.id.slice(1))<=167,'freewakeFriendlyBuy'],[Number(scores.sunspireConcord||0)>=1&&Number(rec.id.slice(1))>=199,'concordFriendlyService'],[Number(scores.lanternApothecary||0)>=1&&Number(rec.id.slice(1))>=125&&Number(rec.id.slice(1))<=131&&d?.consumable,'lanternFriendlyBuy']])if(yes&&!used[mark]){cost=Math.max(0,cost-5);marks.push(mark)}}
 const active=merchant()?.offer(g,h);let travelMark=null;if(active?.freeItem&&!active.freeUsed&&kind==='loot'){cost=0;travelMark='freeUsed'}else if(active?.discount>0&&!active.discountUsed){cost=Math.max(0,cost-active.discount);travelMark='discountUsed'}
 return {price:Math.max(min,cost-off),marks,key,travelMark}
}
function applyPriceMarks(g,h,q){if(q.marks?.length){const p=g.campaign.repPerks3360??={quest:{},event:{},downtime:{}};p.downtime??={};const used=p.downtime[q.key]??={};for(const m of q.marks)used[m]=true}const active=merchant()?.offer(g,h);if(active){if(q.travelMark)active[q.travelMark]=true;if(active.onePurchase)active.closed=true}}
function serviceChoices(g,rec,h){if(!serviceAvailable(g,rec)||!live(g,h)||siteKey(g,h,rec)!==rec.key||campaignUsed(g,rec.id))return [];
 const out=[],gold=Number(g.gold||0),id=rec.id,b=status().body(g,h),st=stocked(g,rec,'loot'),eq=stocked(g,rec,'equipment'),add=(key,label,extra={})=>out.push({key,label,...extra}),can=(x,k='loot')=>stocked(g,rec,k).includes(x)&&canTake(g,h,x,k);
 const buy=(x,k,price)=>{const q=typeof price==='number'?{price}:price;if(can(x,k)&&gold>=q.price)add('buy:'+k+':'+x,'Take '+merchant().definition(x,k).name+' — '+q.price+' Gold',{type:'buy',id:x,kind:k,...q})};
 const sell=(x,price)=>{if(countItem(g,h,x)>0&&commonDef(x)&&!cards(g.inventory?.[h]).find(r=>r.id===x&&(r.quest||r.bound||r.cursed)))add('sell:'+x,'Sell '+commonDef(x).name+' for '+price+' Gold',{type:'sell',id:x,kind:'loot',price})};
 const exchange=(x,y,kind='loot')=>{const owned=cards(g.inventory?.[h]).some(r=>r.id===x&&r.kind===kind&&r.qty>0&&!enhancedEquipment(r)&&!r.broken&&!r.cursed&&!r.bound&&!r.quest);if(x!==y&&owned&&can(y,kind))add('exchange:'+kind+':'+x+':'+y,'Exchange '+commonDef(x,kind).name+' for '+commonDef(y,kind).name,{type:'exchange',give:x,id:y,kind})};
 const defer=(who=h)=>add('defer','Record benefit for the immediately next Quest',{type:'defer',hero:who});
 const grantGold=n=>add('gold','Gain '+n+' Party Gold',{type:'gold',amount:n});
 const cleanse=(names,cost,all=false)=>{const have=names.filter(x=>flag(b,x));if(gold<cost||!have.length)return;if(all)add('cleanse:all','Remove '+have.join(' and ')+' — '+cost+' Gold',{type:'cleanse',statuses:have,price:cost});else for(const x of have)add('cleanse:'+x,'Remove '+x+' — '+cost+' Gold',{type:'cleanse',statuses:[x],price:cost})};
 switch(id){
 case'L047':for(const r of cards(g.inventory?.[h])){const d=r.kind==='loot'&&commonDef(r.id);if(d?.consumable)for(const y of st){const q=commonDef(y);if(q.consumable&&listed(q)<=listed(d))exchange(r.id,y)}}break;
 case'L051':case'L125':case'L200':grantGold(10);break;
 case'L065':for(const x of st.filter(x=>commonDef(x).consumable))buy(x,'loot',priceFor(g,rec,h,x,'loot',5,5));break;
 case'L067':case'L166':case'L199':buy('LT004','loot',0);break;
 case'L068':case'L128':case'L163':defer();break;
 case'L073':for(const x of eq.filter(x=>commonDef(x,'equipment').slot==='Armor'))buy(x,'equipment',priceFor(g,rec,h,x,'equipment',10,5));break;
 case'L075':sell('LT038',10);sell('LT031',5);break;
 case'L088':case'L129':for(const q of crafting()?.firstVisitRecipes?.(g,h,id)||[]){
  if(q.targets?.length){
   for(const target of q.targets){
    const d=commonDef(target.itemId,'equipment'),where=target.slot||'Carried';
    const selection=[q.recipeId,target.source,target.slot||'inventory',target.index,target.itemId].join(':');
    add('craft-rune:'+selection,`Craft ${q.resultName} on ${d?.name||target.itemId} (${where}) — ${q.goldSpent} Gold`,
     {type:'craft',recipeId:q.recipeId,targetReference:target.reference});
   }
   continue;
  }
  const option=q.ironwood?':ironwood':'';
  add('craft:'+q.recipeId+option,'Craft '+q.resultName+(q.ironwood?' with Ironwood':'')+' — '+q.goldSpent+' Gold',{type:'craft',recipeId:q.recipeId,useIronwood:!!q.ironwood});
 }break;
 case'L089':{
  const forge=crafting()?.availableTool?.(g,h,'Forge')||crafting()?.availableTool?.(g,h,'Master Forge');
  if(forge&&countItem(g,h,'LT031')&&countItem(g,h,'LT034')&&can('LT038'))add('smelt','Exchange Iron Ore and Coal for Refined Iron',{type:'smelt'});
  break;
 }
 case'L091':buy('LT012','loot',0);break;
 case'L093':buy('LT001','loot',10);break;
 case'L126':if(gold>=5)add('defer','Pay 5 Gold; this Hero draws next Quest',{type:'defer',hero:h,price:5});break;
 case'L127':buy('LT005','loot',10);buy('LT006','loot',10);break;
 case'L130':sell('LT055',15);sell('LT056',15);break;
 case'L131':case'L202':exchange('LT004','LT012');exchange('LT012','LT004');break;
 case'L162':grantGold(5);buy('LT012','loot',0);break;
 case'L164':for(const r of cards(g.inventory?.[h])){const d=r.kind==='equipment'&&commonDef(r.id,'equipment');if(d?.slot==='Weapon')for(const y of eq){const q=commonDef(y,'equipment');if(q.slot==='Weapon'&&listed(q)<=listed(d))exchange(r.id,y,'equipment')}}break;
 case'L165':case'L205':if(gold>=5)add('gamble','Pay 5 Gold and roll 1d6',{type:'gamble',price:5});break;
 case'L167':if(gold>=15&&can('LT004')&&can('LT012'))add('bundle','Bandage Roll + Traveler’s Rations — 15 Gold',{type:'bundle',price:15});break;
 case'L201':for(const x of ['LT004','LT006'])buy(x,'loot',priceFor(g,rec,h,x,'loot',5,0));break;
 case'L203':cleanse(['Cracked Armor','Corroded'],10,true);break;
 case'L204':cleanse(['Cursed','Hexed'],10);break;
 case'L206':cleanse(['Crippled','Slowed'],5);break;
 }
 return out.sort((a,b)=>a.label.localeCompare(b.label))
}
function applyService(g,rec,h,q,env){const s=campaignState(g),pay=n=>{g.gold=Number(g.gold||0)-Number(n||0)};
 switch(q.type){
 case'gold':g.gold=Number(g.gold||0)+q.amount;break;
 case'buy':if(!takeStock(g,rec,q.kind,q.id)||!addKind(g,h,q.id,q.kind))return {error:'Stock changed.'};pay(q.price);if(q.price>0||q.travelMark)applyPriceMarks(g,h,q);break;
 case'sell':if(!removeKind(g,h,q.id,q.kind))return {error:'Inventory changed.'};returnStock(g,rec,q.kind,q.id);g.gold=Number(g.gold||0)+q.price;break;
 case'exchange':if(!removeKind(g,h,q.give,q.kind)||!takeStock(g,rec,q.kind,q.id)||!addKind(g,h,q.id,q.kind))return {error:'Exchange is no longer legal.'};returnStock(g,rec,q.kind,q.give);break;
 case'smelt':if(!removeLoot(g,h,'LT031')||!removeLoot(g,h,'LT034')||!takeStock(g,rec,'loot','LT038')||!addLoot(g,h,'LT038'))return {error:'Smelting stock or materials changed.'};returnStock(g,rec,'loot','LT031');returnStock(g,rec,'loot','LT034');break;
 case'bundle':if(!takeStock(g,rec,'loot','LT004')||!takeStock(g,rec,'loot','LT012')||!addLoot(g,h,'LT004')||!addLoot(g,h,'LT012'))return {error:'Bundle unavailable.'};pay(15);break;
 case'gamble':{pay(5);const die=1+Math.floor(rand(env)()*6),gain=rec.id==='L165'?die>=6?15:die>=3?10:0:die>=4?10:0;g.gold+=gain;log(g,'FIRST VISIT: rolled '+die+'; gained '+gain+' Gold.');break}
 case'cleanse':pay(q.price);for(const x of q.statuses)status().remove(status().body(g,h),x);break;
 case'defer':pay(q.price);s.deferred[rec.id]={hero:q.hero,acceptedScope:scope(g),state:'pending'};break;
 case'craft':{const result=crafting()?.firstVisitCraft?.(g,h,q.recipeId,rec.id,{useIronwood:q.useIronwood,targetReference:q.targetReference,commandId:env.commandId});if(!result||result.error)return {error:result?.error||'Crafting is no longer legal.'};break}
 default:return {error:'Unknown service.'}
 }return {resolved:true}
}
function setupDeferred(before,g,env={}){const old=campaignState(before,false);if(!old||instance(before)!==instance(g))return false;g.firstVisitCampaign1063=clone(old);const st=campaignState(g),all=store(g).entries;let changed=false;
 for(const [id,v]of Object.entries(st.deferred||{})){if(v.state!=='pending'||v.acceptedScope===scope(g))continue;v.state='consumed';v.resolvedScope=scope(g);changed=true;
 const selected=live(g,v.hero)?v.hero:null,h=selected||(g.partyHeroes||[]).find(x=>live(g,x));if(!h)continue;
 if(id==='L126'){if(selected)healRules().draw(g,selected,1,{random:env.random});continue}
 let deck,kind;if(id==='L068'&&selected){deck=z(g,selected)?.deck;kind='deferredHero'}else if(id==='L128'&&canInspect(g,'P')){deck=g.pool;kind='deferredPool'}else if(id==='L163'&&canInspect(g,'E')&&encounterRules()?.campaign(g)===5&&cards(g.encDeck).every(c=>encounterRules().cardCampaign(c)===5)){deck=g.encDeck;kind='deferredEnc'}else continue;
 if(!cards(deck).length)continue;const n=Math.min(kind==='deferredEnc'?2:3,deck.length),list=deck.slice(0,n);
 const rec={id,key:keyOf(g,h),hero:h,owner:h,target:h,deferred:true,stage:'steps',round:1,starting:true,steps:['kDeferred'],pending:{kind,count:n,order:true,options:list.map(cardLabel),...(kind==='deferredEnc'?{allowBottom:true}:{}),}};all[id]=rec;
 }return changed
}

const EQUIPMENT_STATUS_GRANTS={"EQ084":["Hidden"],"EQ108":["Hidden"],"EQ118":["Hidden"]};
const commonMaterials=new Set(["LT015","LT021","LT023","LT024","LT025","LT028","LT031","LT032","LT033","LT034","LT038","LT041","LT042","LT047","LT048","LT049","LT052","LT053","LT055","LT056","LT057","LT071","LT072","LT073","LT075","LT077","LT079","LT080"]),rangedWeapons=new Set(["EQ045","EQ046","EQ047","EQ048","EQ049","EQ050","EQ051","EQ052","EQ053","EQ054","EQ055","EQ056","EQ057","EQ058","EQ059","EQ060","EQ069","EQ070","EQ071","EQ072","EQ073","EQ074","EQ075","EQ076","EQ113","EQ114","EQ116","EQ120"]);
const lootId=c=>typeof c==='string'?c:c?.id;
const countItem=(g,h,id)=>cards(g.inventory?.[h]).filter(x=>x.kind==='loot'&&x.id===id).reduce((n,x)=>n+Number(x.qty||0),0);
function canCarry(g,h,id){const d=merchant().definition(id,'loot');return !!d&&!d.quest&&countItem(g,h,id)<Number(d.stack||1)}
function addLoot(g,h,id){if(!canCarry(g,h,id))return false;g.inventory??={};const rows=g.inventory[h]??=[],x=rows.find(x=>x.kind==='loot'&&x.id===id);if(x)x.qty++;else rows.push({key:'loot:'+id,kind:'loot',id,qty:1});return true}
function removeLoot(g,h,id){const rows=cards(g.inventory?.[h]),i=rows.findIndex(x=>x.kind==='loot'&&x.id===id&&x.qty>0);if(i<0)return false;if(--rows[i].qty===0)rows.splice(i,1);return true}
function legalNeighbor(g,h,key){const dest=healRules().neighbors(g,h).find(q=>q.key===key),from=g.tiles?.[keyOf(g,h)];if(!dest||!from)return false;const to=dest.t;
 // A normal open connection is required; do not use a blocked or sealed route.
 if(from.id==='L029'&&gateNeeded(from)||[from,to].some(t=>t.locked||t.gateLocked||t.blockedPassage&&!t.passageCleared||t.sealed||t.revealed===false))return false;
 const a=keyOf(g,h),b=key;return ![a+'>'+b,b+'>'+a,a+'|'+b,b+'|'+a].some(k=>g.blockedConnections?.[k]||g.campaign?.blockedConnections?.[k])}
function adjacentHeroes(g,actor,rec){return (g.partyHeroes||[]).filter(h=>h!==actor&&live(g,h)&&legalNeighbor(g,actor,keyOf(g,h)))}
function transferOptions(g,h,materials){if(!clear(g.tiles?.[keyOf(g,h)]))return [];const items=cards(g.inventory?.[h]).filter(x=>{const d=x.kind==='loot'&&merchant().definition(x.id,'loot');return x.qty>0&&d?.rarity==='Common'&&!d.quest&&(d.consumable||materials&&commonMaterials.has(x.id))});const out=[];
 for(const target of adjacentHeroes(g,h,{})){if(!clear(g.tiles?.[keyOf(g,target)]))continue;for(const x of items)if(canCarry(g,target,x.id))out.push({target,id:x.id,label:merchant().definition(x.id,'loot').name+' → '+target})}return out}
function namedCards(g,h){const zz=z(g,h)||{};return [...new Set([...cards(zz.deck),...cards(zz.hand),...cards(zz.discard)].map(cardLabel))].sort((a,b)=>a.localeCompare(b))}
function exactLootSource(g,v){const [src,id]=v.split(':');if(src==='L'&&(g.fixedLootDeck||g.sealedLootDeck||g.scriptedLootDeck))return null;const deck=src==='L'?g.lootDeck:src==='D'?g.lootDiscard:null;return Array.isArray(deck)?{deck,id,src}:null}
function remoteRecipient(g,rec,actor,target){if(rec.id==='L074')return keyOf(g,target)===rec.key||legalNeighbor(g,actor,keyOf(g,target))&&/urban/i.test([g.tiles?.[keyOf(g,target)]?.terrain,...(g.tiles?.[keyOf(g,target)]?.traits||[])].join(' '));if(rec.id==='L179')return target!==actor&&legalNeighbor(g,actor,keyOf(g,target));return false}
function selectedTargetLegal(g,rec){return live(g,rec.target)&&(rec.remoteTarget?keyOf(g,rec.owner)===rec.key&&remoteRecipient(g,rec,rec.owner,rec.target):siteKey(g,rec.target,rec)===rec.key)}
function searchPermitted(g,rec){const t=g.tiles?.[rec.key];return !!t&&clear(t)&&Number(t.searchLimit||0)>Number(t.searchCount||0)&&!ritualSearchBlocked(t)&&!t.noSearch&&!t.searchBlocked&&!t.locked&&!t.sealed}

const live=(g,h)=>(g?.partyHeroes||[]).includes(h)&&Number(status().body(g,h)?.hp)>0;
const keyOf=(g,h)=>{const p=status().position(g,h);return p?String(p.x)+','+String(p.y):null};
const here=(g,k)=>(g?.partyHeroes||[]).filter(h=>live(g,h)&&keyOf(g,h)===k);
const clear=t=>!!t&&!(t.enemies||[]).some(e=>Number(e.hp)>0);
const scope=g=>resource().scope(g);
const battlefieldRelics='Forgotten Relics';
const cacheNames={L005:'Forgotten Cache',L010:'Loot the Camp',L018:'Miner’s Cache',L039:battlefieldRelics};
function cacheName(tile){return Object.hasOwn(cacheNames,tile?.id)?cacheNames[tile.id]:null}
function cacheLootFits(g,hero,id,stack){
 const count=(g.inventory?.[hero]||[]).reduce((sum,row)=>sum+(row.kind==='loot'&&row.id===id?Number(row.qty||0):0),0);
 return count<Number(stack||1);
}
function cacheReward(g,tile,hero,{drawLoot,random=Math.random,lootRandom=Math.random}){
 const name=cacheName(tile);if(!name)return null;
 if(tile.id==='L039')return battlefieldReward(g,tile,hero,random,lootRandom);
 if(tile.id==='L010'){
  if(!clear(tile))return null;
  const remaining=siteRewardLoot(g,tile,hero).reduce((n,row)=>n+Math.min(row.stock,row.room),0);
  const draw=remaining?drawRewardLoot(g,tile,hero,Math.min(2,remaining),null,lootRandom,'No eligible Loot remains.'):{itemIds:[]};
  if(draw.error)return null;
  const gold=50;
  g.gold=Number(g.gold||0)+gold;
  return {name,itemIds:draw.itemIds,gold};
 }
 const ruins=tile.id==='L005',roll=ruins?null:1+Math.floor(random()*6);
 const lootId=ruins||roll>=5?drawLoot(g,hero,tile)||null:null;
 const gold=(ruins?!lootId:roll>=3)?25:0;
 if(gold)g.gold=Number(g.gold||0)+gold;
 return {name,roll,lootId,gold};
}
function cacheRewardLog({name,roll,lootId,gold,itemIds,kind}){
 if(name===battlefieldRelics){
  const id=itemIds[0],label=id&&(merchant().definition(id,kind)?.name||id);
  const outcome=gold?`+${gold} Gold`:label?`gained ${label}`:`no eligible ${kind==='equipment'?'Equipment':'Loot'} remains`;
  return `${name} — rolled ${roll}: ${outcome}.`;
 }
 if(itemIds){
  const loot=itemIds.map(id=>merchant().definition(id,'loot')?.name||id).join(', ');
  return `${name} — ${loot||'no eligible Loot remains'}, +${gold} Gold.`;
 }
 const draw=lootId?`Loot ${lootId}`:roll===null||roll>=5?'no eligible Loot remains':null;
 const results=[draw,gold?`+${gold} Gold`:null].filter(Boolean);
 return `${name}${roll===null?'':` rolled ${roll}`} — ${results.join(', ')||'no reward'}.`;
}
const workshopName=tile=>tile?.id==='L035'?afterEncounterRewards.L035.name:null;
const depositName=tile=>tile?.id==='L033'?afterEncounterRewards.L033.name:null;
const rootsName=tile=>tile?.id==='L045'?afterEncounterRewards.L045.name:null;
const afterEncounterRewardName=tile=>afterEncounterReward(tile?.id)?.name??null;
const ordinaryRewardRarities=['Common','Uncommon','Rare','Epic','Legendary'];
const depositGold=75;
function ordinaryRewardEquipment(g,ownsEquippedHero=()=>true){
 const carried=Object.values(g.inventory||{}).flat().map(row=>lootId(row));
 const equipped=Object.entries(g.equipped||{}).filter(([hero])=>ownsEquippedHero(hero)).map(([,slots])=>slots);
 const marked=Object.values(g[equipmentStock()?.field]||{});
 const equippedIds=[...equipped,...marked].flatMap(slots=>Object.values(slots||{}).flat().map(row=>lootId(row)));
 const stashed=cards(g.campaign?.partyStash1061?.items).map(row=>lootId(row?.item));
 const used=new Set([...carried,...equippedIds,...stashed]);
 const count=new Map();
 for(const row of Object.values(g.equipmentDecks||{}).flat()){
  const id=lootId(row);
  if(id)count.set(id,(count.get(id)||0)+1);
 }
 return ordinaryRewardRarities.flatMap(rarity=>cards(g.equipmentDecks?.[rarity]).flatMap((id,index)=>{
  const def=typeof id==='string'&&merchant()?.definition(id,'equipment');
  return def?.rarity===rarity&&!def.quest&&!def.rewardOnly&&!used.has(id)&&count.get(id)===1?[{id,rarity,index}]:[];
 }));
}
function siteRewardLoot(g,tile,hero,exactId){
 const rules=materialStock(),defs=encounterEffects().LOOT,counts=new Map();
 const tags=new Set(encounterEffects().lootLocationTags(tile).map(tag=>String(tag).toLowerCase()));
 if(tile.id==='L024'){
  // The printed Ritual Circle Story Entry is Goblin Shaman Ritual.
  tags.add('goblin ritual');tags.add('goblin shaman');
 }
 if(tile.id==='L050'&&g.campaign?.currentQuest==='Q034')tags.add('dragon hoard');
 for(const row of rules.lootStock(g)){
  const id=lootId(row),def=Object.hasOwn(defs,id)&&defs[id];
  if(!def||def.quest||(exactId?id!==exactId:!def.tags.some(tag=>tags.has(tag.toLowerCase()))))continue;
  if(def.rewardOnly&&!(tile.id==='L050'&&exactId==='LT191'&&id===exactId))continue;
  counts.set(id,(counts.get(id)||0)+rules.lootCopyCount(row,id));
 }
 return [...counts].flatMap(([id,stock])=>{
  const held=cards(g.inventory?.[hero]).filter(row=>row.kind==='loot'&&row.id===id).reduce((n,row)=>n+Number(row.qty||0),0);
  const room=Number(defs[id].stack||1)-held;
  return Number.isSafeInteger(stock)&&Number.isSafeInteger(room)&&stock>0&&room>0?[{id,stock,room}]:[];
 });
}
const siteRewardAt=(g,tile,hero)=>live(g,hero)&&g.tiles?.[keyOf(g,hero)]===tile&&
 g.phase==='Hero Phase'&&!g.campaign?.downtime&&!g.campaign?.campaignEnded&&
 tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown&&clear(tile);
const headstoneName='Weathered Headstone';
const headstoneEnemyId='E026';
function headstoneEntry(g,k,h,{makeEnemy}={}){
 const tile=g?.tiles?.[k];
 if(tile?.id!=='L014'||tile.visited||tile.revealed===false||tile.unrevealed||tile.faceDown||
     g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||!live(g,h)||keyOf(g,h)!==k)return null;
 const visit=store(g),previous=visit.headstoneGraves;
 if(previous){
  if(clear(tile)&&(previous.reentryRequired||previous.tileKey!==k||previous.hero!==h)){
   visit.headstoneGraves={tileKey:k,hero:h,reentryRequired:false};
   return {changed:true,spawned:false};
  }
  return null;
 }
 const enemies=dep('./enemy-world-v1074.js','ascEnemyWorld1074');
 const supplyUsed=Object.values(g.tiles).some(t=>cards(t.enemies).some(e=>Number(e.hp)>0&&enemies.enemyId(e)===headstoneEnemyId));
 const bat=supplyUsed?null:makeEnemy?.(headstoneEnemyId);
 if(bat){
  enemies.placeEnemy1061(g,k,bat,{triggerCloseGuard:true});
  log(g,'Disturbed Graves — a Giant Bat emerges from the available Enemy supply.');
 }
 visit.headstoneGraves={tileKey:k,hero:h,reentryRequired:!clear(tile)};
 return {changed:true,spawned:!!bat};
}
function headstoneCanBegin(g,k,h){
 const record=g.firstVisit1061?.headstoneGraves;
 return g.firstVisit1061?.scope===scope(g)&&record?.tileKey===k&&record.hero===h&&!record.reentryRequired;
}
function headstoneSearchIds(g,tile,{includeDiscard=false}={}){
 const deck=cards(g.searchDeck),discard=includeDiscard?cards(g.partySearchDiscard1058):[];
 const searchGold=dep('./search-gold-rewards-1061.js','ascSearchGoldRewards1061');
 const terms=[tile.terrain,tile.type,...cards(tile.traits),...cards(tile.poi),...cards(tile.resources)];
 return (deck.length?deck:discard).filter(card=>{
  if(!card?.id||card.id==='SD069')return false;
  if(searchGold?.handles(card.id))return searchGold.eligible(card.id,tile);
  return cards(card.elig).some(term=>term==='Any'||terms.includes(term)||term==='Any Outdoor'&&terms.includes('Outdoor'));
 }).map(card=>card.id);
}
function headstoneOptions(g,tile,hero){
 if(tile?.id!=='L014'||!siteRewardAt(g,tile,hero))return [];
 return optionRows([
  ['search','Resolve 1 free Search card',!tile.noSearch&&!tile.searchBlocked&&!tile.locked&&!tile.sealed&&
   headstoneSearchIds(g,tile,{includeDiscard:true}).length>0,'No eligible Search card is available here.'],
  ['coin','Gain 1 Ancient Coin',siteRewardLoot(g,tile,hero,'LT099').length>0,'No Ancient Coin is available to this Hero.'],
 ]);
}
function headstoneReward(g,tile,hero,choice,{random=Math.random}={}){
 const option=headstoneOptions(g,tile,hero).find(row=>row.id===choice);
 if(!option?.available)return {error:option?.reason||'Choose an available Weathered Headstone reward while you are at the cleared Cemetery.'};
 if(choice==='search')return {name:headstoneName,choice,itemIds:[],search:{source:headstoneName}};
 const result=drawRewardLoot(g,tile,hero,1,'LT099',random,option.reason);
 return result.error?result:{name:headstoneName,choice,...result};
}
function headstoneRewardLog({name,choice}){
 return choice==='coin'?`${name} — gained Ancient Coin.`:`${name} — resolve 1 free Search card without using the Location’s Search Limit.`;
}
const equipmentOption=g=>['equipment','Draw 1 Equipment Card',ordinaryRewardEquipment(g).length>0,'No eligible Equipment Card remains.'];
const optionRows=options=>options.map(([id,label,available,reason])=>({id,label,available,...(!available&&{reason})}));
const pickRewardIndex=(total,random)=>{
 const value=Number(random());
 return Number.isFinite(value)&&value>=0&&value<1?Math.floor(value*total):-1;
};
function drawRewardEquipment(g,hero,random,stock=ordinaryRewardEquipment(g)){
 if(!stock.length)return {error:'No eligible Equipment Card remains.'};
 const chosen=stock[pickRewardIndex(stock.length,random)];
 if(!chosen)return {error:'Could not draw an Equipment Card.'};
 g.equipmentDecks[chosen.rarity].splice(chosen.index,1);
 g.inventory??={};(g.inventory[hero]??=[]).push({key:'equipment:'+chosen.id,kind:'equipment',id:chosen.id,qty:1});
 return {itemIds:[chosen.id]};
}
function workshopOptions(g,tile,hero){
 if(!workshopName(tile)||!siteRewardAt(g,tile,hero))return [];
 return optionRows([
  equipmentOption(g),
  ['loot','Draw 2 source-matched Loot cards',canDrawRewardLoot(siteRewardLoot(g,tile,hero),2),'Two source-matched Loot cards must be available to take this reward.'],
  ['steel','Gain 1 Dwarven Steel Bar',siteRewardLoot(g,tile,hero,'LT100').length>0,'No Dwarven Steel Bar is available to this Hero.'],
 ]);
}
function workshopReward(g,tile,hero,choice,{random=Math.random}={}){
 const name=workshopName(tile);
 if(!name||!siteRewardAt(g,tile,hero))return {error:'The Hero who entered must be at the cleared Forgotten Forge during the Hero Phase to choose the Workshop reward.'};
 const result=choice==='equipment'?drawRewardEquipment(g,hero,random):
  choice==='loot'?drawRewardLoot(g,tile,hero,2,null,random,'Two source-matched Loot cards must be available to take this reward.'):
  choice==='steel'?drawRewardLoot(g,tile,hero,1,'LT100',random,'No Dwarven Steel Bar is available to this Hero.'):
  {error:'Choose a printed Workshop reward.'};
 return result.error?result:{name,choice,...result};
}
const canDrawRewardLoot=(stock,count)=>stock.reduce((n,row)=>n+Math.min(row.stock,row.room),0)>=count;
function partyLootDraw(g,tile,heroes,random){
 const stock=new Map();
 for(const hero of heroes){
  for(const {id,stock:copies} of siteRewardLoot(g,tile,hero,null)){
   if(!stock.has(id))stock.set(id,{id,copies,heroes:[]});
   stock.get(id).heroes.push(hero);
  }
 }
 const available=[...stock.values()];
 const total=available.reduce((sum,row)=>sum+row.copies,0);
 if(!total)return null;
 let index=pickRewardIndex(total,random);
 return index<0?null:available.find(row=>(index-=row.copies)<0);
}
function drawRewardLoot(g,tile,hero,count,exactId,random,unavailable){
 const stock=siteRewardLoot(g,tile,hero,exactId);
 if(!canDrawRewardLoot(stock,count))return {error:unavailable};
 const rules=materialStock(),trial={inventory:{[hero]:clone(cards(g.inventory?.[hero]))}};
 let deck=rules.lootStock(g);
 const itemIds=[];
 for(let i=0;i<count;i++){
  const choices=stock.filter(row=>row.stock>0&&row.room>0),total=choices.reduce((n,row)=>n+row.stock,0);
  let index=Number.isSafeInteger(total)&&total>0?(exactId?0:pickRewardIndex(total,random)):-1;
  const selected=index<0?null:choices.find(row=>(index-=row.stock)<0);
  if(!selected||!addLoot(trial,hero,selected.id))return {error:'The Loot draw could not be completed.'};
  deck=rules.takeLootCopies(deck,selected.id,1);selected.stock--;selected.room--;itemIds.push(selected.id);
 }
 g.lootDeck=deck;
 (g.inventory??={})[hero]=trial.inventory[hero];
 return {itemIds};
}
function battlefieldReward(g,tile,hero,random,drawRandom){
 if(g.phase==='Defeat'||g.campaign?.downtime||g.campaign?.campaignEnded)return null;
 const roll=1+pickRewardIndex(6,random);
 if(!roll)return null;
 if(roll<=2){
  const gold=25;
  g.gold=Number(g.gold||0)+gold;
  return {name:battlefieldRelics,roll,kind:'gold',itemIds:[],gold};
 }
 const kind=roll<=4?'loot':'equipment';
 const recipient=live(g,hero)?hero:g.partyHeroes?.find(candidate=>live(g,candidate));
 const result=recipient&&(kind==='loot'?
  drawRewardLoot(g,tile,recipient,1,null,drawRandom,'No eligible Loot remains.'):
  drawRewardEquipment(g,recipient,drawRandom));
 const itemIds=result?.itemIds||[];
 return {name:battlefieldRelics,roll,kind,itemIds,...(itemIds.length?{recipient}:{})};
}
function workshopRewardLog({name,itemIds}){return `${name} — gained ${itemIds.join(', ')}.`;}
function depositOptions(g,tile,hero){
 if(!depositName(tile)||!siteRewardAt(g,tile,hero))return [];
 return optionRows([
  equipmentOption(g),
  ['gold',`Gain ${depositGold} Gold`,true],
  ['obsidian','Gain 1 Obsidian Chunk',siteRewardLoot(g,tile,hero,'LT040').length>0,'No Obsidian Chunk is available to this Hero.'],
 ]);
}
function depositReward(g,tile,hero,choice,{random=Math.random}={}){
 const name=depositName(tile);
 if(!name||!siteRewardAt(g,tile,hero))return {error:'The Hero who entered must be at the cleared Lava Vent during the Hero Phase to choose the Deposit reward.'};
 if(choice==='gold'){
  g.gold=Number(g.gold||0)+depositGold;
  return {name,choice,itemIds:[],gold:depositGold};
 }
 const result=choice==='equipment'?drawRewardEquipment(g,hero,random):
  choice==='obsidian'?drawRewardLoot(g,tile,hero,1,'LT040',random,'No Obsidian Chunk is available to this Hero.'):
  {error:'Choose a printed Obsidian Deposit reward.'};
 return result.error?result:{name,choice,...result};
}
function depositRewardLog(reward){return reward.gold?`${reward.name} — gained ${reward.gold} Gold.`:workshopRewardLog(reward);}
function rootsRecipients(g,tile,hero){
 if(!rootsName(tile)||!siteRewardAt(g,tile,hero))return [];
 return here(g,keyOf(g,hero));
}
function rootsOptions(g,tile,hero){
 if(!rootsName(tile)||!siteRewardAt(g,tile,hero))return [];
 return optionRows([
  equipmentOption(g),
  ['loot','Draw 1 source-matched Loot card and recover 2 Health',siteRewardLoot(g,tile,hero).length>0,'No source-matched Loot card is available to this Hero.'],
  ['bark','Gain 1 Ancient Bark',siteRewardLoot(g,tile,hero,'LT045').length>0,'No Ancient Bark is available to this Hero.'],
 ]);
}
function rootsReward(g,tile,hero,choice,{random=Math.random,recipient}={}){
 const name=rootsName(tile);
 if(!name||!siteRewardAt(g,tile,hero))return {error:'The Hero who entered must be at the cleared Ancient Oak during the Hero Phase to choose the Roots of Ages reward.'};
 if(choice==='loot'){
  if(!rootsRecipients(g,tile,hero).includes(recipient))return {error:'Choose a living Hero at the Ancient Oak to recover Health.'};
  const result=drawRewardLoot(g,tile,hero,1,null,random,'No source-matched Loot card is available to this Hero.');
  if(result.error)return result;
  const healed=healRules().heal(g,recipient,2,{random,actor:hero},hero);
  return {name,choice,...result,recovery:{hero:recipient,healed}};
 }
 const result=choice==='equipment'?drawRewardEquipment(g,hero,random):
  choice==='bark'?drawRewardLoot(g,tile,hero,1,'LT045',random,'No Ancient Bark is available to this Hero.'):
  {error:'Choose a printed Roots of Ages reward.'};
 return result.error?result:{name,choice,...result};
}
function rootsRewardLog(reward){
 const loot=workshopRewardLog(reward);
 return reward.recovery?`${loot} ${reward.recovery.hero} recovered ${reward.recovery.healed} Health.`:loot;
}

const fairFolksGiftName='Fair Folk’s Gift';
const feyGiftRecipients=g=>(g.partyHeroes||[]).filter(hero=>live(g,hero));
function feyGiftOptions(g,tile,hero){
 if(tile?.id!=='L046'||!siteRewardAt(g,tile,hero))return [];
 return optionRows([
  equipmentOption(g),
  ['loot','Draw 2 source-matched Loot cards',canDrawRewardLoot(siteRewardLoot(g,tile,hero),2),'Two source-matched Loot cards must be available to take this reward.'],
  ['cleanse','Remove all Harmful Conditions',true],
 ]);
}
function feyGiftReward(g,tile,hero,choice,{random=Math.random,recipient}={}){
 const option=feyGiftOptions(g,tile,hero).find(row=>row.id===choice);
 if(!option?.available)return {error:option?.reason||'Choose an available Fair Folk’s Gift at the cleared Fey Crossing.'};
 const reward={name:fairFolksGiftName,choice,itemIds:[]};
 if(choice==='cleanse'){
  if(!live(g,recipient))return {error:'Choose a non-Defeated Hero to receive the Fair Folk’s Gift.'};
  const conditions=harmfulHere(g,recipient),world=enemyWorld();
  let enemyChanged=false;
  for(const condition of conditions){
   if(world.removeHeroStatus(g,recipient,condition).enemyChanged)enemyChanged=true;
  }
  return {...reward,cleanse:{hero:recipient,conditions},enemyChanged};
 }
 const result=choice==='equipment'?drawRewardEquipment(g,hero,random):drawRewardLoot(g,tile,hero,2,null,random,option.reason);
 return result.error?result:{...reward,...result};
}
function feyGiftLog(reward){
 if(!reward.cleanse)return workshopRewardLog(reward);
 const {hero,conditions}=reward.cleanse;
 return conditions.length?`${fairFolksGiftName} — removed ${conditions.join(', ')} from ${hero}.`:
  `${fairFolksGiftName} — ${hero} has no Harmful Conditions to remove.`;
}

const portalRunes='Forgotten Runes';
const portalStabilizer='CRAFT:CR171:Portal Stabilizer';
function isRevealedPortal(g,tile){
 const hasPortal=tile?.id==='L049'||g.campaign?.currentQuest==='Q035'&&['L116','L119'].includes(tile?.id);
 return hasPortal&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown&&!tile.locked&&!tile.sealed;
}
function portalOrigin(g,hero,{turnHero=g.roomAuthority3300?.turnHero||g.activeHero}={}){
 const from=keyOf(g,hero),origin=g.tiles?.[from],body=status().body(g,hero);
 if(g.phase!=='Hero Phase'||terminal(g)||turnHero!==hero||g.campaign?.downtime||g.passedHeroes32521?.[hero]||
    !live(g,hero)||!isRevealedPortal(g,origin)||!clear(origin)||status().actionError(body))return null;
 return {from,origin,body};
}
function portalTargets(g,hero,env,stabilizer){
 const portal=portalOrigin(g,hero,env);
 if(!portal||status().movementError(portal.body)||
    portal.body.partyMoveBlocked1058?.round===g.round||portal.body.movementEndedRound===g.round||enemyWorld()?.movementEnded(g,hero))return [];
 const {origin,body}=portal;
 if(stabilizer?!g.partyQuestItems?.includes(portalStabilizer):
    !(origin.gatewayActivated1063||origin.gatewayActivated)||Number(body.actions||0)-Number(body.attackOnlyActions||0)<1)return [];
 return Object.entries(g.tiles).filter(([key,tile])=>key!==portal.from&&isRevealedPortal(g,tile)).map(([key,tile])=>({key,name:tile.name}));
}
function portalCraftOffer(g,hero,env){
 const portal=portalOrigin(g,hero,env);
 if(!portal||g.campaign.currentQuest!=='Q035')return null;
 return crafting().portalCraftPlan(g,hero,portal.from);
}
function q035PortalActivation(g,hero,env){
 const portal=portalOrigin(g,hero,env);
 if(!portal||g.campaign.currentQuest!=='Q035'||portal.origin.id==='L049'||portal.origin.gatewayActivated1063||
    Number(portal.body.actions||0)-Number(portal.body.attackOnlyActions||0)<1)return null;
 return portal;
}
function workPortalStabilizer(g,hero,env){
 const portal=portalOrigin(g,hero,env);
 if(!portal||g.campaign.currentQuest!=='Q035')return {error:'Work at a cleared Heartshaft portal during your Hero turn.'};
 return crafting().workPortalCraft(g,hero,portal.from);
}
function teleportPortal(g,hero,destination,env,stabilizer){
 const target=portalTargets(g,hero,env,stabilizer).find(option=>option.key===destination);
 if(!target)return {error:'Choose another revealed portal from a cleared Ancient Portal during your turn.'};
 const from=keyOf(g,hero),origin=g.tiles[from],position=status().position(g,hero);
 const [x,y]=target.key.split(',').map(Number);
 const body=status().body(g,hero);
 if(stabilizer){
  g.partyQuestItems.splice(g.partyQuestItems.indexOf(portalStabilizer),1);
  origin.gatewayActivated1063=origin.gatewayActivated=origin.gatewayStabilized1063=true;
 }else body.actions--;
 body.difficultPrepared=false;
 position.x=x;position.y=y;
 // The printed portal target is the entry receipt even when no route connects it.
 scoutCompass()?.record(g,hero,from,target.key);
 log(g,`${hero} teleports to ${target.name}${stabilizer?' using a Portal Stabilizer':''}.`);
 return {resolved:true,portalStabilizer:stabilizer,fvMove:{hero,from,to:target.key}};
}
function preservePortalStabilizer(before,next){
 const canonical=(before.partyQuestItems||[]).filter(item=>item===portalStabilizer);
 const proposed=Array.isArray(next.partyQuestItems)?next.partyQuestItems:[];
 if(!canonical.length&&!proposed.includes(portalStabilizer))return;
 next.partyQuestItems=[...proposed.filter(item=>item!==portalStabilizer),...canonical];
}
function canActivatePortal(g,tile,hero){
 const b=status().body(g,hero);
 return tile?.id==='L049'&&siteRewardAt(g,tile,hero)&&(gateNeeded(tile)||tile.gatewayStabilized1063)&&!status().actionError(b)&&
  Number(b.actions||0)-Number(b.attackOnlyActions||0)>=Number(gateNeeded(tile));
}
function portalRecipients(g,tile,hero){
 return canActivatePortal(g,tile,hero)?here(g,keyOf(g,hero)):[];
}
function portalOptions(g,tile,hero){
 if(tile?.id!=='L049'||!siteRewardAt(g,tile,hero)||!gateNeeded(tile)&&!tile.gatewayStabilized1063)return [];
 const ready=canActivatePortal(g,tile,hero),equipment=equipmentOption(g),loot=siteRewardLoot(g,tile,hero).length>0;
 const actionRequired='Activating the Gateway requires 1 general Action.';
 return optionRows([
  [equipment[0],equipment[1],ready&&equipment[2],ready?equipment[3]:actionRequired],
  ['loot','Draw 1 source-matched Loot card and recover 2 Health',ready&&loot,ready?'No source-matched Loot card remains.':actionRequired],
  ['gold','Gain 75 Gold',ready,actionRequired],
 ]);
}
function portalReward(g,tile,hero,choice,{random=Math.random,recipient}={}){
 if(!canActivatePortal(g,tile,hero))return {error:'Activate the cleared Ancient Portal here during your turn for 1 general Action.'};
 let result;
 if(choice==='loot'){
  if(!portalRecipients(g,tile,hero).includes(recipient))return {error:'Choose a living Hero at the Ancient Portal to recover Health.'};
  result=drawRewardLoot(g,tile,hero,1,null,random,'No source-matched Loot card remains.');
  if(result.error)return result;
  result.recovery={hero:recipient,healed:healRules().heal(g,recipient,2,{random,actor:hero},hero)};
 }else if(choice==='equipment')result=drawRewardEquipment(g,hero,random);
 else if(choice==='gold'){
  g.gold=Number(g.gold||0)+75;
  result={itemIds:[],gold:75};
 }else return {error:'Choose a printed Forgotten Runes reward.'};
 if(result.error)return result;
 const cost=Number(gateNeeded(tile));
 status().body(g,hero).actions-=cost;
 tile.gatewayActivated1063=true;
 tile.gatewayActivated=true;
 return {name:portalRunes,choice,...result,cost};
}
const portalRewardLog=reward=>reward.gold?depositRewardLog(reward):rootsRewardLog(reward);

const dragonHoardName='Ancient Dragon Hoard';
const dragonScaleId='LT191';
const dragonScaleUnavailable='Two available Dragon Scale Fragments are required for this reward.';
const dragonHoardAt=(g,tile,hero)=>g?.campaign?.currentQuest==='Q034'&&tile?.id==='L050'&&siteRewardAt(g,tile,hero);
function dragonHoardEquipment(g){
 const stock=ordinaryRewardEquipment(g),legendary=stock.filter(row=>row.rarity==='Legendary');
 return legendary.length?legendary:stock;
}
function dragonHoardOptions(g,tile,hero){
 if(!dragonHoardAt(g,tile,hero))return [];
 const equipment=dragonHoardEquipment(g);
 return optionRows([
  ['equipment',equipment.some(row=>row.rarity==='Legendary')?'Draw 1 Legendary Equipment Card':'Draw 1 Equipment Card',equipment.length>0,'No eligible Equipment Card remains.'],
  ['loot','Draw 2 source-matched Loot cards',canDrawRewardLoot(siteRewardLoot(g,tile,hero),2),'Two source-matched Loot cards must be available to take this reward.'],
  ['gold','Gain 100 Gold',true],
  ['dragon-scale','Gain 2 Dragon Scale Fragments',canDrawRewardLoot(siteRewardLoot(g,tile,hero,dragonScaleId),2),dragonScaleUnavailable],
 ]);
}
function dragonHoardReward(g,tile,hero,choice,{random=Math.random}={}){
 if(!dragonHoardAt(g,tile,hero))return {error:'Only the Hero who entered the cleared Dragon’s Perch can choose its Hoard reward here.'};
 if(choice==='gold'){
  g.gold=Number(g.gold||0)+100;
  return {name:dragonHoardName,choice,itemIds:[],gold:100};
 }
 const result=choice==='equipment'?drawRewardEquipment(g,hero,random,dragonHoardEquipment(g)):
  choice==='loot'?drawRewardLoot(g,tile,hero,2,null,random,'Two source-matched Loot cards must be available to take this reward.'):
  choice==='dragon-scale'?drawRewardLoot(g,tile,hero,2,dragonScaleId,random,dragonScaleUnavailable):
  {error:'Choose an available Ancient Dragon Hoard reward.'};
 return result.error?result:{name:dragonHoardName,choice,...result};
}
const altarName='Desecrated Altar';
const q006PurificationField='q006RitualPurification1061';
function q006RitualPurification(g){
 const receipt=g?.campaign?.[q006PurificationField];
 return receipt?.locationId==='L024'&&typeof receipt.hero==='string'&&!!receipt.hero&&
  typeof receipt.tileKey==='string'&&/^-?\d+,-?\d+$/.test(receipt.tileKey)&&Number.isSafeInteger(receipt.round)&&receipt.round>0&&
  ['disrupt-ritual','unstable-magic'].includes(receipt.action)?receipt:null;
}
function purifiedTotemCore(g){
 return q006RitualPurification(g)?.corePurified===true;
}
function markPurifiedTotemCore(g){
 const receipt=q006RitualPurification(g);
 if(!receipt||receipt.corePurified)return false;
 receipt.corePurified=true;
 return true;
}
const ritualCircle=tile=>tile?.id==='L024'&&tile.revealed!==false&&!tile.faceDown&&!tile.unrevealed;
const ritualTokens=tile=>ritualCircle(tile)?Math.max(0,Math.trunc(Number(tile.ritualTokens)||0)):0;
const ritualSearchBlocked=tile=>ritualTokens(tile)>0;
// The quests that place the Ritual Circle list their simultaneous Raider supply.
const ritualRaiderSupply={Q006:4,Q011:5,Q012:0};
function ritualShaman(enemy,world){
 if(!(Number(enemy?.hp)>0))return false;
 const card=world.C.byId[world.enemyId(enemy)];
 return !!card&&(/\bShaman\b/i.test(card.name)||/\bSpellcaster\b/i.test(card.traits||''));
}
function ritualRoundSites(g,round){
 if(g?.campaign?.downtime||g?.campaign?.campaignEnded||!Number.isInteger(round))return [];
 const world=dep('./enemy-world-v1074.js','ascEnemyWorld1074');
 return Object.entries(g.tiles||{}).filter(([,tile])=>ritualCircle(tile)&&tile.ritualRound1061!==round&&
  (tile.enemies||[]).some(enemy=>ritualShaman(enemy,world)));
}
function ritualRoundEnd(g,round,{spawn}={}){
 const world=dep('./enemy-world-v1074.js','ascEnemyWorld1074');
 const supply=ritualRaiderSupply[g.campaign?.currentQuest]??0;
 return ritualRoundSites(g,round).map(([key,tile])=>{
  const upper=ritualTokens(tile)+1,threshold=upper>=3;
  tile.ritualRound1061=round;
  tile.ritualTokens=threshold?upper-3:upper;
  const onBoard=world.all(g).filter(({en})=>world.enemyId(en)==='E001'&&!en.summoned1074).length;
  const spawned=threshold&&onBoard<supply&&world.apply(g,{type:'spawn',enemyId:'E001',key,count:1,
   sourceId:'L024',sourceUid:`Ritual Circle:${key}:${round}`,ability:'Dark Ritual'},{spawn});
  log(g,spawned?'Dark Ritual: three Ritual Tokens summon a Goblin Raider at the Ritual Circle.':threshold
   ?'Dark Ritual: three Ritual Tokens are removed. No Goblin Raider remains in the Enemy supply.'
   :`Dark Ritual: the Ritual Circle has ${tile.ritualTokens}/3 Ritual Tokens.`);
  return {tileKey:key,tokens:tile.ritualTokens,spawned};
 });
}
function ritualReveal(g,key,hero){
 const tile=g.tiles?.[key];
 if(!ritualSearchBlocked(tile)||!live(g,hero)||tile.ritualReveal1061)return false;
 tile.ritualReveal1061={hero,round:g.round};
 return true;
}
function ritualRevealChoice(g,hero){
 return Object.entries(g.tiles||{}).find(([,tile])=>ritualSearchBlocked(tile)&&
  tile.ritualReveal1061?.hero===hero&&tile.ritualReveal1061.round===g.round&&!tile.ritualReveal1061.choice)?.[0];
}
function ritualDisruptError(g,hero,turnHero=hero){
 if(g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||!live(g,hero)||hero!==turnHero||g.passedHeroes32521?.[hero])
  return 'Use the active living Hero’s turn.';
 const tile=g.tiles?.[keyOf(g,hero)],body=status().body(g,hero);
 if(!ritualSearchBlocked(tile))return 'Stand at the revealed Ritual Circle with a Ritual Token.';
 return status().actionError(body)||(Number(body.actions||0)-Number(body.attackOnlyActions||0)<1?'Disrupt Ritual requires 1 general Action.':null);
}
function removeRitualToken(g,tileKey,hero,action){
 const tile=g.tiles[tileKey],campaign=g.campaign;
 tile.ritualTokens=ritualTokens(tile)-1;
 if(tile.ritualTokens!==0||campaign?.currentQuest!=='Q006'||(campaign.questStatus?.Q006??'Available')!=='Available'||
    campaign.genericQuest?.id==='Q006'&&campaign.genericQuest.resolved||q006RitualPurification(g))return;
 campaign[q006PurificationField]={locationId:tile.id,tileKey,hero,round:g.round,action};
 log(g,'Q006: Ritual Circle purified. CR156 Purified Totem Core is unlocked.');
}
function ritualAction(g,hero,cmd,env){
 const turnHero=env.turnHero??hero;
 if(cmd.action==='unstable-magic'){
  if(g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||!live(g,hero)||hero!==turnHero||g.passedHeroes32521?.[hero]||
     ritualRevealChoice(g,hero)!==cmd.tileKey||typeof cmd.remove!=='boolean')return {error:'Use the current revealing Hero’s Unstable Magic choice.'};
  const tile=g.tiles[cmd.tileKey];
  tile.ritualReveal1061.choice=cmd.remove?'removed':'declined';
  if(cmd.remove){removeRitualToken(g,cmd.tileKey,hero,cmd.action);log(g,'Unstable Magic: removed one Ritual Token at reveal.');}
  return {resolved:true,ritualTokens:ritualTokens(tile)};
 }
 const error=ritualDisruptError(g,hero,turnHero);
 if(error)return {error};
 const tileKey=keyOf(g,hero);
 status().body(g,hero).actions--;
 removeRitualToken(g,tileKey,hero,cmd.action);
 const remaining=ritualTokens(g.tiles[tileKey]);
 log(g,`${hero} spends 1 Action to Disrupt Ritual. ${remaining} Ritual Tokens remain.`);
 return {resolved:true,cost:1,ritualTokens:remaining};
}
function preserveRitualCircle(before,next,{freshAttempt=false}={}){
 const sameCampaign=!!before?.campaign&&instance(before)===instance(next);
 if(next.campaign){
  const receipt=sameCampaign&&q006RitualPurification(before);
  if(receipt)next.campaign[q006PurificationField]=clone(receipt);
  else delete next.campaign[q006PurificationField];
 }
 const same=sameCampaign&&!freshAttempt&&scope(before)===scope(next);
 for(const [key,tile] of Object.entries(next.tiles||{})){
  if(tile.id!=='L024')continue;
  const old=before?.tiles?.[key];
  for(const field of ['ritualTokens','ritualRound1061','ritualReveal1061']){
   if(same&&old?.id==='L024'&&Object.hasOwn(old,field))tile[field]=clone(old[field]);
   else delete tile[field];
  }
 }
}
function altarCleanses(g){
 return (g.partyHeroes||[]).filter(hero=>live(g,hero)).flatMap(hero=>harmfulHere(g,hero).map(condition=>({
  id:`cleanse:${hero}:${condition}`,label:`Remove ${condition} from ${hero}`,available:true,hero,condition,
 })));
}
function altarOptions(g,tile,hero){
 if(tile?.id!=='L024'||!siteRewardAt(g,tile,hero))return [];
 const ritualRemaining=ritualSearchBlocked(tile);
 const options=optionRows([
  equipmentOption(g),
  ['loot','Draw 1 source-matched Loot card',siteRewardLoot(g,tile,hero).length>0,'No source-matched Loot card remains.'],
 ]);
 const cleanses=altarCleanses(g);
 if(cleanses.length)options.push(...cleanses);
 else options.push(...optionRows([['cleanse','Remove 1 Harmful Condition',false,'No living Hero has a Harmful Condition.']]));
 return ritualRemaining?options.map(option=>({...option,available:false,reason:'Remove all Ritual Tokens before claiming this reward.'})):options;
}
function altarReward(g,tile,hero,choice,{random=Math.random}={}){
 const option=altarOptions(g,tile,hero).find(row=>row.id===choice);
 if(!option?.available)return {error:option?.reason||'Choose an available Desecrated Altar reward at the cleared Ritual Circle.'};
 if(option.condition){
  const world=dep('./enemy-world-v1074.js','ascEnemyWorld1074');
  const removed=world.removeHeroStatus(g,option.hero,option.condition);
  return {name:altarName,choice,itemIds:[],cleanse:{hero:option.hero,condition:option.condition},enemyChanged:removed.enemyChanged};
 }
 const result=choice==='equipment'?drawRewardEquipment(g,hero,random):drawRewardLoot(g,tile,hero,1,null,random,option.reason);
 return result.error?result:{name:altarName,choice,...result};
}
function altarRewardLog(reward){
 return reward.cleanse?`${altarName} — removed ${reward.cleanse.condition} from ${reward.cleanse.hero}.`:depositRewardLog(reward);
}
const ancientOfferingName='Ancient Offering';
function offeringRecipients(g,tile,hero){
 return tile?.id==='L011'&&siteRewardAt(g,tile,hero)?here(g,keyOf(g,hero)):[];
}
function offeringOptions(g,tile,hero){
 const recipients=offeringRecipients(g,tile,hero);
 if(!recipients.length)return [];
 const cardRecipients=recipients.filter(target=>drawCount(g,target)>0);
 const options=optionRows([
  ['loot','Draw 1 source-matched Loot card',siteRewardLoot(g,tile,hero).length>0,'No source-matched Loot card remains.'],
  ['hero-card','Draw 1 Hero card',cardRecipients.length>0,'No living Hero here has a Hero card to draw.'],
  ['blessed','Gain Blessed until the end of their next turn',true],
 ]);
 options[1].eligibleRecipients=cardRecipients;
 return options;
}
function offeringReward(g,tile,hero,choice,{random=Math.random,recipient}={}){
 const option=offeringOptions(g,tile,hero).find(row=>row.id===choice);
 if(!option?.available)return {error:option?.reason||'Choose an available Ancient Offering at the cleared Forgotten Shrine.'};
 const reward={name:ancientOfferingName,choice,itemIds:[]};
 if(choice==='loot'){
  const result=drawRewardLoot(g,tile,hero,1,null,random,option.reason);
  return result.error?result:{...reward,...result};
 }
 if(!offeringRecipients(g,tile,hero).includes(recipient))return {error:'Choose a living Hero at Forgotten Shrine.'};
 if(choice==='hero-card'){
  if(!option.eligibleRecipients.includes(recipient))return {error:'This Hero has no card to draw.'};
  const count=healRules().draw(g,recipient,1,{actor:hero,random});
  return {...reward,heroCard:{hero:recipient,count}};
 }
 if(!grant(g,recipient,'Blessed@n',{id:'L011',owner:hero},{random}))return {error:'This Hero cannot gain Blessed now.'};
 return {...reward,blessed:{hero:recipient}};
}
function offeringRewardLog(reward){
 if(reward.heroCard)return `${ancientOfferingName} — ${reward.heroCard.hero} drew 1 Hero card.`;
 if(reward.blessed)return `${ancientOfferingName} — ${reward.blessed.hero} gained Blessed until the end of their next turn.`;
 return workshopRewardLog(reward);
}
const rockyPassSearchSource='Rocky Pass — Loose Stones';
function rockyPassReward(tile,option){
 if(tile?.id!=='L009'||option!=='search')return {error:'Resolve the free Loose Stones Search from Rocky Pass.'};
 return {name:rockyPassSearchSource,choice:option,search:{source:rockyPassSearchSource}};
}
function rockyPassFallback(g,reward){
 delete reward.search;
 reward.gold=10;
 g.gold=Number(g.gold||0)+10;
 return `${rockyPassSearchSource}: no eligible Search card. The party gains 10 Gold.`;
}
const wrappedRemainsName='Wrapped Remains';
function wrappedRemainsRoll(g,tile,hero,{random=Math.random,lootRandom=Math.random}={}){
 if(g.phase==='Defeat'||g.campaign?.downtime||g.campaign?.campaignEnded)return null;
 const roll=1+pickRewardIndex(6,random);
 if(!roll)return null;
 const loot=roll>=3&&live(g,hero)&&drawRewardLoot(g,tile,hero,1,null,lootRandom,'No source-matched Loot card remains.');
 const reward={name:wrappedRemainsName,roll,choice:roll>=3?'loot':'none',itemIds:loot?.itemIds||[]};
 if(roll===6){
  reward.gold=25;
  g.gold=Number(g.gold||0)+reward.gold;
 }
 return {roll,reward};
}
function wrappedRemainsLog(reward){
 const entries=reward.itemIds.map(id=>merchant().definition(id,'loot')?.name||id);
 if(reward.gold)entries.push(reward.gold+' Gold');
 return `${wrappedRemainsName} — rolled ${reward.roll} and gained ${entries.length?entries.join(' and '):'nothing'}.`;
}
const lostTravelerName='Lost Traveler';
function lostTravelerRoll(g,tile,hero,{random=Math.random,lootRandom=Math.random}={}){
 const roll=1+pickRewardIndex(6,random);
 if(!roll)return null;
 if(roll>=5)return {ready:true,roll};
 const loot=roll>=3&&live(g,hero)&&drawRewardLoot(g,tile,hero,1,null,lootRandom,'No source-matched Loot card remains.');
 const itemIds=loot?.itemIds||[];
 return {roll,reward:{name:lostTravelerName,roll,choice:roll>=3?'loot':'none',itemIds}};
}
function lostTravelerOptions(g,tile,hero,record){
 if(tile?.id!=='L043'||!siteRewardAt(g,tile,hero)||![5,6].includes(record?.roll))return [];
 return optionRows([equipmentOption(g),['gold','Gain 50 Gold',true]]);
}
function lostTravelerReward(g,tile,hero,choice,{record,random=Math.random}={}){
 const option=lostTravelerOptions(g,tile,hero,record).find(row=>row.id===choice);
 if(!option?.available)return {error:option?.reason||'Choose an available Lost Traveler reward at the cleared Foggy Meadow.'};
 const reward={name:lostTravelerName,roll:record.roll,choice,itemIds:[]};
 if(choice==='gold'){
  g.gold=Number(g.gold||0)+50;
  return {...reward,gold:50};
 }
 const drawn=drawRewardEquipment(g,hero,random);
 return drawn.error?drawn:{...reward,...drawn};
}
function lostTravelerLog(reward){
 const id=reward.itemIds[0],name=id&&merchant().definition(id,reward.choice)?.name;
 const outcome=reward.gold?`+${reward.gold} Gold`:name?`gained ${name}`:reward.choice==='loot'?'no source-matched Loot remains':'no reward';
 return `${lostTravelerName} — rolled ${reward.roll}: ${outcome}.`;
}
function settleEncounterReward(g,tile,record,options){
 const choice=afterEncounterReward(tile.id);
 if(!choice)return false;
 const result=choice.prepare?choice.prepare(g,tile,record.hero,options):{ready:true};
 if(!result)return false;
 record.stage=result.ready?'ready':'resolved';
 if(result.roll)record.roll=result.roll;
 if(result.reward)record.reward=result.reward;
 return true;
}
const afterEncounterRewards={
 L008:{action:'wrapped-remains',name:wrappedRemainsName,label:wrappedRemainsName,automatic:true,
  prepare:wrappedRemainsRoll,log:wrappedRemainsLog},
 L009:{action:'loose-stones-search',name:rockyPassSearchSource,label:'Loose Stones',automatic:true,
  award:(_game,tile,_hero,option)=>rockyPassReward(tile,option),log:()=>null},
 L011:{action:'ancient-offering',name:ancientOfferingName,label:ancientOfferingName,panel:'forgottenShrineOffering1061',button:'forgottenShrineReward',
  options:offeringOptions,award:offeringReward,log:offeringRewardLog,recipients:offeringRecipients,
  targetChoices:['hero-card','blessed'],targetLabel:'Hero for the Offering'},
 L014:{action:'headstone',name:headstoneName,label:headstoneName,panel:'weatheredHeadstone1061',button:'weatheredHeadstoneReward',
  options:headstoneOptions,award:headstoneReward,log:headstoneRewardLog},
 L024:{action:'altar',name:altarName,label:altarName,panel:'desecratedAltar1061',button:'desecratedAltarReward',
  options:altarOptions,award:altarReward,log:altarRewardLog},
 L033:{action:'deposit',name:'Obsidian Deposit',label:'Obsidian Deposit',panel:'lavaVentObsidianDeposit1061',button:'lavaVentReward',
  options:depositOptions,award:depositReward,log:depositRewardLog},
 L035:{action:'workshop',name:'Forgotten Smith’s Workshop',label:'Workshop',panel:'forgottenForgeWorkshop1061',button:'forgottenForgeReward',
  options:workshopOptions,award:workshopReward,log:workshopRewardLog},
 L043:{action:'lost-traveler',name:lostTravelerName,label:lostTravelerName,panel:'foggyMeadowLostTraveler1061',button:'foggyMeadowReward',
  prepare:lostTravelerRoll,options:lostTravelerOptions,award:lostTravelerReward,log:lostTravelerLog},
 L045:{action:'roots',name:'Roots of Ages',label:'Roots of Ages',panel:'ancientOakRootsOfAges1061',button:'ancientOakReward',
  options:rootsOptions,award:rootsReward,log:rootsRewardLog,recipients:rootsRecipients},
 L046:{action:'fair-folks-gift',name:fairFolksGiftName,label:fairFolksGiftName,panel:'feyCrossingFairFolksGift1061',button:'feyCrossingReward',
  options:feyGiftOptions,award:feyGiftReward,log:feyGiftLog,recipients:feyGiftRecipients,targetChoices:['cleanse'],targetLabel:'Hero to cleanse',
  arrivalDuringCombat:true},
 L049:{action:'forgotten-runes',name:portalRunes,label:portalRunes,panel:'ancientPortalForgottenRunes1061',button:'ancientPortalReward',cost:1,
  options:portalOptions,award:portalReward,log:portalRewardLog,recipients:portalRecipients},
 L050:{action:'dragon-hoard',name:dragonHoardName,label:'Hoard',panel:'ancientDragonHoard1061',button:'ancientDragonHoardReward',
  options:dragonHoardOptions,award:dragonHoardReward,log:depositRewardLog},
};
const afterEncounterReward=id=>Object.hasOwn(afterEncounterRewards,id)?afterEncounterRewards[id]:null;
const oakKey='ancientOak1061';
const oakScope=g=>JSON.stringify([scope(g),g?.campaign?.questAttempt??null,g?.questTransitionAuthority33626?.epoch??null]);
const openOak=(g,tileKey)=>{
 const tile=g?.tiles?.[tileKey];
 return tile?.id==='L045'&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown&&!g.campaign?.downtime&&!g.campaign?.campaignEnded;
};
function oakState(g,create=false){
 const id=oakScope(g);
 if(g[oakKey]?.scope===id)return g[oakKey];
 if(create)return (g[oakKey]={scope:id});
 return {};
}
function harmfulHere(g,h){
 return [...new Set(status().conditions(status().body(g,h)).map(status().name).filter(status().isHarmful))];
}
function oakOptions(g,h,kind,record){
 if(!record||record.hero!==h||record.round!==Number(g.round)||record.choice||g.phase!=='Hero Phase'||
    !live(g,h)||!openOak(g,record.tileKey)||kind==='guardian'&&keyOf(g,h)!==record.tileKey)return [];
 const targets=kind==='guardian'?here(g,record.tileKey):[h];
 const choices=targets.flatMap(target=>harmfulHere(g,target).map(condition=>({type:'cleanse',target,condition})));
 if(kind==='blessing'&&Number(status().body(g,h).hp)<status().maxHp(g,h))choices.unshift({type:'recover',target:h});
 return choices;
}
function oakReveal(g,tileKey,hero){
 if(!openOak(g,tileKey)||!live(g,hero)||Number(g.round)<=0||g.phase!=='Hero Phase')return false;
 const state=oakState(g,true);
 if(state.blessing)return false;
 state.blessing={hero,tileKey,round:Number(g.round)};
 if(!oakOptions(g,hero,'blessing',state.blessing).length)state.blessing.choice='none';
 return true;
}
function oakEntry(g,h,fromKey,{forced=false}={}){
 const tileKey=keyOf(g,h),round=Number(g.round);
 if(!fromKey||tileKey===fromKey||!openOak(g,tileKey)||!Number.isSafeInteger(round)||round<1||!(g.partyHeroes||[]).includes(h))return false;
 const state=oakState(g,true);
 if(state.guardian?.round===round)return false;
 state.guardian={hero:h,tileKey,round,forced:forced===true};
 if(g.phase==='Hero Phase'&&!oakOptions(g,h,'guardian',state.guardian).length)state.guardian.choice='none';
 return true;
}
function oakOffers(g,h){
 const state=oakState(g);
 return ['blessing','guardian'].flatMap(kind=>{
  const record=state[kind],options=oakOptions(g,h,kind,record);
  return options.length?[{kind,round:record.round,tileKey:record.tileKey,options}]:[];
 });
}
function chooseOak(g,h,{kind,action,tileKey,round,target,condition},{random=Math.random}={}){
 if(!['blessing','guardian'].includes(kind))return {error:'Choose an available Ancient Oak effect.'};
 const record=oakState(g)[kind],options=oakOptions(g,h,kind,record);
 if(!options.length||record.tileKey!==tileKey||record.round!==round)return {error:'That Ancient Oak choice is no longer available.'};
 const selected=options.find(row=>row.type===action&&row.target===target&&row.condition===condition);
 if(action!=='decline'&&!selected)return {error:'Choose an eligible Hero or Harmful Condition for this Ancient Oak effect.'};
 const result={kind,action,...(selected?.target&&{target:selected.target})};
 let enemyChanged=false;
 if(action==='recover')result.healed=healRules().heal(g,h,2,{random,actor:h},h);
 if(action==='cleanse'){
  const world=dep('./enemy-world-v1074.js','ascEnemyWorld1074');
  if(world?.removeHeroStatus)enemyChanged=world.removeHeroStatus(g,target,condition).enemyChanged;
  else status().remove(status().body(g,target),condition);
  result.condition=condition;
 }
 record.choice=result;
 return {ancientOak:result,patchChanged:true,...(enemyChanged&&{enemyChanged1074:true})};
}
function wisdomAvailable(g,h,pending){
 const origin=pending?.origin,tileKey=keyOf(g,h),roll=Number(pending?.baseRoll);
 return live(g,h)&&g.phase==='Hero Phase'&&openOak(g,tileKey)&&`${origin?.x},${origin?.y}`===tileKey&&
  (!pending?.kind||pending.kind==='encounter')&&pending?.severityMode==='rolled'&&Number.isInteger(roll)&&roll>=1&&roll<=6&&!pending.truePaths33621&&!pending.forewarned1058&&
  !pending.ancientWisdom1061&&!pending.enemyScouts1061?.decision&&!oakState(g).wisdom;
}
function rerollOakWisdom(g,h,pending,{random=Math.random}={}){
 if(!wisdomAvailable(g,h,pending))return {error:'Ancient Wisdom needs an unresolved die rolled here and can be used once per Quest.'};
 const index=pickRewardIndex(6,random);
 if(index<0)return {error:'Could not reroll the Severity die.'};
 const original=Number(pending.baseRoll),rolled=index+1;
 const severity=Math.max(1,Math.max(1,rolled+Number(pending.worldModifier||0))+Number(pending.ambush1061?.modifier||0)
  +Number(pending.regionalPressure1070??pending.heatMirageSunfall1070??0)-resourceExtras().travelReductionTotal(pending));
 const result={hero:h,original,rolled,round:Number(g.round),tileKey:keyOf(g,h)};
 oakState(g,true).wisdom=result;
 Object.assign(pending,{baseRoll:rolled,severity,roll:severity,ancientWisdom1061:result,
  text:severity<=2?pending.card.a:severity<=4?pending.card.b:severity<=6?pending.card.c:pending.card.d});
 return {ancientWisdom:result};
}
function preserveOak(before,next){
 const old=before?.[oakKey];
 if(old?.scope===oakScope(next))next[oakKey]=clone(old);
 else delete next[oakKey];
}
const terminal=g=>!g?.campaign?.currentQuest||g.campaign.campaignEnded||resource().terminal(g);
function store(g){const id=scope(g);if(g.firstVisit1061?.scope!==id)g.firstVisit1061={scope:id,entries:{}};return g.firstVisit1061}
function rows(g){return g?.firstVisit1061?.scope===scope(g)?g.firstVisit1061.entries||{}:{}}
function entry(g,k,h,{waiting=false,starting=false,roomEntry=false}={}){
 const t=g?.tiles?.[k],f=catalog[t?.id];
 if(!f?.title||!plans[t.id]||g.campaign?.campaignEnded||(!f.campaign&&terminal(g))||f.campaign&&campaignUsed(g,f.id)||!clear(t)||!live(g,h)||(!roomEntry&&keyOf(g,h)!==k&&!(f.campaign&&g.campaign?.downtime&&k==='0,0')))return false;
 // A legacy save with visited=true must never retroactively award a new benefit.
 if(t.visited&&!starting&&!f.campaign)return false;
 const all=store(g).entries;if(all[t.id]&&!(f.campaign&&all[t.id].stage==='expired'))return false;
 all[t.id]={id:t.id,key:k,hero:h,stage:waiting?'waiting':'ready',round:Number(g.round||1),starting:!!starting,arrived:keyOf(g,h)===k};return true
}
function finish(g,k){
 const t=g?.tiles?.[k],row=rows(g)[t?.id],caches=g?.firstVisitCacheSolo1061;
 const cache=caches?.scope===scope(g)&&caches.entries?.[t?.id];
 // These Arrivals follow the Encounter instructions and can open while its combat still blocks the reward.
 const arrivalDuringCombat=t?.id==='L043'||afterEncounterReward(t?.id)?.arrivalDuringCombat;
 if(!arrivalDuringCombat&&cache?.tileKey===k&&cache.stage!=='resolved'&&cache.stage!=='ready')return false;
 if(row?.stage==='waiting'){row.stage='ready';return true}return false;
}
function seed(g){
 if(!g||terminal(g)||Number(g.round)!==1)return false;
 const k='0,0',h=here(g,k)[0];if(!h)return false;
 const discovered=g.campaign?.currentQuest==='Q032'&&rememberSacredForge(g,k);
 return entry(g,k,h,{starting:true})||discovered;
}
function log(g,text){g.adventureLog??=[];g.adventureLog.unshift(text);if(g.adventureLog.length>1000)g.adventureLog.length=1000}
function z(g,h){return resource().zones(g,h)}
function cards(a){return Array.isArray(a)?a:[]}
const cardLabel=c=>String(c?.name||c?.Name||c?.title||c?.id||c||'Hero card');
const handCount=(g,h)=>cards(z(g,h)?.hand).length;
const drawCount=(g,h)=>cards(z(g,h)?.deck).length+cards(z(g,h)?.discard).length;
const flag=(u,n)=>status().has(u,n);
const split=s=>s.split('/');
function duration(s){return s==='r'||s==='rl'?'Until end of round.':'Until the end of your next turn.'}
function grant(g,h,token,rec,env){
 const [n,d]=token.split('@'),b=status().body(g,h),was=flag(b,n),a=status().application(b,n,{game:g,hero:h,random:env.random});
 if(!a.allowed)return false;
 if(!was)healRules().grant(g,h,n,{actor:rec.owner,random:env.random},rec.owner);
 if(!flag(b,n))return false;
 const source='FirstVisit1061:'+scope(g)+':'+rec.id;
 status().recordTemporaryApplication(b,n,{source,wasPresent:was,round:g.round,duration:d==='d'?status().definitions.byName[n].Duration:duration(d)});
 if(d==='l'||d==='rl'){
  const meta=b.statusDurations33628?.[n];for(const s of meta?.sources||[])if(s.source===source)s.firstVisitLocation1061=rec.key;
 }
 return true
}
// Expire only the temporary source, preserving unrelated permanent grants.
function expireLocation(g){let changed=false;for(const h of g?.partyHeroes||[]){const b=status().body(g,h);for(const [n,m] of Object.entries(b?.statusDurations33628||{})){if(!Array.isArray(m.sources))continue;const remain=m.sources.filter(s=>!s.firstVisitLocation1061||live(g,h)&&keyOf(g,h)===s.firstVisitLocation1061);if(remain.length===m.sources.length)continue;changed=true;if(remain.length)b.statusDurations33628[n]={...remain[remain.length-1],sources:remain};else status().remove(b,n)}}return changed}
function reconcile(g){
 if(!g)return false;let changed=expireLocation(g);if(g.campaign?.downtime&&catalog[g.tiles?.['0,0']?.id]?.campaign){const h=(g.partyHeroes||[]).find(h=>live(g,h));if(h&&entry(g,'0,0',h,{starting:true}))changed=true}
 const rs=rows(g);for(const rec of Object.values(rs)){
  if(['used','expired'].includes(rec.stage))continue;
  if((terminal(g)&&!catalog[rec.id]?.campaign)||g.campaign?.campaignEnded||rec.deferred&&(terminal(g)||Number(g.round)!==1)){rec.stage='expired';delete rec.steps;changed=true;continue}
  if(rec.deferred)continue;
  if(catalog[rec.id]?.campaign&&rec.stage==='ready'&&!siteHere(g,rec).length&&rec.arrived){rec.stage='expired';changed=true;continue}
  if(rec.stage==='reserved'&&(!live(g,rec.target)||keyOf(g,rec.target)!==rec.key||Number(g.round)>Number(rec.reserveRound)+1)){rec.stage='expired';changed=true}
  if(keyOf(g,rec.hero)===rec.key&&!rec.arrived){rec.arrived=true;changed=true} if(rec.stage==='ready'&&catalog[rec.id].timing==='arrival'&&!rec.starting&&(!live(g,rec.hero)||(rec.arrived||Number(g.round||1)>rec.round)&&keyOf(g,rec.hero)!==rec.key)){rec.stage='expired';changed=true} if(rec.stage==='steps'&&!selectedTargetLegal(g,rec)){rec.stage='expired';delete rec.steps;delete rec.pending;changed=true}
 }
 return changed
}
function expireReserved(g,h){for(const row of Object.values(rows(g)))if(row.stage==='reserved'&&row.target===h&&Number(g.round)>Number(row.reserveRound)){row.stage='expired';delete row.steps}}
function preserve(before,next){if(!before||!next)return;if(instance(before)===instance(next)&&campaignState(before,false))next.firstVisitCampaign1063=clone(before.firstVisitCampaign1063);else delete next.firstVisitCampaign1063;if(scope(before)===scope(next)&&before.firstVisit1061?.scope===scope(before))next.firstVisit1061=clone(before.firstVisit1061);else delete next.firstVisit1061}
function ready(g,rec){
 if(!rec)return false;if(rec.deferred)return !terminal(g)&&Number(g.round)===1&&live(g,rec.owner)&&rec.stage==='steps';
 if(!plans[rec.id]||!g.tiles?.[rec.key]||g.tiles[rec.key].id!==rec.id)return false;
 const f=catalog[rec.id];if(f.campaign){if(campaignUsed(g,rec.id)||!serviceAvailable(g,rec))return false}else if(terminal(g))return false;
 if(f.timing==='clear'&&!clear(g.tiles[rec.key]))return false;
 if(gateNeeded(g.tiles[rec.key]))return false;
 return rec.starting||f.timing==='clear'?siteHere(g,rec).length>0:live(g,rec.hero)&&keyOf(g,rec.hero)===rec.key
}
function recipient(g,rec,opt,actor,target){
 if(!live(g,actor)||!live(g,target)||(opt.target==='j'?!remoteRecipient(g,rec,actor,target):siteKey(g,target,rec)!==rec.key))return false;
 const f=catalog[rec.id];
 // Arrival actor owns the choice; Once clear can be settled by a living Hero here.
 if(rec.stage==='reserved'||rec.stage==='steps')return actor===rec.owner&&target===rec.target;
 if(rec.id==='L179'&&opt.target!=='j'&&adjacentHeroes(g,actor,rec).length)return false;
 if(rec.id==='L070'&&!clear(g.tiles?.[rec.key]))return false;
 if(f.timing==='arrival'&&!rec.starting&&actor!==rec.hero)return false;
 if(f.timing==='clear'&&siteKey(g,actor,rec)!==rec.key)return false;
 if(opt.target==='s'&&target!==(rec.starting?actor:rec.hero))return false;
 if(opt.steps.some(x=>x.startsWith('a'))&&target!==actor)return false;
 const present=siteHere(g,rec);
 if(opt.target==='o'&&target===actor)return false;
 if(opt.target==='l'&&(target!==actor||present.some(h=>h!==actor)))return false;
 if(opt.target==='f'&&(target===actor||handCount(g,target)>=handCount(g,actor)))return false;
 if(opt.target==='z'&&(target!==actor||present.some(h=>h!==actor&&handCount(g,h)<handCount(g,actor))))return false;
 return true
}
function canInspect(g,kind){
 const d=kind==='K'||kind==='E'?g.encDeck:['P','T'].includes(kind)?g.pool:g.searchDeck;
 if(!Array.isArray(d)||!d.length)return false;
 // Never expose explicitly fixed, scripted, sealed cards or a suppressed stack.
 if((kind==='K'||kind==='E')&&g.campaign?.activeEvent==='WE008')return false;
 if(['P','T'].includes(kind)&&(g.fixedExplorationDeck||g.sealedExplorationDeck||g.scriptedExplorationDeck))return false;
 if(['S','Q'].includes(kind)&&(g.fixedSearchDeck||g.sealedSearchDeck||g.scriptedSearchDeck))return false;
 return !d.some(c=>c?.sealed||c?.scripted||c?.fixed===true||c?.fixedSeverity!=null&&c.fixedSeverity!==''||c?.fixedOrder===true)&&!g.fixedEncounterDeck&&!g.sealedEncounterDeck&&!g.scriptedEncounterDeck
}
function label(s){const c=s[0],v=s.slice(1);switch(c){case'i':return 'Choose a printed effect';case'k':return 'Choose a printed service';case'A':return 'Transfer eligible '+(v==='1'?'Consumable or Crafting Material':'Consumable')+' to an adjacent Hero';case'Y':return 'Take '+v.split(':')[1]+' from '+(v[0]==='L'?'Loot deck':'Loot discard');case'W':return 'Name a Hero card before revealing the top card';case'e':return 'Remove '+v.replaceAll('/',' or ')+' if present';case'd':return 'Draw '+v+' Hero card(s)';case'x':case'X':return (c==='X'?'Entering Hero discards ':'Discard ')+v+' Hero card(s)';case'b':return 'Put '+v+' hand card(s) on bottom';case't':return 'Put '+v+' hand card(s) on top';case'r':return 'Remove '+v.replaceAll('/',' or ');case'R':return 'Remove '+v.replaceAll('/',' and ');case'o':return 'Optionally remove '+v.replaceAll('/',' or ');case'j':return 'Remove '+v+' if present';case'g':case'c':return 'Gain '+v.split('@')[0];case'h':return 'Recover '+v+' Health';case'p':return 'Pay '+v+' Gold';case'G':return 'Gain '+v+' Gold';case'a':return 'Spend '+v+' Action';case'u':case'U':return v.startsWith('?')?'Must have at least 2 Health':(c==='U'?'Entering Hero pays ':'Pay ')+v+' Health';case'S':return 'Inspect top Search cards without moving them';case'Q':return 'Inspect and reorder top Search cards';case'P':return 'Inspect top Exploration cards, discard one and reorder remaining';case'T':return 'Inspect top Exploration cards and keep or move to bottom';case'J':return 'Inspect top Hero card and choose top or bottom';case'I':return 'Inspect/reorder up to '+v+' Hero cards';case'K':return 'Inspect '+v+' Encounter card(s) without moving them';case'F':return 'Put a card from discard on top of Hero deck';case'V':return 'Return a card from discard to hand';case'Z':return 'Roll 1d6 for the printed result';case'q':return 'Cycle up to '+v+' hand cards through bottom of deck';case'w':return 'Discard up to '+v+' then draw that many';case'y':return 'Discard up to '+v+' to recover that much Health';case'v':return 'Choose a card from discard, discard '+v+' from hand, recover chosen card';case'D':return 'Inspect top '+v+', discard any, reorder rest';case'N':case'n':return 'Inspect top '+v+', '+(c==='n'?'optionally ':'')+'move one to bottom, reorder rest';case'M':return 'Take one of top '+v+', rest to bottom';case'O':return 'Inspect bottom '+v+', one to top, reorder rest';case'm':return 'Shuffle 1–'+v+' chosen discard cards into deck';case'H':return 'A second Hero here recovers '+v+' Health';case'C':return 'Entering Hero removes '+v;case'B':return 'Entering Hero puts one discard card on bottom';case'!':return 'Must not already have '+v;default:return s}}
function available(g,rec,opt,h,env={}){
 const actor=env.actor||rec.owner||rec.hero,b=status().body(g,h),payer=status().body(g,actor),zs=z(g,h)||{},za=z(g,actor)||{},actions=Number(b?.actions||0)-Number(b?.attackOnlyActions||0);
 let hand=cards(zs.hand).length,deck=cards(zs.deck).length,discard=cards(zs.discard).length,gold=Number(g.gold||0),hp=Number(b?.hp||0),actorHand=cards(za.hand).length,actorDiscard=cards(za.discard).length;
 if(!live(g,h)||!live(g,actor))return false;
 if(rec.id==='L072'&&!searchPermitted(g,rec))return false;
 if(rec.id==='L090'&&opt.steps[0].startsWith('g')&&!facilityOK(g,rec))return false;
 if(rec.id==='L090'&&opt.steps[0].startsWith('b')&&!canHeal(g,h))return false;
 if(rec.id==='L178'&&(encounterRules()?.campaign(g)!==5||!cards(g.encDeck).every(c=>encounterRules().cardCampaign(c)===5)))return false;
 for(const step of opt.steps){
  const c=step[0],v=step.slice(1),n=Number(v);
  if(c==='d'){if(deck+discard<n)return false;if(deck<n){deck+=discard;discard=0}deck-=n;hand+=n}
  else if(['x','b','t'].includes(c)){if(hand<n)return false;hand-=n;if(c==='x')discard+=n;else deck+=n}
  else if(c==='X'){if(actor===h){if(hand<n)return false;hand-=n;discard+=n}else{if(actorHand<n)return false;actorHand-=n;actorDiscard+=n}}
  else if(c==='h'){const max=status().maxHp(g,h);if(hp>=max&&opt.steps.length===1||b.noHealUntilTurnEnd||b.noHealUntilRound===g.round)return false}
  else if(c==='p'){if(gold<n)return false;gold-=n}
  else if(c==='u'||c==='U'){if(v.startsWith('?')){if(hp<=Number(v.slice(1)))return false}else if(c==='U'){if(Number(payer.hp)<=n)return false}else{if(hp<=n)return false;hp-=n}}
  else if(c==='r'||c==='R'){if(!split(v).some(n=>flag(b,n)))return false}
  else if(c==='C'){if(!flag(payer,v))return false}
  else if(c==='!'){if(flag(b,v))return false}
  else if(c==='a'){if(status().actionError(b))return false;if(!env.allowReservation&&((env.requireActive&&env.turnHero!==h)||(env.turnHero&&env.turnHero!==h)||actions<n))return false}
  else if(['I','J','D','N','n','M','O'].includes(c)&&deck<1||['K','E','P','T','S','Q'].includes(c)&&!canInspect(g,c))return false;
  else if(c==='q'||c==='w'||c==='y'){if(hand<1)return false}
  else if(c==='v'){if(discard<1||hand<n)return false}
  else if(c==='F'||c==='V'||c==='m'){if(discard<1)return false;if(c==='V'){discard--;hand++}else if(c==='F'){discard--;deck++}else{deck+=Math.min(n,discard);discard-=Math.min(n,discard)}}
  else if(c==='B'){if(actorDiscard<1)return false}
  else if(c==='H'){if(!here(g,rec.key).some(x=>x!==h))return false}
  else if(c==='g'||c==='c'){if(!status().definitions.byName[v.split('@')[0]]||c==='c'&&flag(b,v.split('@')[0]))return false;if(rec.id==='L143'&&v.startsWith('Elevated@')&&!rangedWeapons.has(g.equipped?.[h]?.Weapon))return false}
  else if(c==='i'){if(!ordinaryChoices(g,rec,h,env).length)return false}
  else if(c==='k'){if(!serviceChoices(g,rec,h).length)return false}
  else if(c==='A'){if(!transferOptions(g,h,v==='1').length)return false}
  else if(c==='Y'){const q=exactLootSource(g,v);if(!q||!q.deck.some(x=>lootId(x)===q.id&&(typeof x==='string'||(!x?.sealed&&!x?.fixed&&!x?.scripted)))||!canCarry(g,h,q.id))return false}
  else if(c==='W'){if(!deck||!namedCards(g,h).length)return false}
  else if(c==='S'){if(!searchPermitted(g,rec)||!canInspect(g,c))return false}
  else if(!['d','x','b','t','X','h','p','u','U','r','R','o','j','C','!','a','I','J','K','E','P','T','S','Q','F','V','g','c','G','Z','q','w','y','v','D','N','n','M','O','m','B','H','A','Y','W','e'].includes(c))return false;
 }
 return true
}
function offers(g,actor,env={}){
 reconcile(g);const out=[];
 for(const rec of Object.values(rows(g))){
  if(!['ready','reserved','steps'].includes(rec.stage)||!ready(g,rec))continue;
  if(rec.stage==='steps'||rec.stage==='reserved'){if(rec.owner===actor)out.push({id:rec.id,key:rec.key,stage:rec.stage,target:rec.target,title:catalog[rec.id].title,pending:clone(rec.pending),option:rec.option,description:catalog[rec.id].description});continue}
  const options=[];plans[rec.id].forEach((opt,index)=>{for(const target of (opt.target==='j'?g.partyHeroes||[]:siteHere(g,rec))){if(!recipient(g,rec,opt,actor,target)||!available(g,rec,opt,target,{...env,actor,allowReservation:true}))continue;options.push({index,target,label:opt.steps.map(label).join(' · ')})}});
  if(catalog[rec.id]?.campaign&&!options.length)continue;
  if((catalog[rec.id].timing==='arrival'&&(rec.hero===actor||rec.starting&&here(g,rec.key).includes(actor)))||catalog[rec.id].timing==='clear'&&siteHere(g,rec).includes(actor))out.push({id:rec.id,key:rec.key,stage:'ready',title:catalog[rec.id].title,description:catalog[rec.id].description,options})
 }
 return out
}
function promptFor(rec,kind,options,extra={}){rec.pending={kind,options,...extra};return {pending:clone(rec.pending)}}
const rand=env=>env.random||Math.random;
function shuffled(a,env){for(let i=a.length-1;i>0;i--){const j=Math.floor(rand(env)()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function advance(g,rec,env={}){
 const h=rec.target,b=status().body(g,h),zs=z(g,h)||{},owner=rec.owner,za=z(g,owner)||{};
 while(rec.steps.length){
  const step=rec.steps[0],c=step[0],v=step.slice(1),n=Number(v);
  if(['x','b','t','X'].includes(c))return promptFor(rec,c,cards(c==='X'?za.hand:zs.hand).map(cardLabel),{count:n});
  if(c==='F'||c==='V'||c==='B'){
   if(c==='V'&&(v==='rand'||v==='top')){const i=v==='rand'?Math.floor(rand(env)()*zs.discard.length):zs.discard.length-1;if(i>=0)zs.hand.push(zs.discard.splice(i,1)[0])}
   else if(v==='chosen'){const i=rec.discardIndex;if(zs.discard[i]===undefined)return {error:'The reserved discard card is no longer present.'};zs.hand.push(zs.discard.splice(i,1)[0]);delete rec.discardIndex}
   else return promptFor(rec,c,cards(c==='B'?za.discard:zs.discard).map(cardLabel),{count:1})
  }
  if(c==='v')return promptFor(rec,'v',cards(zs.discard).map(cardLabel),{count:1,cost:n});
  if(['q','w','y'].includes(c))return promptFor(rec,c,cards(zs.hand).map(cardLabel),{min:0,max:Math.min(n,zs.hand.length)});
  if(c==='m')return promptFor(rec,c,cards(zs.discard).map(cardLabel),{min:1,max:Math.min(n,zs.discard.length)});
  if(['I','D','N','n','M','O'].includes(c)){const list=c==='O'?cards(zs.deck).slice(-n):cards(zs.deck).slice(0,n);if(list.length)return promptFor(rec,c,list.map(cardLabel),c==='D'?{min:0,max:list.length,order:true}:{count:c==='M'?1:list.length,order:c!=='M',...(c==='n'?{allowBottom:true}:{})})}
  if(['P','T','S','Q'].includes(c)){const deck=['P','T'].includes(c)?g.pool:g.searchDeck,list=deck.slice(0,n);if(c==='S')return promptFor(rec,c,list.map(cardLabel),{count:0});if(c==='T')return promptFor(rec,c,['Keep on top: '+list.map(cardLabel).join(' / '),'Move to bottom: '+list.map(cardLabel).join(' / ')],{count:1,length:list.length});if(c==='P')return promptFor(rec,c,list.map(cardLabel),{count:list.length,order:true});return promptFor(rec,c,list.map(cardLabel),{count:list.length,order:true})}
  if(c==='i'){const list=ordinaryChoices(g,rec,h,env);if(!list.length)return {error:'No eligible choice remains.'};return promptFor(rec,c,list.map(q=>q.label),{count:1,choices:list.map(q=>q.key)})}
  if(c==='k'){const list=serviceChoices(g,rec,h);if(!list.length)return {error:'No eligible service remains.'};return promptFor(rec,c,list.map(x=>x.label),{count:1,choices:list.map(x=>x.key)})}
  if(c==='A'){const list=transferOptions(g,h,v==='1');return promptFor(rec,c,list.map(x=>x.label),{count:1,choices:list})}
  if(c==='Y'){const q=exactLootSource(g,v),i=q?.deck.findIndex(x=>lootId(x)===q.id&&(typeof x==='string'||(!x?.sealed&&!x?.fixed&&!x?.scripted)));if(!q||i<0||!canCarry(g,h,q.id))return {error:'The exact Loot copy is no longer available.'};q.deck.splice(i,1);if(q.src==='L')shuffled(q.deck,env);addLoot(g,h,q.id)}
  if(c==='W')return promptFor(rec,c,namedCards(g,h),{count:1});
  if(c==='e'){const list=split(v).filter(n=>flag(b,n));if(list.length>1)return promptFor(rec,c,list,{count:1});if(list.length)status().remove(b,list[0])}
  if(c==='J'){return promptFor(rec,'J',['Keep '+cardLabel(zs.deck[0])+' on top','Move '+cardLabel(zs.deck[0])+' to bottom'],{count:1})}
  if(c==='K'||c==='E'){const list=cards(g.encDeck).slice(0,n);if(list.length)return promptFor(rec,c,list.map(cardLabel),{count:c==='K'?0:list.length,order:c==='E'})}
  if(c==='H'){const list=here(g,rec.key).filter(x=>x!==h);return promptFor(rec,'H',list,{count:1,amount:n})}
  if(c==='r'||c==='o'){const list=split(v).filter(n=>flag(b,n));if(list.length>1)return promptFor(rec,c,list,{count:1,optional:c==='o'});if(list.length===1){if(c==='o')return promptFor(rec,c,list,{count:1,optional:true});status().remove(b,list[0]);}}
  if(c==='j')status().remove(b,v);
  if(c==='R')for(const x of split(v))status().remove(b,x);
  if(c==='C')status().remove(status().body(g,owner),v);
  if(c==='d')healRules().draw(g,h,n,{random:env.random});
  if(c==='h')healRules().heal(g,h,n,{random:env.random},owner);
  if(c==='p')g.gold=Number(g.gold||0)-n;
  if(c==='G')g.gold=Number(g.gold||0)+n;
  if(c==='a'&&!(rec.id==='L219'&&rec.steps[1]?.startsWith('i')))b.actions=Number(b.actions||0)-n;
  if(c==='u'&&!v.startsWith('?'))b.hp=Number(b.hp)-n;
  if(c==='U')status().body(g,owner).hp-=n;
  if(c==='g')grant(g,h,v,rec,env);
  if(c==='c'&&!grant(g,h,v,rec,env)){rec.steps=[];break}
  if(c==='Z'){const die=1+Math.floor(rand(env)()*6);if(v==='U'){if(die<=2)b.hp=Math.max(1,Number(b.hp)-1);else healRules().draw(g,h,2,{random:env.random})}else if(v==='H'){if(die<=2)b.hp=Math.max(1,Number(b.hp)-1);else healRules().heal(g,h,die<=4?2:3,{random:env.random},owner)}else{const amount=Number(split(v)[die-1])||0;g.gold=Number(g.gold||0)+amount;log(g,'FIRST VISIT: gained '+amount+' Gold.')}log(g,'FIRST VISIT: rolled '+die+'.')}
  rec.steps.shift()
 }
 rec.stage='used';markUsed(g,rec);delete rec.pending;delete rec.steps;const outcome=rec.outcome||{};delete rec.outcome;log(g,'FIRST VISIT — '+catalog[rec.id].title+' resolved by '+h+'.');return {resolved:true,...outcome}
}
function execute(g,actor,cmd={},env={}){
 reconcile(g);
 if(cmd.feature==='L024'&&['disrupt-ritual','unstable-magic'].includes(cmd.action))return ritualAction(g,actor,cmd,env);
 if(cmd.action==='portal-activate'&&cmd.feature==='L049'){
  const portal=q035PortalActivation(g,actor,env);
  if(!portal)return {error:'Activate the cleared Heartshaft portal during your turn for 1 Action.'};
  portal.body.actions--;
  portal.origin.gatewayActivated1063=portal.origin.gatewayActivated=true;
  log(g,`${actor} activates the Ancient Portal at ${portal.origin.name}.`);
  return {resolved:true,gate:true};
 }
 if(cmd.feature==='L049'&&['portal-stabilizer','portal-teleport'].includes(cmd.action))
  return teleportPortal(g,actor,cmd.destination,env,cmd.action==='portal-stabilizer');
 if(cmd.action==='portal-craft'&&cmd.feature==='L049')return workPortalStabilizer(g,actor,env);
 if(cmd.action==='gate')return gateInteract(g,actor,String(cmd.feature||''),env);
 const rec=rows(g)[String(cmd.feature||'')];if(!rec||!ready(g,rec))return {error:'This First Visit feature is not available.'};
 const opt=plans[rec.id]?.[Number(cmd.option)],operation=String(cmd.action||'');
 if(rec.stage==='ready'){
  const offer=offers(g,actor,env).find(x=>x.id===rec.id);
  if(!offer)return {error:'Only an eligible Hero may choose this feature.'};
  if(operation==='decline'){rec.stage='used';rec.declined=true;rec.owner=actor;markUsed(g,rec);log(g,'FIRST VISIT — '+catalog[rec.id].title+' declined.');return {resolved:true,declined:true}}
  if(operation!=='choose'||!Number.isInteger(cmd.option)||!offer.options.some(x=>x.index===cmd.option&&x.target===cmd.target)||!opt)return {error:'Choose an available printed option.'};
  const target=cmd.target;
  rec.option=cmd.option;rec.owner=actor;rec.target=target;rec.remoteTarget=opt.target==='j';rec.steps=opt.steps.slice();
  if(!available(g,rec,opt,target,{...env,actor})){
   if(!opt.steps.some(x=>x.startsWith('a')))return {error:'The option is no longer legal.'};
   rec.stage='reserved';rec.reserveRound=Number(g.round);return {reserved:true}
  }
  rec.stage='steps';return advance(g,rec,env)
 }
 if(rec.owner!==actor)return {error:'Another Hero owns this First Visit choice.'};
 if(!rec.deferred&&!selectedTargetLegal(g,rec))return {error:'The selected Hero is no longer eligible at the feature.'};
 if(rec.stage==='reserved'){
  if(operation!=='resume')return {error:'Resume the reserved printed Action on its Hero turn.'};
  const option=plans[rec.id][rec.option];if(!available(g,rec,option,rec.target,{...env,actor}))return {error:'Reserved option is not yet legal or affordable.'};
  rec.stage='steps';return advance(g,rec,env)
 }
 if(rec.stage!=='steps'||operation!=='pick'||!rec.pending)return {error:'The First Visit choice is already resolved.'};
 const p=rec.pending,step=rec.steps[0],v=step.slice(1),idx=cmd.indices,source=rec.target,zs=z(g,source),za=z(g,rec.owner),b=status().body(g,source);
 const min=p.min??(p.optional?0:p.count),max=p.max??p.count;
 if(!Array.isArray(idx)||idx.some(i=>!Number.isInteger(i)||i<0||i>=p.options.length)||new Set(idx).size!==idx.length||idx.length<min||idx.length>max)return {error:'Select the required number of distinct cards or conditions.'};
 if(rec.deferred){
  const deck=p.kind==='deferredHero'?zs.deck:p.kind==='deferredPool'?g.pool:g.encDeck,original=cards(deck).slice(0,p.count);
  if(original.length!==p.count||original.some((c,i)=>cardLabel(c)!==p.options[i]))return {error:'The setup deck changed.'};
  const order=idx.map(i=>original[i]);
  if(p.kind==='deferredHero'){const picked=order.shift();deck.splice(0,p.count,...order);zs.hand.push(picked)}
  else if(p.kind==='deferredPool'){const bottom=order.pop();deck.splice(0,p.count,...order);deck.push(bottom)}
  else if(p.kind==='deferredEnc'){if(cmd.bottom===true){const bottom=order.pop();deck.splice(0,p.count,...order);deck.push(bottom)}else if(idx.some((v,i)=>v!==i))return {error:'Keep the Encounter order or move one card to the bottom.'}}
  rec.stage='used';delete rec.pending;delete rec.steps;log(g,'FIRST VISIT: deferred '+catalog[rec.id].title+' resolved.');return {resolved:true}
 }
 if(p.kind==='i'){const wanted=p.choices?.[idx[0]],q=ordinaryChoices(g,rec,source,env).find(x=>x.key===wanted);if(!q)return {error:'The choice is no longer available.'};const result=applyOrdinary(g,rec,source,q,env);if(result.error)return result}
 else if(p.kind==='k'){const wanted=p.choices?.[idx[0]],q=serviceChoices(g,rec,source).find(x=>x.key===wanted);if(!q)return {error:'The service is no longer available.'};const result=applyService(g,rec,source,q,env);if(result.error)return result}
 else if(['x','b','t','X','q','w','y'].includes(p.kind)){
  const zz=p.kind==='X'?za:zs,selected=idx.map(i=>zz.hand[i]);if(selected.some(x=>x===undefined))return {error:'The hand changed.'};for(const i of [...idx].sort((a,b)=>b-a))zz.hand.splice(i,1);
  if(['x','X','w','y'].includes(p.kind))zz.discard.push(...selected);else if(['b','q'].includes(p.kind))zz.deck.push(...selected);else zz.deck.unshift(...selected);
  if(p.kind==='q'||p.kind==='w')healRules().draw(g,source,selected.length,{random:env.random});
  if(p.kind==='y')healRules().heal(g,source,selected.length,{random:env.random},rec.owner)
 }else if(p.kind==='F'||p.kind==='V'||p.kind==='B'){
  const zz=p.kind==='B'?za:zs,chosen=zz.discard[idx[0]];if(chosen===undefined)return {error:'The discard pile changed.'};zz.discard.splice(idx[0],1);if(p.kind==='F')zz.deck.unshift(chosen);else if(p.kind==='B')zz.deck.push(chosen);else zz.hand.push(chosen)
 }else if(p.kind==='v'){
  rec.discardIndex=idx[0];rec.steps.splice(1,0,'x'+p.cost,'Vchosen');
 }else if(p.kind==='m'){
  const selected=idx.map(i=>zs.discard[i]);if(selected.some(x=>x===undefined))return {error:'The discard pile changed.'};for(const i of [...idx].sort((a,b)=>b-a))zs.discard.splice(i,1);zs.deck.push(...selected);shuffled(zs.deck,env)
 }else if(['I','D','N','n','M','O'].includes(p.kind)){
  const length=p.options.length,original=p.kind==='O'?zs.deck.slice(-length):zs.deck.slice(0,length);
  if(original.length!==length)return {error:'The deck changed.'};
  if(p.kind==='D'){const keep=idx.map(i=>original[i]),discard=original.filter((_,i)=>!idx.includes(i));zs.deck.splice(0,length,...keep);zs.discard.push(...discard)}
  else if(p.kind==='N'||p.kind==='n'){const order=idx.map(i=>original[i]),bottom=p.kind==='N'||cmd.bottom===true;if(bottom){const last=order.pop();zs.deck.splice(0,length,...order);zs.deck.push(last)}else zs.deck.splice(0,length,...order)}
  else if(p.kind==='M'){const chosen=original[idx[0]],rest=original.filter((_,i)=>i!==idx[0]);zs.deck.splice(0,length);zs.hand.push(chosen);zs.deck.push(...rest)}
  else if(p.kind==='O'){const order=idx.map(i=>original[i]),top=order.shift();zs.deck.splice(zs.deck.length-length,length,...order);zs.deck.unshift(top)}
  else zs.deck.splice(0,length,...idx.map(i=>original[i]))
 }else if(p.kind==='A'){const q=p.choices?.[idx[0]],options=transferOptions(g,source,v==='1');if(!q||!options.some(x=>x.target===q.target&&x.id===q.id))return {error:'The transfer is no longer legal.'};if(!removeLoot(g,source,q.id)||!addLoot(g,q.target,q.id))return {error:'The inventory changed.'}
 }else if(p.kind==='W'){if(!zs.deck.length)return {error:'Hero deck is empty.'};if(cardLabel(zs.deck[0])===p.options[idx[0]])healRules().draw(g,source,1,{random:env.random});else{zs.deck.push(zs.deck.shift());grant(g,source,'Dazed@n',rec,env)}}
 else if(p.kind==='e'){if(idx.length)status().remove(b,p.options[idx[0]])}
 else if(p.kind==='Q'){const original=g.searchDeck.slice(0,p.count);if(!canInspect(g,'Q')||original.length!==p.count)return {error:'Search deck is no longer eligible.'};g.searchDeck.splice(0,p.count,...idx.map(i=>original[i]))
 }else if(p.kind==='T'){if(!canInspect(g,'T'))return {error:'Exploration deck is no longer eligible.'};if(idx[0]===1)g.pool.push(...g.pool.splice(0,p.length))
 }else if(p.kind==='P'){if(!canInspect(g,'P'))return {error:'Exploration deck is no longer eligible.'};const list=g.pool.slice(0,p.count);if(list.length!==p.count)return {error:'Exploration deck changed.'};const order=idx.map(i=>list[i]),discard=order.pop();g.pool.splice(0,p.count,...order);(store(g).explorationDiscard??=[]).push(discard)
 }else if(p.kind==='J'){if(!zs.deck.length)return {error:'The deck changed.'};if(idx[0]===1)zs.deck.push(zs.deck.shift())
 }else if(p.kind==='E'){const original=g.encDeck.slice(0,p.count);g.encDeck.splice(0,p.count,...idx.map(i=>original[i]))}
 else if(p.kind==='r'||p.kind==='o'){if(idx.length)status().remove(b,p.options[idx[0]])}
 else if(p.kind==='H'){const target=p.options[idx[0]];if(!live(g,target)||keyOf(g,target)!==rec.key)return {error:'The second Hero is no longer here.'};healRules().heal(g,target,p.amount,{random:env.random},rec.owner)}
 rec.steps.shift();delete rec.pending;return advance(g,rec,env)
}
function blocking(g,h,{includeOak=true}={}){return includeOak&&oakOffers(g,h).length>0||Object.values(rows(g)).some(rec=>rec.stage==='steps'&&(rec.deferred||rec.owner===h)&&ready(g,rec))}
function arrivalPending(g,hero,key){
 const rec=rows(g)[g.tiles?.[key]?.id],feature=catalog[rec?.id];
 return !!(rec&&rec.key===key&&rec.hero===hero&&!rec.starting&&feature?.timing==='arrival'&&!feature.campaign&&
  (rec.stage==='waiting'||rec.stage==='ready'&&ready(g,rec)));
}
function audit(){return {catalog:Object.keys(catalog).length,named:Object.values(catalog).filter(x=>x.title).length,automated:Object.keys(plans).length,referenceOnly:Object.values(catalog).filter(x=>x.title&&!plans[x.id]).map(x=>x.id)}}
return {ordinaryRewardEquipment,drawRewardEquipment,drawRewardLoot,partyLootDraw,ritualCircle,ritualTokens,ritualSearchBlocked,ritualRoundSites,ritualRoundEnd,ritualReveal,ritualRevealChoice,ritualDisruptError,preserveRitualCircle,q006PurificationField,q006RitualPurification,purifiedTotemCore,markPurifiedTotemCore,portalStabilizer,isRevealedPortal,portalCraftOffer,q035PortalActivation,portalTargets,preservePortalStabilizer,catalog,plans,scope,rows,store,entry,finish,seed,setupDeferred,campaignState,campaignUsed,sacredForgeDiscovered,rememberSacredForge,serviceChoices,serviceAvailable,serviceSiteOpen,ordinaryChoices,gateOptions,gateNeeded,reconcile,expireReserved,expireLocation,preserve,offers,execute,audit,clear,here,blocking,arrivalPending,cacheName,cacheLootFits,cacheReward,cacheRewardLog,headstoneEntry,headstoneCanBegin,headstoneSearchIds,afterEncounterReward,afterEncounterRewardName,settleEncounterReward,rockyPassSearchSource,rockyPassFallback,workshopName,workshopOptions,workshopReward,workshopRewardLog,depositName,depositOptions,depositReward,depositRewardLog,oakReveal,oakEntry,oakOffers,chooseOak,wisdomAvailable,rerollOakWisdom,preserveOak};
});
