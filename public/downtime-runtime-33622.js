// Downtime choices and their rewards are one room transaction, independent of Hero turns.
(()=>{
'use strict';
const requests=new Map();
const selections=new Map();
const stripChoicesInFlight=new Set();
let sequence=0,roomKey='',lastSequence=-1,installed=false,receiveBefore=null,forgeVisit=null;
const G=()=>typeof g==='undefined'?null:g;
const R=()=>window.ascDowntimeRules33622;
const downtimeRecipe=recipe=>R()?.ordinaryEquipmentRarity?.(recipe?.resultId)||
 R()?.isRunicEquipmentUpgrade?.(recipe?.id)||R()?.ironwoodOption?.(recipe?.id)||R()?.isStockRefinement?.(recipe?.id)||
 ['CR015','CR052','CR101','CR156','CR168','CR169','CR174','CR175','CR176','CR177','CR179','CR199','CR201'].includes(recipe?.id)||
 ['Arcane Forge','Legendary Forge','Sacred Forge','Master Workbench','Arcane Alchemy Lab',"Enchanter's Loom"].includes(recipe?.tool);
const preparation=()=>window.ascMasterworksDowntime1061;
const research=()=>window.ascMasterworksResearch1061;
const salvage=()=>window.ascMasterworksSalvage1061;
const forge=()=>window.ascMasterworksForge1061;
const preparationEnabled=()=>window.ascMasterworksDowntimeCapability1061?.enabled(G())===true&&!!preparation()&&!!research();
const villageServicesEnabled=()=>window.ascMasterworksDowntimeCapability1061?.enabled(G())===true&&!!preparation()?.villageServiceState;
const preparationNames={DT01:'Reconnaissance',DT04:'Blueprint Research',DT05:'Gathering',DT09:'Salvaging'};
const scopedOperations=['PREPARATION','EPITAPH','STASH_ALLOCATE','CLERIC_RESURRECTION_1061','VILLAGE_SERVICES','MASTERWORKS_INSTALL','MASTERWORKS_STRIP','QUEST_BOARD_TURN_IN_1061','BUY_NIGHT_MARKET_LOOT_1061'];
const clone=value=>JSON.parse(JSON.stringify(value));
// mpMode defaults to 'remote' even in a new solo adventure. A room is the
// session discriminator: explicit disconnect clears it, unexpected socket close
// retains it, so a disconnected remote player cannot fall back to local rewards.
const currentRoom=()=>typeof mpRoom==='undefined'?'':String(mpRoom||'');
const remoteMode=()=>typeof mpMode!=='undefined'&&mpMode==='remote'&&!!currentRoom();
const connected=()=>remoteMode()&&typeof mpConnected==='function'&&mpConnected()&&!!mpJoinReady&&typeof mpSocket!=='undefined'&&mpSocket?.readyState===1;
const forgeVisitSites={'Arcane Forge':'L089','Legendary Forge':'L089','Sacred Forge':'L107','Master Workbench':'L088'};
const forgeVisitKey=(hero,tool)=>JSON.stringify([currentRoom(),G()?.campaign?.instanceId32537,R().token(G()),hero,tool]);
function craftVisitTool(hero){
 if(forgeVisit===null)return null;
 return Object.keys(forgeVisitSites).find(tool=>forgeVisit===forgeVisitKey(hero,tool)&&
  R()?.availableTool?.(G(),hero,tool,forgeVisitSites[tool]))||null;
}
function craftSite(hero,tool){
 const selected=craftVisitTool(hero);
 return selected&&(!tool||selected===tool)?forgeVisitSites[selected]:null;
}
function toggleForgeVisit(hero,tool){
 const site=forgeVisitSites[tool];
 if(!site||!R()?.availableTool?.(G(),hero,tool,site)||typeof mpCanControl==='function'&&!mpCanControl(hero))return;
 forgeVisit=craftVisitTool(hero)===tool?null:forgeVisitKey(hero,tool);
 redraw();
}
const inventoryPending=state=>!!(state?.inFlight||state?.queued);
const name=hero=>typeof heroDisplayName==='function'?heroDisplayName(hero):hero;
function notice(title,message){if(typeof showLootNotice==='function')showLootNotice(title,message)}
function fail(message){notice('Downtime activity unavailable',message);return {error:message}}
function redraw(){
 if(typeof renderInventory==='function')renderInventory();
 if(typeof renderDowntimeActivities3252==='function')renderDowntimeActivities3252();
 if(typeof render==='function')render();
}
function finish(entry,result,announceResult=true){
 if(!requests.has(entry.id))return;
 requests.delete(entry.id);clearTimeout(entry.timer);
 if(announceResult){if(result?.error)fail(result.error);else announce(entry.hero,entry.type,entry.profession,result)}
 entry.resolve(result);redraw();
}
function resetRoom(){
 const next=remoteMode()?currentRoom():'';
 if(next===roomKey)return;
 roomKey=next;lastSequence=-1;selections.clear();forgeVisit=null;
 for(const entry of [...requests.values()])finish(entry,{error:'The active game changed.'},false);
}
function announce(hero,type,profession,result={}){
 const row=result.activity||result.row||result;
 if(type==='Work'){
  if(typeof log==='function')log(`DOWNTIME: ${hero} works in Stonebrook and earns 25 Gold.`);
  notice(`${name(hero)} worked`,'Party gains 25 Gold.');
 }else if(type==='Gather'){
  const gained=(row.gained||result.gained||[]).map(value=>typeof value==='string'?value:value.name||value.id);
  if(typeof log==='function')log(`DOWNTIME: ${hero} gathers for ${profession} and gains ${gained.join(' + ')}.`);
  notice(`${name(hero)} gathered materials`,gained.join(' · '));
 }else if(type==='Research'){
  if(typeof log==='function')log(`DOWNTIME: ${hero} researches ${profession}. Next ${profession} craft receives up to 25 Gold discount.`);
  notice(`${name(hero)} researched ${profession}`,`Next ${profession} craft: up to 25 Gold discount.`);
 }else if(type==='DT05'){
  const material=window.ascMerchantTerrainRules33627?.definition(result.materialId,'loot')?.name||result.materialId;
  const message=`Gained ${result.quantity} × ${material}.`;
  if(typeof log==='function')log(`DOWNTIME: ${hero} gathers. ${message}`);
  notice(`${name(hero)} gathered materials`,message);
 }else if(type==='DT04'){
  const recipe=window.ascMasterworksCatalog1061?.recipes.find(row=>row.id===result.recipeId)?.name||result.blueprintId;
  if(typeof log==='function')log(`DOWNTIME: ${hero} spends 1 Lore to learn ${recipe}.`);
  notice('Blueprint learned',recipe);
 }else if(type==='DT09'){
  const message=`Salvaged ${result.itemName||result.itemId}. Recovered ${result.quantity} × ${result.materialName||result.materialId}.`;
  if(typeof log==='function')log(`DOWNTIME: ${hero} ${message}`);
  notice('Item salvaged',message);
 }else if(type==='StonebrookRecovery'){
  const removed=result.removedConditions||[];
  const message=result.service==='recover'?(`Recovered ${result.healed} Health.`+(removed.length?` Removed ${removed.join(', ')}.`:'')):`Removed ${removed.join(', ')}.`;
  notice('Stonebrook Village Services',message);
 }else if(type==='NightMarket'){
  const message=`${name(hero)} buys ${result.name} for ${result.price} Party Gold.`;
  if(typeof log==='function')log(`Night Market: ${message}`);
  notice('Night Market purchase complete',message);
 }else if(preparation()?.questBoardItems&&Object.hasOwn(preparation().questBoardItems,type)){
  const item=preparation().questBoardItems[type];
  if(typeof log==='function')log(`Stonebrook Quest Board: ${name(hero)} turns in one ${item.name}. +1 General Reputation.`);
 }else if(type==='Craft'){
  if(typeof log==='function')log(`DOWNTIME: ${hero} chooses Craft. Downtime crafting is enabled for this Hero.`);
  notice(`${name(hero)} chose Craft`,'Crafting is enabled for this Downtime. Profession progress still comes only from successful crafts.');
 }else if(type==='CraftRecipe'){
  const resultName=result.resultName||result.recipeId||'item';
  if(result.strongboxLootId){
   const loot=typeof lootById==='function'?lootById(result.strongboxLootId):null,itemName=loot?.name||result.strongboxLootId;
   if(typeof log==='function')log(`CRAFTING: ${hero} repairs the Merchant Strongbox and gains ${itemName}.`);
   notice('Merchant Strongbox repaired',`${name(hero)} gained ${itemName}.`);
   return;
  }
  if(typeof log==='function')log(`CRAFTING: ${hero} crafts ${result.recipeId} — ${resultName} during Campaign Downtime${result.goldSpent?` · Spent ${result.goldSpent} Gold`:''}${result.researchDiscount?` · Research saves ${result.researchDiscount} Gold`:''}.`);
  notice(`${name(hero)} crafted ${resultName}`,`${result.profession||'Crafting'}${result.goldSpent?` · Spent ${result.goldSpent} Gold`:''}${result.researchDiscount?` · Research saves ${result.researchDiscount} Gold`:''}`);
 }else if(type==='MasterworksInstall'){
  const recipe=window.ascMasterworksCatalog1061.recipes.find(row=>row.id===result.recipeId);
  const item=window.equipmentById?.(result.receipt.itemId)?.name||result.receipt.itemId;
  notice(`${recipe.name} installed`,`${item} now carries ${recipe.name}.`);
 }else if(type==='MasterworksStrip'){
  notice('Enhancement removed','The equipment is intact. The enhancement was destroyed.');
 }
}
function applyCanonical(packet){
 const game=G(),state=packet?.downtime,resource=packet?.resource;
 if(!game||!state)return false;
 const incoming=Number(resource?.seq);
 const resourceSequence=Number(window.ascendance3312?.().resourceSeq??-1);
 if(!Number.isInteger(incoming)||incoming<Math.max(lastSequence,resourceSequence))return false;
 lastSequence=incoming;
 const applyingBefore=window.ascApplyingRoom33621;
 window.ascApplyingRoom33621=true;
 try{
  game.campaign=game.campaign||{};
  game.campaign.downtimeActivityToken3252=String(state.token||'');
  game.campaign.downtimeActivities3252=clone(state.activities||{});
  game.campaign.researchPrep3252=clone(state.research||{});
  if(state.craftFlags!==undefined)game.campaign.professionCraftedThisDowntime3280=clone(state.craftFlags);
  if(state.craftedSpecials!==undefined)game.craftedSpecials=clone(state.craftedSpecials);
  if(state.mastery!==undefined)game.campaign.professionMastery3280=clone(state.mastery);
  if(state.repPerks!==undefined)game.campaign.repPerks3360=clone(state.repPerks);
  if(state.preparation!==undefined&&preparation())game.campaign[preparation().preparationKey]=clone(state.preparation);
  if(Array.isArray(state.knownBlueprints))game.campaign.knownBlueprints=clone(state.knownBlueprints);
  if(forge()&&Object.hasOwn(state,'forge')){
   if(state.forge)game.campaign[forge().field]=clone(state.forge);
   else delete game.campaign[forge().field];
  }
  if(resource?.resources)receiveBefore.call(window,{type:'RESOURCE_STATE',room:currentRoom(),from:'SERVER',data:resource});
  window.ascResourceLedger33621?.rebase?.();
 }finally{window.ascApplyingRoom33621=applyingBefore}
 return true;
}
function preparationResult(state,entry){
 const prep=state?.preparation;
 if(prep?.token!==entry.token)return null;
 // Salvage locators carry a specific copy and resource revision. Only the
 // persisted command receipt can prove that exact locator was accepted.
 if(entry.type==='DT09')return null;
 return prep.receipts?.find(({hero,activity,details})=>hero===entry.hero&&activity===entry.type&&(activity==='DT05'
  ?details?.sourceId===entry.sourceId&&details?.materialId===entry.materialId&&details?.quantity===entry.quantity
  :details?.blueprintId===entry.blueprintId))?.details||null;
}
function reconcileTimedOut(state,confirmed=false,receipts={}){
 if(!state)return;
 for(const entry of [...requests.values()]){
  if(!entry.timedOut)continue;
  if(['CRAFT_RECIPE','STRIP_CRAFTED_UPGRADE'].includes(entry.op)||(entry.op!=='PREPARATION'&&scopedOperations.includes(entry.op))){
   const result=receipts[entry.id]?.result;
   if(result)finish(entry,result);
   else if(confirmed){
    const messages={CRAFT_RECIPE:'No craft was committed. Try crafting again.',STRIP_CRAFTED_UPGRADE:'The rune was not removed. Confirm the item again.',EPITAPH:'No epitaph edit was committed. Try again.',STASH_ALLOCATE:'No Stash transfer was committed. Try again.',CLERIC_RESURRECTION_1061:'The room could not confirm the resurrection. Check the party state.',VILLAGE_SERVICES:'The room did not confirm Village Services. Try again.',MASTERWORKS_INSTALL:'No enhancement was installed. Confirm the recipe again.',MASTERWORKS_STRIP:'The enhancement was not removed. Confirm the item again.',QUEST_BOARD_TURN_IN_1061:'The room did not confirm the Quest Board turn-in. Review the current offer.',BUY_NIGHT_MARKET_LOOT_1061:'The room did not confirm the Night Market purchase. Review the current offer.'};
    finish(entry,{error:messages[entry.op]});
   }
   continue;
  }
  if(entry.op==='PREPARATION'){
   const result=receipts[entry.id]?.result||preparationResult(state,entry);
   if(result)finish(entry,result);
   else if(confirmed)finish(entry,{error:'No preparation was committed. Choose an activity again.'});
   continue;
  }
  const row=state.token===entry.token?state.activities?.[entry.hero]:null;
  if(!row&&!confirmed)continue;
  finish(entry,row?{activity:row}:{error:'No activity was committed. Choose an activity again.'});
 }
}
function request(hero,type,profession='',extra={}){
 const token=scopedOperations.includes(extra.op)?extra.token:R().token(G());
 const id=`DOWNTIME-${Date.now().toString(36)}-${(++sequence).toString(36)}-${Math.random().toString(36).slice(2,8)}`;
 return new Promise(resolve=>{
  const entry={id,hero,type,profession,token,...extra,resolve,timedOut:false};
  requests.set(id,entry);
  entry.timer=setTimeout(()=>{
   if(!requests.has(id))return;
   entry.timedOut=true;redraw();
   if(connected()){mpSend('REQUEST_DOWNTIME_STATE',{});mpSend('REQUEST_STATE',{})}
  },8000);
  redraw();
  try{mpSend('DOWNTIME_COMMAND',{id,hero,token,type,profession,...extra})}
  catch(_){finish(entry,{error:'Connection lost. Reconnect to confirm your activity.'})}
 });
}
async function choose(hero,type,profession=''){
 resetRoom();
 if(!R()||!G())return fail('Activities are still loading. Try again.');
 if(typeof mpCanControl==='function'&&!mpCanControl(hero))return fail('Choose an activity for your own Hero.');
 if([...requests.values()].some(entry=>entry.hero===hero))return {pending:true};
 if(remoteMode()){
  if(!connected())return fail('Reconnect to the party before choosing an activity.');
  const error=R().validate?.(G(),hero,type,profession);
  if(error)return fail(error);
  return request(hero,type,profession);
 }
 const result=R().act(G(),hero,type,profession);
 if(result?.error)return fail(result.error);
 announce(hero,type,profession,result);redraw();
 if(typeof mpScheduleState==='function')mpScheduleState();
 return result;
}
async function prepare(hero,type,{token,sourceId,materialId,quantity,blueprintId,itemRef}={}){
 resetRoom();
 if(!preparationEnabled()||!['DT05','DT04','DT09'].includes(type)||type==='DT09'&&!salvage())return fail('This preparation activity is unavailable.');
 if(typeof mpCanControl==='function'&&!mpCanControl(hero))return fail('Choose a preparation activity for your own Hero.');
 if([...requests.values()].some(entry=>entry.hero===hero))return {pending:true};
 if(remoteMode()&&!connected())return fail('Reconnect to the party before preparing.');
 if(type==='DT09'&&remoteMode()&&inventoryPending(window.ascendance3312?.()))return fail('Wait for your inventory changes to finish before salvaging.');
 if(typeof token!=='string')return fail('Choose an activity from the current Downtime.');
 const error=preparation().validatePreparation(G(),hero,type,token);
 if(error)return fail(error);
 const choice=type==='DT05'?{token,sourceId,materialId,quantity}:type==='DT04'?{token,blueprintId}:{token,itemRef};
 if(remoteMode())return request(hero,type,'',{op:'PREPARATION',...choice});
 const result=type==='DT05'?preparation().gather(G(),hero,choice):type==='DT04'?research().research(G(),hero,choice):salvage().salvage(G(),hero,choice);
 if(result.error)return fail(result.error);
 announce(hero,type,'',result);redraw();
 if(typeof mpScheduleState==='function')mpScheduleState();
 return result;
}
async function buyNightMarket(hero,quoted){
 resetRoom();
 const game=G(),rules=window.ascDowntimeResourceRules33622;
 if(!rules||typeof mpCanControl==='function'&&!mpCanControl(hero))return fail('Buy with your own Hero.');
 if([...requests.values()].some(entry=>entry.hero===hero))return {pending:true};
 const quote=rules.nightMarketQuote(game,hero);
 if(quote.error)return fail(quote.error);
 if(quoted?.token!==quote.token||quoted.price!==quote.price)return fail('The Night Market offer changed. Review the current purchase.');
 const {token,price}=quote,choice={token,quotedPrice:price};
 const {op,type,itemId}=rules.nightMarket;
 if(remoteMode()){
  if(!connected())return fail('Reconnect to the party before buying.');
  const authority=window.ascendance3312?.(),baseResourceSeq=Number(authority?.resourceSeq);
  if(!Number.isSafeInteger(baseResourceSeq)||inventoryPending(authority))return fail('Wait for the current inventory changes before buying.');
  return request(hero,type,'',{op,itemId,baseResourceSeq,...choice});
 }
 const result=rules.buyNightMarket(game,hero,choice);
 if(result.error)return fail(result.error);
 announce(hero,type,'',result);redraw();
 return result;
}
async function requestEpitaph(hero,{token,receiptKey,text}={}){
 resetRoom();
 const game=G();
 if(!preparationEnabled()||game.campaign.downtime!==true)return fail('Edit the epitaph during Campaign Downtime.');
 if(typeof mpCanControl==='function'&&!mpCanControl(hero))return fail('Choose your own Hero to edit the epitaph.');
 if(!connected())return fail('Reconnect to the party before editing the epitaph.');
 if([...requests.values()].some(entry=>entry.hero===hero))return {pending:true};
 if(typeof token!=='string'||token!==preparation().token(game))return fail('This Downtime has changed. Refresh the Hall of Remembrance.');
 if(typeof receiptKey!=='string'||typeof text!=='string')return fail('Choose a memorial and enter an epitaph.');
 return request(hero,'DT12','',{op:'EPITAPH',token,receiptKey,text});
}
async function requestStashAllocation(hero,{token,stashId,quantity}={}){
 resetRoom();
 const game=G();
 const stash=window.ascPartyStashAllocation1061;
 if(!stash?.enabled(game))return {error:'Party Stash allocation is unavailable.'};
 if(typeof mpCanControl==='function'&&!mpCanControl(hero))return fail('Allocate items to your own Hero.');
 if(!connected())return fail('Reconnect to the party before allocating an item.');
 if([...requests.values()].some(entry=>entry.hero===hero))return {pending:true};
 const error=stash.accessError(game,hero);
 if(error)return {error};
 if(typeof token!=='string'||token!==stash.token(game,hero))return {error:'Party Stash access changed. Open it again.'};
 return request(hero,'STASH','',{op:'STASH_ALLOCATE',token,stashId,quantity});
}
async function requestClericResurrection(hero,{serviceId,offerId}={}){
 resetRoom();
 const game=G(),cleric=window.ascClericResurrection1061;
 if(!connected())return {error:'Reconnect to the party before paying the cleric.'};
 if(typeof mpCanControl==='function'&&!mpCanControl(hero))return {error:'Use your own Hero to pay the cleric.'};
 if([...requests.values()].some(entry=>entry.hero===hero))return {pending:true};
 if(!cleric?.offers(game,hero,{serviceId}).some(offer=>offer.id===offerId&&offer.affordable)){
  return {error:'This resurrection is no longer available.'};
 }
 return request(hero,'ClericResurrection','',{op:'CLERIC_RESURRECTION_1061',serviceId,offerId,questEpoch33626:game.questTransitionAuthority33626?.epoch??0});
}
function useVillageService(hero,service){
 resetRoom();
 const game=G();
 if(!villageServicesEnabled()||typeof mpCanControl==='function'&&!mpCanControl(hero))return fail('Choose Village Services for your own Hero.');
 if([...requests.values()].some(entry=>entry.hero===hero))return {pending:true};
 const choice={token:preparation().token(game),service};
 if(remoteMode()){
  if(!connected())return fail('Reconnect to the party before using Village Services.');
  return request(hero,'StonebrookRecovery','',{op:'VILLAGE_SERVICES',...choice});
 }
 const result=preparation().useVillageService(game,hero,choice);
 if(result.error)return fail(result.error);
 announce(hero,'StonebrookRecovery','',result);redraw();
 if(typeof mpScheduleState==='function')mpScheduleState();
 return result;
}
function turnInQuestBoardItem(hero,type,token){
 resetRoom();
 const game=G(),rules=preparation();
 if(!rules?.questBoardOffer||typeof mpCanControl==='function'&&!mpCanControl(hero))return {error:'Use the Quest Board with your own Hero.'};
 if([...requests.values()].some(entry=>entry.hero===hero))return {error:'Wait for your current choice to finish.'};
 const remote=remoteMode();
 if(remote&&!connected())return {error:'Reconnect to the party before using the Quest Board.'};
 if(remote&&inventoryPending(window.ascendance3312?.()))return {error:'Wait for your inventory changes to finish.'};
 const context={hosted:remote,turnHero:remote?window.ascRoomTurn33618?.turnHero()??'':controlledHero()};
 const offer=rules.questBoardOffer(game,hero,type,context);
 if(!offer||!token||offer.token!==token)return {error:offer?.error||'The Quest Board offer changed. Review the current turn-in.'};
 if(remote)return request(hero,type,'',{op:rules.bannerTurnInOp,token});
 if(!game.campaign.downtime&&typeof busy==='function'&&busy())return {error:'Resolve the current effect before using the Quest Board.'};
 const result=rules.turnInQuestBoardItem(game,hero,type,{token},context);
 if(!result.error){announce(hero,type,'',result);redraw()}
 return result;
}
function turnInBannerScrap(hero,token){return turnInQuestBoardItem(hero,preparation()?.bannerTurnInType,token)}
async function craft(recipeId,{useIronwood=false,targetReference}={}){
 resetRoom();
 const hero=typeof inventoryHero==='function'?inventoryHero():controlledHero();
 if(!R()?.craft||!G())return fail('Crafting is still loading. Try again.');
 if(typeof mpCanControl==='function'&&!mpCanControl(hero))return fail('Craft with your own Hero.');
 if([...requests.values()].some(entry=>entry.hero===hero))return {pending:true};
 if(remoteMode()&&!connected())return fail('Reconnect to the party before crafting.');
 const tool=R().recipe(recipeId)?.tool;
 const visit=tool?craftSite(hero,tool):null;
 const preview=R().craftState?.(G(),hero,recipeId,null,visit,{useIronwood});
 if(preview?.error)return fail(preview.error);
 if(preview.targets&&!preview.targets.some(target=>target.reference===targetReference))return fail('Choose which Equipment to enhance.');
 if(remoteMode())return request(hero,'CraftRecipe','',{op:'CRAFT_RECIPE',recipeId,...(visit?{craftSite:visit}:{}),
  ...(useIronwood?{useIronwood}:{}),...(targetReference?{targetReference}:{})});
 const result=R().craft(G(),hero,recipeId,{craftSite:visit,useIronwood,targetReference});
 if(result?.error)return fail(result.error);
 announce(hero,'CraftRecipe',result.profession||'',result);redraw();
 if(typeof mpScheduleState==='function')mpScheduleState();
 return result;
}
function stripCrafted(hero,targetId){
 resetRoom();
 if(!forge()||!G()||!mpCanControl(hero))return fail('Choose Equipment owned by your Hero.');
 if(!forge().craftedStripChoices(G(),hero).some(target=>target.targetId===targetId))return fail('The selected enhancement is not available to strip.');
 if([...requests.values()].some(entry=>entry.hero===hero))return {pending:true};
 if(remoteMode())return connected()?request(hero,'MasterworksStrip','',{op:'STRIP_CRAFTED_UPGRADE',targetId}):fail('Reconnect before stripping the enhancement.');
 const result=forge().stripCrafted(G(),hero,{targetId,commandId:`strip-${Date.now().toString(36)}-${(++sequence).toString(36)}`});
 if(result.error)return fail(result.error);
 announce(hero,'MasterworksStrip','',result);redraw();
 if(typeof mpScheduleState==='function')mpScheduleState();
 return result;
}
function changeMasterwork(hero,type,choice){
 resetRoom();
 if(!forge()||!preparationEnabled())return fail('The Masterworks forge is unavailable.');
 if(!mpCanControl(hero))return fail('Craft with your own Hero.');
 if([...requests.values()].some(entry=>entry.hero===hero))return {pending:true};
 if(remoteMode()&&!connected())return fail('Reconnect to the party before crafting.');
 const strip=type==='MasterworksStrip';
 if(remoteMode())return request(hero,type,'',{op:strip?'MASTERWORKS_STRIP':'MASTERWORKS_INSTALL',token:preparation().token(G()),...choice});
 const command={...choice,commandId:`forge-${Date.now().toString(36)}-${(++sequence).toString(36)}`};
 const result=strip?forge().playerStrip(G(),hero,command):forge().playerCraftAndInstall(G(),hero,command);
 if(result.error)return fail(result.error);
 announce(hero,type,'',result);redraw();
 if(typeof mpScheduleState==='function')mpScheduleState();
 return result;
}
async function confirmMasterworkStrip(hero,row,item,enhancement){
 if(stripChoicesInFlight.has(hero))return {pending:true};
 const choice=window.ascGameChoice;
 if(!choice)return fail('Choices are still loading. Try again.');
 const room=currentRoom(),token=preparation().token(G());
 const installSequence=()=>G()?.campaign?.[forge().field]?.receipts?.findLast(receipt=>
  receipt.targetId===row.targetId&&receipt.operation==='install')?.sequence;
 const installation=installSequence();
 stripChoicesInFlight.add(hero);
 try{
  const accepted=await choice.confirm({title:'Remove Masterwork enhancement',
   message:`Destroy ${enhancement} and keep ${item}? There is no refund.`,
   acceptLabel:'Destroy enhancement',declineLabel:'Keep enhancement'});
  if(!accepted)return {cancelled:true};
  if(currentRoom()!==room||preparation().token(G())!==token||installSequence()!==installation||!forge().playerStripChoices(G(),hero).some(target=>
   target.targetId===row.targetId&&target.recipeId===row.recipeId&&target.itemId===row.itemId))
   return fail('The selected enhancement changed. Choose it again.');
  return await changeMasterwork(hero,'MasterworksStrip',{targetId:row.targetId});
 }finally{stripChoicesInFlight.delete(hero)}
}
function preparationGroup(title){
 const group=document.createElement('fieldset'),label=document.createElement('legend');
 label.textContent=title;group.style.minWidth='0';group.append(label);
 return group;
}
function selectControl(group,name,disabled){
 const label=document.createElement('label'),select=document.createElement('select');
 label.textContent=name+' ';select.setAttribute('aria-label',name);select.style.maxWidth='100%';select.disabled=disabled;
 label.append(select);group.append(label);
 return select;
}
function option(select,value,label){
 const row=document.createElement('option');row.value=value;row.textContent=label;select.append(row);
}
function activityMessage(group,reason){
 const message=document.createElement('div');message.className='craftReq';message.textContent=reason;group.append(message);
 return message;
}
function activityButton(group,label,disabled,action){
 const button=document.createElement('button');button.type='button';button.textContent=label;button.disabled=disabled;button.onclick=action;group.append(button);
 return button;
}
function renderGathering(container,hero,selection,disabled){
 const group=preparationGroup('Gathering');container.append(group);
 const {options:sources,notices,error}=preparation().gatheringAvailability(G(),hero);
 if(error)activityMessage(group,error);
 for(const notice of notices)activityMessage(group,notice);
 if(!sources.length)return;

 const material=selectControl(group,'Material and source',disabled),quantity=selectControl(group,'Quantity',disabled);
 const options=new Map();
 for(const source of sources){
  const location=document.createElement('optgroup');location.label=source.name;material.append(location);
  for(const row of source.materials){
   const key=source.sourceId+':'+row.id;
   options.set(key,{...row,sourceId:source.sourceId});
   option(location,key,`${row.name} · ${row.rarity} · ${row.available} available`);
  }
 }
 if(options.has(selection.material))material.value=selection.material;
 const button=activityButton(group,'Gather',disabled,()=>{
  const row=options.get(material.value);
  return prepare(hero,'DT05',{token:selection.token,sourceId:row.sourceId,materialId:row.id,quantity:Number(quantity.value)});
 });
 function refreshQuantity(){
  const row=options.get(material.value),chosen=selection.material===material.value?selection.quantity:row.maxQuantity;
  selection.material=material.value;
  quantity.replaceChildren();
  for(let count=1;count<=row.maxQuantity;count++)option(quantity,String(count),String(count));
  quantity.value=String(Math.min(chosen||row.maxQuantity,row.maxQuantity));
  selection.quantity=Number(quantity.value);button.textContent=`Gather ${quantity.value} × ${row.name}`;
 }
 material.onchange=refreshQuantity;
 quantity.onchange=()=>{selection.quantity=Number(quantity.value);button.textContent=`Gather ${quantity.value} × ${options.get(material.value).name}`};
 refreshQuantity();
}
function renderResearch(container,hero,selection,disabled){
 const group=preparationGroup('Blueprint Research');container.append(group);
 const {offers,error}=research().availability(G(),hero);
 if(error){activityMessage(group,error);return}
 const blueprint=selectControl(group,'Blueprint',disabled);
 for(const offer of offers)option(blueprint,offer.id,`${offer.name} · ${offer.profession} Tier ${offer.tier}`);
 if(offers.some(offer=>offer.id===selection.blueprint))blueprint.value=selection.blueprint;
 blueprint.onchange=()=>{selection.blueprint=blueprint.value};
 activityButton(group,'Research blueprint · 1 Lore',disabled,()=>prepare(hero,'DT04',{token:selection.token,blueprintId:blueprint.value}));
}
const salvageSources={inventory:'Inventory',stash:'Party Stash',equipped:'Equipped'};
const salvageYield=row=>row.materialName?`${row.quantity} × ${row.materialName}`:'';
function salvageSelectionKey(row){
 if(typeof row.selectionKey==='string')return row.selectionKey;
 try{const locator=JSON.parse(row.itemRef);return Array.isArray(locator)?JSON.stringify(locator.slice(0,-1)):row.itemRef}
 catch(_){return row.itemRef}
}
function salvagePreferences(selection,hero){
 if(selection.salvage)return selection.salvage;
 const key='ascendance:salvage:'+JSON.stringify([currentRoom(),hero]);
 let saved;
 try{saved=JSON.parse(sessionStorage.getItem(key))}catch(_){}
 const valid=saved?.token===selection.token;
 return selection.salvage={key,token:selection.token,query:valid?saved.query||'':'',
  source:valid?saved.source||'':'',selected:valid?saved.selected||'':'',details:valid?saved.details:undefined};
}
function saveSalvagePreferences(preferences){
 try{sessionStorage.setItem(preferences.key,JSON.stringify(preferences))}catch(_){}
}
function renderSalvaging(container,hero,selection,disabled){
 const rules=salvage();if(!rules)return;
 const group=preparationGroup('Salvaging');container.append(group);
 group.dataset.salvageSection='';
 const resources=remoteMode()?window.ascendance3312?.():null;
 const {error,options,unavailable}=rules.availability(G(),hero,{resourceSequence:resources?.resourceSeq});
 if(error){activityMessage(group,error);return}
 activityMessage(group,'Exchange one listed ordinary Equipment copy for the material shown. Unequip eligible gear first.');
 const waiting=inventoryPending(resources);
 if(waiting)activityMessage(group,'Finishing inventory changes…');
 if(!options.length&&!unavailable.length){activityMessage(group,'No items are available to salvage.');return}

 const preferences=salvagePreferences(selection,hero),filters=document.createElement('div');
 filters.dataset.salvageFilters='';
 group.append(filters);
 const searchLabel=document.createElement('label'),search=document.createElement('input');
 searchLabel.textContent='Find an item ';search.type='search';search.maxLength=100;
 search.setAttribute('aria-label','Find salvage item');search.placeholder='Name, ID or material';
 search.dataset.salvageControl='search';search.value=preferences.query;
 searchLabel.append(search);filters.append(searchLabel);
 const sources=new Set([...options,...unavailable].map(row=>row.source).filter(source=>salvageSources[source]));
 const source=selectControl(filters,'Item source',false);source.dataset.salvageControl='source';
 option(source,'','All sources');
 for(const [key,label] of Object.entries(salvageSources))if(sources.has(key))option(source,key,label);
 source.value=sources.has(preferences.source)?preferences.source:'';
 source.parentElement.hidden=sources.size<2;

 const item=selectControl(group,'Item to salvage',false);
 item.dataset.salvageControl='item';
 const preview=activityMessage(group,'');preview.dataset.salvageYield='';preview.hidden=true;
 const status=activityMessage(group,'');status.setAttribute('role','status');
 const blocked=document.createElement('details'),summary=document.createElement('summary'),reasons=document.createElement('ul');
 blocked.open=preferences.details??!options.length;blocked.append(summary,reasons);group.append(blocked);
 blocked.ontoggle=()=>{preferences.details=blocked.open;saveSalvagePreferences(preferences)};
 const button=activityButton(group,'Salvage item',true,()=>{
  const row=options.find(candidate=>candidate.itemRef===item.value);
  if(!row)return;
  return prepare(hero,'DT09',{token:selection.token,itemRef:row.itemRef});
 });
 button.dataset.salvageControl='submit';

 function refreshSelection(){
  const chosen=options.find(row=>row.itemRef===item.value);
  button.disabled=item.disabled||!chosen;
  preview.hidden=!chosen;
  preview.textContent=chosen?`Returns ${salvageYield(chosen)}`:'';
 }
 function refresh(){
  const query=search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches=row=>{
   if(source.value&&row.source!==source.value)return false;
   const text=[row.itemName,row.itemId,row.itemKind,row.itemCategory,row.rarity,row.materialName,salvageSources[row.source]].join(' ').toLowerCase();
   return query.every(word=>text.includes(word));
  };
  const choices=options.filter(matches),held=unavailable.filter(matches);
  item.replaceChildren();option(item,'','Choose an item');
  for(const row of choices)option(item,row.itemRef,`${row.itemName} · ${salvageSources[row.source]||row.source} → ${salvageYield(row)}`);
  const selected=choices.find(row=>salvageSelectionKey(row)===preferences.selected);
  item.value=selected?.itemRef||'';
  if(!preferences.selected&&!query.length&&!source.value&&choices.length===1){
   item.value=choices[0].itemRef;preferences.selected=salvageSelectionKey(choices[0]);
  }
  item.disabled=disabled||waiting||!choices.length;
  refreshSelection();
  status.textContent=choices.length?'':query.length||source.value?'No available items match these filters.':'No items can be salvaged right now.';
  blocked.hidden=!held.length;summary.textContent=`Unavailable items (${held.length})`;
  reasons.replaceChildren();
  for(const row of held){
   const reason=document.createElement('li'),yieldText=salvageYield(row);
   const fallback=yieldText?'This material requires available supply and room in Inventory.':'This item is unavailable.';
   const sourceLabel=salvageSources[row.source];
   reason.textContent=`${row.itemName}${sourceLabel?' · '+sourceLabel:''}${yieldText?' → '+yieldText:''} — ${row.reason||fallback}`;
   reasons.append(reason);
  }
 }
 const onFilter=()=>{preferences.query=search.value;preferences.source=source.value;saveSalvagePreferences(preferences);refresh()};
 search.oninput=onFilter;source.onchange=onFilter;
 item.onchange=()=>{
  const row=options.find(candidate=>candidate.itemRef===item.value);
  preferences.selected=row?salvageSelectionKey(row):'';
  saveSalvagePreferences(preferences);
  refreshSelection();
 };
 refresh();
}
function renderVillageServices(card,hero,allowed,disabled){
 card.querySelector?.('[data-village-services1061]')?.remove();
 if(!villageServicesEnabled()||!allowed)return;
 const view=preparation().villageServiceState(G(),hero);
 if(!view.atVillage)return;
 const group=preparationGroup('Stonebrook Village Services');
 group.dataset.villageServices1061='1';card.append(group);
 activityButton(group,'Recover Health',disabled||!view.missingHealth,()=>useVillageService(hero,'recover'));
 activityButton(group,'Remove Conditions',disabled||!view.conditions.length,()=>useVillageService(hero,'cleanse'));
}
function renderPreparation(card,hero,allowed,disabled){
 const previous=card.querySelector?.('[data-masterworks-preparation]'),focused=document.activeElement;
 const control=previous?.contains(focused)?focused.dataset?.salvageControl:null;
 const caret=control==='search'?[focused.selectionStart,focused.selectionEnd]:null;
 previous?.remove();
 if(!preparationEnabled()||G()?.campaign?.downtime!==true)return;
 const container=document.createElement('div');container.dataset.masterworksPreparation='1';card.appendChild(container);
 const state=preparation().state(G()),receipt=state.receipts.find(row=>row.hero===hero);
 if(receipt){activityMessage(container,`Preparation completed: ${preparationNames[receipt.activity]||receipt.activity}.`);return}
 if(!allowed){activityMessage(container,'This Hero’s player chooses their preparation.');return}
 let selection=selections.get(hero);
 if(selection?.token!==state.token){selection={token:state.token};selections.set(hero,selection)}
 renderGathering(container,hero,selection,disabled);
 renderResearch(container,hero,selection,disabled);
 renderSalvaging(container,hero,selection,disabled);
 if(control){
  const replacement=container.querySelector(`[data-salvage-control="${control}"]`);
  if(replacement&&!replacement.disabled){replacement.focus({preventScroll:true});if(caret)replacement.setSelectionRange(...caret)}
 }
}
function renderForge(card,hero,allowed,disabled){
 if(!allowed||!forge()||!preparationEnabled()||G()?.campaign?.downtime!==true)return;
 for(const group of card.querySelectorAll('[data-masterworks-forge]'))group.remove();
 const catalog=window.ascMasterworksCatalog1061,token=preparation().token(G());
 let selection=selections.get(hero);
 if(selection?.token!==token){selection={token};selections.set(hero,selection)}
 for(const recipeId of forge().playerRecipes){
  if(!research().knowsRecipe(G(),recipeId))continue;
  const recipe=catalog.recipes.find(row=>row.id===recipeId),group=preparationGroup(recipe.name);
  const choices=(selection.forge??={})[recipeId]??={};
  group.dataset.masterworksForge='1';card.append(group);
  const crystalLabel=document.createElement('label'),crystal=document.createElement('input');
  crystal.type='checkbox';crystal.disabled=disabled;crystal.checked=choices.useCrystal===true;
  crystalLabel.append(crystal,' Use a Crystal of Creation for an eligible missing material');group.append(crystalLabel);
  const details=document.createElement('div');group.append(details);
  function refresh(){
   details.replaceChildren();
   const useCrystal=crystal.checked,quote=forge().playerQuote(G(),hero,{recipeId,useCrystal});
   if(quote.error){activityMessage(details,quote.error);return}
   if(!quote.targets.length){activityMessage(details,'Choose compatible unenhanced equipment carried or equipped by this Hero.');return}
   const target=selectControl(details,'Equipment to enhance',disabled);
   for(const row of quote.targets){
    const item=window.equipmentById?.(row.itemId)?.name||row.itemId;
    option(target,row.reference,`${item} · ${row.source==='inventory'?'Carried':'Equipped'}`);
   }
   if(quote.targets.some(row=>row.reference===choices.target))target.value=choices.target;
   target.onchange=()=>{choices.target=target.value};
   activityMessage(details,recipe.effect);
   activityButton(details,`Craft and install · ${quote.goldCost} Gold`,disabled,()=>changeMasterwork(hero,'MasterworksInstall',{
    recipeId,useCrystal,reference:quote.reference,targetReference:target.value,
   }));
  }
  crystal.onchange=()=>{choices.useCrystal=crystal.checked;refresh()};
  refresh();
 }
 const mounted=forge().playerStripChoices(G(),hero);
 if(!mounted.length)return;
 const group=preparationGroup('Installed Masterworks');group.dataset.masterworksForge='1';card.append(group);
 for(const row of mounted){
  const item=window.equipmentById?.(row.itemId)?.name||row.itemId;
  const enhancement=catalog.recipes.find(recipe=>recipe.id===row.recipeId).name;
  activityButton(group,`Remove ${enhancement} from ${item}`,disabled,()=>confirmMasterworkStrip(hero,row,item,enhancement));
 }
}
function renderPending(){
 resetRoom();
 const panel=document.getElementById('downtimeActivityStatus');
 if(!panel||!G())return;
 const owed=G().campaign?.questRewardEquipmentOwed33622||[];
 for(const old of panel.querySelectorAll('[data-quest-equipment-owed]'))old.remove();
 if(owed.length){const status=document.createElement('div');status.dataset.questEquipmentOwed='1';status.setAttribute('role','status');status.className='craftReq';status.textContent='Unclaimed Quest rewards: '+owed.map(row=>`${row.quest}: ${name(row.hero)} is owed ${row.count||1} ${row.rarity} Equipment (no card available).`).join(' ');panel.appendChild(status)}
 const heroes=typeof partyHeroes==='function'?partyHeroes():G().partyHeroes||[];
 const cards=[...panel.querySelectorAll('.invCard')];
 cards.forEach((card,index)=>{
  const hero=heroes[index],entry=[...requests.values()].find(row=>row.hero===hero);
  if(!hero)return;
  card.dataset.downtimeHero33622=hero;
  const allowed=typeof mpCanControl!=='function'||mpCanControl(hero);
  const disabled=!allowed||!!entry||(remoteMode()&&!connected());
  for(const button of card.querySelectorAll('button'))button.disabled=disabled;
  renderVillageServices(card,hero,allowed,disabled);
  renderPreparation(card,hero,allowed,disabled);
  renderForge(card,hero,allowed,disabled);
  if(entry){
   const status=document.createElement('div');status.className='craftReq';status.dataset.downtimePending33622=entry.id;
   status.textContent=entry.timedOut?'Confirming with the party…':entry.op==='CRAFT_RECIPE'?'Crafting…':'Choosing activity…';
   status.setAttribute('role','status');card.appendChild(status);
  }
 });
}
function install(){
 if(installed)return;
 if(!R()||typeof window.chooseDowntimeActivity3252!=='function'||typeof window.mpHandleMessage!=='function')return;
 if(typeof CRAFTING_RECIPES!=='undefined'&&Array.isArray(CRAFTING_RECIPES)){
  for(const id of ['CR025','CR092','CR101','CR114','CR116','CR119','CR123','CR124','CR187','CR190','CR201']){
   const recipe=R().recipe(id);
   if(!recipe)continue;
   const at=CRAFTING_RECIPES.findIndex(row=>row.id===id);
   if(at<0)CRAFTING_RECIPES.push(recipe);
   else CRAFTING_RECIPES[at]=recipe;
  }
 }
 installed=true;window.chooseDowntimeActivity3252=choose;
 receiveBefore=window.mpHandleMessage;
 window.mpHandleMessage=function(message){
  resetRoom();
  if(message?.room===currentRoom()&&['DOWNTIME_COMMAND_ACK','DOWNTIME_COMMAND_REJECTED','DOWNTIME_STATE'].includes(message.type)){
   const packet=message.data||{};applyCanonical(packet);
   const entry=requests.get(String(packet.id||''));
   if(entry){
    if(message.type==='DOWNTIME_COMMAND_REJECTED')finish(entry,{error:packet.reason||'The activity was refused.'});
    else if(packet.result)finish(entry,packet.result);
    else if(entry.op==='PREPARATION')finish(entry,preparationResult(packet.downtime,entry)||{error:'Reconnect to confirm the preparation result.'});
    else if(entry.op==='EPITAPH')finish(entry,{error:'Reconnect to confirm the epitaph edit.'});
    else if(entry.op==='STASH_ALLOCATE')finish(entry,{error:'Reconnect to confirm the Stash transfer.'});
    else if(entry.op==='CLERIC_RESURRECTION_1061')finish(entry,{error:'Reconnect to confirm the resurrection.'});
    else if(entry.op==='VILLAGE_SERVICES')finish(entry,{error:'Reconnect to confirm Village Services.'});
    else if(entry.op==='QUEST_BOARD_TURN_IN_1061')finish(entry,{error:'Reconnect to confirm the Quest Board turn-in.'});
    else if(['CRAFT_RECIPE','STRIP_CRAFTED_UPGRADE'].includes(entry.op))finish(entry,{error:'Reconnect to confirm the Equipment upgrade.'});
    else if(['MASTERWORKS_INSTALL','MASTERWORKS_STRIP'].includes(entry.op))finish(entry,{error:'Reconnect to confirm the enhancement.'});
    else finish(entry,{activity:packet.downtime?.activities?.[entry.hero]});
   }
   else reconcileTimedOut(packet.downtime);
   redraw();return;
  }
  const refreshForResources=message?.room===currentRoom()&&['RESOURCE_COMMAND_ACK','RESOURCE_STATE'].includes(message.type)&&
   G()?.campaign?.downtime===true&&document.getElementById('downtimeScreen')?.classList.contains('active');
  const previous=refreshForResources?window.ascendance3312?.():null;
  const out=receiveBefore.apply(this,arguments);
  if(refreshForResources){
   const resources=window.ascendance3312?.();
   if(resources?.resourceSeq!==previous?.resourceSeq||inventoryPending(resources)!==inventoryPending(previous))renderPending();
  }
  if(message?.room===currentRoom()&&message.type==='RESOURCE_COMMAND_REJECTED'&&G()?.campaign?.downtime===true){
   // The legacy handler reapplies a queued optimistic snapshot after its rollback.
   // A refused downtime change must end at the server state before that queued flush.
   const applyingBefore=window.ascApplyingRoom33621;window.ascApplyingRoom33621=true;
   try{
    if(message.data?.resource)receiveBefore.call(this,{type:'RESOURCE_STATE',room:currentRoom(),from:'SERVER',data:message.data.resource});
    window.ascResourceLedger33621?.rebase?.();
   }finally{window.ascApplyingRoom33621=applyingBefore}
   notice('Downtime change was refused',message.data?.reason||'The party state changed. Try again.');redraw();
  }
  if(message?.room===currentRoom()&&['ROOM_STATE','STATE','STATE_REJECTED','ADVENTURE_START','ADVENTURE_RESUME'].includes(message.type)){
   const game=message.data?.game||message.data?.state?.game;
   if(game?.campaign){
    const campaign=game.campaign;
    reconcileTimedOut({token:campaign.downtimeActivityToken3252,activities:campaign.downtimeActivities3252||{},preparation:preparation()?.state(game)},true,game.downtimeAuthority33622?.commands||{});
   }
   renderPending();
  }
  return out;
 };
 const renderBefore=window.renderDowntimeActivities3252;
 window.renderDowntimeActivities3252=function(){const out=renderBefore.apply(this,arguments);renderPending();return out};
 const craftBefore=window.craftRecipe;
 if(typeof craftBefore==='function')window.craftRecipe=function(recipeId,options){
  return G()?.campaign?.downtime===true||downtimeRecipe(R().recipe(recipeId))?craft(recipeId,options):craftBefore.apply(this,arguments);
 };
 const recipeBefore=window.recipeState;
 if(typeof recipeBefore==='function')window.recipeState=function(recipe,hero,options){
  if((!downtimeRecipe(recipe)&&G()?.campaign?.downtime!==true)||!R()?.craftState)return recipeBefore.apply(this,arguments);
  const visit=craftSite(hero,recipe.tool);
  const state=R().craftState(G(),hero,recipe.id,null,visit,options),pending=[...requests.values()].some(entry=>entry.hero===hero);
  const error=state.error||(pending?'Wait for your current Downtime activity to finish.':remoteMode()&&!connected()?'Reconnect to the party before crafting.':typeof mpCanControl==='function'&&!mpCanControl(hero)?'Craft with your own Hero.':null);
  return {ok:!error,reasons:error?[error]:[],researchDiscount3252:state.researchDiscount||0,downtimeCraft33622:state};
 };
 window.ascDowntime33622={choose,craft,stripCrafted,craftSite,craftVisitTool,toggleForgeVisit,prepare,preparationEnabled,buyNightMarket,requestEpitaph,requestStashAllocation,requestClericResurrection,turnInQuestBoardItem,turnInBannerScrap,pending:()=>[...requests.values()].map(({id,hero,type,profession,token,timedOut,op,recipeId})=>({id,hero,type,profession,token,timedOut,op,recipeId})),version:'3.36.22'};
 renderPending();
}
install();
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);
})();
