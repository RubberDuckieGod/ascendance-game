// Q001 victory is settled from committed room data, before the last action
// can release turn ownership. No client reward totals or claimed kill flags.
'use strict';
const Rewards=require('../public/quest-rewards-rules-33622.js');
const Location=require('../public/location-quest-rules-33627.js');
const copy=x=>JSON.parse(JSON.stringify(x));
const quest='Q001';
const instance=g=>String(g?.campaign?.instanceId32537||g?.campaign?.playerScaling32761?.current?.instance||'legacy');
const captain=en=>!!en&&([en.workbookId,en.enemyId,en.cardId,en.id,en.type].some(v=>/^(?:E006|Captain)$/i.test(String(v||'')))||/\bgoblin captain\b/i.test(String(en.name||'')));
const captainAlive=g=>Object.values(g?.tiles||{}).some(t=>(t.enemies||[]).some(en=>captain(en)&&Number(en.hp)>0));
function active(g){
 const c=g?.campaign,q=c?.q001;
 return !!(c?.currentQuest===quest&&(c.questStatus?.[quest]||'Available')==='Available'&&!c.downtime&&!c.campaignEnded&&q&&!q.resolved);
}
function evidence(g){
 const q=g?.campaign?.q001;
 return !!(q?.captainSpawned===true&&q.lookoutRevealed===true&&Object.values(g.tiles||{}).some(t=>t.id==='L006')&&!captainAlive(g));
}
function ready(g){
 if(!active(g)||!evidence(g))return false;
 const c=g.campaign,q=c.q001;
 const rescued=Number(q.rescued),lost=Number(q.lost),villagers=Number(q.villagers),fires=Number(q.fires),day=Number(c.day);
 return c.activeEvent==='WE001'&&Number.isInteger(day)&&day>=1&&day<=5&&[rescued,lost,villagers,fires].every(Number.isInteger)&&rescued>=2&&rescued<=4&&lost>=0&&lost<3&&villagers>=0&&rescued+lost+villagers===4&&fires>=0&&fires<5&&(g.partyHeroes||[]).some(h=>Number(Location.body(g,h)?.hp)>0);
}
function settle(g,{now=new Date().toISOString(),random=Math.random,actor}={}){
 if(!active(g)||!evidence(g))return {changed:false};
 const victory=ready(g);
 if(!victory&&g.campaign.q001.captainDefeated===true)return {changed:false};
 const trial=copy(g);trial.campaign.q001.captainDefeated=true;
 if(!victory)return {changed:true,game:trial,captainConfirmed:true};
 const next=copy(trial),c=next.campaign,day=Number(c.day),finalDay=day===5;
 c.q001.resolved=true;c.q001RewardClaimed=true;
 c.questStatus??={};c.questStatus[quest]='Completed';
 c.lastQuestOutcome={quest,outcome:'Completed',day};
 c.history??=[];c.history.push({event:c.activeEvent,quest,outcome:'Completed',day,at:now,heroes32548:[...(next.partyHeroes||[])],kills32548:Object.fromEntries((next.partyHeroes||[]).map(h=>[h,Number(next.heroKills3259?.[h]||0)]))});
 c.day=finalDay?day:day+1;
 c.downtime=finalDay;
 c.afterQuestExplore32920={active:!finalDay,quest,startedRound:Number(next.round||1),legacy:false};
 c.afterQuestExploreDismissed32920={...(c.afterQuestExploreDismissed32920||{}),[quest]:finalDay};
 const award=Rewards.awardTransition(trial,next,{actor,now,random});
 if(award.error||!award.changed)return {changed:false,error:award.error||'Q001 reward settlement did not produce a new receipt.'};
 Rewards.preserve(trial,next);
 if(trial.campaign.factionReputation3342)next.campaign.factionReputation3342=trial.campaign.factionReputation3342;
 trial.campaign=next.campaign;
 const log=Array.isArray(trial.adventureLog)?trial.adventureLog:[];
 trial.adventureLog=log;
 log.unshift('Q001 COMPLETE — Goblin Captain defeated, at least 2 Villagers rescued, and fewer than 5 Fire Tokens. Quest rewards recorded by the room.');
 log.unshift(finalDay?'Q001 COMPLETE: Campaign Day limit reached. Proceed to the next World Event from Downtime.':'Q001 COMPLETE: free exploration is available, or choose Proceed to Downtime.');
 if(log.length>1000)log.length=1000;
 return {changed:true,game:trial,captainConfirmed:true,receipt:award.receipt};
}
// Keep the room-owned terminal outcome intact through delayed client patches,
// but still allow a legitimate Proceed to Downtime action.
function preserve(before,next){
 const a=before?.campaign,b=next?.campaign;
 if(a?.currentQuest!==quest||b?.currentQuest!==quest||instance(before)!==instance(next))return;
 if(a.questStatus?.[quest]!=='Completed'){
  if(active(before)&&a.q001?.captainDefeated===true&&evidence(before)&&b.downtime!==true&&b.lastQuestOutcome?.outcome!=='Failed'&&b.lastQuestOutcome?.outcome!=='Retreated'){
   b.q001??={};b.q001.captainDefeated=true;
  }
  return;
 }
 if(!Object.values(Rewards.receipts(before)).some(r=>r.quest===quest&&r.instance===instance(before)))return;
 const dismiss=b.downtime===true&&b.afterQuestExploreDismissed32920?.[quest]===true;
 b.questStatus??={};b.questStatus[quest]='Completed';
 for(const key of ['q001','q001RewardClaimed','lastQuestOutcome','history','day','afterQuestExplore32920','afterQuestExploreDismissed32920','downtime']){
  if(Object.prototype.hasOwnProperty.call(a,key))b[key]=copy(a[key]);else delete b[key];
 }
 if(dismiss&&a.afterQuestExplore32920?.active){
  b.afterQuestExplore32920.active=false;b.afterQuestExploreDismissed32920??={};b.afterQuestExploreDismissed32920[quest]=true;b.downtime=true;
 }
}
module.exports={captain,captainAlive,active,evidence,ready,settle,preserve};
