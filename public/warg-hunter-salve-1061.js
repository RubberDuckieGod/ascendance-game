(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ascWargHunterSalve1061=api;
})(globalThis,()=>{
'use strict';
const itemId='LT194',recipeId='CR177',field='wargHunterSalve1061',usedField='wargHunterSalveUsed1061';
const definition={id:itemId,name:'Warg-Hunter Salve',category:'Consumable',rarity:'Uncommon',value:null,stack:1,
 tags:[],usedBy:'Incoming Warg Attack',consumable:true,crafting:false,quest:false,copies:0,rewardOnly:true,craftedOnly:true,
 effect:'Use and discard during your turn. Reduce up to 2 damage from the next Warg Attack against you that would deal damage this Quest.'};
const load=(path,key)=>typeof module==='object'&&module.exports?require(path):globalThis[key];
const W=()=>load('./enemy-world-v1074.js','ascEnemyWorld1074');
const S=()=>load('./status-rules-33627.js','ascStatusRules33627');
const fletching=()=>load('./owlbear-fletching-1061.js','ascOwlbearFletching1061');
const active=g=>g?.campaign?.currentQuest&&!g.campaign.downtime&&!g.campaign.campaignEnded;
function prepared(g,hero){
 const row=g?.[field]?.[hero];
 return active(g)&&row?.scope===W().scope(g)?row:null;
}
function use(g,hero,{itemKey}={},context={}){
 if(!active(g)||!fletching().ready(g,hero,context.turnHero))return {error:'Use the Salve during your living Hero’s turn.'};
 if(prepared(g,hero))return {error:'Warg-Hunter Salve is already protecting this Hero.'};
 const inventory=g.inventory?.[hero];
 const index=inventory?.findIndex(row=>row?.key===itemKey&&row.id===itemId&&row.kind==='loot'&&Number.isSafeInteger(row.qty)&&row.qty>0)??-1;
 if(index<0)return {error:'That Warg-Hunter Salve is no longer in your Inventory.'};
 if(g.lootDiscard!=null&&!Array.isArray(g.lootDiscard))return {error:'The Loot discard is unavailable.'};
 const id=context.commandId;
 if(typeof id!=='string'||!id||id.length>200)return {error:'The Salve use needs its own command ID.'};
 const item=inventory[index];
 if(--item.qty===0)inventory.splice(index,1);
 (g.lootDiscard??=[]).push(itemId);
 (g[field]??={})[hero]={id,scope:W().scope(g)};
 return {itemId,cost:0,message:'Warg-Hunter Salve is ready for your next damaging Warg Attack this Quest.'};
}
function reduce(g,hero,enemy,amount,{record,log}={}){
 const selection=prepared(g,hero),world=W();
 if(!selection||!Number.isSafeInteger(amount)||amount<1||world.enemyId(enemy)!=='E029'||!(enemy.hp>0))return null;
 const source=world.find(g,enemy),tileKey=world.key(S().position(g,hero));
 if(!source||!tileKey||source.key!==tileKey||!(S().body(g,hero)?.hp>0))return null;
 const prevented=Math.min(2,amount);
 const receipt={id:selection.id,hero,enemyId:source.uid,tileKey,round:g.round,amount,prevented,
  activation:enemy.enemyState1074?.activationToken||null};
 delete g[field][hero];
 if(!Object.keys(g[field]).length)delete g[field];
 record?.(receipt);
 log?.(`Warg-Hunter Salve: ${hero} prevents ${prevented} Warg Attack damage.`);
 return receipt;
}
function phaseError(before,next,{immediateEnemy}={}){
 const world=W(),prior=before[field]||{},uses=next[usedField]||{};
 const kept={};
 for(const [hero,row] of Object.entries(prior))if(prepared(before,hero))kept[hero]=row;
 for(const [hero,receipt] of Object.entries(uses)){
  const source=world.find(before,receipt?.enemyId,false),selection=kept[hero];
  const resolved=world.find(next,receipt?.enemyId)?.en.enemyState1074;
  const serial=Number(source?.en.enemyState1074?.activationSerial||0)+1;
  if(!selection||selection.id!==receipt?.id||hero!==receipt.hero||receipt.round!==before.round||
     !source||world.enemyId(source.en)!=='E029'||!(source.en.hp>0)||
     immediateEnemy&&source.en!==world.find(before,immediateEnemy,false)?.en||
     !Number.isSafeInteger(receipt.amount)||receipt.amount<1||receipt.amount>100||receipt.prevented!==Math.min(receipt.amount,2)||
     !before.tiles?.[receipt.tileKey]||receipt.tileKey!==world.key(S().position(before,hero))&&receipt.tileKey!==world.key(S().position(next,hero))||
     receipt.activation!==`${world.phaseToken(before)}:${source.uid}:${serial}`||
     resolved&&(resolved.activationToken!==receipt.activation||Number(resolved.attackCount)<1)){
   return 'The Salve needs its prepared Hero and the current Warg Attack.';
  }
  delete kept[hero];
 }
 delete next[usedField];
 if(active(next)&&world.scope(before)===world.scope(next)&&Object.keys(kept).length)next[field]=structuredClone(kept);
 else delete next[field];
 return null;
}
function preserve(before,next,{freshAttempt=false,phaseResult=false}={}){
 delete next[usedField];
 if(phaseResult)return;
 if(!freshAttempt&&active(next)&&W().scope(before)===W().scope(next)&&before?.[field])next[field]=structuredClone(before[field]);
 else delete next[field];
}
function preserveStock(g,proposal,actor){fletching().preserveStock(g,proposal,actor,{id:itemId,clearSelection:()=>{}});}
return {itemId,recipeId,field,usedField,definition,prepared,use,reduce,phaseError,preserve,preserveStock};
});
