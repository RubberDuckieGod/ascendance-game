'use strict';
// Only reconcile an optimistic snapshot across the immediately preceding, verified
// combat transaction by the same actor. Never authorize an overlapping write.
const {isDeepStrictEqual:equal}=require('node:util');
const fields=['abilityCooldowns33621','cards','inventory','equipped','equippedInstances1061','partyQuestItems','lootDeck','lootDiscard','equipmentDecks','gold','reputation','factionReputation','xp','levels','professions','crafting'];
const protectedFields=['supplies','lore','evidence'];
const own=(obj,k)=>Object.prototype.hasOwnProperty.call(obj||{},k);
function canRebase(receipt,{baseSeq,currentSeq,hero,scope,round}){return !!receipt&&Number.isInteger(baseSeq)&&baseSeq===receipt.baseSeq&&currentSeq===receipt.afterSeq&&currentSeq>baseSeq&&hero===receipt.hero&&scope===receipt.scope&&round===receipt.round;}
function reconcile(base,current,proposed){
 if(!base||!current||!proposed||typeof proposed!=='object'||Array.isArray(proposed))return {error:'Missing resource snapshot.'};
 const resources={...proposed};
 for(const key of fields){
  if(!own(proposed,key)&&key!=='equippedInstances1061'){if(['professions','crafting','abilityCooldowns33621'].includes(key)){resources[key]=current[key];continue}return {error:'Missing resource field: '+key};}
  const b=base[key],c=current[key],p=proposed[key];
  if(equal(p,b)||equal(p,c))resources[key]=c;
  else if(equal(b,c))resources[key]=p;
  else return {error:'Concurrent resource conflict: '+key};
  if(key==='equippedInstances1061'&&resources[key]===undefined)delete resources[key];
 }
 for(const key of protectedFields){if(own(proposed,key)&&!equal(proposed[key],base[key])&&!equal(proposed[key],current[key]))return {error:'Room-owned resource change: '+key};if(own(current,key))resources[key]=current[key];}
 return {resources,noop:fields.concat(protectedFields).every(k=>equal(resources[k],current[k]))};
}
module.exports={canRebase,reconcile};
