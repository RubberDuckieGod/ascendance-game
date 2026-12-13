'use strict';

const {isDeepStrictEqual}=require('node:util');
const W=require('../public/enemy-world-v1074.js');
const R=require('../public/location-quest-rules-33627.js');
const {witnessCrushingBlow}=require('./weathered-fresh-tracks-phase-1061.js');

const field='weatheredQuietRespitePhase1061';
const ability='L003.QuietRespite';
const options=[{id:'recover',label:'Recover 1 Health'},{id:'decline',label:'Decline recovery'}];

function witness(game,sourceId,hero,request){
 if(!request||R.quietRespiteRecipients(game,request.to).length)return null;
 const entry=witnessCrushingBlow(game,sourceId,hero,request,'L003');
 if(!entry||!R.phaseQuietRespitePending(entry.trial,hero,request.to))return null;
 return {options,evidence:{...entry.evidence,hpBefore:request.hpAfter}};
}

function validate(game,next,plays){
 const records=[...(plays?.values()||[])],submitted=next[field]||{};
 if(records.some(play=>!play.receipt)||Object.keys(submitted).length!==records.length)
  return 'Finish the entrant’s Quiet Respite choice before ending this phase.';
 for(const {receipt} of records){
  const {hero,to,round,sourceId,serial,choice,hpBefore}=receipt,site=next.tiles?.[to];
  const played=submitted[to],recovered=played?.recovered;
  if(!isDeepStrictEqual(played,{...receipt,recovered})||![0,1].includes(recovered)||choice==='decline'&&recovered!==0||
     recovered>0&&hpBefore>=W.S.maxHp(game,hero))
   return 'The Enemy phase must retain only the approved Quiet Respite recovery.';
  if(round!==Number(game.round)||site?.id!=='L003'||site.weatheredMapReveal1061||!site.revealResolved||
     !isDeepStrictEqual(site.firstReveal33627,{location:'L003',hero,round,weatheredMap1061:true}))
   return 'The Enemy phase must finish this Woodland Clearing Reveal for its actual entrant.';
  const source=W.find(next,sourceId,false)?.en;
  if(source&&Number(source.enemyState1074?.activationSerial||0)<serial)
   return 'The Enemy phase must retain the activation that led to Quiet Respite.';
 }
 delete next[field];
 return null;
}

function commit(game,plays){
 for(const {receipt:{hero,to,round}} of plays?.values()||[]){
  const site=game.tiles[to];
  site.revealResolved=true;site.revealingHero33627=hero;site.revealedRound33627=round;
  site.firstReveal33627={location:'L003',hero,round,weatheredMap1061:true};
  delete site.weatheredMapReveal1061;
 }
}

module.exports={field,ability,witness,validate,commit};
