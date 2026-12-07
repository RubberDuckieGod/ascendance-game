/* Abandoned Pack, Hunter's Cache and Hidden Alcove Search loot. */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(
  ()=>node?require('./encounter-effects-v1070.js'):root.ascEncounterEffects1070,
  ()=>node?require('./masterworks-downtime-rules-1061.js'):root.ascMasterworksDowntime1061,
  ()=>node?require('./first-visit-rules-v1061.js'):root.ascFirstVisit1061,
  ()=>node?require('./status-rules-33627.js'):root.ascStatusRules33627
 );
 if(node)module.exports=api;else root.ascSearchPackCache1061=api;
})(globalThis,(encounters,stockRules,firstVisit,status)=>{
'use strict';
const packId='SD003',cacheId='SD008',alcoveId='SD018';
const terrain={
 [packId]:['forest','road','plains'],
 [cacheId]:['forest','hills','cave'],
 [alcoveId]:['cave','ruins','crypt'],
};
const handles=id=>Object.hasOwn(terrain,id);
function eligible(id,tile){
 if(!handles(id)||!tile)return false;
 const tags=[tile.terrain,tile.type,tile.traits,tile.keywords,tile.poi,tile.resources].flat().filter(Boolean)
  .flatMap(field=>String(field).split(/[;|]/)).map(tag=>tag.trim().toLowerCase());
 return tags.some(tag=>terrain[id].includes(tag==='cavern'&&id!==alcoveId?'cave':tag));
}
function signalCaptainSource(game,tile,cardId,severity){
 return game?.campaign?.currentQuest==='Q004'&&tile?.id==='L006'&&cardId==='EN001'&&Number(severity)>=7;
}
function recordLocalSignalCaptainDefeat(game,enemy){
 const id=enemy.roomEnemyId3301||enemy.enemyUid1074;
 if(!id)return;
 for(const battle of game.goblinSignalLocalBattles1061||[]){
  if(battle.captainId===id)battle.captainDefeated=true;
 }
}
function drawLoot(game,hero,tile,roll,{physical=false,signalCaptain=false}={}){
 const E=encounters(),M=stockRules(),stock=physical&&!signalCaptain?(game.lootDeck??[]):M.lootStock(game);
 const matches=E.locationLootFilter(tile);
 const choices=[];
 let total=0;
 for(const row of stock){
  const id=typeof row==='string'?row:row?.id,definition=E.LOOT[id];
  const banner=signalCaptain&&physical&&signalCaptainSource(game,tile,'EN001',7)&&id==='LT073';
  if(id==='LT151'?!E.availableFirstKingCrown(game,hero,tile):!banner&&!matches(definition,id))continue;
  if(!status().canGainArmorRelic(game,hero,id)||!physical&&!firstVisit().cacheLootFits(game,hero,id,definition.stack))continue;
  const count=M.lootCopyCount(row,id);
  if(!count)continue;
  total+=count;
  choices.push({id,through:total});
 }
 if(!Number.isSafeInteger(total)||total<1||total>=2**48)return {itemId:null};
 const index=roll(total),itemId=choices.find(entry=>index<entry.through).id;
 if(itemId==='LT151'){
  const reward=E.takeFirstKingCrown(game,hero,tile);
  return reward?{itemId,firstKingCrown1061:reward}:{itemId:null};
 }
 game.lootDeck=M.takeLootCopies(stock,itemId,1);
 const rows=((game.inventory??={})[hero]??=[]);
 const limit=E.LOOT[itemId].stack||1;
 const row=rows.find(item=>item.key==='loot:'+itemId&&!item.instanceId&&(!physical||Number(item.qty)<limit));
 if(row)row.qty=Number(row.qty)+1;
 else rows.push({key:'loot:'+itemId,kind:'loot',id:itemId,qty:1});
 const hoard=itemId==='LT153'&&E.settleDragonHoard(game,hero);
 return {itemId,...(hoard?{dragonlordsHoard1061:hoard}:{})};
}
function cabinLoot(game,hero,tile,consumeSearch,roll){
 if(consumeSearch===false||tile.id!=='L036'||tile.wellStockedCabinUsed)return undefined;
 tile.wellStockedCabinUsed=true;
 return drawLoot(game,hero,tile,roll);
}
function prepareHand(cards,uid){
 const used=new Set();
 for(const card of cards.hand){
  if(!card.uid||used.has(card.uid))card.uid=uid();
  used.add(card.uid);
 }
}
function payment(pending,command,cards){
 if(!pending?.token||command?.token!==pending.token)return null;
 if(command.choice==='gold')return {kind:'gold'};
 if(command.choice!=='card'||typeof command.uid!=='string'||!command.uid)return null;
 const matches=cards.hand.filter(card=>card.uid===command.uid);
 return matches.length===1?{kind:'card',uid:matches[0].uid}:null;
}
function pay(game,cards,choice){
 if(choice.kind==='gold'){
  const held=Math.max(0,Number(game.gold||0)),amount=Math.min(5,held);
  game.gold=held-amount;
  return {kind:'gold',amount};
 }
 const [card]=cards.hand.splice(cards.hand.findIndex(row=>row.uid===choice.uid),1);
 cards.discard.push(card);
 return {kind:'card',uid:card.uid,name:card.name||card.id};
}
function recover(game,hero){
 const S=status(),unit=S.body(game,hero),hp=Number(unit.hp);
 const amount=S.withRecovery(unit,()=>S.recoveryAmount(unit,1,{
  capacity:S.maxHp(game,hero)-hp,
  round:game.round
 }));
 if(amount)unit.hp=hp+amount;
 return amount;
}
return {packId,cacheId,alcoveId,handles,eligible,signalCaptainSource,recordLocalSignalCaptainDefeat,drawLoot,cabinLoot,prepareHand,payment,pay,recover};
});
