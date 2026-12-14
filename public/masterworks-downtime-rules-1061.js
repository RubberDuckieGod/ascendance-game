// Shared v10.61 preparation receipts and mapped Gathering. Callers supply room authority.
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(
  ()=>node?require('./merchant-terrain-rules-33627.js'):root.ascMerchantTerrainRules33627,
  ()=>node?require('./first-visit-rules-v1061.js'):root.ascFirstVisit1061,
  ()=>node?require('./status-rules-33627.js'):root.ascStatusRules33627,
  ()=>node?require('./location-quest-rules-33627.js'):root.ascLocationQuestRules33627,
 );
 if(node)module.exports=api;
 else root.ascMasterworksDowntime1061=api;
})(globalThis,(merchant,firstVisit,status,location)=>{
'use strict';

const preparationKey='masterworksPreparation1061';
const runeChapelAccessKey='runeChapelGathering1061';
const bannerTurnInOp='QUEST_BOARD_TURN_IN_1061';
const bannerTurnInType='GoblinBannerScrap';
const ledgerTurnInType='MerchantLedger';
const questBoardItems=Object.freeze({
 [bannerTurnInType]:Object.freeze({id:'LT073',name:'Goblin Banner Scrap'}),
 [ledgerTurnInType]:Object.freeze({id:'LT114',name:'Merchant Ledger'}),
});
const activities=new Set(['DT01','DT04','DT05','DT09']);
const sources=[
 ['GS01','L001','Forest Path','Stonebrook Valley',['LT055','LT056']],
 ['GS02','L002','Dense Woods','Stonebrook Valley',['LT041','LT042']],
 ['GS03','L018','Abandoned Mine','Stonebrook Valley',['LT031','LT032','LT034']],
 ['GS04','L015','Warg Den','Stonebrook Valley',['LT049','LT050']],
 ['GS05','L056','Briarwood Verge','Crownlands',['LT055','LT056','LT058']],
 ['GS06','L094','Stonegate Pass','Ironspine Mountains',['LT031','LT032','LT035']],
 ['GS07','L092','Rune Chapel','Ironspine Mountains',['LT063','LT064']],
 ['GS08','L127','Lantern Apothecary','Verdant Reach',['LT055','LT056','LT059','LT060']],
 ['GS09','L211','Ember Wells','Sunscar Expanse',['LT031','LT034','LT035']],
 ['GS10','L189','Leviathan Chainworks','Storm Coast',['LT031','LT032','LT039']],
].map(([id,locationId,name,region,materials])=>({id,locationId,name,region,materials}));
// These workbook resource sites are terrain features. The remaining sites
// have named facility or objective restrictions and use their own access.
const onSiteSources=new Set(['L001','L002','L015','L018','L056','L094','L211']);
const chainworksQuests=new Set(['Q055','Q057']);
const runeChapelReason='A party with Friendly Stone-Singer standing can unlock Gathering by visiting Rune Chapel in Q034.';
const chainworksReason='Clear Leviathan Chainworks in Q055 or Q057 before gathering here.';
const copy=value=>JSON.parse(JSON.stringify(value));
const completedAttempt=row=>/^Q\d{3}$/.test(String(row?.quest))&&Number.isSafeInteger(Number(row?.day))&&Number(row.day)>0&&['Completed','Failed','Retreated'].includes(row.outcome);

function previousAttempt(c){
 if(completedAttempt(c.lastQuestOutcome))return c.lastQuestOutcome;
 const last=Array.isArray(c.history)?c.history.at(-1):null;
 return completedAttempt(last)?last:null;
}

function token(g){
 const c=g?.campaign||{},last=previousAttempt(c);
 // Advancing a World Event changes the setup context but does not finish an attempt.
 return JSON.stringify([
  c.instanceId32537??null,last?.quest??null,last?Number(last.day):null,last?.outcome??null,
  Array.isArray(c.history)?c.history.length:0,
 ]);
}

function state(g){
 const activeToken=token(g),stored=g?.campaign?.[preparationKey];
 const receipts=stored?.token===activeToken&&Array.isArray(stored.receipts)?copy(stored.receipts):[];
 return {token:activeToken,receipts};
}

function validatePreparation(g,hero,activity,expectedToken){
 const c=g?.campaign;
 if(c?.downtime!==true||c.campaignEnded)return 'This activity is only available in Campaign Downtime.';
 if(!previousAttempt(c))return 'Finish a Quest attempt before preparing.';
 const life=c.heroFates?.[hero]?.status;
 if(!Array.isArray(g.partyHeroes)||!g.partyHeroes.includes(hero)||!(Number(merchant()?.body(g,hero)?.hp)>0)||life==='Downed'||life==='Lost')return 'Choose an eligible surviving Hero.';
 if(!activities.has(activity))return 'Choose an approved preparation activity.';
 const prep=state(g);
 if(expectedToken!==undefined&&expectedToken!==prep.token)return 'This Downtime has changed. Refresh the activity choices.';
 if(prep.receipts.some(receipt=>receipt.hero===hero))return 'This Hero already completed a preparation activity this Downtime.';
 if(prep.receipts.some(receipt=>receipt.activity===activity))return 'The party already completed this activity this Downtime.';
 return null;
}

function recordPreparation(g,hero,activity,expectedToken,details={}){
 const error=validatePreparation(g,hero,activity,expectedToken);
 if(error)return {error};
 const prep=state(g),receipt={hero,activity,details:copy(details)};
 prep.receipts.push(receipt);
 g.campaign[preparationKey]=prep;
 return {token:prep.token,receipt:copy(receipt)};
}

function villageServiceState(g,hero){
 const c=g?.campaign,S=status();
 if(c?.downtime!==true||c.campaignEnded||!S)return {error:'Visit Stonebrook during Campaign Downtime.'};
 const body=S.body(g,hero),position=S.position(g,hero);
 if(!g.partyHeroes?.includes(hero)||!body||!(Number(body.hp)>0)||['Downed','Lost','Dead'].includes(c.heroFates?.[hero]?.status)){
  return {error:'Village Services require a living Hero.'};
 }
 const key=position&&`${position.x},${position.y}`,site=g.tiles?.[key];
 if(site?.id!=='L000'||site.revealed===false||site.unrevealed||firstVisit()?.serviceAvailable(g,{id:'L000',key,hero})!==true){
  return {error:'Village Services require an available Stonebrook hub.'};
 }
 const conditions=new Set(S.conditions(body).map(S.name).filter(Boolean));
 if(body.inspired)conditions.add('Inspired');
 if(body.stealth)conditions.add('Stealth');
 const missingHealth=Math.max(0,S.maxHp(g,hero)-Number(body.hp));
 return {atVillage:true,missingHealth,conditions:[...conditions]};
}

function questBoardItemRows(g,hero,id){
 const rows=g.inventory?.[hero];
 return Array.isArray(rows)?rows.filter(row=>row?.kind==='loot'&&row.id===id&&row.key===`loot:${id}`&&
  Number.isSafeInteger(Number(row.qty))&&Number(row.qty)>0&&!row.bound&&!row.quest&&!row.sealed&&!row.scripted&&
  !row.fixed&&!row.protected&&!row.questControlled&&row.transferable!==false):[];
}

function caravanEscorted(g,hosted){
 const c=g.campaign;
 if(c.questStatus?.Q002!=='Completed')return false;
 const instance=String(c.instanceId32537||c.playerScaling32761?.current?.instance||'legacy');
 if(Object.values(c.questRewardReceipts33622||{}).some(row=>row?.quest==='Q002'&&row.instance===instance))return true;
 if(hosted)return c.currentQuest==='Q002'&&location()?.q002Victory(g)===true;
 return [c.lastQuestOutcome,...(Array.isArray(c.history)?c.history:[])].some(row=>
  completedAttempt(row)&&row.quest==='Q002'&&row.outcome==='Completed');
}

function questBoardOffer(g,hero,type,{turnHero,passed,hosted=!!g?.roomAuthority3300}={}){
 const c=g?.campaign,S=status(),body=S?.body(g,hero);
 const item=Object.hasOwn(questBoardItems,type)?questBoardItems[type]:null;
 if(!item)return null;
 if(!c?.currentQuest||c.campaignEnded||!g.partyHeroes?.includes(hero)||!(Number(body?.hp)>0)||
    ['Downed','Lost','Dead'].includes(c.heroFates?.[hero]?.status))return null;
 const position=S.position(g,hero),key=position&&`${position.x},${position.y}`,site=g.tiles?.[key];
 if(site?.id!=='L000'||site.revealed===false||site.unrevealed||site.faceDown||site.questBoardAvailable===false||
    c.questBoardAvailable===false||firstVisit()?.serviceAvailable(g,{id:site.id,key,hero})!==true)return null;
 const downtime=c.downtime===true;
 if(!downtime&&(g.phase!=='Hero Phase'||(turnHero??g.turnHero??g.activeHero)!==hero||passed||g.passedHeroes32521?.[hero]||
    !(c.serviceAccess?.L000===true||c.hubServicesAvailable===true||site.hubServicesAvailable===true)))return null;
 const raw=Number(g.reputation)||0,reputation=Math.max(-5,Math.min(6,raw));
 const held=questBoardItemRows(g,hero,item.id).reduce((total,row)=>total+Number(row.qty),0);
 const error=type===ledgerTurnInType&&!caravanEscorted(g,hosted)?'Escort the Merchant Caravan successfully in Q002 first.':
  reputation>=6?'General Reputation is at its limit.':!held?`This Hero has no ${item.name}.`:null;
 const offerKey=[bannerTurnInOp,token(g),c.currentQuest,c.questAttempt,g.questTransitionAuthority33626?.epoch,
  g.round,downtime,hero,key,raw,held];
 // Preserve existing Banner Scrap quotes and distinguish Ledger quotes from them.
 if(type===ledgerTurnInType)offerKey.push(type);
 return {reputation,held,error,token:error?null:JSON.stringify(offerKey)};
}

function turnInQuestBoardItem(g,hero,type,{token:expectedToken}={},context){
 const offer=questBoardOffer(g,hero,type,context);
 if(!offer)return {error:'Visit the open Stonebrook Quest Board with your living Hero.'};
 if(offer.error)return {error:offer.error};
 if(expectedToken!==offer.token)return {error:'The Quest Board offer changed. Review the current turn-in.'};
 if(g.lootDiscard!=null&&!Array.isArray(g.lootDiscard))return {error:'The Loot discard is unavailable.'};
 const itemId=questBoardItems[type].id;
 const [copy]=questBoardItemRows(g,hero,itemId),inventory=g.inventory[hero];
 if(Number(copy.qty)===1)inventory.splice(inventory.indexOf(copy),1);
 else copy.qty=Number(copy.qty)-1;
 (g.lootDiscard??=[]).push(itemId);
 g.reputation=offer.reputation+1;
 return {itemId,quantity:1,reputationGain:1,reputation:g.reputation};
}

function questBoardBannerOffer(g,hero,context){return questBoardOffer(g,hero,bannerTurnInType,context)}
function turnInBannerScrap(g,hero,choice,context){return turnInQuestBoardItem(g,hero,bannerTurnInType,choice,context)}
function turnInMerchantLedger(g,hero,choice,context){return turnInQuestBoardItem(g,hero,ledgerTurnInType,choice,context)}

function useVillageService(g,hero,{token:expectedToken,service}={}){
 if(typeof expectedToken!=='string'||expectedToken!==token(g))return {error:'This Downtime has changed. Refresh Village Services.'};
 const view=villageServiceState(g,hero);
 if(view.error)return view;
 const S=status(),body=S.body(g,hero);
 if(service==='cleanse'){
  if(!view.conditions.length)return {error:'This Hero has no Conditions to remove.'};
  for(const condition of view.conditions)S.remove(body,condition);
  return {service,removedConditions:view.conditions};
 }
 if(service!=='recover')return {error:'Choose a Stonebrook Village Service.'};
 if(!view.missingHealth)return {error:'This Hero is already at full Health.'};
 // Only the adventure's expired turn locks are out of scope. Active
 // Conditions still affect this recovery unless the Hero removes them first.
 const healed=S.withRecovery(body,()=>S.recoveryAmount(body,view.missingHealth,{capacity:view.missingHealth,outsideQuest:true}));
 const removedConditions=view.conditions.filter(condition=>condition==='Scorched'&&!S.has(body,condition));
 if(!healed&&!removedConditions.length)return {error:'Current Conditions prevent recovery.'};
 body.hp=Number(body.hp)+healed;
 return {service,healed,removedConditions};
}

function chainworksOpen(c){
 if(c.currentQuest!=='Q057')return true;
 const anchors=Object.values(c.c56Quest?.objectives||{});
 return c.c56Quest?.id==='Q057'&&anchors.length>0&&anchors.every(anchor=>Number.isFinite(anchor?.hp)&&anchor.hp<=0);
}

function chainworksCleared(c){
 const attempt=previousAttempt(c),quest=c.currentQuest;
 return chainworksQuests.has(quest)&&attempt?.quest===quest&&attempt.outcome==='Completed'&&
  c.questStatus?.[quest]==='Completed'&&chainworksOpen(c);
}

function runeChapelAccess(g){
 const campaign=g?.campaign,visit=campaign?.[runeChapelAccessKey];
 return !!visit&&visit.quest==='Q034'&&visit.campaign===campaign.instanceId32537;
}

function rememberRuneChapelVisit(g,hero,tileKey){
 const c=g?.campaign,tile=g?.tiles?.[tileKey],position=merchant()?.position(g,hero),body=merchant()?.body(g,hero);
 if(c?.currentQuest!=='Q034'||tile?.id!=='L092'||!position||`${position.x},${position.y}`!==tileKey||
    !g.partyHeroes?.includes(hero)||!(Number(body?.hp)>0)||['Downed','Lost','Dead'].includes(c.heroFates?.[hero]?.status)||
    !(Number(c.factionReputation3342?.stoneSinger)>=1)||
    tile.revealed===false||tile.unrevealed||tile.faceDown||runeChapelAccess(g)||
    firstVisit()?.serviceAvailable(g,{id:'L092',key:tileKey,hero})!==true)return false;
 c[runeChapelAccessKey]={campaign:c.instanceId32537,quest:'Q034',hero,day:c.day};
 (g.adventureLog??=[]).unshift('Edda Runevoice opens Rune Chapel Gathering.');
 return true;
}

function gatheringSource(g,hero,source,canGatherAt){
 const c=g.campaign,id=source.locationId,hasResolver=typeof canGatherAt==='function',services=firstVisit();
 const entry=Object.entries(g.tiles||{}).find(([,tile])=>tile?.id===id);
 const position=merchant()?.position(g,hero);
 const here=!!(position&&entry&&entry[0]===`${position.x},${position.y}`);
 const visited=here&&entry[1].visited===true;
 const unavailable=reason=>({available:false,notice:here?reason:null});
 if(c.serviceAccess?.[id]===false)return unavailable(`${source.name} Gathering is unavailable while its service is closed.`);
 if(id==='L092'&&Number(c.factionReputation3342?.stoneSinger)<=-3){
  return unavailable('The hostile Stone-Singer Circle has withdrawn Rune Chapel service.');
 }
 if(id==='L189'&&!chainworksOpen(c))return unavailable(chainworksReason);
 // The move and completed First Visit are campaign board evidence. A revealed
 // tile on its own never grants a gathering visit or travel to another region.
 const onSite=visited&&(onSiteSources.has(id)||id==='L189'&&chainworksCleared(c));
 // The campaign's Apothecary Introduction receipt records actual access to the
 // authored Downtime service, including when a Hero declines to buy medicine.
 const apothecaryVisited=id==='L127'&&services?.campaignUsed?.(g,id)===true;
 const authorized=hasResolver?canGatherAt(g,hero,copy(source))===true:c.serviceAccess?.[id]===true||
  id==='L092'&&runeChapelAccess(g)||apothecaryVisited||onSite;
 if(!authorized)return unavailable(id==='L092'?runeChapelReason:id==='L189'?chainworksReason:
  id==='L127'?'Complete the Lantern Apothecary First Visit to use this Gathering source.':`Visit ${source.name} to use this Gathering source.`);
 if(entry){
  if(entry[1].revealed===false||entry[1].unrevealed||services?.serviceAvailable(g,{id,key:entry[0],hero})!==true){
   return unavailable(`${source.name} Gathering is unavailable while the site is blocked.`);
  }
  return {available:true};
 }
 return {available:hasResolver&&!c.servicesSuspended&&!c.facilityChanges?.[id]?.disabledAll&&
  ![c.disabledServices,c.damagedSites,c.destroyedSites].some(ids=>ids?.includes?.(id))};
}

function countLoot(entry,id){
 if(typeof entry==='string')return Number(entry===id);
 if(entry?.id!==id||entry.sealed||entry.scripted||entry.fixed||entry.quest)return 0;
 const qty=Number(entry.qty??1);
 return Number.isSafeInteger(qty)&&qty>0?qty:0;
}

function stock(g){
 if(g.fixedLootDeck||g.sealedLootDeck||g.scriptedLootDeck)return [];
 return Array.isArray(g.lootDeck)?g.lootDeck:[];
}

function availableMaterial(g,hero,id){
 const item=merchant()?.definition(id,'loot');
 if(!item||item.quest||item.consumable)return null;
 const available=stock(g).reduce((sum,entry)=>sum+countLoot(entry,id),0);
 const inventory=g.inventory?.[hero]||[];
 if(!Array.isArray(inventory))return null;
 const owned=inventory.reduce((sum,entry)=>entry?.kind==='loot'&&entry.id===id?sum+Number(entry.qty):sum,0);
 if(!Number.isSafeInteger(owned)||owned<0)return null;
 const maxQuantity=Math.min(available,Number(item.stack)-owned);
 if(!Number.isSafeInteger(maxQuantity)||maxQuantity<1)return null;
 return {id,name:item.name,rarity:item.rarity,available,maxQuantity};
}
function materialOption(g,hero,id){
 const material=availableMaterial(g,hero,id);
 if(!material||!['Common','Uncommon'].includes(material.rarity))return null;
 return {...material,maxQuantity:Math.min(material.maxQuantity,material.rarity==='Common'?2:1)};
}

function gatheringAvailability(g,hero,{canGatherAt}={}){
 const error=validatePreparation(g,hero,'DT05');
 if(error)return {error,options:[],notices:[]};
 const notices=[];
 let accessible=false;
 const options=sources.flatMap(source=>{
  const access=gatheringSource(g,hero,source,canGatherAt);
  if(access.notice)notices.push(access.notice);
  if(!access.available)return [];
  accessible=true;
  const materials=source.materials.map(id=>materialOption(g,hero,id)).filter(Boolean);
  if(!materials.length)return [];
  return [{sourceId:source.id,locationId:source.locationId,name:source.name,region:source.region,materials}];
 });
 return {options,notices,error:options.length||notices.length?null:accessible
  ?'Accessible sources have no available material copies that this Hero can carry.'
  :'Visit an accessible mapped Gathering source.'};
}

function mappedGatherSources(materialId){
 return sources.filter(source=>source.materials.includes(materialId))
  .map(({id,locationId,name,region})=>({id,locationId,name,region}));
}

function gatherOptions(g,hero,options){
 return gatheringAvailability(g,hero,options).options;
}

function takeCopies(deck,id,amount){
 const kept=[];
 for(const entry of deck){
  const count=countLoot(entry,id),taken=Math.min(amount,count);
  if(taken===0)kept.push(entry);
  else if(taken<count)kept.push({...entry,qty:count-taken});
  amount-=taken;
 }
 return kept;
}
function transferMaterial(g,hero,id,quantity){
 const lootDeck=takeCopies(stock(g),id,quantity);
 const inventory=copy(g.inventory?.[hero]||[]);
 const stack=inventory.find(entry=>entry?.kind==='loot'&&entry.id===id&&!entry.quest&&!entry.bound&&!entry.sealed);
 if(stack)stack.qty=Number(stack.qty)+quantity;
 else inventory.push({key:'loot:'+id,kind:'loot',id,qty:quantity});
 return {lootDeck,inventory};
}

// An authored activity selects the exact eligible material. This pure planner
// checks shared stock and capacity before that activity commits its transaction.
function planMaterial(g,hero,id,quantity){
 const material=availableMaterial(g,hero,id);
 if(!material||!Number.isSafeInteger(quantity)||quantity<1||quantity>material.maxQuantity)return {error:'Choose a quantity within the available stock and inventory limit.'};
 return transferMaterial(g,hero,id,quantity);
}

function gather(g,hero,choice,{canGatherAt}={}){
 const {token:expectedToken,sourceId,materialId,quantity}=choice||{};
 if(typeof expectedToken!=='string')return {error:'Choose this activity from the current Downtime.'};
 const invalid=validatePreparation(g,hero,'DT05',expectedToken);
 if(invalid)return {error:invalid};
 const source=sources.find(row=>row.id===sourceId);
 const access=source&&gatheringSource(g,hero,source,canGatherAt);
 if(!access?.available)return {error:`This gathering source is unavailable.${access?.notice?' '+access.notice:''}`};
 if(!source.materials.includes(materialId))return {error:'Choose a material listed for this source.'};
 const material=materialOption(g,hero,materialId);
 if(!material||!Number.isSafeInteger(quantity)||quantity<1||quantity>material.maxQuantity)return {error:'Choose a quantity within the available stock and inventory limit.'};

 const {lootDeck,inventory}=transferMaterial(g,hero,materialId,quantity);
 const result=recordPreparation(g,hero,'DT05',expectedToken,{sourceId,materialId,quantity});
 if(result.error)return result;
 g.lootDeck=lootDeck;
 g.inventory={...g.inventory,[hero]:inventory};
 return {...result,sourceId,materialId,quantity};
}

return {preparationKey,runeChapelAccessKey,rememberRuneChapelVisit,token,previousAttempt,state,validatePreparation,recordPreparation,gatheringAvailability,gatherOptions,mappedGatherSources,gather,planMaterial,villageServiceState,useVillageService,
 bannerTurnInOp,bannerTurnInType,ledgerTurnInType,questBoardItems,questBoardOffer,turnInQuestBoardItem,questBoardBannerOffer,
 turnInBannerScrap,turnInMerchantLedger,lootStock:stock,lootCopyCount:countLoot,takeLootCopies:takeCopies};
});
