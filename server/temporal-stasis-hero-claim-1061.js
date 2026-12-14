'use strict';

const {isDeepStrictEqual}=require('node:util');
const W=require('../public/enemy-world-v1074.js');
const Stasis=require('../public/temporal-stasis-1061.js');
const {S}=W;
const ability='E014.FireBomb';
const validId=value=>typeof value==='string'&&value.length>0&&value.length<=200;
function fireAt(game,target){
 const key=W.key(S.position(game,target));
 return !!game.enemyRules1074?.pieces?.some(piece=>piece.active!==false&&piece.key===key&&piece.ability===ability);
}

// This starts at the Enemy-world boundary. The caller prepares the same
// authoritative Hero status start for the probe and the resumed Claim.
function project(game,target,token,approve){
 if(game?.phase!=='Hero Phase'||!validId(token))return null;
 const victim=S.body(game,target),key=W.key(S.position(game,target));
 if(victim?.statusActivation33627?.start!==token||!fireAt(game,target))return null;
 const trial=structuredClone(game);
 let plan=null,play=null;
 W.heroStart(trial,target,{token,damageHero:(hero,amount,label,options)=>{
  const effect=options.enemyEffect1061;
  return S.heroDamage(trial,hero,amount,{...options,beforeDefeat(loss){
   if(plan||hero!==target||effect?.targetId!==target||effect.ability!==ability||effect.sourceId!=='E014'||
      effect.damageType!=='Fire'||effect.amount!==2||effect.round!==trial.round)return false;
   const source=W.find(trial,effect.sourceUid,false);
   if(!validId(effect.sourceUid)||source&&(source.uid!==effect.sourceUid||W.enemyId(source.en)!=='E014'||
      !validId(source.en.roomEnemyId3301)))return false;
   const markers=W.state(trial).pieces.filter(piece=>piece.active!==false&&piece.key===key&&piece.kind==='Fire'&&
    piece.ability===ability&&piece.sourceId==='E014'&&piece.sourceUid===effect.sourceUid);
   if(markers.length!==1||!validId(markers[0].id))return false;
   const quote=Stasis.option(trial,target);
   if(!quote)return false;
   plan={...quote,scope:W.scope(trial),round:trial.round,token,
    fire:{id:markers[0].id,key,sourceUid:effect.sourceUid,roomEnemyId:source?.en.roomEnemyId3301??null},
    beforeHealth:loss.before,lethalDamage:loss.damage};
   if(approve?.(plan))play=Stasis.play(trial,target,quote.cardUid,loss);
   return !!play;
  }});
 }});
 return plan&&{game:trial,plan,play};
}

function hold(game,{target,token,requestId,commandId}={}){
 if(!validId(requestId)||!validId(commandId))return null;
 const projected=project(game,target,token);
 return projected&&{requestId,commandId,owner:Stasis.hero,plan:projected.plan};
}

// The socket role must come from the room's authenticated connection. The
// returned trial can be discarded if the room's atomic save fails.
function settle(game,held,role,answer){
 if(!held?.plan||!answer||!validId(held.requestId)||!validId(held.commandId)||role!==Stasis.hero||held.owner!==role||
    answer.requestId!==held.requestId||
    answer.commandId!==held.commandId||typeof answer.accept!=='boolean')return null;
 const {target,token}=held.plan;
 const projected=project(game,target,token,plan=>answer.accept&&isDeepStrictEqual(plan,held.plan));
 if(!projected||!isDeepStrictEqual(projected.plan,held.plan)||answer.accept&&!projected.play)return null;
 return {game:projected.game,play:projected.play};
}

module.exports={fireAt,hold,settle};
