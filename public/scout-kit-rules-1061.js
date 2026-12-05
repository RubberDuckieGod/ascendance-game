(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const rules=factory(node?require('./location-quest-rules-33627.js'):root.ascLocationQuestRules33627);
 if(node)module.exports=rules;else root.ascScoutKitRules1061=rules;
})(globalThis,locations=>{
'use strict';

// Some Quest objectives are wired directly to specific reveals, rather than
// represented in the campaign's objective-token or gate state.
const fixedObjectiveSites={
 Q001:['L006'],Q002:['L010','L047'],Q003:['L017'],Q004:['L019'],Q005:['L019'],
 Q006:['L023'],Q007:['L047'],Q009:['L023'],Q010:['L020'],Q011:['L021'],
 Q013:['L055'],Q015:['L073'],Q016:['L064'],Q017:['L075'],Q018:['L085'],
 Q019:['L081','L082','L084'],Q021:['L086'],Q023:['L085','L086'],Q027:['L100'],
 Q031:['L115'],Q035:['L122','L123'],Q038:['L132','L138'],Q039:['L139'],Q043:['L153'],Q045:['L155'],Q047:['L157','L158','L159','L160'],
 Q051:['L175','L176'],Q055:['L186','L189'],Q056:['L188'],Q057:['L190','L191'],Q059:['L197','L198'],Q063:['L208','L211'],
 Q060:['L196','L197'],Q061:['L211'],Q067:['L226'],Q071:['L233']
};
const maelstromRoute=['L180','L185','L186','L187'];
const deepheartRoute=['L194','L195','L196'];
const zenithRoute=['L228','L229','L230','L231','L232'];
const buriedCitySites=['L079','L080','L081','L082','L083','L084'];
const guildhallCacheSites=['L076','L077','L078','L084'];
const cardId=tile=>locations.cardId(tile);

function lastNeededCard(game,tile,qualifies,remaining){
 if(remaining<=0||!qualifies(tile))return false;
 const candidates=new Set((game.pool||[]).filter(qualifies).map(cardId));
 return candidates.has(cardId(tile))&&candidates.size<=remaining;
}

function protectedLocation(game,tile){
 const campaign=game?.campaign,id=cardId(tile),quest=campaign?.currentQuest;
 if(!quest||!id||campaign.questStatus?.[quest]==='Completed')return false;
 if(fixedObjectiveSites[quest]?.includes(id))return true;

 const questState=[campaign.c34Quest,campaign.c56Quest].find(state=>state?.id===quest);
 if(questState?.flags?.gated?.[id])return true;
 if(Object.values(questState?.objectives||{}).some(objective=>objective?.loc===id&&Number(objective.hp)>0))return true;

 const generic=campaign.genericQuest?.id===quest?campaign.genericQuest:null;
 if(quest==='Q016')return Object.hasOwn(generic?.flags?.suspects||{},id);
 if(quest==='Q022'){
  const flags=generic?.flags||{},counters=generic?.counters||{};
  return lastNeededCard(game,tile,candidate=>Object.hasOwn(flags.districts||{},cardId(candidate)),Number(counters.need||3)-Number(counters.saved||0));
 }
 if(quest==='Q004'){
  const forest=candidate=>candidate?.id!=='L019'&&(candidate?.terrain==='Forest'||candidate?.traits?.includes('Forest'));
  return lastNeededCard(game,tile,forest,3-Number(generic?.counters?.trails||0));
 }
 if(quest==='Q008')return lastNeededCard(game,tile,candidate=>['L019','L020'].includes(cardId(candidate))||candidate?.traits?.some(trait=>/Goblin Structure/i.test(trait)),2-Number(generic?.counters?.engines||0));
 if(quest==='Q017'){
  const flags=generic?.flags||{},revealed=flags.cacheLocs?.length||0;
  if(flags.cellarUnlocked&&flags.cellarEntrance1061===id&&!revealed)return true;
  return lastNeededCard(game,tile,candidate=>guildhallCacheSites.includes(cardId(candidate)),Number(generic?.counters?.cacheTarget||3)-revealed);
 }
 if(quest==='Q023')return lastNeededCard(game,tile,candidate=>buriedCitySites.includes(cardId(candidate)),3-Number(generic?.flags?.buriedReveals||0));
 if(quest==='Q035')return lastNeededCard(game,tile,candidate=>locations.q035Qualifying.includes(cardId(candidate)),locations.q035RevealNeed(game)-locations.q035RevealedRoute(game).length);
 if(quest==='Q039')return lastNeededCard(game,tile,candidate=>['L137','L138'].includes(cardId(candidate)),1-Object.values(game.tiles||{}).filter(location=>['L137','L138'].includes(cardId(location))&&location.revealed!==false&&!location.unrevealed&&!location.faceDown).length);
 if(quest==='Q038')return lastNeededCard(game,tile,candidate=>locations.q038Wilderness.includes(cardId(candidate)),3-locations.q038RevealedWilderness(game).length);
 if(quest==='Q055')return lastNeededCard(game,tile,candidate=>maelstromRoute.includes(cardId(candidate)),3-locations.q055RouteIds(game).length);
 if(quest==='Q059')return lastNeededCard(game,tile,candidate=>deepheartRoute.includes(cardId(candidate)),locations.q059RouteNeed(game)-locations.q059RouteIds(game).length);
 if(quest==='Q071'){
  const gate=questState?.flags?.gated?.L233;
  const required=Number(gate?.c56GateNeed||4),revealed=zenithRoute.filter(location=>questState?.flags?.revealed?.[location]).length;
  return !!gate&&lastNeededCard(game,tile,candidate=>zenithRoute.includes(cardId(candidate)),required-revealed);
 }
 return false;
}

function compassAvailable(game,hero,tile){
 const held=(game?.inventory?.[hero]||[]).some(row=>row.kind==='loot'&&row.id==='LT136'&&Number(row.qty)>0);
 if(!tile||!held||game.phase!=='Hero Phase'||game.campaign?.downtime||game.campaign?.campaignEnded||
    Number(game.relicQuest3304?.compassUsed?.[hero])===Number(game.round))return false;
 // The pending draw has left the pool, but still counts when it is the last Quest option.
 return !protectedLocation({...game,pool:[tile,...(game.pool||[])]},tile);
}

return {protectedLocation,compassAvailable};
});
