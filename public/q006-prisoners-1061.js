(function(root,factory){
 const rules=factory(typeof module==='object'&&module.exports?require('./status-rules-33627.js'):root.ascStatusRules33627);
 if(typeof module==='object'&&module.exports)module.exports=rules;
 else root.ascQ006Prisoners1061=rules;
})(globalThis,status=>{
 'use strict';

 const questId='Q006',pensId='L023',safeId='L000';
 const op='Q006_FREE_PRISONER_1061',field='prisonerCustody1061';
 const total=6,rescueTarget=4;
 const opening=['E001','E001','E002','E006'];
 const openingAdds={2:[],3:['E001'],4:['E001','E002']};
 const key=position=>position?`${position.x},${position.y}`:'';
 const revealed=tile=>tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;
 const count=value=>Math.max(0,Math.trunc(Number(value)||0));

 function quest(game){
  const campaign=game?.campaign;
  if(campaign?.currentQuest!==questId||campaign.downtime||campaign.campaignEnded||
     (campaign.questStatus?.[questId]??'Available')!=='Available')return null;
  const state=campaign.genericQuest;
  return state?.id===questId&&!state.resolved?state:null;
 }

 function partySize(game){
  const lock=game.campaign.playerScaling32761?.current;
  const roster=lock?.id===questId&&Array.isArray(lock.heroes)?lock.heroes:game.partyHeroes;
  return Math.max(1,Math.min(4,new Set(roster||[]).size));
 }

 function wave(current){
  const freed=current.rescued+Object.values(current.escorts).reduce((sum,copies)=>sum+copies,0)+1;
  if(!current.alarmClosed&&freed===(current.partySize===1?2:1))return ['E011'];
  if(freed===3)return current.partySize===4?['E002','E001','E001']:['E002','E001'];
  return [];
 }

 function read(game){
  const state=quest(game);
  if(!state?.flags?.pens)return null;
  if(state[field])return state[field];
  // Legacy builds credited a freed prisoner immediately. Keep those credits
  // without assigning anybody new to an escort or reviving an executed token.
  const rescued=Math.min(total,count(state.counters?.rescued));
  const executed=Math.min(total-rescued,count(state.counters?.executed));
  return {captive:total-rescued-executed,rescued,executed,escorts:{},partySize:partySize(game),alarmClosed:rescued>0};
 }

 function snapshot(game){
  const current=read(game);
  if(!current)return null;
  const escorting=Object.values(current.escorts).reduce((sum,copies)=>sum+copies,0);
  const {captive,rescued,executed,escorts}=current;
  return {captive,rescued,executed,escorts:{...escorts},escorting,freed:rescued+escorting};
 }

 function write(game,next){
  const state=quest(game);
  state[field]=next;
  const {captive,freed,rescued,executed}=snapshot(game);
  Object.assign(state.counters??={},{captive,freed,rescued,executed});
 }

 function prepareWave(ids,makeEnemy){
  if(ids.length&&typeof makeEnemy!=='function')return null;
  const enemies=ids.map(id=>makeEnemy(id));
  return enemies.every(enemy=>enemy&&Number(enemy.hp)>0)?enemies:null;
 }

 function reveal(game,tileKey,{makeEnemy,placeEnemy}={}){
  const tile=game?.tiles?.[tileKey],state=quest(game);
  if(!state||state.flags?.pens||!revealed(tile)||tile.id!==pensId)return {changed:false};
  const size=partySize(game);
  const ids=size===1?opening.slice(1):[...opening,...openingAdds[size]];
  const enemies=prepareWave(ids,makeEnemy);
  if(!enemies)return {error:'The Prison Pens defenders are unavailable.'};
  enemies[ids.indexOf('E006')].q006PrisonCaptain1061=true;
  (state.flags??={}).pens=true;
  state.flags.prisonCaptain1061=true;
  (state.revealed??={})[pensId]=true;
  write(game,{captive:total,rescued:0,executed:0,escorts:{},partySize:size,alarmClosed:false});
  const lock=game.campaign.playerScaling32761?.current;
  if(lock?.id===questId)Object.assign(lock,{setupApplied:true,setupLocation:tile.name||'Prison Pens',
   baseEnemies:opening.length,scaledEnemies:ids.length-opening.length,totalOpeningEnemies:ids.length});
  if(placeEnemy)for(const enemy of enemies)placeEnemy(tile,tileKey,enemy);
  else (tile.enemies??=[]).push(...enemies);
  return {changed:true,spawned:ids};
 }

 function release(game,hero,{turnHero=game?.activeHero,passed=false,pending=false,makeEnemy,placeEnemy}={}){
  const current=read(game),unit=status.body(game,hero);
  const tileKey=key(status.position(game,hero)),tile=game?.tiles?.[tileKey];
  if(!current||game.phase!=='Hero Phase'||turnHero!==hero||passed||game.passedHeroes32521?.[hero]||
     !game.partyHeroes?.includes(hero)||!(Number(unit?.hp)>0)||!revealed(tile)||tile.id!==pensId)
   return {error:'Free a Prisoner during your own living Hero turn in the Prison Pens.'};
  if(pending)return {error:'Resolve the current effect before freeing a Prisoner.'};
  const actionError=status.actionError(unit);
  if(actionError)return {error:actionError};
  if(Number(unit.actions||0)-Number(unit.attackOnlyActions||0)<1)return {error:'Freeing a Prisoner requires 1 Action.'};
  if(!current.captive)return {error:'No captive Prisoner remains in the Prison Pens.'};
  const spawned=wave(current),enemies=prepareWave(spawned,makeEnemy);
  if(!enemies)return {error:'The Prison Pens reinforcements are unavailable.'};
  const escorts={...current.escorts,[hero]:(current.escorts[hero]||0)+1};
  write(game,{...current,captive:current.captive-1,escorts,alarmClosed:current.alarmClosed||spawned.includes('E011')});
  unit.actions--;
  if(placeEnemy)for(const enemy of enemies)placeEnemy(tile,tileKey,enemy);
  else if(enemies.length)(tile.enemies??=[]).push(...enemies);
  return {cost:1,hero,tileKey,following:escorts[hero],rescued:current.rescued,spawned:[...spawned]};
 }

 function arrive(game,hero,fromKey,toKey){
  const current=read(game),quantity=current?.escorts[hero]||0,tile=game?.tiles?.[toKey],unit=status.body(game,hero);
  if(!quantity||!fromKey||fromKey===toKey||key(status.position(game,hero))!==toKey||
     !revealed(tile)||tile.id!==safeId||!(Number(unit?.hp)>0)||status.offBoard(unit))return 0;
  const escorts={...current.escorts};
  delete escorts[hero];
  write(game,{...current,rescued:current.rescued+quantity,escorts});
  return quantity;
 }

 function arrivals(before,next){
  if(!quest(before)||!quest(next))return [];
  const saved=[];
  for(const hero of next.partyHeroes||[]){
   const count=arrive(next,hero,key(status.position(before,hero)),key(status.position(next,hero)));
   if(count)saved.push({hero,count});
  }
  return saved;
 }

 function preserve(before,next,{freshAttempt=false}={}){
  const old=quest(before),campaign=next?.campaign;
  if(freshAttempt||!old||campaign?.currentQuest!==questId||campaign.downtime||
     campaign.questStatus?.[questId]==='Completed')return;
  const state=campaign.genericQuest?.id===questId?campaign.genericQuest:(campaign.genericQuest={id:questId});
  state.resolved=false;
  if(!old.flags?.pens){
   if(state.flags){delete state.flags.pens;delete state.flags.prisonCaptain1061;}
   delete state[field];
   for(const key of ['captive','freed','rescued','executed'])if(state.counters)delete state.counters[key];
   return;
  }
  (state.flags??={}).pens=true;
  if(old.flags.prisonCaptain1061)state.flags.prisonCaptain1061=true;
  else delete state.flags.prisonCaptain1061;
  write(next,JSON.parse(JSON.stringify(read(before))));
 }

 function victory(game){
  const current=snapshot(game);
  if(!current||current.rescued<rescueTarget)return false;
  const modern=!!quest(game).flags?.prisonCaptain1061;
  return !Object.values(game.tiles||{}).some(tile=>(tile.enemies||[]).some(enemy=>Number(enemy.hp)>0&&
   (enemy.q006PrisonCaptain1061||!modern&&(enemy.enemyId==='E006'||enemy.workbookId==='E006'||/\bCaptain\b/i.test(enemy.name||'')))));
 }

 function executeCaptive(game,roll){
  const current=read(game);
  if(!current?.captive||typeof roll!=='function')return false;
  const occupied=(game.partyHeroes||[]).some(hero=>{
   const unit=status.body(game,hero),tile=game.tiles?.[key(status.position(game,hero))];
   return unit&&!status.offBoard(unit)&&revealed(tile)&&tile.id===pensId;
  });
  if(occupied||roll()!==6)return false;
  write(game,{...current,captive:current.captive-1,executed:current.executed+1});
  return true;
 }

 const failed=game=>(read(game)?.executed??0)>=4;

 return {op,field,total,rescueTarget,quest,snapshot,reveal,release,arrive,arrivals,preserve,victory,executeCaptive,failed};
});
