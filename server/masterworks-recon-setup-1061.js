'use strict';
// This subset mirrors actual authored early-Quest browser setup. Browser parity
// tests guard the copied cards. No caller may contribute Location definitions.
const {randomInt,randomUUID}=require('node:crypto');
const {poolIds,locations,starts}=require('./masterworks-recon-locations-1061.json');
const transition=require('../public/quest-transition-rules-33626.js');
const status=require('../public/status-rules-33627.js');
const recon=require('../public/masterworks-recon-1061.js');
const capability=require('../public/masterworks-downtime-capability-1061.js');

const copy=value=>structuredClone(value);
const error={error:'This Quest does not have a verified Reconnaissance setup.'};

function supported(game,quest){
 return recon.quests.includes(quest)&&Object.hasOwn(poolIds,quest)&&capability.enabled(game)&&transition.available(game,quest);
}

function samePool(quest,ids){
 const expected=poolIds[quest];
 return Array.isArray(ids)&&Array.isArray(expected)&&ids.length===expected.length&&new Set(ids).size===expected.length&&ids.every(id=>expected.includes(id));
}

// Earlier saved Q003 reservations predate the optional Portal. Keep their
// original signed order during consume; never accept an incomplete fresh pool.
function legacyQ003Reservation(quest,ids){
 const expected=poolIds.Q003.filter(id=>id!=='L049');
 return quest==='Q003'&&Array.isArray(ids)&&ids.length===expected.length&&
  new Set(ids).size===expected.length&&ids.every(id=>expected.includes(id));
}

function shuffledPoolIds(quest){
 const ids=poolIds[quest].slice();
 for(let index=ids.length-1;index>0;index--){
  const target=randomInt(index+1);[ids[index],ids[target]]=[ids[target],ids[index]];
 }
 return ids;
}

function canPlace(next,tile){
 const start=next.tiles?.['0,0'];
 if(!start||recon.fixedLocation(next.campaign.currentQuest,tile.id))return false;
 const tileTerms=[tile.terrain,tile.type,...tile.traits];
 const startTerms=[start.terrain,start.type,...start.traits];
 return start.can.some(term=>tileTerms.includes(term))&&(!tile.required||startTerms.includes(tile.required))&&
  Object.values(start.edges).some(Boolean)&&Object.values(tile.edges).some(Boolean);
}

function build(game,quest,reservation){
 if(!supported(game,quest))return error;
 const carry=transition.canonicalResources(game,quest);
 if(carry.error)return carry;
 const legacyPortal=reservation&&legacyQ003Reservation(quest,reservation.poolIds);
 if(reservation&&((!samePool(quest,reservation.poolIds)&&!legacyPortal)||typeof reservation.setupId!=='string'))return error;

 const ids=reservation?reservation.poolIds.slice():shuffledPoolIds(quest);
 const setup=copy(game);
 setup.campaign.currentQuest=quest;
 setup.campaign.downtime=false;
 setup.round=1;
 setup.phase='Hero Phase';
 // Later campaigns can have gated or altered setup tiles. Do not generalize
 // this early-campaign source to those cases until their builders are covered.
 for(const key of ['genericQuest','c34Quest','c56Quest'])delete setup.campaign[key];
 if(quest==='Q005')setup.campaign.genericQuest={id:quest,resolved:false,revealed:{},counters:{},flags:{}};
 setup.tiles={'0,0':copy(starts[quest]||locations.L000)};
 setup.pool=ids.map(id=>copy(locations[id]));
 if(starts[quest])setup.explorationDiscard3304=[];
 setup.questSetupChoices33626={};
 for(const field of transition.persistent){
  if(Object.hasOwn(carry.values,field))setup[field]=copy(carry.values[field]);
  else delete setup[field];
 }
 for(const hero of setup.partyHeroes||[]){
  const body=status.body(setup,hero);
  const position=hero==='Aldric'?setup.hero:body;
  if(!body||!position)return error;
  position.x=0;position.y=0;body.hp=transition.setupMaxHealth(setup,hero);
 }
 const setupId=reservation?reservation.setupId:randomUUID();
 return {setup,setupId,reorderable:true,canPlace,privateSetup:{setupId,poolIds:ids},legacyPortal:legacyPortal?copy(locations.L049):null};
}

module.exports={supported,samePool,build};
