// Ascendance 3.36.26 — validated, atomic next-Quest setup contract.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ascQuestTransitionRules33626=api})(globalThis,()=>{
'use strict';
const HEROES={"Elara":{"maxHp":10,"equipment":{"Weapon":"EQ021","Armor":"EQ086","Shield":null,"Offhand":null,"Accessory":["EQ105"]}},"Vaelis":{"maxHp":7,"equipment":{"Weapon":"EQ061","Armor":"EQ095","Shield":null,"Offhand":null,"Accessory":["EQ106"]}},"Rowan":{"maxHp":9,"equipment":{"Weapon":"EQ045","Armor":"EQ082","Shield":null,"Offhand":null,"Accessory":["EQ100"]}},"Thorne":{"maxHp":9,"equipment":{"Weapon":"EQ061","Armor":"EQ095","Shield":null,"Offhand":null,"Accessory":["EQ098"]}},"Cassian":{"maxHp":9,"equipment":{"Weapon":"EQ037","Armor":"EQ081","Shield":null,"Offhand":null,"Accessory":["EQ098"]}},"Kael":{"maxHp":9,"equipment":{"Weapon":null,"Armor":null,"Shield":null,"Offhand":null,"Accessory":["EQ098"]}},"Mira":{"maxHp":9,"equipment":{"Weapon":"EQ053","Armor":"EQ083","Shield":null,"Offhand":null,"Accessory":["EQ100"]}},"Malachar":{"maxHp":7,"equipment":{"Weapon":"EQ121","Armor":"EQ136","Shield":null,"Offhand":null,"Accessory":["EQ139","EQ140"]}},"Garruk":{"maxHp":12,"equipment":{"Weapon":"EQ130","Armor":"EQ137","Shield":null,"Offhand":null,"Accessory":["EQ140"]}},"Veyra":{"maxHp":8,"equipment":{"Weapon":"EQ123","Armor":"EQ135","Shield":null,"Offhand":null,"Accessory":["EQ141"]}},"Mordren":{"maxHp":8,"equipment":{"Weapon":"EQ123","Armor":"EQ135","Shield":null,"Offhand":null,"Accessory":["EQ139"]}},"Lucien":{"maxHp":9,"equipment":{"Weapon":"EQ133","Armor":"EQ138","Shield":null,"Offhand":null,"Accessory":["EQ143"]}},"Asha":{"maxHp":9,"equipment":{"Weapon":"EQ124","Armor":"EQ137","Shield":null,"Offhand":null,"Accessory":["EQ141"]}},"Aldric":{"maxHp":14,"equipment":{"Weapon":"EQ003","Armor":"EQ086","Shield":"EQ078","Offhand":null,"Accessory":[]}},"Lyra":{"maxHp":8,"equipment":{"Weapon":"EQ037","Armor":"EQ082","Shield":null,"Offhand":"EQ037","Accessory":["EQ098"]}},"Seraphine":{"maxHp":11,"equipment":{"Weapon":"EQ003","Armor":"EQ086","Shield":"EQ078","Offhand":null,"Accessory":["EQ105"]}}};
const EVENTS={"WE001":{"dayLimit":5,"next":"WE002","firstQuest":"Q001"},"WE002":{"dayLimit":6,"next":"WE003","firstQuest":"Q004"},"WE003":{"dayLimit":6,"next":"WE004","firstQuest":"Q007"},"WE004":{"dayLimit":null,"next":null,"firstQuest":"Q010"},"WE005":{"dayLimit":5,"next":"WE006","firstQuest":"Q013"},"WE006":{"dayLimit":6,"next":"WE007","firstQuest":"Q016"},"WE007":{"dayLimit":6,"next":"WE008","firstQuest":"Q019"},"WE008":{"dayLimit":null,"next":null,"firstQuest":"Q022"},"WE009":{"dayLimit":5,"next":"WE010","firstQuest":"Q025"},"WE010":{"dayLimit":6,"next":"WE011","firstQuest":"Q028"},"WE011":{"dayLimit":6,"next":"WE012","firstQuest":"Q031"},"WE012":{"dayLimit":null,"next":null,"firstQuest":"Q034"},"WE013":{"dayLimit":5,"next":"WE014","firstQuest":"Q037"},"WE014":{"dayLimit":6,"next":"WE015","firstQuest":"Q040"},"WE015":{"dayLimit":6,"next":"WE016","firstQuest":"Q043"},"WE016":{"dayLimit":null,"next":null,"firstQuest":"Q046"},"WE017":{"dayLimit":5,"next":"WE018","firstQuest":"Q049"},"WE018":{"dayLimit":6,"next":"WE019","firstQuest":"Q052"},"WE019":{"dayLimit":6,"next":"WE020","firstQuest":"Q055"},"WE020":{"dayLimit":null,"next":null,"firstQuest":"Q058"},"WE021":{"dayLimit":5,"next":"WE022","firstQuest":"Q061"},"WE022":{"dayLimit":6,"next":"WE023","firstQuest":"Q064"},"WE023":{"dayLimit":6,"next":"WE024","firstQuest":"Q067"},"WE024":{"dayLimit":null,"next":null,"firstQuest":"Q070"}};
// Authored regional scenario starts from the existing campaign data modules.
const START_LOCATIONS={"Q013":"L051","Q014":"L051","Q015":"L069","Q016":"L066","Q017":"L075","Q018":"L072","Q019":"L076","Q020":"L083","Q021":"L082","Q022":"L051","Q023":"L072","Q024":"L087","Q025":"L088","Q026":"L091","Q027":"L090","Q028":"L101","Q029":"L104","Q030":"L105","Q031":"L109","Q032":"L107","Q033":"L110","Q034":"L088","Q035":"L116","Q036":"L124","Q037":"L125","Q038":"L127","Q039":"L133","Q040":"L132","Q041":"L142","Q042":"L143","Q043":"L147","Q044":"L151","Q045":"L153","Q046":"L125","Q047":"L156","Q048":"L161","Q049":"L162","Q050":"L168","Q051":"L174","Q052":"L169","Q053":"L178","Q054":"L183","Q055":"L179","Q056":"L187","Q057":"L189","Q058":"L162","Q059":"L194","Q060":"L198","Q061":"L199","Q062":"L206","Q063":"L214","Q064":"L213","Q065":"L218","Q066":"L219","Q067":"L225","Q068":"L204","Q069":"L227","Q070":"L199","Q071":"L228","Q072":"L235"};
const copy=v=>v==null?v:JSON.parse(JSON.stringify(v));
const hotfix=typeof module==='object'&&module.exports?require('./hotfix-rules-v1067.js'):globalThis.ascHotfix1067;
const own=(v,k)=>Object.prototype.hasOwnProperty.call(v||{},k);
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const body=(g,h)=>h==='Aldric'?g:h==='Lyra'?g.lyra:h==='Seraphine'?g.seraphine:g.heroRuntimeStates?.[h]||g.extraHeroes?.[h];
const party=g=>Array.isArray(g?.partyHeroes)?g.partyHeroes:[];
const isObject=v=>v&&typeof v==='object'&&!Array.isArray(v);
function unsafe(v,depth=0){if(depth>60)return true;if(v&&typeof v==='object')for(const k of Object.keys(v)){if(['__proto__','prototype','constructor'].includes(k)||unsafe(v[k],depth+1))return true}return false}
// Day N/N is playable until the attempt on that day has actually resolved.
function deadlineSpent(g){
 const c=g?.campaign,event=EVENTS[c?.activeEvent],limit=Number(event?.dayLimit||0);
 if(!c||!limit)return false;
 if(Number(c.day)>limit)return true;
 if(Number(c.day)<limit)return false;
 return (Array.isArray(c.history)?c.history:[]).some(row=>row?.event===c.activeEvent&&Number(row.day)>=limit&&['Completed','Failed','Retreated'].includes(row.outcome));
}
function ironhavenChapterExit(g){
 const c=g?.campaign;
 return c?.currentQuest==='Q036'&&c.activeEvent==='WE012'&&
  (c.campaignEnded===true||c.downtime===true&&['Completed','Failed'].includes(c.questStatus?.Q036));
}
function chapterExit(g){
 if(ironhavenChapterExit(g))return 'Q037';
 const c=g?.campaign;
 return c?.currentQuest==='Q012'&&c.activeEvent==='WE004'&&c[goblinUprisingDefeatField]!==true&&
  (c.campaignEnded===true||c.downtime===true&&c.questStatus?.Q012==='Completed')?'Q025':null;
}
function chapterContinuation(g,quest=chapterExit(g)){
 const c=g?.campaign;
 if(!quest||quest!==chapterExit(g)||c.downtime!==true||c.afterQuestExplore32920?.active||
    (c.questStatus?.[quest]||'Available')!=='Available')return null;
 const rewards=typeof module==='object'&&module.exports?require('./quest-rewards-rules-33622.js'):globalThis.ascQuestRewardRules33622;
 if(quest==='Q025')return rewards?.goblinTrophyVictory(g)?{quest,event:'WE009',day:1,instability:2}:null;
 return rewards?.verifiedMountainHeartVictory(g)?{quest:'Q037',event:'WE013',day:1,blight:2}:null;
}
function continuationStatuses(before,quest){
 const statuses={...before.campaign.questStatus};
 const quests=quest==='Q025'?['Q025','Q026','Q027']:['Q037','Q038','Q039'];
 for(const id of quests)if(!own(statuses,id))statuses[id]='Available';
 return statuses;
}
function applyChapterContinuation(before,next,quest){
 const opening=chapterContinuation(before,quest);
 if(!opening)return;
 Object.assign(next.campaign,{activeEvent:opening.event,day:opening.day,campaignEnded:false,
  questStatus:continuationStatuses(before,quest)});
 if(quest==='Q025')next.campaign.c3Instability=opening.instability;
 else next.campaign.c4Blight=opening.blight;
 if(own(before,'worldEventAuthority33627'))next.worldEventAuthority33627=copy(before.worldEventAuthority33627);
}
const eldergroveLocations=['L126','L127','L129','L132','L133','L134','L135','L136'];
function validateEldergroveOpening(next){
 const story=next.campaign.c34Quest;
 if(!equal(next.pool.map(tile=>tile.id).sort(),eldergroveLocations)||story?.id!=='Q037'||story.resolved!==false)
  return 'Continuation must open the authored Sickened Grove Quest at Eldergrove.';
 const objectives=story.objectives,expected=party(next).length===1?[2,3]:[3];
 if(!isObject(objectives)||!expected.includes(Object.keys(objectives).length)||
    Object.keys(objectives).some((_,i)=>{const node=objectives['L134#'+i];return node?.loc!=='L134'||node.hp!==2||node.max!==2}))
  return 'Continuation must begin with the full Sickened Grove Blight Nodes.';
 return '';
}
const firstCollapseLocations=['L089','L090','L091','L093','L094','L095','L096','L097','L098'];
function validateFirstCollapseOpening(next){
 const story=next.campaign.c34Quest;
 if(!equal(next.pool.map(tile=>tile.id).sort(),firstCollapseLocations)||story?.id!=='Q025'||story.resolved!==false)
  return 'Continuation must open the authored First Collapse Quest at Ironhaven.';
 const objectives=story.objectives,miners=['L095','L096','L097'];
 if(!isObject(objectives)||Object.keys(objectives).length!==miners.length||!miners.every(loc=>{
  const miner=objectives[`${loc}#0`];
  return miner?.loc===loc&&miner.hp===1&&miner.max===1;
 })||!equal(story.counters,{collapse:0})||!equal(story.flags,{optional:{},transformed:false,revealed:{L088:true}}))
  return 'Continuation must start before the First Collapse timer advances, with all three work crews waiting.';
 return '';
}
function available(g,quest){
 if(chapterExit(g))return !!chapterContinuation(g,quest);
 const c=g?.campaign,n=Number(String(quest).slice(1)),event='WE'+String(Math.floor((n-1)/3)+1).padStart(3,'0');
 if(quest==='Q060'&&c?.questStatus?.Q059!=='Completed')return false;
 return /^Q\d{3}$/.test(String(quest))&&n>=1&&n<=72&&String(c?.activeEvent)===event&&String(c?.questStatus?.[quest]||'Available')==='Available'&&!c?.campaignEnded&&!deadlineSpent(g);
}
function worldEventAdvance(before,after,questSpec){
 const a=before?.campaign,b=after?.campaign,event=EVENTS[a?.activeEvent],next=event?.next&&EVENTS[event.next];
 if(!a||!b||!next||b.activeEvent!==event.next||b.currentQuest!==next.firstQuest||Number(b.day)!==1||String(a.instanceId32537||'')!==String(b.instanceId32537||''))return false;
 if(!equal(a.history,b.history))return false;
 const start=Number(event.firstQuest.slice(1)),required=Array.from({length:3},(_,i)=>'Q'+String(start+i).padStart(3,'0')).filter(id=>questSpec(id)?.type!=='Optional');
 return required.length>0&&required.every(id=>a.questStatus?.[id]==='Completed')&&['Completed','Failed'].includes(a.questStatus?.[a.currentQuest]);
}
function starting(hero){return copy(HEROES[hero]||null)}
function startingLocation(quest){return START_LOCATIONS[quest]||'L000'}
// Q020 starts at the Royal Tomb, so the first access places one Hollow Knight.
// The extra Gravebound Soldiers for larger parties are later Seal Lock triggers.
function openingRoyalTomb(before,next){
 const id='E044',tile=next.tiles['0,0'];
 const source=typeof module==='object'&&module.exports?require('../server/party-resource-enemies-v1058.js')[id]:globalThis.encounterEnemy320?.(id);
 const fields=['type','name','hp','max','armor','attack','move','range','behavior','traits','abilities','workbookId'];
 const enemy=tile.enemies?.[0];
 if(!source||!Array.isArray(tile.enemies)||tile.enemies.length!==1||enemy?.enemyId!==id||
    !fields.every(field=>enemy[field]===source[field])||!Array.isArray(enemy.conditions)||enemy.conditions.length){
  return {error:'Q020 opens at the Royal Tomb with exactly one authored Hollow Knight.'};
 }
 const locks=party(before).length===1?2:3;
 const quest=next.campaign.genericQuest;
 if(quest?.id!=='Q020'||quest.resolved!==false||quest.counters?.locks!==locks||quest.flags?.setup!==true){
  return {error:'Q020 must start with the authored Royal Tomb Seal Locks for this party.'};
 }
 return {enemy:{...Object.fromEntries(fields.map(field=>[field,source[field]])),enemyId:id,conditions:[]},
  quest:{id:'Q020',resolved:false,revealed:{},counters:{locks},flags:{setup:true}}};
}
function veiledSanctumSetup(game){
 const c=game.campaign||{},size=party(game).length,saved=c.c2SavedDistricts||{};
 const royalSeal=c.c2RoyalSealRecovered===true||(game.partyQuestItems||[]).some(item=>(typeof item==='string'?item:item?.id)==='LT164');
 const settlement=game.worldEventAuthority33627?.settlements?.[`${c.instanceId32537||'legacy'}|WE007`];
 const completed=['Q019','Q020','Q021'].filter(id=>c.questStatus?.[id]==='Completed').length;
 const timedFailure=completed<2&&(settlement?.required===false||(!settlement&&(c.effects||[]).some(effect=>typeof effect==='string'&&effect.startsWith('WE007 penalty: '))));
 const wards=(size===1?2:3)+Number(timedFailure)-Number(royalSeal);
 const hpPerWard=saved["Scholar's Row"]===true?1:2;
 const enemyIds=['E049'];
 if(size!==1)enemyIds.push('E046');
 enemyIds.push('E045');
 if(size===3)enemyIds.push('E046');
 if(size>=4)enemyIds.push('E044');
 const watch=saved['Watch Barracks']===true;
 if(watch)enemyIds.splice(1,1);
 return {enemyIds,royalSeal,watch,temple:saved['Temple Square']===true,market:saved['Grand Market']===true,
  quest:{id:'Q024',resolved:false,revealed:{},counters:{wards,wardHp:wards*hpPerWard,wardHealth:Array(wards).fill(hpPerWard),haleStrain:1},
   flags:{setup:true,haleStrainRound:1,sovereignSurge:false}}};
}
function openingVeiledSanctum(before,next){
 const setup=veiledSanctumSetup(before),opening=next.tiles['0,0'].enemies;
 const fields=['type','name','hp','max','armor','attack','move','range','behavior','traits','abilities','workbookId'];
 const server=typeof module==='object'&&module.exports;
 const catalog=server?require('../server/encounter-core-enemies-v1070.js'):null;
 const enemies=setup.enemyIds.map(id=>{
  const source=server?catalog[id]:globalThis.encounterEnemy320?.(id);
  if(!source)return null;
  const enemy={...Object.fromEntries(fields.map(field=>[field,source[field]])),enemyId:id,conditions:[]};
  // The browser's encounter factory already applies the WE008 Elite bonus.
  if(server&&source.difficulty==='Elite'&&['Cult','Undead','Veil'].includes(source.enemyType)){enemy.hp++;enemy.max++}
  return enemy;
 });
 if(!Array.isArray(opening)||opening.length!==enemies.length||!enemies.every((enemy,index)=>{
  const actual=opening[index];
  return enemy&&actual?.enemyId===enemy.enemyId&&fields.every(field=>actual[field]===enemy[field])&&Array.isArray(actual.conditions)&&!actual.conditions.length;
 }))return {error:'Q024 must start with the authored Veiled Sanctum enemies and earned District aid.'};
 const actual=next.campaign.genericQuest,expected=setup.quest;
 if(actual?.id!==expected.id||actual.resolved!==false||
    !Object.keys(expected.counters).every(key=>equal(actual.counters?.[key],expected.counters[key]))||
    !Object.keys(expected.flags).every(key=>actual.flags?.[key]===expected.flags[key])){
  return {error:'Q024 must start with the authored Crown Wards and boss phase for this party.'};
 }
 return {enemies,quest:expected};
}
function mountainAid(c){
 const prior=c.c34Quest;
 const fastDescent=c.c3FastDescent===true||(c.questStatus?.Q035==='Completed'&&prior?.id==='Q035'&&prior.resolved===true&&
  Number.isInteger(prior.counters?.descent)&&prior.counters.descent>=0&&prior.counters.descent<=5);
 const facilities={...c.c3SavedFacilities};
 if(prior?.id==='Q034')for(const objective of Object.values(prior.objectives||{})){
  if(objective?.hp===0&&['L089','L090','L093'].includes(objective.loc))facilities[objective.loc]=true;
 }
 return {fastDescent,facilities};
}
function mountainHeartSetup(game){
 const c=game.campaign||{},size=party(game).length;
 const track=Number(c.c3Instability??2),instability=Number.isFinite(track)?Math.max(0,Math.min(8,Math.trunc(track))):2;
 const settlement=game.worldEventAuthority33627?.settlements?.[`${c.instanceId32537||'legacy'}|WE011`];
 const harmonized=settlement?.all===true||(!settlement&&(c.c3HeartstoneHarmonized===true||c.c34EventReward_WE011===true)&&
  ['Q031','Q032','Q033'].every(id=>c.questStatus?.[id]==='Completed'));
 const {fastDescent,facilities}=mountainAid(c);
 const regulator=(game.partyQuestItems||[]).some(item=>(typeof item==='string'?item:item?.id)==='LT170');
 const enemyIds=['E067','E063'];
 if(size>1)enemyIds.push('E062');
 if(size===3)enemyIds.push('E064');
 if(size>=4)enemyIds.push('E062');
 if(instability<=2)enemyIds.splice(1,1);
 const additions=instability===8?['E062','E064']:instability>=6?['E064']:[];
 if(harmonized)additions.shift();
 enemyIds.push(...additions);
 if(facilities.L089===true){
  const golem=enemyIds.indexOf('E062');
  if(golem>=0)enemyIds.splice(golem,1);
 }
 if(fastDescent)enemyIds.splice(1,1);

 const loc='L124',objectives={},flags={optional:{},transformed:false,revealed:{[loc]:true}};
 const constructBonus=instability>=6&&instability<=7&&enemyIds.includes('E062');
 if(constructBonus)flags.highGroupApplied=true;
 for(let index=0;index<(size===1?2:3);index++)objectives[`${loc}#${index}`]={loc,hp:index===0&&regulator?1:2,max:2};
 return {enemyIds,instability,constructBonus,clanWard:facilities.L093===true,quest:{id:'Q036',resolved:false,counters:{},flags,objectives}};
}
function eldergroveAid(c){
 const prior=c.c34Quest;
 const swift=c.c4SwiftBriarPursuit===true||(c.questStatus?.Q047==='Completed'&&prior?.id==='Q047'&&prior.resolved===true&&
  Number.isInteger(prior.counters?.pursuit)&&prior.counters.pursuit>=0&&prior.counters.pursuit<=5);
 const sites=new Set(Array.isArray(c.c4SavedSites)?c.c4SavedSites:[]);
 if(prior?.id==='Q046')for(const site of Object.values(prior.objectives||{})){
  if(site?.hp===0&&['L127','L128','L129','L130'].includes(site.loc))sites.add(site.loc);
 }
 return {swift,sites};
}
function partyHoldsQuestItem(game,id){
 return (game.partyQuestItems||[]).some(item=>typeof item==='string'?item===id:
  item?.id===id&&(item.qty==null||Number(item.qty)>0));
}
function ironspineSurveyObjectives(game,quest){
 if(!['Q026','Q027'].includes(quest))return null;
 const cache=quest==='Q026',loc=cache?'L098':'L100',max=cache?1:2;
 const count=(cache?2:3)-Number(party(game).length===1);
 const damaged=!cache&&partyHoldsQuestItem(game,'LT167');
 return Object.fromEntries(Array.from({length:count},(_,index)=>[
  `${loc}#${index}`,{loc,hp:damaged&&index===0?1:max,max}
 ]));
}
const eldergroveObjectiveSetup={
 Q041:{loc:'L145',hp:1,count:3},
 Q042:{loc:'L146',hp:2,count:3},
 Q044:{loc:'L154',hp:2,count:3},
 Q045:{loc:'L155',hp:1,count:4}
};
function eldergroveObjectives(game,quest){
 const setup=eldergroveObjectiveSetup[quest];
 if(!setup)return null;
 const {loc,hp,count}=setup;
 const solo=party(game).length===1;
 const wardRemoved=quest==='Q042'&&partyHoldsQuestItem(game,'LT175');
 const feedingRootDamaged=quest==='Q045'&&partyHoldsQuestItem(game,'LT176');
 const slots=count-Number(solo)-Number(wardRemoved);
 return Object.fromEntries(Array.from({length:slots},(_,index)=>[
  `${loc}#${index}`,{loc,hp,max:hp,...(feedingRootDamaged&&index===0?{heartseedDamage1061:1}:{})}
 ]));
}
function hollowBloomSetup(game){
 const c=game.campaign||{},size=party(game).length;
 const track=Number(c.c4Blight??2),blight=Number.isFinite(track)?Math.max(0,Math.min(8,Math.trunc(track))):2;
 const {swift,sites}=eldergroveAid(c);
 const effectiveBlight=Math.max(0,blight-Number(sites.has('L130')));
 const heartseed=c.c4FreeSpiritsAllied===true||partyHoldsQuestItem(game,'LT176');
 const enemyIds=['E086','E085'];
 if(size>1)enemyIds.push('E080');
 if(size===3)enemyIds.push('E085');
 if(size>=4)enemyIds.push('E082');
 if(effectiveBlight<=2)enemyIds.splice(1,1);
 if(effectiveBlight===8)enemyIds.push('E082','E085');
 else if(effectiveBlight>=6)enemyIds.push('E085');
 if(swift)enemyIds.splice(1,1);
 const growthBonus=effectiveBlight>=6&&effectiveBlight<=7?enemyIds[1]||null:null;
 const loc='L161',objectives={},flags={optional:{},transformed:false,revealed:{[loc]:true}};
 if(growthBonus)flags.highGroupApplied=true;
 for(let index=0;index<(size===1?2:3);index++)objectives[`${loc}#${index}`]={loc,hp:index===0&&heartseed?1:2,max:2};
 return {enemyIds,blight,effectiveBlight,growthBonus,apothecary:sites.has('L127'),spiritCourt:sites.has('L129'),
  quest:{id:'Q048',resolved:false,counters:{},flags,objectives}};
}
function breakwaterSetup(game){
 const c=game.campaign||{},track=Number(c.c5Doomtide??2);
 const settlement=game.worldEventAuthority33627?.settlements?.[`${c.instanceId32537||'legacy'}|WE017`];
 const stormgateFlooded=c.c5StormgateFlooded===true||settlement?.required===false||
  (!settlement&&(c.effects||[]).some(effect=>typeof effect==='string'&&effect.startsWith('WE017 penalty: ')));
 const baseline=Number.isFinite(track)?Math.max(0,Math.min(8,Math.trunc(track))):2;
 const doomTide=Math.min(8,baseline+Number(stormgateFlooded&&c.c5StormgateFlooded!==true));
 const routeFlood=doomTide>=3&&doomTide<=7,boost=doomTide>=6&&doomTide<=7;
 const loc='L169',section={loc,hp:3,max:3,kind:'Breakwater Section',label:'Breakwater Section'};
 const flags={optional:{},revealed:{[loc]:true},transformed:false,trackReduction:false,routeFloodCount:Number(routeFlood)};
 if(party(game).length===1)flags.oneHeroObjectiveNeed=2;
 if(boost)flags.highGroupApplied=true;
 if(routeFlood&&stormgateFlooded)flags.stormgateFloodPending=true;
 const quest={id:'Q052',resolved:false,counters:{hold:0},flags,objectives:{[`${loc}#0`]:{...section},[`${loc}#1`]:{...section}}};
 return {enemyIds:['E090','E090','E093'],boostedIds:boost?['E090','E093']:[],doomtide:doomTide,
  flood:routeFlood||stormgateFlooded,stormgateFlooded,quest};
}
function hasQuestItem(game,id){
 return partyHoldsQuestItem(game,id)||
  party(game).some(hero=>(game.inventory?.[hero]||[]).some(item=>item.id===id&&item.kind==='loot'&&Number(item.qty)>0));
}
function cathedralSetup(game){
 const campaign=game.campaign||{},heroes=party(game),track=Number(campaign.c5Doomtide??2);
 const doomtide=Number.isFinite(track)?Math.max(0,Math.min(8,Math.trunc(track))):2;
 const bellbreaker=hasQuestItem(game,'LT180');
 const ghostFleetReleased=campaign.c5GhostFleetReleased===true||hasQuestItem(game,'LT181');
 const enemyIds=['E100','E096','E098'];
 if(heroes.length>=3)enemyIds.push('E094');
 if(heroes.length>=4)enemyIds.push('E098');
 const boostedIds=doomtide>=6&&doomtide<=7?[...new Set(enemyIds.slice(1))]:[];
 const bell=loc=>({loc,hp:2,max:2,kind:'Choir Bell',label:'Choir Bell'});
 const objectives={'L183#0':bell('L183'),'L183#1':bell('L183')};
 const saltCrypt=heroes.length>=2;
 if(saltCrypt)objectives['L184#0']=bell('L184');
 if(bellbreaker)Object.assign(objectives['L183#0'],{hp:0,removedByLT180:true});
 const flags={optional:{},revealed:{L183:true,...(saltCrypt?{L184:true}:{})},transformed:false,routeFloodCount:0,highGroupApplied:boostedIds.length>0,
  ghostFleetReleased,ghostCancelUsed:false};
 const quest={id:'Q054',resolved:false,counters:{bellsDestroyed:0},flags,objectives};
 // The starting Cathedral is Ruins. WE018 Flood starts on the first eligible route revealed later.
 return {enemyIds,boostedIds,flood:false,doomtide,ghostFleetReleased,saltCrypt,quest};
}
function maelstromSetup(game,chainworks){
 const c=game.campaign||{},track=Number(c.c5Doomtide??2);
 const settlement=game.worldEventAuthority33627?.settlements?.[`${c.instanceId32537||'legacy'}|WE018`];
 const tempestHerald=c.c5MaelstromTempestHerald===true||settlement?.required===false||
  (!settlement&&(c.effects||[]).some(effect=>typeof effect==='string'&&effect.startsWith('WE018 penalty: ')));
 const baseline=Number.isFinite(track)?Math.max(0,Math.min(8,Math.trunc(track))):2;
 const doomtide=Math.min(8,baseline+Number(tempestHerald&&c.c5MaelstromTempestHerald!==true));
 const quest={id:'Q055',resolved:false,counters:{storm:0},flags:{optional:{},revealed:{L179:true},transformed:false,
  trackReduction:false,gated:{L189:{...copy(chainworks),c56GateNeed:3}}},objectives:{}};
 return {quest,doomtide,tempestHerald,enemyIds:tempestHerald?['E104']:[]};
}
function beaconSetup(game,vault){
 const size=party(game).length;
 const segment=loc=>({loc,hp:1,max:1,kind:'Lens Segment',label:'Lens Segment'});
 const objectives={'L187#0':segment('L187')};
 if(size>1)objectives['L187#1']=segment('L187');
 objectives['L188#0']=segment('L188');
 const flags={optional:{},revealed:{L187:true},transformed:false,trackReduction:false,gated:{L188:{...copy(vault),enc:false,c56GateNeed:1}}};
 const quest={id:'Q056',resolved:false,counters:{segmentsRestored:0},flags,objectives};
 return {quest,enemyIds:['E093',...(size>=3?['E098']:[]),...(size>=4?['E103']:[])]};
}
function chainsSetup(game){
 const anchor=loc=>({loc,hp:2,max:2,kind:'Chain Anchor',label:'Chain Anchor'});
 const objectives={'L189#0':anchor('L189'),'L189#1':anchor('L189'),'L190#0':anchor('L190')};
 if(party(game).length>1)objectives['L190#1']=anchor('L190');
 if(hasQuestItem(game,'LT182'))Object.assign(objectives['L189#0'],{hp:1,headStartByLT182:true});
 const flags={optional:{},revealed:{L189:true},transformed:false,trackReduction:false,ghostCancelUsed:false,q057AnchorCount:Object.keys(objectives).length};
 const quest={id:'Q057',resolved:false,counters:{anchorsDestroyed:0},flags,objectives};
 return {quest};
}
function highTideSetup(game){
 const sites=['L163','L164','L165','L166'];
 const objectives=Object.fromEntries(sites.map(loc=>[loc+'#0',{loc,hp:1,max:1,kind:'Site',label:'Site'}]));
 const flags={optional:{},revealed:{L162:true},transformed:false,trackReduction:false,q058ChosenSites:party(game).length===1?null:sites};
 return {quest:{id:'Q058',resolved:false,counters:{crisis:0,savedSites:0},flags,objectives}};
}
function shatteredDeepSetup(game,gate,heart){
 const c=game.campaign||{},track=Number(c.c5Doomtide??2);
 const settlement=game.worldEventAuthority33627?.settlements?.[`${c.instanceId32537||'legacy'}|WE019`];
 const chainwarden=c.c5ShatteredDeepChainwarden===true||settlement?.required===false||
  (!settlement&&(c.effects||[]).some(effect=>typeof effect==='string'&&effect.startsWith('WE019 penalty: ')));
 const baseline=Number.isFinite(track)?Math.max(0,Math.min(8,Math.trunc(track))):2;
 const doomtide=Math.min(8,baseline+Number(chainwarden&&c.c5ShatteredDeepChainwarden!==true));
 const routeNeed=hasQuestItem(game,'LT183')?2:3;
 const gated={L197:{...copy(gate),c56GateNeed:routeNeed},L198:{...copy(heart),c56GateNeed:1}};
 const flags={optional:{},revealed:{L194:true},transformed:false,trackReduction:false,q059RouteNeed:routeNeed,ghostCancelUsed:false,gated};
 return {quest:{id:'Q059',resolved:false,counters:{descent:0},flags,objectives:{}},doomtide,chainwarden,enemyIds:chainwarden?['E103']:[]};
}
function drownedTideSetup(game){
 const c=game.campaign||{},size=party(game).length,count=size===1?2:3,loc='L198';
 const sites=new Set(Array.isArray(c.c5SavedSites)?c.c5SavedSites:[]);
 const aids={admiralty:sites.has('L163'),freewake:sites.has('L165'),beaconChapel:sites.has('L166'),
  beaconLens:hasQuestItem(game,'LT182'),chainSigil:hasQuestItem(game,'LT183'),swiftDescent:c.c5SwiftDescent===true};
 const track=Number(c.c5Doomtide??2);
 const doomtide=Number.isFinite(track)?Math.max(0,Math.min(8,Math.trunc(track))):2;
 const effective=Math.max(0,doomtide-Number(sites.has('L164')));
 const enemyIds=['E105','E104'];
 if(size>1)enemyIds.push('E103');
 if(size>=3)enemyIds.push('E104');
 if(size>=4)enemyIds.push('E103');
 if(effective<=2)enemyIds.splice(1,1);
 else if(effective===8)enemyIds.push('E103','E104');
 else if(effective>=6)enemyIds.push('E104');
 // Admiralty Hall suppresses one Tideguard if a setup source includes one.
 const tideguard=enemyIds.indexOf('E090');
 if(aids.admiralty&&tideguard>=0)enemyIds.splice(tideguard,1);
 if(aids.swiftDescent&&enemyIds.length>1)enemyIds.splice(1,1);
 const objectives={};
 for(let index=0;index<count;index++)objectives[loc+'#'+index]={loc,hp:2,max:2,kind:'Deep Chain',label:'Deep Chain'};
 if(aids.chainSigil)Object.assign(objectives[loc+'#0'],{hp:1,headStartByLT183:true});
 const flags={optional:{},revealed:{L198:true},transformed:false,trackReduction:false,q060PartySize:size,q060ChainCount:count,
  effectiveFinalTrack:effective,finalSetupApplied:true,q060Aids:aids};
 return {enemyIds,quest:{id:'Q060',resolved:false,counters:{},flags,objectives}};
}
function fallenSunSetup(game){
 const c=game.campaign||{},size=party(game).length,sites=new Set(c.c6SavedSites||[]);
 const sunfall=Number(c.c6Sunfall??2);
 const effective=Math.max(0,(Number.isFinite(sunfall)?Math.max(0,Math.min(8,Math.trunc(sunfall))):2)-Number(sites.has('L202')));
 const enemyIds=['E124','E122'];
 if(size>1)enemyIds.push('E117');
 if(size>=3)enemyIds.push('E122');
 if(size>=4)enemyIds.push('E117');
 if(effective<=2)enemyIds.splice(1,1);
 else if(effective===8)enemyIds.push('E117','E122');
 else if(effective>=6)enemyIds.push('E122');
 if(c.c6SwiftZenith===true&&enemyIds.length>1)enemyIds.splice(1,1);
 const objectives={};
 for(let i=0;i<(size===1?2:3);i++)objectives['L235#'+i]={loc:'L235',hp:i===0&&sites.has('L203')?1:2,max:2,
  kind:'Solar Crown Ward',label:'Solar Crown Ward'};
 const flags={optional:{},revealed:{L235:true},transformed:false,trackReduction:false,
  q072PartySize:size,effectiveFinalTrack:effective,finalSetupApplied:true};
 return {enemyIds,quest:{id:'Q072',resolved:false,counters:{},flags,objectives}};
}
function openingOasis(next){
 const q=next.campaign.c56Quest,ids=party(next).length===1?['L220#0','L220#1']:['L220#0','L220#1','L220#2'];
 const objectives=q?.objectives;
 return q?.id==='Q065'&&q.resolved===false&&Object.keys(objectives||{}).length===ids.length&&ids.every(id=>{
  const shrine=objectives[id];
  return shrine?.loc==='L220'&&shrine.hp===1&&shrine.max===1;
 });
}
function openingPalaceCarriesCovenant(before,next){
 const q=next.campaign.c56Quest,ward=q?.objectives?.['L223#0'];
 if(q?.id!=='Q066'||q.resolved!==false||ward?.loc!=='L223'||ward.max!==2)return false;
 if(hasQuestItem(before,'LT187'))return ward.hp===0&&ward.removedByLT187===true;
 return ward.hp>0&&ward.hp<=2&&ward.removedByLT187===undefined;
}
function openingDawnPrisms(next){
 const q=next.campaign.c56Quest,sites=party(next).length===1?['L204','L221']:['L204','L221','L226'];
 return q?.id==='Q068'&&q.resolved===false&&!q.flags?.dawnTrackApplied&&
  Object.keys(q.objectives||{}).length===sites.length&&sites.every(loc=>{
   const prism=q.objectives[loc+'#0'];
   return prism?.loc===loc&&prism.hp===1&&prism.max===1;
  });
}
function eclipseGateSetup(game){
 const size=party(game).length,sunfall=Number(game.campaign?.c6Sunfall??2);
 const anchor=loc=>({loc,hp:2,max:2,kind:'Eclipse Anchor',label:'Eclipse Anchor'});
 const objectives={'L227#0':anchor('L227'),'L227#1':anchor('L227'),'L229#0':anchor('L229')};
 if(size>1)objectives['L229#1']=anchor('L229');
 if(hasQuestItem(game,'LT188'))Object.assign(objectives['L227#0'],{hp:1,headStartByLT188:true});
 const enemyIds=['E123','E122','E119',...(size>=3?['E119']:[]),...(size>=4?['E122']:[])];
 const boostedIds=sunfall>=6&&sunfall<=7?['E122','E119']:[];
 const flags={optional:{},revealed:{L227:true},transformed:false,trackReduction:false,oasisCancelUsed:false};
 if(size===1)flags.oneHeroObjectiveNeed=3;
 if(boostedIds.length)flags.highGroupApplied=true;
 return {quest:{id:'Q069',resolved:false,counters:{},flags,objectives},enemyIds,boostedIds};
}
function openingRoster(next,enemyIds,boostedIds){
 const opening=next.tiles['0,0'].enemies;
 const fields=['type','name','hp','max','armor','attack','move','range','behavior','traits','abilities','workbookId'];
 const catalog=typeof module==='object'&&module.exports?require('../server/encounter-core-enemies-v1070.js'):null;
 const enemies=enemyIds.map(id=>{
  const source=catalog?catalog[id]:globalThis.encounterEnemy320?.(id);
  if(!source)return null;
  const enemy={...Object.fromEntries(fields.map(field=>[field,source[field]])),enemyId:id,conditions:[]};
  if(boostedIds.includes(id)){enemy.hp++;enemy.max++}
  return enemy;
 });
 if(!Array.isArray(opening)||opening.length!==enemies.length||!enemies.every((enemy,index)=>{
  const actual=opening[index];
  return enemy&&actual?.enemyId===enemy.enemyId&&fields.every(field=>actual[field]===enemy[field])&&Array.isArray(actual.conditions)&&!actual.conditions.length;
 }))return null;
 return enemies;
}
function openingRegionalFinale(next,setup,boostedId,loc,enemyError,objectiveError){
 const enemies=openingRoster(next,setup.enemyIds,boostedId?[boostedId]:[]);
 if(!enemies)return {error:enemyError};

 const actual=next.campaign.c34Quest,expected=setup.quest;
 const objectives=actual?.objectives;
 if(actual?.id!==expected.id||actual.resolved!==false||actual.flags?.transformed!==false||actual.flags?.revealed?.[loc]!==true||
    actual.flags?.highGroupApplied!==expected.flags.highGroupApplied||!isObject(objectives)||
    Object.keys(objectives).length!==Object.keys(expected.objectives).length||
    !Object.entries(expected.objectives).every(([id,ward])=>['loc','hp','max'].every(field=>objectives[id]?.[field]===ward[field]))){
  return {error:objectiveError};
 }
 return {enemies,quest:expected};
}
function openingBreakwater(next,setup){
 const enemies=openingRoster(next,setup.enemyIds,setup.boostedIds);
 if(!enemies)return {error:'Q052 must start with the authored Breakwater opening enemies for this Doomtide.'};
 // Stormwatch Isle's printed Required Connection remains in force.
 const poolIds=['L168','L170','L178','L179','L180'];
 if(next.pool.length!==poolIds.length||next.pool.some(tile=>!poolIds.includes(tile.id)))return {error:'Q052 needs its Breakwater Location Pool including Reef Road.'};
 const q=next.campaign.c56Quest;
 if(q?.id!=='Q052'||q.resolved!==false||q.counters?.hold!==0||
    !equal(q.objectives,setup.quest.objectives)||
    !equal(q.flags,setup.quest.flags)||
    (next.tiles['0,0'].c56Flood===true)!==setup.flood){
  return {error:'Q052 must start with the authored Breakwater Sections, Flood, and reinforcement timing.'};
 }
 return {enemies,quest:setup.quest};
}
function openingCathedral(next,setup){
 const enemies=openingRoster(next,setup.enemyIds,setup.boostedIds);
 if(!enemies)return {error:'Q054 must start with the authored Drowned Cathedral enemies for this party and Doomtide.'};
 const poolIds=['L180','L181','L182',...(setup.saltCrypt?[]:['L184']),'L185'];
 if(!equal(next.pool.map(tile=>tile.id).sort(),poolIds))return {error:'Q054 needs its authored Cathedral Location Pool.'};
 if(setup.saltCrypt){
  const crypt=next.tiles['0,-1'];
  if(crypt?.id!=='L184'||crypt.terrain!=='Ruins'||crypt.revealed!==true||crypt.visited||crypt.unrevealed||crypt.faceDown||
     crypt.c56Flood||!Array.isArray(crypt.enemies)||crypt.enemies.length||!next.tiles['0,0'].edges?.N||!crypt.edges?.S){
   return {error:'Q054 multiplayer must start with Salt Crypt revealed beside the Cathedral.'};
  }
 }
 if(!equal(next.campaign.c56Quest,setup.quest)||(next.tiles['0,0'].c56Flood===true)!==setup.flood){
  return {error:'Q054 must start with the authored Choir Bells and earned Bellbreaker and Ghost Fleet aids.'};
 }
 return {enemies,quest:setup.quest};
}
function openingMaelstrom(before,next){
 const start=next.tiles['0,0'];
 if(start.name!=='Stormwatch Isle'||start.terrain!=='Coast'||start.visited!==true||start.revealed===false||
    start.unrevealed||start.faceDown||!Array.isArray(start.enemies)){
  return {error:'Q055 must start at Stormwatch Isle.'};
 }
 if(!equal(next.pool.map(tile=>tile.id).sort(),['L180','L185','L186','L187'])){
  return {error:'Q055 needs its opening Location Pool with Leviathan Chainworks reserved.'};
 }
 const quest=next.campaign.c56Quest,chainworks=quest?.flags?.gated?.L189;
 if(chainworks?.id!=='L189'||chainworks.name!=='Leviathan Chainworks'||chainworks.terrain!=='Ruins'||
    chainworks.required!=='Maelstrom Rim'||!equal(chainworks.edges,{N:1,E:0,S:1,W:1})||chainworks.visited!==false||
    chainworks.revealed===true||chainworks.searchCount!==0||!Array.isArray(chainworks.enemies)||chainworks.enemies.length){
  return {error:'Q055 must reserve the authored Leviathan Chainworks Location card.'};
 }
 const setup=maelstromSetup(before,chainworks);
 if(!equal(quest,setup.quest))return {error:'Q055 must begin at Storm 0 with Leviathan Chainworks gated behind three route Locations.'};
 const enemies=openingRoster(next,setup.enemyIds,[]);
 if(!enemies)return {error:'Q055 opens with a Tempest Herald only when the previous World Event imposed that penalty.'};
 return {...setup,enemies};
}
function openingBeacon(before,next){
 const start=next.tiles['0,0'];
 if(start.name!=='Broken Lighthouse'||start.terrain!=='Coast'||start.visited!==true||start.revealed===false||
    start.unrevealed||start.faceDown||!Array.isArray(start.enemies))return {error:'Q056 must start at Broken Lighthouse.'};
 if(!equal(next.pool.map(tile=>tile.id).sort(),['L179','L186','L189']))return {error:'Q056 needs its authored Location Pool with Beacon Vault reserved.'};
 const quest=next.campaign.c56Quest,vault=quest?.flags?.gated?.L188;
 if(vault?.id!=='L188'||vault.name!=='Beacon Vault'||vault.terrain!=='Ruins'||vault.required!=='Broken Lighthouse'||
    !equal(vault.edges,{N:1,E:1,S:1,W:0})||vault.visited!==false||vault.revealed===true||vault.searchCount!==0||vault.enc!==false||
    !Array.isArray(vault.enemies)||vault.enemies.length)return {error:'Q056 must reserve the authored Beacon Vault Location card.'};
 const setup=beaconSetup(before,vault),enemies=openingRoster(next,setup.enemyIds,[]);
 if(!enemies)return {error:'Q056 needs the authored Broken Lighthouse enemies for this party.'};
 if(!equal(quest,setup.quest))return {error:'Q056 must start with the authored Lens Segments and Beacon Vault gate.'};
 return {quest:setup.quest,enemies};
}
function revealedOpeningAt(next,name,terrain){
 const start=next.tiles['0,0'];
 return start.name===name&&start.terrain===terrain&&start.visited===true&&start.revealed!==false&&
  !start.unrevealed&&!start.faceDown&&Array.isArray(start.enemies);
}
function openingChains(before,next){
 if(!revealedOpeningAt(next,'Leviathan Chainworks','Ruins')||next.tiles['0,0'].enemies.length){
  return {error:'Q057 must start at Leviathan Chainworks before revealing the Trench enemies.'};
 }
 if(!equal(next.pool.map(tile=>tile.id).sort(),['L185','L186','L188','L190','L191']))return {error:'Q057 needs its authored Chainworks Location Pool.'};
 const setup=chainsSetup(before);
 if(!equal(next.campaign.c56Quest,setup.quest))return {error:'Q057 must start with the authored Chain Anchors and the earned Beacon Lens aid.'};
 return setup;
}
function openingHighTide(before,next){
 if(!revealedOpeningAt(next,'Ashenport','Urban')||next.tiles['0,0'].enemies.length)return {error:'Q058 must open in Ashenport with no starting enemies.'};
 if(!equal(next.pool.map(tile=>tile.id).sort(),['L163','L164','L165','L166','L167','L193']))return {error:'Q058 needs its authored Ashenport Location Pool.'};
 const setup=highTideSetup(before);
 if(!equal(next.campaign.c56Quest,setup.quest))return {error:'Q058 must begin at Crisis 0 with its authored Sites and solo selection.'};
 return setup;
}
function openingShatteredDeep(before,next){
 if(!revealedOpeningAt(next,'Shattered Deep Approach','Sea'))return {error:'Q059 must start at Shattered Deep Approach.'};
 if(!equal(next.pool.map(tile=>tile.id).sort(),['L195','L196']))return {error:'Q059 needs both route Locations with Deepheart Gate and Leviathan Heart reserved.'};
 const quest=next.campaign.c56Quest,{L197:gate,L198:heart}=quest?.flags?.gated||{};
 const fresh=card=>card?.visited===false&&card.revealed!==true&&card.searchCount===0&&card.enc===false&&Array.isArray(card.enemies)&&!card.enemies.length;
 if(!fresh(gate)||gate.id!=='L197'||gate.name!=='Deepheart Gate'||gate.terrain!=='Ruins'||gate.required!=='Q059 gate condition'||
    !equal(gate.edges,{N:1,E:0,S:1,W:1})||!fresh(heart)||heart.id!=='L198'||heart.name!=='Leviathan Heart'||heart.terrain!=='Abyssal'||
    heart.required!=='Deepheart Gate'||!equal(heart.edges,{N:1,E:1,S:0,W:1}))return {error:'Q059 must reserve its authored Gate and Heart Location cards.'};
 const setup=shatteredDeepSetup(before,gate,heart);
 const enemies=openingRoster(next,setup.enemyIds,[]);
 if(!enemies)return {error:'Q059 opens with a Chainwarden Golem only when the previous World Event imposed that penalty.'};
 if(!equal(quest,setup.quest))return {error:'Q059 must begin at Descent 0 with gates that reflect the earned Chain Sigil.'};
 return {...setup,enemies};
}
function openingDrownedTide(before,next){
 if(!revealedOpeningAt(next,'Leviathan Heart','Abyssal'))return {error:'Q060 must start at Leviathan Heart.'};
 if(!equal(next.pool.map(tile=>tile.id).sort(),['L196','L197']))return {error:'Q060 needs the two authored final approach Locations.'};
 const setup=drownedTideSetup(before),enemies=openingRoster(next,setup.enemyIds,[]);
 if(!enemies)return {error:'Q060 must start with Admiral Serik and the defenders for the party’s Doomtide and earned aids.'};
 if(!equal(next.campaign.c56Quest,setup.quest))return {error:'Q060 must start with the authored Deep Chains and earned campaign aids.'};
 return {quest:setup.quest,enemies};
}
function openingEclipseGate(before,next){
 if(!revealedOpeningAt(next,'Black Sun Gate','Ruins')||next.tiles['0,0'].enc!==false)return {error:'Q069 must start at Black Sun Gate without a random Encounter.'};
 if(!equal(next.pool.map(tile=>tile.id).sort(),['L222','L225','L226','L228','L229']))return {error:'Q069 needs its authored Black Sun Gate Location Pool.'};
 const setup=eclipseGateSetup(before),enemies=openingRoster(next,setup.enemyIds,setup.boostedIds);
 if(!enemies)return {error:'Q069 must start with the authored Zenith Colossus and guards for this party and Sunfall.'};
 if(!equal(next.campaign.c56Quest,setup.quest))return {error:'Q069 must start with the authored Eclipse Anchors and earned First Dawn Prism aid.'};
 return {quest:setup.quest,enemies};
}
function openingFallenSun(before,next){
 if(!revealedOpeningAt(next,'Zenith Throne','Solar')||next.tiles['0,0'].enc!==false)
  return {error:'Q072 must start at Zenith Throne without a random Encounter.'};
 if(!equal(next.pool.map(tile=>tile.id).sort(),['L233','L234']))
  return {error:'Q072 needs both authored finale approach Locations.'};
 const setup=fallenSunSetup(before),enemies=openingRoster(next,setup.enemyIds,[]);
 if(!enemies)return {error:'Q072 needs Aurelian and the defenders for the party’s Sunfall and earned aids.'};
 if(!equal(next.campaign.c56Quest,setup.quest))
  return {error:'Q072 must start with the authored Solar Crown Wards and earned campaign aids.'};
 return {...setup,enemies};
}
const drownedTideDefeat={quest:'Q060',event:'WE020',field:'q060Defeat',defeated:'c5CampaignDefeat',world:'c5AshenportDrowned',
 track:'c5Doomtide',recapTrack:'finalDoomtide',sites:'c5SavedSites',recap:'c5FinaleState',fate:'c5SerikFate',
 recapFate:'serikFate',recapChoice:'leviathanOutcome',name:'Leviathan Heart',message:'Campaign V Defeat — Ashenport Drowned.'};
const fallenSunDefeat={quest:'Q072',event:'WE024',field:'q072Defeat',defeated:'c6CampaignDefeat',world:'c6BlackSunAscendant',
 track:'c6Sunfall',recapTrack:'finalSunfall',sites:'c6SavedSites',recap:'c6FinaleState',fate:'c6AurelianFate',
 recapFate:'aurelianFate',recapChoice:'crownOutcome',name:'Fallen Crown',message:'Campaign VI Defeat — Black Sun Ascendant.'};
function activeCampaignFinale(game,{quest,event}){
 const c=game?.campaign;
 return c?.currentQuest===quest&&c.activeEvent===event&&c.c56Quest?.id===quest&&
  !c.campaignEnded&&!c.downtime&&!c.c56Quest.resolved&&(c.questStatus?.[quest]??'Available')==='Available';
}
function defeatedFinaleParty(game){
 const heroes=party(game);
 return heroes.length>0&&heroes.every(hero=>body(game,hero)?.hp===0);
}
const goblinUprisingDefeatField='goblinUprisingDefeat1061';
const stonebrookFalls='Stonebrook Falls';
function activeGoblinUprising(g){
 const c=g?.campaign,quest=c?.currentQuest;
 return c?.activeEvent==='WE004'&&['Q010','Q011','Q012'].includes(quest)&&
  !c.campaignEnded&&!c.downtime&&(c.questStatus?.[quest]??'Available')==='Available';
}
function finishGoblinUprisingDefeat(g,{now=()=>new Date().toISOString()}={}){
 if(!activeGoblinUprising(g)||!defeatedFinaleParty(g))return false;
 const c=g.campaign,heroes=party(g),quest=c.currentQuest,day=c.day;
 const outcome={quest,outcome:'Failed',day,[goblinUprisingDefeatField]:true};
 c.lastQuestOutcome=outcome;
 (c.history??=[]).push({event:'WE004',...outcome,at:now(),heroes32548:[...heroes],
  kills32548:Object.fromEntries(heroes.map(hero=>[hero,Number(g.heroKills3259?.[hero]||0)]))});
 for(const hero of heroes){body(g,hero).actions=0;statusRules()?.markHeroDefeated(g,hero)}
 (c.questStatus??={})[quest]='Failed';
 if(c.genericQuest?.id===quest)c.genericQuest.resolved=true;
 c.campaignEnded=true;c.downtime=true;c[goblinUprisingDefeatField]=true;
 if(quest==='Q012'&&!(c.effects??=[]).includes(stonebrookFalls))c.effects.push(stonebrookFalls);
 c.afterQuestExplore32920={active:false,quest,startedRound:Number(g.round||1),legacy:false};
 (c.afterQuestExploreDismissed32920??={})[quest]=true;
 (g.adventureLog??=[]).unshift(quest==='Q012'?'Goblin Uprising ends in Defeat. Stonebrook Falls.':'Goblin Uprising ends in Defeat.');
 g.phase='Hero Phase';
 return true;
}
function validateGoblinUprisingDefeat(before,after,{phaseResult=false,allowPendingDefeat=false}={}){
 if(!activeGoblinUprising(before))return null;
 const a=before.campaign,b=after?.campaign,quest=a.currentQuest,last=b?.lastQuestOutcome;
 const reported=b?.[goblinUprisingDefeatField]||last?.[goblinUprisingDefeatField];
 const wiped=defeatedFinaleParty(after);
 if(!reported&&(!wiped||allowPendingDefeat&&!b?.campaignEnded))return null;
 const reason='The room confirms Goblin Uprising Defeat only after every party Hero is defeated in WE004.';
 if(!phaseResult||!wiped)return reason;
 const expected={quest,outcome:'Failed',day:a.day,[goblinUprisingDefeatField]:true};
 const history=b?.history,entry=history?.at(-1),fallCount=campaign=>(campaign.effects||[]).filter(effect=>effect===stonebrookFalls).length;
 const priorFall=fallCount(a);
 if(b?.currentQuest===quest&&b.activeEvent==='WE004'&&b.instanceId32537===a.instanceId32537&&b.day===a.day&&
    after.round===before.round&&b.campaignEnded===true&&b.downtime===true&&b[goblinUprisingDefeatField]===true&&
    b.questStatus?.[quest]==='Failed'&&(!a.genericQuest||b.genericQuest?.id===quest&&b.genericQuest.resolved===true)&&
    equal(last,expected)&&equal(history?.slice(0,-1),a.history||[])&&entry?.event==='WE004'&&
    Object.entries(expected).every(([key,value])=>entry[key]===value)&&
    fallCount(b)===(quest==='Q012'?Math.max(1,priorFall):priorFall))return null;
 return reason;
}
function preserveGoblinUprisingDefeat(before,after,{phaseResult=false}={}){
 const prior=before?.campaign,next=after?.campaign;
 if(!next)return;
 if(prior?.[goblinUprisingDefeatField]===true&&prior.instanceId32537===next.instanceId32537){
  for(const key of [goblinUprisingDefeatField,'campaignEnded','currentQuest','activeEvent','downtime','day','history','lastQuestOutcome','afterQuestExplore32920','afterQuestExploreDismissed32920'])
   next[key]=copy(prior[key]);
  const quest=prior.currentQuest;
  (next.questStatus??={})[quest]='Failed';
  if(prior.genericQuest)next.genericQuest=copy(prior.genericQuest);
  if(quest==='Q012'&&!(next.effects??=[]).includes(stonebrookFalls))next.effects.push(stonebrookFalls);
 }else if(!phaseResult)delete next[goblinUprisingDefeatField];
}
function finaleDefeatRecap(c,rule,transformed){
 return {[rule.recapTrack]:Number(c[rule.track]??2),savedSites:copy(c[rule.sites]||[]),
  factionReputation:copy(c.factionReputation3342||{}),[rule.recapFate]:transformed?'Defeated':null,[rule.recapChoice]:null};
}
function finishCampaignFinaleDefeat(game,rule,{now=()=>new Date().toISOString()}={}){
 if(!activeCampaignFinale(game,rule)||!defeatedFinaleParty(game))return false;
 const c=game.campaign,heroes=party(game),{quest,event,field,message}=rule;
 const outcome={quest,outcome:'Failed',day:c.day,[field]:true};
 const recap=finaleDefeatRecap(c,rule,c.c56Quest.flags?.transformed===true);
 c.lastQuestOutcome=outcome;
 (c.history??=[]).push({event,...outcome,at:now(),heroes32548:[...heroes],
  kills32548:Object.fromEntries(heroes.map(hero=>[hero,Number(game.heroKills3259?.[hero]||0)]))});
 for(const hero of heroes){body(game,hero).actions=0;statusRules()?.markHeroDefeated(game,hero)}
 (c.questStatus??={})[quest]='Failed';
 c.c56Quest.resolved=true;c.campaignEnded=true;c.downtime=true;
 c[rule.defeated]=true;c[rule.world]=true;c[rule.recap]=recap;
 if(recap[rule.recapFate])c[rule.fate]=recap[rule.recapFate];
 c.afterQuestExplore32920={active:false,quest,startedRound:Number(game.round||1),legacy:false};
 (c.afterQuestExploreDismissed32920??={})[quest]=true;
 if(!(c.effects??=[]).includes(message))c.effects.push(message);
 (game.adventureLog??=[]).unshift(message);
 game.phase='Hero Phase';
 return true;
}
function validateCampaignFinaleOutcome(before,after,rule,{phaseResult=false,allowPendingDefeat=false}={}){
 if(!activeCampaignFinale(before,rule))return null;
 const c=before.campaign,next=after?.campaign,last=next?.lastQuestOutcome,{quest,event,field}=rule;
 const sameAttempt=next?.currentQuest===quest&&next.activeEvent===c.activeEvent&&next.day===c.day&&
  next.instanceId32537===c.instanceId32537;
 const terminal=next?.campaignEnded||next?.downtime||next?.c56Quest?.resolved||
  (next?.questStatus?.[quest]??'Available')!=='Available'||!equal(next?.lastQuestOutcome,c.lastQuestOutcome)||
  !equal(next?.history||[],c.history||[]);
 if(sameAttempt&&!terminal&&(!phaseResult||allowPendingDefeat||!defeatedFinaleParty(after)))return null;
 if(!phaseResult)return 'Finish '+quest+' through the finale choice, or continue until the room confirms a final defeat.';
 const history=next?.history,entry=history?.at(-1),outcome={quest,outcome:'Failed',day:c.day,[field]:true};
 if(sameAttempt&&defeatedFinaleParty(after)&&equal(last,outcome)&&next.campaignEnded===true&&next.downtime===true&&
    next.questStatus?.[quest]==='Failed'&&next.c56Quest?.resolved===true&&next[rule.defeated]===true&&next[rule.world]===true&&
    equal(history?.slice(0,-1),c.history||[])&&entry?.event===event&&Object.entries(outcome).every(([key,value])=>entry[key]===value)&&
    equal(next[rule.recap],finaleDefeatRecap(c,rule,next.c56Quest.flags?.transformed===true)))return null;
 return quest+' can end in defeat only once after every party Hero is defeated.';
}
const finishDrownedTideDefeat=(game,options)=>finishCampaignFinaleDefeat(game,drownedTideDefeat,options);
const validateDrownedTideOutcome=(before,after,options)=>validateCampaignFinaleOutcome(before,after,drownedTideDefeat,options);
const finishFallenSunDefeat=(game,options)=>finishCampaignFinaleDefeat(game,fallenSunDefeat,options);
const validateFallenSunOutcome=(before,after,options)=>validateCampaignFinaleOutcome(before,after,fallenSunDefeat,options);
function applyWE001OpeningInspiration(before,game){
 const prior=before?.campaign,c=game.campaign,quest=c.currentQuest;
 if(prior?.activeEvent!=='WE002'||prior.downtime!==true||c.activeEvent!=='WE002'||c.downtime||
  !['Q004','Q005','Q006'].includes(quest)||(prior.history||[]).some(attempt=>attempt.event==='WE002'))return;
 const receipt=prior.we001OpeningInspiration1061;
 // A save between chapters from before this benefit had a receipt can still
 // earn it, but only if the old all-three settlement is recorded.
 const legacy=!receipt&&Number(prior.day)===1&&['Q001','Q002','Q003'].every(id=>prior.questStatus?.[id]==='Completed')&&
  (prior.effects||[]).includes('WE001: +1 Party Morale.');
 if(receipt?.state!=='pending'&&!legacy||c.we001OpeningInspiration1061?.state==='applied')return;
 const rules=statusRules(),heroes=party(game).filter(hero=>Number(body(game,hero)?.hp)>0);
 for(const hero of heroes){
  const target=body(game,hero),wasPresent=rules.has(target,'Inspired');
  if(!wasPresent)(target.conditions??=[]).push('Inspired');
  rules.recordTemporaryApplication(target,'Inspired',{source:'WE001',round:1,wasPresent,
   duration:'Until the end of your turn.'});
 }
 c.we001OpeningInspiration1061={state:'applied',quest,heroes};
}
function applyOpeningStatuses(before,game){
 applyWE001OpeningInspiration(before,game);
 const quest=game.campaign.currentQuest;
 let status=null;
 if(quest==='Q024'&&veiledSanctumSetup(before).temple)status='Guarded';
 if(quest==='Q048'&&hollowBloomSetup(before).spiritCourt)status='Inspired';
 if(quest==='Q060'&&drownedTideSetup(before).quest.flags.q060Aids.beaconChapel)status='Guarded';
 if(quest==='Q072'&&before.campaign?.c6SavedSites?.includes('L204'))status='Inspired';
 if(!status)return;
 for(const hero of party(game)){
  const target=body(game,hero);
  target.conditions??=[];
  if(!statusRules()?.has(target,status))target.conditions.push(status);
 }
}
function grantSetupHealingPotions({inventory,lootDeck},heroes,id='LT002'){
 if(!Array.isArray(lootDeck))return;
 const stack=itemRules().definition(id,'loot').stack;
 for(const hero of heroes){
  const index=lootDeck.indexOf(id);
  if(index===-1)break;
  const rows=inventory[hero]??=[];
  const potions=rows.filter(row=>row.kind==='loot'&&row.id===id);
  if(potions.reduce((count,row)=>count+Number(row.qty||0),0)>=stack)continue;
  if(potions.length)potions[0].qty=Number(potions[0].qty||0)+1;
  else rows.push({key:`loot:${id}`,kind:'loot',id,qty:1});
  lootDeck.splice(index,1);
 }
}
const statusRules=()=>typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
const downtimeCapability=()=>typeof module==='object'&&module.exports?require('./masterworks-downtime-capability-1061.js'):globalThis.ascMasterworksDowntimeCapability1061;
const stashRules=()=>typeof module==='object'&&module.exports?require('./party-stash-rules-1061.js'):globalThis.ascPartyStash1061;
const clericRules=()=>typeof module==='object'&&module.exports?require('./cleric-resurrection-1061.js'):globalThis.ascClericResurrection1061;
const itemRules=()=>typeof module==='object'&&module.exports?require('./merchant-terrain-rules-33627.js'):globalThis.ascMerchantTerrainRules33627;
function maxHealth(g,hero){const spec=HEROES[hero];if(!spec)return 0;const gear=g.equipped?.[hero]||{};return Math.max(1,spec.maxHp+(Object.values(gear).flat().includes('EQ097')?2:0)-Number(!!statusRules()?.woundActive(g,hero)))}
function specMaxForSetup(g,hero){return HEROES[hero].maxHp+(Object.values(g.equipped?.[hero]||{}).flat().includes('EQ097')?2:0)}
const persistent=['startingHealingPotionsInitialized','startingPotionRosterFix3233','gold','goldLedger1067','reputation','xp','levels','inventory','equipped','equippedInstances1061','partyQuestItems','lootDeck','lootDiscard','equipmentDecks','craftedSpecials','heroKills3259','partySupplies33615','partyLore1058','partyResourceReceipts1058','partyResourceCommands1058','partyResourceEpoch1058','professions','professionState3250','crafting','craftingState3250','downtimeAuthority33622','lootAcquired321','dragonlordsHoard1061','firstKingCrown1061','explosiveCrossbow1061'];
const resourceGuard=['gold','reputation','xp','levels','inventory','equipped','equippedInstances1061','partyQuestItems','lootDeck','lootDiscard','equipmentDecks'];
// Starting items are campaign initialization, not a per-Quest replenishment.
// A progressed legacy save cannot distinguish missing from consumed potions;
// retain its inventory rather than inventing a replacement item.
function startingItemsSettled(g){return !!g&&(Number(g.questTransitionAuthority33626?.epoch||0)>0||Number(g.round||1)>1||Number(g.campaign?.day||1)>1||g.campaign?.downtime===true||(g.campaign?.history||[]).length>0||Object.values(g.campaign?.questStatus||{}).some(s=>s==='Completed'||s==='Failed'));}
function sealStartingItems(g,prior=null){if(!g)return false;const settled=startingItemsSettled(g)||startingItemsSettled(prior)||prior?.startingPotionRosterFix3233===true&&prior?.startingHealingPotionsInitialized===true;if(!settled)return false;g.startingHealingPotionsInitialized=true;g.startingPotionRosterFix3233=true;return true;}
function closedAttempt(game){
 const c=game?.campaign,last=c?.lastQuestOutcome,history=c?.history,row=Array.isArray(history)?history.at(-1):null;
 if(c?.downtime!==true||c.afterQuestExplore32920?.active===true||!row||!last||
    !['Completed','Failed','Retreated'].includes(last.outcome)||row.outcome!==last.outcome||row.quest!==last.quest||
    !/^WE\d{3}$/.test(row.event)||!/^Q\d{3}$/.test(row.quest)||!Number.isSafeInteger(row.day)||row.day<1||row.day!==last.day)return null;
 return {row,ordinal:history.length};
}
function currentDeathReceipt(ledger,hero,fate){
 if(!ledger||typeof fate?.deathReceiptId!=='string')return null;
 const instance=ledger.heroInstances[hero]??1,key=JSON.stringify([ledger.campaignId,hero,instance,fate.deathReceiptId]);
 const receipt=ledger.receipts[key];
 return receipt?.key===key&&receipt.hero===hero&&receipt.heroInstance===instance&&receipt.deathReceiptId===fate.deathReceiptId?receipt:null;
}
// Called only at an accepted attempt closure or from the authoritative previous
// state of a new Quest. Losing all Health inside an open attempt is reversible.
function settlePermanentDeaths(game){
 if(!downtimeCapability()?.enabled(game))return {changed:false};
 const attempt=closedAttempt(game),c=game.campaign;
 if(!attempt)return {changed:false};
 const {row,ordinal}=attempt;
 const directlyAfterVictory=row.outcome==='Completed'&&c.currentQuest===row.quest&&c.activeEvent===row.event&&c.day===row.day+1;
 const candidates=party(game).filter(hero=>{
  const fate=c.heroFates?.[hero];
  return fate?.status==='Lost'&&fate.quest===row.quest&&(fate.day===row.day||directlyAfterVictory&&fate.day===c.day);
 });
 const revived=candidates.filter(hero=>body(game,hero)?.hp>0);
 const losses=candidates.filter(hero=>body(game,hero)?.hp===0);
 if(!revived.length&&!losses.length)return {changed:false};
 const rules=stashRules(),definitions=itemRules(),ledger=rules?.snapshot(game);
 if(losses.length&&(!ledger||!definitions))return {error:'Party Stash recovery is unavailable for this campaign.'};
 const pending=losses.filter(hero=>!currentDeathReceipt(ledger,hero,c.heroFates[hero]));
 if(!pending.length&&!revived.length)return {changed:false};
 const staged={...game,campaign:copy(c),inventory:copy(game.inventory),equipped:copy(game.equipped),equippedInstances1061:copy(game.equippedInstances1061)};
 const deathReceiptId=JSON.stringify([row.event,row.quest,row.day,ordinal]);
 const receipts=[];
 for(const hero of revived)staged.campaign.heroFates[hero]={status:'Active',quest:row.quest,day:c.day};
 for(const hero of pending){
  const result=rules.recover(staged,hero,{deathReceiptId,defeatResolved:true,definition:(kind,id)=>definitions.definition(id,kind)});
  // A returned prior receipt must belong to the current Hero instance. Do not
  // let a stale replay associate a new defeat with an older replacement cycle.
  if(result.error||result.duplicate)return {error:result.error||'Party Stash already recorded this attempt for an earlier Hero instance.'};
  receipts.push(result.receipt.key);
 }
 c.heroFates=staged.campaign.heroFates;
 if(receipts.length){
  game.inventory=staged.inventory;game.equipped=staged.equipped;c.partyStash1061=staged.campaign.partyStash1061;
  if(staged.equippedInstances1061)game.equippedInstances1061=staged.equippedInstances1061;else delete game.equippedInstances1061;
 }
 return {changed:true,receipts};
}
// The failed-attempt rebuild prepares a retry board and is followed by Downtime.
// Carry the real pre-rebuild state through so this staging cannot replace Heroes.
function stageFailedAttemptReset(before,after){
 const attempt=closedAttempt(before),bc=before?.campaign,ac=after?.campaign;
 if(!downtimeCapability()?.enabled(before)||attempt?.row.outcome!=='Failed'||!ac||
    bc.instanceId32537!==ac.instanceId32537||attempt.row.quest!==ac.currentQuest||
    !equal(party(before),party(after))||!equal(bc.history,ac.history))return false;
 if(party(before).some(hero=>!body(before,hero)||!body(after,hero)))return false;
 for(const field of ['inventory','equipped','equippedInstances1061','xp','levels','lootDeck','lootDiscard','equipmentDecks','lootAcquired321','dragonlordsHoard1061','firstKingCrown1061']){
  if(own(before,field))after[field]=copy(before[field]);else delete after[field];
 }
 for(const field of ['heroFates','partyStash1061']){
  if(own(bc,field))ac[field]=copy(bc[field]);else delete ac[field];
 }
 for(const hero of party(before))body(after,hero).hp=body(before,hero).hp;
 return true;
}
function replacementGear(spec,decks){
 const equipment=copy(spec.equipment),definitions=itemRules();
 function take(id){
  const pool=decks?.[definitions?.definition(id,'equipment')?.rarity];
  const index=Array.isArray(pool)?pool.indexOf(id):-1;
  if(index<0)return false;
  pool.splice(index,1);return true;
 }
 for(const [slot,id] of Object.entries(equipment)){
  if(slot==='Accessory')equipment.Accessory=id.filter(take);
  else if(id&&!take(id))equipment[slot]=null;
 }
 return equipment;
}
function canonicalResources(before,quest){
 const out={};for(const k of persistent)if(own(before,k))out[k]=copy(before[k]);
 // The next-Quest builder is never the campaign's first item grant. This also
 // covers its temporary init() with rendering disabled during preparation.
 out.startingHealingPotionsInitialized=true;out.startingPotionRosterFix3233=true;
 out.xp??={};out.levels??={};out.inventory??={};out.equipped??={};
 const replacements=[],modern=downtimeCapability()?.enabled(before)===true;
 const staged=modern?{...before,campaign:copy(before.campaign),inventory:out.inventory,equipped:out.equipped,equippedInstances1061:out.equippedInstances1061}:null;
 if(staged){const recovered=settlePermanentDeaths(staged);if(recovered.error)return recovered}
 const campaign=staged?.campaign??before.campaign,ledger=staged&&stashRules()?.snapshot(staged);
 const heroFates=copy(campaign?.heroFates||{});
 for(const hero of party(before)){
  const fate=heroFates[hero];
  if(fate?.status==='Downed'){heroFates[hero]={...fate,status:'Survived',quest,day:campaign.day};continue}
  if(fate?.status!=='Lost')continue;
  if(modern&&body(before,hero)?.hp>0){heroFates[hero]={status:'Active',quest,day:campaign.day};continue}
  const spec=starting(hero);if(!spec)return {error:'Unknown Hero replacement specification.'};
  const receipt=modern?currentDeathReceipt(ledger,hero,fate):null;
  if(modern&&(!receipt||body(before,hero)?.hp!==0))return {error:'Finish the Hero’s attempt and confirm the permanent-death receipt before replacement.'};
  out.xp[hero]=0;out.levels[hero]=1;out.inventory[hero]=modern?[]:[{key:'loot:LT002',kind:'loot',id:'LT002',qty:1}];
  out.equipped[hero]=modern?replacementGear(spec,out.equipmentDecks):spec.equipment;
  if(out.equippedInstances1061)delete out.equippedInstances1061[hero];
  heroFates[hero]={status:'Replacement',quest,day:campaign.day};
  if(receipt){
   campaign.heroFates[hero]=heroFates[hero];
   const registered=stashRules().registerReplacement(staged,hero,{priorReceiptKey:receipt.key});
   if(registered.error)return registered;
  }
  replacements.push(hero);
 }
 if(out.equippedInstances1061&&!Object.keys(out.equippedInstances1061).length)delete out.equippedInstances1061;
 if((quest==='Q024'&&veiledSanctumSetup(before).market)||(quest==='Q036'&&mountainHeartSetup(before).clanWard))grantSetupHealingPotions(out,party(before));
 if(quest==='Q048'&&hollowBloomSetup(before).apothecary)grantSetupHealingPotions(out,party(before),'LT003');
 if(quest==='Q060'&&drownedTideSetup(before).quest.flags.q060Aids.freewake)grantSetupHealingPotions(out,party(before));
 const partyStash=staged?staged.campaign.partyStash1061:clericRules()?.hasReceipt(before)?copy(campaign?.partyStash1061):undefined;
 return {values:out,replacements,heroFates,partyStash};
}
function applySetupFates(before,game,quest,carry=canonicalResources(before,quest)){
 if(carry.error)return carry;
 game.campaign.heroFates=copy(carry.heroFates);
 if(downtimeCapability()?.enabled(before)===true||clericRules()?.hasReceipt(before)){
  if(carry.partyStash)game.campaign.partyStash1061=copy(carry.partyStash);
  else delete game.campaign.partyStash1061;
 }
 clericRules()?.preserve(before,game);
 return carry;
}
function preserveAscendanceTokens(before,next){
 for(const field of ['usesAscendanceTokens','ascendanceTokens']){
  if(own(before.campaign,field))next.campaign[field]=copy(before.campaign[field]);
  else delete next.campaign[field];
 }
}
function applyShardSetup(before,g,quest,carry=canonicalResources(before,quest)){
 if(carry.error)return carry;
 const c=before.campaign||{},nc=g.campaign;
 const rewards=typeof module==='object'&&module.exports?require('./quest-rewards-rules-33622.js'):globalThis.ascQuestRewardRules33622;
 const owner=party(before).find(h=>(carry.values.inventory?.[h]||[]).some(row=>{
  const qty=Number(row.qty);
  return row.kind==='loot'&&row.id==='LT149'&&Number.isSafeInteger(qty)&&qty>0;
 }));
 const marks=isObject(before.relicShardQuest33612)?copy(before.relicShardQuest33612):{};
 const key=`${quest}:${c.day??0}:${c.questAttempt??c.attempt??0}`;
 const trigger=!!owner&&rewards?.spec(quest)?.type==='Main'&&!marks[key];
 const token=trigger&&!!c.usesAscendanceTokens;
 const count=Number(c.ascendanceTokens??0);
 if(token&&(!Number.isSafeInteger(count)||count<0||count===Number.MAX_SAFE_INTEGER))return {error:'The campaign Ascendance Token count is invalid.'};
 let shardDraw=0;
 if(owner){
  const prefix={Aldric:'hero',Lyra:'lyra',Seraphine:'seraphine'}[owner];
  const zones=prefix?g:body(g,owner);
  const hand=zones?.[prefix?prefix+'Hand':'hand'],deck=zones?.[prefix?prefix+'Deck':'deck'];
  const draw=trigger&&!token;
  if(draw&&(!Array.isArray(hand)||!Array.isArray(deck)))return {error:'The Shard’s owner needs an opening Hero hand and deck.'};
  if(Array.isArray(hand)&&Array.isArray(deck)){
   const openingSize=5;
   // Older clients may already place the sixth card in the proposed opening hand.
   // Keep its original place in the draw order and settle the same draw once.
   const card=draw&&(hand.length>openingSize?hand[openingSize]:deck[0]);
   if(card&&(!isObject(card)||typeof card.uid!=='string'||!card.uid||[...hand,...deck].filter(row=>row?.uid===card.uid).length!==1)){
    return {error:'The Shard’s extra draw needs one exact Hero card in its owner’s deck.'};
   }
   if(hand.length>openingSize)deck.unshift(...hand.splice(openingSize));
   if(card){hand.push(deck.shift());shardDraw=1;}
  }
 }
 preserveAscendanceTokens(before,g);
 if(trigger){marks[key]=true;if(token)nc.ascendanceTokens=count+1;}
 if(Object.keys(marks).length)g.relicShardQuest33612=marks;else delete g.relicShardQuest33612;
 return {shardOwner:owner||null,shardToken:token,shardDraw};
}
function setupDecisionOptions(before,quest,choices={},carry=canonicalResources(before,quest)){
 if(carry.error)return carry;
 const c=before.campaign||{},heroes=party(before),n=Number(String(quest).slice(1));
 const exalted=key=>Number(c.factionReputation3342?.[key])>=5;
 const unused=!c.repPerks3360?.quest?.[quest]?.startPerks3360;
 const spiritCourt=unused&&n>=43&&n<=48&&exalted('spiritCourt');
 const spiritCourtRecipients=spiritCourt?heroes:[];
 const guardOwner=unused&&n>=49&&n<=60&&exalted('beaconOrder')?heroes[0]:
  spiritCourt&&choices?.spiritCourt==='Guarded'?(choices.spiritCourtHero??heroes[0]):null;
 const sanctifiedVanguard=guardOwner==='Seraphine'&&Number(carry.values.levels?.Seraphine||1)>=11?
  heroes.filter(hero=>hero!=='Seraphine'):[];
 return {spiritCourt,spiritCourtRecipients,sanctifiedVanguard};
}
// Rebuild only benefits already implemented by the equipment and Reputation
// runtimes. Derive them from the pre-transaction campaign, so client preparation
// and server validation can both call this without awarding a second Token.
function applySetupBenefits(before,g,quest,choices={}){
 const c=before.campaign||{},nc=g.campaign,carry=canonicalResources(before,quest);
 if(carry.error)return carry;
 const n=Number(String(quest).slice(1)),score=key=>Math.max(-5,Math.min(6,Number(c.factionReputation3342?.[key])||0));
 const already=!!c.repPerks3360?.quest?.[quest]?.startPerks3360;
 const {spiritCourt,spiritCourtRecipients}=setupDecisionOptions(before,quest,choices,carry);
 const chosenHero=choices?.spiritCourtHero;
 if(spiritCourt&&!['Guarded','Inspired'].includes(choices?.spiritCourt))return {error:'Choose the Spirit Court Exalted opening blessing.'};
 if(spiritCourt&&own(choices,'spiritCourtHero')&&!spiritCourtRecipients.includes(chosenHero))
  return {error:'Choose a Hero in the party to receive the Spirit Court opening blessing.'};
 if(c.c34Quest?.id==='Q034'||c.c34Quest?.id==='Q035'){
  // Carry forward only aid proven by an older save's surviving objective state.
  const {fastDescent,facilities}=mountainAid(c);
  if(fastDescent)nc.c3FastDescent=true;
  if(Object.keys(facilities).length)nc.c3SavedFacilities=facilities;
 }
 if(c.c34Quest?.id==='Q046'||c.c34Quest?.id==='Q047'){
  const {swift,sites}=eldergroveAid(c);
  if(swift)nc.c4SwiftBriarPursuit=true;
  if(sites.size)nc.c4SavedSites=[...sites];
 }
 const shard=applyShardSetup(before,g,quest,carry);if(shard.error)return shard;
 const perks=isObject(c.repPerks3360)?copy(c.repPerks3360):{};
 for(const key of ['quest','event','downtime'])if(!isObject(perks[key]))perks[key]={};
 const q=isObject(perks.quest[quest])?perks.quest[quest]:(perks.quest[quest]={});let blessing=null,spiritChoice=null;
 if(!already){
  if(n>=49&&n<=60&&score('beaconOrder')>=5)blessing='Guarded';
  else if(spiritCourt){
   spiritChoice=choices.spiritCourt;blessing=spiritChoice;
  }else if(n>=67&&n<=72&&score('firstDawn')>=5)blessing='Inspired';
 }
 q.startPerks3360=true;nc.repPerks3360=perks;
 g.questSetupChoices33626=spiritChoice?{spiritCourt:spiritChoice,...(chosenHero?{spiritCourtHero:chosenHero}:{})}:{};
 const recipient=spiritChoice?(chosenHero??spiritCourtRecipients[0]):party(before)[0];
 if(blessing&&recipient){
  const target=body(g,recipient),status=statusRules(),wasPresent=status.has(target,blessing);
  if(!wasPresent)(target.conditions??=[]).push(blessing);
  if(spiritChoice)status.recordTemporaryApplication(target,blessing,{wasPresent,source:'Spirit Court Exalted',round:1,
   duration:'Until the end of your next turn.'});
 }
 return {...shard,factionBlessing:blessing,factionBlessingRecipient:blessing?recipient:null};
}
function applySetupPropagation(before,g,quest,choices={}){
 const options=setupDecisionOptions(before,quest,choices);if(options.error)return options;
 const targets=options.sanctifiedVanguard,requested=choices?.sanctifiedVanguard;
 if(requested!=null&&(typeof requested!=='string'||!targets.includes(requested)))return {error:'The Sanctified Vanguard setup target is not eligible.'};
 const selected=targets.length===1?targets[0]:requested||null;
 const marker='Seraphine::Sanctified Vanguard';
 if(g.heroAbilityRuntime3362?.round)delete g.heroAbilityRuntime3362.round[marker];
 g.questSetupChoices33626??={};delete g.questSetupChoices33626.sanctifiedVanguard;
 if(selected){
  const target=body(g,selected);target.conditions??=[];if(!target.conditions.includes('Guarded'))target.conditions.push('Guarded');
  g.heroAbilityRuntime3362??={};g.heroAbilityRuntime3362.round??={};g.heroAbilityRuntime3362.round[marker]=1;
  g.questSetupChoices33626.sanctifiedVanguard=selected;
 }
 return {sanctifiedVanguard:selected};
}
function validate(before,proposed,command={}){
 if(!isObject(before)||!isObject(before.campaign)||!isObject(proposed)||!isObject(proposed.game))return {error:'Missing next-Quest game state.'};
 if(unsafe(proposed)||unsafe(command))return {error:'Unsafe Quest transition data.'};
 const quest=String(command.quest||''),from=String(command.fromQuest||''),c=before.campaign,next=proposed.game,nc=next.campaign;
 if(from!==String(c.currentQuest||''))return {error:'Quest transition no longer matches the current Quest.'};
 if(deadlineSpent(before))return {error:'The final Campaign Day has been spent. Advance the World Event before starting another Quest.'};
 if(!available(before,quest))return {error:'The next Quest is not available in the active World Event.'};
 const continuation=chapterContinuation(before,quest),targetEvent=continuation?.event||c.activeEvent,targetDay=continuation?.day??c.day;
 const wrongTrack=continuation&&(quest==='Q025'?nc?.c3Instability!==continuation.instability:nc?.c4Blight!==continuation.blight);
 if(!isObject(nc)||nc.currentQuest!==quest||String(nc.activeEvent)!==String(targetEvent)||Number(nc.day)!==Number(targetDay)||
    String(nc.instanceId32537||'')!==String(c.instanceId32537||'')||continuation&&nc.campaignEnded!==false||wrongTrack)
  return {error:'Quest transition changed campaign identity, World Event, Day or opening state.'};
 if(!equal(party(before),party(next))||!party(next).length||party(next).some(h=>!HEROES[h]))return {error:'Quest transition cannot change the party roster.'};
 if(next.round!==1||next.phase!=='Hero Phase'||nc.downtime!==false)return {error:'A new Quest must begin at Round 1 in Hero Phase.'};
 const cathedralPlan=quest==='Q054'?cathedralSetup(before):null;
 if(!isObject(next.tiles)||Object.keys(next.tiles).length!==(cathedralPlan?.saltCrypt?2:1)||next.tiles['0,0']?.id!==startingLocation(quest))return {error:'The next Quest must rebuild its authored starting Locations.'};
 if(!Array.isArray(next.pool)||!next.pool.length||next.pool.length>100||next.pool.some(t=>!/^L\d{3}$/.test(String(t?.id||''))||Number(String(t.id).slice(1))<1||Number(String(t.id).slice(1))>235)||new Set(next.pool.map(t=>t.id)).size!==next.pool.length||next.pool.some(t=>t.id===next.tiles['0,0'].id))return {error:'The next Quest Location Pool is invalid.'};
 if(continuation){
  const error=quest==='Q025'?validateFirstCollapseOpening(next):validateEldergroveOpening(next);
  if(error)return {error};
 }
 const royalTomb=quest==='Q020'?openingRoyalTomb(before,next):null;
 if(royalTomb?.error)return royalTomb;
 const veiledSanctum=quest==='Q024'?openingVeiledSanctum(before,next):null;
 if(veiledSanctum?.error)return veiledSanctum;
 const mountainSetup=quest==='Q036'?mountainHeartSetup(before):null;
 const mountainHeart=mountainSetup?openingRegionalFinale(next,mountainSetup,mountainSetup.constructBonus?'E062':null,'L124',
  'Q036 must start with the authored Mountain Heart enemies for this party and Instability.','Q036 must start with the authored Mountain Wards and boss phase.'):null;
 if(mountainHeart?.error)return mountainHeart;
 const bloomSetup=quest==='Q048'?hollowBloomSetup(before):null;
 const hollowBloom=bloomSetup?openingRegionalFinale(next,bloomSetup,bloomSetup.growthBonus,'L161',
  'Q048 must start with the authored Hollow Bloom enemies for this party and Blight.','Q048 must start with the authored Bloom Roots and boss phase.'):null;
 if(hollowBloom?.error)return hollowBloom;
 const breakwaterPlan=quest==='Q052'?breakwaterSetup(before):null;
 const breakwater=breakwaterPlan?openingBreakwater(next,breakwaterPlan):null;
 if(breakwater?.error)return breakwater;
 const cathedral=cathedralPlan?openingCathedral(next,cathedralPlan):null;
 if(cathedral?.error)return cathedral;
 const maelstrom=quest==='Q055'?openingMaelstrom(before,next):null;
 if(maelstrom?.error)return maelstrom;
 const beacon=quest==='Q056'?openingBeacon(before,next):null;
 if(beacon?.error)return beacon;
 const chains=quest==='Q057'?openingChains(before,next):null;
 if(chains?.error)return chains;
 const highTide=quest==='Q058'?openingHighTide(before,next):null;
 if(highTide?.error)return highTide;
 const deep=quest==='Q059'?openingShatteredDeep(before,next):null;
 if(deep?.error)return deep;
 const drownedTide=quest==='Q060'?openingDrownedTide(before,next):null;
 if(drownedTide?.error)return drownedTide;
 if(quest==='Q065'&&!openingOasis(next))return {error:'Q065 must start with every authored Echo Shrine still unresolved.'};
 if(quest==='Q066'&&!openingPalaceCarriesCovenant(before,next))return {error:'Q066’s opening Mirror Ward must match the party’s held Oasis Covenant Seal.'};
 if(quest==='Q068'&&!openingDawnPrisms(next))return {error:'Q068 must start with every authored Dawn Prism still unrestored.'};
 if(quest==='Q068'&&!equal(next.pool.map(tile=>tile.id).sort(),['L218','L221','L225','L226','L227']))
  return {error:'Q068 needs Solar Observatory, Sunforge, Eclipse Stair, and its other authored Locations.'};
 const eclipseGate=quest==='Q069'?openingEclipseGate(before,next):null;
 if(eclipseGate?.error)return eclipseGate;
 const fallenSun=quest==='Q072'?openingFallenSun(before,next):null;
 if(fallenSun?.error)return fallenSun;
 if(!fallenSun&&!royalTomb&&!veiledSanctum&&!mountainHeart&&!hollowBloom&&!breakwater&&!cathedral&&!maelstrom&&!beacon&&!deep&&!drownedTide&&!eclipseGate&&quest!=='Q001'&&(next.tiles['0,0'].enemies||[]).length)return {error:'Opening enemies require an authored setup specification for this Quest.'};
 const expected=canonicalResources(before,quest);if(expected.error)return expected;
 for(const key of resourceGuard){if(own(before,key)||own(next,key)){if(!equal(next[key],expected.values[key]))return {error:'Quest setup cannot change campaign '+key+' except the authored Lost Hero replacement.'}}}
 const status=continuation?continuationStatuses(before,quest):c.questStatus;
 if(!equal(status,nc.questStatus))return {error:'Quest setup cannot alter campaign questStatus.'};
 for(const key of ['history','lastQuestOutcome','questRewardReceipts33622','questRewardEquipmentOwed33622','factionReputation3342'])if(!equal(key==='factionReputation3342'?(c[key]||{}):c[key],key==='factionReputation3342'?(nc[key]||{}):nc[key]))return {error:'Quest setup cannot grant completion rewards or alter campaign '+key+'.'};
 for(const hero of party(before)){
  const st=body(next,hero);if(!isObject(st))return {error:'The next Quest is missing a party Hero.'};
  const pos=hero==='Aldric'?next.hero:st;if(Number(pos?.x)!==0||Number(pos?.y)!==0)return {error:'Every Hero must begin the next Quest in Stonebrook.'};
  if(!Number.isFinite(st.hp)||st.hp<1||st.hp>99)return {error:'The next Quest Hero Health is invalid.'};
 }
 const state=copy(proposed),g=state.game;
 if(royalTomb)g.tiles['0,0'].enemies=[royalTomb.enemy];
 if(veiledSanctum)g.tiles['0,0'].enemies=veiledSanctum.enemies;
 if(mountainHeart)g.tiles['0,0'].enemies=mountainHeart.enemies;
 if(hollowBloom)g.tiles['0,0'].enemies=hollowBloom.enemies;
 if(breakwater){
  const opening=g.tiles['0,0'];opening.enemies=breakwater.enemies;
  if(breakwaterPlan.flood)opening.c56Flood=true;else delete opening.c56Flood;
 }
 if(cathedral){
  const opening=g.tiles['0,0'];opening.enemies=cathedral.enemies;
  delete opening.c56Flood;
 }
 if(maelstrom)g.tiles['0,0'].enemies=maelstrom.enemies;
 if(beacon)g.tiles['0,0'].enemies=beacon.enemies;
 if(deep)g.tiles['0,0'].enemies=deep.enemies;
 if(drownedTide)g.tiles['0,0'].enemies=drownedTide.enemies;
 if(eclipseGate)g.tiles['0,0'].enemies=eclipseGate.enemies;
 if(fallenSun)g.tiles['0,0'].enemies=fallenSun.enemies;
 for(const k of persistent){if(own(expected.values,k))g[k]=copy(expected.values[k]);else delete g[k]}
 g.partyEvidence1058=0;g.partyResourceSpent1058={};g.partySupplySetupSpent1058=0;g.partyResourceSetupOpen1058=false;
 // The campaign record is canonical. Only the new scenario's runtime and scaling
 // context may be rebuilt; starting a Quest never settles the previous Quest.
 const preserved=copy(c);
 const questRuntimeKey=({Q001:'q001',Q002:'q002',Q003:'q003'})[quest];
 if(questRuntimeKey&&own(nc,questRuntimeKey))preserved[questRuntimeKey]=copy(nc[questRuntimeKey]);
 for(const key of ['genericQuest','c34Quest','c56Quest'])if(nc[key]?.id===quest)preserved[key]=copy(nc[key]);
 if(royalTomb)preserved.genericQuest=royalTomb.quest;
 if(veiledSanctum)preserved.genericQuest=veiledSanctum.quest;
 if(mountainHeart){preserved.c34Quest=mountainHeart.quest;preserved.c3Instability=mountainSetup.instability}
 if(hollowBloom){preserved.c34Quest=hollowBloom.quest;preserved.c4Blight=bloomSetup.blight}
 const campaignObjectives=ironspineSurveyObjectives(before,quest)||eldergroveObjectives(before,quest);
 if(campaignObjectives)preserved.c34Quest={id:quest,resolved:false,counters:{},
  flags:{optional:{},transformed:false,revealed:{[startingLocation(quest)]:true}},objectives:campaignObjectives};
 if(breakwater){
  preserved.c56Quest=breakwater.quest;preserved.c5Doomtide=breakwaterPlan.doomtide;
  if(breakwaterPlan.stormgateFlooded)preserved.c5StormgateFlooded=true;
 }
 if(cathedral){preserved.c56Quest=cathedral.quest;preserved.c5Doomtide=cathedralPlan.doomtide}
 if(maelstrom){
  preserved.c56Quest=maelstrom.quest;preserved.c5Doomtide=maelstrom.doomtide;
  if(maelstrom.tempestHerald)preserved.c5MaelstromTempestHerald=true;
 }
 if(beacon)preserved.c56Quest=beacon.quest;
 if(chains)preserved.c56Quest=chains.quest;
 if(highTide)preserved.c56Quest=highTide.quest;
 if(deep){
  preserved.c56Quest=deep.quest;preserved.c5Doomtide=deep.doomtide;
  if(deep.chainwarden)preserved.c5ShatteredDeepChainwarden=true;
 }
 if(drownedTide)preserved.c56Quest=drownedTide.quest;
 if(eclipseGate)preserved.c56Quest=eclipseGate.quest;
 if(fallenSun)preserved.c56Quest=fallenSun.quest;
 if(nc.playerScaling32761?.current?.id===quest)preserved.playerScaling32761=copy(nc.playerScaling32761);
 preserved.currentQuest=quest;preserved.downtime=false;
 // Match level-progression root(): these are per-Quest/round counters, not
 // permanent progression. Old Round10 cooldown stamps cannot enter Round1.
 if(own(c,'levelRuntime3360'))preserved.levelRuntime3360={quest,hero:{},groupDamage:{},round:0,roundStart:{}};
 for(const hero of party(before)){
  const lost=expected.replacements.includes(hero);
  const st=body(g,hero);st.hp=specMaxForSetup(g,hero);st.maxHp=HEROES[hero].maxHp;st.actions=0;st.conditions=[];st.reactionsUsed=0;
  if(hero==='Aldric'){g.hero={x:0,y:0};g.conditions=[]}else{st.x=0;st.y=0;st.maxHp=HEROES[hero].maxHp}
  if(lost&&preserved.levelRuntime3360?.hero)delete preserved.levelRuntime3360.hero[hero];
 }
 // Battle Ready is a fresh, authored setup benefit, never an old Status carry.
 if(party(before).includes('Aldric')&&Number(g.levels?.Aldric||1)>=2)g.conditions=['Guarded'];
 g.campaign=preserved;
 if(continuation)applyChapterContinuation(before,g,quest);
 hotfix.preserveHiddenTrail(before,g);
 applySetupFates(before,g,quest,expected);
 const setup=applySetupBenefits(before,g,quest,next.questSetupChoices33626);if(setup.error)return setup;
 const propagation=applySetupPropagation(before,g,quest,next.questSetupChoices33626);if(propagation.error)return propagation;
 statusRules()?.woundSetup(before,g,quest);
 applyOpeningStatuses(before,g);
 g.round=1;g.phase='Hero Phase';g.passedHeroes32521={};g.activeHero=party(before).includes(g.activeHero)?g.activeHero:party(before)[0];
 for(const key of ['roomAuthority3300','heroAuthority3303','resourceAuthority3310','phaseAuthority3311','explorationAuthority3305','legacyPatchAuthority3322']){delete g[key];delete state[key]}
 delete state.pending;state.pending={pLoc:null,pSearch:null,pEnc:null,selected:null};
 return {state,replacements:expected.replacements,quest,fromQuest:from};
}
return {version:'3.36.26',available,ironhavenChapterExit,chapterContinuation,applyChapterContinuation,deadlineSpent,worldEventAdvance,starting,startingLocation,veiledSanctumSetup,mountainHeartSetup,ironspineSurveyObjectives,eldergroveObjectives,hollowBloomSetup,breakwaterSetup,cathedralSetup,maelstromSetup,beaconSetup,chainsSetup,highTideSetup,shatteredDeepSetup,drownedTideSetup,fallenSunSetup,eclipseGateSetup,finishGoblinUprisingDefeat,validateGoblinUprisingDefeat,preserveGoblinUprisingDefeat,finishDrownedTideDefeat,validateDrownedTideOutcome,finishFallenSunDefeat,validateFallenSunOutcome,applyOpeningStatuses,maxHealth,setupMaxHealth:specMaxForSetup,canonicalResources,closedAttempt,currentDeathReceipt,settlePermanentDeaths,stageFailedAttemptReset,applySetupFates,applyShardSetup,preserveAscendanceTokens,sealStartingItems,startingItemsSettled,setupDecisionOptions,applySetupBenefits,applySetupPropagation,validate,persistent:[...persistent]};
});
