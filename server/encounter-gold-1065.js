'use strict';
// Room-owned receipts for unambiguous printed Gold rewards. Choices remain in
// their authored resolver rather than silently converting an item into Gold.
const R=require('../public/location-quest-rules-33627.js');
const searchGold=require('../public/search-travel-gold-1061.js');
const scoutPatrol=require('../public/scout-patrol-1061.js');
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
const clone=v=>JSON.parse(JSON.stringify(v));
const scope=g=>JSON.stringify([g?.campaign?.instanceId32537||'',g?.campaign?.currentQuest||'',Number(g?.questTransitionAuthority33626?.epoch||0),g?.campaign?.questAttempt||0]);
const rows=g=>Object.values(g?.tiles||{}).flatMap(t=>t.enemies||[]);
const fixed={EN002:20,EN003:10,EN007:25,EN016:20,EN018:25,EN022:25,EN023:30,EN024:30,EN025:35,EN026:20,EN031:15,EN032:20,EN035:25};
const elites=new Set(['E006','E007','E008','E009','E011','E012','E013','E014','E015','E016','E017','E021','E025','E028']);
function amount(p,enemies){
 const id=p?.card?.id,s=Number(p?.severity||0),ids=enemies.map(e=>R.enemyPortraitId(e));
 // EN009 is a Discovery: only its printed Severity 1–2 branch awards Gold.
 // Do not turn the higher-severity Loot/Item/Equipment results into money.
 if(id==='EN009')return !enemies.length&&Number.isInteger(s)&&s>=1&&s<=2?10:0;
 if(!enemies.length){const m=String(p?.text||'').trim().match(/^(?:gain\s+)?(\d+)\s+gold\.?$/i);return m?Number(m[1]):0}
 if(id==='EN001')return 15+5*ids.filter((v,i)=>elites.has(v)||(!v&&String(enemies[i].difficulty||'').toLowerCase()==='elite')).length;
 if(id==='EN006')return ids.includes('E012')?15:0;
 if(id==='EN008')return s>=5?15:0;
 if(id==='EN015')return s<=2?5:s<=4?10:s<=6?15:0;
 return fixed[id]||0;
}
function authority(g){const a=g?.encounterGold1065;return a?.scope===scope(g)&&a.entries&&typeof a.entries==='object'?a:null}
function register(g,p,spawned){
 const ids=[...new Set((spawned||[]).map(x=>String(x.roomEnemyId||'')).filter(Boolean))];
 const es=rows(g).filter(e=>ids.includes(String(e.roomEnemyId3301))&&Number(e.hp)>0);
 if(ids.length&&es.length!==ids.length)return {registered:false};
 const value=amount(p,es);if(!Number.isSafeInteger(value)||value<=0)return {registered:false};
 const serial=String(p?.encounterSerial33621||'');if(!serial||!/^\d+$/.test(serial))return {registered:false};
 const a=authority(g)||{scope:scope(g),entries:{}};if(own(a.entries,serial))return {registered:false,duplicate:true};
 const tokens=[...new Set(es.map(e=>String(e.encounterToken||'')).filter(Boolean))];
 a.entries[serial]={serial,cardId:p.card.id,name:p.card.name,actor:p.hero,amount:value,enemyIds:ids,tokens,awarded:false};g.encounterGold1065=a;
 if(tokens.length===1&&!g.activeEncounter320)g.activeEncounter320={token:tokens[0],id:p.card.id,name:p.card.name,severity:p.severity,origin:clone(p.origin||{}),reward:p.card.reward,failure:p.card.failure};
 return {registered:true,amount:value,granted:settle(g).granted};
}
function settle(g){
 const a=authority(g);
 const living=new Set(rows(g).filter(e=>Number(e.hp)>0).map(e=>String(e.roomEnemyId3301||'')));
 let granted=0;
 for(const e of Object.values(a?.entries||{})){
  if(e.awarded||e.enemyIds.some(id=>living.has(id)))continue;
  e.awarded=true;e.awardedRound=Number(g.round||1);g.gold=Number(g.gold||0)+e.amount;granted+=e.amount;
  if(e.cardId==='EN026')scoutPatrol.cancelPendingIncreases(g);
  (g.adventureLog??=[]).unshift('ENCOUNTER REWARD — '+e.name+': party gains '+e.amount+' Gold.');if(g.adventureLog.length>1000)g.adventureLog.length=1000;
 }
 const searchAwards=searchGold.settle(g);
 return searchAwards.length?{granted:granted+searchAwards.reduce((sum,row)=>sum+row.amount,0),searchAwards}:{granted};
}
function preserve(before,next,fresh=false){searchGold.preserve(before,next,fresh);const a=authority(before);if(!fresh&&a&&scope(before)===scope(next))next.encounterGold1065=clone(a);else delete next.encounterGold1065}
module.exports={amount,register,settle,preserve};
