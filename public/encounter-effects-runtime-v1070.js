/* One actor-owned resolver for explicit Encounter effects in solo and native rooms. */
(()=>{
'use strict';
let installed=false,busy=false;
const online=()=>typeof mpMode!=='undefined'&&mpMode==='remote'&&mpConnected()&&!!mpRoom;
function install(){
 const R=window.ascEncounterEffects1070;if(installed)return;
 if(!R||!window.ascPartyLoreLive1058||!window.ascBlightEncounter33624||!window.ascHealingSummons33627||!window.ascHotfix1067){setTimeout(install,50);return}installed=true;
 const before=window.resolveEnc;window.resolveEnc=async function(){
  const pending=typeof pEnc==='undefined'?null:pEnc;if(!R.supports(pending))return before.apply(this,arguments);
  if(busy)return {pending:true};if(pending.roomAuthority3305&&!online())return {error:'Reconnect before resolving this Encounter.'};
  const h=pending.roomHero3300||pending.hero||pending.origin?.hero||controlledHero();
  if(online()&&(!pending.roomAuthority3305||h!==mpRole))return {error:'Only the owning Hero may resolve this Encounter.'};
  busy=true;
  try{
   const p={...pending,hero:h,firstVisitTileKey:pending.firstVisitTileKey||(pending.source==='First Visit'&&pending.origin?pending.origin.x+','+pending.origin.y:null),encounterSerial33621:pending.encounterSerial33621||Number(g.mechanics33621?.encounterSerial||0)+1},choices={};
   const env={makeEnemy:id=>{const d=ENEMY_WORKBOOK_320[id];if(!d)return null;return {type:id,workbookId:id,enemyId:id,name:d.name,hp:Number(d.hp),max:Number(d.hp),armor:Number(d.armor),attack:Number(String(d.attack).split('/')[0])||1,move:Number(d.move),range:Number(d.range),behavior:d.behavior,conditions:[],traits:d.traits,abilities:d.abilities,enemyType:d.enemyType,difficulty:d.difficulty}}};
   let preview;
   for(let i=0;i<80;i++){preview=R.resolve(g,p,choices,env);if(!preview.choice)break;const c=preview.choice,raw=prompt(p.card.name+' — '+c.label+'\n'+c.options.map((v,i)=>(i+1)+'. '+v.label).join('\n'),'1');if(raw===null)return {cancelled:true};const v=c.options[Number(raw)-1];if(!v)return {error:'Choose a listed option.'};choices[c.key]=v.value}
   if(preview?.error||preview?.choice||!preview?.game){const error=preview?.error||'Unresolved Encounter choices.';log(error);return {error}}
   let result;
   if(online()){
    const ack=await window.ascExplorationCommand33615('ENCOUNTER_RESOLVE',{encounterChoices1070:choices,encounterSerial33621:p.encounterSerial33621},true);
    if(!ack||ack.rejected){const error=ack?.reason||'The room did not commit this Encounter.';log(error);return {error}}
    const was=window.ascApplyingRoom33621;window.ascApplyingRoom33621=true;
    try{if(ack.state)window.mpHandleMessage({type:'STATE',room:mpRoom,from:'SERVER',data:ack.state});if(ack.resource)window.mpHandleMessage({type:'RESOURCE_STATE',room:mpRoom,from:'SERVER',data:ack.resource});if(ack.heroState)window.mpHandleMessage({type:'HERO_STATE',room:mpRoom,from:'SERVER',data:ack.heroState});if(ack.exploration)window.ascExplorationApply33615?.(ack.exploration,'encounter-effect-1070');window.ascResourceLedger33621?.rebase?.();window.ascHeroLedger33621?.rebase?.('encounter-effect-1070')}finally{window.ascApplyingRoom33621=was}
    result=ack.result;
   }else{
    const old=g.goldLedger1067||window.ascHotfix1067.ledger(g);window.ascHotfix1067.ledger(preview.game,old,{source:'Encounter reward / cost',hero:h,cardId:p.card.id,detail:p.card.name});
    Object.assign(g,preview.game);result=preview.result;if(p.firstVisitTileKey)window.ascFirstVisit1061?.finish?.(g,p.firstVisitTileKey);
   }
   if(pEnc===pending||pEnc?.card?.id===p.card.id)pEnc=null;document.querySelector('#encPanel')?.classList.add('hidden');
   for(const message of result?.messages||[])log(p.card.name+': '+message);
   log('Encounter resolved: '+p.card.id+' '+p.card.name+'.');render();if(!online())mpScheduleState();
   if(p.card.id==='EN038'&&g.activeMerchant?.sourceCard==='EN038'){window.openInventoryScreen?.('merchant');window.switchInventoryScreen?.('merchant')}
   return result;
  }finally{busy=false;render()}
 };
 const button=document.getElementById('resolveEnc');if(button)button.onclick=()=>window.resolveEnc();
 window.ascEncounterEffectsRuntime1070={ready:()=>installed,pending:()=>busy};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
