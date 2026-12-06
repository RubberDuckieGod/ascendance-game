'use strict';

const heroes=Object.freeze(['Aldric','Vaelis']);
const options=Object.freeze([...heroes,'decline']);

function validBallots(ballots){
 if(!ballots||typeof ballots!=='object')return false;
 const prototype=Object.getPrototypeOf(ballots);
 if(prototype!==Object.prototype&&prototype!==null)return false;
 return Reflect.ownKeys(ballots).every(hero=>heroes.includes(hero)&&options.includes(ballots[hero]));
}

function recordVote(ballots,hero,choice){
 if(!heroes.includes(hero)||!options.includes(choice)||!validBallots(ballots)||
    (Object.hasOwn(ballots,hero)&&ballots[hero]!==choice))return {status:'invalid'};

 const next={...ballots,[hero]:choice};
 const [aldric,vaelis]=heroes.map(owner=>next[owner]);
 if(!aldric||!vaelis)return {status:'pending',ballots:next};

 const participants=heroes.filter(owner=>next[owner]!=='decline');
 if(participants.length<heroes.length)return {status:'agreed',ballots:next,order:participants};
 if(aldric!==vaelis)return {status:'conflict',ballots:next};
 return {status:'agreed',ballots:next,order:[aldric,heroes.find(owner=>owner!==aldric)]};
}

module.exports={heroes,options,recordVote};
