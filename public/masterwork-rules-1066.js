// Masterwork is a free Quest setup choice belonging only to Mira.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ascMasterwork1066=api})(globalThis,()=>{
'use strict';
const flag='Mira::Masterwork',slots=['Weapon','Armor','Accessory'],unlockXp=1400;
function unlocked(g){const xp=Number(g?.xp?.Mira??0);return Number.isFinite(xp)&&xp>=unlockXp}
function scope(g){return JSON.stringify([String(g?.campaign?.instanceId32537||''),String(g?.campaign?.currentQuest||''),Number(g?.questTransitionAuthority33626?.epoch||0),Number(g?.campaign?.day||1),String(g?.campaign?.questAttempt||'')])}
function equipment(g){const e=g?.equipped?.Mira||{};return slots.filter(slot=>Array.isArray(e[slot])?e[slot].some(Boolean):!!e[slot])}
function active(g){return Array.isArray(g?.partyHeroes)&&g.partyHeroes.includes('Mira')&&!!g.campaign?.currentQuest&&!g.campaign.downtime&&!g.campaign.campaignEnded&&(g.campaign.questStatus?.[g.campaign.currentQuest]||'Available')==='Available'&&g.phase==='Hero Phase'&&Number(g.heroRuntimeStates?.Mira?.hp??g.extraHeroes?.Mira?.hp??0)>0}
function receipt(g){const a=g?.masterworkAuthority1066;return a?.scope===scope(g)&&a?.actor==='Mira'&&slots.includes(a.slot)?a:null}
function ownerMayChoose(g,role,started=true){return started&&role==='Mira'&&unlocked(g)&&active(g)&&!receipt(g)&&equipment(g).length>0}
function apply(g,role,cmd={},context={}){
 if(role!=='Mira')return {error:'Only Mira may select her Masterwork.'};
 if(cmd.scope!==scope(g))return {error:'The Quest changed. Review the current Masterwork choice.'};
 if(!unlocked(g))return {error:'Masterwork requires Level 5 Mira.'};
 const prior=receipt(g);if(prior)return prior.slot===cmd.slot?{duplicate:true,receipt:prior}:{error:'Masterwork is already selected for this Quest.'};
 if(!context.started||context.resolving||!ownerMayChoose(g,role,true))return {error:'Masterwork is unavailable in the current room phase.'};
 if(!equipment(g).includes(cmd.slot))return {error:'Select one of Mira’s equipped slots.'};
 const a={scope:scope(g),actor:'Mira',slot:cmd.slot,round:Number(g.round||1)};
 g.masterworkAuthority1066=a;g.heroAbilityRuntime3362??={};(g.heroAbilityRuntime3362.flags??={})[flag]=a.slot;
 (g.adventureLog??=[]).unshift('HERO ABILITY — Mira · Masterwork: '+a.slot+' selected for this Quest.');
 return {selected:true,receipt:a};
}
function preserve(before,next,fresh=false){
 if(!next)return;const a=!fresh&&scope(before)===scope(next)?receipt(before):null;
 if(a){next.masterworkAuthority1066={...a};next.heroAbilityRuntime3362??={};(next.heroAbilityRuntime3362.flags??={})[flag]=a.slot}
 else{delete next.masterworkAuthority1066;if(next.heroAbilityRuntime3362?.flags)delete next.heroAbilityRuntime3362.flags[flag]}
}
return {flag,scope,equipment,active,unlocked,receipt,ownerMayChoose,apply,preserve};
});
