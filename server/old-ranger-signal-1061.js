'use strict';

const {LOOT}=require('../public/encounter-effects-v1070.js');
const {legalPlacements}=require('./scout-kit-explore-1061.js');
const {draw}=require('./search-reward-v1089.js');
const cardId='SD021';
const rewardTerms=new Set(['goblin structure','goblin camp','fortress']);
const searchTerms=['Forest','Outpost','Hills'];

function eligibleSearchCard(card,tile){
 const terms=[tile.terrain,tile.type,...(tile.traits||[]),...(tile.poi||[]),...(tile.resources||[])];
 const eligible=card.id===cardId?searchTerms:card.elig;
 return Array.isArray(eligible)&&eligible.some(term=>term==='Any'||term==='Any Outdoor'&&terms.includes('Outdoor')||terms.includes(term));
}

function reserve(game,hero,turn,origin,claim,shuffle){
 const pool=game.pool||[];
 const index=pool.findIndex(tile=>legalPlacements(game,tile,origin).length);
 if(index<0){
  game.pool=shuffle(pool);
  return null;
 }
 const skipped=pool.splice(0,index),tile=pool.shift();
 return {kind:'explore',hero,round:turn.round,origin,tile,skipped,label:'Old Ranger Signal',
  verifiedExplore1061:true,cardReveal1061:{cardId},cardRevealClaim1061:claim};
}

function reward(game,hero,tile,random){
 const terms=[tile.terrain,tile.type,tile.name,...(tile.traits||[])];
 if(!terms.some(term=>rewardTerms.has(String(term||'').trim().toLowerCase())))return null;
 const log=game.adventureLog??=[];
 // Goblin Encampment has its own printed Loot draw as part of its Reveal.
 // Settle both rewards from the same finite supply before returning control.
 if(tile.id==='L010'){
  const loot=draw(game,hero,tile,random,false,[...terms,tile.region,...(tile.keywords||[])]);
  log.unshift(loot?'Scattered Supplies: '+hero+' draws '+LOOT[loot].name+'.':'Scattered Supplies: no eligible source-matched Loot remains.');
 }
 const id=draw(game,hero,tile,random);
 log.unshift(id
  ? 'Old Ranger Signal: '+hero+' draws '+LOOT[id].name+' after revealing '+tile.name+'.'
  : 'Old Ranger Signal: no eligible Loot remains.');
 return {loot:id,scatteredSupplies:tile.id==='L010'};
}

module.exports={cardId,eligibleSearchCard,reserve,reward};
