(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ascOwlbearFletching1061=api;
})(globalThis,()=>{
'use strict';
const itemId='LT192',field='owlbearFletching1061';
const keyOf=p=>p&&`${p.x},${p.y}`;
const dep=(path,key)=>typeof module==='object'&&module.exports?require(path):globalThis[key];
const status=()=>dep('./status-rules-33627.js','ascStatusRules33627');
const gear=()=>dep('./enemy-hero-attack-v1074.js','ascEnemyHeroAttack1074');
const instances=()=>dep('./equipment-instances-1061.js','ascEquipmentInstances1061');
const lighting=()=>dep('./lighting-loot-rules-1061.js','ascLightingLoot1061');
const weaponName=id=>dep('./merchant-terrain-rules-33627.js','ascMerchantTerrainRules33627')?.definition(id)?.name;
const scope=(g,h)=>JSON.stringify([g.campaign?.instanceId32537,g.campaign?.currentQuest,
 g.campaign?.questAttempt??g.campaign?.attempt,g.questTransitionAuthority33626?.epoch??g.partyResourceEpoch1058??0,g.round,
 g.roomAuthority3300?.version==='3.36.21'?lighting().roomActivationToken(g,h,g.roomAuthority3300):
 status().body(g,h)?.statusActivation33627?.start||status().activationToken(g,h)]);

function weapon(g,h){
 const id=g.equipped?.[h]?.Weapon,equipment=gear()?.equipment?.[id];
 if(!equipment?.weapon||!/ranged|long range/i.test(equipment.range)||!status().wearWeapon(g,h,id))return null;
 const held=instances()?.equippedAt(g,h,'Weapon');
 const bow=typeof module==='object'&&module.exports?require('./world-tree-bow-1061.js'):globalThis.ascWorldTreeBow1061;
 return {id,name:weaponName(id)||id,range:(/long range/i.test(equipment.range)?2:1)+(bow?.wisdom(g,h)||0),
  instanceId:held?.id===id?held.instanceId??null:null};
}
function copyIndex(g,h,key){
 return (g.inventory?.[h]||[]).findIndex(row=>row?.kind==='loot'&&row.id===itemId&&typeof key==='string'&&
  row.key===key&&Number.isSafeInteger(row.qty)&&row.qty>0);
}
function ready(g,h,turnHero=g.roomAuthority3300?.turnHero??g.activeHero){
 const body=status().body(g,h);
 return g.phase==='Hero Phase'&&!g.campaign?.downtime&&!g.campaign?.campaignEnded&&g.partyHeroes?.includes(h)&&
  h===turnHero&&!g.passedHeroes32521?.[h]&&Number(body?.hp)>0&&!body?.lost&&!body?.removed&&!status().actionError(body);
}
function selection(g,h){
 const selected=g[field]?.[h],current=weapon(g,h);
 return selected&&current&&ready(g,h)&&selected.scope===scope(g,h)&&selected.weaponId===current.id&&
  selected.instanceId===current.instanceId&&copyIndex(g,h,selected.itemKey)>=0?selected:null;
}
function prepare(g,h,{itemKey,weaponId}={},context={}){
 if(!ready(g,h,context.turnHero))return {error:'Prepare fletching during your living Hero’s turn.'};
 const current=weapon(g,h);
 if(!current||weaponId!==current.id)return {error:'Equip and choose a usable ranged Weapon.'};
 if(copyIndex(g,h,itemKey)<0)return {error:'That Owlbear Fletching Bundle is no longer in your Inventory.'};
 if(selection(g,h))return {error:'A bundle is already prepared for this Weapon and turn.'};
 const id=context.commandId;
 if(typeof id!=='string'||!id||id.length>200)return {error:'The preparation needs its own command ID.'};
 (g[field]??={})[h]={id,scope:scope(g,h),itemKey,weaponId,instanceId:current.instanceId};
 return {itemId,weaponId,cost:0,message:`Owlbear Fletching: prepare +1 Weapon Bonus for the next ranged Weapon Attack with ${current.name} this turn.`};
}
function clear(g,h){
 if(!g[field]?.[h])return false;
 delete g[field][h];if(!Object.keys(g[field]).length)delete g[field];
 return true;
}
function cardRange(card,normalRange,{allowLocalBow,allowOverwatch}){
 if(!card||typeof card.uid!=='string'||!card.uid)return null;
 if(allowOverwatch&&card.id==='H005-017'&&card.speed==='Reaction')return 3;
 if(card.category!=='Attack'||card.speed!=='Action')return null;
 const rules=String(card.rules||''),traits=String([card.traits,card.keywords].flat().join(';')),range=String(card.range||'');
 if(/\b(?:spell|magic|arcane|unarmed|shield)\b/i.test(traits)||/\bmelee\b/i.test(range))return null;
 if(allowLocalBow&&/^your location$/i.test(range)&&/\b(?:bow|ranged)\b/i.test(traits))return 0;
 if(/\b(?:basic|ranged weapon|weapon) attack\b/i.test(rules))return normalRange;
 if(!/\b(?:bow|martial|ranged)\b/i.test(traits)||!/\b(?:ranged|connections?|connected)\b/i.test(range))return null;
 const printed=Number(range.match(/\b(\d+)\s+Connections?\b/i)?.[1]);
 return Number.isSafeInteger(printed)&&printed>0?printed:normalRange;
}
function within(g,from,to,max){
 if(!g.tiles?.[from]||!g.tiles?.[to])return false;
 if(from===to)return true;
 const dirs=[['N','S',0,-1],['E','W',1,0],['S','N',0,1],['W','E',-1,0]];
 const seen=new Set([from]),queue=[[from,0]];
 for(const [key,distance] of queue){
  if(distance>=max)continue;
  const [x,y]=key.split(',').map(Number),here=g.tiles[key];
  for(const [dir,back,dx,dy] of dirs){
   const next=keyOf({x:x+dx,y:y+dy}),tile=g.tiles[next];
   if(seen.has(next)||!here.edges?.[dir]||!tile?.edges?.[back]||tile.revealed===false||tile.unrevealed||tile.faceDown)continue;
   if(next===to)return true;
   seen.add(next);queue.push([next,distance+1]);
  }
 }
 return false;
}
function rangedAttack(g,h,{tileKey,card,basic=false,allowLocalBow=false,allowOverwatch=false}={}){
 const current=weapon(g,h);
 if(!current)return null;
 const from=keyOf(status().position(g,h)),origin=g.tiles?.[from],target=g.tiles?.[tileKey];
 if(!origin||!target||target.revealed===false||target.unrevealed||target.faceDown)return null;
 const normalRange=current.range+(origin.id==='L017'?1:0),range=basic?normalRange:cardRange(card,normalRange,{allowLocalBow,allowOverwatch});
 if(range==null||!within(g,from,tileKey,lighting().attackRange(g,h,range,origin,target)))return null;
 return {weaponId:current.id,...(!basic?{cardId:card.id,cardUid:card.uid}:{})};
}
function attack(g,h,{tileKey,card,basic}={}){
 const selected=selection(g,h),plan=selected&&rangedAttack(g,h,{tileKey,card,basic});
 return plan?{id:selected.id,...plan}:null;
}
function spend(g,h,id){
 const selected=selection(g,h);
 if(!selected||selected.id!==id||g.lootDiscard!=null&&!Array.isArray(g.lootDiscard))return false;
 const rows=g.inventory[h],index=copyIndex(g,h,selected.itemKey);
 if(--rows[index].qty===0)rows.splice(index,1);
 (g.lootDiscard??=[]).push(itemId);
 clear(g,h);
 return true;
}
function resolvePieceAttack(g,h,piece){
 const result=gear().resolve(g,h,piece),value=result.attackValue;
 const plan=Number.isFinite(value)&&attack(g,h,{tileKey:piece?.key,basic:true});
 if(!plan||!spend(g,h,plan.id))return {value};
 const total=Object.values(result.breakdown).reduce((sum,part)=>sum+part,0);
 return {value:Math.max(0,total+1),spent:true};
}
function preserve(before,after,{freshAttempt=false}={}){
 const saved={};
 if(before&&!freshAttempt)for(const h of after.partyHeroes||[]){
  const previous=before[field]?.[h];
  if(previous&&ready(after,h,h)&&scope(after,h)===previous.scope&&weapon(after,h)?.id===previous.weaponId&&
   weapon(after,h)?.instanceId===previous.instanceId&&copyIndex(after,h,previous.itemKey)>=0)saved[h]={...previous};
 }
 if(Object.keys(saved).length)after[field]=saved;else delete after[field];
}
function tradeTarget(game,proposal,actor,itemRow){
 const itemCount=rows=>(Array.isArray(rows)?rows:[]).filter(itemRow).reduce((total,row)=>total+(Number(row.qty)||0),0);
 const party=game.partyHeroes||[];
 if(!party.includes(actor))return null;
 let recipient=null;
 for(const hero of party){
  const change=itemCount(proposal.inventory?.[hero])-itemCount(game.inventory?.[hero]);
  if(!change||hero===actor&&change===-1)continue;
  if(recipient||hero===actor||change!==1)return null;
  recipient=hero;
 }
 if(!recipient||itemCount(game.inventory?.[actor])-itemCount(proposal.inventory?.[actor])!==1||
    ![actor,recipient].every(hero=>Number(status().body(game,hero)?.hp)>0))return null;
 if(game.campaign?.downtime)return recipient;
 const tile=keyOf(status().position(game,actor));
 return game.phase==='Hero Phase'&&tile===keyOf(status().position(game,recipient))&&game.tiles?.[tile]&&
  !game.tiles[tile].enemies?.some(enemy=>Number(enemy.hp)>0)?recipient:null;
}
function preserveStock(game,proposal,actor,{id=itemId,clearSelection=clear}={}){
 const itemRow=row=>row===id||row?.id===id;
 const recipient=tradeTarget(game,proposal,actor,itemRow),proposed=proposal.inventory??={};
 const keep=(rows,prior)=>[
  ...(Array.isArray(rows)?rows:[]).filter(row=>!itemRow(row)),
  ...(Array.isArray(prior)?prior:[]).filter(itemRow).map(row=>({...row})),
 ];
 for(const hero of new Set([...Object.keys(proposed),...Object.keys(game.inventory||{})])){
  if(proposed[hero]||game.inventory?.[hero]?.some(itemRow))
   proposed[hero]=keep(proposed[hero],game.inventory?.[hero]);
 }
 if(recipient){
  const rows=proposed[actor],index=rows.findIndex(itemRow);
  if(--rows[index].qty===0)rows.splice(index,1);
  (proposed[recipient]??=[]).push({key:'loot:'+id,kind:'loot',id,qty:1});
  clearSelection(game,actor);
 }
 proposal.lootDeck=(proposal.lootDeck||[]).filter(row=>!itemRow(row));
 proposal.lootDiscard=[...(proposal.lootDiscard||[]).filter(row=>!itemRow(row)),
  ...(game.lootDiscard||[]).filter(itemRow)];
 proposal.partyQuestItems=(proposal.partyQuestItems||[]).filter(row=>!itemRow(row));
}
return {itemId,field,scope,ready,weapon,rangedAttack,selection,prepare,attack,spend,clear,resolvePieceAttack,preserve,preserveStock};
});
