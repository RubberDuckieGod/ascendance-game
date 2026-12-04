'use strict';

const locationQuest=require('../public/location-quest-rules-33627.js');
const keyId='LT119';
const flags=['captainDefeated','strongboxKeyClaimed','strongboxOpened','strongboxRepaired1061','strongboxKeyReceipt1061'];
const itemId=item=>typeof item==='string'?item:item?.id;
const hasKey=rows=>Array.isArray(rows)&&rows.some(item=>itemId(item)===keyId);
const scope=g=>JSON.stringify([g?.campaign?.instanceId32537||'',g?.campaign?.currentQuest||'',g?.campaign?.questAttempt||0,Number(g?.questTransitionAuthority33626?.epoch||0)]);
const livingEnemies=g=>Object.values(g.tiles||{}).flatMap(tile=>(tile.enemies||[]).filter(e=>Number(e.hp)>0));

function victoryBoard(c){
 const aftermath=c?.afterQuestExplore32920;
 return c?.currentQuest==='Q002'&&c.questStatus?.Q002==='Completed'&&!c.downtime&&aftermath?.quest==='Q002'&&aftermath.active===true;
}

function capture(g){
 const c=g?.campaign,q=c?.q002;
 if(!(locationQuest.q002Active(g)||victoryBoard(c))||!q?.captainSpawned||q.strongboxKeyClaimed||q.strongboxOpened)return null;
 const captains=livingEnemies(g).filter(e=>!e.summoned1074&&e.roomEnemyId3301&&locationQuest.enemyPortraitId(e)==='E006');
 const authored=captains.filter(e=>!e.encounterToken);
 const chosen=authored.length===1?authored[0]:!authored.length&&captains.length===1&&q.pendingCaptain!==true?captains[0]:null;
 return chosen?{scope:scope(g),id:chosen.roomEnemyId3301,hp:Number(chosen.hp)}:null;
}

function award(g,before,actor,applied){
 const q=g?.campaign?.q002;
 if(!before||!q||before.scope!==scope(g)||q.strongboxKeyClaimed||q.strongboxOpened)return false;
 if(!locationQuest.q002Active(g)&&g.campaign.questStatus?.Q002!=='Completed')return false;
 if(applied&&!applied.some(e=>e.enemyId===before.id&&Number(e.hpBefore)>0&&Number(e.hpAfter)===0))return false;
 if(livingEnemies(g).some(e=>e.roomEnemyId3301===before.id))return false;
 q.captainDefeated=true;
 q.strongboxKeyClaimed=true;
 q.strongboxOpened=false;
 q.strongboxKeyReceipt1061={enemyId:before.id,hero:g.partyHeroes?.includes(actor)?actor:null,round:Number(g.round||1)};
 g.partyQuestItems=(g.partyQuestItems||[]).filter(item=>itemId(item)!==keyId);
 g.partyQuestItems.push(keyId);
 for(const field of ['lootDeck','lootDiscard'])if(Array.isArray(g[field]))g[field]=g[field].filter(item=>itemId(item)!==keyId);
 const log=g.adventureLog??=[];
 log.unshift('Q002 QUEST ITEM: Goblin Captain defeated — gain LT119 Merchant Strongbox Key.');
 log.length=Math.min(1000,log.length);
 return true;
}

function constrainResources(before,next,dropPartyKey=false){
 for(const field of ['partyQuestItems','lootDeck','lootDiscard']){
  if(!Array.isArray(next[field])&&!before?.[field]?.some(item=>itemId(item)===keyId))continue;
  const exact=dropPartyKey&&field==='partyQuestItems'?[]:(before?.[field]||[]).filter(item=>itemId(item)===keyId);
  next[field]=[...(next[field]||[]).filter(item=>itemId(item)!==keyId),...exact];
 }
}

function opensThroughResourceSync(before,next){
 return before.campaign?.q002?.strongboxOpened===false&&hasKey(before.partyQuestItems)&&
     (Array.isArray(next.partyQuestItems)&&!hasKey(next.partyQuestItems)||!hasKey(before.lootDeck)&&hasKey(next.lootDeck));
}

function preserve(before,next,freshAttempt=false){
 const old=before?.campaign?.q002;
 if(!next.campaign||!old&&!next.campaign.q002)return;
 const reset=freshAttempt&&before.campaign.currentQuest==='Q002'&&before.campaign.questStatus?.Q002!=='Completed';
 const q=next.campaign.q002??={};
 for(const field of flags){
  if(!reset&&old&&Object.hasOwn(old,field))q[field]=structuredClone(old[field]);
  else if(field==='captainDefeated'||field==='strongboxKeyClaimed'||field==='strongboxOpened')q[field]=false;
  else delete q[field];
 }
 constrainResources(before,next,reset);
}

function clearSeed(g){
 if(g.campaign?.q002){
  for(const field of flags)delete g.campaign.q002[field];
  g.campaign.q002.captainDefeated=false;
  g.campaign.q002.strongboxKeyClaimed=false;
  g.campaign.q002.strongboxOpened=false;
 }
 if(Array.isArray(g.partyQuestItems))g.partyQuestItems=g.partyQuestItems.filter(item=>itemId(item)!==keyId);
}

module.exports={capture,award,constrainResources,opensThroughResourceSync,preserve,clearSeed};
