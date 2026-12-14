// EQ028 Master’s Craft. Capture the wearer when the Encounter card enters play.
(function(root){
 'use strict';
 const node=typeof module==='object'&&module.exports;
 const load=(path,key)=>node?require(path):root[key];
 const status=()=>load('./status-rules-33627.js','ascStatusRules33627');
 const world=()=>load('./enemy-world-v1074.js','ascEnemyWorld1074');
 const healing=()=>load('./healing-summons-rules-33627.js','ascHealingSummonsRules33627');
 const field='firstForgeMasterCraft1061',choiceOp='FIRST_FORGE_MASTER_CRAFT_1061',moveOp='FIRST_FORGE_SWIFT_CRAFT_1061';
 const options=Object.freeze([
  Object.freeze({id:'attack',label:'+1 Attack',description:'Gain +1 Attack for this Encounter.'}),
  Object.freeze({id:'armor',label:'+1 Armor',description:'Gain +1 Armor for this Encounter.'}),
  Object.freeze({id:'swift',label:'Swift Craft',description:'Take one Move Action without spending its base Action during each of your turns this Encounter.'})
 ]);
 const scope=game=>JSON.stringify([game?.campaign?.instanceId32537||'',game?.campaign?.currentQuest||'',
  game?.questTransitionAuthority33626?.epoch??0,game?.campaign?.questAttempt??0]);
 const state=game=>game?.[field]?.scope===scope(game)?game[field]:null;
 const exactEncounter=pending=>Number.isSafeInteger(pending?.encounterSerial33621)&&pending.encounterSerial33621>0&&
  /^EN\d{3}$/.test(pending.card?.id||'');
 function wears(game,hero){
  const S=status(),unit=S.body(game,hero);
  return game.partyHeroes?.includes(hero)&&Number(unit?.hp)>0&&!S.offBoard(unit)&&S.wearWeapon(game,hero,'EQ028');
 }
 function opening(game,pending){
  if(!exactEncounter(pending))return null;
  const row=state(game)?.openings?.[pending.encounterSerial33621];
  return row?.encounterId===pending.card.id?row:null;
 }
 function begin(game,pending){
  if(!exactEncounter(pending)||state(game)?.openings?.[pending.encounterSerial33621])return null;
  const hero=wearer(game);
  if(!hero)return null;
  const row={serial:pending.encounterSerial33621,encounterId:pending.card.id,hero,mode:null};
  const ledger=state(game)||(game[field]={scope:scope(game),openings:{},combat:null});
  ledger.openings[row.serial]=row;
  return row;
 }
 function wearer(game){
  const wielders=(game?.partyHeroes||[]).filter(hero=>wears(game,hero));
  // A Legendary Artifact has a single physical copy. Do not guess which Hero
  // owns it if a legacy save somehow contains conflicting slots.
  return wielders.length===1?wielders[0]:null;
 }
 function offer(game,hero){
  if(!wears(game,hero))return null;
  return Object.values(state(game)?.openings||{}).find(row=>row.hero===hero&&!row.mode)||null;
 }
 function awaiting(game,pending){
  const row=opening(game,pending);
  return row&&!row.mode&&wears(game,row.hero)?row:null;
 }
 function choose(game,hero,pending,mode){
  const row=opening(game,pending);
  if(!row||row.hero!==hero||!wears(game,hero))return {error:'Only the equipped Hero may choose for this Encounter.'};
  if(!options.some(option=>option.id===mode))return {error:'Choose Attack, Armor, or Swift Craft.'};
  if(row.mode)return row.mode===mode?{duplicate:true,mode}:{error:'Master’s Craft was already chosen for this Encounter.'};
  row.mode=mode;
  return {mode};
 }
 function finish(game,pending,token=null){
  const row=opening(game,pending);
  if(!row)return false;
  const ledger=state(game);
  if(token&&row.mode&&living(game,token))
   ledger.combat={...row,token};
  delete ledger.openings[row.serial];
  return true;
 }
 const living=(game,token)=>Object.values(game.tiles||{}).some(tile=>(tile.enemies||[]).some(enemy=>
  enemy.encounterToken===token&&Number(enemy.hp)>0));
 function active(game,hero){
  const row=state(game)?.combat;
  return row?.hero===hero&&row.mode&&wears(game,hero)&&living(game,row.token)?row:null;
 }
 function modifier(game,hero,mode,pending=null){
  if(!wears(game,hero))return 0;
  const row=pending?opening(game,pending):active(game,hero);
  return Number(row?.hero===hero&&row.mode===mode);
 }
 function swiftTurn(game,hero){
  const row=active(game,hero),unit=status().body(game,hero),activation=unit?.statusActivation33627;
  if(row?.mode!=='swift'||game.phase!=='Hero Phase'||game.campaign?.downtime||game.campaign?.campaignEnded||
     game.passedHeroes32521?.[hero]||(game.roomAuthority3300?.turnHero??game.activeHero)!==hero||
     !activation?.start||activation.start===activation.end||row.swiftUsed===activation.start)return null;
  return {token:row.token,activation:activation.start};
 }
 function spendSwift(game,hero,claim){
  const available=swiftTurn(game,hero);
  if(!available||claim?.token!==available.token||claim.activation!==available.activation)return false;
  active(game,hero).swiftUsed=available.activation;
  return true;
 }
 function moves(game,hero){
  if(!swiftTurn(game,hero))return [];
  const H=healing(),S=status(),W=world();
  const from=W.key(S.position(game,hero)),here=game.tiles?.[from];
  const firstVisit=load('./first-visit-rules-v1061.js','ascFirstVisit1061');
  const extras=load('./party-resource-extras-v1058.js','ascPartyResourceExtras1058');
  if(!here||H.hasPending(game,hero)||firstVisit.blocking(game,hero)||extras.pending(game)||extras.moveBlocked(game,hero))return [];
  const unit=S.body(game,hero),available=Number(unit.actions||0)-Number(unit.attackOnlyActions||0);
  const legacyCost=(tile,status)=>Number(!!tile[status]&&!tile[`enemy${status.slice(3)}1074`]);
  return H.ordinaryFreeMoves1061(game,hero,{caveInMove:true}).flatMap(row=>{
   const there=row.t,mirageKey=`${game.round}:${hero}:${row.key}`;
   const legacyMirage=game.campaign?.currentQuest!=='Q071'&&legacyCost(there,'c56Mirage')&&
    !game.campaign?.parity3360?.miragePaid?.[mirageKey];
   const cost=row.cost+legacyCost(here,'c56Gale')+legacyCost(here,'c56Flood')+legacyCost(there,'c56Flood')+
    legacyCost(here,'c56Crushed')+legacyCost(there,'c56Crushed')+Number(legacyMirage);
   return cost<=available?[{...row,cost,from,tileKey:row.key,name:there.name||row.key,mirageKey:legacyMirage?mirageKey:null}]:[];
  });
 }
 function move(game,hero,{tileKey,choices={},...claim}={},context={}){
  const available=swiftTurn(game,hero);
  if(!available||claim.token!==available.token||claim.activation!==available.activation)return {error:'Swift Craft is unavailable in this Hero turn.'};
  const plan=moves(game,hero).find(row=>row.tileKey===tileKey);
  if(!plan)return {error:'Choose a legal adjacent revealed Location and pay any additional Move costs.'};
  const entry=load('./quick-strike-rules-1061.js','ascQuickStrike1061').entryOptions(game,hero,tileKey);
  if(!choices||typeof choices!=='object'||Array.isArray(choices)||entry.fog&&!['Hidden','Armor'].includes(choices.fog))
   return {error:'Choose the required Swift Craft entry benefit.'};
  const H=healing(),S=status(),W=world(),unit=S.body(game,hero);
  const [x,y]=tileKey.split(',').map(Number),entryChoices={[hero]:{fog:entry.fog?choices.fog:undefined,
   wildGrowth:entry.wildGrowth&&choices.wildGrowth===true}};
  spendSwift(game,hero,claim);
  unit.actions-=plan.cost;unit.difficultPrepared=false;
  if(plan.sureFooting)load('./merchant-terrain-rules-33627.js','ascMerchantTerrainRules33627').terrainFree(game,hero,game.tiles[plan.from],true);
  if(plan.mirageKey){
   game.campaign.parity3360??={};
   (game.campaign.parity3360.miragePaid??={})[plan.mirageKey]=true;
  }
  load('./encounter-effects-v1070.js','ascEncounterEffects1070').settleMoveTax(game,plan.hazards);
  load('./tower-shield-1061.js','ascTowerShield1061').record(game,hero);
  S.recordMoveActions(game,hero,plan.moveActions);
  Object.assign(S.position(game,hero),{x,y});
  W.heroMoved(game,hero,plan.from,{...context,arrowsMove:plan.arrows,caveInDeparture:plan.caveInDeparture,vanguardMove:true});
  H.entryPassives(game,[hero],tileKey,{entryChoices},{...context,actor:hero},hero);
  const entryReceipt=H.makeEntryReceipt(game,hero,tileKey,context);
  const message=`Swift Craft: ${hero} enters ${plan.name}${plan.cost?` for ${plan.cost} additional Action${plan.cost===1?'':'s'}`:''}.`;
  if(context.log)context.log(message);else (game.adventureLog??=[]).unshift(message);
  return {cost:plan.cost,swiftCraft:{...available,tileKey},entryReceipt,patchChanged:true,enemyEntries1074:[{hero,fromKey:plan.from,toKey:tileKey}]};
 }
 function preserve(before,next,{freshAttempt=false}={}){
  const saved=state(before);
  if(saved&&!freshAttempt&&saved.scope===scope(next))next[field]=JSON.parse(JSON.stringify(saved));
  else delete next[field];
 }
 const api={field,choiceOp,moveOp,options,scope,wearer,begin,opening,offer,awaiting,choose,finish,modifier,swiftTurn,spendSwift,moves,move,preserve};
 if(node)module.exports=api;else root.ascFirstForgeMasterCraft1061=api;
})(globalThis);
