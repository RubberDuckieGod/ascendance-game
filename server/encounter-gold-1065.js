'use strict';
// Room-owned receipts for unambiguous printed Gold rewards. Choices remain in
// their authored resolver rather than silently converting an item into Gold.
const R=require('../public/location-quest-rules-33627.js');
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
// The printed EN008 and EN019 combat branches pay Reputation, not just Gold.
// Do not apply this to their non-combat choices or to an unverified defeat.
function combatReputation(cardId,severity){
 const s=Number(severity);
 return ['EN008','EN019'].includes(cardId)&&Number.isSafeInteger(s)&&s>=5?(s>=7?2:1):0;
}
function authority(g){const a=g?.encounterGold1065;return a?.scope===scope(g)&&a.entries&&typeof a.entries==='object'?a:null}
function register(g,p,spawned){
 const ids=[...new Set((spawned||[]).map(x=>String(x.roomEnemyId||'')).filter(Boolean))];
 const es=rows(g).filter(e=>ids.includes(String(e.roomEnemyId3301))&&Number(e.hp)>0);
 if(ids.length&&es.length!==ids.length)return {registered:false};
 const value=amount(p,es),reputation=es.length?combatReputation(p?.card?.id,p?.severity):0;
 if(!Number.isSafeInteger(value)||value<0||(!value&&!reputation))return {registered:false};
 const serial=String(p?.encounterSerial33621||'');if(!serial||!/^\d+$/.test(serial))return {registered:false};
 const a=authority(g)||{scope:scope(g),entries:{}};if(own(a.entries,serial))return {registered:false,duplicate:true};
 const tokens=[...new Set(es.map(e=>String(e.encounterToken||'')).filter(Boolean))];
 if(reputation&&tokens.length!==1)return {registered:false};
 a.entries[serial]={serial,cardId:p.card.id,name:p.card.name,actor:p.hero,amount:value,enemyIds:ids,tokens,awarded:false};g.encounterGold1065=a;
 if(tokens.length===1&&!g.activeEncounter320)g.activeEncounter320={token:tokens[0],id:p.card.id,name:p.card.name,severity:p.severity,origin:clone(p.origin||{}),reward:p.card.reward,failure:p.card.failure};
 return {registered:true,amount:value,granted:settle(g).granted};
}
function settle(g){
 const a=authority(g);if(!a)return {granted:0};
 const living=new Set(rows(g).filter(e=>Number(e.hp)>0).map(e=>String(e.roomEnemyId3301||'')));
 let granted=0;
 for(const e of Object.values(a.entries)){
  if(e.awarded||e.enemyIds.some(id=>living.has(id)))continue;
  e.awarded=true;e.awardedRound=Number(g.round||1);
  if(!e.amount)continue;
  g.gold=Number(g.gold||0)+e.amount;granted+=e.amount;
  (g.adventureLog??=[]).unshift('ENCOUNTER REWARD — '+e.name+': party gains '+e.amount+' Gold.');if(g.adventureLog.length>1000)g.adventureLog.length=1000;
 }
 return {granted};
}
// Only consume a server-verified closure receipt in the same game. Registered
// Gold continues through its original ledger; older restored active encounters
// may lack that ledger, so the fixed printed Gold is recovered once here.
function settleClosed(g,active,closed){
 const none={granted:0,reputation:0};
 if(!active?.token||!closed?.closed||closed.token!==active.token||closed.id!==active.id)return none;
 const reputation=combatReputation(active.id,active.severity);if(!reputation)return none;
 const receipts=g.encounterCompletionAuthority33627?.closed;
 if(!own(receipts,active.token))return none;
 const receipt=receipts[active.token];
 if(receipt.id!==active.id||receipt.commandId!==closed.receipt?.commandId||receipt.rewardSettled1090)return none;
 const managed=Object.values(authority(g)?.entries||{}).some(e=>e.cardId===active.id&&e.tokens?.includes(active.token)&&e.amount>0);
 const granted=active.id==='EN008'&&!managed?15:0;
 receipt.rewardSettled1090={gold:granted,reputation};
 if(granted)g.gold=Number(g.gold||0)+granted;
 g.reputation=Number(g.reputation||0)+reputation;
 (g.adventureLog??=[]).unshift('ENCOUNTER REWARD — '+String(active.name||active.id)+': party gains '+(granted?granted+' Gold and ':'')+reputation+' Reputation.');
 if(g.adventureLog.length>1000)g.adventureLog.length=1000;
 return {granted,reputation};
}
// Legacy completion packets explicitly identify their optimistic reward. They
// cannot pre-pay a room-owned combat reward while the final enemy still lives.
// Leave unrelated resource updates alone; balances alone are not proof of a reward.
function deferLegacyReward(g,proposed,reason){
 if(String(reason||'').trim().toLowerCase()!=='encounter completion reward')return null;
 const active=g?.activeEncounter320,reputation=combatReputation(active?.id,active?.severity);
 if(!active?.token||!reputation||!rows(g).some(e=>e.encounterToken===active.token&&Number(e.hp)>0))return null;
 if(!proposed||typeof proposed!=='object')return {error:'Missing encounter reward snapshot.'};
 const goldNow=Number(g.gold||0),repNow=Number(g.reputation||0);
 const deltaGold=Number(proposed.gold)-goldNow,deltaRep=Number(proposed.reputation)-repNow;
 const registered=Object.values(authority(g)?.entries||{}).some(e=>e.cardId===active.id&&e.tokens?.includes(active.token)&&e.amount>0);
 const expectedGold=active.id==='EN008'?15:0;
 if(deltaRep!==reputation||!(deltaGold===expectedGold||(registered&&deltaGold===0)))return {error:'Encounter reward must match the printed combat outcome.'};
 return {resources:{...proposed,gold:goldNow,reputation:repNow},deferred:true,token:active.token};
}
function preserve(before,next,fresh=false){const a=authority(before);if(!fresh&&a&&scope(before)===scope(next))next.encounterGold1065=clone(a);else delete next.encounterGold1065}
module.exports={amount,register,settle,settleClosed,combatReputation,deferLegacyReward,preserve};
