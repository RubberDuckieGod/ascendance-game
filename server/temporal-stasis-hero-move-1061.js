'use strict';

const {isDeepStrictEqual}=require('node:util');
const W=require('../public/enemy-world-v1074.js');
const Stasis=require('../public/temporal-stasis-1061.js');
const {S}=W;
const ability='E014.FireBomb';
const validId=value=>typeof value==='string'&&value.length>0&&value.length<=200;

function activeFire(game,key){
 const markers=game.enemyRules1074?.pieces?.filter(piece=>piece.active!==false&&piece.key===key)||[];
 if(markers.length!==1)return null;
 const [fire]=markers;
 return fire.kind==='Fire'&&fire.ability===ability&&fire.sourceId==='E014'&&fire.duration==='encounter'&&
  validId(fire.id)&&validId(fire.sourceUid)?fire:null;
}

function payment(game,hero,amount,command,activation){
 if(game.campaign?.currentQuest!=='Q007'||amount!==1||command.reason!=='move'||command.reaction===true||!validId(command.id))return null;
 const body=S.body(game,hero),from=W.key(S.position(game,hero));
 if(game.roomAuthority3300?.turnHero!==hero||!body||body.attackOnlyActions>body.actions||S.movementError(body)||
    !W.edges(game,from).some(edge=>W.openRevealedConnection(game,from,edge.key)&&activeFire(game,edge.key)))return null;
 return {id:command.id,activation,from};
}

function candidate(game,actor,command,paid,activation){
 const body=S.body(game,actor),from=W.key(S.position(game,actor));
 if(game.campaign?.currentQuest!=='Q007'||!game.partyHeroes?.includes(Stasis.hero)||game.roomAuthority3300?.turnHero!==actor||
    game.phase!=='Hero Phase'||game.passedHeroes32521?.[actor]||!(body?.hp>0)||S.movementError(body)||
    !paid||paid.activation!==activation||paid.from!==from||!validId(command.id))return null;
 if(!Array.isArray(command.changes)||command.changes.length!==1||
    !Array.isArray(command.enemyMoves1074)||command.enemyMoves1074.length!==1||
    command.enemyDamageEvents1074?.length||command.reinforcedVolatile1061!==undefined)return null;
 const [receipt]=command.enemyMoves1074,[change]=command.changes;
 const to=receipt?.toKey;
 if(!receipt||receipt.hero!==actor||receipt.fromKey!==from||receipt.ordinaryPaid1061!==true||receipt.forced!==false||
    receipt.surcharge!==0||receipt.free===true||receipt.moveGrant1061||receipt.specialMove1061||receipt.attackLinkedMove1061||
    !(receipt.entryHpDelta<0)||change?.hero!==actor||W.key(change.to)!==to||change.hpDelta!==receipt.entryHpDelta||
    Object.keys(change).some(key=>!['hero','to','hpDelta'].includes(key)))return null;
 if(!game.tiles?.[from]?.visited||!game.tiles?.[to]?.visited||
    !W.openRevealedConnection(game,from,to))return null;
 const fire=activeFire(game,to);
 if(!fire)return null;
 const origin=game.tiles[from];
 if(W.all(game).some(({key,en})=>key===from&&en.hp>0)||origin.traits?.includes('Difficult Terrain'))return null;
 const cost=W.moveCost(game,actor,to,{moveAction:true,caveInMove:true});
 if(!cost.allowed||cost.cost!==0||cost.arrows||cost.caveInDeparture)return null;
 return {target:actor,from,to,fire:{id:fire.id,sourceUid:fire.sourceUid},activation,paymentId:paid.id};
}

function damage(game,actor,move,acceptPlan,onPlan){
 return (target,amount,label,options)=>S.heroDamage(game,target,amount,{...options,beforeDefeat(loss){
  const effect=options.enemyEffect1061,fire=activeFire(game,move.to);
  if(!fire||fire.id!==move.fire.id||fire.sourceUid!==move.fire.sourceUid||target!==actor||
     W.key(S.position(game,target))!==move.to||effect?.targetId!==actor||effect.ability!==ability||
     effect.sourceId!=='E014'||effect.sourceUid!==fire.sourceUid||effect.round!==game.round||
     effect.damageType!=='Fire'||effect.amount!==2||amount!==2||effect.hazard||effect.unavoidable)return false;
  const source=W.find(game,fire.sourceUid,false);
  if(source&&(source.uid!==fire.sourceUid||W.enemyId(source.en)!=='E014'||!validId(source.en.roomEnemyId3301)))return false;
  const quote=Stasis.option(game,target);
  if(!quote)return false;
  const plan={...quote,scope:W.scope(game),round:game.round,move,
   beforeHealth:loss.before,lethalDamage:loss.damage,sourceRoomId:source?.en.roomEnemyId3301??null};
  const play=acceptPlan&&isDeepStrictEqual(plan,acceptPlan)?Stasis.play(game,target,quote.cardUid,loss):null;
  onPlan(plan,play);
  return !!play;
 }});
}

module.exports={payment,candidate,damage};
