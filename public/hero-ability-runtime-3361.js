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
function trailblazerScope(game){
  const round=game?.round,room=mpRoom,mode=mpMode,online=mode==='remote'&&!!room;
  const turn=()=>window.ascRoomTurn33618?.state?.();
  const socket=online?mpSocket:null,activation=online?turn()?.activationSeq:null;
  const questKey=live=>JSON.stringify([live.campaign?.instanceId32537,live.campaign?.currentQuest,
    live.questTransitionAuthority33626?.epoch??0]);
  const quest=online&&game?questKey(game):null;
  return {online,current(){
    const live=G();
    if(!live||mpMode!==mode||mpRoom!==room||live.round!==round||live.phase!=='Hero Phase')return false;
    if(!online)return live===game;
    const active=turn();
    return !!socket&&mpSocket===socket&&mpJoinReady&&mpConnected()&&mpRole==='Rowan'&&questKey(live)===quest&&
      active?.turnHero==='Rowan'&&Number.isSafeInteger(activation)&&active.activationSeq===activation&&
      Number(active.round)===Number(round)&&active.phase==='Hero Phase'&&!active.resolving&&!active.passed?.Rowan;
  }};
}
function inspectionPending(game){return game===G()&&!!inspection?.current();}
const poolOrder=deck=>JSON.stringify(deck?.map(tile=>tile.id));
async function triggerTrailblazer(scope=trailblazerScope(G()),placement=null){
  const game=G(),picker=window.ascGameChoice;
  if(!game||!pool()?.length||!picker||usedThisRound()||inspectionPending(game))return false;
  const controller=new AbortController(),signal=controller.signal;
  const current=()=>!signal.aborted&&scope.current()&&
    (!placement||G()?.tiles?.[placement.siteKey]?.id===placement.tileId);
  if(!current())return false;
  const request={current};inspection=request;
  const L=heroLevel('Rowan'),name=L>=5?'Master Trailblazer':L>=3?'Improved Trailblazer':'Trailblazer';
  const watch=setInterval(()=>{
    if(!current()){clearInterval(watch);controller.abort();}
  },100);
  let used=false;
  try{
    const revealInspection=window.pendingCommandingViewInspection1061?.(game,placement?.siteKey);
    if(revealInspection){
      await revealInspection;
      if(!current()||!pool()?.length||usedThisRound())return false;
    }
    const before=poolOrder(pool());
    const use=await picker.confirm({title:name,message:'Rowan may inspect the top of the Exploration Deck after revealing a Location.',
      acceptLabel:L>=3?'Inspect top Locations':'Inspect top Location',declineLabel:'Skip inspection',signal});
    const deck=pool();
    if(!use||!current()||!deck?.length||poolOrder(deck)!==before||usedThisRound())return false;
    markUsed();used=true;
    const [first,second,...rest]=deck;
    let ordered=deck,detail;
    if(L<3){
      const choice=await picker.choose({title:name,message:`Top Location: ${cardLabel(first)}`,options:[
        {id:'top',label:'Leave on top'},
        ...(second?[{id:'bottom',label:'Place on bottom'}]:[]),
      ],cancelLabel:null,signal});
      if(!choice)return false;
      if(choice==='bottom')ordered=[second,...rest,first];
      detail=`Rowan inspects ${first.name} and ${choice==='bottom'?'places it on the bottom':'leaves it on top'} of the Exploration Deck.`;
    }else if(second){
      const choice=await picker.choose({title:name,message:`Top Locations:\n${cardLabel(first)}\n${cardLabel(second)}`,options:[
        {id:'first',label:`Keep ${first.name} on top`},
        {id:'second',label:`Keep ${second.name} on top`},
      ],cancelLabel:null,signal});
      if(!choice)return false;
      const [top,bottom]=choice==='second'?[second,first]:[first,second];
      ordered=[top,...rest,bottom];
      detail=`Rowan leaves ${top.name} on top and places ${bottom.name} on the bottom of the Exploration Deck.`;
    }else detail=`Rowan inspects ${first.name}; it is the only Location remaining and stays on top.`;
    if(!current()||poolOrder(pool())!==before)return false;
    const order=ordered.map(tile=>tile.id);
    if(JSON.stringify(order)!==before){
      if(scope.online){
        const ack=await window.ascExplorationCommand33615?.('EXPLORE_REORDER_POOL',{order},true);
        if(!current()||!ack||ack.rejected||!ack.exploration)return false;
        window.ascExplorationApply33615?.(ack.exploration,'trailblazer');
      }else game.pool.splice(0,game.pool.length,...ordered);
    }
    log(`HERO ABILITY — ${name}: ${detail}`);
    return true;
  }finally{
    clearInterval(watch);
    if(inspection===request)inspection=null;
    if(current()){if(used){markUsed();mpScheduleState();}render();}
  }
}
function wrapPlace(){
  const old=window.place;if(typeof old!=='function'||String(old).includes('TRAILBLAZER3361'))return;
  window.place=async function(option){/* TRAILBLAZER3361 */
    const h=currentRevealHero();
    const game=G(),siteKey=option&&`${option.x},${option.y}`,tileId=pLoc?.id;
    const scope=trailblazerScope(game);
    const eligible=isRowan(h)&&siteKey&&tileId&&!game?.tiles?.[siteKey]&&scope.current();
    const out=await old.apply(this,arguments);
    try{
      if(eligible&&out!==false&&scope.current()&&G()?.tiles?.[siteKey]?.id===tileId)
        triggerTrailblazer(scope,{siteKey,tileId}).catch(error=>diag('TRAILBLAZER_ERROR_3361',{hero:h,error:String(error?.stack||error)}));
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
