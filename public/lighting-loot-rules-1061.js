(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ascLightingLoot1061=api;
})(globalThis,()=>{
'use strict';
const field='torchLight1061';
const ambushField='lanternAmbush1061';
const ambushEncounterIds=new Set(['EN002','EN031','EN032','EN040','EN048','EN051','EN063']);
const dep=(path,key)=>typeof module==='object'&&module.exports?require(path):globalThis[key];
const statuses=()=>dep('./status-rules-33627.js','ascStatusRules33627');
const world=()=>dep('./enemy-world-v1074.js','ascEnemyWorld1074');
const items={LT023:'Torch',LT024:'Lantern Oil'};
const restrictions={
 'dense-woods':{tileId:'L002',label:'Ignore Limited Visibility at Dense Woods'},
 'cave-dark':{tileId:'L012',label:'Ignore Dark Interior at Cave Entrance'},
 'dense-fog':{tileId:'L043',label:'Ignore Dense Fog at Foggy Meadow'}
};
const scope=g=>JSON.stringify([g?.campaign?.instanceId32537,g?.campaign?.currentQuest,g?.campaign?.day,g?.campaign?.questAttempt??g?.campaign?.attempt,g?.questTransitionAuthority33626?.epoch??g?.partyResourceEpoch1058??0]);
const revealed=tile=>!!tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;
const position=(g,h)=>{const p=statuses().position(g,h);return p&&`${p.x},${p.y}`};
function roomActivationToken(g,h,authority){
 return `${g.campaign?.instanceId32537||''}:${g.campaign?.currentQuest||''}:${g.campaign?.day||0}:${g.questTransitionAuthority33626?.epoch||0}:${authority.round}:${h}:${authority.startSeqByHero?.[h]||0}`;
}
function ownerActivationToken(g,h){
 const room=g.roomAuthority3300,S=statuses();
 // Old active room saves can have a started turn without a status start receipt.
 if(room?.version==='3.36.21'&&room.turnHero===h&&room.started?.[h])return roomActivationToken(g,h,room);
 return S.body(g,h)?.statusActivation33627?.start||S.activationToken(g,h);
}
function visible(g){
 const tiles=Object.values(g.tiles||{}).filter(revealed);
 return Object.entries(restrictions).filter(([,rule])=>tiles.some(tile=>tile.id===rule.tileId)).map(([id])=>id);
}
function activeRecord(g,h,record){
 if(!record||record.scope!==scope(g)||g.campaign?.downtime||g.campaign?.campaignEnded||Number(record.round)>Number(g.round))return false;
 if(Number(record.legacyUntilRound??record.round)>=Number(g.round))return true;
 if(!record.appliedToken)return false;
 const end=statuses().body(g,h)?.statusActivation33627?.end;
 return !end||end===record.appliedToken||end===record.priorEnd;
}
function legacy(g,h){
 const b=statuses().body(g,h),until=Math.max(Number(b?.ignoreVisibilityThroughRound??-1),Number(b?.equipmentLoot33612?.ignoreVisibilityThroughRound??-1));
 if(!Number.isSafeInteger(until)||until<Number(g.round)||g.campaign?.downtime||g.campaign?.campaignEnded)return null;
 const available=visible(g),tile=g.tiles?.[position(g,h)],id=available.find(candidate=>restrictions[candidate].tileId===tile?.id)||available[0];
 return id?{id,until}:null;
}
function ignores(g,h,id){
 if(!g||!Object.hasOwn(restrictions,id))return false;
 const record=g[field]?.[h]?.[id];
 return record?activeRecord(g,h,record):legacy(g,h)?.id===id;
}
const endpoint=(id,from,to)=>from?.id===id||to?.id===id;
function lanternBearerAt(g,tileKey){
 return (g.partyHeroes||[]).find(hero=>Number(statuses().body(g,hero)?.hp)>0&&position(g,hero)===tileKey&&
  (g.inventory?.[hero]||[]).some(row=>row.kind==='loot'&&row.id==='LT137'&&Number(row.qty)>0));
}
function ignoresCaveDark(g,h){
 if(ignores(g,h,'cave-dark')||statuses().has(statuses().body(g,h),'True Sight'))return true;
 return !!lanternBearerAt(g,position(g,h));
}
function searchAmbush(g,searchId,encounter,hero,tileKey){
 // v10.82 Encounter Deck classifies these cards as Ambush, including both hybrids.
 if(searchId!=='SD062'||!ambushEncounterIds.has(encounter?.id)||position(g,hero)!==tileKey||!revealed(g.tiles?.[tileKey]))return null;
 const token=scope(g),round=Number(g.round||1),prior=g[ambushField];
 const locations=prior?.scope===token&&prior.round===round&&Array.isArray(prior.locations)?prior.locations:[];
 if(locations.includes(tileKey))return {modifier:1};
 g[ambushField]={scope:token,round,locations:[...locations,tileKey]};
 const bearer=lanternBearerAt(g,tileKey);
 return bearer?{modifier:0,bearer}:{modifier:1};
}
const celestialAim=(g,h)=>statuses().wearWeapon(g,h,'EQ051');
function attackRange(g,h,range,from,to,{weaponAttack=false}={}){
 if(weaponAttack&&celestialAim(g,h))return Math.max(0,Number(range));
 const dark=Number(endpoint('L012',from,to)&&!ignoresCaveDark(g,h));
 const cap=endpoint('L043',from,to)&&!ignores(g,h,'dense-fog')?1:Infinity;
 return Math.max(0,Math.min(Number(range)-dark,cap));
}
function denseWoodsPenalty(g,h,from,to,{weaponAttack=false}={}){
 return endpoint('L002',from,to)&&!ignores(g,h,'dense-woods')&&!(weaponAttack&&celestialAim(g,h))?-1:0;
}
function fireOptions(g,origin,tile){
 const out=[];
 const intrinsicHeat=tile.id==='L033'||tile.id==='L114'||tile.terrain==='Magma';
 const localBurning=tile.extinguishableBurning===true||tile.burning===true&&tile.extinguishableBurning!==false&&!intrinsicHeat;
 if(localBurning)out.push({id:`extinguish:location:${origin}`,kind:'location-fire',label:`Extinguish Burning at ${tile.name||origin}`});
 const campaign=g.campaign;
 if(origin==='0,0'&&tile.id==='L000'&&campaign?.currentQuest==='Q001'&&(campaign.questStatus?.Q001||'Available')==='Available'&&
    !campaign.q001?.resolved&&Number(campaign.q001?.fires)>0){
  out.push({id:`extinguish:quest-fire:${origin}`,kind:'quest-fire',label:'Extinguish one Fire Token at Stonebrook'});
 }
 const W=world(),store=g.enemyRules1074;
 if(store?.scope===W?.scope(g)&&Array.isArray(store?.pieces))for(const piece of store.pieces){
  if(piece.key===origin&&piece.kind==='Fire'&&piece.sourceId==='E014'&&piece.active!==false&&typeof piece.id==='string'&&piece.id){
   out.push({id:`extinguish:piece:${piece.id}`,kind:'piece-fire',pieceId:piece.id,label:`Extinguish ${piece.name||'Fire Token'} at ${tile.name||origin}`});
  }
 }
 return out;
}
function options(g,h,itemKey,{firstVisit=false,turnHero}={}){
 const S=statuses(),b=S.body(g,h),fate=g?.campaign?.heroFates?.[h]?.status;
 if(!g?.partyHeroes?.includes(h)||Number(b?.hp)<=0||!b||b.lost||b.removed||['Dead','Lost','Removed'].includes(fate)||
    g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded)return {error:'A living Hero must use this consumable during the adventure.'};
 const active=turnHero??(g.roomAuthority3300?g.roomAuthority3300.turnHero:g.activeHero);
 if(!firstVisit&&(active!==h||g.passedHeroes32521?.[h]))return {error:'Use this consumable during your own Hero turn.'};
 const blocked=S.actionError(b);if(blocked)return {error:blocked};
 const origin=position(g,h),tile=g.tiles?.[origin];
 if(!revealed(tile))return {error:'Your Hero must be on a revealed Location.'};
 const inventory=g.inventory?.[h]||[];
 const index=inventory.findIndex(row=>row.kind==='loot'&&row.key===itemKey&&Object.hasOwn(items,row.id)&&Number.isSafeInteger(Number(row.qty))&&Number(row.qty)>0);
 if(index<0)return {error:'This consumable is no longer in your Inventory.'};
 const itemId=inventory[index].id,waiver=!firstVisit&&b.freeConsumable32526===true,free=firstVisit||waiver,cost=free?0:1;
 if(cost&&Number(b.actions||0)-Number(b.attackOnlyActions||0)<cost)return {error:`Using ${items[itemId]} requires 1 general Action.`};
 let choices;
 if(itemId==='LT023')choices=visible(g).map(id=>({id,kind:'restriction',restrictionId:id,label:restrictions[id].label}));
 else{
  const token=ownerActivationToken(g,h);
  const activeLights=Object.keys(restrictions).filter(id=>ignores(g,h,id)&&g[field]?.[h]?.[id]?.appliedToken!==token);
  choices=activeLights.map(id=>({id:activeLights.length===1?'extend':`extend:${id}`,kind:'extend',restrictionId:id,label:`Extend Torch — ${restrictions[id].label}`})).concat(fireOptions(g,origin,tile));
 }
 if(!choices.length)return {error:itemId==='LT023'?'No revealed Dark or visibility restriction is eligible.':'Lantern Oil needs an active Torch effect or an extinguishable fire in your Location.'};
 return {itemId,index,cost,free,waiver,origin,options:choices};
}
function clearLegacy(unit){
 delete unit.ignoreVisibilityThroughRound;
 if(unit.equipmentLoot33612)delete unit.equipmentLoot33612.ignoreVisibilityThroughRound;
}
function use(g,h,args={},context={}){
 const plan=options(g,h,args.itemKey,context);if(plan.error)return plan;
 const choice=plan.options.find(row=>row.id===args.choiceId);
 if(!choice)return {error:'Choose a current eligible effect for this consumable.'};
 const S=statuses(),b=S.body(g,h),tile=g.tiles[plan.origin],inventory=g.inventory[h];
 let enemyChanged1074=false,stonebrookFire=false;
 if(choice.kind==='restriction'||choice.kind==='extend'){
  const id=choice.restrictionId,row=((g[field]??={})[h]??={}),oldLight=legacy(g,h),round=Number(g.round);
  if(oldLight&&!row[oldLight.id])row[oldLight.id]={scope:scope(g),round,legacyUntilRound:oldLight.until};
  const previous=row[id];
  if(choice.kind==='extend')row[id]={...previous,appliedToken:ownerActivationToken(g,h),priorEnd:b.statusActivation33627?.end??null};
  else{
   const extension=previous?.appliedToken&&activeRecord(g,h,previous)?previous:{};
   row[id]={...extension,scope:scope(g),round};
  }
  clearLegacy(b);
 }else if(choice.kind==='location-fire'){
  delete tile.burning;delete tile.extinguishableBurning;
 }else if(choice.kind==='quest-fire'){
  g.campaign.q001.fires=Number(g.campaign.q001.fires)-1;stonebrookFire=true;
 }else{
  enemyChanged1074=world().apply(g,{type:'removePiece',pieceId:choice.pieceId});
  if(!enemyChanged1074)return {error:'That Fire Token is no longer present.'};
 }
 if(plan.waiver)b.freeConsumable32526=false;else if(plan.cost)b.actions-=plan.cost;
 if(--inventory[plan.index].qty===0)inventory.splice(plan.index,1);
 (g.lootDiscard??=[]).push(plan.itemId);
 const message=`ITEM: ${h} uses ${items[plan.itemId]}. ${choice.label}. ${items[plan.itemId]} discarded.`;
 (g.adventureLog??=[]).unshift(message);
 return {itemId:plan.itemId,cost:plan.cost,free:plan.free,kind:choice.kind,choiceId:choice.id,restrictionId:choice.restrictionId,stonebrookFire,enemyChanged1074,patchChanged:choice.kind==='location-fire'||stonebrookFire,message};
}
function expireHeroEnd(g,h,token){
 const records=g[field]?.[h];if(!records)return false;
 let changed=false;
 for(const [id,record] of Object.entries(records))if(record.appliedToken&&record.appliedToken!==token){
  delete record.appliedToken;delete record.priorEnd;
  if(Number(record.legacyUntilRound??record.round)<Number(g.round))delete records[id];
  changed=true;
 }
 if(changed&&!Object.keys(records).length){delete g[field][h];if(!Object.keys(g[field]).length)delete g[field];}
 return changed;
}
function preserve(before,next){
 const same=!!before&&scope(before)===scope(next),S=statuses(),keep={};
 const ambush=before?.[ambushField];
 if(same&&ambush?.scope===scope(next)&&ambush.round===Number(next.round||1)&&Array.isArray(ambush.locations))next[ambushField]={...ambush,locations:[...ambush.locations]};
 else delete next[ambushField];
 for(const h of next.partyHeroes||[]){
  const b=S.body(next,h),old=same?S.body(before,h):null;
  if(!b)continue;
  const rows=Object.entries(same?before[field]?.[h]||{}:{}).filter(([,record])=>activeRecord(before,h,record)&&(record.appliedToken||Number(record.legacyUntilRound??record.round)>=Number(next.round)));
  if(rows.length)keep[h]=Object.fromEntries(rows.map(([id,record])=>[id,{...record}]));
  clearLegacy(b);
  if(Object.hasOwn(old||{},'ignoreVisibilityThroughRound'))b.ignoreVisibilityThroughRound=old.ignoreVisibilityThroughRound;
  if(Object.hasOwn(old?.equipmentLoot33612||{},'ignoreVisibilityThroughRound'))(b.equipmentLoot33612??={}).ignoreVisibilityThroughRound=old.equipmentLoot33612.ignoreVisibilityThroughRound;
 }
 if(Object.keys(keep).length)next[field]=keep;else delete next[field];
 if(same)for(const [key,tile] of Object.entries(next.tiles||{})){
  const prior=before.tiles?.[key];if(!prior||prior.id!==tile.id)continue;
  for(const flag of ['burning','extinguishableBurning'])if(Object.hasOwn(prior,flag))tile[flag]=prior[flag];else delete tile[flag];
 }
}
return {field,ambushField,restrictions,options,use,ignores,celestialAim,attackRange,denseWoodsPenalty,roomActivationToken,ownerActivationToken,expireHeroEnd,searchAmbush,preserve};
});
