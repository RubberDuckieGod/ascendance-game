'use strict';

const {isDeepStrictEqual}=require('node:util');
const World=require('../public/enemy-world-v1074.js');

function settle(game,hero,card,attack,quote,incoming){
 const channel=World.channelReactionAttack(game,hero,card,attack);
 if(!channel&&quote===undefined)return {incoming};
 const extra=channel&&quote?World.roundAttackBonusDamage(incoming,quote,0,channel.bonus):null;
 if(extra===null||!isDeepStrictEqual(quote,{round:channel.round,cardUid:channel.cardUid,
  minimum:quote.minimum,withoutBonus:quote.withoutBonus}))
  return {error:'Channel requires this exact Reaction and its unused Staff bonus.'};
 World.takeChannelAttack(game,hero,channel,attack.eventId);
 return {incoming:incoming+extra,proof:{hero,scope:World.scope(game),receipt:World.state(game).receipts.channelAttack1061[hero]}};
}

module.exports={settle};
