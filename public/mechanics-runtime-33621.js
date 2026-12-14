// Completes the ten item mechanics identified by the automated audit.
(()=>{
'use strict';
const R=window.ascMechanicsRules33621,requests=new Map();
const G=()=>typeof g==='undefined'?null:g;
const remote=()=>typeof mpMode!=='undefined'&&mpMode==='remote'&&mpConnected();
const boundRoom=()=>typeof mpMode!=='undefined'&&mpMode==='remote'&&typeof mpRoom!=='undefined'&&!!mpRoom;
const roomReady=()=>typeof mpConnected==='function'&&mpConnected()&&typeof mpJoinReady!=='undefined'&&mpJoinReady;
const owned=(h,id)=>R.owns(G(),h,id),eq=(h,id)=>R.equipped(G(),h,id),S=h=>R.hero(G(),h);
function fail(message){log(message);return {error:message}}
let mechanicChoiceInFlight=false;
function mechanicChoiceScope(h){
 const game=G(),campaign=game?.campaign,position=heroPos(h),turn=remote()?window.ascRoomTurn33618?.state():null;
 return JSON.stringify([boundRoom()?mpRoom:null,campaign?.instanceId32537,campaign?.currentQuest,campaign?.day,
  game?.questTransitionAuthority33626?.epoch,game?.phase,game?.round,R.encounter(game),R.turn(game,h),turn?.activationSeq,position?.x,position?.y]);
}
async function askMechanic(h,method,data){
 if(mechanicChoiceInFlight||!canAct(h))return null;
 const choice=window.ascGameChoice;
 if(!choice?.[method]){fail('Choices are still loading. Try again.');return null}
 const scope=mechanicChoiceScope(h);
 mechanicChoiceInFlight=true;
 try{
  const answer=await choice[method](data);
  return canAct(h)&&mechanicChoiceScope(h)===scope?answer:null;
 }finally{mechanicChoiceInFlight=false}
}
async function restHero1061(h=controlledHero()){
 const options=window.ascStatusRules33627.blessedLinksRestOptions1061(G(),h);
 if(options.length<2)return command('REST',{},h);
 const chosen=await askMechanic(h,'choose',{title:'Blessed Chain — Blessed Links',
  message:'Choose one additional harmful Condition to remove as you Rest.',
  options:options.map(condition=>({id:condition,label:condition})),cancelLabel:'Cancel Rest'});
 if(!options.includes(chosen))return {cancelled:true};
 return command('REST',{blessedLinksCondition1061:chosen},h);
}
const actionCostLabel=cost=>cost===0?'0 Actions':`${cost} Action${cost===1?'':'s'}`;
const heroChoice=h=>({id:h,label:heroDisplayName(h),description:`${R.body(G(),h).hp}/${heroMaxHp(h)} HP`});
async function useRope1061(h,key){
 if(!canAct(h))return fail('Start your own living Hero’s turn before using Rope & Grapnel.');
 if(pLoc||pSearch||pEnc)return fail('Resolve the current prompt before using Rope & Grapnel.');
 const offer=R.ropeMoves1061(G(),h,key);if(offer.error)return fail(offer.error);
 const tileKey=await askMechanic(h,'choose',{title:'Rope & Grapnel',message:'Choose a connected revealed Location.',
  options:offer.moves.map(move=>({id:move.tileKey,label:move.name,description:actionCostLabel(move.cost)})),cancelLabel:'Cancel'});
 const move=offer.moves.find(option=>option.tileKey===tileKey);if(!move)return {cancelled:true};
 const current=R.ropeMoves1061(G(),h,key);
 if(!current.moves?.some(option=>option.tileKey===tileKey&&option.cost===move.cost))return fail('That Rope & Grapnel move changed. Choose it again.');
 const result=await command('ROPE_GRAPNEL_1061',{itemKey:key,tileKey:move.tileKey},h);
 if(!result?.error){renderInventory();await window.ascHealingSummons33627?.resolvePassives(h);await window.ascHealingSummons33627?.processEntry(g.healingEntries33627?.[h]);}
 return result;
}
let lightingPending1061=false;
async function useLightingLoot(h,itemKey){
 if(!canAct(h))return fail('Start your own living Hero’s turn before using Torch or Lantern Oil.');
 if(lightingPending1061||requests.size||busy()||window.ascFirstVisit1061?.blocking(G(),h)||window.ascPartyResourceExtras1058?.pending(G()))
  return fail('Resolve the current effect before using Torch or Lantern Oil.');
 const quote=window.ascLightingLoot1061?.options(G(),h,itemKey);
 if(!quote||quote.error)return fail(quote?.error||'Torch and Lantern Oil are unavailable.');
 const item=lootById(quote.itemId);
 const choiceId=await askMechanic(h,'choose',{title:item.name,message:`Choose an effect. ${actionCostLabel(quote.cost)}.`,
  options:quote.options.map(({id,label})=>({id,label})),cancelLabel:'Keep item'});
 const choice=quote.options.find(option=>option.id===choiceId);
 if(!choice)return {cancelled:true};
 const current=window.ascLightingLoot1061.options(G(),h,itemKey);
 if(current.cost!==quote.cost||!current.options?.some(option=>option.id===choice.id&&option.restrictionId===choice.restrictionId))
  return fail('That lighting choice changed. Choose it again.');
 lightingPending1061=true;
 try{
  const result=await command('USE_LIGHTING_LOOT_1061',{itemKey,choiceId:choice.id},h);
  if(!result?.error){renderInventory();renderAdventureLog()}
  return result;
 }finally{lightingPending1061=false}
}
function placeEntryLoot(h,itemKey,itemId){
 if(busy()||requests.size||window.ascFirstVisit1061?.blocking(G(),h)||window.ascPartyResourceExtras1058?.pending(G()))
  return fail('Resolve the current effect before placing Caltrops or a Hunting Trap.');
 const op=itemId==='LT021'?'PLACE_CALTROPS_1061':'PLACE_HUNTING_TRAP_1061';
 return command(op,{itemKey},h).then(result=>{if(!result?.error){renderInventory();renderAdventureLog()}return result});
}
async function useWhetstone(h,itemKey){
 if(!canAct(h))return fail('Start your own living Hero’s turn before using Whetstone.');
 if(busy()||requests.size||window.ascFirstVisit1061?.blocking(G(),h)||window.ascPartyResourceExtras1058?.pending(G()))
  return fail('Resolve the current effect before using Whetstone.');
 const quote=window.ascWhetstone1061?.options(G(),h,itemKey);
 if(!quote||quote.error)return fail(quote?.error||'Whetstone is unavailable.');
 if(!await askMechanic(h,'confirm',{title:'Whetstone',message:`Sharpen ${quote.weaponName} for your next Weapon Attack. ${actionCostLabel(quote.cost)}.`,
  acceptLabel:'Use Whetstone',declineLabel:'Keep Whetstone'}))return {cancelled:true};
 const current=window.ascWhetstone1061.options(G(),h,itemKey);
 if(current.cost!==quote.cost||current.weaponId!==quote.weaponId||current.instanceId!==quote.instanceId)
  return fail('The Whetstone target or cost changed. Choose it again.');
 const result=await command('USE_WHETSTONE_1061',{itemKey,weaponId:quote.weaponId},h);
 if(!result?.error){renderInventory();renderAdventureLog()}
 return result;
}
function canAct(h){
 if(boundRoom()&&!roomReady())return false;
 const gg=G();if(!gg||!partyHeroes().includes(h)||heroDefeated(h)||gg.phase!=='Hero Phase'||!mpCanControl(h))return false;
 if(remote()){const t=ascRoomTurn33618.state();return t?.turnHero===h&&!t.passed[h]&&!t.resolving}
 return h===controlledHero()&&!gg.passedHeroes32521?.[h];
}
function rpc(type,op,extra={}){const id=`M33621-${Date.now()}-${Math.random().toString(36).slice(2)}`;return new Promise(resolve=>{const timer=setTimeout(()=>{requests.delete(id);resolve({error:'Room command timed out; reconnect to read the authoritative result.'})},8000);requests.set(id,r=>{clearTimeout(timer);resolve(r)});mpSend(type,{id,op,hero:controlledHero(),round:Number(g.round),...extra})})}
function extraTurnAwaitingReaction1061(id){
 const resolve=requests.get(id);
 if(!resolve)return;
 requests.delete(id);resolve({waitingForDamageReaction:true});
}
let potionPending1082=false;
async function useHealingPotion1082(h,key){
 if(potionPending1082)return fail('Wait for the current potion use to finish.');
 if(!canAct(h))return fail('Start your own living Hero’s turn before using a Healing Potion.');
 if(pLoc||pSearch||pEnc)return fail('Resolve the current prompt before using a Healing Potion.');
 const quote=R.healingPotionOptions1082(G(),h,key);if(quote.error)return fail(quote.error);
 let target=quote.targets[0];
 if(quote.targets.length>1){
  target=await askMechanic(h,'choose',{title:quote.name,message:`Choose a Hero. ${actionCostLabel(quote.cost)}.`,
   options:quote.targets.map(heroChoice),cancelLabel:'Keep potion'});
 }
 if(!quote.targets.includes(target))return {cancelled:true};
 const current=R.healingPotionOptions1082(G(),h,key);
 if(current.cost!==quote.cost||!current.targets?.includes(target))return fail('The potion target or cost changed. Choose it again.');
 potionPending1082=true;
 try{
  const out=await command('HEALING_POTION_1082',{itemKey:key,targetHero:target},h);
  if(!out?.error){await window.ascHealingSummons33627?.resolvePassives(h);if(typeof renderInventory==='function')renderInventory();render()}
  return out;
 }finally{potionPending1082=false}
}
let recoveryLootPending=false;
async function useRecoveryConsumable(h,itemKey){
 if(recoveryLootPending)return fail('Wait for the current consumable use to finish.');
 if(!canAct(h))return fail('Start your own living Hero’s turn before using this consumable.');
 if(pLoc||pSearch||pEnc)return fail('Resolve the current prompt before using a consumable.');
 const quote=R.recoveryLootOptions(G(),h,itemKey);if(quote.error)return fail(quote.error);
 let targetHero=quote.targets[0];
 if(quote.targets.length>1){
  targetHero=await askMechanic(h,'choose',{title:quote.name,message:`Choose a Hero at this Location. ${actionCostLabel(quote.cost)}.`,
   options:quote.targets.map(heroChoice),cancelLabel:'Keep item'});
 }
 if(!quote.targets.includes(targetHero))return {cancelled:true};
 const current=R.recoveryLootOptions(G(),h,itemKey);
 if(current.cost!==quote.cost||!current.targets?.includes(targetHero))return fail('The consumable target or cost changed. Choose it again.');
 recoveryLootPending=true;
 try{
  const result=await command('RECOVERY_CONSUMABLE',{itemKey,targetHero},h);
  if(!result?.error){await window.ascHealingSummons33627?.resolvePassives(h);if(typeof renderInventory==='function')renderInventory()}
  return result;
 }finally{recoveryLootPending=false}
}
async function useDamageConsumable1089(h,key,itemId){
 if(!canAct(h))return fail('Start your own living Hero’s turn before using a Consumable.');
 if(pLoc||pSearch||pEnc||requests.size||mechanicChoiceInFlight)return fail('Resolve the current action before using a Consumable.');
 const item=lootById(itemId),connected=itemId!=='LT018'&&itemId!=='LT020',targets=itemEnemyTargets(h,connected);
 if(!targets.length)return fail(`ITEM: ${item.name} has no legal Enemy target.`);
 const resolve=await chooseItemEnemy(h,key,item,connected),target=resolve?.();
 if(!target)return {cancelled:true};
 if(requests.size)return fail('Resolve the current action before using a Consumable.');
 const enemyId=target.en.roomEnemyId3301;
 const localTarget=!boundRoom();
 if(!enemyId&&!localTarget)return fail('Wait for the room to synchronize this Enemy before using the Consumable.');
 const result=await command('DAMAGE_CONSUMABLE_1089',{itemKey:key,enemyId,...(localTarget?{localEnemy:target.en,
  log,creditDefeat:enemy=>window.creditKill3259?.(h,enemy,item.name),afterDefeat:()=>window.q001AfterEnemyDefeat?.()}:{})},h);
 if(!result?.error&&typeof renderInventory==='function')renderInventory();
 return result;
}
async function useSaintIcon(h,itemKey){
 if(busy()||requests.size||window.ascFirstVisit1061?.blocking(G(),h)||window.ascPartyResourceExtras1058?.pending(G()))
  return fail('Resolve the current effect before using Saint’s Icon.');
 const quote=R.saintIconOptions(G(),h,itemKey);
 if(quote.error)return fail(quote.error);
 const choices=quote.targets.map(row=>row.hero),targetHero=choices.length===1?choices[0]:await askMechanic(h,'choose',{
  title:'Saint’s Icon',message:'Choose a Hero.',options:choices.map(heroChoice),cancelLabel:'Keep item'});
 if(!choices.includes(targetHero))return {cancelled:true};
 const result=await command('USE_SAINT_ICON_1061',{itemKey,targetHero},h);
 if(!result?.error)renderInventory();
 return result;
}
async function useWorldTreeHeart(h,itemKey){
 if(busy()||requests.size||window.ascFirstVisit1061?.blocking(G(),h)||window.ascPartyResourceExtras1058?.pending(G()))
  return fail('Resolve the current effect before using the Heart of the World Tree.');
 const quote=R.worldTreeHeartOptions(G(),h,itemKey);
 if(quote.error)return fail(quote.error);
 const cleanses={};
 for(const {hero,conditions} of quote.targets){
  if(!conditions.length)continue;
  if(conditions.length===1){cleanses[hero]=conditions[0];continue}
  const condition=await askMechanic(h,'choose',{title:'Heart of the World Tree',
   message:`Choose a Condition to remove from ${heroDisplayName(hero)}.`,
   options:conditions.map(name=>({id:name,label:name})),cancelLabel:'Keep item'});
  if(!conditions.includes(condition))return {cancelled:true};
  cleanses[hero]=condition;
 }
 const result=await command('USE_WORLD_TREE_HEART_1061',{itemKey,cleanses},h);
 if(!result?.error){await window.ascHealingSummons33627?.resolvePassives(h);renderInventory()}
 return result;
}
async function useOwlbearFletching(h,itemKey){
 const rules=globalThis.ascOwlbearFletching1061,weapon=rules?.weapon(G(),h);
 if(!weapon)return fail('Equip a usable ranged Weapon before preparing Owlbear Fletching.');
 if(busy()||requests.size||window.ascFirstVisit1061?.blocking(G(),h)||window.ascPartyResourceExtras1058?.pending(G()))
  return fail('Resolve the current effect before preparing Owlbear Fletching.');
 const result=await command('USE_OWLBEAR_FLETCHING_1061',{itemKey,weaponId:weapon.id},h);
 if(result?.message){log(result.message);renderInventory()}
 return result;
}
async function useWargHunterSalve(h,itemKey){
 if(busy()||requests.size||window.ascFirstVisit1061?.blocking(G(),h)||window.ascPartyResourceExtras1058?.pending(G()))
  return fail('Resolve the current effect before using Warg-Hunter Salve.');
 const result=await command('USE_WARG_HUNTER_SALVE_1061',{itemKey},h);
 if(result?.message){log(result.message);renderInventory()}
 return result;
}
async function useGoblinbaneOil(h,itemKey){
 const weapon=globalThis.ascGoblinbaneOil1061?.weapon(G(),h);
 if(!weapon)return fail('Equip a usable Weapon before preparing Goblinbane Oil.');
 if(busy()||requests.size||window.ascFirstVisit1061?.blocking(G(),h)||window.ascPartyResourceExtras1058?.pending(G()))
  return fail('Resolve the current effect before preparing Goblinbane Oil.');
 const result=await command('USE_GOBLINBANE_OIL_1061',{itemKey,weaponId:weapon.weaponId},h);
 if(result?.message){log(result.message);renderInventory()}
 return result;
}
async function useWorldrootSeed(h,itemKey){
 if(busy()||requests.size||window.ascFirstVisit1061?.blocking(G(),h)||window.ascPartyResourceExtras1058?.pending(G()))
  return fail('Resolve the current effect before using Worldroot Seed.');
 const result=await command('USE_WORLDROOT_SEED_1061',{itemKey},h);
 if(!result?.error){await window.ascHealingSummons33627?.resolvePassives(h);renderInventory()}
 return result;
}
async function command(op,args={},h=controlledHero()){
 const enemies=window.ascEnemyWorld1074;
 const cardRules=window.ascHealingSummonsRules33627;
 const encounter=window.ascEncounterEffects1070;
 const skewer=window.ascDragonLanceSkewer1061;
 if(skewer&&op===skewer.op){
  if(!remote()||!roomReady()||h!==mpRole||!mpCanControl(h)||skewer.pending(G(),h)?.id!==args.offerId)
   return fail('That Skewer choice has expired.');
  const ack=await rpc('MECHANICS_COMMAND',op,{...args,hero:h});
  if(ack.error)return fail(ack.error);
  render();return ack.result||ack;
 }
 if(op===cardRules?.masterEngineerChoiceOp1061){
  if(remote()){
   if(!roomReady()||h!==controlledHero()||!mpCanControl(h))return fail('Reconnect as the Hero making this Master Engineer choice.');
   const ack=await rpc('MECHANICS_COMMAND',op,args);
   if(ack.error)return fail(ack.error);
   render();return ack.result||ack;
  }
  if(boundRoom()||controlledHero()!=='Mira')return fail('Answer from the current Master Engineer effect.');
  const result=cardRules.answerMasterEngineer1061(G(),h,args,{log});
  if(result.error)return fail(result.error);
  render();return result;
 }
 if(op===encounter?.wolfPackDiscardOp){
  if(!remote()||!roomReady()||h!==mpRole||encounter.pendingWolfPackLoss(G(),h)?.id!==args.lossId)
   return fail('Reconnect as the defeated Hero to discard their Wolf Pack Consumable.');
  const ack=await rpc('MECHANICS_COMMAND',op,{...args,hero:h});
  if(ack.error)return fail(ack.error);
  return ack.result||ack;
 }
 if(op===cardRules?.arcaneIntellectCastOp1061||op===cardRules?.arcaneIntellectDiscardOp1061||op===cardRules?.arcaneIntellectMaestroOp1061){
  if(!remote()||!roomReady()||h!==controlledHero()||!mpCanControl(h))
   return fail('Reconnect as the Hero making this Arcane Intellect choice.');
  const ack=await rpc('MECHANICS_COMMAND',op,args);
  if(ack.error)return fail(ack.error);
  render();return ack.result||ack;
 }
 if(op===cardRules?.rousingVerseReplyOp1061){
  if(h!==controlledHero()||!mpCanControl(h))return fail('Answer Rousing Verse from the affected Hero’s view.');
  if(remote()){
   if(!roomReady())return fail('Reconnect as the affected Hero to answer Rousing Verse.');
   const ack=await rpc('MECHANICS_COMMAND',op,args);
   if(ack.error)return fail(ack.error);
   render();return ack.result||ack;
  }
  const offer=cardRules.currentRousingVerse1061(G());
  if(boundRoom()||h!=='Cassian'||!offer)return fail('Rousing Verse no longer has a choice.');
  const result=cardRules.replyRousingVerse1061(G(),offer.recipient,args,{log});
  if(result.error)return fail(result.error);
  render();return result;
 }
 const timeShift=window.ascWandTimeShift1061;
 if(op===timeShift?.op){
  if(!remote()||!roomReady()||!mpCanControl(h)||!timeShift.pending(G(),h))return fail('That Temporal Shift choice has expired.');
  const ack=await rpc('MECHANICS_COMMAND',op,{...args,hero:h});
  if(ack.error)return fail(ack.error);
  render();return ack.result||ack;
 }
 if(op===enemies?.arcLightningChoiceOp){
  if(!remote()||!roomReady()||!mpCanControl(h)||!enemies.pendingArcLightning(G(),h).some(offer=>offer.id===args.offerId))
   return fail('That Arc Lightning choice has expired.');
  const ack=await rpc('MECHANICS_COMMAND',op,{...args,hero:h});
  if(ack.error)return fail(ack.error);
  render();return ack.result||ack;
 }
 const citadel=window.ascAldricLegendaryBastion1061?.lastCitadel;
 if(op===citadel?.damageOp){
  if(!remote()||!roomReady()||!mpCanControl(h)||citadel.pending(G(),h)?.hit.hitId!==args.hitId)
   return fail('That Last Citadel Reaction has expired.');
  const ack=await rpc('MECHANICS_COMMAND',op,args);
  if(ack.error)return fail(ack.error);
  render();return ack.result||ack;
 }
 if(['BEGIN_RESTORATION_1061','ANSWER_RESTORATION_1061','CANCEL_RESTORATION_1061'].includes(op)){
  if(!remote()||!roomReady()||h!==controlledHero()||!mpCanControl(h))return fail('Reconnect as your Hero to resolve Restoration.');
  const ack=await rpc('MECHANICS_COMMAND',op,args);
  if(ack.error)return fail(ack.error);
  render();return ack.result||ack;
 }

 const earthbreaker=op==='MAUL_PUSH_1061';
 const trident=window.ascTridentOfTheTides1061,tidalPull=op===trident?.op;
 const spear=window.ascFightingSpear1061,keepBack=op===spear?.op;
 const equipmentMovement=earthbreaker||tidalPull||keepBack;
 const countermeasure=window.ascAutomaticCountermeasure1061,fallen=window.ascCommandTheFallen1061;
 const entryRule=op===countermeasure?.forcedChoice?countermeasure:op===fallen?.forcedChoice?fallen:null;
 const spearEntry=enemies?.steelSpearForcedOp1061===op,entryReaction=!!entryRule||spearEntry;
 if(!equipmentMovement&&!entryReaction&&op!=='CHOOSE_LIVING_ARROW_1061'&&window.ascWorldTreeBow1061?.pending(G(),h))
  return fail('Choose a Living Arrow mode before taking an Action.');
 if(boundRoom()&&!roomReady())return fail('Reconnect to the room before using this action.');
 if(spearEntry){
  const entry=enemies.steelSpearForcedPending1061(G());
  if(!remote()||entry?.entryId!==args.entryId||h!==entry.wearer.hero||!mpCanControl(h))
   return fail('That Steel Spear Brace has expired.');
 }else if(entryReaction){
  if(!remote()||h!==entryRule.hero||!mpCanControl(h)||entryRule.pendingForced(G())?.entryId!==args.entryId)
   return fail(`That ${entryRule.name||'Automatic Countermeasure'} entry has expired.`);
 }else if(equipmentMovement){
  const rules=keepBack?spear:tidalPull?trident:window.ascMaulOfTheMountain1061;
  if(!remote()||!mpCanControl(h)||!rules?.pending(G(),h).some(offer=>offer.id===args.offerId))
   return fail(`That ${keepBack?'Keep Back':tidalPull?'Tidal Pull':'Earthbreaker'} choice has expired.`);
 }else if(op==='MERCHANT_BUY'||op==='CLAIM_BEAST_ENCOUNTER_1061'){const t=remote()?ascRoomTurn33618.state():null;if(!G()||G().phase!=='Hero Phase'||h!==controlledHero()||!partyHeroes().includes(h)||heroDefeated(h)||!mpCanControl(h)||t?.resolving)return fail(`A living controlled Hero must be available during Hero Phase to ${op==='MERCHANT_BUY'?'shop':'claim the Warg Hunt reward'}.`);}
 else if(op==='DECLINE_LOST_MERCHANT'){
  if(!remote()||h!==controlledHero()||!mpCanControl(h)||window.ascMerchantTerrainRules33627?.offer(G(),h)?.sourceCard!=='SD080')return fail('The Lost Merchant offer has expired.');
 }
 else if(op==='Q048_HEARTSEED_RECOVER_1074'){
  const t=remote()?ascRoomTurn33618.state():null;
  if(!G()||G().phase!=='Hero Phase'||h!==controlledHero()||!partyHeroes().includes(h)||heroDefeated(h)||!mpCanControl(h)||t?.resolving)return fail('A living controlled Hero must be available during Hero Phase to use the Heartseed Core.');
 }else if(op==='Q058_CHOOSE_SITES_1074'){
  const t=remote()?ascRoomTurn33618.state():null;
  if(!t||t.resolving||t.passed?.[h]||h!==controlledHero()||heroDefeated(h)||!mpCanControl(h)||G()?.phase!=='Hero Phase'||
     !window.ascEnemyWorld1074?.q058NeedsChoice(G()))return fail('The living solo Hero must choose the Sites before the city defense begins.');
 }else if(!canAct(h))return fail('Start your own living Hero’s turn before using this action.');
 if(!equipmentMovement&&!entryReaction&&(pLoc||pSearch||pEnc)&&!['STANCE','REFRESH'].includes(op))return fail('Resolve the current prompt before taking another Action.');
 if(op==='COMMAND_BONE_SERVANT'&&(bonePending1059(h)||boundRoom()&&(!roomReady()||typeof mpSocket==='undefined'||mpSocket?.readyState!==1)))return fail('Resolve the pending effect or reconnect before commanding a Servant.');
 if(['PLAY_RAISE_BONE_SERVANT_1071','PLAY_DEATHS_PATIENCE_1061','PLAY_HARVEST_ESSENCE_1071','PLAY_GRASPING_DEAD_1061','PLAY_SACRIFICIAL_POWER_1061'].includes(op)&&bonePending1059(h))
  return fail('Resolve the pending effect before playing this Servant card.');
 if(remote()){if(op==='LOCKPICK')args={...args,eligibleCardIds:g.searchDeck.filter(c=>valid(c,R.tile(g,h))).map(c=>String(c.id||c.uid||c.name))};const ack=await rpc('MECHANICS_COMMAND',op,args);if(ack.error)return ack.code==='STALE_MERCHANT_RESOURCE'?ack:fail(ack.error);render();return ack.result||ack}
 if(op==='LOCKPICK'&&R.restriction(R.tile(g,h))?.action!=='interact'){const t=R.tile(g,h);if(pSearch||pEnc||pLoc||t.searchCount>=t.searchLimit||!g.searchDeck.some(c=>valid(c,t)))return fail('No legal Search is available.');}
 const ward=window.ascArcaneWard1061,fadeAway=window.ascShadowfangFadeAway1061,flurry=window.ascTwinfangFlurry1061;
 const weaponMove=op===fadeAway?.op?fadeAway:op===flurry?.op?flurry:null;
 const result=op===ward?.op?ward.place(g,h,args,{turnHero:h,commandId:crypto.randomUUID(),free:args.localTimeStop===true,log}):
  weaponMove?weaponMove.decide(g,h,args,{log,random:Math.random}):
  op==='SHADOW_STEP_1061'?window.ascWandShadows1061.decide(g,h,args,{log}):R.action(g,h,op,{...args,...(['USE_OWLBEAR_FLETCHING_1061','USE_GOBLINBANE_OIL_1061','USE_WARG_HUNTER_SALVE_1061'].includes(op)?{id:crypto.randomUUID(),turnHero:h}:{}),maxHp:heroMaxHp(h),...(op==='COMMAND_BONE_SERVANT'?{turnHero:h}: {})});if(result.error)return fail(result.error);if(result.draw)drawCardsForHero(h,result.draw);
 if(op==='USE_LIGHTING_LOOT_1061'&&result.stonebrookFire)window.checkQ001Objective?.();
 if(op==='PLAY_SERVANT_ASSAULT_1071'&&result.killed){window.encounterCompletion320?.();window.q001AfterEnemyDefeat?.();window.checkGenericQuestObjective?.()}
 if((weaponMove||['ROPE_GRAPNEL_1061','QUICK_STRIKE_1061','SHADOW_STEP_1061'].includes(op))&&result.enemyEntries1074?.length){
  const [entry]=result.enemyEntries1074;
  const [x,y]=entry.fromKey.split(',').map(Number),[tx,ty]=entry.toKey.split(',').map(Number);
  if(weaponMove&&h==='Kael')window.ascKaelPerfectSequence1061?.recordLocal(g,h,'Move');
  window.ascPartyResourceEntry1058?.(h,{x,y},{x:tx,y:ty});
 }
 if(result.search){const p=heroPos(h),ok=await startFreeLocationSearch(h,p.x,p.y,{source:'Lockpick Set',consumeSearch:true});if(ok===false)return fail('The Search could not start.');}
 if(op!==ward?.op&&!weaponMove&&!['QUICK_STRIKE_1061','SHADOW_STEP_1061','SMOKE_BOMB_1061','RECOVERY_CONSUMABLE','USE_LIGHTING_LOOT_1061','PLACE_CALTROPS_1061','PLACE_HUNTING_TRAP_1061','USE_WHETSTONE_1061','USE_OWLBEAR_FLETCHING_1061','CHOOSE_LIVING_ARROW_1061','USE_GOBLINBANE_OIL_1061','USE_WARG_HUNTER_SALVE_1061','RALLYING_PRESENCE','USE_WORLDROOT_SEED_1061','USE_SAINT_ICON_1061','USE_WORLD_TREE_HEART_1061'].includes(op))log(`${heroDisplayName(h)}: ${op==='HEALING_POTION_1082'?result.message:op==='REST'?`Rest — recovered ${result.heal} Health${result.rations?' using Traveler’s Rations':''}`:op.toLowerCase().replaceAll('_',' ')}.`);render();mpScheduleState();return result;
}
let localExtraChoice=null;
function localExtra(h,source,encounter=R.encounter(g)){
 const game=G();
 if(localExtraChoice?.game===game)return {waitingForDamageReaction:true};
 if(window.ascWorldTreeBow1061?.pending(game,h)||window.ascHealingSummonsRules33627?.passiveChoices(game,h)[0]?.type==='livingArrowBloom')
  return fail('Finish the current Living Arrow choice before ending this turn.');
 if(!canAct(h)||pLoc||pSearch||pEnc)return fail('Only the current living Hero without a pending prompt can start an extra turn.');
 const orb=source==='LT150',key=orb?R.orbScenarioKey(game):`${h}:${source}:${encounter}`;
 const night=orb?null:S(h).pendingNight;
 const available=()=>orb?R.orbAvailable(game,h):!!night&&S(h).pendingNight===night&&!game.extraTurns33621?.used?.[key];
 if(!available())return fail('This extra turn is not available.');
 const status=window.ascStatus33627;
 const finish=()=>{
  if(!orb)delete S(h).pendingNight;
  if(heroDefeated(h)){render();return {ended:true,fatal:true}}
  const extra=game.extraTurns33621??={used:{},active:{}};
  extra.used[key]=true;extra.active[h]=source;const b=R.body(game,h);b.actions=3;b.difficultPrepared=false;
  for(const n of ['turnAttackBonus','nextAttackBonus','movedTurn','connectedAttackThisTurn'])b[n]=0;
  const root=window.ascHeroRuntime3362?.root()||(game.heroAbilityRuntime3362??={round:{},quest:{},turn:{},buffs:{},counters:{},flags:{}});
  if(root){root.counters['turn:'+h]=Math.max(1,Number(root.counters['turn:'+h]||0))+1;for(const key of Object.keys(root.turn))if(key.startsWith(h+'::'))delete root.turn[key]}
  status?.heroStart(h,{extra:true});
  const complete=(afterFire=false)=>{
   const active=!heroDefeated(h)&&!(afterFire&&window.ascStatusRules33627.offBoard(b));
   if(active){
    drawCardsForHero(h,2);
    if(!heroHasCondition(h,'Stunned'))delete game.passedHeroes32521?.[h];
   }else if(afterFire)(game.passedHeroes32521??={})[h]=true;
   if(active||!afterFire)log(`${heroDisplayName(h)} starts a full extra turn from ${source}: 3 Actions and 2 cards.`);
   render();return {extraTurn:source};
  };
  const fire=orb&&window.ascEnemyRuntime1074?.waitForOrbFireStasis1061(game,h);
  if(!fire)return complete();
  const entry=localExtraChoice??{game},round=game.round;
  localExtraChoice=entry;
  return fire.then(settled=>settled&&G()===game&&game.round===round&&localExtraChoice===entry?complete(true):{cancelled:true})
   .finally(()=>{if(localExtraChoice===entry)localExtraChoice=null;});
 };
 const waiting=status?.heroEnd(h)?.waiting;
 if(!waiting)return finish();
 if(waiting.game!==game||waiting.hero!==h)return {waitingForDamageReaction:true};
 const entry={game},scope=mechanicChoiceScope(h),token=waiting.token;
 localExtraChoice=entry;
 return (async()=>{
  let offer=waiting;
  const current=()=>localExtraChoice===entry&&G()===game&&!boundRoom()&&canAct(h)&&!pLoc&&!pSearch&&!pEnc&&
   mechanicChoiceScope(h)===scope&&game.statusHeroes33627?.tokens?.[h]===token&&available();
  try{
   while(offer){
    if(offer.game!==game||offer.hero!==h||offer.token!==token||!await offer.promise||!current())return {cancelled:true};
    const next=status.heroEnd(h)?.waiting;
    if(!next)return await finish();
    if(next===offer)return {cancelled:true};
    offer=next;
   }
  }finally{if(localExtraChoice===entry)localExtraChoice=null}
 })();
}
const nightstalkerRotCloud1061=new WeakMap();
function localPendingExtra(h){
 if(window.ascGarrukRecklessMomentum1061?.pending(g,h)||window.ascGarrukTitan1061?.pending(g,h)||window.ascGarrukRelentlessFury1061?.pending(g,h))return;
 const game=G(),state=S(h),pending=state.pendingNight;
 if(!pending)return;
 const cloud=nightstalkerRotCloud1061.get(state);
 if(!cloud)return localExtra(h,'EQ044',typeof pending==='string'?pending:undefined);
 if(localExtraChoice?.game===game)return {waitingForDamageReaction:true};
 const entry={game},scope=mechanicChoiceScope(h);
 localExtraChoice=entry;
 return cloud.then(settled=>{
  if(localExtraChoice!==entry||G()!==game||boundRoom()||state.pendingNight!==pending||mechanicChoiceScope(h)!==scope)
   return {cancelled:true};
  localExtraChoice=null;
  nightstalkerRotCloud1061.delete(state);
  if(!settled||heroDefeated(h)||window.ascStatusRules33627.offBoard(R.body(game,h))){
   delete state.pendingNight;
   return {cancelled:true};
  }
  return localPendingExtra(h);
 }).finally(()=>{if(localExtraChoice===entry)localExtraChoice=null;});
}
function attackMods(h,c,q,{preserveConcealment=false,sharedAttackValue=false}={}){
 const s=S(h),enc=R.encounter(g),mods={bonus:0,post:0},enemyId=q.en?.roomEnemyId3301,traits=String(c?.traits||'');
 const priorWhetstone=g.pendingWeaponAttack33621?.whetstone1061,priorFletching=g.pendingWeaponAttack33621?.owlbearFletching1061,priorOil=g.pendingWeaponAttack33621?.goblinbaneOil1061;
 s.lastAttackData={weaponAttack:true,traits};
 g.pendingWeaponAttack33621={enemyId,traits,...(priorWhetstone?{whetstone1061:priorWhetstone}:{}),...(priorFletching?{owlbearFletching1061:priorFletching}:{}),...(priorOil?{goblinbaneOil1061:priorOil}:{})};
 if(sharedAttackValue)return mods;
 const weaponId=g.equipped?.[h]?.Weapon;
 if(q.en?.hp>0&&weaponId&&window.ascWhetstone1061?.bonus(g,h,{weaponId,consume:true})){
  mods.bonus++;
  mods.whetstoneWeaponId=weaponId;
  window.ascEnemyRuntime1074?.noteWhetstone(h,q.en,weaponId);
  if(remote()&&enemyId)g.pendingWeaponAttack33621.whetstone1061={hero:h,weaponId,enemyId};
  log('Whetstone: '+heroDisplayName(h)+' gains +1 Weapon for this Attack.');
 }
 if(window.ascEnemyRuntime1074?.noteOwlbearFletching(h,q.en,c))mods.bonus++;
 const statusRules=globalThis.ascStatusRules33627;if(statusRules){const p=heroPos(h),token=statusRules.body(g,h)?.statusActivation33627?.start||R.turn(g,h),effects=statusRules.attackEffects(statusRules.body(g,h),{round:g.round,token,preserveConcealment,alliedHere:partyHeroes().some(w=>w!==h&&!heroDefeated(w)&&heroPos(w).x===p.x&&heroPos(w).y===p.y),targetTraits:[q.en.traits,q.en.enemyType,q.en.type,q.en.name].flat().join(' ')});mods.bonus+=effects.bonus;mods.post+=effects.post}
 if(heroHasCondition(h,'Staggered')){mods.bonus--;removeHeroCondition(h,'Staggered')}
 if(eq(h,'EQ013')&&R.nearFeature(g,q.t))mods.post++;
 if(eq(h,'EQ044')){
  mods.nightEncounter=enc;
  if(s.nightFirstEncounter!==enc){mods.bonus+=2;s.nightFirstEncounter=enc}
 }
 if(eq(h,'EQ068')){
  if(s.stanceEncounter!==enc){s.stance=prompt('Worldheart Staff: Flame, Frost, Storm, or Life?', 'Flame')||'Flame';if(!['Flame','Frost','Storm','Life'].includes(s.stance))s.stance='Flame';s.stanceEncounter=enc;if(remote())rpc('MECHANICS_COMMAND','STANCE',{stance:s.stance}).then(r=>{if(r.error)fail(r.error)})}
  if(s.stance==='Flame'&&/fire|flame|ember/i.test([c?.traits,c?.rules].join(' ')))mods.post+=2;
 }
 return mods;
}
function afterAttack(h,c,q,damage,dead,attackEncounter){
 R.markAttack(g,h);
 if(dead&&globalThis.ascStatusRules33627){const rules=ascStatusRules33627,effect=rules.killEffects(rules.body(g,h),{round:g.round,token:rules.body(g,h)?.statusActivation33627?.start||R.turn(g,h)});if(effect.heal)healHeroBy(h,effect.heal,'Bloodthirsty')}
 if(damage<=0)return;const s=S(h),enc=R.encounter(g);
 if(!boundRoom()){
  const save=R.stunningBlow(g,h,q.en,damage,{apply:target=>addCond(target,'Stunned')});
  if(save)log(`Stagger Save: ${q.en.name} rolled ${save.roll}; 4+ succeeds.`);
 }
 if(eq(h,'EQ068')&&s.stanceEncounter===enc){
  if(s.stance==='Frost'&&/cold|frost|ice/i.test([c?.traits,c?.rules].join(' '))&&q.en.hp>0){addCond(q.en,'Slowed');q.en.slowedUntilActivation=true}
  if(s.stance==='Storm'&&/lightning|storm|thunder/i.test([c?.traits,c?.rules].join(' '))){const other=(q.t.enemies||[]).find(en=>en!==q.en&&en.hp>0);if(other){other.hp=Math.max(0,other.hp-1);log(`Worldheart Storm: ${other.name} suffers 1 Lightning chain damage.`);if(!other.hp){q.t.enemies=q.t.enemies.filter(en=>en!==other);recordKill32521?.(h,other,'Worldheart Storm')}}}
 }
 const nightEncounter=attackEncounter??enc;
 if(dead&&eq(h,'EQ044')&&!remote()&&!g.extraTurns33621?.used?.[`${h}:EQ044:${nightEncounter}`]){
  s.pendingNight=nightEncounter;
  const cloud=window.ascEnemyRuntime1074?.waitForNightstalkerRotCloud1061(g,q.en);
  if(cloud)nightstalkerRotCloud1061.set(s,cloud);
 }
}
function freeMoveAllowed(h){const allowed=R.freeMoveAllowed(g,h);if(!allowed)log('Skullcrusher — Heavy Swing: make an Attack before taking a free Move.');return allowed}
let rapidFireInFlight=false;
function settleRapidFireShot(reason,shot){
 return new Promise(resolve=>{
  const sent=window.ascCombat33621?.flush(reason,null,id=>{
   const timer=setTimeout(()=>{
    requests.delete(id);
    resolve({error:'The room did not confirm the Rapid Fire shot. Reconnect to read the saved result.'});
   },8000);
   requests.set(id,receipt=>{clearTimeout(timer);resolve(receipt);});
  },shot);
  if(!sent)resolve({error:'The Rapid Fire shot could not be submitted. Review the current room state.'});
 });
}
async function rapidFire(h=controlledHero()){
 if(!canAct(h)||!eq(h,'EQ055'))return fail('Equip Repeating Crossbow and start your turn.');
 if(rapidFireInFlight)return {cancelled:true};
 const hosted=remote(),state=S(h),pending=hosted&&state.rapidPendingId;
 let volley=pending&&state.rapidVolley1061,first,finish=false;
 if(pending&&volley?.id!==pending)return fail('Finish the pending Rapid Fire action.');
 rapidFireInFlight=true;
 try{
  const pick=title=>window.chooseClickableAttackTarget(h,title);
  if(!volley){
   if((state.rapidUses||0)>=3)return fail('Reload before using Rapid Fire again.');
   if(heroActionCount(h)<1)return fail('Rapid Fire needs 1 Action.');
   first=await pick('Rapid Fire — first target');
   if(!first||!canAct(h)||!eq(h,'EQ055')||heroActionCount(h)<1||(S(h).rapidUses||0)>=3)return {cancelled:true};
   if(hosted){
    const result=await command('RAPID_FIRE',{rapidFirstTarget1061:first.en.roomEnemyId3301},h);
    if(result.error)return result;
    volley=S(h).rapidVolley1061;
    if(!volley)return fail('The room did not confirm the paid Rapid Fire volley.');
   }else{
    spendHeroActions(h,1);
    state.rapidUses=(state.rapidUses||0)+1;
   }
  }
  let shots=volley?.shots||0;
  const fire=async(target,reason)=>{
   window.equipmentGrantedAttack33621(h,target,'Rapid Fire',-1);
   return hosted?settleRapidFireShot(reason,{id:volley.id,index:shots,targetId:target.en.roomEnemyId3301}):{};
  };
  if(shots===0){
   if(hosted)first=enemiesInWeaponRange(h).find(target=>target.en.roomEnemyId3301===volley.firstTarget);
   if(!first)return fail('The first Rapid Fire target is no longer available.');
   const opening=await fire(first,'rapid-fire-first-shot');
   if(opening.error)return fail(opening.error);
   shots++;
  }
  if(shots===1){
   const second=await pick('Rapid Fire — second target');
   if(second){
    const shot=await fire(second,'rapid-fire-finished');
    if(shot.error)return fail(shot.error);
    shots++;
   }
  }
  finish=true;
  render();mpScheduleState();return {shots};
 }finally{
  try{if(hosted&&finish)await command('FINISH_RAPID',{},h);}
  finally{rapidFireInFlight=false;}
 }
}
function craftPlan(recipe,h){return R.craftPlan(recipe,heroInventory(h),lootById,owned(h,'LT159'))}
function encounterUI(p){if(!pEnc)return;Object.assign(pEnc,p);pEnc.roll=p.severity;pEnc.roomAuthority3305=remote();document.querySelector('#severity').textContent=`${p.severity} (d6 ${p.baseRoll})`;document.querySelector('#encEffect').textContent=p.text||''}
let truePathsInFlight=false;
async function truePaths(){
 const h=controlledHero();if(!canAct(h)||!eq(h,'EQ103')||!pEnc||pEnc.severityMode!=='rolled'||pEnc.ancientWisdom1061)return fail('True Paths needs an eligible rolled Travel Encounter.');
 if(truePathsInFlight)return {cancelled:true};
 const encounter=pEnc,scope=mechanicChoiceScope(h),serial=encounter.encounterSerial33621,cardId=encounter.card?.id;
 const sameEncounter=()=>pEnc===encounter||boundRoom()&&serial!=null&&pEnc?.encounterSerial33621===serial&&pEnc.card?.id===cardId;
 let offer=encounter.truePaths33621;
 if(offer&&offer.chosen!==null)return fail('True Paths was already used for this Encounter.');
 truePathsInFlight=true;
 try{
  if(!offer&&remote()){
   const a=await rpc('EXPLORATION_COMMAND','ENCOUNTER_REROLL');if(a.error)return fail(a.error);
   if(!canAct(h)||!sameEncounter()||mechanicChoiceScope(h)!==scope)return {cancelled:true};
   encounterUI(a.result.pending);offer=pEnc.truePaths33621;
  }else if(!offer)offer=pEnc.truePaths33621={original:pEnc.baseRoll,reroll:1+Math.floor(Math.random()*6),chosen:null};
  const reroll=await askMechanic(h,'confirm',{title:'True Paths',message:'Choose which Travel Encounter roll to keep.',
   acceptLabel:`Keep reroll (${offer.reroll})`,declineLabel:`Keep original (${offer.original})`});
  const current=pEnc?.truePaths33621;
  if(reroll===null||!sameEncounter()||mechanicChoiceScope(h)!==scope||current?.chosen!==null||
     current.original!==offer.original||current.reroll!==offer.reroll)return {cancelled:true};
  const keep=reroll?'reroll':'original';
  if(remote()){
   const a=await rpc('EXPLORATION_COMMAND','ENCOUNTER_KEEP',{keep});if(a.error)return fail(a.error);
   if(sameEncounter()&&mechanicChoiceScope(h)===scope)encounterUI(a.result.pending);
  }else{
   current.chosen=keep;pEnc.baseRoll=current[keep];pEnc.severity=Math.max(1,pEnc.baseRoll+(pEnc.worldModifier||0));
   const reduction=window.ascPartyResourceExtras1058.travelReductionTotal(pEnc);
   if(reduction)pEnc.severity=window.ascPartyResourceExtras1058.reduceVillageScoutSeverity(pEnc.severity+(pEnc.ambush1061?.modifier||0)+(pEnc.regionalPressure1070||0),reduction);
   pEnc.text=encResult(pEnc.card,pEnc.severity);encounterUI(pEnc);
  }
  render();return {keep};
 }finally{truePathsInFlight=false}
}
const worldheartStances=[
 {id:'Flame',label:'Flame',description:'+2 Fire Damage'},
 {id:'Frost',label:'Frost',description:'Cold damage inflicts Slowed'},
 {id:'Storm',label:'Storm',description:'Lightning chains to another Enemy'},
 {id:'Life',label:'Life',description:'+2 Healing'},
];
function needsWorldheartStance(h){
 return !!G()&&eq(h,'EQ068')&&S(h).stanceEncounter!==R.encounter(G());
}
let worldheartChoicePending=false;
async function chooseWorldheartStance(h,cancelLabel='Cancel'){
 if(worldheartChoicePending||!needsWorldheartStance(h))return {cancelled:true};
 const stanceEncounter=R.encounter(G());
 worldheartChoicePending=true;
 try{
  const stance=await askMechanic(h,'choose',{title:'Worldheart Staff',message:'Choose your stance for this Encounter.',
   options:worldheartStances,cancelLabel});
  if(!worldheartStances.some(option=>option.id===stance)||!needsWorldheartStance(h)||
     R.encounter(G())!==stanceEncounter)return {cancelled:true};
  return await command('STANCE',{stance,stanceEncounter},h);
 }finally{worldheartChoicePending=false}
}
async function prepareWorldheartAttack(h){
 const scope=mechanicChoiceScope(h),encounter=R.encounter(G());
 const result=await chooseWorldheartStance(h,'Cancel Attack');
 return !!result?.stance&&canAct(h)&&eq(h,'EQ068')&&mechanicChoiceScope(h)===scope&&
  S(h).stanceEncounter===encounter&&S(h).stance===result.stance;
}
async function refreshWorldheart(){
 const h=controlledHero(),options=R.cooldowns(g,h);if(!options.length)return fail('No Ability is on cooldown.');
 const byId=new Map(options.map(row=>[`${row.kind}:${row.key}`,row]));
 const selected=options.length===1?options[0]:byId.get(await askMechanic(h,'choose',{title:'Worldheart’s Gift',
  message:'Choose which Ability to refresh.',options:[...byId].map(([id,row])=>({id,label:row.name})),cancelLabel:'Cancel'}));
 if(!selected||!R.cooldowns(g,h).some(row=>row.kind===selected.kind&&row.key===selected.key))return {cancelled:true};
 return command('REFRESH',selected,h);
}

function bonePending1059(h){
 const p=globalThis.ascPartyResourceExtras1058?.pending?.(g),w=g.partyResourceSources1058?.scope===globalThis.ascPartyResources1058?.scope(g)?g.partyResourceSources1058?.witness:null;
 return !!(pLoc||pSearch||pEnc||p||w&&!w.resolved||globalThis.ascHealingSummonsRules33627?.hasPending?.(g,h));
}
function boneOptions1059(h){
 const t=remote()?window.ascRoomTurn33618?.state?.():null;
 if(boundRoom()&&(!roomReady()||typeof mpSocket==='undefined'||mpSocket?.readyState!==1))return {error:'Reconnect to command your Servant.'};
 if(!canAct(h)||requests.size||t?.pendingByHero?.[h])return {error:'Start or finish the current Hero action first.'};
 return R.boneCommandOptions(g,h,{turnHero:remote()?t?.turnHero:h,requireRoomId:remote(),pending:bonePending1059(h)});
}
async function boneChoose1059(h,title,rows){
 if(rows.length<2)return rows[0]||null;
 const selected=await askMechanic(h,'choose',{title,options:rows.map(({id,label,description})=>({id,label,description})),cancelLabel:'Cancel'});
 return rows.find(row=>row.id===selected)||null;
}
async function commandBone1059(){
 const h=controlledHero(),q=boneOptions1059(h);if(q.error)return fail(q.error);
 const from=await boneChoose1059(h,'Choose a Bone Servant Location',q.locations.map(x=>({...x,id:x.key,label:x.name,
  description:`${x.count} Servant${x.count===1?'':'s'}`})));if(!from)return {cancelled:true};
 const picked=await boneChoose1059(h,'Command Bone Servant · 1 Action',[
  ...from.targets.map(x=>({id:`damage:${x.id}`,label:`Deal damage to ${x.name}`,description:`${x.hp} HP`,mode:'damage',enemyId:x.id})),
  ...from.moves.map(x=>({id:`move:${x.key}`,label:`Move to ${x.name}`,mode:'move',to:x.key})),
 ]);if(!picked)return {cancelled:true};
 const current=boneOptions1059(h).locations?.find(location=>location.key===from.key);
 if(!current||(picked.mode==='damage'?!current.targets.some(enemy=>enemy.id===picked.enemyId):!current.moves.some(move=>move.key===picked.to)))
  return fail('The Bone Servant choice changed. Choose it again.');
 const result=await command('COMMAND_BONE_SERVANT',{from:from.key,mode:picked.mode,enemyId:picked.enemyId,to:picked.to},h);
 if(!result||result.error||result.duplicate)return result;
 if(result.mode==='move')log('Command Bone Servant: moves from '+result.fromName+' to '+result.toName+'.');
 else if(result.mode==='damage')log('Command Bone Servant: '+result.enemyName+' suffers '+result.damage+' damage.'+(result.killed?' Defeated.':''));
 if(result.killed){window.q001AfterEnemyDefeat?.();window.checkQ003Objective?.();window.checkGenericQuestObjective?.();}
 render();mpScheduleState();return result;
}

let shadowCastFrame=null,waitingShadowCast=null;
function findShadowCast(h,cards){
 const cast=shadowCastFrame||waitingShadowCast;
 if(!cast||cast.game!==G()||cast.hero!==h||cast.sent||!Array.isArray(cards?.discard)||
    cards.hand?.some(c=>c.uid===cast.claim.cardUid)||
    !cards.discard.some(c=>c.uid===cast.claim.cardUid&&c.id===cast.claim.cardId))return null;
 return cast;
}
function beginShadowSpellCast(old,receiver,args){
 const g=G(),h=controlledHero(),card=args[0],wand=window.ascWandShadows1061,unit=window.ascStatusRules33627.body(g,h);
 if(shadowCastFrame||window.isTimeStopFreeCard32525?.(card)||!wand?.available(g,h)||!wand.ownsCard(h,card)||
    !unit?.hand?.some(row=>row.uid===card.uid&&row.id===card.id))return old.apply(receiver,args);
 const cost=extraCardActionCost32611(h,card,unit);
 if(!Number.isSafeInteger(cost)||cost<1)return old.apply(receiver,args);
 const claim={cardId:card.id,cardUid:card.uid,cost};
 const cast=shadowCastFrame={game:g,hero:h,claim};
 const finish=out=>{
  if(findShadowCast(h,unit)===cast){
   if(remote()){waitingShadowCast=cast;mpScheduleState();}
   else if(wand.arm(g,h,claim,crypto.randomUUID()))render();
  }
  if(shadowCastFrame===cast)shadowCastFrame=null;
  return out;
 };
 try{
  const out=old.apply(receiver,args);
  if(out?.then)return out.then(finish,error=>{shadowCastFrame=null;throw error;});
  return finish(out);
 }catch(error){shadowCastFrame=null;throw error;}
}
window.ascWandSpellClaim1061=(h,cards)=>{
 const cast=findShadowCast(h,cards);
 if(!cast)return null;
 if(!ascRoomTurn33618.commitSpent(h,'shadow-step-spell:'+cast.claim.cardUid))return null;
 cast.sent=true;
 if(waitingShadowCast===cast)waitingShadowCast=null;
 return cast.claim;
};
async function chooseMovementEntry(h,entry){
 const choices={};
 if(entry.fog){
  const hidden=await askMechanic(h,'confirm',{title:'Foggy Meadow — Hidden Movement',message:'Choose the benefit of entering Foggy Meadow.',
   acceptLabel:'Gain Hidden',declineLabel:'Gain +1 Armor'});
  if(hidden===null)return null;
  choices.fog=hidden?'Hidden':'Armor';
 }
 if(entry.wildGrowth){
  const regrow=await askMechanic(h,'confirm',{title:'Wild Growth',message:`Give ${heroDisplayName(h)} Regenerating?`,
   acceptLabel:'Give Regenerating',declineLabel:'Skip Wild Growth'});
  if(regrow===null)return null;
  choices.wildGrowth=regrow;
 }
 return choices;
}
let firstForgeSaving1061=false;
function renderFirstForgeMasterCraft1061(){
 const rules=window.ascFirstForgeMasterCraft1061,game=G(),encounterPanel=document.querySelector('#encPanel');
 if(!rules||!game||!encounterPanel)return;
 const room=boundRoom()?mpRoom:null,socket=room?mpSocket:null,scope=rules.scope(game);
 const h=room?mpRole:rules.wearer(game),choice=rules.offer(game,h),waiting=rules.awaiting(game,pEnc);
 const existing=document.getElementById('firstForgeMasterCraftChoice1061');
 const resolve=document.getElementById('resolveEnc');
 if(resolve&&waiting)resolve.disabled=true;
 else if(resolve?.dataset.masterCraftHolding==='true'&&!boundRoom())resolve.disabled=false;
 if(resolve)resolve.dataset.masterCraftHolding=String(!!waiting);
 if(!choice&&!waiting){existing?.remove();return}
 let panel=existing;
 if(!panel){
  panel=document.createElement('div');
  panel.id='firstForgeMasterCraftChoice1061';panel.className='panel mechanicsActions';
  panel.setAttribute('role','group');panel.setAttribute('aria-label','Master’s Craft');
 }
 const parent=!encounterPanel.classList.contains('hidden')?encounterPanel:document.querySelector('#attack')?.parentElement;
 if(parent&&parent!==panel.parentElement)parent.appendChild(panel);
 const message=document.createElement('div');
 message.textContent=choice?`Relic of the First Forge — Master’s Craft for ${ENCS.find(card=>card.id===choice.encounterId)?.name||choice.encounterId}`:
  `Waiting for ${heroDisplayName(waiting.hero)} to choose Master’s Craft.`;
 panel.replaceChildren(message);
 if(!choice)return;
 for(const option of rules.options){
  const button=document.createElement('button');
  button.type='button';button.textContent=option.label;button.title=option.description;
  button.dataset.firstForgeCraftMode=option.id;
  button.disabled=firstForgeSaving1061||boundRoom()&&!roomReady();
  button.onclick=async()=>{
   const current=rules.offer(G(),h);
   if(firstForgeSaving1061||!current||current.serial!==choice.serial||current.encounterId!==choice.encounterId||
      rules.scope(G())!==scope||(room?mpRoom!==room||mpSocket!==socket||h!==mpRole:boundRoom()||G()!==game))return;
   firstForgeSaving1061=true;renderFirstForgeMasterCraft1061();
   try{
    if(room){
     if(!roomReady())return;
     const ack=await rpc('MECHANICS_COMMAND',rules.choiceOp,{hero:h,encounterSerial33621:choice.serial,encounterId:choice.encounterId,mode:option.id});
     if(ack.error)log(ack.error);
    }else{
     const selected=rules.choose(G(),h,pEnc,option.id);
     if(selected.error)log(selected.error);
     else{log(`Master’s Craft: ${heroDisplayName(h)} chooses ${option.label}.`);mpScheduleState()}
    }
   }finally{firstForgeSaving1061=false;render()}
  };
  panel.appendChild(button);
 }
}
let weaponMoveInFlight1061=false;
function renderWeaponMove1061(h,add,panel,{rules,label,selector}){
 const offer=rules?.offer(g,h);
 if(!offer||!canAct(h)||weaponMoveInFlight1061||pLoc||pSearch||pEnc||
    window.ascHealingSummonsRules33627?.hasPending(g,h)||window.ascPartyResourceExtras1058?.pending(g))return;
 const select=async tileKey=>{
  if(weaponMoveInFlight1061||!canAct(h)||pLoc||pSearch||pEnc)return;
  const scope=mechanicChoiceScope(h),hosted=remote(),room=hosted?mpRoom:null,socket=hosted?mpSocket:null,game=G();
  weaponMoveInFlight1061=true;
  renderControls();
  try{
   const choices=tileKey===null?{}:await chooseMovementEntry(h,window.ascQuickStrike1061.entryOptions(g,h,tileKey));
   const current=rules.offer(g,h);
   const eventId=offer.eventId??offer.secondEventId;
   if(!choices||!canAct(h)||mechanicChoiceScope(h)!==scope||(current?.eventId??current?.secondEventId)!==eventId||current.steps!==offer.steps||
      (hosted?mpRoom!==room||mpSocket!==socket:G()!==game)||pLoc||pSearch||pEnc)return;
   const result=await command(rules.op,{eventId,step:offer.steps,tileKey,choices},h);
   if(!result?.enemyEntries1074?.length||(hosted?mpRoom!==room||mpSocket!==socket:G()!==game))return;
   await window.ascHealingSummons33627?.resolvePassives(h);
   await window.ascHealingSummons33627?.processEntry(g.healingEntries33627?.[h]);
  }finally{weaponMoveInFlight1061=false;render();mpScheduleState()}
 };
 for(const move of rules.moves(g,h)){
  add(`${label} → ${move.name} · ${actionCostLabel(move.cost)}`,()=>select(move.tileKey));
  panel.lastElementChild.dataset[selector]=move.tileKey;
 }
 add(`Finish ${label}`,()=>select(null));
 panel.lastElementChild.dataset[selector]='finish';
}
let cardTwinInFlight1061=false;
function localLyraCardTwin1061(hero,rules,offer){
 const game=G(),target=rules.cardTarget(game,hero),world=window.ascEnemyWorld1074,runtime=window.ascEnemyRuntime1074;
 if(!target||!runtime?.handles(target.en)||window.ascStatusRules33627.actionError(window.ascStatusRules33627.body(game,hero)))
  return fail('The surviving Enemy is no longer available for Twin Strike.');
 const eventId=rules.cardRoute(hero,offer.cardId).eventPrefix+offer.eventId;
 const attack={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,ranged:false,
  damageType:window.ascEnemyHeroAttack1074.basicDamageType(game,hero),equipmentCard1061:'BASIC-EQ',eventId};
 const redirect=world.A.redirectTarget(world.context(game,target.en),attack).redirectUid;
 if(redirect&&world.find(game,redirect,false)?.en!==target.en)return fail('Twin Strike must hit the same Enemy.');
 const amount=rules.cardAttackAmount(game,hero,target,attack,offer);
 window.clearHiddenOnAttack?.(hero);
 const damage=runtime.damage(target.en,amount,attack);
 if(damage===null)return fail('Twin Strike could not resolve its Attack.');
 const exposed=rules.consumeTwinStrikeExposed(offer,target.en);
 rules.completeCard(game,hero,offer,eventId);
 log(`Twinfang Blades — Twin Strike: ${target.en.name} suffers ${damage} Damage.`);
 if(exposed)window.shadowSignalDefeatDraw?.(hero,true,target.en.hp<=0);
 if(target.en.hp<=0){
  (window.recordKill32521||window.creditKill3259)?.(hero,target.en,'Twin Strike');
  target.t.enemies=target.t.enemies.filter(enemy=>enemy!==target.en);
  window.q001AfterEnemyDefeat?.();
 }
 return {cost:0,damage};
}
function renderCardTwinStrike1061(h,add,panel){
 const rules=window.ascTwinfangFlurry1061,hosted=remote(),game=G();
 const offer=(!boundRoom()||hosted)&&rules?.cardOffer(game,h);
 const route=offer&&rules.cardRoute(h,offer.cardId);
 if(!route||!canAct(h)||cardTwinInFlight1061||pLoc||pSearch||pEnc||window.ascPartyResourceExtras1058?.pending(game))return;
 const target=rules.cardTarget(game,h),room=mpRoom,socket=mpSocket;
 const choose=async accept=>{
  if(cardTwinInFlight1061||!canAct(h)||remote()!==hosted||
     (hosted?mpRoom!==room||mpSocket!==socket:G()!==game)||pLoc||pSearch||pEnc)return;
  const current=rules.cardOffer(G(),h);
  if(current?.receiptId!==offer.receiptId||current.eventId!==offer.eventId||current.enemyId!==offer.enemyId||current.cardId!==offer.cardId||
     accept&&!rules.cardTarget(G(),h))return;
  const {receiptId,eventId,enemyId}=current;
  cardTwinInFlight1061=true;
  renderControls();
  try{
   if(!hosted)return accept?localLyraCardTwin1061(h,rules,current):rules.declineCard(game,h,{id:crypto.randomUUID(),receiptId,eventId});
   const outcome=accept?await rpc('COMBAT_COMMAND','',{changes:[],weaponAttack33621:{[route.accept]:{receiptId,eventId,enemyId}}}):
    await command(route.decline,{receiptId,eventId},h);
   if(accept&&outcome?.error&&mpRoom===room&&mpSocket===socket){log(outcome.error);mpSend('REQUEST_STATE',{});}
  }finally{cardTwinInFlight1061=false;render();}
 };
 if(target){
  add(`Twin Strike → ${target.en.name} · 0 Actions`,()=>choose(true));
  panel.lastElementChild.dataset.twinfangPrecision='accept';
 }
 add('Decline Twin Strike',()=>choose(false));
 panel.lastElementChild.dataset.twinfangPrecision='decline';
}
function renderControls(){
 const attack=document.querySelector('#attack');if(!attack||!G())return;let panel=document.querySelector('#mechanicsActions33621');if(!panel){panel=document.createElement('div');panel.id='mechanicsActions33621';panel.className='mechanicsActions';attack.parentElement.appendChild(panel)}panel.replaceChildren();
 renderFirstForgeMasterCraft1061();
 const h=controlledHero(),add=(label,fn,allowPending=false,allowRapid=false)=>{const b=document.createElement('button');b.textContent=label;b.disabled=!canAct(h)||(!allowPending&&!!(pLoc||pSearch||pEnc))||!!(S(h).rapidPendingId&&!allowRapid);b.onclick=()=>Promise.resolve(fn()).catch(e=>fail(e.message));panel.appendChild(b)};
 const forge=window.ascFirstForgeMasterCraft1061,swift=forge?.swiftTurn(g,h);
 if(swift)for(const move of forge.moves(g,h)){
  add(`Swift Craft → ${move.name} · ${actionCostLabel(move.cost)}`,async()=>{
   if(!canAct(h)||requests.size||pLoc||pSearch||pEnc)return {cancelled:true};
   const choices=await chooseMovementEntry(h,window.ascQuickStrike1061.entryOptions(g,h,move.tileKey));
   if(!choices||!canAct(h)||pLoc||pSearch||pEnc)return {cancelled:true};
   const args={...swift,tileKey:move.tileKey,choices};
   const hosted=remote(),room=hosted?mpRoom:null,socket=hosted?mpSocket:null,game=G();
   const result=hosted?await command(forge.moveOp,args,h):forge.move(game,h,args,{log,random:Math.random});
   if(result.error)return hosted?result:fail(result.error);
   if(hosted&&(mpRoom!==room||mpSocket!==socket||h!==mpRole)||!hosted&&G()!==game)return result;
   const [entry]=result.enemyEntries1074;
   if(!hosted){
    const [x,y]=entry.fromKey.split(',').map(Number),[tx,ty]=entry.toKey.split(',').map(Number);
    if(h==='Kael')window.ascKaelPerfectSequence1061?.recordLocal(g,h,'Move');
    window.ascPartyResourceEntry1058?.(h,{x,y},{x:tx,y:ty});
   }
   await window.ascHealingSummons33627?.resolvePassives(h);
   await window.ascHealingSummons33627?.processEntry(g.healingEntries33627?.[h]);
   render();mpScheduleState();
   return result;
  });
  panel.lastElementChild.dataset.swiftCraft=move.tileKey;
 }
 const quick=window.ascQuickStrike1061,offer=quick?.offer(g,h),moves=offer?quick.moves(g,h):[];
 if(moves.length){
  const chooseQuickStrike=async(tileKey)=>{
   const choices=tileKey===null?{}:await chooseMovementEntry(h,quick.entryOptions(g,h,tileKey));
   if(!choices)return {cancelled:true};
   const result=await command('QUICK_STRIKE_1061',{enemyId:offer.enemyId,tileKey,decline:tileKey===null,choices},h);
   if(result?.enemyEntries1074?.length){await window.ascHealingSummons33627?.resolvePassives(h);await window.ascHealingSummons33627?.processEntry(g.healingEntries33627?.[h]);}
   return result;
  };
  for(const move of moves){
   add(`Quick Strike → ${move.name} · ${move.cost} Action${move.cost===1?'':'s'}`,()=>chooseQuickStrike(move.tileKey));
   panel.lastElementChild.dataset.quickStrike=move.tileKey;
  }
  add('Decline Quick Strike',()=>chooseQuickStrike(null));
  panel.lastElementChild.dataset.quickStrike='decline';
 }
 renderWeaponMove1061(h,add,panel,{rules:window.ascShadowfangFadeAway1061,label:'Fade Away',selector:'fadeAway'});
 renderCardTwinStrike1061(h,add,panel);
 renderWeaponMove1061(h,add,panel,{rules:window.ascTwinfangFlurry1061,label:'Flurry',selector:'flurry'});
 const wand=window.ascWandShadows1061,shadow=wand?.offer(g,h);
 if(shadow){
  const chooseShadow=async tileKey=>{
   const choices=tileKey===null?{}:await chooseMovementEntry(h,quick.entryOptions(g,h,tileKey));
   if(!choices)return {cancelled:true};
   const result=await command('SHADOW_STEP_1061',{offerId:shadow.id,tileKey,choices},h);
   if(result?.enemyEntries1074?.length){await window.ascHealingSummons33627?.resolvePassives(h);await window.ascHealingSummons33627?.processEntry(g.healingEntries33627?.[h]);}
  };
  for(const move of wand.moves(g,h)){
   add(`Shadow Step → ${move.name}`,()=>chooseShadow(move.tileKey));
   panel.lastElementChild.dataset.shadowStep=move.tileKey;
  }
  add('Decline Shadow Step',()=>chooseShadow(null));
  panel.lastElementChild.dataset.shadowStep='decline';
 }
 if(heroHasCondition(h,'Knocked Down'))add('Stand · 1 Action',()=>command('STAND',{},h));
 if(!G().campaign?.downtime||!window.ascMasterworksDowntimeCapability1061?.enabled(G()))add('Rest · 2 Actions',()=>window.restHero33621(h));
 if(h==='Mordren'){const q=boneOptions1059(h),b=document.createElement('button');b.id='commandBoneServant1059';b.textContent='Command Bone Servant · 1 Action';b.disabled=!!q.error;b.title=q.error||'Once per Round: one Servant within 2 connections moves or deals 1 direct damage.';b.onclick=()=>Promise.resolve(commandBone1059()).catch(e=>fail(e.message));panel.appendChild(b);}
 if(R.restriction(R.tile(g,h)))add('Unlock · 1 Action',()=>command('UNLOCK'));
 if(R.tile(g,h)?.interaction&&!R.tile(g,h).interactionResolved33621&&!R.restriction(R.tile(g,h)))add('Interact · 1 Action',()=>command('INTERACT'));
 if(owned(h,'LT026')&&R.restriction(R.tile(g,h)))add('Use Lockpick Set',()=>command('LOCKPICK',{},h));
 if(S(h).rapidPendingId){
  const volley=S(h).rapidVolley1061;
  if(volley?.shots===0){
   const target=enemiesInWeaponRange(h).find(row=>row.en.roomEnemyId3301===volley.firstTarget);
   if(target)add(`Retry Rapid Fire → ${target.en.name}`,()=>window.rapidFire33621(h),false,true);
  }else if(volley?.shots===1)add('Resume Rapid Fire',()=>window.rapidFire33621(h),false,true);
  add('Finish Rapid Fire',()=>command('FINISH_RAPID'),false,true);
 }
 if(eq(h,'EQ055')){add('Rapid Fire · 1 Action',()=>window.rapidFire33621(h));add('Reload · 1 Action',()=>command('RELOAD',{},h))}
 const crossbow=window.ascEnemyHeroAttack1074;
 const reloadableCrossbow=crossbow?.reloadableCrossbow(g,h);
 if(crossbow?.arcaneBallistaExhausted(g,h)){
  const exhausted=document.createElement('div');exhausted.className='muted';
  exhausted.textContent=crossbow.arcaneBallistaError;panel.appendChild(exhausted);
 }
 if(reloadableCrossbow){
  const heavy=reloadableCrossbow.id==='EQ054';
  if(crossbow.crossbowUnloaded(g,h))add(`Reload ${reloadableCrossbow.name} · 1 Action`,()=>command(heavy?'RELOAD_HEAVY_CROSSBOW_1061':'RELOAD_EXPLOSIVE_CROSSBOW_1061',{},h));
  else if(!heavy)add('Explosive Bolt · 1 Action',()=>window.ascEnemyRuntime1074?.fireExplosiveBolt());
 }
 if(eq(h,'EQ068')){if(needsWorldheartStance(h))add('Choose Worldheart Stance',()=>chooseWorldheartStance(h),true);add('Worldheart’s Gift',refreshWorldheart,true)}
 if(eq(h,'EQ103')&&pEnc?.severityMode==='rolled'&&!pEnc.ancientWisdom1061&&(!pEnc.truePaths33621||pEnc.truePaths33621.chosen===null))add(pEnc.truePaths33621?'Choose True Paths Roll':'True Paths · Reroll',truePaths,true);
 if(R.orbAvailable(g,h))add('End turn / Orb of Ages',()=>window.extraTurn33621(h));
 globalThis.ascBlightPatch33624?.render?.();
}
function install(){
 if(!window.ascHeroRuntime3362||!window.ascHeroCardParity33611||!window.equipmentGrantedAttack33621){setTimeout(install,10);return}
 const whisper=equipmentById('EQ044');if(whisper)whisper.ability1='Invisible Death — the first Attack each encounter gains +2 Attack (automatic-hit combat).';
 const repeating=equipmentById('EQ055');if(repeating){repeating.ability1='Rapid Fire — 1 Action: make up to two Weapon Attacks, each dealing -1 Damage.';repeating.ability2='Magazine — a full magazine holds three Rapid Fire uses (six shots). Reload costs 1 Action.'}
 window.commandBoneServant1059=commandBone1059;
 window.restHero33621=restHero1061;window.rapidFire33621=rapidFire;window.extraTurn33621=(h=controlledHero())=>remote()?command('EXTRA_TURN',{},h):localExtra(h,'LT150');
 window.craftingMaterialPlan33621=craftPlan;window.consumeCraftingCrystal33621=h=>R.consume(g,h,'LT159');window.heroMayMoveFree33621=freeMoveAllowed;
 window.ascMechanics33621={commandPending:()=>requests.size>0,extraTurnAwaitingReaction1061,command,choose:(hero,options)=>askMechanic(hero,'choose',options),useLightingLoot,placeEntryLoot,useWhetstone,useWorldrootSeed,useSaintIcon,useWorldTreeHeart,useOwlbearFletching,useGoblinbaneOil,useWargHunterSalve,attackMods,afterAttack,freeMoveAllowed,localPendingExtra,truePaths,needsWorldheartStance,prepareWorldheartAttack,refreshWorldheart,craftPlan,rapidFire,render:renderControls,rules:R};
 const search0=window.search;window.search=function(){if(R.restriction(R.tile(g,controlledHero())))return fail('Unlock this Location or use a Lockpick Set before Searching.');return search0.apply(this,arguments)};
 const use=window.useConsumable;
 window.useConsumable=function(h,key){
  const row=heroInventory(h).find(r=>r.key===key);
  if(['LT001','LT002','LT003'].includes(row?.id))return useHealingPotion1082(h,key);
  if(['LT007','LT010','LT029'].includes(row?.id))return useRecoveryConsumable(h,key);
  if(['LT023','LT024'].includes(row?.id))return useLightingLoot(h,key);
  if(['LT021','LT022'].includes(row?.id))return placeEntryLoot(h,key,row.id);
  if(row?.id==='LT193')return useGoblinbaneOil(h,key);
  if(row?.id==='LT194')return useWargHunterSalve(h,key);
  if(row?.id==='LT192')return useOwlbearFletching(h,key);
  if(row?.id==='LT028')return useWhetstone(h,key);
  if(['LT017','LT018'].includes(row?.id))return useDamageConsumable1089(h,key,row.id);
 if(row?.id==='LT019'&&!boundRoom())return useDamageConsumable1089(h,key,row.id);
  if(boundRoom()&&window.ascRoomTurn33618?.state()?.damageConsumables1089===true&&['LT016','LT019','LT020'].includes(row?.id))return useDamageConsumable1089(h,key,row.id);
  if(row?.id==='LT015')return command('SMOKE_BOMB_1061',{itemKey:key},h).then(result=>{if(!result?.error)renderInventory();return result});
  if(row?.id==='LT025')return useRope1061(h,key);
  if(row?.id==='LT009')return command('FOCUS_TONIC',{},h).then(async result=>{if(!result?.error)await window.ascHealingSummons33627?.resolvePassives(h);return result});
  if(row?.id==='LT011')return command('STAMINA_DRAUGHT',{itemKey:key},h);
  if(row?.id==='LT012')return window.restHero33621(h);
  if(row?.id==='LT026')return command('LOCKPICK',{},h);
  return use.apply(this,arguments);
 };
 const heal=window.healHeroBy;window.healHeroBy=function(h,n,label){const healer=G()?.equipmentLootActingHero33612||controlledHero();if(n>0&&eq(healer,'EQ068')&&S(healer).stanceEncounter===R.encounter(g)&&S(healer).stance==='Life')n+=2;return heal.call(this,h,n,label)};
 const draw=window.startEncounter;
 window.startEncounter=function(source){
  const local=!remote(),game=G(),pending=pEnc;
  if(local&&window.ascEncounterDeckRules33624?.suppressesOrdinaryTravel?.(game,source))return false;
  let spentBlade;
  if(local){
   globalThis.ascStatusRules33627?.migrateAncientScales1061(game);
   globalThis.ascStatusRules33627?.migrateBladeResolve1061?.(game);
   if(game.bladeResolve1061?.encounter===R.encounter(game))spentBlade=game.bladeResolve1061;
   R.state(game).encounterSerial=Number(R.state(game).encounterSerial||0)+1;
  }
  const result=draw.apply(this,arguments);
  // A suppressed or empty draw must not refresh the Blade.
  if(spentBlade&&G()===game&&pEnc===pending)spentBlade.encounter=R.encounter(game);
  for(const hero of partyHeroes())if(eq(hero,'EQ068')){delete S(hero).stanceEncounter;delete S(hero).giftEncounter}
  return result;
 };
 const resolveEncounter=window.resolveEnc;
 window.resolveEnc=async function(){
  const rules=window.ascFirstForgeMasterCraft1061,game=G(),pending=pEnc;
  if(rules?.awaiting(game,pending))return {pending:true};
  if(boundRoom()||!rules?.opening(game,pending))return resolveEncounter.apply(this,arguments);
  const oldToken=game.activeEncounter320?.token;
  const result=await resolveEncounter.apply(this,arguments);
  if(G()===game&&pEnc!==pending&&!result?.error&&!result?.cancelled){
   const active=game.activeEncounter320;
   const token=active?.id===pending.card.id&&active.token!==oldToken?active.token:null;
   rules.finish(game,pending,token);render();mpScheduleState();
  }
  return result;
 };
 for(const name of ['attack','playHandCard','playLyraCard','playSeraphineCard','playExtraCard','heroBasicAttackFor']){const old=window[name];if(typeof old!=='function')continue;window[name]=function(){const out=old.apply(this,arguments);if(out&&typeof out.then==='function')return out.then(r=>{if(!remote())localPendingExtra(controlledHero());return r});if(!remote())localPendingExtra(controlledHero());return out}}
 let legacyDepth=0;
 for(const [name,h,bonusIndex]of [['aldricCardAttack','Aldric',null],['lyraAttackEnemy','Lyra',2],['seraphineAttackEnemy','Seraphine',2],['playCard','Aldric',null]]){
  const old=window[name];if(typeof old!=='function')continue;window[name]=function(){
   if(legacyDepth)return old.apply(this,arguments);const args=[...arguments],en=name==='playCard'?args[1]:args[0],ref=en&&findE(en);if(!ref||en.hp<=0)return old.apply(this,arguments);
   if(name==='playCard'&&(g.phase!=='Hero Phase'||g.actions<(args[2]?.cost??1)||!livingEnemies(cur()).includes(en)))return old.apply(this,arguments);
   const label=name==='playCard'?args[0]:args[1],row=WORKBOOK_DATABASE['Hero Deck Cards'].find(c=>c.Name===label),card={id:row?.['Card ID']||'BASIC',name:label||'Basic Attack',traits:row?.Traits||'',rules:row?.['Rules Text']||'',category:'Attack'},q={en,t:ref.t};
   const preserveConcealment=name==='lyraAttackEnemy'&&args[3]?.roomStrike&&
    !!globalThis.ascHealingSummonsRules33627?.lyraStrikeFollowUp1061(args[3].card?.id);
   const sharedAttackValue=name==='lyraAttackEnemy'&&
    (args[3]?.glaiveBackstab===true||args[3]?.twinfangRoute?.cardId==='H002-002');
   const mods=attackMods(h,card,q,{preserveConcealment,sharedAttackValue}),before=en.hp,base=window.aldricBaseAttackValue;
   if(bonusIndex!==null)args[bonusIndex]=Number(args[bonusIndex]||0)+mods.bonus;else window.aldricBaseAttackValue=function(){return base.apply(this,arguments)+mods.bonus};
   legacyDepth++;let out;try{out=old.apply(this,args)}finally{legacyDepth--;if(bonusIndex===null)window.aldricBaseAttackValue=base}
   if(mods.post&&en.hp>0){en.hp=Math.max(0,en.hp-mods.post);if(!en.hp){q.t.enemies=q.t.enemies.filter(e=>e!==en);recordKill32521?.(h,en,'Weapon damage');q001AfterEnemyDefeat?.()}}
   afterAttack(h,card,q,Math.max(0,before-en.hp),en.hp<=0,mods.nightEncounter);return out;
  };
 }
 const end=window.endTurn;window.endTurn=function(){if(!boundRoom()&&g?.extraTurns33621)g.extraTurns33621.active={};return end.apply(this,arguments)};
 const schedule0=window.mpScheduleState;window.mpScheduleState=function(){if(window.ascApplyingRoom33621)return;return schedule0.apply(this,arguments)};
 const before=window.mpHandleMessage;window.mpHandleMessage=function(m){
  if(window.ascPhaseSync33625?.suppress?.(m))return;
  if(m?.room===mpRoom&&(/^(MECHANICS|EXPLORATION)_COMMAND_(ACK|REJECTED)$/.test(m.type)||
    requests.has(m.data?.id)&&/^COMBAT_COMMAND_(ACK|REJECTED)$/.test(m.type))){const out=before.apply(this,arguments);const resolve=requests.get(m.data?.id);if(resolve){requests.delete(m.data.id);if(m.type==='MECHANICS_COMMAND_ACK')window.ascActionGuard33621?.reconcileServer(controlledHero());resolve(m.type.endsWith('REJECTED')?{error:m.data.reason,code:m.data.code,resourceSeq:m.data.resourceSeq}:m.data)}return out}
  let out;const snapshot=m?.room===mpRoom&&['ROOM_STATE','STATE','STATE_REJECTED','ADVENTURE_START','ADVENTURE_RESUME','ROUND_RESOLVE_ACK'].includes(m.type);if(snapshot){window.ascApplyingRoom33621=true;try{out=before.apply(this,arguments)}finally{window.ascCombat33621?.rebase('authoritative-snapshot');window.ascHeroLedger33621?.rebase('authoritative-snapshot');window.ascResourceLedger33621?.rebase();window.ascApplyingRoom33621=false}}else out=before.apply(this,arguments);if(m?.room===mpRoom&&m.type==='RESOURCE_STATE'&&g){if(m.data?.resources?.mechanics33621)g.mechanics33621=structuredClone(m.data.resources.mechanics33621);if(m.data?.resources?.extraTurns33621)g.extraTurns33621=structuredClone(m.data.resources.extraTurns33621);renderControls()}return out;
 };
 const spellCard=window.playExtraCard;
 if(typeof spellCard==='function')window.playExtraCard=function(...args){return beginShadowSpellCast(spellCard,this,args)};
 const render0=window.render;window.render=function(){const r=render0.apply(this,arguments);renderControls();return r};
 renderControls();
 // Load the small v10.58 party-resource HUD after the existing controls are installed.
 // No index.html or parallel source copies are needed.
 if(!document.getElementById('partyResourcesScript1058')){
  const script=document.createElement('script');script.id='partyResourcesScript1058';
  script.src='/party-resources-runtime-v1058.js';script.async=true;
  document.head.appendChild(script);
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(install,90));else setTimeout(install,90);
})();
