'use strict';
// SD004 must commit its mutually exclusive reward while its room-owned Search
// prompt still protects the active Hero. All loot comes from the canonical deck.
const {LOOT}=require('../public/encounter-effects-v1070.js');
const location=require('../public/location-quest-rules-33627.js');
function plan(g,p,choice){
 if(p?.card?.id!=='SD004')return null;
 const t=g?.tiles?.[p.tileKey];
 if(!t||!g.partyHeroes?.includes(p.hero))return {error:'The Supply Crate Search is no longer available.'};
 if(location.q002Active(g)&&t.id==='L047'&&!g.campaign.q002.manifestClaimed)return {kind:'manifest'};
 if(!['gold','loot'].includes(choice))return {error:'Choose 20 Gold or one Loot card from the Supply Crate. Refresh an older client before resolving.'};
 return {kind:choice};
}
function draw(g,h,t,random,consumableOnly=false,sourceTags=['Exploration',t.terrain,t.type,t.name,...(t.traits||[])]){
 const deck=Array.isArray(g.lootDeck)?g.lootDeck:[],tags=new Set(sourceTags.filter(Boolean).map(x=>String(x).toLowerCase()));
 const eligible=deck.map((id,index)=>({id,index,def:LOOT[id]})).filter(({def})=>def&&!def.quest&&(consumableOnly?def.category==='Consumable':(def.tags||[]).some(tag=>String(tag).toLowerCase()==='any'||tags.has(String(tag).toLowerCase()))));
 if(!eligible.length)return null;
 const i=Math.max(0,Math.min(eligible.length-1,Math.floor(Number(random())*eligible.length)||0)),{id,index,def}=eligible[i];
 deck.splice(index,1);g.inventory??={};const rows=g.inventory[h]??=[],row=rows.find(x=>x.kind==='loot'&&x.id===id&&Number(x.qty||0)<Number(def.stack||1));
 if(row)row.qty++;else rows.push({key:'loot:'+id,id,kind:'loot',qty:1});return id;
}
function apply(g,p,choice,{random=Math.random}={}){
 const t=g.tiles[p.tileKey],result={kind:choice.kind,gold:0,loot:null,cabinLoot:null},messages=[];
 if(choice.kind==='manifest'){
  g.campaign.q002.manifestClaimed=true;g.partyQuestItems??=[];if(!g.partyQuestItems.includes('LT123'))g.partyQuestItems.push('LT123');
  result.manifest='LT123';messages.push('Q002: Caravan Manifest replaces the normal Search reward.');
 }else if(choice.kind==='gold'){
  g.gold=Number(g.gold||0)+20;result.gold=20;messages.push('SD004 Old Supply Crate: '+p.hero+' gains 20 party Gold.');
 }else if(choice.kind==='loot'){
  result.loot=draw(g,p.hero,t,random);messages.push(result.loot?'SD004 Old Supply Crate: '+p.hero+' draws '+result.loot+' — '+LOOT[result.loot].name+'.':'SD004: no eligible normal Loot remains.');
 }
 if(t.id==='L036'&&!t.wellStockedCabinUsed){t.wellStockedCabinUsed=true;result.cabinLoot=draw(g,p.hero,t,random,true);messages.push(result.cabinLoot?'Well-Stocked Cabin: '+p.hero+' draws '+LOOT[result.cabinLoot].name+'.':'Well-Stocked Cabin: no Item/Consumable remains.')}
 const log=g.adventureLog??=[];for(const message of messages)log.unshift(message);return result;
}
module.exports={plan,apply,draw};
