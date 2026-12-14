'use strict';

const rules=require('../public/quest-rewards-rules-33622.js');
const W=require('../public/enemy-world-v1074.js');
const status=require('../public/status-rules-33627.js');

const ledger='q012BannerAuthority1061',defeat='q012GoblinKingDefeat1061';
const active=g=>g?.campaign?.currentQuest==='Q012'&&g.campaign.activeEvent==='WE004'&&!g.campaign.downtime&&
 !(g.campaign.campaignEnded||g.campaign.questStatus?.Q012==='Completed');
const openThrone=tile=>tile?.id==='L021'&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;
const scopedKing=(g,id)=>Object.values(g?.tiles||{}).flatMap(tile=>tile.enemies||[]).find(enemy=>
 W.enemyId(enemy)==='E032'&&!enemy.summoned1074&&!enemy.encounterToken&&
 (id==null||String(enemy.roomEnemyId3301||enemy.enemyUid1074||'')===id));

function init(g,{saved=false}={}){
 if(!active(g)||g[ledger])return false;
 const pair=Object.entries(g.tiles||{}).find(([,tile])=>openThrone(tile));
 if(!pair)return false;
 const known=g.campaign.genericQuest,old=known?.counters?.banners;
 const legacy=saved&&known?.id==='Q012'&&known.flags?.q012Setup===true&&Number.isInteger(old)&&old>=0&&old<=4;
 g[ledger]={tileKey:pair[0],remaining:legacy?old:4,payments:[],...(legacy?{legacy:true}:{})};
 return true;
}

function payment(g,h,id){
 if(!active(g)||g.phase!=='Hero Phase')return {error:'Banners can only be destroyed during Q012.'};
 const state=g[ledger],p=status.position(g,h),unit=status.body(g,h);
 if(state?.payments.some(row=>row.id===id))return {duplicate:true};
 if(!state||!state.remaining||!p||`${p.x},${p.y}`!==state.tileKey||!openThrone(g.tiles?.[state.tileKey])){
  return {error:'Destroy an intact Banner in the Goblin Throne Room.'};
 }
 if(status.actionError(unit)||Number(unit.attackOnlyActions||0)>=Number(unit.actions||0))return {error:'Destroying a Banner requires 1 general Action.'};
 if(!scopedKing(g)&&!g[defeat]&&!state.legacy)return {error:'Set up the Goblin King before destroying Banners.'};
 state.remaining--;
 state.payments.push({id,hero:h,round:g.round});
 const q=g.campaign.genericQuest;
 if(q?.id==='Q012')(q.counters??={}).banners=state.remaining;
 return {changed:true,activation:state.remaining===0?W.q012QueueFinalBanner(g):null};
}

function phaseDefeat(before,next){
 const claim=next[defeat],king=claim?.uid&&scopedKing(before,claim.uid);
 return king&&Number(king.hp)>0&&!(Number(scopedKing(next,claim.uid)?.hp)>0)&&claim.round===before.round&&
  before[ledger]?.tileKey===claim.tileKey&&before[ledger].remaining<=1?claim:null;
}

function phaseEvidence(before,next){
 return {...next,campaign:before.campaign,[ledger]:before[ledger],[defeat]:before[defeat]||phaseDefeat(before,next)};
}

function preserve(before,next,{freshAttempt=false,phaseResult=false}={}){
 if(!next)return;
 if(!freshAttempt&&before?.[ledger])next[ledger]=structuredClone(before[ledger]);else delete next[ledger];
 const pending=next.enemyRules1074?.pending;
 if(Array.isArray(pending)){
  const finalBanner=!freshAttempt&&before?.enemyRules1074?.pending?.find(W.isQ012FinalBannerActivation);
  const stillPending=finalBanner&&(!phaseResult||pending.some(effect=>effect.id===finalBanner.id));
  next.enemyRules1074.pending=pending.filter(effect=>!W.isQ012FinalBannerActivation(effect));
  if(stillPending)next.enemyRules1074.pending.push(structuredClone(finalBanner));
 }
 const death=!freshAttempt&&(before?.[defeat]||(phaseResult&&phaseDefeat(before,next)));
 if(death)next[defeat]=structuredClone(death);else delete next[defeat];
 if(next[ledger]&&next.campaign?.genericQuest?.id==='Q012'){
  (next.campaign.genericQuest.counters??={}).banners=next[ledger].remaining;
 }
 const earned=before?.campaign?.ancientBanner1061;
 if(next.campaign){
  next.campaign.ancientBannerLegacyChecked1061=true;
  if(earned)next.campaign.ancientBanner1061=structuredClone(earned);else delete next.campaign.ancientBanner1061;
  next.campaign.q012TrophiesLegacyChecked1061=true;
  const trophies=before?.campaign?.q012Trophies1061;
  if(trophies)next.campaign.q012Trophies1061=structuredClone(trophies);else delete next.campaign.q012Trophies1061;
  const writ=before?.campaign?.q012HeroWrit1061;
  if(writ)next.campaign.q012HeroWrit1061=structuredClone(writ);else delete next.campaign.q012HeroWrit1061;
 }
 constrain(before,next);
 constrainTrophyResources(before,next);
 preserveStash(before,next,isTrophy);
}

const isStoryReward=item=>['LT134',rules.heroWrit].includes(typeof item==='string'?item:item?.id);
const victoryTrophies=[...rules.goblinTrophyIds,'LT093'];
const isTrophy=item=>victoryTrophies.includes(typeof item==='string'?item:item?.id);
function preserveRows(old,proposed,match){
 const previous=Array.isArray(old)?old:[];
 const kept=previous.filter(match);
 const rows=Array.isArray(proposed)?proposed:[];
 if(JSON.stringify(rows.filter(match))===JSON.stringify(kept))return proposed;
 const restored=rows.filter(item=>!match(item));
 previous.forEach((item,index)=>{if(match(item))restored.splice(index,0,item)});
 return restored;
}
function preserveStash(before,next,match){
 if(!next.campaign)return;
 const priorStash=before?.campaign?.partyStash1061,stash=next.campaign.partyStash1061;
 const matches=entry=>match(entry?.item);
 if(!Array.isArray(stash?.items)&&(priorStash?.items||[]).some(matches))next.campaign.partyStash1061=structuredClone(priorStash);
 else if(Array.isArray(stash?.items))stash.items=preserveRows(priorStash?.items,stash.items,matches);
}
function constrainTrophyResources(before,next,{allowCarriedChanges=false}={}){
 for(const key of ['partyQuestItems','lootDeck','lootDiscard']){
  const rows=preserveRows(before?.[key],next[key],isTrophy);
  if(rows!==undefined)next[key]=rows;
 }
 const previous=before?.inventory||{};
 const heroes=new Set([...Object.keys(previous),...Object.keys(next.inventory||{})]);
 for(const id of victoryTrophies){
  const matches=item=>item?.id===id;
  const count=rows=>(Array.isArray(rows)?rows:[]).filter(matches).reduce((sum,item)=>sum+Number(item.qty??1),0);
  if(allowCarriedChanges){
   const proposed=Object.values(next.inventory||{}).flat().filter(matches);
   const total=proposed.reduce((sum,item)=>sum+Number(item.qty),0);
   const owned=Object.values(previous).reduce((sum,rows)=>sum+count(rows),0);
   if(proposed.every(item=>item.kind==='loot')&&total<=owned)continue;
  }
  for(const hero of heroes){
   const rows=preserveRows(previous[hero],next.inventory?.[hero],matches);
   if(rows!==undefined)(next.inventory??={})[hero]=rows;
  }
 }
}
function constrain(before,next){
 for(const key of ['partyQuestItems','lootDeck','lootDiscard']){
  const old=(Array.isArray(before?.[key])?before[key]:[]).filter(isStoryReward);
  if(!Array.isArray(next[key])&&!old.length)continue;
  const proposed=Array.isArray(next[key])?next[key]:[];
  if(JSON.stringify(proposed.filter(isStoryReward))===JSON.stringify(old))continue;
  next[key]=[...proposed.filter(item=>!isStoryReward(item)),...old];
 }
 const priorInventory=before?.inventory||{};
 for(const hero of new Set([...Object.keys(priorInventory),...Object.keys(next.inventory||{})])){
  const rows=Array.isArray(next.inventory?.[hero])?next.inventory[hero]:[];
  const held=(Array.isArray(priorInventory[hero])?priorInventory[hero]:[]).filter(isStoryReward);
  if(JSON.stringify(rows.filter(isStoryReward))!==JSON.stringify(held)){
   (next.inventory??={})[hero]=[...rows.filter(item=>!isStoryReward(item)),...held];
  }
 }
 if(next.campaign){
  const priorStash=before?.campaign?.partyStash1061,stash=next.campaign.partyStash1061;
  const held=(priorStash?.items||[]).filter(entry=>isStoryReward(entry?.item));
  if(!Array.isArray(stash?.items)&&held.length)next.campaign.partyStash1061=structuredClone(priorStash);
  else if(Array.isArray(stash?.items)&&JSON.stringify(stash.items.filter(entry=>isStoryReward(entry?.item)))!==JSON.stringify(held)){
   stash.items=[...stash.items.filter(entry=>!isStoryReward(entry?.item)),...held];
  }
 }
}

function completionError(before,proposed,evidence=before){
 const last=proposed?.campaign?.lastQuestOutcome;
 if(!active(before)||last?.quest!=='Q012'||last.outcome!=='Completed'||!before[ledger])return '';
 if(before[ledger].remaining>0)return 'Destroy all four Banners through paid Throne Room Actions before completing Q012.';
 if(!rules.goblinBannerVictoryReady(evidence)&&(!before[ledger].legacy||scopedKing(evidence)?.hp>0)){
  return 'Defeat the Goblin King through a room-authorized effect before completing Q012.';
 }
 return '';
}
function clearSeed(game){
 if(!game?.campaign)return;
 delete game.q005WarChiefDefeat1061;delete game.campaign.q005WarChiefSignet1061;
 for(const tile of Object.values(game.tiles||{}))for(const enemy of tile?.enemies||[])delete enemy.q005WarChief1061;
 delete game[ledger];delete game[defeat];delete game.campaign.ancientBanner1061;
 game.campaign.ancientBannerLegacyChecked1061=true;
 delete game.campaign.q012Trophies1061;
 game.campaign.q012TrophiesLegacyChecked1061=true;
 delete game.campaign.q012HeroWrit1061;
 const protectedReward=item=>isStoryReward(item)||isTrophy(item);
 if(Array.isArray(game.partyQuestItems))game.partyQuestItems=game.partyQuestItems.filter(item=>!protectedReward(item));
 for(const [hero,rows] of Object.entries(game.inventory||{}))if(Array.isArray(rows))game.inventory[hero]=rows.filter(item=>!protectedReward(item));
 const stash=game.campaign.partyStash1061;
 if(Array.isArray(stash?.items))stash.items=stash.items.filter(entry=>!protectedReward(entry?.item));
 const receipts=game.campaign.questRewardReceipts33622;
 if(receipts&&typeof receipts==='object')for(const [id,receipt] of Object.entries(receipts))if(receipt?.quest==='Q012')delete receipts[id];
}

module.exports={init,payment,preserve,constrain,constrainTrophyResources,completionError,clearSeed,phaseEvidence,active,ledger,defeat};
