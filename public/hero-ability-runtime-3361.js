(()=>{
'use strict';
const V='3.36.1';
let inspection=null;
function G(){try{return typeof g!=='undefined'?g:(globalThis.g||null)}catch(_){return globalThis.g||null}}
function heroLevel(h){try{return Number(globalThis.ascLevel3360?.level?.(h)||G()?.levels?.[h]||1)}catch(_){return Number(G()?.levels?.[h]||1)}}
function display(h){try{return typeof heroDisplayName==='function'?heroDisplayName(h):h}catch(_){return h}}
function isRowan(h){return h==='Rowan'}
function pool(){let gg=G();return Array.isArray(gg?.pool)?gg.pool:null}
function cardLabel(t){return `${t?.id||'Location'} — ${t?.name||'Unknown Location'}`}
function currentRevealHero(){
  let gg=G();
  try{
    if(gg?.specialLocationReveal?.hero)return gg.specialLocationReveal.hero;
    if(gg?.pendingExploreHero3257)return gg.pendingExploreHero3257;
    if(gg?.oldRangerSignalReveal32562&&typeof controlledHero==='function')return controlledHero();
    return typeof controlledHero==='function'?controlledHero():gg?.activeHero;
  }catch(_){return gg?.activeHero}
}
function usedThisRound(){let gg=G();return Number(gg?.heroAbilityRuntime3361?.rowanTrailblazerRound||0)===Number(gg?.round||0)}
function markUsed(){let gg=G();if(!gg)return;gg.heroAbilityRuntime3361=gg.heroAbilityRuntime3361||{};gg.heroAbilityRuntime3361.rowanTrailblazerRound=Number(gg.round||0)}
function inspectionPending(game){return inspection?.game===game;}
async function triggerTrailblazer(){
  const game=G(),picker=window.ascGameChoice;
  if(!game||!pool()?.length||!picker||usedThisRound()||inspectionPending(game))return false;
  const round=game.round,room=mpRoom,mode=mpMode,online=mode==='remote'&&!!room;
  const turn=()=>window.ascRoomTurn33618?.state?.();
  const activation=online?turn()?.activationSeq:null;
  const current=()=>G()===game&&game.round===round&&game.phase==='Hero Phase'&&mpRoom===room&&mpMode===mode&&
    (!online||mpConnected()&&mpRole==='Rowan'&&turn()?.turnHero==='Rowan'&&turn()?.activationSeq===activation);
  if(!current())return false;
  const request={game};inspection=request;
  const L=heroLevel('Rowan'),name=L>=5?'Master Trailblazer':L>=3?'Improved Trailblazer':'Trailblazer';
  let used=false;
  try{
    const revealInspection=window.pendingCommandingViewInspection1061?.(game);
    if(revealInspection){
      await revealInspection;
      if(!current()||!pool()?.length||usedThisRound())return false;
    }
    const use=await picker.confirm({title:name,message:'Rowan may inspect the top of the Exploration Deck after revealing a Location.',
      acceptLabel:L>=3?'Inspect top Locations':'Inspect top Location',declineLabel:'Skip inspection'});
    const deck=pool();
    if(!use||!current()||!deck?.length||usedThisRound())return false;
    markUsed();used=true;
    const [first,second,...rest]=deck;
    const before=JSON.stringify(deck.map(tile=>tile.id));
    let ordered=deck,detail;
    if(L<3){
      const keep=await picker.confirm({title:name,message:`Top Location: ${cardLabel(first)}`,
        acceptLabel:'Leave on top',declineLabel:'Place on bottom'});
      if(!keep&&second)ordered=[second,...rest,first];
      detail=`Rowan inspects ${first.name} and ${!keep&&second?'places it on the bottom':'leaves it on top'} of the Exploration Deck.`;
    }else if(second){
      const keepSecond=await picker.confirm({title:name,message:`Top Locations:\n${cardLabel(first)}\n${cardLabel(second)}`,
        acceptLabel:`Keep ${second.name} on top`,declineLabel:`Keep ${first.name} on top`});
      const [top,bottom]=keepSecond?[second,first]:[first,second];
      ordered=[top,...rest,bottom];
      detail=`Rowan leaves ${top.name} on top and places ${bottom.name} on the bottom of the Exploration Deck.`;
    }else detail=`Rowan inspects ${first.name}; it is the only Location remaining and stays on top.`;
    if(!current()||JSON.stringify(pool()?.map(tile=>tile.id))!==before)return false;
    const order=ordered.map(tile=>tile.id);
    if(JSON.stringify(order)!==before){
      if(online){
        const ack=await window.ascExplorationCommand33615?.('EXPLORE_REORDER_POOL',{order},true);
        if(!current()||!ack||ack.rejected||!ack.exploration)return false;
        window.ascExplorationApply33615?.(ack.exploration,'trailblazer');
      }else game.pool.splice(0,game.pool.length,...ordered);
    }
    log(`HERO ABILITY — ${name}: ${detail}`);
    return true;
  }finally{
    if(inspection===request)inspection=null;
    if(G()===game){if(used)mpScheduleState();render();}
  }
}
function wrapPlace(){
  const old=window.place;if(typeof old!=='function'||String(old).includes('TRAILBLAZER3361'))return;
  window.place=async function(){/* TRAILBLAZER3361 */
    const h=currentRevealHero();
    const gg=G(),beforeTiles=Object.keys(gg?.tiles||{}).length;
    const out=await old.apply(this,arguments);
    try{
      // Only a committed placement may trigger the innate. Rejected/cancelled placement must not consume it.
      const afterTiles=Object.keys(G()?.tiles||{}).length;
      if(isRowan(h)&&G()===gg&&afterTiles>beforeTiles&&G()?.phase==='Hero Phase')
        triggerTrailblazer().catch(error=>diag('TRAILBLAZER_ERROR_3361',{hero:h,error:String(error?.stack||error)}));
    }catch(e){try{diag('TRAILBLAZER_ERROR_3361',{hero:h,error:String(e?.stack||e)})}catch(_){}}
    return out;
  };
  // Keep lexical/global references aligned for older inline handlers that call `place(...)` directly.
  try{place=window.place}catch(_){}
}
function install(){wrapPlace();globalThis.ascHeroAbilityRuntime3361={version:V,triggerTrailblazer,usedThisRound,inspectionPending};}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(install,120));else setTimeout(install,120);
setTimeout(install,1200);setTimeout(install,2600);
})();
