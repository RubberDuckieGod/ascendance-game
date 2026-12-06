(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ascGoblinbaneOil1061=api;
})(globalThis,()=>{
'use strict';
const itemId='LT193',field='goblinbaneOil1061',recipeId='CR176';
const definition={id:itemId,name:'Goblinbane Oil',category:'Consumable',rarity:'Uncommon',value:null,stack:1,
 tags:[],usedBy:'Weapon Attack against a Goblin',consumable:true,crafting:false,quest:false,copies:0,rewardOnly:true,craftedOnly:true,
 effect:'Before a Weapon Attack against a Goblin, use this oil for +2 damage on that Attack. Discard after the Attack resolves.'};
const message='Goblinbane Oil: +2 damage on this Weapon Attack. The oil is discarded.';
const dep=(path,key)=>typeof module==='object'&&module.exports?require(path):globalThis[key];
const status=()=>dep('./status-rules-33627.js','ascStatusRules33627');
const common=()=>dep('./owlbear-fletching-1061.js','ascOwlbearFletching1061');
const weaponRules=()=>dep('./enemy-hero-attack-v1074.js','ascEnemyHeroAttack1074');
const instances=()=>dep('./equipment-instances-1061.js','ascEquipmentInstances1061');
const lighting=()=>dep('./lighting-loot-rules-1061.js','ascLightingLoot1061');
const world=()=>dep('./enemy-world-v1074.js','ascEnemyWorld1074');
const worldTreeBow=()=>dep('./world-tree-bow-1061.js','ascWorldTreeBow1061');
const row=(g,h,key)=>(g.inventory?.[h]||[]).find(item=>item?.id===itemId&&item?.kind==='loot'&&
 item.key===key&&Number.isSafeInteger(item.qty)&&item.qty>0);
function weapon(g,h){
 const weaponId=g.equipped?.[h]?.Weapon,equipment=weaponRules()?.equipment?.[weaponId];
 if(!equipment?.weapon||!status().wearWeapon(g,h,weaponId))return null;
 const held=instances()?.equippedAt(g,h,'Weapon');
 return {weaponId,instanceId:held?.id===weaponId?held.instanceId??null:null};
}
function selection(g,h){
 const selected=g[field]?.[h];
 if(!selected)return null;
 const current=weapon(g,h);
 return current&&common().ready(g,h)&&selected.scope===common().scope(g,h)&&
  selected.weaponId===current.weaponId&&selected.instanceId===current.instanceId&&row(g,h,selected.itemKey)?selected:null;
}
function prepare(g,h,{itemKey,weaponId}={},context={}){
 if(!common().ready(g,h,context.turnHero))return {error:'Prepare Goblinbane Oil during your living Hero’s turn.'};
 const current=weapon(g,h);
 if(!current||weaponId!==current.weaponId)return {error:'Equip a usable Weapon before preparing Goblinbane Oil.'};
 if(!row(g,h,itemKey))return {error:'That Goblinbane Oil is no longer in your Inventory.'};
 if(selection(g,h))return {error:'Goblinbane Oil is already prepared for this Weapon and turn.'};
 const id=context.commandId;
 if(typeof id!=='string'||!id||id.length>200)return {error:'The preparation needs its own command ID.'};
 (g[field]??={})[h]={id,scope:common().scope(g,h),itemKey,...current};
 return {itemId,weaponId,cost:0,message:'Goblinbane Oil is ready for your next Weapon Attack against a Goblin this turn.'};
}
function clear(g,h){
 if(!g[field]?.[h])return;
 delete g[field][h];
 if(!Object.keys(g[field]).length)delete g[field];
}
function weaponCard(card){
 if(!card||card.category!=='Attack'||card.speed!=='Action'||typeof card.uid!=='string'||!card.uid)return false;
 const traits=new Set(String([card.traits,card.keywords].flat().filter(Boolean).join(';')).toLowerCase().split(/[;,]/).map(value=>value.trim()));
 const rules=String(card.rules||'');
 if(['spell','magic','arcane','unarmed','shield','monk'].some(trait=>traits.has(trait)))return false;
 return traits.has('martial')||traits.has('bow')||traits.has('weapon')||/\b(?:basic|weapon) attacks?\b/i.test(rules);
}
function reachable(g,from,to,range){
 if(from===to)return true;
 const seen=new Set([from]),queue=[[from,0]];
 for(const [at,distance] of queue){
  if(distance===range)continue;
  for(const edge of world().edges(g,at)){
   const next=g.tiles[edge.key];
   if(edge.blocked||edge.fractured||next.revealed===false||next.unrevealed||next.faceDown||seen.has(edge.key))continue;
   if(edge.key===to)return true;
   seen.add(edge.key);queue.push([edge.key,distance+1]);
  }
 }
 return false;
}
function equippedWeaponAttack(g,h,{tileKey,card,basic=false,overwatchUid}={},options={}){
 const {isWeaponCard=weaponCard,cardRange:rangeOverride,connectedOnly=false,explicitBasic=false}=options;
 const held=weapon(g,h),W=world();
 if(!held||!W.party(g).includes(h)||Number(status().body(g,h)?.hp)<=0)return null;
 if(overwatchUid){
  const reaction=status().body(g,h)?.discard?.find(row=>row.id==='H005-017'&&row.uid===overwatchUid&&row.speed==='Reaction');
  return h==='Rowan'&&reaction&&common().rangedAttack(g,h,{tileKey,card:reaction,allowOverwatch:true})
   ? {...held,cardId:reaction.id,cardUid:reaction.uid} : null;
 }
 if(!basic&&!isWeaponCard(card))return null;
 const from=W.key(status().position(g,h)),origin=g.tiles?.[from],target=g.tiles?.[tileKey];
 if(!origin||!target||connectedOnly&&from===tileKey||target.revealed===false||target.unrevealed||target.faceDown)return null;
 const weaponRange=weaponRules().equipment[held.weaponId].range||'';
 const ranged=/ranged|long range/i.test(weaponRange);
 const reach=/long reach/i.test(weaponRange)?2:/reach/i.test(weaponRange)?1:0;
 const cardRange=String(rangeOverride??card?.range??'');
 const rangedTrait=explicitBasic?/\bbow\b/i:/\b(?:bow|ranged)\b/i;
 const explicitlyRanged=rangedTrait.test(String(card?.traits||''))&&!/\bmelee\b/i.test(cardRange);
 const connected=/\bconnected location/i.test(cardRange);
 if(!basic&&explicitlyRanged&&!ranged)return null;
 const printed=Number(cardRange.match(/\b(\d+)\s+Connections?\b/i)?.[1]);
 const standardRange=ranged?(/long range/i.test(weaponRange)?2:1)+Number(origin.id==='L017')+(worldTreeBow()?.wisdom(g,h)||0):reach;
 const range=basic?standardRange:
  /^your location$/i.test(cardRange)?0:
  printed||(rangeOverride!==undefined&&connected?1:/\bmelee\b/i.test(cardRange)?reach:standardRange);
 if(!reachable(g,from,tileKey,lighting().attackRange(g,h,range,origin,target)))return null;
 return {...held,...(!basic?{cardId:card.id,cardUid:card.uid}:{})};
}
function attack(g,h,{enemy,tileKey,card,basic=false}={}){
 const selected=selection(g,h),W=world();
 if(!selected||Number(enemy?.hp)<=0||W.C.byId[W.enemyId(enemy)]?.type!=='Goblin'||
    status().isConcealed(enemy)||W.find(g,enemy)?.key!==tileKey)return null;
 const source=equippedWeaponAttack(g,h,{tileKey,card,basic});
 if(!source)return null;
 const {weaponId,cardId,cardUid}=source;
 return {id:selected.id,weaponId,...(cardId?{cardId,cardUid}:{})};
}
function spend(g,h,id){
 const selected=selection(g,h);
 if(!selected||selected.id!==id||g.lootDiscard!=null&&!Array.isArray(g.lootDiscard))return false;
 const items=g.inventory[h],item=row(g,h,selected.itemKey);
 if(--item.qty===0)items.splice(items.indexOf(item),1);
 (g.lootDiscard??=[]).push(itemId);
 clear(g,h);
 return true;
}
function preserve(before,after,{freshAttempt=false}={}){
 if(!freshAttempt&&before?.[field])after[field]=JSON.parse(JSON.stringify(before[field]));
 else delete after[field];
 for(const h of Object.keys(after[field]||{}))if(!selection(after,h))clear(after,h);
}
function preserveStock(g,proposal,actor){common().preserveStock(g,proposal,actor,{id:itemId,clearSelection:clear})}
function restoreLocalCrafts(g){
 if(!Array.isArray(g?.craftedSpecials)||!Array.isArray(g.partyHeroes))return 0;
 const receiptKey=record=>JSON.stringify([record.owner,record.at]);
 const seen=new Set(g.craftedSpecials.filter(record=>record?.recipeId===recipeId&&record.resultId===itemId&&
  record.migrated1061===true).map(receiptKey));
 let restored=0;
 for(const record of g.craftedSpecials){
  if(record?.recipeId!==recipeId||record.resultId!=='Consumable'||record.name!==definition.name||
     !g.partyHeroes.includes(record.owner)||typeof record.at!=='string'||!Number.isFinite(Date.parse(record.at)))continue;
  const key=receiptKey(record);
  if(seen.has(key))continue;
  seen.add(key);
  const items=((g.inventory??={})[record.owner]??=[]),held=row(g,record.owner,'loot:'+itemId);
  if(held)held.qty++;
  else items.push({key:'loot:'+itemId,kind:'loot',id:itemId,qty:1});
  record.resultId=itemId;
  record.migrated1061=true;
  restored++;
 }
 return restored;
}
return {itemId,field,recipeId,definition,message,weapon,equippedWeaponAttack,reachable,selection,prepare,clear,attack,spend,preserve,preserveStock,restoreLocalCrafts};
});
