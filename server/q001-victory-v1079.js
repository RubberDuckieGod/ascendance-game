'use strict';
// Reconcile the printed Q001 objective from the canonical room, never from a
// client's claimed payout. Both Captain-first and villager-first orders work.
const rewards=require('../public/quest-rewards-rules-33622.js');
const copy=v=>v==null?v:structuredClone(v);
const captain=e=>[e?.workbookId,e?.cardId,e?.enemyId,e?.id,e?.type].some(v=>/^(?:E006|Captain)$/i.test(String(v||'')))||/^Goblin Captain$/i.test(String(e?.name||'').trim());
const body=(g,h)=>h==='Aldric'?g:h==='Lyra'?g?.lyra:h==='Seraphine'?g?.seraphine:g?.heroRuntimeStates?.[h]||g?.extraHeroes?.[h];
function inspect(g){
 const c=g?.campaign,q=c?.q001,tiles=Object.values(g?.tiles||{}),living=tiles.flatMap(t=>(t?.enemies||[]).filter(e=>captain(e)&&Number(e.hp)>0));
 const spawned=q?.captainSpawned===true,lookout=tiles.some(t=>t?.id==='L006'),rescued=Number(q?.rescued),fires=Number(q?.fires),lost=Number(q?.lost||0),survivors=(g?.partyHeroes||[]).filter(h=>Number(body(g,h)?.hp)>0);
 const active=c?.currentQuest==='Q001'&&c?.activeEvent==='WE001'&&!c?.campaignEnded&&!c?.downtime&&(c?.questStatus?.Q001||'Available')==='Available'&&!!q;
 const defeated=spawned&&lookout&&!living.length;
 const missing=[];if(!spawned||!lookout)missing.push('Reveal Goblin Lookout and spawn its Captain');else if(living.length)missing.push('Defeat the Goblin Captain');
 if(!Number.isInteger(rescued)||rescued<2||rescued>4)missing.push('Rescue at least 2 Villagers');if(!Number.isInteger(fires)||fires<0||fires>=5)missing.push('Keep Stonebrook below 5 Fire Tokens');
 if(lost>=3)missing.push('Fewer than 3 Villagers lost');if(!survivors.length)missing.push('At least one surviving Hero');
 return {active,spawned,lookout,captainAlive:living.length,captainDefeated:defeated,rescued:Number.isFinite(rescued)?rescued:null,villagers:Number(q?.villagers||0),lost,fires:Number.isFinite(fires)?fires:null,survivors,ready:active&&defeated&&!missing.length,missing,status:c?.questStatus?.Q001||null,resolved:!!q?.resolved};
}
function settle(g,{actor,source='canonical-room',now=()=>new Date().toISOString()}={}){
 const seen=inspect(g);if(!seen.active)return {changed:false,inspection:seen};
 const q=g.campaign.q001;let changed=false;
 if(seen.spawned&&seen.lookout&&q.captainDefeated!==seen.captainDefeated){q.captainDefeated=seen.captainDefeated;changed=true;}
 if(!seen.ready)return {changed,inspection:seen};
 const c=g.campaign,day=Number(c.day);if(!Number.isInteger(day)||day<1||day>5)return {changed,error:'Q001 campaign day is invalid.',inspection:seen};
 const trial=copy(g),proposed=copy(trial),p=proposed.campaign,at=now();
 p.q001.captainDefeated=true;p.q001.resolved=true;p.questStatus={...p.questStatus,Q001:'Completed'};p.lastQuestOutcome={quest:'Q001',outcome:'Completed',day};
 const names=(g.partyHeroes||[]).map(h=>String(body(g,h)?.name||h));
 p.history=[...(p.history||[]),{event:p.activeEvent,quest:'Q001',outcome:'Completed',day,at,heroes32548:names,kills32548:Object.fromEntries((g.partyHeroes||[]).map((h,i)=>[names[i],Number(g.heroKills3259?.[h]||0)]))}];
 // Day 5 must settle this Quest before the existing authored World Event
 // transition can advance it; no sixth playable day or new setup is invented.
 const deadline=day===5;p.day=deadline?day:day+1;p.downtime=deadline;p.afterQuestExplore32920={active:!deadline,quest:'Q001',startedRound:Number(g.round||1),legacy:false};p.afterQuestExploreDismissed32920={...(p.afterQuestExploreDismissed32920||{}),Q001:deadline};
 const result=rewards.awardTransition(trial,proposed,{actor:(g.partyHeroes||[]).includes(actor)?actor:undefined,source:'canonical-q001-v1079',now:at});
 if(result.error||!result.changed)return {changed,error:result.error||'Q001 reward receipt already exists; inspect saved campaign.',inspection:seen};
 for(const key of ['q001','questStatus','lastQuestOutcome','history','day','downtime','afterQuestExplore32920','afterQuestExploreDismissed32920'])trial.campaign[key]=copy(p[key]);
 trial.campaign.q001RewardClaimed=true;trial.campaign.q001Completion1079={key:result.receipt.key,day,source,at};
 const text='Q001 COMPLETE: Goblin Captain defeated; '+seen.rescued+'/4 Villagers rescued; '+seen.fires+'/5 Fire Tokens. '+(deadline?'Enter Campaign Downtime at the World Event deadline.':'Free exploration remains open. Choose Proceed to Downtime when ready.');
 trial.adventureLog=[text,'Q001 REWARD: '+result.receipt.gold+' Gold; 100 XP for each surviving Hero; '+result.receipt.reputation+' Reputation; 1 Common Equipment reward.',...(trial.adventureLog||[])].slice(0,1000);
 Object.assign(g,trial);return {changed:true,completed:true,receipt:result.receipt,inspection:inspect(g)};
}
function same(before,next){return before?.campaign?.currentQuest==='Q001'&&next?.campaign?.currentQuest==='Q001'&&String(before.campaign.instanceId32537||'legacy')===String(next.campaign.instanceId32537||'legacy')}
function preserve(before,next){
 if(!same(before,next))return;
 const a=before.campaign,b=next.campaign;
 if(a.q001Completion1079&&a.questStatus?.Q001==='Completed'){
  // A current-revision compatibility snapshot may still hold older objective
  // flags. Preserve the victory and one-way aftermath transition.
  const proceed=b.downtime===true&&b.afterQuestExplore32920?.active===false&&b.afterQuestExploreDismissed32920?.Q001===true;
  for(const key of ['q001','q001RewardClaimed','q001Completion1079','day','lastQuestOutcome','history'])b[key]=copy(a[key]);
  b.questStatus={...b.questStatus,Q001:'Completed'};b.afterQuestExplore32920=copy(a.afterQuestExplore32920);b.afterQuestExploreDismissed32920=copy(a.afterQuestExploreDismissed32920);b.downtime=a.downtime===true;
  if(proceed&&a.afterQuestExplore32920?.active===true){b.afterQuestExplore32920.active=false;b.afterQuestExploreDismissed32920??={};b.afterQuestExploreDismissed32920.Q001=true;b.downtime=true}
 }else if(a.q001?.captainDefeated===true&&b.q001&&!b.downtime&&a.q001.captainSpawned===true&&inspect(before).captainDefeated){b.q001.captainDefeated=true;b.q001.captainSpawned=true;b.q001.lookoutRevealed=true}
}
function proceed(g){
 const c=g?.campaign;if(c?.currentQuest!=='Q001'||c.questStatus?.Q001!=='Completed'||c.lastQuestOutcome?.outcome!=='Completed'||c.lastQuestOutcome.quest!=='Q001')return {error:'Finish all Q001 victory objectives first.'};
 if(c.downtime&&c.afterQuestExplore32920?.active!==true)return {duplicate:true};
 if(c.afterQuestExplore32920?.active!==true||c.afterQuestExplore32920.quest!=='Q001')return {error:'Q001 victory exploration is not active.'};
 c.afterQuestExplore32920.active=false;c.afterQuestExploreDismissed32920??={};c.afterQuestExploreDismissed32920.Q001=true;c.downtime=true;
 g.adventureLog=['Q001: free exploration ended. Party proceeds to Campaign Downtime.',...(g.adventureLog||[])].slice(0,1000);
 return {changed:true};
}
module.exports={inspect,settle,preserve,proceed,captain};
