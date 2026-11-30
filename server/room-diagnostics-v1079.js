'use strict';
const Q=require('./q001-victory-v1079.js');
const MAX=100;
const clean=(v,n=220)=>typeof v==='string'?v.replace(/[\x00-\x1f\x7f]/g,' ').replace(/(?:Bearer\s+|(?:token|password|authorization|secret)\s*[=:]\s*)[^\s,;]+/gi,'[redacted]').slice(0,n):null;
const seq=v=>Number.isFinite(Number(v))?Number(v):null;
function summary(r){
 const g=r?.latestState?.game,c=g?.campaign,t=r?.turnAuthority3300;
 return {revision:seq(r?.revision),quest:clean(c?.currentQuest,12),event:clean(c?.activeEvent,12),day:seq(c?.day),round:seq(g?.round),phase:clean(g?.phase,40),status:clean(c?.questStatus?.[c?.currentQuest],20),downtime:!!c?.downtime,afterQuest:!!c?.afterQuestExplore32920?.active,turnHero:clean(t?.turnHero,24),resolving:!!t?.resolving,seqs:{turn:seq(t?.seq),hero:seq(r?.heroSeq3303),combat:seq(r?.combatSeq3301),resource:seq(r?.resourceSeq3310),explore:seq(r?.exploreSeq3305),phase:seq(r?.phaseSeq3311),epoch:seq(g?.questTransitionAuthority33626?.epoch)},pending:{enemy:!!r?.enemyActivation1074,phase:!!r?.phaseTxn3320,choices:[...r?.enemyChoices1074?.values?.()||[]].filter(x=>!x.result&&!x.cancelled).length,explore:Object.keys(r?.explorePending3305||{}).length},q001:c?.currentQuest==='Q001'?Q.inspect(g):null};
}
function record(r,kind,detail={},now=Date.now()){
 if(!r)return null;const entry={at:new Date(now).toISOString(),kind:clean(kind,64),hero:clean(detail.hero,24),command:clean(detail.command,64),id:typeof detail.id==='string'&&/^[\w:.-]{1,180}$/.test(detail.id)?detail.id:null,reason:clean(detail.reason),code:clean(detail.code,64),...summary(r)};
 const store=r.diagnostics1079||(r.diagnostics1079={events:[],last:null});
 const key=JSON.stringify([entry.kind,entry.hero,entry.command,entry.reason,entry.revision,entry.q001?.rescued,entry.q001?.captainDefeated]);
 if(store.last?.key===key&&now-store.last.at<2000)return null;
 store.last={key,at:now};store.events.push(entry);if(store.events.length>MAX)store.events.shift();return entry;
}
function rejected(r,ws,packet){
 if(packet?.from!=='SERVER'||!(/REJECTED|_DENIED$|STATE_WRITE_DEPRECATED|STATE_IGNORED_RESOLVING/.test(String(packet.type))))return null;
 return record(r,'command-rejected',{hero:ws?.role,command:packet.type,id:packet.data?.id,reason:packet.data?.reason|| (packet.type==='STATE_REJECTED'?'Stale room revision':undefined),code:packet.data?.code});
}
function report(r){return {version:'10.79',state:summary(r),events:[...(r?.diagnostics1079?.events||[])]};}
module.exports={summary,record,rejected,report,MAX,clean};
