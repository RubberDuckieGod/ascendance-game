// EQ100 Pathfinder, Equipment Deck. An entry creates an option to look, not a draw.
(function(root,factory){
 const rules=factory();
 if(typeof module==='object'&&module.exports)module.exports=rules;
 else root.ascScoutCompass1061=rules;
})(globalThis,()=>{
 'use strict';
 const field='scoutCompass1061', privateKey='scoutCompassCard1061', op='SCOUT_COMPASS_1061';
 const phaseField='scoutCompassPhase1061', reelIn='E060.ReelIn', phaseAbility='EQ100.PathfinderReelIn';
 const clone=value=>JSON.parse(JSON.stringify(value));
 const scope=g=>JSON.stringify([g?.campaign?.instanceId32537,g?.campaign?.currentQuest??g?.scenario,
  g?.questTransitionAuthority33626?.epoch??g?.campaign?.questAttempt??g?.partyResourceEpoch1058,Number(g?.round)]);
 const status=()=>typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;
 const firstVisit=()=>typeof module==='object'&&module.exports?require('./first-visit-rules-v1061.js'):globalThis.ascFirstVisit1061;
 const scoutPatrol=()=>typeof module==='object'&&module.exports?require('./scout-patrol-1061.js'):globalThis.ascScoutPatrol1061;
 const encounters=()=>typeof module==='object'&&module.exports?require('./encounter-effects-v1070.js'):globalThis.ascEncounterEffects1070;
 const held=(g,hero)=>[].concat(g?.equipped?.[hero]?.Accessory||[]).includes('EQ100');
 const used=(g,hero)=>g?.[field]?.scope===scope(g)&&['peek','used'].includes(g[field].heroes?.[hero]?.stage);

 function eligible(g,hero){
  return g?.phase==='Hero Phase'&&!g.campaign?.downtime&&!g.campaign?.campaignEnded&&
   (g.partyHeroes||[]).includes(hero)&&Number(status().body(g,hero)?.hp)>0&&held(g,hero);
 }

 function current(g,hero){
  const state=g?.[field],row=state?.heroes?.[hero];
  if(state?.scope!==scope(g)||!row||!eligible(g,hero))return null;
  const pos=status().position(g,hero);
  return pos&&row.to===`${pos.x},${pos.y}`?row:null;
 }

 function record(g,hero,from,to){
  if(!from||from===to||!g.tiles?.[to])return false;
  const prior=g[field]?.scope===scope(g)?g[field].heroes[hero]:null;
  if(prior?.stage==='peek'||prior?.stage==='used')return false;
  if(!eligible(g,hero)){
   if(!prior)return false;
   delete g[field].heroes[hero];
   return true;
  }
  if(prior?.stage==='offer'&&prior.from===from&&prior.to===to)return false;
  if(g[field]?.scope!==scope(g))g[field]={scope:scope(g),heroes:{}};
  const serial=(prior?.serial||0)+1;
  g[field].heroes[hero]={hero,id:`${Number(g.round)}:${hero}:${serial}`,serial,from,to,stage:'offer'};
  return true;
 }

 function top(g){
  const card=g?.encDeck?.[0],id=typeof card==='string'?card:card?.id;
  return typeof id==='string'&&/^EN\d{3}$/.test(id)?card:null;
 }

 function phaseCard(g,hero){
  return held(g,hero)&&!used(g,hero)&&Number(status().body(g,hero)?.hp)>0?top(g):null;
 }

 function finishReelIn(g,receipt){
  const {hero,round,to,choice}=receipt;
  if(round!==Number(g.round)||!['leave','bottom'].includes(choice)||!phaseCard(g,hero))return false;
  const p=status().position(g,hero);
  if(!p||`${p.x},${p.y}`!==to)return false;
  if(choice==='bottom'&&g.encDeck.length>1)g.encDeck.push(g.encDeck.shift());
  if(g[field]?.scope!==scope(g))g[field]={scope:scope(g),heroes:{}};
  g[field].heroes[hero]={stage:'used',to};
  return true;
 }

 function describe(card){
  if(typeof card==='string')return card;
  return [`${card.name||card.id} (${card.id})`,card.type,card.trigger,
   ...[card.a,card.b,card.c,card.d].map((text,index)=>text&&`${['Severity 1–2','Severity 3–4','Severity 5–6','Severity 7+'][index]} — ${text}`),
   card.reward&&`Reward — ${card.reward}`,card.failure&&`Failure — ${card.failure}`,card.scaling].filter(Boolean).join('\n');
 }

 function candidate(g,hero){
  const row=current(g,hero);
  if(row?.stage==='peek')return row;
  return row?.stage==='offer'&&top(g)?row:null;
 }

 function deckPending(g){
  return Object.keys(g?.[field]?.heroes||{}).find(hero=>candidate(g,hero)?.stage==='peek')??null;
 }

 function ready(g,hero,blocked=false){
  const row=candidate(g,hero);
  if(!row)return null;
  if(row.stage==='peek')return row;
  const tile=g.tiles[row.to];
  const patrolChoice=g.partyHeroes.some(owner=>scoutPatrol()?.offer(g,owner));
  // A clear unvisited Location must finish its ordinary First Visit first.
  // An Enemy already here prevents First Visit, so nothing is drawn for this entry.
  return !blocked&&!patrolChoice&&!encounters()?.undertow(g)&&!deckPending(g)&&tile&&!firstVisit()?.arrivalPending?.(g,hero,row.to)&&
   (tile.visited||tile.enemies?.some(en=>Number(en.hp)>0))?row:null;
 }

 function view(row){
  if(!row)return null;
  const {hero,id,to,stage}=row;
  return {hero,id,to,stage,...(stage==='peek'?{[privateKey]:{hero,claim:row.claim,card:clone(row.card)}}:{})};
 }

 function resolve(g,hero,command,{blocked=false,claim=null}={}){
  const row=ready(g,hero,blocked);
  if(!row||row.id!==command.offerId)return {error:'Pathfinder needs a current entry after its First Visit and other effects.'};
  const choice=command.choice;
  if(row.stage==='offer'){
   if(choice==='skip'){row.stage='skipped';return {choice};}
   if(choice!=='peek')return {error:'Choose whether to look at the top Encounter card.'};
   row.stage='peek';row.card=clone(top(g));row.claim=claim;
   return {choice};
  }
  if(row.claim!==claim)return {error:'Only the Pathfinder wearer can finish this deck choice.'};
  if(choice!=='leave'&&choice!=='bottom')return {error:'Leave the Encounter card on top or put it on the bottom.'};
  if(JSON.stringify(top(g))!==JSON.stringify(row.card)){
   // The use was spent on the look. It cannot be reused to see a changed card.
   row.stage='used';delete row.card;delete row.claim;
   return {choice:'stale'};
  }
  if(choice==='bottom'&&g.encDeck.length>1)g.encDeck.push(g.encDeck.shift());
  row.stage='used';delete row.card;delete row.claim;
  return {choice};
 }

 function rejoin(g,hero,oldClaim,newClaim){
  const row=candidate(g,hero);
  if(row?.stage!=='peek'||row.claim!==oldClaim||oldClaim===newClaim)return false;
  row.claim=newClaim;
  return true;
 }

 function preserve(before,next){
  if(!next)return;
  delete next[phaseField];
  if(before?.[field]?.scope===scope(before)&&scope(before)===scope(next))next[field]=clone(before[field]);
  else delete next[field];
 }

 return Object.freeze({field,privateKey,op,phaseField,reelIn,phaseAbility,held,used,phaseCard,finishReelIn,describe,
  record,candidate,deckPending,ready,view,resolve,rejoin,preserve});
});
