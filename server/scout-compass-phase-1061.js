'use strict';
const {isDeepStrictEqual}=require('node:util');
const world=require('../public/enemy-world-v1074.js');
const rules=require('../public/scout-compass-1061.js');

function witness(game,sourceUid,hero,request){
 if(!rules.phaseCard(game,hero)||typeof request?.activation!=='string')return null;
 const trial=structuredClone(game),source=world.find(trial,sourceUid,false);
 if(world.enemyId(source?.en)!=='E060'||Number(source.en.hp)<=0)return null;
 const state=source.en.enemyState1074??={};
 const serial=Number(state.activationSerial||0)+1,activation=`${world.phaseToken(trial)}:${source.uid}:${serial}`;
 if(request.activation!==activation||world.S.has(source.en,'Knocked Down'))return null;
 const start=world.S.start(source.en,{token:activation,maxHp:source.en.max||source.en.maxHp,random:()=>0.5});
 if(!start.alive||start.stunned)return null;
 trial.phase='Enemy Phase';state.activationToken=activation;
 const effect=world.A.activationStart(world.context(trial,source.en)).effects.find(e=>e.ability===rules.reelIn);
 if(effect?.type!=='moveHero'||!effect.forced||effect.targetId!==hero||effect.fromKey!==request.from||
    effect.toKey!==request.to||source.key!==effect.toKey||!world.openRevealedConnection(trial,effect.fromKey,effect.toKey)||
    !world.moveUnit(trial,effect,{scoutCompass:false})||Number(world.body(trial,hero)?.hp)<=0)return null;
 return {hero,round:Number(trial.round),activation,serial,sourceUid,from:effect.fromKey,to:effect.toKey};
}

function validate(job,next){
 const plays=[...(job?.scoutCompassPlays1061?.values()||[])];
 if(plays.some(play=>play.stage!=='finished'))return 'Finish the Scout’s Compass choice before completing the Enemy Phase.';
 const viewed=plays.filter(play=>play.receipt);
 if(!isDeepStrictEqual(next[rules.phaseField]||{},Object.fromEntries(viewed.map(play=>[play.id,play.receipt]))))
  return 'The Enemy job must include each approved Scout’s Compass choice once.';
 if(viewed.length&&!isDeepStrictEqual(next.encDeck,job.scoutCompassDeck1061))
  return 'The Enemy job must keep the approved Encounter Deck order.';
 for(const {receipt} of viewed){
  const source=world.find(next,receipt.sourceUid,false);
  if(Number(source?.en.hp)>0&&Number(source.en.enemyState1074?.activationSerial||0)<receipt.serial)
   return 'The Enemy job must complete the Warden activation that triggered Pathfinder.';
 }
 delete next[rules.phaseField];
 return null;
}

module.exports={witness,validate};
