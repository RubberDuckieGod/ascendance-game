'use strict';

const {isDeepStrictEqual}=require('node:util');
const World=require('../public/enemy-world-v1074.js');

function settle(game,hero,enemy,attack,cardUid,minimum,incoming,quote,name){
 const weapon=World.starterCounterBonus(game,hero,enemy,attack);
 if(!weapon&&quote===undefined)return {damage:0};
 const damage=weapon&&quote&&World.roundAttackBonusDamage(incoming,quote);
 if(typeof damage!=='number'||!isDeepStrictEqual(quote,{
  weapon,round:Number(game.round),cardUid,minimum,withoutBonus:quote.withoutBonus,
 }))return {error:`${name} requires its exact starter weapon and unused Round bonus on this Enemy.`};
 return {damage,proof:{hero,scope:World.scope(game),weapon,receipt:{round:Number(game.round),eventId:attack.eventId}}};
}

module.exports={settle};
