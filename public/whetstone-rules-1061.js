(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ascWhetstone1061=api;
})(globalThis,()=>{
'use strict';
const field='whetstone1061';
const dep=(path,key)=>typeof module==='object'&&module.exports?require(path):globalThis[key];
const statuses=()=>dep('./status-rules-33627.js','ascStatusRules33627');
const equipment=()=>dep('./merchant-terrain-rules-33627.js','ascMerchantTerrainRules33627');
const instances=()=>dep('./equipment-instances-1061.js','ascEquipmentInstances1061');
const lighting=()=>dep('./lighting-loot-rules-1061.js','ascLightingLoot1061');
const scope=g=>JSON.stringify([g.campaign?.instanceId32537,g.campaign?.currentQuest,g.campaign?.day,
 g.campaign?.questAttempt??g.campaign?.attempt,g.questTransitionAuthority33626?.epoch??g.partyResourceEpoch1058??0]);

function currentWeapon(g,h){
 const id=g.equipped?.[h]?.Weapon,definition=equipment()?.definition(id);
 if(definition?.slot!=='Weapon')return null;
 const instance=instances()?.equippedAt(g,h,'Weapon');
 return {id,name:definition.name,instanceId:instance?.id===id?instance.instanceId??null:null};
}
function activation(g,h,b){
 const room=g.roomAuthority3300;
 if(room?.version==='3.36.21'&&room.started?.[h])return lighting().roomActivationToken(g,h,room);
 return b.statusActivation33627?.start||statuses().activationToken(g,h);
}
function owner(g){return g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero;}
function live(g,h,b){
 return g?.partyHeroes?.includes(h)&&Number(b?.hp)>0&&!b.lost&&!b.removed&&
  !['Dead','Lost','Removed'].includes(g.campaign?.heroFates?.[h]?.status);
}
function sameWeapon(record,weapon){return !!weapon&&record.weaponId===weapon.id&&record.instanceId===weapon.instanceId;}
function armed(g,h,b){
 const record=g[field]?.[h];
 if(record)return record;
 const legacy=b.firstVisitWhetstone1063;
 if(!legacy||Number(legacy.round)!==Number(g.round))return null;
 const weapon=currentWeapon(g,h);
 if(legacy.weapon!==weapon?.id)return null;
 return {weaponId:legacy.weapon,instanceId:weapon.instanceId,scope:scope(g),round:Number(g.round),turn:activation(g,h,b)};
}
function validActivation(g,h,b,record,turnToken){
 const token=activation(g,h,b);
 return g.phase==='Hero Phase'&&!g.campaign?.downtime&&!g.campaign?.campaignEnded&&
  !g.passedHeroes32521?.[h]&&record.scope===scope(g)&&record.round===Number(g.round)&&
  record.turn===token&&(turnToken===undefined||turnToken===token)&&b.statusActivation33627?.end!==token;
}
function clearLegacy(b){
 if(!b)return;
 delete b.firstVisitWhetstone1063;
 if(b.equipmentLoot33612)delete b.equipmentLoot33612.whetstoneBonus;
}
function expire(g,h){
 const b=statuses().body(g,h),grant=g[field]?.[h];
 const changed=!!grant||!!b?.firstVisitWhetstone1063||!!b?.equipmentLoot33612?.whetstoneBonus;
 if(grant){delete g[field][h];if(!Object.keys(g[field]).length)delete g[field];}
 clearLegacy(b);
 return changed;
}
function bonus(g,h,{weaponId,consume=false,turnToken}={}){
 if(typeof weaponId!=='string'||!weaponId)return 0;
 const S=statuses(),b=S.body(g,h);
 if(!live(g,h,b)||owner(g)!==h||S.has(b,'Disarmed'))return 0;
 const record=armed(g,h,b),weapon=currentWeapon(g,h);
 if(!record||weaponId!==record.weaponId||!sameWeapon(record,weapon)||!validActivation(g,h,b,record,turnToken))return 0;
 if(consume)expire(g,h);
 return 1;
}
function options(g,h,itemKey,{turnHero,firstVisit=false}={}){
 const S=statuses(),b=S.body(g,h);
 if(!live(g,h,b))return {error:'A living Hero must use Whetstone.'};
 if(g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||
    !firstVisit&&((turnHero??owner(g))!==h||g.passedHeroes32521?.[h]))return {error:'Use Whetstone during your own Hero turn.'};
 if(!firstVisit){const blocked=S.actionError(b);if(blocked)return {error:blocked}}
 const weapon=currentWeapon(g,h);
 if(!weapon)return {error:'Equip a Weapon before using Whetstone.'};
 const record=armed(g,h,b);
 if(record&&sameWeapon(record,weapon)&&validActivation(g,h,b,record))return {error:'This Weapon is already sharpened for your next Attack this turn.'};
 const inventory=g.inventory?.[h]||[];
 const index=inventory.findIndex(row=>row?.kind==='loot'&&row.id==='LT028'&&
  (firstVisit?(itemKey===undefined||row.key===itemKey)&&!row.quest&&!row.bound:typeof itemKey==='string'&&row.key===itemKey)&&
  Number.isSafeInteger(Number(row.qty))&&Number(row.qty)>0);
 if(index<0)return {error:'That Whetstone is no longer in your Inventory.'};
 const waiver=!firstVisit&&b.freeConsumable32526===true,free=firstVisit||waiver,cost=free?0:1;
 if(cost&&Number(b.actions||0)-Number(b.attackOnlyActions||0)<cost)return {error:'Using Whetstone requires 1 general Action.'};
 return {itemId:'LT028',weaponId:weapon.id,weaponName:weapon.name,instanceId:weapon.instanceId,index,waiver,free,cost};
}
function use(g,h,{itemKey,weaponId}={},context={}){
 const quote=options(g,h,itemKey,context);
 if(quote.error)return quote;
 if(weaponId!==quote.weaponId)return {error:'Choose the Weapon currently equipped by your Hero.'};
 const b=statuses().body(g,h),inventory=g.inventory[h];
 expire(g,h);
 (g[field]??={})[h]={weaponId,instanceId:quote.instanceId,scope:scope(g),round:Number(g.round),turn:activation(g,h,b)};
 if(quote.waiver)b.freeConsumable32526=false;else if(quote.cost)b.actions-=quote.cost;
 if(--inventory[quote.index].qty===0)inventory.splice(quote.index,1);
 (g.lootDiscard??=[]).push(quote.itemId);
 const message=`ITEM: ${h} sharpens ${quote.weaponName}. +1 Weapon for the next Attack with it this turn. Whetstone discarded.`;
 (g.adventureLog??=[]).unshift(message);
 return {itemId:quote.itemId,weaponId,cost:quote.cost,free:quote.free,message};
}
function preserve(before,next){
 const same=!!before&&scope(before)===scope(next)&&Number(before.round)===Number(next.round),keep={};
 for(const h of next.partyHeroes||[]){
  const b=statuses().body(next,h),old=same?statuses().body(before,h):null;
  clearLegacy(b);
  if(!b||!old||next.phase!=='Hero Phase'||next.campaign?.downtime||next.campaign?.campaignEnded)continue;
  const record=armed(before,h,old);
  if(record&&sameWeapon(record,currentWeapon(next,h))&&validActivation(before,h,old,record))keep[h]={...record};
 }
 if(Object.keys(keep).length)next[field]=keep;else delete next[field];
}
return {field,options,use,bonus,expire,preserve};
});
