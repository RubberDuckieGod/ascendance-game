'use strict';

const {isDeepStrictEqual}=require('node:util');
const W=require('../public/enemy-world-v1074.js');
const R=require('../public/location-quest-rules-33627.js');
const {hitFromActivation}=require('./dragonfire-counter-1061.js');
const {enemyEntryRoute}=require('./dragonfire-overwatch-1061.js');

const field='weatheredFreshTracksPhase1061';
const ability='L001.FreshTracks';
const noTarget='no-target';
const points=value=>Number.isSafeInteger(value)&&value>0;

function projectEnemy(trial,id,key,route){
 const source=W.find(trial,id,false);
 if(!source||source.en.roomEnemyId3301!==id)return null;
 if(route!==undefined&&enemyEntryRoute(trial,id,route)?.at(-1)!==key)return null;
 if(source.key!==key){
  if(route===undefined)return null;
  source.t.enemies=source.t.enemies.filter(en=>en!==source.en);
  (trial.tiles[key].enemies??=[]).push(source.en);
 }
 return source.en;
}

function witnessCrushingBlow(game,sourceId,hero,request,locationId){
 if(game?.campaign?.currentQuest!=='Q005'||!request||typeof request.hitId!=='string'||request.hitId.length>300||
    !points(request.hpBefore)||!points(request.hpAfter)||request.hpBefore<=request.hpAfter)return null;
 const {from,to,hitId,hpBefore,hpAfter,route}=request;
 const prior=game.tiles?.[to],original=W.find(game,sourceId,false),printed=W.C.get('E010'),actor=W.S.body(game,hero);
 if(prior?.id!==locationId||prior.weatheredMapReveal1061!==true||prior.revealResolved||prior.revealingHero33627||
    !original||W.enemyId(original.en)!==printed.id||!actor||W.key(W.S.position(game,hero))!==from||actor.hp<=0||
    hpBefore>Math.max(Number(actor.hp),W.S.maxHp(game,hero))||W.S.actionError(original.en,{duringTurn:true})||
    !W.openRevealedConnection(game,from,to)||!hitFromActivation(game,{enemy:original.en,printed},hitId,false))return null;
 const trial=structuredClone(game);trial.phase='World Phase';
 const attacker=projectEnemy(trial,sourceId,from,route);
 if(!attacker)return null;
 const activationToken=hitId.slice(0,hitId.lastIndexOf('/'));
 (attacker.enemyState1074??={}).activationToken=activationToken;
 const body=W.S.body(trial,hero);body.hp=hpAfter;
 const effect=W.A.afterDamage(W.context(trial,attacker,{attack:{isAttack:true,melee:true}}),W.normalHero(trial,hero),hpBefore-hpAfter)
  .effects.find(row=>row.type==='moveHero'&&row.ability==='E010.CrushingBlow');
 if(!effect||effect.targetId!==hero||effect.fromKey!==from||effect.toKey!==to||!effect.forced||
    !W.moveUnit(trial,effect,{scoutCompass:false}))return null;
 const serial=Number(activationToken.slice(activationToken.lastIndexOf(':')+1));
 return {trial,evidence:{hero,from,to,sourceId,hitId,serial,round:Number(game.round)}};
}

function witness(game,sourceId,hero,request){
 if(!Array.isArray(request?.targets)||request.targets.length>40)return null;
 const entry=witnessCrushingBlow(game,sourceId,hero,request,'L001');
 if(!entry||!R.phaseFreshTracksPending(entry.trial,hero,request.to))return null;
 const {trial,evidence}=entry,{from,to,route}=request;
 const seen=new Set();
 for(const target of request.targets){
  if(!target||typeof target.id!=='string'||seen.has(target.id)||!W.openRevealedConnection(trial,to,target.tileKey)||
     !((target.id===sourceId)?target.tileKey===from&&isDeepStrictEqual(target.route,route):
       projectEnemy(trial,target.id,target.tileKey,target.route)))return null;
  seen.add(target.id);
 }
 const eligible=R.freshTracksTargets(trial,to);
 if(!eligible.every(target=>seen.has(target.id))||eligible.length!==seen.size)return null;
 return {evidence,options:eligible.map(({id,name,location})=>({id,label:name,description:location}))};
}

function validate(game,next,plays){
 const records=[...(plays?.values()||[])];
 if(records.some(play=>!play.receipt))return 'Finish the entrant’s Fresh Tracks choice before ending this phase.';
 const expected=Object.fromEntries(records.map(play=>[play.receipt.to,play.receipt]));
 if(!isDeepStrictEqual(next[field]||{},expected))return 'The Enemy phase must keep the approved Fresh Tracks choices.';
 for(const {receipt} of records){
  const {hero,to,round,sourceId,serial,enemyId}=receipt,site=next.tiles?.[to];
  if(round!==Number(game.round)||site?.id!=='L001'||site.weatheredMapReveal1061||!site.revealResolved||
     !isDeepStrictEqual(site.firstReveal33627,{location:'L001',hero,round,weatheredMap1061:true}))
   return 'The Enemy phase must finish this Forest Path Reveal for its actual entrant.';
  const source=W.find(next,sourceId,false)?.en,target=enemyId&&W.find(next,enemyId,false)?.en;
  if(source&&Number(source.enemyState1074?.activationSerial||0)<serial||target&&
    (target.locationMovePenaltyRound!==round||target.locationMovePenalty!==1))
   return 'The Enemy phase must retain the approved same-Round Fresh Tracks movement penalty.';
 }
 delete next[field];
 return null;
}

function commit(game,plays){
 for(const {receipt} of plays?.values()||[]){
  const {hero,to,round,enemyId}=receipt,site=game.tiles[to];
  site.revealResolved=true;site.revealingHero33627=hero;site.revealedRound33627=round;
  site.firstReveal33627={location:'L001',hero,round,weatheredMap1061:true};
  delete site.weatheredMapReveal1061;
  const target=enemyId&&W.find(game,enemyId,false)?.en;
  if(target){target.locationMovePenaltyRound=round;target.locationMovePenalty=1;}
 }
}

module.exports={field,ability,noTarget,witnessCrushingBlow,witness,validate,commit};
