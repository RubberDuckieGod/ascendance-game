/* v10.74: connect the shared Enemy rules to real movement, attacks, reactions,
 * Hero activation boundaries and the existing room command ledgers. */
(()=>{
'use strict';
window.ASCENDANCE_RELEASE='10.78';
const Tower=globalThis.ascTowerShield1061,Coordinated=globalThis.ascCoordinatedStrike1061,Charge=globalThis.ascHeroicCharge1061;
const TimeShift=globalThis.ascWandTimeShift1061;
const W=globalThis.ascEnemyWorld1074,A=globalThis.ascEnemyAbilities1074,B=globalThis.ascEnemyBehavior1074,C=globalThis.ascEnemyCatalog1074,S=globalThis.ascStatusRules33627;
if(!W||!A||!B||!C||!S)throw Error('Enemy runtime dependencies are missing.');
const copy=x=>x==null?x:JSON.parse(JSON.stringify(x)),num=(x,d=0)=>Number.isFinite(Number(x))?Number(x):d;
const G=()=>typeof g==='undefined'?null:g,online=()=>typeof mpMode!=='undefined'&&mpMode==='remote'&&typeof mpConnected==='function'&&mpConnected();
let installed=false,damageDepth=0,heroAttack=null,enemyAttack=null,moving=null,draining=false,rendering=false,sequence=0,attackDepth=0,immediatePending=false,immediateWorker=false,activeGrant=null;
let q048Pending=false,q052Pending=false,q054BellPending=false,q056LensPending=false;
let braceStrike=null,overwatchStrike=null,postDamageStrike=null,enemyReactionPrompt=null,immediateJobId=null,immediateJobEnemy=null,explosiveBoltAttempt=null;
let immediatePatienceDefeat=null;
let soloDeathPatienceAttack=false;
const enemyEntryRoutes1074=new WeakMap(),commandedAttacks1061=new WeakMap();
const pendingAldricDefenses1061=new WeakSet();
const dragonfirePhaseHits1061=new WeakMap();
let uncannyStrike=null;
const questEnemyChoice=source=>['Q030','Q039','Q054'].includes(source);
const canonicalEnemyChoice=source=>questEnemyChoice(source)||source==='EQ005'||source===window.ascTemporalStasis1061?.cardId||source===Coordinated.cardId||source===Charge.cardId;
const coordinatedRoomAttempts=new Set();
let localCoordinatedHit=null,localCoordinatedGame=null,localHeroicChargeGame=null;
let heroicChargeBasicActor=null;
const choiceWaiters=new Map(),choiceAnswers=new Map(),enemyChoicePickers=new Map(),questChoicesQueued=new Set();
const pending=[],openActivations=new WeakSet(),hpGuards=new WeakMap(),objectiveGuards=new WeakMap(),baseArmor={},baseAttack={};
const enemyTurns=[],enemyTurnHistory1061=new WeakMap();
function recordImmediatePatienceDefeat(enemy,locationKey,hpBefore,source){
 const game=G(),turnHero=game?.roomAuthority3300?.turnHero;
 if(!immediateWorker||enemy!==immediateJobEnemy||!window.ascMechanicsRules33621?.activeDeathPatience?.(game,turnHero))return;
 const route=enemyEntryRoutes1074.get(enemy);
 immediatePatienceDefeat={enemyId:enemy.roomEnemyId3301,locationKey,hpBefore,source,
  ...(route?.token===immediateJobId?{route:route.keys}: {})};
}
const soloDeathPatienceAttackPending=hero=>hero==='Mordren'&&soloDeathPatienceAttack;
function heroStats(h){const gg=G(),b=S.body(gg,h),row=globalThis.ascHeroStats33628?.get(h,num(gg.levels?.[h],1))||{};return {attack:baseAttack[h]?num(baseAttack[h](),row.attack):num(row.attack)+num(window.equipmentAttack?.(h)),armor:baseArmor[h]?num(baseArmor[h](),row.armor):num(row.armor)+num(window.equipmentArmor?.(h)),maxHp:window.heroMaxHp?.(h)||S.maxHp(gg,h),range:num(window.heroWeaponRange?.(h),h==='Rowan'?2:0),role:typeof HERO_RUNTIME_DATA!=='undefined'?HERO_RUNTIME_DATA[h]?.class||h:h}}
let kindledCast1061=null;
let meteorShardGame1061=null;
let channelCast1061=null;
let duelistTempo1061=null;
function duelistTempoCard1061(hero,card){
 const finale=heroAttack?.attackerId===hero&&heroAttack.duelistTempoFinaleFrame1061;
 if(finale&&card?.id==='H015-020'&&card.uid===finale.cardUid)return true;
 const play=duelistTempo1061;
 return play?.game===G()&&play.hero===hero&&card?.id===play.cardId&&card.uid===play.cardUid;
}
function options(extra={}){return {heroStats,filterEffects,move:true,defer:deferEnemyEffect1061,log:message=>window.log?.(message),
 concussiveStrike:!boundObjectiveRoom()||online()&&G()?.phase==='Hero Phase'&&!immediateWorker,
 sunderingBlow:!boundObjectiveRoom()||online()&&G()?.phase==='Hero Phase'&&!immediateWorker,
 damageHero:abilityHeroDamage1061,
 holdTheLineDamage:localHoldTheLineDamage1061,
 afterHeroDamage:queueStormwoven,afterEnemyHeal:queueDragonfireRecovery1061,
 spawn:(id,k,e)=>{const en=C.byId[id]?window.encounterEnemy320?.(id):null;if(en)return en;return null},questText:typeof QUEST_RUNTIME_DATA!=='undefined'?JSON.stringify(QUEST_RUNTIME_DATA[G()?.campaign?.currentQuest]||{}):'',questEffect,...extra}}
function deferEnemyEffect1061(effect){
 const game=G(),hit=enemyAttack,location=game?.tiles?.[effect.toKey];
 if(effect.type==='moveHero'&&effect.ability==='E010.CrushingBlow'&&effect.forced&&hit?.meta?.melee===true&&
    game?.campaign?.currentQuest==='Q005'&&location?.weatheredMapReveal1061&&
    ['L001','L003'].includes(location.id)&&hit.targetId===effect.targetId&&W.uid(game,hit.en)===effect.sourceUid){
  const hitId=enemyHitId1061(hit.en),hpAfter=heroCurrentHp(effect.targetId);
  if(hitId&&hpAfter>0&&hpAfter<hit.before){
   const route=enemyEntryRoutes1074.get(hit.en);
   const witness={enemyId:hit.en.roomEnemyId3301,hitId,hpBefore:hit.before,hpAfter,
    from:effect.fromKey,to:effect.toKey,...(route&&route.token===equipmentPhaseId()&&route.keys.length>1?{route:route.keys}:{})};
   if(location.id==='L001')effect={...effect,weatheredFreshTracks1061:witness};
   else if(!window.ascLocationQuestRules33627.quietRespiteRecipients(game,effect.toKey).length)
    effect={...effect,weatheredQuietRespite1061:witness};
  }
 }
 pending.push(effect);
 if(effect.type!=='immediateAttack'||effect.sourceUid===effect.attackerUid)return;
 const source=W.find(game,effect.sourceUid,false),attacker=W.find(game,effect.attackerUid,false);
 if(!source||!attacker)return;
 const token=equipmentPhaseId(),route=en=>{
  const mark=enemyEntryRoutes1074.get(en);
  return token&&mark?.token===token?mark.keys:undefined;
 };
 commandedAttacks1061.set(effect,{game,source:source.en,activationToken:effect.activationToken,proof:{
  ability:effect.ability,sourceId:source.en.roomEnemyId3301||source.uid,sourceKey:source.key,attackerFrom:attacker.key,
  sourceRoute:route(source.en),attackerRoute:route(attacker.en),
 }});
}
function context(en,extra={}){return W.context(G(),en,options(extra))}
function handles(en){return !!C.byId[W.enemyId(en)]}
function ownsStormcleaverCounter1061(hero,enemy){
 return postDamageStrike?.stormcleaverCounter1061&&postDamageStrike.hero===hero&&postDamageStrike.enemy===enemy;
}
function patchCatalog(){if(typeof ENEMY_WORKBOOK_320==='undefined')return;for(const r of C.rows){const row=ENEMY_WORKBOOK_320[r.id]??={};Object.assign(row,{...copy(r),attackText:String(r.attack),attack:num(String(r.attack).split('/')[0]),enemyType:r.type,behavior:r.profile,hp:r.hp});}if(typeof WORKBOOK_DATABASE!=='undefined')WORKBOOK_DATABASE.Enemies=C.rows.map(r=>({'Card ID':r.id,'Enemy Name':r.name,'Enemy Type':r.type,'Role':r.role,'Behavior Profile':r.profile,'Difficulty':r.difficulty,'Traits':r.traits,'Keywords':r.keywords,'Health':r.hp,'Attack':r.attack,'Armor':r.armor,'Range':r.rangeText,'Movement':r.move,'Abilities':r.abilities,'Behavior':r.behaviorText}));}
function craneStanceMelee1061(hero,card){
 const game=G();
 return hero==='Kael'&&game?.phase==='Hero Phase'&&S.body(game,hero)?.connectedAttackThisTurn&&
  (card?S.meleeAttackSource(card):!window.isRangedHeroAttack(hero));
}
function currentHeroAttack(en,opts={}){const frame=heroAttack||{};const h=opts.attackerId||frame.attackerId,q=W.find(G(),en),p=h&&W.key(S.position(G(),h)),ranged=opts.ranged??frame.ranged??(p&&q?p!==q.key:false);return {...frame,...opts,attackerId:h,attackerKind:opts.attackerKind||'hero',isAttack:opts.isAttack??!!frame.isAttack,ranged:!!ranged,melee:!ranged,damageType:opts.damageType||frame.damageType||'Physical',eventId:frame.eventId||'ED1074-'+(++sequence)}}
const whetstoneFrames=new WeakMap();
const weaponHitFrames=new WeakSet();
const dragonStrikeFrames=new WeakMap();
const emberEquipmentPrimaryHits1061=new WeakMap();
const recurveBowPrimaryHits1061=new WeakMap();
const basicDragonStrikeFrames1061=new WeakMap();
const basicAscendantStrikeFrames1061=new WeakMap();
const bannerAttackValues=new WeakMap();
const lavaAttackFrames=new WeakMap();
const aldricDefeatCards1061=new Set(['H001-001','H001-002']);
const paidLocalStrikeClaims1061={
 'H001-003':'defensiveSlash1061','H001-004':'pommelStrike1061',
 'H002-001':'quickStrikeCard1061','H002-002':'backstabCard1061','H002-003':'exposeWeaknessCard1061','H002-006':'throwingKnifeCard1061',
 'H002-005':'shadowAmbushCard1061','H002-016':'hitAndRunCard1061','H002-020':'deathFromShadowsCard1061',
};
let aldricDefeatPayment1061=null;
let paidLocalStrikePending1061=null;
function reservePaidLocalStrike1061(id,eventId,recurveCard=false){
 if(paidLocalStrikePending1061?.game===G()&&paidLocalStrikePending1061.eventId===eventId)paidLocalStrikePending1061.id=id;
 else if(recurveCard)paidLocalStrikePending1061={game:G(),eventId,id};
}
function takeAldricDefeatPayment1061(){
 const payment=aldricDefeatPayment1061;
 aldricDefeatPayment1061=null;
 return payment&&payment.game===G()?payment.resolutionId:null;
}
function dragonsteelWindow(hero,enemy){
 const game=G(),frame=heroAttack;
 const bound=boundObjectiveRoom();
 if(frame?.attackerId===hero&&frame.weaponAttack!==true)return null;
 if(bound&&(!online()||frame?.attackerId!==hero||!frame.weaponAttack||immediateWorker||
    game.phase!=='Hero Phase'||game.roomAuthority3300?.turnHero!==hero||!enemy.roomEnemyId3301||
    W.find(game,enemy,false)?.key!==W.key(S.position(game,hero))||
    frame.grant||['H001-003','H001-004','H001-005'].includes(frame.equipmentCard1061)))return null;
 return W.dragonsteelEncounter(game,hero,enemy);
}
function selectDragonStrike(hero,enemy,encounter){
 if(boundObjectiveRoom())dragonStrikeFrames.set(heroAttack,{enemy,encounter});
 else W.recordDragonStrike(G(),encounter);
}
function basicDragonStrikePlan1061(hero,selected,redirectWeaponTarget){
 const game=G();
 if(!W.dragonsteelLongsword(game,hero)||activeGrant||immediateWorker)return null;
 const enemy=redirectWeaponTarget?redirect(selected,{isAttack:true},false):selected;
 if(!enemy||S.isConcealed(enemy))return null;
 const target=W.find(game,enemy,false);
 if(!target||boundObjectiveRoom()&&(!online()||!mpJoinReady||!enemy.roomEnemyId3301||
    target.key!==W.key(S.position(game,hero))))return null;
 const encounter=W.dragonsteelEncounter(game,hero,enemy,{migrateLegacy:false});
 if(!encounter)return null;
 return {enemy,encounter,key:target.key,id:enemy.roomEnemyId3301||target.uid,
  copyId:window.ascEquipmentInstances1061?.equippedAt(game,hero,'Weapon')?.instanceId};
}
function stageBasicDragonStrike1061(selection){
 if(heroAttack?.attackerId===selection.hero&&heroAttack.weaponAttack&&selection.game===G())
  basicDragonStrikeFrames1061.set(heroAttack,selection);
}
function basicAscendantStrikePlan1061(hero,selected,redirectWeaponTarget){
 const game=G();
 if(!W.ascendantStrikeWeapon(game,hero)||activeGrant||immediateWorker)return null;
 const enemy=redirectWeaponTarget?redirect(selected,{isAttack:true},false):selected;
 if(boundObjectiveRoom()&&(!online()||!mpJoinReady||!enemy?.roomEnemyId3301))return null;
 const plan=W.ascendantStrikePlan(game,hero,enemy);
 return plan&&{...plan,enemy,key:W.key(S.position(game,hero)),id:plan.enemyId,health:enemy.hp};
}
function stageBasicAscendantStrike1061(selection){
 if(selection.use&&heroAttack?.attackerId===selection.hero&&heroAttack.weaponId==='EQ012'&&selection.game===G())
  basicAscendantStrikeFrames1061.set(heroAttack,selection);
}
function basicDragonStrikeDecision1061(hero,enemy,encounter){
 const selected=heroAttack&&basicDragonStrikeFrames1061.get(heroAttack);
 if(!selected)return undefined;
 basicDragonStrikeFrames1061.delete(heroAttack);
 const game=G(),target=W.find(game,enemy,false);
 return selected.use&&selected.game===game&&selected.hero===hero&&selected.enemy===enemy&&
  selected.encounter===encounter&&selected.key===target?.key&&selected.id===(enemy.roomEnemyId3301||target?.uid)&&
  selected.copyId===window.ascEquipmentInstances1061?.equippedAt(game,hero,'Weapon')?.instanceId;
}
function noteWhetstone(h,en,weaponId){
 if(heroAttack?.attackerId===h)whetstoneFrames.set(heroAttack,{en,weaponId});
}
const etchedWeaponFrames=new WeakMap(),etchedWeaponHits=new WeakMap(),legacyEtchedCards=new Map();
const etchedCardOrigins=new WeakMap(),etchedCardHits=new WeakMap(),unverifiedEtchingCardCosts=new Set();
const activeRunicCasts=new Map(),savedRunicCasts=new WeakMap(),activeRunicCardPlays=new Set();
let arcaneMissilePlay1061=null,arcaneLensMissile1061=null,arcaneMissileChoice1061=null;
let soloFrostNovaCast1061=null,soloFrostNovaChoice1061=null;
let twinBladesPlay1061=null;
function beginTwinBlades1061(card,mode,targets){
 const game=G(),weapon=game&&W.starterCounterWeapon(game,'Lyra');
 const ballista=globalThis.ascEnemyHeroAttack1074?.arcaneBallistaCopy(game,'Lyra');
 const tempo=game?.equipped?.Lyra?.Accessory?.includes('EQ143');
 if(!game||!weapon&&!ballista&&!tempo&&!online()||card?.id!=='H002-004'||!card.uid||legacyEtchedCards.get('Lyra')?.uid!==card.uid)return;
 const claim={cardUid:card.uid,mode,targets:targets.map(enemy=>enemy.roomEnemyId3301)};
 twinBladesPlay1061={game,weapon,claim};
 if(online()){
  (game.pendingWeaponAttack33621??={}).twinBlades1061=claim;
  window.ascRoomTurn33618?.commitSpent('Lyra','twin-blades-attack-payment:'+card.uid);
 }
}
let arcaneMissileSettlement1061=null;
function reserveArcaneMissile1061(id){
 arcaneMissileSettlement1061={game:G(),room:mpRoom,id};
}
function arcaneMissileRoomPending1061(game=G()){
 if(!game||!boundObjectiveRoom())return false;
 return [arcaneMissileChoice1061,arcaneMissilePlay1061,arcaneMissileSettlement1061].some(play=>
  play?.game===game&&play.room===mpRoom);
}
const heldAreaCards1061={'H014-004':'graveBurst1061','H014-007':'corpseExplosion1061','H005-008':'rainOfArrows1061','H005-004':'longbowVolley1061','H005-020':'arrowStorm1061','H011-006':'infernoOverload1061','H011-002':'lightningLanceOverload1061'};
let heldAreaPlay1061=null,heldAreaPending1061=null,heldArea1061=null;
const infernoAreaFrames1061=new WeakSet();
function withCorpseExplosionArea1061(game,card,servant,resolve){
 return withHeldArea1061(game,card,servant.locationKey,resolve,{servantId:servant.id});
}
function withHeldArea1061(game,card,locationKey,resolve,extra={}){
 const play=heldAreaPlay1061;
 if(play?.game===game&&play.cardUid===card.uid){
  play.claim={cardUid:card.uid,locationKey,targets:(game.tiles[locationKey].enemies||[])
   .filter(enemy=>enemy.hp>0).map(enemy=>enemy.roomEnemyId3301),...extra};
 }
 const prior=heldArea1061;
 heldArea1061={game,cardId:card.id,cardUid:card.uid,locationKey};
 try{return resolve()}finally{heldArea1061=prior}
}
function withInfernoArea1061(game,card,targets,resolve){
 const prior=heldArea1061;
 heldArea1061={game,cardId:card.id,cardUid:card.uid,targets:new Set(targets.map(({en})=>en))};
 try{return resolve()}finally{heldArea1061=prior}
}
function holdingInferno1061(card){
 return card?.id==='H011-006'&&heldAreaPlay1061?.game===G()&&heldAreaPlay1061.cardUid===card.uid&&!!heldAreaPlay1061.claim;
}
const flameWaveAreaFrames1061=new WeakSet();
let flameWaveArea1061=null;
function flameWaveAreaResolving1061(){return flameWaveArea1061?.game===G()}
function withFlameWaveArea1061(card,resolve){
 const game=G(),hero='Malachar',targets=W.flameWaveTargets1061(game);
 if(controlledHero()!==hero||card?.id!=='H011-008'||!cardHand(hero).some(held=>held.id===card.id&&held.uid===card.uid)||!targets.length)
  return false;
 const locationKey=targets[0].key,ids=targets.map(({en})=>en.roomEnemyId3301);
 if(online()&&(!mpJoinReady||ids.some(id=>!id)))return false;
 const prior=flameWaveArea1061,claim={cardUid:card.uid,locationKey,targets:ids};
 const overloadRound=S.body(game,hero).overloadRound;
 flameWaveArea1061={game,cardUid:card.uid,targets:targets.map(({en})=>en)};
 try{
  const result=resolve();
  if(online()&&result){
   if(overloadRound!==game.round&&typeof overloadReinforcedClaims1061!=='undefined'&&
      overloadReinforcedClaims1061.get(game)===Number(game.round))claim.reinforcedOverload=true;
   // The underlying Attack resolver refreshes its weapon metadata on each hit.
   (game.pendingWeaponAttack33621??={}).flameWave1061=claim;
  }
  return result;
 }finally{flameWaveArea1061=prior}
}
function holdingInfernoOverload1061(card){
 return holdingInferno1061(card)&&typeof heldAreaPlay1061.claim.overloadEnemyId==='string';
}
function playRoomInfernoOverload1061(hero,card,targets,overload,dispatch){
 if(hero!=='Malachar'||card?.id!=='H011-006'||overload&&(!overload.en.roomEnemyId3301||S.isConcealed(overload.en)))return false;
 return playRoomHeldArea1061(hero,card,()=>{
  heldAreaPlay1061.claim={cardUid:card.uid,overloadEnemyId:overload?.en.roomEnemyId3301??null,
   targets:targets.map(({en})=>en.roomEnemyId3301)};
  const result=dispatch();
  if(!result)delete heldAreaPlay1061.claim;
  return result;
 });
}
function holdingLightningLanceOverload1061(card){
 return card?.id==='H011-002'&&heldAreaPlay1061?.game===G()&&heldAreaPlay1061.cardUid===card.uid&&
  typeof heldAreaPlay1061.claim?.enemyId==='string';
}
function playRoomLightningLanceOverload1061(card,target,dispatch){
 if(controlledHero()!=='Malachar'||card?.id!=='H011-002'||!target?.en?.roomEnemyId3301||S.isConcealed(target.en))
  return false;
 return playRoomHeldArea1061('Malachar',card,()=>{
  heldAreaPlay1061.claim={cardUid:card.uid,enemyId:target.en.roomEnemyId3301};
  const result=dispatch();
  if(!result)delete heldAreaPlay1061.claim;
  return result;
 });
}
function reserveHeldAreaCombat1061(id){if(heldAreaPending1061)heldAreaPending1061.id=id}
function playRoomHeldArea1061(hero,card,dispatch){
 const game=G(),body=S.body(game,hero),turn=window.ascRoomTurn33618;
 if(!online()||!mpJoinReady||heldAreaPending1061||!turn?.canTakeNormalAction(hero)||
    !body?.hand.includes(card)||globalThis.busy?.())return false;
 const prior=window.ascApplyingRoom33621;
 // The normal Attack resolver still emits Enemy and Equipment receipts.
 // The room settles the predicted card and Action changes with the damage.
 const before={...body,hand:[...body.hand],deck:[...body.deck],discard:[...body.discard]};
 const play={game,cardUid:card.uid};
 heldAreaPlay1061=play;
 window.ascApplyingRoom33621=true;
 let result;
 try{result=dispatch()}
 finally{
  window.ascApplyingRoom33621=prior;
  heldAreaPlay1061=null;
  if(play.claim)Object.assign(body,before);
 }
 if(!play.claim)return result;
 const field=heldAreaCards1061[card.id];
 (game.pendingWeaponAttack33621??={})[field]=play.claim;
 heldAreaPending1061={game,id:null};
 const reason={'H014-007':'corpse-explosion','H014-004':'grave-burst','H005-008':'rain-of-arrows','H005-004':'longbow-volley','H005-020':'arrow-storm','H011-006':'inferno-overload','H011-002':'lightning-lance-overload'}[card.id];
 if(window.ascCombat33621?.flush(reason))return true;
 heldAreaPending1061=null;
 delete game.pendingWeaponAttack33621[field];
 mpSend('REQUEST_STATE',{});
 return false;
}
let mordrenSpellPlay1061=null,mordrenSpellPending1061=null,currentMordrenSpell1061=null;
let archmageEchoPlay1061=null;
function archmageEchoFreeCard1061(hero,card){
 const current=archmageEchoPlay1061,game=G();
 if(!current||current.hero!==hero||current.cardUid!==card?.uid)return false;
 if(hero==='Vaelis'&&boundObjectiveRoom()){
  return online()&&mpJoinReady&&current.room===mpRoom&&current.scope===W.scope(game)&&
   !!window.ascArchmageSpellEcho1061?.choice(game,hero,current.offer.id,card);
 }
 return current.game===game;
}
function localVaelisEchoPending1061(){
 const game=G();
 return !boundObjectiveRoom()&&controlledHero()==='Vaelis'&&archmageEchoPlay1061?.game!==game&&
  !!window.ascArchmageSpellEcho1061?.offer(game,'Vaelis');
}
const pendingSacrificialAttacks1061=new Set();
function reserveSacrificialAttack1061(id){pendingSacrificialAttacks1061.add(id)}
function withMordrenSpell1061(game,card,selected,resolve){
 const play=mordrenSpellPlay1061;
 if(online()&&(!play||play.game!==game||play.cardUid!==card.uid||!selected.roomEnemyId3301||!handles(selected)))return false;
 const spell={game,cardId:card.id,cardUid:card.uid,selected,hit:false};
 if(play)play.spell=spell;
 const previous=currentMordrenSpell1061;
 currentMordrenSpell1061=spell;
 try{resolve()}finally{currentMordrenSpell1061=previous}
 return spell.hit;
}
function reserveMordrenSpell1061(id){if(mordrenSpellPending1061)mordrenSpellPending1061.id=id}
function playRoomMordrenSpell1061(card,dispatch){
 const game=G(),hero='Mordren',body=S.body(game,hero),turn=window.ascRoomTurn33618;
 if(!online()||!mpJoinReady||mordrenSpellPending1061||!turn?.canTakeNormalAction(hero)||
    !body?.hand.includes(card)||busy())return false;
 // Keep the ordinary Attack resolver and send its typed hit, but let the room
 // settle the physical card, Actions and Health in the same saved transaction.
 const before={...body,hand:[...body.hand],deck:[...body.deck],discard:[...body.discard]},prior=window.ascApplyingRoom33621;
 const play={game,cardUid:card.uid};
 mordrenSpellPlay1061=play;
 window.ascApplyingRoom33621=true;
 let result;
 try{result=dispatch()}
 finally{
  window.ascApplyingRoom33621=prior;
  mordrenSpellPlay1061=null;
  if(play.spell?.hit)Object.assign(body,before);
 }
 if(!play.spell?.hit)return result;
 const echo=archmageEchoFreeCard1061(hero,card)?archmageEchoPlay1061.offer:null;
 (game.pendingWeaponAttack33621??={}).mordrenSpell1061={cardUid:card.uid,selectedEnemyId:play.spell.selected.roomEnemyId3301,
  ...(echo?{spellEchoId:echo.id}:{})};
 mordrenSpellPending1061={game,id:null};
 if(window.ascCombat33621?.flush('mordren-spell'))return true;
 mordrenSpellPending1061=null;
 delete game.pendingWeaponAttack33621.mordrenSpell1061;
 mpSend('REQUEST_STATE',{});
 return false;
}
const glaivePrimaries1061=new WeakMap();
function glaiveSweepingArcPrimary1061(hero,enemy){
 const hit=glaivePrimaries1061.get(enemy);
 return hit?.game===G()&&hit.hero===hero&&hit.frame===heroAttack&&hit;
}
function settleGlaiveSweepingArc1061(hero,enemy,secondary){
 const hit=glaiveSweepingArcPrimary1061(hero,enemy);
 if(!hit)return false;
 const {game,tileKey,event,copyId,card}=hit;
 const selection={copyId,targetId:secondary?W.arcLightningTargetId(game,secondary):null};
 damageDepth++;
 let arc;
 try{arc=W.resolveGlaiveSweepingArc1061(game,tileKey,enemy,event,selection,options({glaiveCard:card}));}
 finally{damageDepth--;}
 if(arc?.error)return false;
 event.glaiveSweepingArc1061=selection;
 if(arc?.defeated){
  if(!boundObjectiveRoom()){
   (window.recordKill32521||window.creditKill3259)?.(hero,secondary,'Sweeping Arc');
   queueDefeatedEnemyObjectives1061(game,secondary);
  }
  const tile=game.tiles[tileKey];
  tile.enemies=tile.enemies.filter(unit=>unit!==secondary);
  if(!boundObjectiveRoom())window.q001AfterEnemyDefeat?.();
 }
 return true;
}
const twinfangPrimaries1061=new WeakMap();
function twinfangPrimaryHit1061(hero,enemy){
 const game=G(),hit=twinfangPrimaries1061.get(enemy);
 return !!hit&&hit.game===game&&hit.frame===heroAttack&&hit.hero===hero&&hit.copy===window.ascTwinfangFlurry1061.copyId(game,hero);
}
function rapidShotPrimaryHit1061(hero,enemy){
 const game=G(),hit=recurveBowPrimaryHits1061.get(enemy);
 return !!hit&&hit.game===game&&hit.frame===heroAttack&&hit.hero===hero&&S.wearWeapon(game,hero,'EQ048');
}
function withEtchedEquipmentAttack(h,label,en,previous,resolve,namedBasic=false){
 const gg=G(),rules=globalThis.ascEnemyHeroAttack1074,spec=rules?.etchedEquipmentAttack(label);
 const q=gg&&W.find(gg,en);
 const plan=spec&&q&&rules.etchedWeaponAttack(gg,h,{basic:true,tileKey:q.key});
 const weaponId=gg?.equipped?.[h]?.Weapon;
 const twin=namedBasic&&label==='Twin Strike'&&previous===en&&twinfangPrimaries1061.get(en);
 const twinfangStrike=twin&&twin.game===gg&&twin.frame===heroAttack&&twin.hero===h&&
  twin.copy===globalThis.ascTwinfangFlurry1061.copyId(gg,h)&&q&&
  (!boundObjectiveRoom()||online()&&q.en.roomEnemyId3301&&gg.roomAuthority3300?.turnHero===h)?
  {priorEventId:twin.eventId,weapon:twin.copy}:null;
 if(twinfangStrike&&!plan){
  const parent=heroAttack;
  heroAttack={attackerId:h,isAttack:true,weaponAttack:true,equipmentCard1061:'BASIC-EQ',targetUid:q.uid,
   eventId:'HA1074-'+(++sequence),twinfangStrike1061:twinfangStrike};
  try{return resolve(true)}finally{heroAttack=parent}
 }
 if(q&&['EQ053','EQ054'].includes(weaponId)&&S.wearWeapon(gg,h,weaponId)){
  if(rules.crossbowUnloaded(gg,h))return false;
  const prior=heroAttack;
  heroAttack={...(prior?.attackerId===h?prior:{}),attackerId:h,isAttack:true,weaponId,equipmentCard1061:'BASIC-EQ',targetUid:q.uid,
   beganHidden:S.has(S.body(gg,h),'Hidden'),eventId:'HA1074-'+(++sequence),...(activeGrant?{grant:copy(activeGrant)}:{})};
  try{return resolve(false)}finally{heroAttack=prior}
 }
 if(!spec||plan?.weaponId!==spec.weaponId){
  const prior=namedBasic&&previous&&emberEquipmentPrimaryHits1061.get(previous);
  const claim=prior?.game===gg&&prior.frame===heroAttack&&q&&
   (!boundObjectiveRoom()||online()&&q.en.roomEnemyId3301&&gg.roomAuthority3300?.turnHero===h)&&
   rules.emberEquipmentFollowUp1061(gg,h,label,prior,q.en,q.key);
  const recurve=namedBasic&&label==='Rapid Shot'&&previous&&recurveBowPrimaryHits1061.get(previous);
  const equipped=recurve&&q&&rules.unetchedRecurveBow1061(gg,h,q.key);
  const rapidShot=!claim&&equipped&&recurve.game===gg&&recurve.frame===heroAttack&&recurve.hero===h&&
   recurve.instanceId===equipped.instanceId&&previous!==en&&q.en.roomEnemyId3301&&
   online()&&gg.roomAuthority3300?.turnHero===h?{priorEventId:recurve.eventId,...equipped}:null;
  if(!claim&&!rapidShot)return resolve(false);
  const parent=heroAttack;
  heroAttack={attackerId:h,isAttack:true,equipmentCard1061:'BASIC-EQ',targetUid:q.uid,
   ranged:label==='Rapid Shot',eventId:'HA1074-'+(++sequence),
   ...(claim?{emberEquipmentFollowUp1061:claim}:{rapidShot1061:rapidShot})};
  try{return resolve(true)}finally{heroAttack=parent}
 }
 const priorStrike=previous&&etchedWeaponHits.get(previous);
 const lastHit=priorStrike?.game===gg&&priorStrike.hero===h&&priorStrike.round===gg.round&&priorStrike.instanceId===plan.instanceId;
 const pendingId=gg.mechanics33621?.heroes?.[h]?.rapidPendingId;
 let proof;
 if(spec.enemyTurn&&gg.phase!=='Hero Phase')proof={label};
 else if(spec.rapid&&(!online()||typeof pendingId==='string'))proof={label,...(pendingId?{pendingId}:{})};
 else if(spec.prior&&lastHit&&(!online()||gg.roomAuthority3300?.turnHero===h))proof={label,priorEventId:priorStrike.eventId};
 if(!proof)return resolve(false);
 const previousFrame=heroAttack;
 const frame={attackerId:h,isAttack:true,equipmentCard1061:'BASIC-EQ',targetUid:q.uid,
  beganHidden:S.has(S.body(gg,h),'Hidden'),eventId:'HA1074-'+(++sequence),
  ...(twinfangStrike?{twinfangStrike1061:twinfangStrike}:{})};
 etchedWeaponFrames.set(frame,{basic:true,equipmentAttack:proof});
 heroAttack=frame;
 try{return resolve(true)}finally{heroAttack=previousFrame}
}
function withEtchedCardContinuation(h,card,en,previous,resolve){
 const game=G(),prior=etchedCardHits.get(previous);
 if(prior?.game!==game||prior.hero!==h||prior.cardUid!==card.uid||prior.round!==game.round)return resolve();
 const hit=W.find(game,en),rules=globalThis.ascEnemyHeroAttack1074;
 const plan=hit&&rules?.etchedCardContinuation(game,h,card,{tileKey:hit.key,originalTile:prior.tileKey});
 if(!plan)return resolve();
 const old=heroAttack,start={attackerId:h,isAttack:true,targetUid:hit.uid};
 etchedWeaponFrames.set(start,{continuation:{...plan,priorEventId:prior.eventId},card,originalTile:prior.tileKey});
 heroAttack=start;
 try{return resolve()}finally{heroAttack=old}
}
const fletchingFrames=new WeakMap(),deepQuiverFrames=new WeakMap(),livingArrowFrames=new WeakMap(),channelAttackFrames=new WeakMap();
const channelSelectedEnemies=new WeakMap();
const pendingFletching=new Set(),pendingGoblinbaneOil=new Set(),goblinbaneSources=new WeakMap();
const recklessAssaultOffered=new WeakSet();
const basicRecklessAssaultFrames1061=new WeakMap();
function basicRecklessAssaultPlan1061(hero,selected,redirectWeaponTarget){
 const game=G();
 if(!W.recklessAssaultReady(game,hero)||activeGrant||immediateWorker)return null;
 const enemy=redirectWeaponTarget?redirect(selected,{isAttack:true},false):selected;
 if(!enemy||S.isConcealed(enemy)||!handles(enemy))return null;
 const target=W.find(game,enemy,false);
 if(!target||boundObjectiveRoom()&&(!online()||!mpJoinReady||!enemy.roomEnemyId3301||
    target.key!==W.key(S.position(game,hero))))return null;
 return {enemy,key:target.key,id:enemy.roomEnemyId3301||target.uid,health:S.body(game,hero).hp,
  copyId:window.ascEquipmentInstances1061?.equippedAt(game,hero,'Weapon')?.instanceId};
}
function stageBasicRecklessAssault1061(selection){
 if(heroAttack?.attackerId===selection.hero&&heroAttack.owlbearBasic1061&&selection.game===G())
  basicRecklessAssaultFrames1061.set(heroAttack,selection);
}
function chooseRecklessAssault(game,en,event){
 const frame=heroAttack,hero=event.attackerId;
 if(!frame?.isAttack||frame.attackerId!==hero||event.attackerKind!=='hero'||!event.isAttack||
    event.equipmentRider1061||recklessAssaultOffered.has(frame)||!W.recklessAssaultReady(game,hero))return false;
 if(boundObjectiveRoom()){
  if(!online()||!mpJoinReady||!en.roomEnemyId3301)return false;
  if(braceStrike?.enemy===en&&braceStrike.recklessAssault1061===true){
   recklessAssaultOffered.add(frame);
   return true;
  }
  if((event.grant&&!W.recklessAssaultOwnGrant(hero,event.grant))||
     immediateWorker||game.phase!=='Hero Phase'||game.roomAuthority3300?.turnHero!==hero)return false;
  if(frame.owlbearBasic1061&&(event.ranged||W.find(game,en,false)?.key!==W.key(S.position(game,hero))))return false;
 }
 recklessAssaultOffered.add(frame);
 const selected=basicRecklessAssaultFrames1061.get(frame);
 if(selected){
  basicRecklessAssaultFrames1061.delete(frame);
  const target=W.find(game,en,false);
  return selected.use&&selected.game===game&&selected.hero===hero&&selected.enemy===en&&
   selected.key===target?.key&&selected.id===(en.roomEnemyId3301||target?.uid)&&selected.health===S.body(game,hero).hp&&
   selected.copyId===window.ascEquipmentInstances1061?.equippedAt(game,hero,'Weapon')?.instanceId;
 }
 return confirm("Berserker's Greataxe — Reckless Assault: suffer 1 damage for +2 Damage?");
}
function noteOwlbearFletching(h,en,card){
 const game=G(),rules=globalThis.ascOwlbearFletching1061,location=W.find(game,en);
 const bound=typeof mpMode!=='undefined'&&mpMode==='remote'&&typeof mpRoom!=='undefined'&&!!mpRoom;
 if(!game||!location||Number(en.hp)<=0||!heroAttack?.isAttack||heroAttack.attackerId!==h||
    bound&&(!online()||!mpJoinReady||!en.roomEnemyId3301))return false;
 const basic=card?.id==='BASIC'&&heroAttack.owlbearBasic1061===true;
 const plan=rules?.attack(game,h,{tileKey:location.key,card,basic});
 if(!plan||pendingFletching.has(plan.id)||activeGrant)return false;
 fletchingFrames.set(heroAttack,{en,plan});
 return true;
}
function settleSecondaryLightning(effect){
 const {game:gg,enemy:en,tileKey,event,damage}=effect;
 const targets=W.arcLightningTargets(gg,tileKey,en,event,damage);
 if(!targets.length)return;
 const ability=W.secondaryLightningAbility(gg,event),item=W.secondaryLightningItem(ability);
 if(ability==='Chain Shot')return;
 const choice=targets.length===1?1:Number(prompt(item+' — choose another Enemy in this Location:\n'+
  targets.map((enemy,index)=>`${index+1}. ${enemy.name} — ${enemy.hp} HP`).join('\n'),'1'));
 return applySecondaryLightning(effect,targets[choice-1]||targets[0]);
}
function applySecondaryLightning(effect,selected,{deferDefeatObjective=false}={}){
 const {game:gg,enemy:en,tileKey,event,damage,recordStormcleaverRoll1061}=effect;
 const ability=W.secondaryLightningAbility(gg,event),item=W.secondaryLightningItem(ability);
 const targetId=W.arcLightningTargetId(gg,selected);
 damageDepth++;
 let arc;
 try{arc=W.resolveArcLightning(gg,tileKey,en,event,damage,targetId,options({recordStormcleaverRoll1061}))}
 finally{damageDepth--}
 if(!arc||arc.error)return;
 event.arcLightningTarget1061=targetId;
 if(arc.defeated){
  if(!boundObjectiveRoom())creditKill3259(event.attackerId,selected,item+' — '+ability);
  gg.tiles[tileKey].enemies=gg.tiles[tileKey].enemies.filter(enemy=>enemy!==selected);
  if(!online()&&!deferDefeatObjective)window.q001AfterEnemyDefeat?.();
 }
 return arc;
}
async function settleLocalPhaseLightning1061(effect){
 const {game,enemy,tileKey,event,damage}=effect,round=game.round,phase=game.phase;
 const targets=()=>W.arcLightningTargets(game,tileKey,enemy,event,damage);
 const available=targets();
 if(!available.length)return;
 if(available.length===1)return applySecondaryLightning(effect,available[0]);
 const ability=W.secondaryLightningAbility(game,event),item=W.secondaryLightningItem(ability);
 const candidates=available.map(target=>({id:W.arcLightningTargetId(game,target),label:target.name,description:`${target.hp} Health`}));
 const sameActivation=()=>G()===game&&game.round===round&&game.phase===phase;
 const controller=new AbortController();
 const monitor=setInterval(()=>{if(!sameActivation()||!targets().length)controller.abort();},100);
 try{
  const choice=await window.ascGameChoice.choose({title:`${item} — ${ability}`,message:'Choose another Enemy in this Location.',
   options:candidates,cancelLabel:null,signal:controller.signal});
  if(!sameActivation()||!candidates.some(target=>target.id===choice))return;
  const selected=targets().find(target=>W.arcLightningTargetId(game,target)===choice);
  if(selected)applySecondaryLightning(effect,selected);
 }finally{clearInterval(monitor);}
}
function queueDefeatedEnemyObjectives1061(game,enemy){
 if(boundObjectiveRoom())return;
 const id=W.enemyId(enemy);
 if(W.q039IsMatron(game,enemy))queueMicrotask(()=>{
  if(G()===game&&W.q039Victory(game))window.checkGenericQuestObjective?.();
 });
 if(id==='E084')queueMicrotask(()=>{
  if(G()===game&&W.q045Victory(game))window.checkGenericQuestObjective?.();
 });
 if(['E097','E115'].includes(id))queueMicrotask(()=>{
  if(G()===game&&(W.q051Victory(game)||W.q063Victory(game)))window.checkGenericQuestObjective?.();
 });
}
let basicWandCapture1061=null,basicWandPending1061=null;
function namedBasicWandFollowUpType1061(hero,card){
 const game=G();
 if(!window.ascGameChoice||game?.phase!=='Hero Phase')return null;
 const weapon=W.secondaryLightningWeapon(game,hero);
 if(card){
  if(hero==='Rowan'&&W.stormBowPaidCard1061(card.id)&&!card._free3360&&
     !window.ascHeroCardParity33611?.mastersHuntProof?.(hero)&&
     extraCardActionCost32611(hero,card,S.body(game,hero))===1&&
     W.stormBowBasicCopy1061(game,hero))return 'storm-bow-paid-card';
  if(hero==='Mira'&&card.id==='H010-003'&&!boundObjectiveRoom()&&['EQ070','EQ122'].includes(weapon)&&
     W.secondaryLightningAbility(game,{attackerId:hero,arcLightningCardUid1061:card.uid}))return 'shock-cartridge-lightning';
  if(hero!=='Vaelis'||card.id!=='H004-001'||!W.wandCurseReady(game,hero))return null;
  if(boundObjectiveRoom()&&(card._free3360||timeStopOfferFor1061(hero)||realityEchoCard1061(hero,card)||
     window.ascEquipmentInstances1061?.weaponEtchingDamage(game,hero,'EQ073')||
     window.extraCardActionCost32611?.(hero,card,S.body(game,hero))!==1))return null;
  return 'wand-of-curses-card';
 }
 if(W.stormBowBasicCopy1061(game,hero)&&!W.stormBowLegacyChainSpent1061(game,hero))return 'storm-bow-chain-shot';
 if(weapon==='EQ070')return 'wand-of-sparks';
 if(weapon==='EQ018'&&W.secondaryLightningAbility(game,{attackerId:hero})==='Chain Lightning')return 'stormcleaver';
 return W.wandCurseReady(game,hero)?'wand-of-curses':null;
}
async function namedBasicWandFollowUp1061(hero,resolve,followUp){
 const game=G(),bowCard=followUp.kind==='storm-bow-paid-card';
 const bow=bowCard||followUp.kind==='storm-bow-chain-shot';
 const lightningWeapon=bow?'EQ049':W.secondaryLightningWeapon(game,hero);
 const copyId=bow?W.stormBowBasicCopy1061(game,hero):window.ascEquipmentInstances1061?.equippedAt(game,hero,'Weapon')?.instanceId;
 const cards=window.ascHealingSummonsRules33627;
 const paidCard=followUp.kind==='shock-cartridge-lightning'?cards?.grandReceipt(game,hero):null;
 const capture={game,hero,followUp,lightningWeapon,copyId,paidCard,
  ...(bowCard?{stormBowCard1061:{cardUid:followUp.card.uid,copyId}}:
   bow?{stormBowBasic1061:{attackId:crypto.randomUUID(),copyId}}:{})};
 let result;
 basicWandCapture1061=capture;
 try{result=resolve()}finally{basicWandCapture1061=null}
 if(bowCard&&capture.lightning)return settleNamedLightning1061(capture,defeated=>{
  if(defeated&&!boundObjectiveRoom())window.q001AfterEnemyDefeat?.();
  render();
  return result;
 });
 if(!capture.hex)return result;
 const {enemy,receipt,event}=capture.hex,hp=num(enemy.hp);
 const current=followUp.isCurrent;
 const card=followUp.card;
 followUp.isCurrent=()=>current()&&W.wandCurseReady(game,hero)&&
  window.ascEquipmentInstances1061?.equippedAt(game,hero,'Weapon')?.instanceId===copyId&&
  (!card||S.body(game,hero)?.discard?.some(row=>row.uid===card.uid&&row.id===card.id))&&
  (hp===0||W.find(game,receipt.targetUid,false)?.en===enemy&&num(enemy.hp)===hp);
 followUp.waiting=true;
 followUp.abandoned=true;
 basicWandPending1061=capture;
 try{
  const stat=await window.ascGameChoice.choose({title:'Wand of Curses',
   message:`Choose one penalty for ${enemy.name} until the end of its next activation.`,
   options:[{id:'attack',label:'−2 Attack'},{id:'armor',label:'−2 Armor'},{id:'movement',label:'−2 Movement'}],
   cancelLabel:null,signal:followUp.controller.signal});
  if(!W.wandCurseStats.includes(stat)||!followUp.isCurrent())return false;
  W.settleWandCurseHex(game,{...receipt,stat},options());
  const {round,targetId}=receipt;
  event.wandCurseHex1061={hero,round,targetId,stat};
  followUp.abandoned=false;
  return result;
 }finally{basicWandPending1061=null;scheduleDrain()}
}
function finishNamedLightning1061(hero,finish){
 const capture=basicWandCapture1061;
 if(!capture||capture.game!==G()||capture.hero!==hero||!capture.lightning)return;
 return settleNamedLightning1061(capture,finish);
}
function hasNamedLightningDefeat1061(hero,enemy){
 const capture=basicWandCapture1061;
 return capture?.game===G()&&capture.hero===hero&&capture.lightning?.enemy===enemy&&capture.lightning.defeated;
}
async function settleNamedLightning1061(capture,finish){
 const {game,hero,followUp,lightning,frame,lightningWeapon,copyId,paidCard}=capture;
 const {enemy,tileKey,event,damage,candidates}=lightning;
 const ability=W.secondaryLightningAbility(game,event),item=W.secondaryLightningItem(ability);
 const available=()=>W.arcLightningTargets(game,tileKey,enemy,event,damage).filter(target=>candidates.includes(target));
 const targets=available(),hp=num(enemy.hp),primaryKey=W.find(game,enemy,true)?.key;
 const current=followUp.isCurrent;
 const equippedCopy=()=>lightningWeapon==='EQ049'?W.stormBowBasicCopy1061(game,hero):
  window.ascEquipmentInstances1061?.equippedAt(game,hero,'Weapon')?.instanceId;
 followUp.isCurrent=()=>current()&&S.wearWeapon(game,hero,lightningWeapon)&&equippedCopy()===copyId&&num(enemy.hp)===hp&&
  (!paidCard||window.ascHealingSummonsRules33627.grandReceipt(game,hero)===paidCard)&&
  (!capture.stormBowCard1061||S.body(game,hero)?.discard?.some(row=>
   row.id===followUp.card.id&&row.uid===capture.stormBowCard1061.cardUid))&&
  W.find(game,enemy,true)?.key===primaryKey&&available().length>0;
 followUp.waiting=true;
 followUp.abandoned=true;
 basicWandPending1061=capture;
 const monitor=setInterval(()=>{if(!followUp.isCurrent())followUp.controller.abort();},100);
 try{
  if(!followUp.isCurrent())return false;
  const choices=targets.map(target=>({id:W.arcLightningTargetId(game,target),label:target.name,description:`${target.hp} Health`}));
  const id=choices.length===1&&ability!=='Chain Shot'?choices[0].id:await window.ascGameChoice.choose({title:`${item} — ${ability}`,
   message:'Choose another Enemy in this Location.',options:choices,cancelLabel:null,signal:followUp.controller.signal});
  if(!followUp.isCurrent()||!choices.some(choice=>choice.id===id))return false;
  const selected=available().find(target=>W.arcLightningTargetId(game,target)===id);
  if(!selected)return false;
  followUp.waiting=false;
  const prior=heroAttack;
  heroAttack=frame;attackDepth++;
  try{
   const arc=applySecondaryLightning(lightning,selected,{deferDefeatObjective:true});
   if(!arc)return false;
   if(lightning.defeated)queueDefeatedEnemyObjectives1061(game,enemy);
   const result=finish((arc.defeated||(paidCard||capture.stormBowCard1061)&&lightning.defeated)&&!boundObjectiveRoom());
   followUp.abandoned=false;
   return result;
  }finally{attackDepth--;heroAttack=prior;}
 }finally{
  clearInterval(monitor);
  if(followUp.abandoned)followUp.discardPayment?.();
  basicWandPending1061=null;
  scheduleDrain();
 }
}
function captureNamedLightning1061(capture,effect){
 const {game,enemy,tileKey,event,damage}=effect;
 if(capture?.game!==game||capture.hero!==event.attackerId||!capture.lightningWeapon||!event.isAttack||
    event.equipmentRider1061||event.grant)return false;
 const bow=Boolean(event.stormBowBasic1061||W.stormBowCardProof1061(event));
 const basic=bow||heroAttack?.owlbearBasic1061&&(event.weaponAttack||capture.lightningWeapon==='EQ018');
 const card=capture.paidCard?.card;
 if(!basic&&(!card||event.equipmentCard1061!==card.id||event.arcLightningCardUid1061!==card.uid))return false;
 const candidates=W.arcLightningTargets(game,tileKey,enemy,event,damage);
 if(candidates.length<(bow?1:2))return false;
 capture.lightning={...effect,candidates};
 capture.frame=heroAttack;
 return true;
}
function incoming(en,amount,opts={},phaseBloodletterRolls,deferSecondaryLightning){
 const gg=G();if(!gg||!handles(en)||damageDepth||!W.find(gg,en))return null;const event={...currentHeroAttack(en,opts),equipmentAttackId:heroAttack?.eventId,eventId:globalThis.crypto?.randomUUID?.()||'ED1074-'+Date.now().toString(36)+'-'+(++sequence)+'-'+Math.random().toString(36).slice(2)},before=copy(en.enemyState1074||{}),heroHpBefore=Object.fromEntries(W.party(gg).map(h=>[h,num(S.body(gg,h)?.hp)]));let result;
 if(event.infernoOverload1061===true)event.infernoOverloadBasis1061=Number(opts.deepQuiverDamage1061?.withoutBonus)-2;
 if(event.lightningLanceTarget1061)
  event.lightningLanceOverloadBasis1061=Number(opts.deepQuiverDamage1061?.withoutBonus)-W.arcaneOverloadBudget1061(gg).bonus;
 const wargHunterAttackId=wargHunterFrames.get(heroAttack);
 if(event.stormBowBasic1061&&!W.stormBowBasicReady1061(gg,event))delete event.stormBowBasic1061;
 if(event.isAttack&&!event.equipmentRider1061&&W.wargHunterAttackBlocked(gg,event.attackerId,wargHunterAttackId)){
  log(W.wargHunterSlowReload);return 0;
 }
 const stormBowCard=W.stormBowCardProof1061(event);
 if(stormBowCard&&!W.stormBowCardReady1061(gg,event)){
  delete event.stormBowHunterShot1061;
  delete event.stormBowCard1061;
 }
 if(heroAttack&&opts.weaponAttack===undefined&&event.weaponAttack){
  event.weaponAttack=event.isAttack&&(!heroAttack.targetUid||heroAttack.targetUid===W.uid(gg,en))&&!weaponHitFrames.has(heroAttack);
  if(event.ranged&&gg.equipped?.[event.attackerId]?.Weapon==='EQ006')event.weaponAttack=false;
  if(event.weaponAttack)weaponHitFrames.add(heroAttack);
 }
 if(event.executionerBasic1061&&!W.executionerBasicAttack(gg,en,event))delete event.executionerBasic1061;
 if(event.weaponId==='EQ033'&&!W.dragonLanceWeaponAttack(gg,en,event)){
  delete event.weaponId;delete event.dragonLanceBasic1061;delete event.dragonLanceCard1061;
 }
 const ascendant=heroAttack&&basicAscendantStrikeFrames1061.get(heroAttack);
 if(ascendant?.enemy===en&&event.isAttack&&event.weaponAttack&&!event.equipmentRider1061){
  const plan=W.ascendantStrikePlan(gg,event.attackerId,en);
  if(plan&&plan.encounter===ascendant.encounter&&plan.copyId===ascendant.copyId&&plan.enemyId===ascendant.enemyId)
   event.ascendantStrike1061=plan;
  basicAscendantStrikeFrames1061.delete(heroAttack);
 }
 if(chooseRecklessAssault(gg,en,event))event.recklessAssault1061=true;
 const dragonStrike=heroAttack&&dragonStrikeFrames.get(heroAttack);
 if(event.weaponAttack&&dragonStrike?.enemy===en){
  event.dragonStrike1061=dragonStrike.encounter;
  dragonStrikeFrames.delete(heroAttack);
  W.recordDragonStrike(gg,dragonStrike.encounter);
 }
 const whetstone=heroAttack&&whetstoneFrames.get(heroAttack);
 if(event.isAttack&&whetstone?.en===en&&event.attackerId===heroAttack.attackerId){event.whetstoneWeaponId=whetstone.weaponId;whetstoneFrames.delete(heroAttack)}
 const fletching=heroAttack&&fletchingFrames.get(heroAttack);
 if(event.weaponId!=='EQ056')delete event.owlbearBasic1061;
 if(event.isAttack&&event.attackerId===heroAttack?.attackerId&&fletching?.en===en){
  fletchingFrames.delete(heroAttack);
  const plan=fletching.plan;
  if(online()){
   event.owlbearFletching1061=plan;
   (gg.pendingWeaponAttack33621??={}).owlbearFletching1061={hero:event.attackerId,id:plan.id};
   pendingFletching.add(plan.id);
  }else if(globalThis.ascOwlbearFletching1061?.spend(gg,event.attackerId,plan.id)){
   log('Owlbear Fletching: +1 Weapon Bonus. The bundle is discarded.');
  }
 }
 const quiver=globalThis.ascEnemyHeroAttack1074;
 let quiverDamage=event.deepQuiverDamage1061;
 const mechanics=globalThis.ascMechanicsRules33621;
 let weaponBasis=event.weaponAttackDamage1061??quiverDamage;
 const braceHit=braceStrike?.enemy===en&&event.attackerId==='Aldric'&&event.isAttack&&!braceStrike.receipt;
 const counter=uncannyStrike&&!uncannyStrike.receipt&&event.attackerId==='Lyra'&&event.isAttack&&!event.equipmentRider1061?uncannyStrike:null;
 const counterHit=postDamageStrike?.enemy===en&&event.attackerId===postDamageStrike.hero&&(event.isAttack||postDamageStrike.direct)&&!postDamageStrike.receipt;
 const lanceExchange=event.weaponId==='EQ033'&&event.weaponAttack===true&&!event.equipmentRider1061?
  (braceHit?braceStrike:counter||(counterHit?postDamageStrike:null)):null;
 const lanceActivation=lanceExchange?.lanceActivation;
 const glaiveRiposte=counterHit&&event.weaponId==='EQ035'&&event.weaponAttack===true&&!event.equipmentRider1061?
  postDamageStrike.glaiveRiposte:null;
 const spearEntry=event.weaponId==='EQ132'&&event.weaponAttack===true&&counter?.spearEntry;
 const verifiedWeaponCounter=lanceActivation||spearEntry||glaiveRiposte;
 const counterConditions=verifiedWeaponCounter?copy(S.body(gg,event.attackerId)?.conditions||[]):null;
 if(verifiedWeaponCounter){
  const armor=W.effectiveEnemyArmor(gg,en,event),exposed=Number(S.has(en,'Exposed'))*(1+Number(!!gg.shadowSignal));
  const {attackValue}=quiver.resolve(gg,event.attackerId,{key:W.find(gg,en).key},{primaryWeaponOnly:true,enemy:en,starterEventId:event.eventId});
  const withoutBonus=attackValue-W.enemyAttackPenalty(gg,en,event)-armor+exposed;
  weaponBasis={withoutBonus,minimum:1,armor};
  amount=Math.max(1,withoutBonus);
 }
 const sacrifice=mechanics?.sacrificialAttackDamage?.(gg,event.attackerId,event,amount,weaponBasis);
 if(sacrifice){
  amount=sacrifice.damage;
  weaponBasis={...weaponBasis,minimum:1,withoutBonus:sacrifice.withoutBonus+4};
  if(quiverDamage)quiverDamage={...quiverDamage,minimum:1,withoutBonus:quiverDamage.withoutBonus+4};
  if(online())event.sacrificialPower1061=sacrifice;
 }
 const rawAmount=amount;
 if(event.stormBowBasic1061&&basicWandCapture1061?.stormBowBasic1061===event.stormBowBasic1061)
  basicWandCapture1061.followUp.stormBowBasic1061=event.stormBowBasic1061;
 const attachedBowCard=W.stormBowCardProof1061(event);
 if(attachedBowCard&&basicWandCapture1061?.stormBowCard1061===attachedBowCard)
  basicWandCapture1061.followUp.stormBowCard1061=attachedBowCard;
 const roomBound=boundObjectiveRoom();
 const overwatchHit=overwatchStrike?.enemy===en&&event.attackerId==='Rowan'&&event.isAttack&&!overwatchStrike.receipt;
 const phaseStrike=braceHit?braceStrike:overwatchHit?overwatchStrike:counterHit?postDamageStrike:null;
 const stormcleaverCounter1061=counterHit&&postDamageStrike.stormcleaverCounter1061;
 const hostedGuidance=roomBound&&online()&&mpJoinReady&&gg.phase==='Hero Phase'&&en.roomEnemyId3301&&
  !immediateWorker&&!phaseStrike&&!counter&&!opts.authoritativePhaseArc1061;
 const guidance=(!roomBound||hostedGuidance)&&W.guidingLightQuote(gg,en,event,rawAmount,
  weaponBasis??event.vanguardAttackBasis1061??event.guidingLightBasis1061);
 delete event.guidingLightBasis1061;
 if(guidance){
  amount+=W.guidingLightDamage(rawAmount,guidance);
  const shift=basis=>({...basis,withoutBonus:basis.withoutBonus+1});
  if(weaponBasis)weaponBasis=shift(weaponBasis);
  if(quiverDamage)quiverDamage=shift(quiverDamage);
  if(event.vanguardAttackBasis1061)event.vanguardAttackBasis1061=shift(event.vanguardAttackBasis1061);
  if(hostedGuidance)event.guidingLight1061=guidance;
 }
 const spiritBasis=weaponBasis??event.vanguardAttackBasis1061;
 const spiritMark=(!roomBound||hostedGuidance)&&W.spiritMarkQuote(gg,en,event,amount,spiritBasis);
 if(spiritMark){
  const bonus=W.spiritMarkAttackBonus(spiritMark);
  amount+=W.roundAttackBonusDamage(amount,spiritMark.math,0,bonus);
  const shift=basis=>({...basis,withoutBonus:basis.withoutBonus+bonus});
  if(weaponBasis)weaponBasis=shift(weaponBasis);
  if(quiverDamage)quiverDamage=shift(quiverDamage);
  if(event.vanguardAttackBasis1061)event.vanguardAttackBasis1061=shift(event.vanguardAttackBasis1061);
  if(hostedGuidance)event.spiritMark1061=spiritMark;
 }
 const salute=W.tauntingSaluteQuote1061(gg,en,event,amount,weaponBasis??event.vanguardAttackBasis1061);
 if(salute){
  const bonus=salute.marked+salute.cardUids.length;
  amount+=W.roundAttackBonusDamage(amount,salute,0,bonus);
  const shift=basis=>({...basis,withoutBonus:basis.withoutBonus+bonus});
  if(weaponBasis)weaponBasis=shift(weaponBasis);
  if(quiverDamage)quiverDamage=shift(quiverDamage);
  if(event.vanguardAttackBasis1061)event.vanguardAttackBasis1061=shift(event.vanguardAttackBasis1061);
  if(online())event.tauntingSalute1061=salute;
  W.spendTauntingSaluteAttack1061(gg,salute);
 }
 const roarRules=window.ascHealingSummonsRules33627;
 const warpath=event.isAttack&&event.attackerKind==='hero'&&!event.equipmentRider1061&&
  roarRules?.warpathReceipt1061(gg,event.attackerId);
 const warpathBasis=weaponBasis??event.vanguardAttackBasis1061;
 if(warpath&&warpathBasis){
  const attackBonus=warpath.cardUids.length,damage=W.roundAttackBonusDamage(amount,warpathBasis,0,attackBonus);
  if(damage!==null){
   amount+=damage;
   const shift=basis=>({...basis,withoutBonus:basis.withoutBonus+attackBonus});
   if(weaponBasis)weaponBasis=shift(weaponBasis);
   if(quiverDamage)quiverDamage=shift(quiverDamage);
   if(event.vanguardAttackBasis1061)event.vanguardAttackBasis1061=shift(event.vanguardAttackBasis1061);
   if(online())event.warpath1061={...warpath,minimum:warpathBasis.minimum,withoutBonus:warpathBasis.withoutBonus};
   roarRules.takeWarpath1061(gg,event.attackerId);
  }
 }
 const roarBonus=event.isAttack&&event.attackerKind==='hero'&&!event.equipmentRider1061&&roarRules?.battleRoarBonus1061(gg,event.attackerId);
 const roarBasis=weaponBasis??event.vanguardAttackBasis1061;
 if(roarBonus&&roarBasis){
  const bonus=W.roundAttackBonusDamage(amount,roarBasis,0,roarBonus);
  if(bonus!==null){
   amount+=bonus;
   const applyRoar=basis=>({...basis,withoutBonus:basis.withoutBonus+roarBonus});
   if(weaponBasis)weaponBasis=applyRoar(weaponBasis);
   if(quiverDamage)quiverDamage=applyRoar(quiverDamage);
   if(event.vanguardAttackBasis1061)event.vanguardAttackBasis1061=applyRoar(event.vanguardAttackBasis1061);
   if(online()){
    const {minimum,withoutBonus}=roarBasis,receipt=roarRules.battleRoarReceipt1061(gg,event.attackerId);
    if(receipt)event.battleRoar1061={...receipt,minimum,withoutBonus};
   }
  }
 }
 const vanguardTile=event.isAttack&&!event.equipmentRider1061&&W.vanguardLocation(gg,event.attackerId);
 const vanguardBasis=weaponBasis??event.vanguardAttackBasis1061;
 delete event.vanguardAttackBasis1061;
 if(vanguardTile&&vanguardBasis&&(!boundObjectiveRoom()||gg.phase==='Hero Phase'&&!immediateWorker)){
  const {minimum,withoutBonus}=vanguardBasis;
  const bonus=W.roundAttackBonusDamage(amount,vanguardBasis,0,2);
  if(bonus!==null){
   amount+=bonus;
   if(weaponBasis)weaponBasis={...weaponBasis,withoutBonus:withoutBonus+2};
   if(quiverDamage)quiverDamage={...quiverDamage,withoutBonus:quiverDamage.withoutBonus+2};
   W.takeVanguard(gg,event.attackerId);
   if(online())event.vanguard1061={tileKey:vanguardTile,minimum,withoutBonus};
   log('Belt of the Vanguard — Vanguard: +2 Attack.');
  }
 }
 const baseAmount=amount;
 if(event.infernoOverload1061!==true&&!event.lightningLanceTarget1061)delete event.deepQuiverDamage1061;
 delete event.weaponAttackDamage1061;
 const piercing=W.encounterPiercingMath(W.encounterPiercingPlan(gg,event.attackerId,en,event),baseAmount,weaponBasis);
 if(piercing)event.encounterPiercing1061=piercing;
 else if(event.ascendantStrike1061)delete event.ascendantStrike1061;
 let preciseStrike=false;
 if(weaponBasis&&event.weaponAttack&&(!roomBound||online()&&mpJoinReady&&en.roomEnemyId3301)){
  const turn=W.preciseStrikeTurn(gg,en,event);
  const {withoutBonus,minimum}=weaponBasis;
  const boosted=turn&&W.preciseStrikeDamage(baseAmount,minimum,withoutBonus);
  if(turn&&boosted!==null){
   amount=boosted;
   preciseStrike=true;
   if(online())event.preciseStrike1061={turn,withoutBonus,minimum};
   W.recordPreciseStrike(gg,event.attackerId,turn);
   log(W.preciseStrikeMessage);
  }
 }
 let rowanAttack=null,channelBonus=0,channelDamageApplied=0,starterCounterDamage=0,openChannelDamage=0;
 let openChannelCard;
 if(event.isAttack&&event.attackerId){
  const source=deepQuiverFrames.get(heroAttack),target=W.find(gg,en);
  const plan=quiverDamage&&source&&quiver?.deepQuiverPlan(gg,event.attackerId,{...source,tileKey:target?.key});
  if(plan){
   const boosted=quiver.deepQuiverDamage(amount,quiverDamage.minimum,quiverDamage.withoutBonus);
   if(boosted!==null){
    amount=boosted;event.deepQuiver1061={...plan,withoutBonus:quiverDamage.withoutBonus,minimum:quiverDamage.minimum};
    log('Deep Quiver: +1 Weapon Bonus on this ranged Attack.');
   }
  }
  const hexRound=weaponBasis?W.hexFocusRound(gg,event.attackerId,en,event):null;
  const roundBonus=hexRound??(weaponBasis?W.skirmishShotRound(gg,event.attackerId,event):null);
  if(roundBonus!==null){
   const {minimum,withoutBonus}=weaponBasis,priorBonus=Number(!!event.deepQuiver1061)+Number(preciseStrike);
   const bonus=W.roundAttackBonusDamage(baseAmount,weaponBasis,priorBonus);
   if(bonus!==null){
    amount+=bonus;
    const quote={round:roundBonus,minimum,withoutBonus};
    if(hexRound!==null){
     W.takeHexFocus(gg,event.attackerId,en,event);event.hexFocus1061=quote;log(W.hexFocusMessage);
    }else{
     W.takeSkirmishShot(gg,event.attackerId,event);event.skirmishShot1061=quote;log(W.skirmishShotMessage);
    }
   }
  }
  const overwatchCard=overwatchStrike?.enemy===en?overwatchStrike.card:!roomBound&&source?.overwatchUid?
   S.body(gg,event.attackerId)?.discard?.find(card=>card.id==='H005-017'&&card.uid===source.overwatchUid):null;
  if(weaponBasis&&W.openChannelOverwatch(gg,event.attackerId,overwatchCard))openChannelCard=overwatchCard;
  const twin=twinBladesPlay1061;
  if(weaponBasis&&twin?.game===gg&&event.attackerId==='Lyra'&&event.equipmentCard1061==='H002-004'&&
     !event.equipmentRider1061&&heroAttack?.targetUid===W.uid(gg,en)){
   const {withoutBonus,minimum}=weaponBasis;
   event.twinBlades1061={withoutBonus,minimum};
   const bonuses=W.starterAttackBonuses(gg,'Lyra',en,event).filter(id=>id===twin.weapon||id==='EQ143');
   if(bonuses.length){
    const boost=W.roundAttackBonusDamage(amount,weaponBasis,0,bonuses.length);
    if(boost!==null){
     amount+=boost;
     W.recordStarterAttackBonuses(gg,'Lyra',bonuses,event.eventId);
     for(const id of bonuses)log(W.starterAttackMessages[id]);
    }
   }
  }
  const starterCard=weaponBasis&&!event.equipmentRider1061&&starterCounterCard1061(event.attackerId,en);
  const counterWeapon=starterCard&&W.starterCounterBonus(gg,event.attackerId,en,event);
  if(counterWeapon){
   const extra=W.roundAttackBonusDamage(amount,weaponBasis);
   if(extra!==null){
    const {minimum,withoutBonus}=weaponBasis;
    starterCounterDamage=extra;amount+=extra;
    event.starterRiposte1061={weapon:counterWeapon,round:Number(gg.round),cardUid:starterCard.uid,minimum,withoutBonus};
    W.recordStarterAttackBonuses(gg,event.attackerId,[counterWeapon],event.eventId);
    log(W.starterAttackMessages[counterWeapon]);
   }
  }
  const channelReaction=overwatchCard||(postDamageStrike?.enemy===en&&!postDamageStrike.receipt?postDamageStrike.card:null)||
   (braceStrike?.enemy===en&&!braceStrike.receipt?braceStrike.card:null)||
   (!event.equipmentRider1061&&!uncannyStrike?.receipt?uncannyStrike?.card:null);
  const ownCharge=heroicChargeBasicActor==='Aldric'&&event.attackerId==='Aldric'?Charge.current(gg):null;
  const chargeCard=ownCharge?.stage==='attack'&&gg.heroDiscard?.find(card=>card.id===Charge.cardId&&card.uid===ownCharge.cardUid);
  const channelCard=chargeCard||channelAttackFrames.get(heroAttack);
  const finaleId=channelCard?.id==='H015-020'&&globalThis.ascHealingSummons33627?.playingPerfectFinaleAttack()?
   globalThis.ascHealingSummonsRules33627?.perfectFinaleReceipt(gg,event.attackerId)?.id:undefined;
  const groupId=channelCast1061?.game===gg&&channelCast1061.hero===event.attackerId&&
   channelCast1061.cardUid===channelCard?.uid?channelCast1061.id:undefined;
  const channel=weaponBasis&&(channelReaction?W.channelReactionAttack(gg,event.attackerId,channelReaction,event):
   W.channelAttack(gg,event.attackerId,channelCard,event,{ownCharge:!!chargeCard,finaleId,groupId}));
  if(channel&&(!roomBound||online()&&mpJoinReady&&en.roomEnemyId3301)){
   const {minimum,withoutBonus}=weaponBasis;
   const quiverBonus=Number(!!event.deepQuiver1061);
   const damage=W.roundAttackBonusDamage(baseAmount,weaponBasis,quiverBonus,channel.bonus);
   if(damage!==null){
    channelDamageApplied=damage;amount+=damage;channelBonus=channel.bonus;
    const selectedEnemyId=groupId&&channelSelectedEnemies.get(heroAttack);
    event.channelAttack1061={round:channel.round,cardUid:channel.cardUid,minimum,
     withoutBonus:withoutBonus+(channelReaction?quiverBonus:0),...(selectedEnemyId?{selectedEnemyId}:{})};
    W.takeChannelAttack(gg,event.attackerId,channel,event.eventId);
    if(!channel.continuation)log(`Arcane Channeling Staff — Channel: +${channelBonus} Attack.`);
   }
  }
  const finaleTempo=event.duelistTempoFinaleFrame1061;
  const tempo=finaleTempo||event.duelistTempoCard1061;
  delete event.duelistTempoCard1061;
  delete event.duelistTempoFinaleFrame1061;
  if(tempo&&weaponBasis&&event.isAttack&&!event.equipmentRider1061&&
     (!roomBound||online()&&mpJoinReady&&en.roomEnemyId3301)){
   const extra=W.roundAttackBonusDamage(baseAmount,weaponBasis,channelBonus);
   if(extra!==null){
    amount+=extra;
    const {minimum,withoutBonus}=weaponBasis;
    if(finaleTempo){
     const {finaleId,cardUid}=finaleTempo;
     event.duelistTempoFinale1061={finaleId,cardUid,minimum,withoutBonus};
     if(W.recordDuelistTempoFinale(gg,event.attackerId,finaleTempo,event.eventId))log(W.starterAttackMessages.EQ143);
    }else{
     event.duelistTempoAttack1061={...tempo,minimum,withoutBonus};
     if(!duelistTempo1061.eventId){
      duelistTempo1061.eventId=event.eventId;
      W.recordStarterAttackBonuses(gg,event.attackerId,['EQ143'],event.eventId);
      log(W.starterAttackMessages.EQ143);
     }
    }
   }
  }
  const shared=globalThis.ascHealingSummonsRules33627;
  const rowanBasic=source?.basic&&(!heroAttack?.equipmentCard1061||heroAttack.equipmentCard1061==='BASIC');
  const rowanCard=source?.card?.id?.startsWith('H005-')&&(source.card.category==='Attack'||source.card.id==='H005-019')&&source.card.speed==='Action';
  if(event.attackerId==='Rowan'&&gg.phase==='Hero Phase'&&!event.grant&&(rowanBasic||rowanCard)){
   const math=piercing?.ignored&&quiverDamage?{...quiverDamage,armor:quiverDamage.armor-piercing.ignored}:quiverDamage;
   rowanAttack=shared?.rowanAttackQuote(gg,'Rowan',en,math);
   if(rowanAttack){
    const {enemyId,minimum,withoutBonus}=rowanAttack,armor=quiverDamage.armor;
    event.rowanQuarry1061={enemyId,withoutBonus,minimum,armor,basic:rowanBasic===true,...(rowanCard?{cardUid:source.card.uid}:{})};
    const attackBonus=Number(!!event.deepQuiver1061)+Number(preciseStrike)+Number(!!(event.skirmishShot1061??event.hexFocus1061))+channelBonus;
    amount=Math.max(minimum,withoutBonus+rowanAttack.adjustment+attackBonus+(piercing?.ignored||0));
    if(channelReaction&&event.channelAttack1061){
     event.channelAttack1061.withoutBonus=withoutBonus+rowanAttack.adjustment+attackBonus-channelBonus+(piercing?.ignored||0);
     channelDamageApplied=amount-Math.max(minimum,event.channelAttack1061.withoutBonus);
    }
   }
  }
  quiver?.recordDeepQuiverAttack(gg,event.attackerId,{eventId:event.eventId,weaponId:event.deepQuiver1061?.weaponId??null,overwatchUid:source?.overwatchUid});
 }
 if(!rowanAttack&&piercing?.ignored){
  const {minimum,withoutBonus,ignored}=piercing,bonuses=Number(!!event.deepQuiver1061)+Number(preciseStrike);
  amount+=Math.max(minimum,withoutBonus+bonuses+ignored)-Math.max(minimum,withoutBonus+bonuses);
 }
 if(openChannelCard){
  const {minimum}=weaponBasis;
  const withoutBonus=weaponBasis.withoutBonus+Number(!!event.deepQuiver1061)+Number(preciseStrike)+
   Number(!!(event.skirmishShot1061??event.hexFocus1061))+channelBonus+starterCounterDamage+(piercing?.ignored||0)+(rowanAttack?.adjustment||0);
  const quote={round:Number(gg.round),cardUid:openChannelCard.uid,minimum,withoutBonus};
  const extra=W.roundAttackBonusDamage(amount,quote);
  if(extra!==null){
   openChannelDamage=extra;amount+=extra;
   event.openChannelOverwatch1061=quote;
   W.recordStarterAttackBonuses(gg,event.attackerId,['EQ136'],event.eventId);
   log(W.starterAttackMessages.EQ136);
  }
 }
 const bow=globalThis.ascWorldTreeBow1061,bowTarget=W.find(gg,en);
 const bowSource=heroAttack&&livingArrowFrames.get(heroAttack);
 const bowHit=event.isAttack&&event.attackerId&&bowSource&&!event.grant&&!event.equipmentRider1061?
  bow?.attack(gg,event.attackerId,{...bowSource,tileKey:bowTarget?.key}):null;
 if(bowHit){amount=bow.damage(amount,bowHit);event.livingArrow1061=bowHit}
 const oil=globalThis.ascGoblinbaneOil1061,source=goblinbaneSources.get(heroAttack);
 if(event.isAttack&&event.attackerId===heroAttack?.attackerId&&source&&!activeGrant&&!event.equipmentRider1061&&
    (!heroAttack.targetUid||heroAttack.targetUid===W.uid(gg,en))){
  const target=W.find(gg,en),plan=oil?.attack(gg,event.attackerId,{...source,enemy:en,tileKey:target?.key});
  const bound=typeof mpMode!=='undefined'&&mpMode==='remote'&&typeof mpRoom!=='undefined'&&!!mpRoom;
  if(plan&&!pendingGoblinbaneOil.has(plan.id)){
   if(online()&&mpJoinReady&&en.roomEnemyId3301){
    event.goblinbaneOil1061=plan;
    (gg.pendingWeaponAttack33621??={}).goblinbaneOil1061={hero:event.attackerId,id:plan.id};
    pendingGoblinbaneOil.add(plan.id);
    amount=num(amount)+2;
   }else if(!bound&&oil.spend(gg,event.attackerId,plan.id)){
    amount=num(amount)+2;
    log(oil.message);
   }
  }
 }
 const titan=window.ascGarrukTitan1061;
 if(event.isAttack&&event.attackerId==='Garruk'&&heroAttack?.owlbearBasic1061===true&&
    !event.equipmentRider1061&&!event.grant&&
    (!event.equipmentCard1061||event.equipmentCard1061==='BASIC'&&event.weaponId==='EQ033'&&!!event.dragonLanceBasic1061)&&titan?.active(gg))
  event.titanBasic1061=true;
 const boltIntent=event.explosiveBoltIntent1061;
 delete event.explosiveBoltIntent1061;
 const crossbow=event.isAttack&&heroAttack&&quiver?.explosiveBoltPlan(gg,event.attackerId,{
  tileKey:bowTarget?.key,enemy:en,basic:heroAttack.owlbearBasic1061===true,card:deepQuiverFrames.get(heroAttack)?.card,
 });
 if(crossbow)event.explosiveCrossbowAttack1061=true;
 if(boltIntent&&crossbow&&!quiver.crossbowUnloaded(gg,event.attackerId)&&heroAttack.targetUid===W.uid(gg,en)){
  event.explosiveBolt1061=crossbow;
  event.weaponAttack=true;
 }
 const etchedSource=etchedWeaponFrames.get(heroAttack);
 if(event.isAttack&&etchedSource&&!event.equipmentRider1061&&event.attackerId===heroAttack.attackerId&&
    (!heroAttack.targetUid||heroAttack.targetUid===W.uid(gg,en))){
  const tileKey=W.find(gg,en)?.key;
  const etching=etchedSource.continuation?
   quiver?.etchedCardContinuation(gg,event.attackerId,etchedSource.card,{tileKey,originalTile:etchedSource.originalTile}):
   quiver?.etchedWeaponAttack(gg,event.attackerId,{...etchedSource,tileKey});
  if(etching){
   event.etchedWeapon1061={...etching,
    ...(etchedSource.equipmentAttack?{equipmentAttack:etchedSource.equipmentAttack}:{}),
    ...(etchedSource.finaleId?{finaleId:etchedSource.finaleId}:{}),
    ...(etchedSource.wandCast?{wandCast:etchedSource.wandCast}:{}),
    ...(etchedSource.staffCast?{staffCast:etchedSource.staffCast}:{}),
    ...(etchedSource.spellweaverCast?{spellweaverCast:etchedSource.spellweaverCast}:{}),
    ...(etchedSource.progressionCast?{progressionCast:etchedSource.progressionCast}:{}),
    ...(etchedSource.parallelCast?{parallelCast:etchedSource.parallelCast}:{}),
    ...(etchedSource.continuation?{priorEventId:etchedSource.continuation.priorEventId}:{})};
   log('Runic Weapon Etching: +1 damage from this Weapon Attack.');
  }
 }
 const cardOrigin=etchedCardOrigins.get(heroAttack);
 const cardTile=cardOrigin&&event.isAttack&&!event.equipmentRider1061&&event.attackerId===heroAttack?.attackerId&&
  (!heroAttack.targetUid||heroAttack.targetUid===W.uid(gg,en))?W.find(gg,en)?.key:null;
 if(cardTile)event.etchedCardOrigin1061={id:cardOrigin.id,uid:cardOrigin.uid};
 const enemyHpBefore=phaseStrike?num(en.hp):0;
 const heroConditions=counterConditions??(phaseStrike?copy(S.body(gg,event.attackerId)?.conditions||[]):null);
 const enemyStatusSerial=num(en.statusEnemySerial33627);
 const phaseEnemyConditions=phaseStrike?copy(en.conditions||[]):null;
 const counterBefore=counter&&{enemyId:en.roomEnemyId3301,enemyKey:W.find(gg,en).key,enemyHpBefore:num(en.hp),
  enemyConditions:copy(en.conditions||[]),heroKey:W.key(S.position(gg,'Lyra')),heroHp:num(S.body(gg,'Lyra').hp),
  heroConditions:counterConditions??copy(S.body(gg,'Lyra').conditions||[])};
 const deferNightglassEclipse=online()&&gg.phase==='Hero Phase'&&en.roomEnemyId3301?wearer=>{
  // Keep prior Hero-ledger visibility until the canonical Eclipse result arrives.
  // Its generic concealment delta otherwise races the server's Fade grant.
  if(event.isAttack&&heroAttack?.beganHidden&&!S.has(wearer,'Hidden'))(wearer.conditions??=[]).push('Hidden');
 }:undefined;
 const maul=globalThis.ascMaulOfTheMountain1061;
 const maulWeapon=heroAttack&&event.isAttack===true&&event.weaponAttack===true&&!event.equipmentRider1061&&maul?.weapon(gg,event.attackerId);
 const maulSource=heroAttack&&livingArrowFrames.get(heroAttack),maulCard=maulSource?.card;
 const maulCounter=!!maulWeapon&&(braceHit||!!counter||counterHit);
 const maulAttack=!!maulWeapon&&(maulCounter||gg.phase==='Hero Phase'&&!phaseStrike&&!counter);
 if(maulAttack&&online()&&!maulCounter)event.maulAttack1061={weapon:maulWeapon,
  ...(!maulSource?.basic&&maulCard?.uid?{cardUid:String(maulCard.uid)}:{})};
 const dragonfireAttack=!roomBound||online()&&gg.phase==='Hero Phase'&&!immediateWorker&&!counter&&!!en.roomEnemyId3301;
 const committedHeroDamage=!roomBound||dragonfireAttack&&!phaseStrike;
 const paidBloodletterCounter=Boolean(braceHit||counterHit||counter);
 const commitCurse=!boundObjectiveRoom()||online()&&gg.phase==='Hero Phase'&&!immediateWorker&&!!en.roomEnemyId3301;
 const capture=basicWandCapture1061;
 const namedCurse=capture?.game===gg&&capture.hero===event.attackerId&&
  ['wand-of-curses','wand-of-curses-card'].includes(capture.followUp.kind)?capture:null;
 const curseCard=namedCurse?.followUp.card;
 const namedCurseHit=curseCard?event.equipmentCard1061===curseCard.id&&cardHand(event.attackerId).includes(curseCard):
  heroAttack?.owlbearBasic1061;
 if(namedCurseHit&&curseCard&&commitCurse&&event.isAttack&&!event.grant&&!event.equipmentRider1061&&
    namedCurse.followUp.namedArcaneBolt){
  const {target}=namedCurse.followUp;
  event.namedArcaneBolt1061={cardUid:curseCard.uid,targetId:target.roomEnemyId3301,copyId:namedCurse.copyId??null};
  namedCurse.followUp.attackEvent=event;
 }
 const chooseWandCurseHex=commitCurse&&!namedCurse?.hex?()=>{
  const pick=prompt('Wand of Curses — Hex: 1 = −2 Attack, 2 = −2 Armor, 3 = −2 Movement','1');
  return W.wandCurseStats[Number(pick)-1]||'attack';
 }:undefined;
 const deferWandCurseHex=commitCurse&&namedCurse&&
  namedCurseHit&&event.isAttack&&!event.grant&&!counter&&!phaseStrike?(enemy,receipt)=>{
   if(namedCurse.hex)return false;
   namedCurse.hex={enemy,receipt,event};
   return true;
  }:undefined;
 const consecrationCard33627=event.isAttack&&!event.equipmentRider1061?event.consecrationClaim33627?.id:null;
 const beforeHitHp=num(en.hp);
 const lensCard=event.arcaneLensCard1061;
 delete event.arcaneLensCard1061;
 const mordrenSpell=currentMordrenSpell1061;
 const paidMordrenSpell=mordrenSpell?.game===gg&&event.attackerId==='Mordren'&&event.isAttack&&!event.equipmentRider1061&&
  event.equipmentCardUid1061===mordrenSpell.cardUid&&event.mordrenSelectedEnemy1061===mordrenSpell.selected.roomEnemyId3301&&
  frameMordrenSpell1061.get(heroAttack)===mordrenSpell&&!mordrenSpell.hit;
 const roomRotCloud=roomBound&&online()&&gg.phase==='Hero Phase'&&!immediateWorker&&event.isAttack===true&&
  event.attackerKind==='hero'&&event.attackerId===controlledHero()&&W.enemyId(en)==='E069'&&!!en.roomEnemyId3301;
 const flamingLongswordRolls={},concussiveRolls={},deepWoundsRolls=phaseBloodletterRolls??{};
 const stormcleaverRolls={},stormBowStaticRolls={};
 const recordStormcleaverRoll1061=(enemyId,kind,roll)=>{(stormcleaverRolls[enemyId]??={})[kind]=roll};
 const vampiricStrike=counter?.vampiric?counter:phaseStrike;
 if(event.isAttack&&!event.equipmentRider1061&&heroAttack?.attackerId===event.attackerId&&
    bannerAttackValues.get(heroAttack)&&W.bannerAttackBonus(gg,event.attackerId))
  log(`BANNER OF UNITY: ${heroDisplayName(event.attackerId)}'s first Attack this round gains +1 Attack.`);
 damageDepth++;try{result=W.damageEnemy(gg,en,amount,event,options({deferNightglassEclipse,equipmentAttackId:event.equipmentAttackId,wargHunterAttackId,recordQuickStrike:!online(),recordSkewer1061:!online(),recordFadeAway1061:!boundObjectiveRoom(),arcaneLensCard1061:lensCard,recordRecklessMomentum:!boundObjectiveRoom(),maulAttack,recordMaul:!online(),dragonfireAttack,chooseWandCurseHex,deferWandCurseHex,consecrationCard33627,
  ...(lanceActivation?{skewerActivationToken:lanceActivation.id}:{}),
  ...(roomRotCloud?{holdTheLineDamage:(effect,context)=>effect.ability==='E069.RotCloud'&&context.rotCloudDefeat?{pending:true}:null}:{}),
  vampiricLongsword:!(roomBound&&vampiricStrike?.vampiric),
  ...(vampiricStrike?.vampiric?{vampiricTurn:vampiricStrike.vampiricTurn??before.activationToken}:{}),
  vampiricRecovery:!roomBound||immediateWorker||window.ascRoomPhaseWorker33625?.executing?.(),
  guidingLightApplied1061:!!guidance,spiritMarkApplied1061:!!spiritMark,
  mordrenLifeDrain1061:paidMordrenSpell&&mordrenSpell.cardId==='H014-008'&&!roomBound,
  suppressQ004Journal:online()&&!equipmentPhaseId(),trophyHunter:!roomBound,
  concussiveStrike:committedHeroDamage,sunderingBlow:committedHeroDamage,
  deepWounds:committedHeroDamage||paidBloodletterCounter||!!phaseBloodletterRolls,
  recordConcussiveRoll1061:(kind,roll)=>{concussiveRolls[kind]=roll},
  recordStormcleaverRoll1061,stormcleaverCounter1061,
  recordStormBowStaticRoll1061:(kind,roll)=>{stormBowStaticRolls[kind]=roll},
  recordDeepWoundsRoll1061:(kind,roll)=>{deepWoundsRolls[kind]=roll},
  recordFlamingLongswordRolls:(kind,roll)=>{flamingLongswordRolls[kind]=roll}}))}finally{damageDepth--}
 const frost=soloFrostNovaCast1061;
 if(frost?.game===gg&&lensCard?.id==='H004-003'&&lensCard.uid===frost.cardUid&&
    event.attackerId==='Vaelis'&&event.isAttack&&!event.grant&&!event.equipmentRider1061&&
    Number(result.primaryDamage??result.damage)>0&&en.hp>0)frost.damaged.add(W.uid(gg,en));
 if(paidMordrenSpell&&!result.error)mordrenSpell.hit=true;
 if(sacrifice&&!result.error&&mechanics.consumeSacrificialPower(gg,event.attackerId,sacrifice.cardUid))
  log('Sacrificial Power: +4 Attack on Mordren’s current Attack.');
 if(Object.keys(flamingLongswordRolls).length)event.flamingLongswordRolls1061=flamingLongswordRolls;
 if(Object.keys(concussiveRolls).length)event.concussiveRolls1061=concussiveRolls;
 if(Object.keys(deepWoundsRolls).length)event.deepWoundsRolls1061=deepWoundsRolls;
 if(result.dragonfire)event.dragonfireEmber1061=true;
 const bowClaim=globalThis.ascEnemyHeroAttack1074.paidRecurveBowCard1061(heroAttack?.equipmentCard1061)?.claim;
 const paidBowCard=bowClaim&&heroAttack[bowClaim];
 const throwingKnifeBow=heroAttack?.equipmentCard1061==='H002-006'&&event.attackerId==='Lyra'&&
  goblinbaneSources.get(heroAttack)?.card?.id==='H002-006';
 if(!result.error&&(heroAttack?.owlbearBasic1061||throwingKnifeBow||paidBowCard)&&event.isAttack&&!event.grant&&!event.equipmentRider1061&&
    heroAttack.targetUid===W.uid(gg,en)&&S.wearWeapon(gg,event.attackerId,'EQ048')){
  const held=globalThis.ascGoblinbaneOil1061.weapon(gg,event.attackerId);
  if(held)recurveBowPrimaryHits1061.set(en,{game:gg,frame:heroAttack,hero:event.attackerId,eventId:event.eventId,...held});
 }
 if(!online()&&bowClaim)delete event[bowClaim];
 if(heroAttack?.owlbearBasic1061&&event.isAttack&&!event.grant&&!event.equipmentRider1061&&
    heroAttack.targetUid===W.uid(gg,en)&&W.dragonfireAvailable(gg,event.attackerId)){
  const target=W.find(gg,en,true),weapon=globalThis.ascGoblinbaneOil1061?.weapon(gg,event.attackerId);
  if(target&&['EQ011','EQ048'].includes(weapon?.weaponId))emberEquipmentPrimaryHits1061.set(en,{game:gg,frame:heroAttack,
   hero:event.attackerId,enemyId:String(en.roomEnemyId3301||target.uid),tileKey:target.key,eventId:event.eventId,
   ...weapon,damage:result.primaryDamage??result.damage,defeated:result.defeated});
 }
 if(result.curseHex)event.wandCurseHex1061=result.curseHex;
 if(event.titanBasic1061&&!online()){
  const primary=W.find(gg,en,true);
  if(primary)titan.offer(gg,'Garruk',{eventId:event.eventId,enemyId:en.roomEnemyId3301||primary.uid},{turnHero:'Garruk'});
 }
 if(event.explosiveBolt1061){
  damageDepth++;
  let splashes;
  try{
   splashes=quiver.resolveExplosiveBolt(gg,event.attackerId,event.explosiveBolt1061,en,online()?null:(other,n,fire,tile)=>{
    const blast=W.damageEnemy(gg,other,n,fire,options({trophyHunter:!roomBound}));
    log(`Explosive Bolt: ${other.name} suffers ${blast.damage} Fire Damage.`);
    if(blast.defeated){
     window.recordKill32521?.(event.attackerId,other,'Explosive Bolt');
     tile.enemies=tile.enemies.filter(enemy=>enemy!==other);
    }
    return blast.defeated;
   });
  }finally{damageDepth--}
  log('Explosive Crossbow needs a Reload before firing again.');
  if(splashes?.includes(true)&&!online()&&en.hp>0)window.q001AfterEnemyDefeat?.();
 }
 const glaiveCard=heroAttack?.glaiveSweepingCard1061;
 delete event.glaiveSweepingCard1061;
 const glaiveTile=(event.equipmentBasic1061==='EQ035'||glaiveCard)&&W.find(gg,en,true)?.key;
 const glaiveCopy=glaiveTile&&W.glaiveSweepingArcCopy1061(gg,glaiveTile,event,glaiveCard);
 if(glaiveCopy&&!result.error&&heroAttack?.targetUid===W.uid(gg,en))
  glaivePrimaries1061.set(en,{game:gg,hero:event.attackerId,frame:heroAttack,tileKey:glaiveTile,event,copyId:glaiveCopy,card:glaiveCard});
 const primaryTwinfang=heroAttack?.twinfangBasic1061&&event.isAttack===true&&event.attackerKind==='hero'&&
  !event.grant&&!event.equipmentRider1061&&!event.twinfangStrike1061&&!result.error&&!result.defeated;
 delete event.twinfangBasic1061;
 if(primaryTwinfang){
  const copy=globalThis.ascTwinfangFlurry1061?.copyId(gg,event.attackerId);
  if(copy)twinfangPrimaries1061.set(en,{game:gg,frame:heroAttack,hero:event.attackerId,copy,eventId:event.eventId});
 }
 if(!boundObjectiveRoom()&&heroAttack?.twinfangStrike1061&&event.twinfangStrike1061&&event.isAttack===true&&
    !event.grant&&!event.equipmentRider1061&&!result.error){
  globalThis.ascTwinfangFlurry1061?.arm(gg,event.attackerId,{firstEventId:event.twinfangStrike1061.priorEventId,
   secondEventId:event.eventId,enemyId:en.roomEnemyId3301||W.uid(gg,en)});
 }
 if(event.etchedWeapon1061&&!event.equipmentRider1061){
  etchedWeaponHits.set(en,{game:gg,round:gg.round,hero:event.attackerId,
   eventId:event.eventId,instanceId:event.etchedWeapon1061.instanceId});
 }
 if(cardTile)etchedCardHits.set(en,{game:gg,round:gg.round,hero:event.attackerId,cardUid:cardOrigin.uid,
  eventId:event.eventId,tileKey:cardTile});
 if(!online()&&bowHit)bow.settle(gg,event.attackerId,bowHit,{tileKey:bowTarget.key,enemy:en,eventId:event.eventId,log});
 if(rowanAttack&&!online())
  globalThis.ascHealingSummonsRules33627?.settleRowanAttack(gg,rowanAttack,{eventId:event.eventId,defeated:result.defeated},{log});
 const defeat=heroAttack?.aldricDefeat1061;
 delete event.aldricDefeat1061;
 if(defeat&&result.defeated&&event.isAttack&&heroAttack.targetUid===W.uid(gg,en)&&en.roomEnemyId3301&&!en.noXp1074&&!en.noLoot1074){
  event.aldricDefeat1061=defeat;
  aldricDefeatPayment1061={game:gg,enemy:en,resolutionId:defeat.resolutionId};
 }
 const localCard=heroAttack?.aldricLocalCard1061;
 delete event.aldricLocalCard1061;
 if(localCard&&event.isAttack&&event.attackerId==='Aldric'&&heroAttack.targetUid===W.uid(gg,en)){
  if(online()&&en.roomEnemyId3301){
   event[paidLocalStrikeClaims1061[localCard.id]]={cardUid:localCard.uid};
   paidLocalStrikePending1061={game:gg,eventId:event.eventId,id:null,enemy:en};
  }else if(!boundObjectiveRoom()){
   if(localCard.id==='H001-004')W.pommelStrike1061(gg,en,result.damage,options());
   else if(S.recordDefensiveSlash1061(gg,localCard.uid,event.eventId))log('Defensive Slash: Aldric gains +1 Armor until the start of his next turn.');
  }
 }
 const judgment=heroAttack?.judgmentFrame1061;
 delete event.judgmentFrame1061;
 if(judgment&&!result.error&&event.isAttack&&!event.equipmentRider1061&&!event.grant&&heroAttack.targetUid===W.uid(gg,en)){
  const {cardUid,selectedEnemyId,drawEligible}=judgment;
  if(online()&&en.roomEnemyId3301){
   event.equipmentCardUid1061=cardUid;
   event.judgmentAttack1061={cardUid,selectedEnemyId};
   paidLocalStrikePending1061={game:gg,eventId:event.eventId,id:null,enemy:en};
  }else if(!boundObjectiveRoom())globalThis.ascHealingSummonsRules33627.settleJudgment1061(gg,{
   eventId:event.eventId,cardUid,drawEligible,damage:result.damage
  },{log});
 }
 const moveStrike=heroAttack?.attackMoveFrame1061;
 delete event.attackMoveFrame1061;
 if(moveStrike&&!result.error&&event.isAttack&&!event.equipmentRider1061&&!event.grant&&heroAttack.targetUid===W.uid(gg,en)){
  if(online()&&en.roomEnemyId3301){
   event.attackMoveCard1061={cardUid:moveStrike.uid,selectedEnemyId:moveStrike.selectedEnemyId};
   paidLocalStrikePending1061={game:gg,eventId:event.eventId,id:null,enemy:en};
  }else if(!boundObjectiveRoom()){
   const turn=S.activationToken(gg,event.attackerId);
   queueMicrotask(()=>{
    if(G()===gg&&S.activationToken(gg,event.attackerId)===turn&&globalThis.ascHealingSummonsRules33627?.offerAttackMoveCard1061(
      gg,event.attackerId,moveStrike.id,moveStrike.uid,event.eventId)){render();mpScheduleState()}
   });
  }
 }
 const lyraCard=heroAttack?.paidLyraLocalCard1061;
 delete event.paidLyraLocalCard1061;
 if(lyraCard&&event.isAttack&&event.attackerId==='Lyra'&&heroAttack.targetUid===W.uid(gg,en)&&online()&&en.roomEnemyId3301){
  event[paidLocalStrikeClaims1061[lyraCard.cardId]]={cardUid:lyraCard.cardUid,selectedEnemyId:lyraCard.selectedEnemyId};
  paidLocalStrikePending1061={game:gg,eventId:event.eventId,id:null,enemy:en};
 }
 const lyraCardTwin=heroAttack?.lyraCardTwin1061;
 delete event.lyraCardTwin1061;
 if(lyraCardTwin&&!result.error&&!result.defeated&&event.isAttack===true&&event.attackerId==='Lyra'&&
    heroAttack.targetUid===W.uid(gg,en)&&W.find(gg,en,false)?.key===W.key(S.position(gg,'Lyra'))){
  lyraCardTwin.twinfangHit={eventId:event.eventId,enemyId:en.roomEnemyId3301||W.uid(gg,en),hpAfter:num(en.hp),
   tileAfter:W.key(S.position(gg,'Lyra'))};
 }
 const driving=heroAttack?.drivingAssaultCard1061;
 delete event.drivingAssaultCard1061;
 if(driving&&event.isAttack&&event.attackerId==='Aldric'&&heroAttack.targetUid===W.uid(gg,en)){
  if(online()&&en.roomEnemyId3301){
   event.drivingAssault1061={moveId:driving.id};
   paidLocalStrikePending1061={game:gg,eventId:event.eventId,id:null,enemy:en};
  }else if(!boundObjectiveRoom())globalThis.ascAldricDrivingAssault1061.finishAttack(gg,'Aldric',{
   id:driving.id,enemyId:en.roomEnemyId3301||W.uid(gg,en),eventId:event.eventId,damage:result.damage});
 }
 if(lanceActivation)lanceExchange.lanceHit={attack:event,hpBefore:beforeHitHp,
  enemyId:en.roomEnemyId3301||W.uid(gg,en),activationToken:lanceActivation.id,
  result:{actual:result.actual,defeated:result.defeated}};
 if(glaiveRiposte)postDamageStrike.glaiveHit={hero:event.attackerId,enemyId:en.roomEnemyId3301||W.uid(gg,en),
  activationToken:glaiveRiposte.activation.id,copyId:glaiveRiposte.copyId,fromKey:glaiveRiposte.tileKey,
  attack:event,hpBefore:beforeHitHp,hpAfter:num(en.hp),primaryDamage:result.actual};
 if(phaseStrike)phaseStrike.receipt={enemyId:en.roomEnemyId3301,enemyHpBefore,enemyHpAfter:num(en.hp),incoming:num(amount-channelDamageApplied-starterCounterDamage-openChannelDamage),afterDamage:result.damage,beforeState:before,heroConditions,enemyConditions:phaseEnemyConditions,
  flamingLongswordRolls1061:event.flamingLongswordRolls1061,deepWoundsRolls1061:event.deepWoundsRolls1061,...(maulCounter?{maulWeapon1061:maulWeapon}:{}),...(braceHit&&braceStrike.wandCurse?{enemyStatusSerial}:{}),
  ...(braceHit&&braceStrike.arcaneBallista?{sourceEnemyId:braceStrike.sourceEnemyId,sourceActivationToken:braceStrike.sourceActivationToken}:{}),
  ...(braceHit&&braceStrike.steelBrace?{sourceEnemyId:braceStrike.sourceEnemyId}:{}),
  ...(counterHit&&(postDamageStrike.arcaneBallista||postDamageStrike.lanceActivation||glaiveRiposte)?{
   sourceEnemyId:postDamageStrike.sourceEnemyId,payment:postDamageStrike.payment}:{}),
  ...(counterHit&&postDamageStrike.steelBasicCounter?{sourceEnemyId:postDamageStrike.sourceEnemyId}:{}),
  ...(phaseStrike.vampiric?{vampiricWeapon1061:phaseStrike.vampiric}:{}),
  ...(stormcleaverCounter1061&&Object.keys(stormcleaverRolls).length?{stormcleaverRolls1061:stormcleaverRolls}:{}),
  ...(braceHit&&event.recklessAssault1061?{recklessAssault1061:{heroHpBefore:heroHpBefore.Aldric,heroHpAfter:gg.hp}}:{}),
  attack:{attackerId:event.attackerId,isAttack:event.isAttack,weaponAttack:event.weaponAttack,ranged:event.ranged,damageType:event.damageType,eventId:event.eventId,
   ...(verifiedWeaponCounter?{attackerKind:event.attackerKind,weaponId:event.weaponId,equipmentCard1061:'BASIC'}:{}),
   ...(event.weaponId==='EQ054'?{weaponId:event.weaponId}:{}),
   ...((overwatchHit||phaseStrike.arcaneBallista)&&event.arcaneBallista1061?{weaponId:event.weaponId,arcaneBallista1061:event.arcaneBallista1061}:{}),
   ...(event.etchedWeapon1061?{etchedWeapon1061:event.etchedWeapon1061}:{}),
   ...(event.channelAttack1061?{channelAttack1061:event.channelAttack1061}:{}),
   ...(event.openChannelOverwatch1061?{openChannelOverwatch1061:event.openChannelOverwatch1061}:{}),
   ...(event.starterRiposte1061?{starterRiposte1061:event.starterRiposte1061}:{})}};
 if(counter)counter.target=en;
 if(counter)counter.receipt={...counterBefore,enemyStatusSerial,sourceEnemyId:counter.sourceEnemyId,sourceKey:counter.sourceKey,
  sourceConditions:counter.sourceConditions,payment:counter.payment,enemyHpAfter:num(en.hp),incoming:num(amount-channelDamageApplied-starterCounterDamage),
  afterDamage:result.damage,beforeState:before,flamingLongswordRolls1061:event.flamingLongswordRolls1061,deepWoundsRolls1061:event.deepWoundsRolls1061,...(maulCounter?{maulWeapon1061:maulWeapon}:{}),
  ...(counter.vampiric?{vampiricWeapon1061:counter.vampiric,vampiricTurn1061:counter.vampiricTurn}:{}),
  attack:{attackerId:event.attackerId,eventId:event.eventId,isAttack:event.isAttack,
   weaponAttack:event.weaponAttack===true,ranged:event.ranged,damageType:event.damageType,
   ...(lanceActivation||spearEntry?{attackerKind:event.attackerKind,weaponId:event.weaponId,equipmentCard1061:'BASIC'}:{}),
   ...(event.weaponId==='EQ054'?{weaponId:event.weaponId}:{}),
   ...(event.arcaneBallista1061?{weaponId:event.weaponId,arcaneBallista1061:event.arcaneBallista1061}:{}),
   ...(event.etchedWeapon1061?{etchedWeapon1061:event.etchedWeapon1061}:{}),
   ...(event.channelAttack1061?{channelAttack1061:event.channelAttack1061}:{}),
   ...(event.starterRiposte1061?{starterRiposte1061:event.starterRiposte1061}:{})}};
 const fury=globalThis.ascGarrukRelentlessFury1061;
 if(fury?.qualifies(gg,event.attackerId)&&!immediateWorker&&event.isAttack&&!event.equipmentRider1061&&!event.grant){
  const basic=!event.equipmentCard1061||event.equipmentCard1061==='BASIC';
  const card=heroAttack?.relentlessFuryCard1061;
  if(basic||card){
   event.relentlessFuryAttack1061=true;
   if(card)event.relentlessFuryCard1061=card;
   if(!roomBound&&result.defeated){
    const enemy=W.find(gg,en,true);
    if(enemy)fury.noteDefeat(gg,event.attackerId,{eventId:event.eventId,enemyId:en.roomEnemyId3301||enemy.uid,
     hpBefore:beforeHitHp,hpAfter:num(en.hp)});
   }
  }
 }
 if(event.isAttack&&event.attackerId)globalThis.ascMechanicsRules33621?.markAttack(gg,event.attackerId);
 const extras=globalThis.ascPartyResourceExtras1058;
 if(event.isAttack&&!event.equipmentRider1061&&heroAttack&&extras?.volcanicVent(gg,event.attackerId)){
  let attackId=lavaAttackFrames.get(heroAttack);
  if(!attackId){
   attackId=event.eventId;
   lavaAttackFrames.set(heroAttack,attackId);
   if(gg.phase!=='Hero Phase'||immediateWorker)pending.push({type:'lavaHeroBurst1061',game:gg,hero:event.attackerId});
   else if(!online())extras.volcanicAttack(gg,event.attackerId,attackId,sides=>1+Math.floor(Math.random()*sides));
  }
  if(online()&&gg.phase==='Hero Phase'&&!immediateWorker)event.lavaAttack1061=attackId;
 }
 if(!opts.authoritativePhaseArc1061){
  const effect={game:gg,enemy:en,tileKey:bowTarget?.key,event,damage:result.primaryDamage??result.damage,
   defeated:result.defeated,recordStormcleaverRoll1061};
  if(deferSecondaryLightning)deferSecondaryLightning(effect);
  else if(!captureNamedLightning1061(capture,effect))settleSecondaryLightning(effect);
 }
 if(Object.keys(stormcleaverRolls).length)event.stormcleaverRolls1061=stormcleaverRolls;
 if(Object.keys(stormBowStaticRolls).length)event.stormBowStaticRolls1061=stormBowStaticRolls;
 if(online()&&gg.phase==='Hero Phase'&&en.roomEnemyId3301&&!counter&&!phaseStrike&&!opts.authoritativePhaseArc1061){
  const overloadBasis=event.lightningLanceOverloadBasis1061??event.infernoOverloadBasis1061;
  const incoming=overloadBasis===undefined?num(rawAmount):
   Math.max(W.malacharAttackMinimum1061(event.equipmentCard1061),overloadBasis);
  (gg.pendingEnemyEvents1074??=[]).push({enemyId:en.roomEnemyId3301,incoming,attack:event,
   beforeState:before,afterDamage:result.damage,sourceHash1074:C.source.sha256});
  for(const [h,hp] of Object.entries(heroHpBefore)){
   const delta=num(S.body(gg,h)?.hp)-hp;
   if(delta)(gg.pendingEnemyHeroEffects1074??=[]).push({eventId:event.eventId,hero:h,hpDelta:delta});
  }
 }
 // The Health change can flush Combat while the card is still finishing its local play.
 if(online()&&event.recklessAssault1061&&/^H\d{3}-\d{3}$/.test(event.equipmentCard1061||''))queueMicrotask(()=>{
  if(G()===gg&&online())mpScheduleState();
 });
 if(!roomBound&&gg.phase==='Hero Phase'&&event.attackerId&&event.attackerKind!=='enemy'&&event.attackerKind!=='environment')
  window.ascTridentOfTheTides1061?.record(gg,event.attackerId,en,{eventId:event.eventId,hpBefore:beforeHitHp});
 if(result.defeated&&!deferSecondaryLightning&&capture?.lightning?.event!==event)queueDefeatedEnemyObjectives1061(gg,en);
 if(localCoordinatedHit?.ally===event.attackerId&&event.isAttack&&!event.equipmentRider1061&&!localCoordinatedHit.enemy)
  Object.assign(localCoordinatedHit,{enemy:en,damage:result.damage});
 scheduleDrain();return result.damage;
}
function guardHp(en){
 if(!handles(en))return;const desc=Object.getOwnPropertyDescriptor(en,'hp'),old=hpGuards.get(en);if(old?.get===desc?.get)return;let value=num(en.hp);const read=desc?.get?()=>desc.get.call(en):()=>value,set=desc?.set?v=>desc.set.call(en,v):v=>{value=v};
 const get=()=>read(),write=v=>{const n=Math.max(0,num(v)),before=num(read());if(damageDepth||n>=before||!G()||!W.find(G(),en)){set(n);return}incoming(en,before-n,{isAttack:!!heroAttack?.isAttack});};
 try{Object.defineProperty(en,'hp',{configurable:true,enumerable:true,get,set:write});hpGuards.set(en,{get})}catch(_){}
}
function ensure(){
 const gg=G();if(!gg?.tiles)return;
 W.q056NormalizeSegments(gg);
 W.q058NormalizeSites(gg);
 W.state(gg).sourceHash=C.source.sha256;
 if(!boundObjectiveRoom()){
  W.q039RecoverDen(gg);W.q057RecoverTrench(gg);W.q059RecoverDeepheart(gg);W.q059RecoverCrushed(gg);
  const finale=gg.campaign?.currentQuest;
  if(finale==='Q060')W.q060RecoverOpening(gg);
  if(finale==='Q072')W.q072RecoverOpening(gg);
  if(['Q012','Q060','Q072'].includes(finale)){
   const surge=W.state(gg).pending.find(e=>finale==='Q012'?W.isQ012FinalBannerActivation(e):e.type==='immediateActivation'&&e.sourceId===finale);
   if(surge&&!draining&&!pending.some(e=>e.id===surge.id)){pending.push(copy(surge));scheduleDrain()}
  }
 }
 if(!boundObjectiveRoom()&&!draining){
  const sweep=window.ascEncounterEffects1070?.pendingWolfRiderSweep?.(gg);
  if(sweep&&!pending.some(effect=>effect.id===sweep.id)){pending.push(copy(sweep));scheduleDrain()}
 }
 const ownsSpawns=!online()||immediateWorker||window.ascRoomPhaseWorker33625?.executing?.();
 for(const q of W.all(gg,true)){
  if(ownsSpawns&&!q.en.roomEnemyId3301&&!q.en.spawnObserved1061&&q.t.revealed!==false){q.en.spawnObserved1061=true;W.caveEnemyRevealed(gg,q.t,q.en)}
  if(handles(q.en)){q.en.enemyId??=W.enemyId(q.en);if(typeof q.en.attack==='string')q.en.attack=num(q.en.attack.split('/')[0]);guardHp(q.en)}
 }
 W.reconcileTethers(gg);guardObjectives();
}
function heroTarget(h){const p=window.heroPos(h);return {id:h,name:window.heroDisplayName(h),x:p.x,y:p.y,hp:window.heroCurrentHp(h),armor:window.heroArmorValue(h)}}
function choose(en,persist=false){const ctx=context(en),target=B.chooseTarget(ctx);if(persist&&target&&B.strategies[W.enemyId(en)]?.focus)(en.enemyState1074??={}).behaviorTargetId=target.id;return target?{...target,...heroTarget(target.id)}:null}
function suppressed(h){return W.heroEffects(G(),h,'suppressDefense').length>0}
function sourceEffects(en,hook,args=[],extra={}){return W.run(G(),en,hook,args,options(extra))}
const crudeHexAbility1061='E005.CrudeHex';
const counterMelodyAbility1061='H008-017.CounterMelody';
function confirmCounterMelody1061(message,signal){
 return window.ascGameChoice.confirm({title:'Counter Melody',message,acceptLabel:'Play Counter Melody',declineLabel:'Keep card',signal});
}
async function counterCrudeHex1061(game,en,plan,reflections){
 const effect=plan.effects.find(row=>row.ability===crudeHexAbility1061&&row.type==='status'&&row.status==='Weakened');
 if(!effect)return;
 if(reflections.get(crudeHexAbility1061)||window.heroEnemyAbilityWindow33611?.(en,[effect.targetId],'Crude Hex',
  {skipVaelis:reflections.has(crudeHexAbility1061),skipCassian:true}).canceled)return true;
 const hero='Cassian',source=W.find(game,en,false),round=game.round,phase=game.phase;
 const available=()=>{
  const unit=S.body(game,hero);
  const card=unit?.hand?.find(row=>row.id==='H008-017'&&row.uid&&row.cost===1&&row.speed==='Reaction');
  return W.party(game).includes(hero)&&unit?.hp>0&&source&&W.find(game,en,false)?.key===source.key&&
   W.key(S.position(game,hero))===source.key&&Number(unit.actions||0)-Number(unit.attackOnlyActions||0)>=1&&
   !S.actionError(unit,{duringTurn:false})?card:null;
 };
 const card=available();if(!card)return false;
 const actionsBefore=Number(S.body(game,hero).actions),room=mpRoom,mode=mpMode;
 const current=()=>G()===game&&game.round===round&&game.phase===phase&&mpRoom===room&&mpMode===mode&&
  available()?.uid===card.uid&&Number(S.body(game,hero).actions)===actionsBefore;
 let packet;
 if(boundObjectiveRoom()){
  const phaseTxnId=equipmentPhaseId(),route=enemyEntryRoutes1074.get(en);
  if(!online()||!phaseTxnId||!en.roomEnemyId3301)return false;
  const id=crypto.randomUUID(),wait=new Promise((resolve,reject)=>choiceWaiters.set(id,{resolve,reject}));
  mpSend('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId,targetId:hero,sourceUid:en.roomEnemyId3301,
   sourceHash1074:C.source.sha256,counterMelody1061:{cardUid:card.uid,enemyKey:source.key,affectedHero:effect.targetId,
    activationToken:en.enemyState1074?.activationToken,...(route?.token===phaseTxnId?{route:route.keys}:{})}});
  packet=await wait;
  if(packet.optionId!=='counter')return false;
  if(!current()||packet.counterMelody1061?.cardUid!==card.uid||packet.counterMelody1061.actionsBefore!==actionsBefore)
   throw Error('Cassian’s approved Counter Melody is no longer available.');
 }else{
  const controller=new AbortController();
  const monitor=setInterval(()=>{if(!current())controller.abort()},100);
  try{
   const message=`${en.name} uses Crude Hex on ${heroDisplayName(effect.targetId)}. Cancel it for 1 saved Action?`;
   if(!await confirmCounterMelody1061(message,controller.signal)||!current()||controller.signal.aborted)return false;
  }finally{clearInterval(monitor);controller.abort()}
 }
 if(!window.spendExtraReaction(hero,available())||Number(S.body(game,hero).actions)!==actionsBefore-1)
  throw Error('Cassian must pay 1 saved Action for Counter Melody.');
 if(packet)(game.counterMelodyReceipts1061??={})[packet.id]=packet.counterMelody1061;
 log('Crude Hex: canceled by Cassian’s Counter Melody.');
 return effect;
}
async function prepareSpellReflection1061(game,en,plan,hit){
 const rule=window.ascSpellReflection1061,decisions=new Map(),source=W.find(game,en,false);
 const phaseTxnId=equipmentPhaseId(),route=enemyEntryRoutes1074.get(en);
 if(!online()||!phaseTxnId||!source||!en.roomEnemyId3301)return decisions;
 for(const group of rule.groups(game,plan,hit)){
  const offer=rule.offer(game,group.targets);
  if(!offer)continue;
  const id=crypto.randomUUID(),wait=new Promise((resolve,reject)=>choiceWaiters.set(id,{resolve,reject}));
  mpSend('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId,targetId:rule.hero,sourceUid:en.roomEnemyId3301,
   sourceHash1074:C.source.sha256,spellReflection1061:{...group,cardUid:offer.cardUid,enemyKey:source.key,
    activationToken:en.enemyState1074?.activationToken,...(hit?{hit}:{}),
    ...(route?.token===phaseTxnId&&route.keys.at(-1)===source.key?{route:route.keys}:{})}});
  const answer=await wait;
  if(G()!==game)throw Error('The room changed before Spell Reflection could be settled.');
  if(answer.optionId!=='reflect'){decisions.set(group.ability,null);continue;}
  const proof=answer.spellReflection1061;
  if(!proof||proof.cardUid!==offer.cardUid||!rule.play(game,proof))
   throw Error('Vaelis’s approved Spell Reflection is no longer available.');
  decisions.set(group.ability,{id,proof});
 }
 return decisions;
}
function spellReflectionRetaliation1061(game,en,context={}){
 damageDepth++;
 try{
  const result=window.ascSpellReflection1061.retaliate(game,en,options(context));
  if(result?.hpAfter===0){
   window.encounterCompletion320?.();
   window.q001AfterEnemyDefeat?.();
  }
  return result;
 }finally{damageDepth--;}
}
function settleSpellReflection1061(game,en,decisions){
 const rule=window.ascSpellReflection1061;
 for(const [ability,decision] of decisions){
  if(!decision)continue;
  const {id,proof}=decision;
  const retaliation=proof.arcane?spellReflectionRetaliation1061(game,en,
   {deepWoundsRolls1061:proof.retaliation?.deepWounds?.rolls}):null;
  if(JSON.stringify(retaliation)!==JSON.stringify(proof.retaliation))
   throw Error('The original Spell Reflection retaliation changed during the Enemy ability.');
  (game[rule.proofField]??={})[id]=proof;
  log(`${ability.replace(/^E\d+\./,'').replace(/([a-z])([A-Z])/g,'$1 $2')}: canceled by Vaelis’s Spell Reflection.`);
 }
}
window.spellReflectionRetaliation1061=en=>boundObjectiveRoom()?null:spellReflectionRetaliation1061(G(),en);
async function elaraProtection(en,hook,plan){
 const game=G(),H=window.ascHealingSummonsRules33627,groups=new Map();
 for(const [cardId,rule] of Object.entries(H.elaraDefenses)){
  const aegis=cardId==='H003-011',kind=aegis?'aegis':'sanctuary';
  const requestField=aegis?'aegisOfDawn1061':'sanctuary1061';
  const resultField=aegis?'aegisOfDawnProof1061':'sanctuaryProof1061';
  for(const group of H.elaraDefenseGroups(game,plan,cardId)){
   const card=H.elaraDefenseCard(game,cardId);
   if(!card)break;
   const route=enemyEntryRoutes1074.get(en),enemyKey=W.find(game,en)?.key;
   const proof={...group,hook,cardUid:card.uid,enemyKey,activationToken:en.enemyState1074?.activationToken,
    ...(hook==='actionPlan'&&route&&route.token===equipmentPhaseId()&&route.keys.at(-1)===enemyKey?{route:route.keys}:{})};
   const id=crypto.randomUUID();
   const options=[{id:rule.option,label:`Play ${rule.name} (${rule.cost} Action${rule.cost===1?'':'s'})`},{id:'decline',label:'Decline Reaction'}];
   if(online()){
    const phaseTxnId=equipmentPhaseId();
    if(!phaseTxnId||!en.roomEnemyId3301)return groups;
    const wait=new Promise((resolve,reject)=>choiceWaiters.set(id,{resolve,reject}));
    mpSend('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId,targetId:'Elara',sourceUid:en.roomEnemyId3301,
     sourceHash1074:C.source.sha256,[requestField]:proof});
    if((await wait).optionId!==rule.option)continue;
   }else{
    if(typeof mpMode!=='undefined'&&mpMode==='remote'&&mpRoom)return groups;
    const targets=aegis?'an ally':'at least two allies';
    const answer=await showEnemyReactionChoice({id,prompt:`${en.name} would affect ${targets} at Elara’s Location. Play ${rule.name}?`,options});
    if(answer?.optionId!==rule.option)continue;
   }
   if(G()!==game||!H.elaraDefensePlay(game,cardId,proof,{commandId:id,log}))continue;
   if(online()){
    const tile=game.tiles[proof.tileKey];
    (game[resultField]??={})[id]={cardUid:card.uid,ground:copy(tile.consecratedAuthority33627),
     rosary:copy(S.body(game,'Elara').prayerOfShelter1061)||null};
   }
   const active=groups.get(group.ability)||{};
   active[kind]=group;groups.set(group.ability,active);
  }
 }
 return groups;
}
function aegisEffectOptions(game,groups){
 const H=window.ascHealingSummonsRules33627;
 return options({healthFloor:effect=>H.aegisFloor(game,effect.targetId,groups?.get(effect.ability)?.aegis)});
}
function finishAegisGroups(game,groups,ability){
 const H=window.ascHealingSummonsRules33627;
 if(G()!==game)return;
 for(const [name,active] of groups){
  if(!active.aegis||ability&&ability!==name)continue;
  H.finishAegis(game,active.aegis,{log});delete active.aegis;
 }
}
async function begin(en,{immediate=false,matronVeinEffect}={}){
 if(!handles(en)||openActivations.has(en))return;
 ensure();openActivations.add(en);
 const game=G();let groups=new Map(),bloodForBlood;
 await W.activationStart(game,en,options({activationPlan:async plan=>{
  groups=await elaraProtection(en,'activationStart',plan);
  const opts=aegisEffectOptions(game,groups),drowningToll=e=>e.type==='damage'&&e.ability==='E097.DrowningToll';
  const citadel=window.ascAldricLegendaryBastion1061?.lastCitadel;
  if(citadel?.receipt(game)?.active&&plan.effects.some(citadel.ritualPulse)){
   const effects=opts.filterEffects(en,plan.effects);
   const pulse=effects.filter(citadel.ritualPulse).map(effect=>({effect,before:heroCurrentHp(effect.targetId)}));
   const result=W.applyPlan(game,en,{...plan,effects},{...opts,filterEffects:undefined});
   for(const hit of pulse)hit.after=heroCurrentHp(hit.effect.targetId);
   for(const {effect,before,after} of pulse)if(after<before)
    await lastCitadelReaction1061(game,en,effect.targetId,{before,after,directEffect:effect});
   return result;
  }
  if(!plan.effects.some(drowningToll))return W.applyPlan(game,en,plan,opts);
  const effects=opts.filterEffects(en,plan.effects),toll=effects.find(drowningToll);
  if(toll){
   const redirected=await namedHoldTheLine1061(game,en,toll,{minimumHealth:opts.healthFloor?.(toll)});
   const actual=redirected||toll;
   const shifted=await phaseShiftTollDamage1061(game,en,toll,actual,opts);
   const shielded=await soulShieldTollDamage1061(game,en,toll,shifted,opts);
   const boneProtected=await boneProtectionToll1071(game,en,toll,shielded);
   const pendingToll=await energyShieldTollDamage1061(game,en,toll,boneProtected,opts);
   effects.splice(effects.indexOf(toll),1,...(pendingToll?[pendingToll]:[]));
   const hero=actual.targetId,before=heroCurrentHp(hero);
   const result=W.applyPlan(game,en,{...plan,effects},{...opts,filterEffects:undefined});
   const after=heroCurrentHp(hero);
   if(after<before)await lastCitadelReaction1061(game,en,hero,{before,after,directEffect:toll});
   if(G()===game&&after>0&&after<before&&en.hp>0){
    const hitId=window.ascKnightsLongsword1061.directHitId(toll);
    const hit={hitId,heroHpBefore:before,heroHpAfter:after,heroKey:W.key(S.position(game,hero)),
     enemyKey:W.find(game,en,false)?.key,directEffect:toll,effectResolved:true};
    if(hero==='Malachar')await postDamageCounter1061(en,hero,hit);
    if(hero==='Garruk')bloodForBlood=hit;
   }
   return result;
  }
  return W.applyPlan(game,en,{...plan,effects},{...opts,filterEffects:undefined});
 }}));
 const turn={game,enemy:en,id:en.enemyState1074.activationToken,immediate,matronVeinEffect,shieldWearers:new Set()};
 enemyTurns.push(turn);
 enemyTurnHistory1061.set(en,turn);
 if(bloodForBlood&&G()===game&&en.hp>0)await postDamageCounter1061(en,'Garruk',bloodForBlood);
 await drain(groups);finishAegisGroups(game,groups);
}
async function finish(en){
 if(!openActivations.has(en))return;
 openActivations.delete(en);
 const index=enemyTurns.findLastIndex(turn=>turn.enemy===en);
 try{W.activationEnd(G(),en,options());await drain()}
 finally{if(index>=0)enemyTurns.splice(index,1)}
}
function entryLoot(en){
 damageDepth++;
 try{return W.entryLoot1061(G(),en,options())}finally{damageDepth--}
}
function confirmSteelSpearBrace1061(message,acceptLabel,signal){
 return window.ascGameChoice.confirm({title:'Steel Spear — Brace',message,acceptLabel,declineLabel:'Decline Brace',signal});
}
async function steelSpearBrace1061(en,route,{forcedEntryId,matronVeinEffect,veilStep1061}={}){
 const game=G(),hosted=boundObjectiveRoom(),phaseTxnId=equipmentPhaseId();
 if(hosted&&(!online()||!phaseTxnId||!en.roomEnemyId3301))return;
 for(const hero of W.party(game)){
  const entry=W.steelSpearBraceEntry1061(game,hero,en,route);
  if(!entry)continue;
  let approved;
  if(hosted){
   const answer=await roomEquipmentDamage(hero,phaseTxnId,'steelSpearBrace1061',{
    enemyId:en.roomEnemyId3301,route,copy:entry.copy,enemyHpBefore:num(en.hp),beforeState:copy(en.enemyState1074||{}),
    heroConditions:copy(S.body(game,hero).conditions||[]),enemyConditions:copy(en.conditions||[]),
    ...(forcedEntryId?{forcedEntryId}:{}),...(veilStep1061?{veilStep1061}:{}),
   });
   if(answer.optionId!=='brace'||!answer.steelSpearBrace1061)continue;
   approved=answer.steelSpearBrace1061;
  }else if(!await confirmSteelSpearBrace1061(
   `${en.name} entered ${entry.target.t.name}. ${heroDisplayName(hero)} may make a free melee Attack.`,
   `Brace against ${en.name}`))continue;
  if(G()!==game)return;
  if(W.steelSpearBraceEntry1061(game,hero,en,route)?.copy!==entry.copy)continue;
  damageDepth++;
  let result;
  try{result=W.steelSpearBraceAttack1061(game,hero,en,route,approved?.eventId||crypto.randomUUID(),options({
   matronVeinEffect,...(hosted?{allowDragonfire:!!approved.dragonfire}:{}),
  }));}finally{damageDepth--}
  if(approved&&(!result||JSON.stringify(result)!==JSON.stringify(approved)))throw Error('Steel Spear Brace no longer matches the approved Enemy entry.');
  if(!result)continue;
  recordRiposteDragonfire1061(en,result);
  log(`Steel Spear — Brace: ${en.name} suffers ${result.damage} Damage.`);
  if(result.defeated){
   (window.recordKill32521||window.creditKill3259)?.(hero,en,'Steel Spear — Brace');
   entry.target.t.enemies=entry.target.t.enemies.filter(enemy=>enemy!==en);
   window.q001AfterEnemyDefeat?.();return;
  }
 }
}
async function moveEnemy(en,to,opts={}){
 const gg=G(),q=W.find(gg,en);if(!q||!gg.tiles[to]||q.key===to)return false;
 const ctx=context(en),edge=ctx.tiles[q.key].edges.find(e=>e.key===to);
 if(!edge||edge.blocked&&!opts.passBlocked||edge.fractured&&!opts.passBlocked)return false;
 if(!W.holdLineAllowsEnemyMove(gg,en,ctx,opts)){
  log('Hold the Line prevents '+en.name+' from voluntarily leaving Aldric’s Location.');return false;
 }
 if(opts.forced){const permit=A.forcedMoveAllowed(ctx);W.applyPlan(gg,en,permit,options());if(!permit.allowed){log(permit.reason||en.name+' cannot be moved.');return false}}
 else if(!opts.ignoreEngagement){
  const breakwater=opts.breakwaterSection&&ctx.quest.id==='Q052';
  const engaged=breakwater?B.engagedAt(ctx,q.key):ctx.heroes.some(h=>h.hp>0&&h.key===q.key)||ctx.blockers.some(p=>p.key===q.key);
  if(engaged)return false;
 }
 if(!opts.forced&&(S.movementError(en)||W.cripplingShotActive(gg,en)))return false;
 if(W.deferHoldLineDeparture(gg,en,{type:'moveEnemy',targetUid:q.uid,fromKey:q.key,toKey:to,
  forced:!!opts.forced,ignoreEngagement:!!opts.ignoreEngagement,noReactions:!!opts.noReactions,
  ...(opts.ability?{ability:opts.ability}:{}),...(opts.specialStep?{specialStep:true}:{})}))return false;
 const token=equipmentPhaseId()||W.phaseToken(gg),previous=enemyEntryRoutes1074.get(en);
 const route=previous?.token===token&&previous.keys.at(-1)===q.key?[...previous.keys,to]:[q.key,to];
 if(!opts.noReactions)enemyEntryRoutes1074.set(en,{token,keys:route});
 q.t.enemies=q.t.enemies.filter(e=>e!==en);(gg.tiles[to].enemies??=[]).push(en);en.movedThisActivation322=num(en.movedThisActivation322)+1;
 W.removeBackAlleysHidden1061(en,q.t);
 W.militiaSpearEntry(gg,en,to);
 W.closeGuardEntry(gg,en,to);
 log(en.name+' moves to '+gg.tiles[to].name+'.');
 if(!opts.forced)await settleSnareEntry1061(gg,en,route);
 const loot=entryLoot(en);
 if(loot?.stopMovement)en.enemyMovementEnded1074=true;
 if(loot?.defeated){
  if(!opts.forced&&loot.mechanicalTrap?.at(-1)?.hpAfter===0)
   await moveArcaneWard1061(gg,en,q.key,to,route,{trapDefeatBeforeHp:loot.mechanicalTrap[0].hpBefore});
  if(loot.caltrops?.hpBefore>0){
   if(boundObjectiveRoom())recordImmediatePatienceDefeat(en,to,loot.caltrops.hpBefore,'Caltrops');
   else window.ascMechanicsRules33621?.resolveDeathPatience?.(gg,to);
  }
  gg.tiles[to].enemies=gg.tiles[to].enemies.filter(e=>e!==en);return true;
 }
 if(en.hp<=0)return true;
 const ward=await moveArcaneWard1061(gg,en,q.key,to,route,{forced:!!opts.forced});
 if(ward?.killed)return true;
 sourceEffects(en,'unitMoved',[context(en).enemy,q.key,opts.moveInfo||opts]);
 const p=findE(en);
 if(p&&!opts.noReactions){
  await extraEnemyEntryReactionWindow(en,p,route);
  if(!opts.forced)await settleSnareEntry1061(gg,en,route);
  if(!opts.deferSteelSpearBrace&&(!opts.forced||!boundObjectiveRoom())&&en.hp>0){
   const veilStep1061=opts.ability==='E045.VeilStep'&&opts.sourceId==='E045'&&opts.sourceUid===q.uid&&
    opts.targetUid===q.uid&&opts.fromKey===q.key&&opts.toKey===to&&opts.activationToken===en.enemyState1074?.activationToken?
    {from:q.key,to,activation:opts.activationToken,...(opts.preAttackVeilStep?{preAttack:true}:{})}:undefined;
   await steelSpearBrace1061(en,route,{veilStep1061});
  }
 }
 if(en.hp>0&&ctx.heroes.some(h=>h.hp>0&&h.key===to))S.remove(en,'Hidden');
 W.reconcileTethers(gg);return true;
}
function legacyHoldTheLineEntry1061(en,from,to){
 const token=equipmentPhaseId();
 if(token&&window.ascKnightsLongsword1061?.legacyEnemy(en))enemyEntryRoutes1074.set(en,{token,keys:[from,to]});
}
async function travel(en,target){
 const gg=G();
 if(W.cripplingShotActive(gg,en))return choose(en,true);
 let ctx=context(en),mods=A.movement(ctx);W.applyPlan(gg,en,mods,options());const budget=Math.max(0,num(en.move)+num(mods.movementBonus)+W.buffs(gg,W.uid(gg,en),'movement')+W.goblinRaidsMovement(gg,en)-num(window.q003EnemyMovePenalty?.(en))-(en.locationMovePenaltyRound===gg.round?num(en.locationMovePenalty):0)-(S.has(en,'Slowed')?1:0));
 ctx=context(en,{movement:{...mods,budget,ignoreFirstTerrain:mods.ignoreFirstDifficult,ignoreDifficult:mods.ignoreTerrain}});const plan=B.movePlan(ctx,target);
 for(const step of plan.path||[]){const to=typeof step==='string'?step:step.key;if(!to||to===W.find(gg,en)?.key)continue;if(en.hp<=0||en.enemyMovementEnded1074)break;const from=W.find(gg,en)?.key,stepUse=(plan.stepUses||[]).find(s=>s.fromKey===from&&s.toKey===to)||{};if(!await moveEnemy(en,to,{ignoreEngagement:!!(mods.ignoreEngagement||plan.ignoreEngagement),passBlocked:!!stepUse.crossedBlockedConnection,moveInfo:stepUse,specialStep:!!stepUse.specialStep,breakwaterSection:target?.kind==='Breakwater Section',deferSteelSpearBrace:true}))break;
  if(en.hp<=0)break;
  const intercepted=window.ascBattlefieldSupport1071.target(gg,...to.split(',').map(Number));
  const route=enemyEntryRoutes1074.get(en)?.keys;
  const vanished=!intercepted&&await lyraEnemyEntryReactionWindow(en);
  if(en.hp>0)await steelSpearBrace1061(en,route,{matronVeinEffect:enemyTurns.findLast(turn=>turn.enemy===en)?.matronVeinEffect});
  if(intercepted||vanished||en.hp<=0)break;
 }
 delete en.enemyMovementEnded1074;await drain();return choose(en,true);
}
async function activate(en,{started=false,extra=false,statusAlreadyStarted=false,immediate=false,matronVeinEffect}={}){
 const gg=G();if(!handles(en)||num(en.hp)<=0)return;let ownStatus=false;
 if(!started){
  if(!statusAlreadyStarted){
   const from=findE(en),st=ascStatus33627.enemyStart(en,from);ownStatus=true;
   if(st.alive&&from&&q002EnemyWagonRaid(en,from,{deferDefeat:immediate&&online()})){
    if(G()!==gg)return;
    if(window.ascLocationQuestRules33627.q002WagonsDestroyed(gg)){
     ascStatus33627.enemyEnd(en,from);
     return;
    }
   }
   if(!st.alive||st.stunned||st.standing){
    if(st.removedStatus)await offerMaleficEcho(en,st.removedStatus);
    ascStatus33627.enemyEnd(en,findE(en));return;
   }
  }
  await begin(en,{immediate,matronVeinEffect});
 }
 try{
  if(num(en.hp)<=0)return;
  const section=W.q052SectionTarget(gg,en,options());
  let target=await travel(en,section||choose(en,true)),p=findE(en);
  if(!p||en.hp<=0)return;
  if(!section&&W.enemyId(en)==='E045'&&sourceEffects(en,'veilStepBeforeAttack',[target]).effects.length){
   await drain();
   if(G()!==gg||en.hp<=0||!(p=findE(en)))return;
   target=choose(en,true);
  }
  const bone=ascBattlefieldSupport1071.target(gg,p.x,p.y);
  if(bone)await resolveAttack(en,bone,{});else if(!section||!W.q052AttackSection(gg,en,options())){
   const ctx=context(en),chosen=target?ctx.heroes.find(h=>h.id===target.id):null,plan=A.actionPlan(ctx,chosen);
   const reflections=await prepareSpellReflection1061(gg,en,plan);
   const crudeHex=await counterCrudeHex1061(gg,en,plan,reflections);
   if(G()!==gg)return;
   const groups=await elaraProtection(en,'actionPlan',plan),attacks=plan.attacks||[];
   const effectOptions={...aegisEffectOptions(gg,groups),filterEffects:(source,effects)=>filterEffects(source,effects,reflections,crudeHex)};
   if(['E022','E031','E081'].includes(W.enemyId(en)))await applyStandFirmEnemyPlan1061(gg,en,plan,effectOptions,{groups});
   else W.applyPlan(gg,en,plan,effectOptions);
   settleSpellReflection1061(gg,en,reflections);await drain(groups);
   for(const ability of groups.keys())if(!attacks.some(attack=>attack.ability===ability))finishAegisGroups(gg,groups,ability);
   for(const [index,attack] of attacks.entries()){
    if(G()!==gg||en.hp<=0)break;
    const attacker=W.find(gg,attack.attackerUid)?.en||en;
    if(attack.targetKind==='spiritWolf'){
     const hit=W.resolveSpiritWolfAttack(gg,attacker,attack.targetId,1+Math.floor(Math.random()*6),
      options({recordSpiritWolfHit:online()&&!!equipmentPhaseId()}));
     await drain(groups);
     if(hit)lavaVentAfterEnemyAttack(gg,attacker);
    }else{
     await resolveAttack(attacker,heroTarget(attack.targetId),{...attack,...groups.get(attack.ability)});
     await drain(groups);
    }
    if(!attacks.slice(index+1).some(next=>next.ability===attack.ability))finishAegisGroups(gg,groups,attack.ability);
   }
   finishAegisGroups(gg,groups);
  }
 }finally{await finish(en);delete en.enemyMovementEnded1074;if(ownStatus)ascStatus33627.enemyEnd(en,findE(en))}
 if(!extra&&G()===gg&&en.hp>0&&A.extraActivations(context(en))>1)await activate(en,{extra:true});
 render();
}
function lavaVentAfterEnemyAttack(game,en){
 if(G()!==game)return;
 const result=W.lavaVentEnemyBurst(game,en,options());
 if(result?.defeated){
  window.encounterCompletion320?.();
  window.q001AfterEnemyDefeat?.();
 }
}
function wardingHexOffer1061(game,en){
 const hero='Veyra',unit=S.body(game,hero);
 if(!game.partyHeroes?.includes(hero)||!(unit?.hp>0)||S.actionError(unit,{duringTurn:false})||
    num(unit.actions)-num(unit.attackOnlyActions)<1)return null;
 const card=unit.hand?.find(held=>held.id==='H013-014'&&held.speed==='Reaction'&&held.cost===1&&typeof held.uid==='string'&&held.uid);
 if(!card)return null;
 const from=W.key(S.position(game,hero)),site=W.find(game,en,false);
 return from&&site&&B.distance(context(en),from,site.key)<=2?card:null;
}
async function wardingHexReaction1061(game,en,defender,card=wardingHexOffer1061(game,en)){
 if(!card)return null;
 const accepted=await window.ascGameChoice.confirm({title:'Warding Hex',
  message:`${en.name} declares an Attack against ${heroDisplayName(defender)}. Spend 1 saved Action to Weaken it for this Attack?`,
  acceptLabel:'Play Warding Hex (1 Action)',declineLabel:'Decline Warding Hex'});
 if(!accepted||G()!==game||!heroCanBeEnemyTarget(defender))return null;
 const held=wardingHexOffer1061(game,en);
 if(held?.uid!==card.uid||!spendExtraReaction('Veyra',held))return null;
 const wasPresent=S.has(en,'Weakened'),previous=en.statusDurations33628?.Weakened;
 const applied=window.ascVeyraWardingHexStatus1061(en);
 if(wasPresent){
  if(previous)(en.statusDurations33628??={}).Weakened=previous;
  else if(en.statusDurations33628)delete en.statusDurations33628.Weakened;
 }
 if(!applied)return null;
 const source=`H013-014:${enemyHitId1061(en)}`;
 S.recordTemporaryApplication(en,'Weakened',{source,wasPresent,round:game.round,duration:'Until the triggering Attack ends.'});
 return source;
}
async function divineShieldChoice1061(game,en,defender){
 const H=window.ascHealingSummonsRules33627;
 const offer=H.divineShieldOffer1061(game,defender);
 if(!offer||suppressed(defender)||!window.ascGameChoice)return null;
 const location=W.find(game,en,false)?.key,enemyId=en.roomEnemyId3301;
 if(!location)return null;
 const message=`${en.name} targets ${heroDisplayName(defender)} in Elara’s Location.`;
 let proof;
 if(boundObjectiveRoom()){
  const phaseTxnId=equipmentPhaseId(),order=enemyAttack?.meta.riposteOrder1061,commander=order?.game===game?order.source:null;
  const turn=commander?enemyTurnHistory1061.get(commander):enemyTurns.findLast(entry=>entry.enemy===en);
  const hitId=enemyHitId1061(en,turn),route=enemyEntryRoutes1074.get(en);
  if(!online()||!phaseTxnId||!enemyId||!hitId||turn?.game!==game)return null;
  const reply=await roomEquipmentDamage(offer.owner,phaseTxnId,'divineShield1061',{stage:'offer',defender,cardUid:offer.card.uid,
   enemyId,enemyKey:location,hitId,...(commander?{command:order.proof}:route?.token===phaseTxnId?{route:route.keys}:{})});
  if(reply.optionId!=='shield'||!reply.divineShield1061)return null;
  proof={choiceId:reply.divineShield1061.choiceId,phaseTxnId,enemyId,hitId};
 }else if(!await confirmEnemyReaction1074('Divine Shield',message,'Play Divine Shield (1 Action)'))return null;
 if(G()!==game||W.find(game,en,false)?.key!==location||suppressed(defender))return null;
 const current=H.divineShieldOffer1061(game,defender,offer.card.uid);
 return current?.tileKey===offer.tileKey&&spendExtraReaction(offer.owner,current.card)?{...current,proof}:null;
}
async function resolveAttack(en,target,meta={}){
 const gg=G();let p=findE(en);if(!p||num(en.hp)<=0||!target)return;const range=Math.max(num(en.range)+num(window.q003EnemyRange?.(en)),num(meta.range));let d=distance(p.x,p.y,target.x,target.y);
 if(d>range)return;
 if(target.boneServant1071){
  S.breakConcealment(en);
  const die=1+Math.floor(Math.random()*6);
  const mods=W.attackMods(gg,en,{id:target.id,key:p.x+','+p.y,kind:'boneServant'},{...meta,melee:true},options());
  const atk=Math.max(0,effAttack(en)+num(mods.attackBonus)+num(meta.attackBonus));
  const out=ascBattlefieldSupport1071.damage(gg,target.id,Math.max(1,die+atk));
  if(!out.error){
   delete en.enemyState1074?.fracturedStalkerAttack1070;
   settleCloseGuardAttack1061(gg,en);
   log(en.name+' attacks Bone Servant: '+out.damage+' damage'+(out.defeated?' — defeated.':'.'));
   lavaVentAfterEnemyAttack(gg,en);
  }
  return;
 }
 if(!heroCanBeEnemyTarget(target.id))return;
 const declaredHero=target.id;
 const ctx=context(en),from=key(p.x,p.y),inRange=(target,d)=>d<=B.attackRange(ctx,ctx.enemy,from,key(target.x,target.y),d,range);
 if(!inRange(target,d))return;
 d=distance(p.x,p.y,target.x,target.y);const effectiveEnemyRange=B.attackRange(ctx,ctx.enemy,from,key(target.x,target.y),d,range);
 let h=ctx.heroes.find(h=>h.id===target.id);
 const ranged=B.attackKind?B.attackKind(ctx.enemy,d)==='ranged':range>0;
 const attack={...meta,isAttack:true,ranged,melee:!ranged,damageType:W.enemyAttackDamageType1061(en,meta)};
 const attackAgainst=defender=>{
  const mods=W.attackMods(gg,en,defender,attack,options());
  return {mods,attack:Math.max(0,effAttack(en)+num(mods.attackBonus)+num(meta.attackBonus)),
   ignore:num(mods.ignoreArmor)+num(meta.ignoreArmor)};
 };
 let lyraReaction=null,lyraDamage=null,postDamage=null,duelistRiposte=null,resolvedAttack=false,barrier=null,divineShield=null,blinkEndedAttack=false,dodgeRoll=null,wardingHex=null;
 const typedWardingHex1061=!boundObjectiveRoom()&&!!window.ascGameChoice&&!!window.ascVeyraWardingHexStatus1061;
 const previous=enemyAttack;enemyAttack={en,targetId:target.id,meta:attack,before:heroCurrentHp(target.id)};
 const armorFor=(id,baseArmor,{borrowedDamage=false}={})=>{
  const ignoreArmor=enemyArmorIgnore322(en,p);
  const defenseSuppressed=suppressed(id);
  const runeArmor=defenseSuppressed?0:globalThis.ascEquipmentInstances1061?.protectiveRuneArmor?.(gg,id)||0;
  const shieldWall=S.shieldWallArmor1061(gg,id,{rangedAttack:ranged,armorSuppressed:defenseSuppressed});
  const sanctuary=defenseSuppressed?0:window.ascHealingSummonsRules33627.sanctuaryArmor(gg,id,meta.sanctuary);
  const citadel=defenseSuppressed?0:window.ascAldricLegendaryBastion1061?.lastCitadel?.armor(gg,id)||0;
  const closeGuard=borrowedDamage?0:W.closeGuardArmor(gg,id,en,{armorSuppressed:defenseSuppressed});
  const preparedArmor=borrowedDamage?0:S.preparedPositionArmor(gg,id,{armorSuppressed:defenseSuppressed});
  const attackArmor=baseArmor+runeArmor+shieldWall+sanctuary+citadel+closeGuard+preparedArmor+
   (!defenseSuppressed&&divineShield?.defender===id?divineShield.armor:0)+
   (barrier?.defender===id?window.ascArcaneBarrier1061.armor:0);
  const result=Tower?.incomingArmor?.(gg,id,{baseArmor:attackArmor,ignoreArmor,ranged,defenseSuppressed})||
   {armor:Math.max(0,attackArmor-ignoreArmor),coverSource:null};
  return {...result,shieldWall};
 };
 const reportArmorSupport=(id,{coverSource,shieldWall})=>{
  if(coverSource)log(`Tower Shield — Cover: ${heroDisplayName(id)} gains +1 Armor against this ranged Attack.`);
  if(shieldWall)log(`IRON SHIELD — Shield Wall: ${heroDisplayName(id)} gains +1 Armor against this ranged Attack from an allied Iron Shield.`);
 };
 let shieldOutcome={resolved:false};
 const recoverShield=(hero,dealt)=>{
  if(G()!==gg||divineShield?.defender!==hero)return;
  const hpBeforeRecovery=heroCurrentHp(hero);
  if(dealt===0&&hpBeforeRecovery>0)recoverFromDivineShield(gg,hero,divineShield);
  shieldOutcome={resolved:true,damage:dealt,hpBeforeRecovery,hpAfterRecovery:heroCurrentHp(hero)};
 };
 try{
   if(gg.partyHeroes?.includes('Elara'))divineShield=await divineShieldChoice1061(gg,en,declaredHero);
   if(G()!==gg)return;
   if(await unyieldingStandRedirect1061(gg,en,declaredHero)){
    target=heroTarget('Aldric');h=ctx.heroes.find(hero=>hero.id===target.id);
    Object.assign(enemyAttack,{targetId:target.id,before:target.hp});
   }
   if(G()!==gg)return;
   const wardingCard=typedWardingHex1061&&d<=effectiveEnemyRange&&wardingHexOffer1061(gg,en);
   if(wardingCard)wardingHex=await wardingHexReaction1061(gg,en,declaredHero,wardingCard);
   if(G()!==gg)return;
   Object.assign(enemyAttack,attackAgainst(h));S.breakConcealment(en);
   if(d<=effectiveEnemyRange){
   if(target.id==='Rowan')dodgeRoll=await dodgeRollReaction1061(en,target);
   let targetTile=g.tiles[key(target.x,target.y)],hasCover=ranged&&locationGrantsCover(targetTile);
   if(hasCover)log(`COVER: ${target.name} has terrain Cover at ${targetTile.name}.`);
   const die=(enemyAttack.lastDie=1+Math.floor(Math.random()*6));
   let atk=enemyAttackValue322(en,p,target),incomingArmor=armorFor(target.id,heroArmorValue(target.id));
   const redirect=await knightsLongswordRedirect1061(gg,en,target.id,Math.max(1,die+atk-incomingArmor.armor),range,attack);
   if(redirect){
    target=heroTarget(redirect);
    Object.assign(enemyAttack,attackAgainst(ctx.heroes.find(hero=>hero.id===redirect)),
     {targetId:redirect,before:heroCurrentHp(redirect)});
    if(target.id==='Rowan'&&!dodgeRoll)dodgeRoll=await dodgeRollReaction1061(en,target);
    atk=enemyAttackValue322(en,p,target);incomingArmor=armorFor(target.id,heroArmorValue(target.id));
   }
   let interpose=null;
   if(!['Aldric','Lyra'].includes(target.id)&&gg.heroHand?.some(card=>card.id==='H001-009')){
    interpose=await aldricProtectionChoice1061(en,die,atk,target,{interposeOnly:true});
    if(G()!==gg)return;
    if(interpose){
     target=heroTarget('Aldric');
     Object.assign(enemyAttack,attackAgainst(ctx.heroes.find(hero=>hero.id==='Aldric')),
      {targetId:'Aldric',before:heroCurrentHp('Aldric')});
     atk=enemyAttackValue322(en,p,target);
     incomingArmor=armorFor('Aldric',aldricArmor()+interpose.bonus);
    }
   }
   const beforeBarrier=Math.max(1,die+atk-incomingArmor.armor);
   if(hasCond(en,'Staggered')){
    removeCond(en,'Staggered');
    await offerMaleficEcho(en,'Staggered');
   }
   log(`ENEMY ATTACK — ${en.name} → ${heroDisplayName(target.id)}: d6 ${die} · Enemy Attack ${atk} · Effective Armor ${incomingArmor.armor} · Pre-Reaction Damage ${beforeBarrier}.`);
   reportArmorSupport(target.id,incomingArmor);
   const order=target.id==='Aldric'&&declaredHero===target.id&&!redirect&&!interpose&&gg.partyHeroes?.includes('Vaelis')?
    await chooseSharedDefenseOrder1061(gg,en):null;
   if(G()!==gg)return;
   if(order===null)barrier=await arcaneBarrierChoice1061(gg,en,target.id);
   const armor=barrier?armorFor(target.id,heroArmorValue(target.id)+(interpose?.bonus||0)).armor:incomingArmor.armor;
   let dmg=Math.max(1,die+atk-armor);
   if(target.id==='Aldric'){
    log(`${en.name} targets Aldric. Reaction window: Before Damage is applied.`);
    let defense;
    if(order===null){
     defense=await aldricDefenses1061(en,die,atk,bonus=>bonus?armorFor('Aldric',aldricArmor()+(interpose?.bonus||0)+bonus).armor:armor,
      {interposeHitId:interpose?.hitId});
    }else{
     let pick=null;
     for(const hero of order){
      if(G()!==gg)break;
      if(hero==='Vaelis')barrier=await arcaneBarrierChoice1061(gg,en,'Aldric');
      if(hero==='Aldric'){
       const armorBeforeDefense=armorFor('Aldric',aldricArmor()).armor;
       pick=await aldricDefense(en,die,Math.max(1,die+atk-armorBeforeDefense),{armor:armorBeforeDefense,attack:atk});
      }
     }
     const resolvedArmor=G()===gg?armorFor('Aldric',aldricArmor()+num(pick?.bonus)).armor:armor;
     defense={armor:resolvedArmor,picks:pick?[pick]:[],brace:pick?.name==='Brace'?pick:null};
    }
    try{
     if(G()!==gg)return;
     dmg=seraphineIntercession('Aldric',sanctuaryReduce('Aldric',Math.max(1,die+atk-defense.armor)));
     const blocked=await resolvedHeroDamage(en,p,target,dmg);
     if(declaredHero==='Aldric'&&!redirect&&!interpose&&blocked.before===1&&blocked.after===0)
      await recordDodgeRollPriorCasualty1061(gg,en,target.id);
     resolvedAttack=true;
     dmg=blocked.dealt;
     recoverShield(target.id,dmg);
     const defenses=defense.picks.map(pick=>pick.name).join(' and ');
     log(`${en.name}: ${die} + Attack ${atk} − Aldric Armor ${defense.armor}${defenses?` (${defenses} included)`:''} = ${dmg} damage.`);
     if(defense.brace&&dmg>2&&blocked.after>0&&en.hp>0)await braceCounter(en,defense.brace,blocked.before,blocked.after);
    }finally{finishAldricDefenses1061(gg,defense.picks);}
   }
   else if(target.id==='Seraphine'){
    const sArmor=armorFor('Seraphine',seraphineArmor()).armor;
    let sDmg=Math.max(1,die+atk-sArmor);
    if(!suppressed('Seraphine')&&g.seraphine.sanctuaryUntilRound>g.round){sDmg=Math.max(0,sDmg-1);log(`Sanctuary: Seraphine reduces Enemy Attack damage by 1.`)}
    sDmg=(await resolvedHeroDamage(en,p,target,sDmg)).dealt;
    resolvedAttack=true;
    recoverShield(target.id,sDmg);
    log(`${en.name}: ${die} + Attack ${atk} − Seraphine Armor ${sArmor} = ${sDmg} damage to Seraphine.`);
   }
   else if(target.id==='Lyra'){
    let lr=await lyraDeclaredReactionWindow(en,effectiveEnemyRange,range);
    if(!lr||G()!==gg)return;
    const lanceActivation=lr.counter&&currentLanceCounterActivation1061(gg,en,'Lyra');
    if(lanceActivation)lr.lanceHitId1061=enemyHitId1061(en,lanceActivation);
    if(lr.counter)lr.spearEntry1061=keepBackEntryWitness1061(gg,en);
    lyraReaction=lr;
    if(lr.ended){log(`${en.name}'s Attack against Lyra ends before damage.`);}
    else{
      resolvedAttack=true;
      const currentAtk=Math.max(0,atk-(lr.attackPenalty||0)),lArmor=armorFor('Lyra',lyraArmor()+(lr.armorBonus||0)).armor;
      // Current combat system is automatic-hit; "miss" reactions are retained but cannot naturally trigger until a miss/Accuracy rule exists.
      let lyraDmg=Math.max(1,die+currentAtk-lArmor);
      const protect=await aldricProtectionChoice1061(en,die,currentAtk,target);
      if(protect?.kind==='Interpose'){
        target=heroTarget('Aldric');
        Object.assign(enemyAttack,{targetId:'Aldric',before:heroCurrentHp('Aldric'),attack:currentAtk});
        const armorWithBonus=bonus=>armorFor('Aldric',aldricArmor()+protect.bonus+bonus).armor;
        const defense=await aldricDefenses1061(en,die,currentAtk,armorWithBonus,{interposeHitId:protect.hitId});
        try{
         if(G()!==gg)return;
         reportArmorSupport('Aldric',armorFor('Aldric',aldricArmor()+protect.bonus));
         const blocked=await resolvedHeroDamage(en,p,target,Math.max(1,die+currentAtk-defense.armor),{mark:false});
         log(`${en.name}: redirected to Aldric by Interpose. ${die} + Attack ${currentAtk} − Aldric Armor ${defense.armor} = ${blocked.dealt} damage.`);
         if(defense.brace&&blocked.dealt>2&&blocked.after>0&&en.hp>0)await braceCounter(en,defense.brace,blocked.before,blocked.after);
        }finally{finishAldricDefenses1061(gg,defense.picks);}
      }else if(protect){
        const redirected=armorFor('Aldric',aldricArmor()+protect.bonus,{borrowedDamage:true});
        reportArmorSupport('Aldric',redirected);
        let d2=Math.max(1,die+currentAtk-redirected.armor);
        d2=(await resolvedHeroDamage(en,p,heroTarget('Aldric'),d2,{mark:false,actualTarget:false})).dealt;
        log(`${en.name}: redirected to Aldric by ${protect.kind}. ${die} + Attack ${currentAtk} − Aldric Armor ${redirected.armor} = ${d2} damage.`);
        if(protect.kind==='Last Bastion'){drawHeroCards(1);log('Last Bastion: Aldric prevented damage to Lyra and draws 1 card.')}
      }else{
        lyraDmg=sanctuaryReduce('Lyra',lyraDmg);lyraDmg=seraphineIntercession('Lyra',lyraDmg);
        const resolved=await resolvedHeroDamage(en,p,target,lyraDmg);
        lyraDamage={before:resolved.before,after:resolved.after,damage:resolved.dealt};
        recoverShield(target.id,resolved.dealt);
        log(`${en.name}: ${die} + Attack ${currentAtk} − Lyra Armor ${lArmor} = ${resolved.dealt} damage to Lyra.`);
      }
    }
   }
   else{
    let a=armor,d2=Math.max(1,die+atk-a);
    let xr=await runtimeHeroReactionWindow(en,target,die,atk,d2,effectiveEnemyRange,{typedAttack:true,typedWardingHex1061,
     typedDivineShield1061:true});
    const beforeShadow=W.key(S.position(gg,target.id));
    await settleShadowReactions();
    const defender=heroTarget(target.id);
    const outOfRange=beforeShadow!==key(defender.x,defender.y)&&(xr?.name==='Blink'?
     !blinkAttackApplies1061(gg,en,effectiveEnemyRange):distance(p.x,p.y,defender.x,defender.y)>effectiveEnemyRange);
    if(xr?.cancel||outOfRange){
     blinkEndedAttack=xr?.name==='Blink';
     log(`${en.name}'s Attack against ${heroDisplayName(target.id)} ends before damage.`);d2=0;
    }else{
      // Armor alone leaves the normal minimum of 1 damage. Explicit prevention
      // applies after that floor and may reduce the Attack to 0.
      a=armorFor(target.id,heroArmorValue(target.id)+(xr?.armor||0)).armor;
      d2=Math.max(0,Math.max(1,die+atk-a)-(xr?.reduce||0));
      d2=sanctuaryReduce(target.id,d2);d2=seraphineIntercession(target.id,d2);
      if(xr?.floorOne)d2=Math.min(d2,Math.max(0,heroCurrentHp(target.id)-1));
      if(target.id==='Veyra'&&!xr?.soulShieldLegacy1061)d2=await soulShieldAttack1061(gg,en,d2);
      const shift=target.id==='Vaelis'&&await phaseShiftAttackChoice1061(gg,en,d2,range);
      if(shift?.endsAttack){
       enemyAttack.phaseShiftEndedAttack=true;
       log(`${en.name}'s Attack against Vaelis ends after Phase Shift changes the target’s eligibility.`);
      }
      else{
       const hasOwnedCounter=Object.hasOwn(postDamageCounters1061,target.id);
       const command=target.id==='Malachar'&&enemyAttack.meta.riposteOrder1061;
       const commander=command?.game===gg?command.source:null;
       const commanderTurn=commander&&enemyTurnHistory1061.get(commander);
       const hitId=hasOwnedCounter&&(!command||commanderTurn?.id===command.activationToken)?enemyHitId1061(en,commanderTurn||undefined):null;
       const hit=await resolvedHeroDamage(en,p,shift?heroTarget(target.id):target,shift?shift.reduced:d2);
       d2=hit.dealt;
       if(shift)enemyAttack.phaseShiftDamage=d2;
       if(hitId)postDamage={hitId,heroHpBefore:hit.before,heroHpAfter:hit.after,attackResolved:true,
        heroKey:W.key(S.position(gg,target.id)),enemyKey:W.find(gg,en)?.key,...(command?{command:command.proof}:{})};
       resolvedAttack=true;
       recoverShield(target.id,d2);
       if(d2===0&&xr?.divineShield)recoverFromDivineShield(gg,target.id,xr.divineShield);
       if(xr?.counter&&d2===0&&en.hp>0){let q=findE(en);if(q)extraBasicAttackAgainst(target.id,q,xr.name+' counter');}
       log(`${en.name}: ${die} + Attack ${atk} − ${heroDisplayName(target.id)} Armor ${a}${xr?.reduce?` − ${xr.reduce} prevention`:''} = ${d2} damage to ${heroDisplayName(target.id)}.`);
      }
    }
   }
  }
 }finally{
  try{
   if(dodgeRoll)finishDodgeRoll1061(gg,dodgeRoll);
   duelistRiposte=enemyAttack.duelistRiposte;
   if(G()===gg&&!blinkEndedAttack&&!enemyAttack.phaseShiftEndedAttack){
    const actual=enemyAttack.phaseShiftDamage??Math.max(0,enemyAttack.before-heroCurrentHp(target.id));
    sourceEffects(en,'afterAttack',[context(en).heroes.find(h=>h.id===target.id)],{attack:{...enemyAttack.meta,damage:actual,beforeArmor:num(enemyAttack.lastDie)+num(enemyAttack.attack)}});
   }
  }finally{
   if(wardingHex)S.expire(en,'source',{source:wardingHex});
   enemyAttack=previous;
  }
 }
 await drain();
 if(G()===gg){
  if(divineShield?.proof){
   const {choiceId,phaseTxnId,enemyId,hitId}=divineShield.proof;
   const reply=await roomEquipmentDamage(divineShield.owner,phaseTxnId,'divineShield1061',{
    stage:'settle',choiceId,enemyId,hitId,...shieldOutcome,
   });
   if(G()!==gg||!reply.divineShield1061)throw Error('Divine Shield could not settle its approved Attack.');
   (gg.divineShieldProof1061??={})[choiceId]=reply.divineShield1061;
  }
  if(barrier)await finishArcaneBarrier1061(gg,en,barrier,resolvedAttack);
  if(lyraDamage)await lyraFeintAfterAttack1061(en,lyraDamage);
  if(resolvedAttack)await lyraUncannyAfter1061(en,lyraReaction);
  if(postDamage){
   if(target.id==='Lucien')await perfectRiposte1061(gg,en,postDamage);
   if(en.hp>0)await postDamageCounter1061(en,target.id,postDamage);
  }
  if(resolvedAttack&&duelistRiposte)await offerDuelistRapierRiposte1061(gg,en,duelistRiposte);
  if(resolvedAttack)lavaVentAfterEnemyAttack(gg,en);
 }
}
const unyieldingStandAbility1061='H001-011.UnyieldingStand';
function confirmUnyieldingStand1061(message,signal){
 return window.ascGameChoice.confirm({title:'Unyielding Stand',message,acceptLabel:'Redirect to Aldric',
  declineLabel:'Keep original target',signal});
}
async function unyieldingStandRedirect1061(game,en,victim,{legacy=false,ballistaIndex}={}){
 const rules=window.ascBattlefieldSupport1071;
 if(!rules.canRedirect(game,victim))return false;
 const room=mpRoom,mode=mpMode,{round,phase}=game,from=W.key(S.position(game,victim));
 const ballista=ballistaIndex!==undefined,shot=ballista?W.q010BallistaShot(game,ballistaIndex):null;
 const source=ballista?null:W.find(game,en,false),standUid=game.unyieldingStand1071?.cardUid||null;
 if(ballista?shot?.victim!==victim:!source)return false;
 const attacker=ballista?`Fortress Gate Ballista ${ballistaIndex+1}`:en.name;
 const sourceCurrent=()=>{
  if(!ballista)return W.find(game,en,false)?.key===source.key;
  const live=W.q010BallistaShot(game,ballistaIndex);
  return live?.hitId===shot.hitId&&live.sourceKey===shot.sourceKey&&live.victim===victim;
 };
 const current=()=>G()===game&&game.round===round&&game.phase===phase&&mpMode===mode&&mpRoom===room&&
  rules.canRedirect(game,victim)&&heroCanBeEnemyTarget(victim)&&W.key(S.position(game,victim))===from&&
  sourceCurrent()&&(game.unyieldingStand1071?.cardUid||null)===standUid;
 if(!current())return false;
 if(boundObjectiveRoom()){
  const phaseTxnId=equipmentPhaseId(),legacySpiderling=legacy&&window.ascKnightsLongsword1061.legacyEnemy(en);
  const enemyId=ballista?shot.sourceId:en.roomEnemyId3301;
  if(!online()||!phaseTxnId||!enemyId||legacy&&!legacySpiderling)return false;
  const {attack,legacyBrace1061}=ballista?{}:aldricDefenseWitness1061(game,en,legacySpiderling);
  const witness=ballista?{hitId:shot.hitId,heroKey:shot.victimKey,enemyKey:shot.sourceKey}:attack||legacyBrace1061;
  if(!witness)return false;
  const result=await roomEquipmentDamage('Aldric',phaseTxnId,'unyieldingStand1061',{
   enemyId,victim,standUid,witness,...(legacySpiderling?{legacy:true}:{}),...(ballista?{ballistaIndex}:{}),
  });
  if(result.optionId!=='redirect')return false;
  const receipt=result.unyieldingStand1061;
  if(!current()||receipt?.standUid!==standUid||receipt?.victim!==victim||receipt?.hitId!==witness.hitId)
   throw Error('Aldric’s approved Unyielding Stand redirect is no longer current.');
  (game.unyieldingStandRedirects1061??={})[result.id]=receipt;
 }else{
  const controller=new AbortController(),monitor=setInterval(()=>{if(!current())controller.abort()},100);
  try{
   if(!await confirmUnyieldingStand1061(`${attacker} declared an Attack against ${heroDisplayName(victim)}. Aldric may become the target.`,controller.signal)||
      controller.signal.aborted||!current())return false;
  }finally{clearInterval(monitor);controller.abort()}
 }
 log(`PROTECTION: Aldric redirects ${attacker}’s Attack from ${heroDisplayName(victim)} using Unyielding Stand.`);
 return true;
}
async function knightsLongswordRedirect1061(game,en,victim,damage,range,attack,{legacy=false}={}){
 const rules=window.ascKnightsLongsword1061;
 if(!rules)return null;
 const owners=W.party(game).filter(hero=>hero!==victim&&S.wearWeapon(game,hero,'EQ005'));
 if(!owners.length)return null;
 const source=W.find(game,en,false),hitId=legacy?rules.legacyHitId(game,en):enemyHitId1061(en);
 if(!source||!hitId)return null;
 const loss={victim,hitId,sourceId:en.roomEnemyId3301||source.uid,range,damage};
 const incoming={damageType:attack.damageType,isAttack:true,rangedAttack:attack.ranged,
  meleeAttack:attack.melee,armorSuppressed:suppressed(victim),weatheredSource1061:W.printedBeast(en),
  minimumHealth:window.ascHealingSummonsRules33627.aegisFloor(game,victim,attack.aegis)};
 if(!S.heroDamage(copy(game),victim,damage,incoming))return null;
 for(const hero of owners){
  if(!rules.offer(game,hero,loss))continue;
  let approved;
  if(boundObjectiveRoom()){
   const phaseTxnId=equipmentPhaseId();
   if(!online()||!phaseTxnId||!en.roomEnemyId3301)continue;
   const id=crypto.randomUUID(),route=enemyEntryRoutes1074.get(en);
   const wait=new Promise((resolve,reject)=>choiceWaiters.set(id,{resolve,reject}));
   mpSend('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId,sourceUid:en.roomEnemyId3301,targetId:hero,sourceHash1074:C.source.sha256,
    holdTheLine1061:{...loss,sourceKey:source.key,route:route?.token===phaseTxnId?route.keys:undefined,legacy,
     actions:Number(S.body(game,hero).actions)}});
   approved=(await wait).holdTheLine;
   if(!approved||G()!==game)continue;
  }else if(!await confirmEnemyReaction1074('Hold the Line',
   `Redirect ${en.name}’s Attack from ${heroDisplayName(victim)} to ${heroDisplayName(hero)}.`,
   'Redirect Attack · 1 Action'))continue;
  if(G()!==game)return null;
  const receipt=rules.accept(game,hero,loss);
  if(!receipt||approved&&JSON.stringify(receipt)!==JSON.stringify(approved))throw Error('Hold the Line could not settle its approved Reaction.');
  log(`Hold the Line — ${heroDisplayName(hero)} spends 1 Action and becomes the target instead of ${heroDisplayName(victim)}.`);
  return hero;
 }
 return null;
}
function legacyHoldTheLine1061(en,victim,damage,range){
 if(!window.ascKnightsLongsword1061?.legacyEnemy(en))return null;
 return knightsLongswordRedirect1061(G(),en,victim,damage,range,
  {damageType:W.enemyAttackDamageType1061(en,{}),ranged:false,melee:true},{legacy:true});
}
function scriptedHoldTheLine1061(en,victim,damage,range){
 if(boundObjectiveRoom())return null;
 const ranged=range>0;
 return knightsLongswordRedirect1061(G(),en,victim,damage,range,
  {damageType:W.enemyAttackDamageType1061(en,{}),ranged,melee:!ranged});
}
async function q010BallistaRedirect1061(game,index,victim,die,armor,afterStand=false){
 const rules=window.ascKnightsLongsword1061,shot=W.q010BallistaShot(game,index);
 const redirectedVictim=afterStand?'Aldric':undefined;
 if(!rules||!shot||(redirectedVictim??shot.victim)!==victim)return null;
 const proof={...shot,victim,die,armor};
 for(const hero of W.party(game)){
  const offered=rules.ballistaOffer(game,hero,proof,redirectedVictim);
  if(!offered)continue;
  let approved;
  if(boundObjectiveRoom()){
   const phaseTxnId=equipmentPhaseId();
   if(!online()||!phaseTxnId)return null;
   const id=crypto.randomUUID(),wait=new Promise((resolve,reject)=>choiceWaiters.set(id,{resolve,reject}));
   mpSend('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId,sourceUid:shot.sourceId,targetId:hero,sourceHash1074:C.source.sha256,
    q010BallistaHoldTheLine1061:{...proof,actions:offered.beforeActions}});
   approved=(await wait).holdTheLine;
   if(!approved||G()!==game)continue;
  }else if(!await confirmEnemyReaction1074('Hold the Line',
   `Redirect Fortress Gate Ballista ${offered.ballista}’s Attack from ${heroDisplayName(victim)} to ${heroDisplayName(hero)}.`,
   'Redirect Attack · 1 Action'))continue;
  if(G()!==game)return null;
  const settled=rules.ballistaAccept(game,hero,proof,redirectedVictim);
  if(!settled||approved&&JSON.stringify(settled)!==JSON.stringify(approved))throw Error('Hold the Line could not settle the approved Fortress Gate Ballista Attack.');
  log(`Hold the Line — ${heroDisplayName(hero)} spends 1 Action to take the Fortress Gate Ballista Attack.`);
  return hero;
 }
 return null;
}
async function q010BallistaInterpose1061(game,index,victim,die,armor){
 if(victim==='Aldric'||!game.heroHand?.some(card=>card.id==='H001-009'))return null;
 const shot=W.q010BallistaShot(game,index);
 if(!shot)return null;
 const source={name:`Fortress Gate Ballista ${index+1}`,roomEnemyId3301:shot.sourceId};
 return aldricProtectionChoice1061(source,die,4,heroTarget(victim),{
  interposeOnly:true,q010Ballista:{index,hitId:shot.hitId,die,armor},
 });
}
function q010BallistaBrace1061(game,index,die,armor,applyDamage,interpose){
 const attack=4,damage=Math.max(1,die+attack-armor),shot=W.q010BallistaShot(game,index);
 if(!shot)return applyDamage(damage,armor);
 const source={name:`Fortress Gate Ballista ${index+1}`,roomEnemyId3301:shot.sourceId};
 return scriptedAldricDefense1061(source,die,damage,{armor,attack,applyDamage,
  q010Ballista:{index,hitId:shot.hitId,die,armor},interposeHitId:interpose?.hitId});
}
async function resolveFinalObjectiveAttack(en,effect){
 const game=G(),row=W.find(game,en,false),receipt=W.finalObjectiveAttackReceipt(game),spec=W.finalObjectiveAttackSpec(game);
 if(!spec||!receipt||row?.key!==effect.key||effect.key!==(receipt.result.attackTileKey||receipt.result.tileKey)||
    row.en.roomEnemyId3301!==receipt.result.enemyId||receipt.hero!==effect.actor)
  throw Error('The immediate Attack must match the paid final room objective.');
 const [x,y]=row.key.split(',').map(Number);
 const target=window.ascBattlefieldSupport1071.target(game,x,y)||chooseEnemyTarget(en,x,y);
 if(target){
  const serial=num(en.enemyState1074?.activationSerial)+1;
  const turn={game,enemy:en,id:W.phaseToken(game)+':'+W.uid(game,en)+':'+serial,immediate:true,finalBellEffect:effect,shieldWearers:new Set()};
  const priorActivation=en.enemyState1074?.activationToken;
  // This paid objective grants one Attack. Keep its identity available to reactions without running an activation.
  (en.enemyState1074??={}).activationToken=turn.id;
  enemyTurns.push(turn);enemyTurnHistory1061.set(en,turn);
  try{
   log(`${effect.sourceId} final ${spec.label}: ${en.name} attacks immediately.`);
   await resolveAttack(en,target,{range:num(en.range)});
   en.activatedRound=game.round;
  }finally{
   enemyTurns.splice(enemyTurns.indexOf(turn),1);
   const state=en.enemyState1074;
   if(state?.activationToken===turn.id){
    if(priorActivation===undefined)delete state.activationToken;
    else state.activationToken=priorActivation;
   }
  }
 }
 W.state(game).pending=W.state(game).pending.filter(pending=>pending.id!==effect.id);
}
function holdTheLineNamedPrompt1061(rules,hero,effect){
 return `Hold the Line — spend 1 saved Action for ${heroDisplayName(hero)} to take ${rules.directRule(effect).name} instead of ${heroDisplayName(effect.targetId)}?`;
}
function logHoldTheLineNamed1061(hero,effect){
 log(`Hold the Line — ${heroDisplayName(hero)} spends 1 Action and becomes the target of ${window.ascKnightsLongsword1061.directRule(effect).name}.`);
}
function localHoldTheLineDamage1061(effect,damageOptions){
 const rules=window.ascKnightsLongsword1061,game=G();
 const rule=rules?.directRule(effect);
 if(boundObjectiveRoom()||!rule?.location&&!rule?.defeat)return null;
 for(const hero of W.party(game)){
  if(!rules.directOffer(game,hero,effect,damageOptions)||!confirm(holdTheLineNamedPrompt1061(rules,hero,effect)))continue;
  const result=rules.directAccept(game,hero,effect,damageOptions);
  if(result){logHoldTheLineNamed1061(hero,effect);return result}
 }
 return null;
}
async function namedHoldTheLine1061(game,en,effect,damageOptions,resonantTollChoiceId){
 const rules=window.ascKnightsLongsword1061;
 if(!rules?.directRule(effect))return null;
 for(const hero of W.party(game)){
  const offer=rules.directOffer(game,hero,effect,damageOptions);
  if(!offer)continue;
  let approval;
  if(boundObjectiveRoom()){
   const phaseTxnId=equipmentPhaseId(),source=W.find(game,en,false);
   if(!online()||!phaseTxnId||!source||!en.roomEnemyId3301)continue;
   const id=crypto.randomUUID(),route=enemyEntryRoutes1074.get(en);
   const wait=new Promise((resolve,reject)=>choiceWaiters.set(id,{resolve,reject}));
   mpSend('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId,sourceUid:en.roomEnemyId3301,targetId:hero,sourceHash1074:C.source.sha256,
    holdTheLine1061:{sourceId:effect.sourceUid,sourceKey:source.key,hitId:offer.hitId,directEffect:effect,resonantTollChoiceId,
     route:route?.token===phaseTxnId?route.keys:undefined,actions:Number(S.body(game,hero).actions),damage:effect.amount}});
   approval=(await wait).holdTheLine;
   if(!approval||G()!==game)continue;
  }else if(!await confirmEnemyReaction1074('Hold the Line',
   `${heroDisplayName(hero)} can take ${rules.directRule(effect).name} instead of ${heroDisplayName(effect.targetId)}.`,
   'Redirect effect · 1 Action'))continue;
  if(G()!==game)return null;
  const result=rules.directAccept(game,hero,effect,damageOptions);
  if(!result||approval&&JSON.stringify(result.receipt)!==JSON.stringify(approval))throw Error(`Hold the Line could not settle ${rules.directRule(effect).name}.`);
  logHoldTheLineNamed1061(hero,effect);return result.effect;
 }
 return null;
}
function confirmEnemyReaction1074(title,message,acceptLabel,signal){
 return window.ascGameChoice.confirm({title,message,acceptLabel,declineLabel:'Decline Reaction',signal});
}
async function arcaneBarrierChoice1061(game,en,defender){
 const rule=window.ascArcaneBarrier1061,offer=rule?.offer(game,defender);
 if(!offer)return null;
 const enemy=W.find(game,en,false),phaseTxnId=equipmentPhaseId();
 const order=enemyAttack?.meta.riposteOrder1061,commander=order?.game===game?order.source:null;
 const turn=commander?enemyTurnHistory1061.get(commander):enemyTurns.findLast(entry=>entry.enemy===en);
 const hitId=enemyHitId1061(en,turn),enemyId=en.roomEnemyId3301||enemy?.uid;
 if(!enemy||!hitId)return null;
 const witness={...offer,enemyId,enemyKey:enemy.key,hitId};
 if(boundObjectiveRoom()){
  if(!online()||!phaseTxnId||!en.roomEnemyId3301||turn?.game!==game)return null;
  const route=enemyEntryRoutes1074.get(en);
  const proof={...witness,...(commander?{command:order.proof}:route?.token===phaseTxnId?{route:route.keys}:{})};
  const answer=await roomEquipmentDamage(rule.hero,phaseTxnId,'arcaneBarrier1061',{stage:'offer',...proof});
  if(answer.optionId!=='barrier'||!answer.arcaneBarrier1061)return null;
  witness.choiceId=answer.arcaneBarrier1061.choiceId;
 }else if(!await confirmEnemyReaction1074('Arcane Barrier',
  `${en.name} targets ${heroDisplayName(defender)} in Vaelis’s Location.`,
  `Play Arcane Barrier (${offer.cost===0?'0 Actions':'1 Action'})`))return null;
 if(G()!==game||!rule.play(game,defender,offer.cardUid,{log}))throw Error('Vaelis’s Arcane Barrier is no longer available.');
 return witness;
}
function blinkAttackApplies1061(game,en,suppliedRange){
 return reactionAttackApplies1061(game,en,window.ascBlink1061.hero,suppliedRange);
}
function reactionAttackApplies1061(game,en,hero,suppliedRange){
 const entry=W.find(game,en,false),to=W.key(S.position(game,hero));
 if(!entry||!S.canEnemyTarget(game,hero)||!to)return false;
 const ctx=context(en),position=S.position(game,hero);
 const distanceAfter=distance(...entry.key.split(',').map(Number),position.x,position.y);
 const range=enemyAttack?.en===en?Math.max(num(en.range)+num(window.q003EnemyRange?.(en)),num(enemyAttack.meta.range)):suppliedRange;
 return distanceAfter<=range&&distanceAfter<=B.attackRange(ctx,ctx.enemy,entry.key,to,distanceAfter,range);
}
async function energyShieldAttack1061(game,en,target,damage,incoming){
 const rule=window.ascEnergyShield1061,offer=rule?.offer(game,target,damage);
 if(!offer||!S.heroDamage(copy(game),target,damage,{...incoming,enemyRules1074:true}))return damage;
 const phaseTxnId=equipmentPhaseId();
 let witness;
 if(boundObjectiveRoom()){
  const entry=W.find(game,en,false),order=enemyAttack?.meta.riposteOrder1061;
  const commander=order?.game===game?order.source:null;
  const turn=commander?enemyTurnHistory1061.get(commander):enemyTurns.findLast(row=>row.enemy===en);
  const hitId=enemyHitId1061(en,turn),route=enemyEntryRoutes1074.get(en);
  if(!online()||!phaseTxnId||!entry||!en.roomEnemyId3301||!hitId||turn?.game!==game)return damage;
  witness={enemyId:en.roomEnemyId3301,enemyKey:entry.key,hitId,roll:enemyAttack.lastDie,
   ...(commander?{command:order.proof}:route?.token===phaseTxnId?{route:route.keys}:{})};
 }
 return resolveEnergyShield1061(game,en,offer,witness,phaseTxnId);
}
async function energyShieldTollDamage1061(game,en,original,effect,opts){
 const rule=window.ascEnergyShield1061,source=W.find(game,en,false);
 if(!rule||!source||original.ability!=='E097.DrowningToll'||effect?.type!=='damage'||effect.unavoidable)return effect;
 const offer=rule.offer(game,effect.targetId,effect.amount);
 const incoming={damageType:effect.damageType,minimumHealth:opts.healthFloor?.(effect),enemyRules1074:true};
 if(!offer||!S.heroDamage(copy(game),effect.targetId,effect.amount,incoming))return effect;
 const phaseTxnId=equipmentPhaseId(),route=enemyEntryRoutes1074.get(en);
 if(boundObjectiveRoom()&&(!online()||!phaseTxnId||!en.roomEnemyId3301))return effect;
 const witness={enemyId:en.roomEnemyId3301||source.uid,enemyKey:source.key,from:offer.location,
  hitId:window.ascKnightsLongsword1061.directHitId(original),directEffect:original,
  ...(route&&route.token===phaseTxnId?{route:route.keys}:{})};
 const remaining=await resolveEnergyShield1061(game,en,offer,witness,phaseTxnId);
 return remaining?{...effect,amount:remaining}:null;
}
async function resolveEnergyShield1061(game,en,offer,witness,phaseTxnId){
 const rule=window.ascEnergyShield1061,{target,damage}=offer;
 const message=`${heroDisplayName(target)} would suffer damage from ${en.name} in Mira’s Location.`;
 let approved,choiceId;
 if(boundObjectiveRoom()){
  const answer=await roomEquipmentDamage(rule.hero,phaseTxnId,'energyShield1061',{
   ...witness,target,location:offer.location,cardUid:offer.cardUid,damage,
  });
  approved=answer.energyShield1061;choiceId=answer.id;
  if(!approved||approved.target!==target||approved.damage!==damage||approved.hitId!==witness.hitId)return damage;
 }else if(!await confirmEnemyReaction1074('Energy Shield',message,'Play Energy Shield (1 Action)'))return damage;
 if(G()!==game)throw Error('The room changed before Energy Shield could resolve.');
 const used=rule.play(game,approved||offer);
 if(!used)throw Error('Energy Shield could not settle the approved damage and physical card.');
 if(approved)(game[rule.proofField]??={})[choiceId]=approved;
 log(`Energy Shield: Mira spends 1 saved Action and prevents ${damage-used.remaining} damage to ${heroDisplayName(target)}.`);
 return used.remaining;
}
async function soulShieldAttack1061(game,en,damage){
 const rule=window.ascSoulShield1061,offer=rule?.offer(game,en,damage);
 if(!offer)return damage;
 const phaseTxnId=equipmentPhaseId();
 let witness;
 if(boundObjectiveRoom()){
  const entry=W.find(game,en,false),order=enemyAttack?.meta.riposteOrder1061;
  const commander=order?.game===game?order.source:null;
  const turn=commander?enemyTurnHistory1061.get(commander):enemyTurns.findLast(entry=>entry.enemy===en);
  const hitId=enemyHitId1061(en,turn),route=enemyEntryRoutes1074.get(en);
  if(!online()||!phaseTxnId||!entry||!en.roomEnemyId3301||!hitId||turn?.game!==game)return damage;
  witness={enemyId:en.roomEnemyId3301,enemyKey:entry.key,hitId,roll:enemyAttack.lastDie,
   ...(commander?{command:order.proof}:route?.token===phaseTxnId?{route:route.keys}:{})};
 }
 return resolveSoulShield1061(game,en,offer,witness,phaseTxnId);
}
async function soulShieldTollDamage1061(game,en,original,effect,opts){
 const rule=window.ascSoulShield1061;
 if(!rule||original.ability!=='E097.DrowningToll'||effect?.targetId!==rule.hero||effect.type!=='damage'||effect.unavoidable)
  return effect;
 const offer=rule.offer(game,en,effect.amount),source=W.find(game,en,false);
 const incoming={damageType:effect.damageType,minimumHealth:opts.healthFloor?.(effect)};
 if(!offer||!source||!S.heroDamage(copy(game),rule.hero,effect.amount,incoming))return effect;
 const phaseTxnId=equipmentPhaseId(),route=enemyEntryRoutes1074.get(en);
 if(boundObjectiveRoom()&&(!online()||!phaseTxnId||!en.roomEnemyId3301))return effect;
 const witness={enemyId:en.roomEnemyId3301||source.uid,enemyKey:source.key,from:W.key(S.position(game,rule.hero)),
  hitId:window.ascKnightsLongsword1061.directHitId(original),directEffect:original,
  ...(route&&route.token===phaseTxnId?{route:route.keys}:{})};
 const remaining=await resolveSoulShield1061(game,en,offer,witness,phaseTxnId);
 return remaining?{...effect,amount:remaining}:null;
}
async function resolveSoulShield1061(game,en,offer,witness,phaseTxnId){
 const rule=window.ascSoulShield1061,{damage}=offer;
 let approved,choiceId;
 if(boundObjectiveRoom()){
  const answer=await roomEquipmentDamage(rule.hero,phaseTxnId,'soulShield1061',{...witness,
   cardUid:offer.cardUid,damage,reduction:offer.reduction});
  approved=answer.soulShield1061;choiceId=answer.id;
  if(!approved)return damage;
 }
 else if(!await confirmEnemyReaction1074('Soul Shield',`${en.name} would damage Veyra.`,
  `Prevent up to ${offer.reduction} damage (1 Action)`))return damage;
 if(G()!==game)throw Error('The room changed before Soul Shield could resolve.');
 const spent=rule.play(game,en,approved||offer);
 if(!spent)throw Error('Soul Shield could not settle the approved damage and physical card.');
 if(approved)(game[rule.proofField]??={})[choiceId]=approved;
 log(`Soul Shield: Veyra spends 1 saved Action and prevents ${damage-spent.remaining} damage.`);
 return spent.remaining;
}
async function blinkReaction1061(en,target,range){
 const rule=window.ascBlink1061,game=G(),plan=rule.offer(game);
 if(target.id!==rule.hero||!plan)return null;
 const entry=W.find(game,en,false),order=enemyAttack?.meta.riposteOrder1061;
 const commander=order?.game===game?order.source:null;
 const turn=commander?enemyTurnHistory1061.get(commander):enemyTurns.findLast(entry=>entry.enemy===en);
 if(!entry)return null;
 let approved,selection,choiceId;
 if(boundObjectiveRoom()){
  const phaseTxnId=equipmentPhaseId(),hitId=enemyHitId1061(en,turn),route=enemyEntryRoutes1074.get(en);
  if(!online()||!phaseTxnId||!hitId||!en.roomEnemyId3301||turn?.game!==game)return null;
  const answer=await roomEquipmentDamage(rule.hero,phaseTxnId,'blink1061',{cardUid:plan.cardUid,
   enemyId:en.roomEnemyId3301,enemyKey:entry.key,hitId,from:plan.from,
   ...(commander?{command:order.proof}:route?.token===phaseTxnId?{route:route.keys}:{})});
  approved=answer.blink1061;
  if(!approved)return null;
  selection=approved.tileKey;choiceId=answer.id;
 }else{
  const cost=`${plan.cost} Action${plan.cost===1?'':'s'}`;
  selection=await window.ascGameChoice.choose({title:'Blink',message:`${en.name} targets Vaelis. Choose a connected Location.`,
   options:plan.options.map(({tileKey})=>({id:tileKey,label:`Blink to ${game.tiles[tileKey].name||tileKey} (${cost})`})),
   cancelLabel:'Decline Blink'});
  if(!selection)return null;
 }
 if(G()!==game)throw Error('The room changed before Blink could resolve.');
 const card=S.body(game,rule.hero).hand.find(card=>card.uid===plan.cardUid);
 const play=rule.play(game,{cardUid:plan.cardUid,tileKey:selection},{move({tileKey}){
  const [x,y]=tileKey.split(',').map(Number);
  enterHeroLocation(rule.hero,x,y,'Blink');
  return W.key(S.position(game,rule.hero))===tileKey;
 },draw(){drawHeroRuntimeCards(rule.hero,1);}});
 if(!play||approved&&Object.entries(play).some(([key,value])=>approved[key]!==value))
  throw Error('The approved Blink could not resolve.');
 if(approved)(game[rule.proofField]??={})[choiceId]=approved;
 log(`Blink: Vaelis spends ${play.cost} Action${play.cost===1?'':'s'} to React.${play.arcane?' Entering an Arcane Location draws 1 card.':''}`);
 if(S.wearWeapon(game,rule.hero,'EQ072'))shadowReactions.push({game,hero:rule.hero,enemy:en,card,castId:choiceId});
 return {cancel:!blinkAttackApplies1061(game,en,range)};
}
function recordDodgeRollPriorCasualty1061(game,en,hero,ballistaIndex){
 const phaseTxnId=window.ascRoomPhaseWorker33625?.id?.();
 if(!phaseTxnId||G()!==game||!boundObjectiveRoom()||!online()||hero!=='Aldric'||
    !window.ascDodgeRoll1061?.offer(game))return;
 let proof;
 if(ballistaIndex!==undefined){
  const shot=W.q010BallistaShot(game,ballistaIndex);
  if(!shot||ballistaIndex!==0)return;
  proof={hero,ballistaIndex,enemyId:shot.sourceId,enemyKey:shot.sourceKey,hitId:shot.hitId};
 }else{
  if(game.campaign?.currentQuest!=='Q003'||W.enemyId(en)!=='E001'||!en.roomEnemyId3301||enemyAttack?.meta.riposteOrder1061)return;
  const turn=enemyTurns.findLast(entry=>entry.enemy===en);
  const enemyKey=W.find(game,en,false)?.key;
  if(!enemyKey||turn?.game!==game||turn.immediate||enemyEntryRoutes1074.get(en)?.token===phaseTxnId)return;
  proof={hero,enemyId:en.roomEnemyId3301,enemyKey,hitId:enemyHitId1061(en,turn)};
 }
 return roomEquipmentDamage(hero,phaseTxnId,'dodgeRollPriorCasualty1061',proof);
}
function q010DodgeRollPriorCasualty1061(game,index,hero,before,after){
 if(before===1&&after===0)return recordDodgeRollPriorCasualty1061(game,null,hero,index);
}
async function deflectReaction1061(en,target){
 const game=G(),hero='Kael',unit=S.body(game,hero),entry=W.find(game,en,false);
 const held=()=>unit?.hand?.find(card=>card.id==='H009-017'&&card.speed==='Reaction'&&card.cost===1&&card.uid);
 const cost=()=>S.innerFocus1061(game,hero)?0:1;
 const card=held();
 if(target.id!==hero||!card||!entry||!unit.hp||S.actionError(unit,{duringTurn:false})||
    num(unit.actions)-num(unit.attackOnlyActions)<cost())return false;
 const context=W.context(game,en),distance=B.distance(context,entry.key,W.key(S.position(game,hero)));
 if(B.attackKind(context.enemy,distance)!=='ranged')return false;
 const price=cost(),label=`Play Deflect (${price} Action${price===1?'':'s'})`;
 if(boundObjectiveRoom()){
  const phaseTxnId=equipmentPhaseId(),order=enemyAttack?.meta.riposteOrder1061;
  const commander=order?.game===game?order.source:null;
  const turn=commander?enemyTurnHistory1061.get(commander):enemyTurns.findLast(item=>item.enemy===en);
  if(!online()||!phaseTxnId||!en.roomEnemyId3301||turn?.game!==game)return false;
  const hitId=enemyHitId1061(en,turn),route=enemyEntryRoutes1074.get(en);
  const answer=await roomEquipmentDamage(hero,phaseTxnId,'kaelDeflect1061',{
   cardUid:card.uid,enemyId:en.roomEnemyId3301,enemyKey:entry.key,hitId,
   ...(commander?{command:order.proof}:route?.token===phaseTxnId?{route:route.keys}:{}),
  });
  const receipt=answer.kaelDeflect1061;
  if(!receipt)return false;
  if(receipt.cardUid!==card.uid||receipt.enemyId!==en.roomEnemyId3301||receipt.hitId!==hitId||receipt.cost!==price)
   throw Error('The approved Deflect belongs to another Attack or payment.');
 }else if(!await confirmEnemyReaction1074('Deflect',`${en.name} targets Kael with a Ranged Attack.`,label))return false;
 if(G()!==game||held()?.uid!==card.uid||cost()!==price||!spendExtraReaction(hero,card))
  throw Error('The approved Deflect could not spend its physical card.');
 return true;
}
async function dodgeRollReaction1061(en,target){
 const rule=window.ascDodgeRoll1061,game=G();
 if(target.id!==rule?.hero||suppressed(rule.hero))return null;
 const card=rule.offer(game),entry=W.find(game,en,false);
 if(!card||!entry)return null;
 const order=enemyAttack?.meta.riposteOrder1061,commander=order?.game===game?order.source:null;
 const turn=commander?enemyTurnHistory1061.get(commander):enemyTurns.findLast(entry=>entry.enemy===en);
 const sword=window.ascKnightsLongsword1061;
 const legacySpiderling=boundObjectiveRoom()&&sword?.legacyEnemy(en);
 const hitId=legacySpiderling?sword.legacyHitId(game,en):enemyHitId1061(en,turn);
 if(!hitId)return null;
 const proof={cardUid:card.uid,enemyId:en.roomEnemyId3301||entry.uid,hitId};
 const phaseTxnId=equipmentPhaseId(),route=enemyEntryRoutes1074.get(en);
 const request=en.roomEnemyId3301&&(turn?.game===game||legacySpiderling)?{...proof,enemyKey:entry.key,
  ...(legacySpiderling?{legacySpiderling:true}:{}),
  ...(commander?{command:order.proof}:route?.token===phaseTxnId?{route:route.keys}:{})}:null;
 return playDodgeRoll1061(game,en.name,proof,request,phaseTxnId);
}
function q010DodgeRoll1061(game,index,target){
 const rule=window.ascDodgeRoll1061;
 if(target!==rule?.hero||suppressed(rule.hero))return null;
 const card=rule.offer(game),shot=W.q010BallistaShot(game,index);
 if(!card||!shot)return null;
 const proof={cardUid:card.uid,enemyId:shot.sourceId,hitId:shot.hitId};
 return playDodgeRoll1061(game,`Fortress Gate Ballista ${index+1}`,proof,{...proof,ballistaIndex:index},equipmentPhaseId());
}
async function playDodgeRoll1061(game,attacker,proof,request,phaseTxnId){
 const rule=window.ascDodgeRoll1061;
 let choiceId;
 if(boundObjectiveRoom()){
  if(!online()||!phaseTxnId||!request)return null;
  const approved=await roomEquipmentDamage(rule.hero,phaseTxnId,'dodgeRoll1061',request);
  const receipt=approved.dodgeRoll1061;
  if(!receipt)return null;
  if(receipt.cardUid!==proof.cardUid||receipt.enemyId!==proof.enemyId||receipt.hitId!==proof.hitId)
   throw Error('The approved Dodge Roll belongs to another Attack.');
  choiceId=approved.id;
 }else if(!await confirmEnemyReaction1074('Dodge Roll',`${attacker} targets Rowan.`,
  'Play Dodge Roll (0 Actions)'))return null;
 if(G()!==game)throw Error('The room changed before Dodge Roll could resolve.');
 const effect=rule.play(game,proof);
 if(!effect)throw Error('The approved Dodge Roll could not resolve.');
 log('Dodge Roll: Rowan gains Guarded for this Attack.');
 return {effect,proof,choiceId};
}
function finishDodgeRoll1061(game,play){
 const rule=window.ascDodgeRoll1061;
 rule.finish(game,play.effect);
 if(play.choiceId)(game[rule.proofField]??={})[play.choiceId]=play.proof;
}
async function phaseShiftAttackChoice1061(game,en,damage,range){
 const rule=window.ascPhaseShift1061,attack=enemyAttack?.meta,room=boundObjectiveRoom();
 if(!rule||!attack)return null;
 const incoming={damageType:attack.damageType,isAttack:true,rangedAttack:attack.ranged,meleeAttack:attack.melee,
  armorSuppressed:suppressed(rule.hero),weatheredSource1061:W.printedBeast(en),
  minimumHealth:window.ascHealingSummonsRules33627.aegisFloor(game,rule.hero,attack.aegis)};
 const offer=rule.offer(game,damage,undefined,{arrowsMove:!room,preview:()=>S.heroDamage(copy(game),rule.hero,damage,incoming)});
 if(!offer)return null;
 const source=W.find(game,en,false),enemyId=en.roomEnemyId3301||source?.uid;
 if(!source)return null;
 const order=attack.riposteOrder1061,commander=order?.game===game?order.source:null;
 const turn=commander?enemyTurnHistory1061.get(commander):enemyTurns.findLast(entry=>entry.enemy===en);
 const hitId=enemyHitId1061(en,turn),phaseTxnId=equipmentPhaseId(),route=enemyEntryRoutes1074.get(en);
 if(!hitId)return null;
 if(room&&(!online()||!phaseTxnId||!en.roomEnemyId3301||turn?.game!==game))return null;
 const witness={enemyId,enemyKey:source.key,hitId,roll:enemyAttack.lastDie,
  ...(commander?{command:order.proof}:route?.token===phaseTxnId?{route:route.keys}:{})};
 return resolvePhaseShift1061(game,en,offer,witness,phaseTxnId,()=>blinkAttackApplies1061(game,en,range));
}
async function phaseShiftTollDamage1061(game,en,original,effect,opts,resonantTollChoiceId){
 const rule=window.ascPhaseShift1061,source=W.find(game,en,false);
 if(!rule||effect.targetId!==rule.hero||effect.type!=='damage'||effect.unavoidable||!source)return effect;
 const room=boundObjectiveRoom(),phaseTxnId=equipmentPhaseId();
 if(room&&(!online()||!phaseTxnId||!en.roomEnemyId3301))return effect;
 const incoming={damageType:effect.damageType,minimumHealth:opts.healthFloor?.(effect)};
 const offer=rule.offer(game,effect.amount,undefined,{arrowsMove:!room,preview:()=>S.heroDamage(copy(game),rule.hero,effect.amount,incoming)});
 if(!offer)return effect;
 const route=enemyEntryRoutes1074.get(en);
 const witness={enemyId:en.roomEnemyId3301||source.uid,enemyKey:source.key,hitId:window.ascKnightsLongsword1061.directHitId(original),
  directEffect:original,resonantTollChoiceId,...(route?.token===phaseTxnId?{route:route.keys}:{})};
 const shift=await resolvePhaseShift1061(game,en,offer,witness,phaseTxnId);
 if(!shift)return effect;
 return shift.reduced?{...effect,amount:shift.reduced}:null;
}
async function resolvePhaseShift1061(game,en,offer,witness,phaseTxnId,attackApplies){
 const rule=window.ascPhaseShift1061,room=boundObjectiveRoom();
 const {enemyId,hitId}=witness;
 let answer;
 if(room){
  answer=await roomEquipmentDamage(rule.hero,phaseTxnId,'phaseShift1061',{
   ...witness,cardUid:offer.cardUid,from:offer.from,damage:offer.damage,heroHp:heroCurrentHp(rule.hero),
  });
  if(!answer.phaseShift1061||G()!==game)return null;
 }else{
  const price=amount=>`${amount} Action${amount===1?'':'s'}`;
  const options=[{id:'stay',label:`Play and stay (${price(offer.cost)})`},...offer.moves.map(move=>({id:move.tileKey,
   label:`Move to ${game.tiles[move.tileKey].name} (${price(offer.cost+move.moveCost)})`})),{id:'decline',label:'Decline Reaction'}];
  answer=await showEnemyReactionChoice({id:hitId,ability:rule.ability,prompt:`${en.name} would damage Vaelis. Phase Shift prevents up to 2 damage. Vaelis may move and recover 1 Health if he enters an Arcane Location.`,options});
  if(!answer||answer.optionId==='decline'||G()!==game)return null;
 }
 const tileKey=answer.optionId==='stay'?null:answer.optionId;
 const card=S.body(game,rule.hero).hand.find(held=>held.uid===offer.cardUid);
 const result=rule.play(game,offer,tileKey,{log,move:destination=>{
  const [x,y]=destination.tileKey.split(',').map(Number);
  enterHeroLocation(rule.hero,x,y,'Phase Shift',{freeMoveAction:true,shortcutTerrain:destination.terrainCost});
 }});
 if(!result)throw Error('Phase Shift could not settle the approved Reaction.');
 const receipt={...result,enemyId,hitId,...(attackApplies?{endsAttack:!!tileKey&&!attackApplies()}:{directAbility:witness.directEffect.ability})};
 if(room){
  if(JSON.stringify(receipt)!==JSON.stringify(answer.phaseShift1061))throw Error('Phase Shift must match the room-approved Reaction.');
  (game[rule.proofField]??={})[answer.id]=receipt;
 }
 if(S.wearWeapon(game,rule.hero,'EQ072')){
  await shadowAfterReaction({game,hero:rule.hero,enemy:en,card,castId:room?answer.id:undefined});
 }
 return attackApplies?{...receipt,endsAttack:!attackApplies()}:receipt;
}
async function finishArcaneBarrier1061(game,en,proof,resolved){
 const rule=window.ascArcaneBarrier1061,phaseTxnId=equipmentPhaseId(),caster=S.body(game,rule.hero);
 const live=resolved&&proof.arcane&&W.find(game,en,false);
 const status={resolved,enemyHp:live?Number(en.hp):null,heroHp:Number(caster.hp)};
 let approved,tidalPullOffered;
 if(proof.choiceId){
  const answer=await roomEquipmentDamage(rule.hero,phaseTxnId,'arcaneBarrier1061',{
   stage:'settle',choiceId:proof.choiceId,hitId:proof.hitId,...status,
  });
  approved=answer.arcaneBarrier1061;tidalPullOffered=answer.tidalPullOffered;
  if(!approved||G()!==game)throw Error('The original Arcane Barrier Attack could not be verified.');
 }
 let retaliation=null;
 const damageTurn=proof.hitId.includes('/')?proof.hitId.slice(0,proof.hitId.lastIndexOf('/')):undefined;
 if(live){
  damageDepth++;
  try{retaliation=rule.retaliate(game,en,proof,options({vampiricTurn:damageTurn,deepWounds:true,
   deepWoundsRolls1061:approved?.retaliation?.deepWounds?.rolls}));}finally{damageDepth--;}
 }
 if(approved){
  const receipt={cardUid:proof.cardUid,defender:proof.defender,enemyId:proof.enemyId,hitId:proof.hitId,resolved,retaliation,
   ...rule.discountReceipt(proof)};
  if(JSON.stringify(receipt)!==JSON.stringify(approved))throw Error('The Arcane Barrier retaliation changed during the Enemy Attack.');
  (game[rule.proofField]??={})[proof.choiceId]=receipt;
 }
 if(retaliation?.hpAfter===0)window.q001AfterEnemyDefeat?.();
 else if(retaliation&&(!approved||tidalPullOffered))
  await damagedEnemyTidalPull(game,en,rule.hero,{...retaliation,turn:damageTurn},proof.choiceId);
}
function afterDamage(en,p,target,damage){if(!handles(en))return;const ctx=context(en),h=ctx.heroes.find(x=>x.id===target.id);sourceEffects(en,'afterDamage',[h,damage],{attack:{...(enemyAttack?.meta||{}),preArmorDamage:num(enemyAttack?.lastDie)+num(enemyAttack?.attack),damage}});if(h?.hp<=0)for(const q of W.all(G()))sourceEffects(q.en,'heroDefeat',[h]);}
function temporalStasisWindow1061(game,en,target,effect){
 const rule=window.ascTemporalStasis1061,triggerEncounter=effect&&effect.ability===rule?.rotCloud?rule.rotCloudEncounter(game,en):undefined;
 const hosted=boundObjectiveRoom(),entry=en&&W.find(game,en);
 const detachedFire=!en&&!hosted?rule?.detachedFireTrigger(game,target,effect):null;
 if(!detachedFire&&(!entry||!handles(en)))return null;
 const plan=rule?.option(game,target,undefined,triggerEncounter),phaseTxnId=equipmentPhaseId();
 if(!plan||hosted&&(!online()||!phaseTxnId||!en.roomEnemyId3301))return null;
 return {game,en,target,plan,entry,phaseTxnId,triggerEncounter,detachedFire};
}
async function approveTemporalStasis1061(current,loss,effect){
 const rule=window.ascTemporalStasis1061,{game,en,target,plan,entry,phaseTxnId,triggerEncounter,detachedFire}=current;
 const fireChanged=()=>detachedFire&&(boundObjectiveRoom()||rule.detachedFireTrigger(game,target,effect)!==detachedFire);
 if(fireChanged())return null;
 let approved;
 if(boundObjectiveRoom()){
  const route=enemyEntryRoutes1074.get(en),turn=enemyTurns.findLast(entry=>entry.enemy===en);
  const order=!effect&&enemyAttack?.meta.riposteOrder1061,commander=order?.game===game?order.source:null;
  const hitId=effect?null:enemyHitId1061(en,commander?enemyTurnHistory1061.get(commander):turn);
  const answer=await roomEquipmentDamage(rule.hero,phaseTxnId,'temporalStasis1061',{
   cardUid:plan.cardUid,target,sourceId:en.roomEnemyId3301,enemyId:en.roomEnemyId3301,enemyKey:entry.key,
   before:loss.before,damage:loss.damage,witness:loss.witness,heroKey:plan.from,hitId,
   ...(effect?{effect}:{}),...(commander?{command:order.proof}:route?.token===phaseTxnId?{route:route.keys}:{})});
  approved=answer.temporalStasis1061;
  if(!approved)return null;
 }else if(!await confirmEnemyReaction1074('Temporal Stasis',`${heroDisplayName(target)} would be defeated.`,
  `Play Temporal Stasis (${plan.cost} Action${plan.cost===1?'':'s'})`))return null;
 if(G()!==game)throw Error('The room changed before Temporal Stasis could resolve.');
 if(fireChanged())return null;
 return hit=>{
  const caster=S.body(game,rule.hero),card=caster.hand.find(card=>card.uid===plan.cardUid);
  const play=rule.play(game,target,plan.cardUid,hit,triggerEncounter);
  if(!play||approved&&Object.entries(play).some(([key,value])=>JSON.stringify(approved[key])!==JSON.stringify(value)))
   throw Error('The approved Temporal Stasis could not resolve.');
  if(approved)(game[rule.proofField]??={})[approved.id]=approved;
  if(!S.offBoard(caster)&&S.wearWeapon(game,rule.hero,'EQ072'))
   shadowReactions.push({game,hero:rule.hero,enemy:en,card,castId:approved?.id});
  log(`Temporal Stasis: Vaelis spends ${play.cost} Action${play.cost===1?'':'s'}. ${heroDisplayName(target)} remains at 1 Health and leaves the battlefield.`);
  return true;
 };
}
function abilityHeroDamage1061(hero,amount,label,opts={}){
 const game=G(),effect=opts.enemyEffect1061,en=effect&&W.find(game,effect.sourceUid)?.en;
 const current=!opts.unavoidable&&effect&&temporalStasisWindow1061(game,en,hero,effect);
 const deferDefeat=current?(loss,settle)=>{
  pending.push({type:'temporalStasisDefeat1061',game,current,loss,settle,effect});
  return true;
 }:undefined;
 return S.heroDamage(game,hero,amount,{...opts,log,deferDefeat},value=>window.damageHeroBy(hero,value,label,opts));
}
let resolvingAbilityStasis1061=null;
function waitForAbilityStasis1061(game,matches){
 const hit=[resolvingAbilityStasis1061,...pending].find(entry=>entry?.type==='temporalStasisDefeat1061'&&entry.game===game&&matches(entry));
 if(!hit)return null;
 return hit.completion??=new Promise(resolve=>{hit.finish=resolve;});
}
function waitForOrbFireStasis1061(game,hero){
 return waitForAbilityStasis1061(game,entry=>entry.current.target===hero&&entry.effect.ability==='E014.FireBomb');
}
function waitForNightstalkerRotCloud1061(game,enemy){
 return waitForAbilityStasis1061(game,entry=>entry.current.en===enemy&&entry.effect.ability==='E069.RotCloud');
}
async function settleAbilityStasis1061({current,loss,settle,effect}){
 const {game,en,target}=current;
 if(heroCurrentHp(target)<=0||S.offBoard(S.body(game,target)))return;
 const rule=window.ascTemporalStasis1061;
 const available=rule.option(game,target,current.plan.cardUid,current.triggerEncounter);
 const decide=available?await approveTemporalStasis1061(current,loss,effect):null;
 settle(decide);
 const after=heroCurrentHp(target);
 if(en&&after<loss.before){
  W.rememberSourcedEnemyHeroDamage1061(game,W.find(game,effect.sourceUid)?.en,effect,loss.before-after);
  queueStormwoven(game,en,target,loss.before,after);
 }
 if(after<=0&&!effect.deferHeroFate)for(const row of W.all(game))sourceEffects(row.en,'heroDefeat',[W.normalHero(game,target,options())]);
}
async function boneProtectionToll1071(game,en,original,effect,resonantTollChoiceId){
 if(effect?.type!=='damage'||effect.unavoidable||!(effect.amount>0))return effect;
 const source=W.find(game,en,false),phaseTxnId=equipmentPhaseId(),route=enemyEntryRoutes1074.get(en);
 if(!source)return effect;
 const witness={enemyKey:source.key,hitId:window.ascKnightsLongsword1061.directHitId(original),
  directEffect:original,resonantTollChoiceId,...(route&&route.token===phaseTxnId?{route:route.keys}:{})};
 const amount=await boneProtectionWindow1071(game,en,effect.targetId,effect.amount,witness);
 return {...effect,amount,boneProtectionResolved1071:true};
}
async function boneProtectionWindow1071(game,en,victim,damage,directWitness){
 const rules=window.ascBattlefieldSupport1071,hero='Mordren',used=[],hosted=boundObjectiveRoom();
 const phaseTxnId=hosted&&equipmentPhaseId();
 const witness=phaseTxnId&&(directWitness||aldricDefenseWitness1061(game,en,false).attack);
 if(hosted&&(!online()||!witness||!en.roomEnemyId3301))return damage;
 while(damage>0){
  const choices=rules.boneProtectionChoices(game,victim,damage,used);
  if(!choices.length)break;
  let answer,selected;
  if(hosted){
   answer=await roomEquipmentDamage(hero,phaseTxnId,'boneProtection1071',{
    ...witness,enemyId:en.roomEnemyId3301,victim,damage,
   });
   selected=answer.boneProtection1071;
  }else{
   answer=await showEnemyReactionChoice({id:crypto.randomUUID(),hero,ability:'Mordren.BoneProtection',
    prompt:`${en.name} would deal ${damage} damage to ${heroDisplayName(victim)}. Spend 1 saved Action and choose one Bone Servant to remove?`,
    options:[...choices,{id:'decline',label:'Decline Reaction'}]});
   selected=choices.find(choice=>choice.id===answer?.optionId);
  }
  if(G()!==game)throw Error('The room changed before Mordren’s Bone Servant Reaction resolved.');
  if(!selected)break;
  const result=rules.useBoneProtection(game,{victim,damage,cardUid:selected.cardUid,pieceId:selected.pieceId,used});
  if(result.error||hosted&&Object.entries(result).some(([key,value])=>selected[key]!==value))
   throw Error('The chosen Bone Servant Reaction could not resolve.');
  if(hosted)(game.boneProtectionPhase1071??={})[answer.id]=result;
  used.push(result.cardId);damage=result.damage;
 }
 return damage;
}
async function applyStandFirmEnemyPlan1061(game,en,plan,effectOptions,{hit,groups}={}){
 const rules=window.ascPartyResourceExtras1058,hero='Seraphine';
 const card=rules.standFirmCard(game,hero);
 if(!card||!plan.effects.some(effect=>rules.standFirmEnemyRider(game,effect,W)))return W.applyPlan(game,en,plan,effectOptions);
 const opts={...effectOptions,filterEffects:undefined};
 let effects=effectOptions.filterEffects(en,plan.effects);
 const natureDamage=effect=>effect.type==='damage'&&effect.ability==='E031.NaturesWrath';
 const damage=effects.filter(natureDamage);
 if(damage.length){
  // The Reaction can prevent Seraphine's Rooted after the party takes Nature damage.
  W.applyPlan(game,en,{...plan,effects:damage},opts);
  await drain(groups);
  if(G()!==game)return plan;
  effects=effects.filter(effect=>!natureDamage(effect));
 }
 const held=rules.standFirmCard(game,hero,card.uid);
 const rider=held&&effects.find(effect=>rules.standFirmEnemyRider(game,effect,W));
 if(rider&&await standFirmEnemyEffect1061(game,en,held,rider,hit))effects=effects.filter(effect=>effect!==rider);
 if(!damage.length)return W.applyPlan(game,en,{...plan,effects},opts);
 if(G()===game)for(const effect of effects)W.apply(game,effect,opts);
 return plan;
}
async function standFirmEnemyEffect1061(game,en,card,rider,hit){
 const rules=window.ascPartyResourceExtras1058,hero='Seraphine';
 const phaseTxnId=equipmentPhaseId(),route=enemyEntryRoutes1074.get(en);
 const label=rider.status||'Knockback';
 let answer;
 if(boundObjectiveRoom()){
  const enemyKey=W.find(game,en,false)?.key;
  if(!online()||!phaseTxnId||!enemyKey||!en.roomEnemyId3301)return false;
  answer=await roomEquipmentDamage(hero,phaseTxnId,'standFirmEnemy1061',{
   enemyId:en.roomEnemyId3301,enemyKey,cardUid:card.uid,ability:rider.ability,activationToken:rider.activationToken,
   ...(route?.token===phaseTxnId?{route:route.keys}:{}),...hit,
  });
 }else answer=await showEnemyReactionChoice({id:crypto.randomUUID(),hero,ability:card.id,
  prompt:`${en.name} would apply ${label}. Play Stand Firm?`,
  options:[{id:'standFirm',label:'Play Stand Firm (0 Actions)'},{id:'decline',label:'Decline Reaction'}]});
 if(answer?.optionId!=='standFirm')return false;
 if(G()!==game||boundObjectiveRoom()&&answer.standFirmEnemy1061?.cardUid!==card.uid||!rules.payStandFirm(game,hero,card.uid))
  throw Error('The selected physical Stand Firm cannot resolve.');
 if(answer.standFirmEnemy1061)(game.standFirmEnemyReceipts1061??={})[answer.id]=answer.standFirmEnemy1061;
 log(`Stand Firm: Seraphine ignores ${label}.`);
 return true;
}
async function standFirmEnemyDamage1061(game,en,target,before,after){
 const hero='Seraphine',rules=window.ascPartyResourceExtras1058;
 if(target.id!==hero||after<=0||after>=before||!['E021','E024','E077'].includes(W.enemyId(en))||!rules.standFirmCard(game,hero))return false;
 const ctx=context(en,{attack:{...(enemyAttack?.meta||{}),preArmorDamage:num(enemyAttack?.lastDie)+num(enemyAttack?.attack),damage:before-after}});
 const plan=A.afterDamage(ctx,ctx.heroes.find(row=>row.id===hero),before-after);
 await applyStandFirmEnemyPlan1061(game,en,plan,options(),{hit:{hitId:enemyHitId1061(en),heroHpBefore:before,heroHpAfter:after}});
 return true;
}
function roomWolfPackDefeat1061(game,hero,enemy,hpBefore){
 const rules=window.ascEncounterEffects1070;
 const phase=equipmentPhaseId(),entry=online()&&phase&&W.find(game,enemy,false);
 if(!entry||!enemy.roomEnemyId3301||enemyAttack?.en!==enemy||!rules?.wolfPackEncounter(game,enemy))return;
 const hitId=enemyHitId1061(enemy);
 if(!hitId||!rules.beginWolfPackLoss(game,hero,enemy,{hpBefore,hitId}))return;
 const route=enemyEntryRoutes1074.get(enemy);
 (game[rules.wolfPackWitnessField]??=[]).push({hero,enemyId:enemy.roomEnemyId3301,enemyKey:entry.key,hpBefore,hitId,
  ...(route?.token===phase&&route.keys.length>1?{route:route.keys}:{})});
}
async function soloWolfPackDefeat1061(game,hero,enemy,hpBefore){
 const rules=window.ascEncounterEffects1070,picker=window.ascGameChoice;
 if(boundObjectiveRoom()||!picker||!rules?.wolfPackEncounter?.(game,enemy))return;
 const hitId=enemyHitId1061(enemy)||crypto.randomUUID();
 const loss=rules.beginWolfPackLoss(game,hero,enemy,{hpBefore,hitId});
 if(!loss)return;
 const options=rules.wolfPackConsumables(game,hero).map(({id,name,qty})=>({id,label:name,description:`${qty} carried`}));
 const item=await picker.choose({title:'Wolf Pack — Discard a Consumable',
  message:`${heroDisplayName(hero)} must discard one carried Consumable before recovering.`,options,cancelLabel:null});
 if(game!==G()||item===null)return;
 const result=rules.discardWolfPackConsumable(game,hero,loss.id,item,{log});
 if(result.error)throw Error(result.error);
}
function closeGuardAttackArmor1061(game,defender,enemy){
 return W.closeGuardArmor(game,defender,enemy,{armorSuppressed:suppressed(defender)});
}
function settleCloseGuardAttack1061(game,enemy,defender){
 const bonus=defender&&closeGuardAttackArmor1061(game,defender,enemy);
 for(const hero of game.partyHeroes||[])W.spendCloseGuard(game,hero,enemy);
 if(bonus)log('Brigandine Vest — Close Guard: +1 Armor against this Enemy Attack.');
}
async function ordinarySoloCloakVanish1061(game,enemy,hero,before,after){
 const rule=window.ascCloakVanish1061,picker=window.ascGameChoice;
 const pending=rule?.begin(game,hero,enemy,before,after);
 if(!pending)return;
 log(`${rule.label}: ${heroDisplayName(hero)} gains Hidden.`);
 const moves=rule.moves(game,pending);
 if(!picker||!moves.length)return;
 const place=await picker.choose({title:rule.label,message:`Choose where ${heroDisplayName(hero)} moves.`,
  options:[{id:'stay',label:'Stay here'},...moves.map(move=>({id:move.tileKey,label:move.name}))],cancelLabel:null});
 if(G()!==game||!rule.moves(game,pending).some(move=>move.tileKey===place))return;
 const entry=window.ascQuickStrike1061.entryOptions(game,hero,place),choices={};
 if(entry.fog){
  choices.fog=await picker.choose({title:'Foggy Meadow — Hidden Movement',message:'Choose the Location entry effect.',
   options:[{id:'Hidden',label:'Gain Hidden'},{id:'Armor',label:'Gain 1 Armor'}],cancelLabel:null});
  if(!choices.fog)return;
 }
 if(entry.wildGrowth)choices.wildGrowth=await picker.choose({title:'Wild Growth',message:'Grant Regenerating at this Location?',
  options:[{id:'grow',label:'Grant Regenerating'},{id:'decline',label:'Decline'}],cancelLabel:null})==='grow';
 if(G()!==game)return;
 const outcome=rule.decide(game,pending,place,choices,options({actor:hero}));
 if(outcome.error)return;
 const arrived=game.tiles[place],{x,y}=S.position(game,hero);
 log(`${rule.label}: ${heroDisplayName(hero)} enters ${arrived.name}.`);
 triggerFirstVisitIfEligible(arrived,x,y,hero);
}
async function ordinaryRoomCloakVanish1061(game,enemy,hero,before,after){
 const rule=window.ascCloakVanish1061,phaseTxnId=equipmentPhaseId();
 const offer=rule?.offer(game,hero,enemy,before,after);
 const source=phaseTxnId&&online()&&enemy.roomEnemyId3301&&W.find(game,enemy,false);
 if(!offer||!source)return false;
 const hitId=enemyHitId1061(enemy),route=enemyEntryRoutes1074.get(enemy);
 if(!hitId)return false;
 const answer=await roomEquipmentDamage(hero,phaseTxnId,'cloakVanish1061',{
  enemyId:enemy.roomEnemyId3301,enemyKey:source.key,hitId,before,after,from:offer.key,copy:offer.copy,
  ...(route?.token===phaseTxnId&&route.keys.length>1?{route:route.keys}:{}),
 });
 const proof=answer?.cloakVanish1061;
 if(!proof)return false;
 if(G()!==game||proof.hero!==hero||proof.hitId!==hitId||proof.copy!==offer.copy||proof.from!==offer.key||
  proof.before!==before||proof.after!==after)throw Error('The room’s Vanish no longer matches the current Enemy Attack.');
 const pending=rule.begin(game,hero,enemy,before,after);
 if(!pending)throw Error('The equipped Hero cannot complete Vanish.');
 log(`${rule.label}: ${heroDisplayName(hero)} gains Hidden.`);
 if(proof.tileKey){
  const move=rule.decide(game,pending,proof.tileKey,proof.choices,options({actor:hero}));
  if(move.error)throw Error(move.error);
  log(`${rule.label}: ${heroDisplayName(hero)} enters ${game.tiles[proof.tileKey].name}.`);
 }
 (game.cloakVanishProof1061??={})[answer.id]=proof;
 return true;
}
async function resolvedHeroDamage(en,p,target,damage,{mark=true,actualTarget=true}={}){
 const game=G(),before=heroCurrentHp(target.id),damageType=enemyAttack?.meta.damageType;
 const preparedTile=actualTarget&&enemyAttack?.en===en?W.key(S.position(game,target.id)):null;
 if(actualTarget)window.ascBattlefieldSupport1071.noteHoldLineAttack(game,en,target.id);
 if(enemyAttack?.en===en)
  settleCloseGuardAttack1061(game,en,actualTarget&&enemyAttack.targetId===target.id?target.id:null);
 if(damage>0)damage=await boneProtectionWindow1071(game,en,target.id,damage);
 if(actualTarget&&damage>0&&enemyAttack?.en===en&&enemyAttack.targetId===target.id){
  const meleeAttack=enemyAttack.meta.melee===true,rangedAttack=enemyAttack.meta.ranged===true;
  damage=await energyShieldAttack1061(game,en,target.id,damage,{damageType,isAttack:true,meleeAttack,rangedAttack,
   weatheredSource1061:W.printedBeast(en),armorSuppressed:suppressed(target.id),
   minimumHealth:window.ascHealingSummonsRules33627.aegisFloor(game,target.id,enemyAttack.meta.aegis)});
 }
 const salve=window.ascWargHunterSalve1061;
 const wargSalve=salve&&enemyAttack?.en===en&&enemyAttack.targetId===target.id&&W.enemyId(en)==='E029'
  ?amount=>salve.reduce(game,target.id,en,amount,{log,record:online()&&equipmentPhaseId()?receipt=>{
   (game[salve.usedField]??={})[target.id]=receipt;
  }:undefined}):undefined;
 const reaction=window.ascTooAngryToFall1061;
 const rage=window.ascGarrukRageBeyondDeath1061;
 const rageAvailable=rage?.available(game,target.id);
 const stasis=temporalStasisWindow1061(game,en,target.id);
 const phaseTxnId=target.id==='Garruk'&&online()&&equipmentPhaseId();
 let pendingDefeat;
 const deferDefeat=rageAvailable||stasis||phaseTxnId&&en.roomEnemyId3301?(loss,settle)=>{
  if(rageAvailable){pendingDefeat={loss,settle,rage:true};return true}
  const card=phaseTxnId&&en.roomEnemyId3301&&reaction.option(game);
  if(!stasis&&!card)return false;
  pendingDefeat={loss,settle,card};
  return true;
 }:undefined;
 const padding=window.ascBearHidePadding1061;
 const bearHidePadding=padding&&enemyAttack?.en===en&&enemyAttack.targetId===target.id&&enemyAttack.meta.melee
  ?amount=>padding.reduce(game,target.id,en,amount,{melee:true,armorSuppressed:suppressed(target.id),log,
   record:online()&&equipmentPhaseId()?receipt=>{
    (game[padding.usedField]??={})[receipt.instanceId]=receipt;
   }:undefined}):undefined;
 const applyDamage=()=>S.heroDamage(game,target.id,damage,{
  damageType,isAttack:true,rangedAttack:enemyAttack?.meta.ranged===true,meleeAttack:enemyAttack?.meta.melee===true,
  weatheredSource1061:W.printedBeast(en),
  armorSuppressed:suppressed(target.id),log,deferDefeat,wargSalve,bearHidePadding,
  minimumHealth:window.ascHealingSummonsRules33627.aegisFloor(game,target.id,enemyAttack?.meta.aegis),
 },amount=>damageHero(target,amount,{typedAttack:true}));
 if(rageAvailable)rage.withManagedDamage(game,applyDamage);
 else applyDamage();
 if(pendingDefeat?.rage){
  await resolveRageBeyondDeath1061(game,en,phaseTxnId,pendingDefeat);
 }else if(pendingDefeat){
  const {loss,settle,card}=pendingDefeat,lossId=crypto.randomUUID();
  const stasisDecision=stasis&&await approveTemporalStasis1061(stasis,loss);
  if(stasisDecision||!card)settle(stasisDecision);
  else{
   const wait=new Promise((resolve,reject)=>choiceWaiters.set(lossId,{resolve,reject}));
   mpSend('ENEMY_CHOICE_REQUEST1074',{id:lossId,phaseTxnId,targetId:'Garruk',sourceUid:en.roomEnemyId3301,
    sourceHash1074:C.source.sha256,tooAngryToFall1061:{cardUid:card.uid,before:loss.before,damage:loss.damage,witness:loss.witness}});
   const answer=await wait;
   if(G()!==game)throw Error('The room changed before Garruk’s damage could be settled.');
   const decide=answer.optionId==='survive'?reaction.decideAtLethalDamage(game,{
    sourceId:en.roomEnemyId3301,lossId,choose:()=>card.uid,
   }):undefined;
   settle(decide);
  }
 }
 if(preparedTile&&G()===game)S.takePreparedPosition(game,target.id,preparedTile,before-heroCurrentHp(target.id));
 await settleShadowReactions();
 let after=heroCurrentHp(target.id);
 if(actualTarget&&target.id==='Lyra'&&enemyAttack?.en===en&&enemyAttack.targetId==='Lyra'&&before>after&&after>0&&
    await lyraAcrobaticEscape1061(en,{before,after}))after++;
 const dealt=Math.max(0,before-after);
 if(S.offBoard(S.body(game,target.id))){
  if(mark)markEnemyHeroDamage(en,target.id,dealt);
  return {before,after,dealt};
 }
 if(before>0&&after===0){
  const runtime=window.ascEnemyRuntime1074;
  if(boundObjectiveRoom())runtime?.roomWolfPackDefeat1061?.(game,target.id,en,before);
  else await runtime?.soloWolfPackDefeat1061?.(game,target.id,en,before);
 }
 const equipmentReprisal=dealt>0&&queueStormwoven(game,en,target.id,before,after,true);
 if(mark)markEnemyHeroDamage(en,target.id,dealt);
 const reflectClaws=dealt>0&&after>0&&handles(en)&&W.enemyId(en)==='E028'&&
  online()&&enemyAttack?.en===en&&enemyAttack.targetId===target.id&&
  window.ascSpellReflection1061.offer(game,[target.id]);
 const ordinaryVanish=actualTarget&&enemyAttack?.en===en&&enemyAttack.targetId===target.id;
 const soloVanish=ordinaryVanish&&!boundObjectiveRoom();
 const roomVanish=ordinaryVanish&&boundObjectiveRoom()&&dealt>0&&!equipmentReprisal&&
  await ordinaryRoomCloakVanish1061(game,en,target.id,before,after);
 const vanishManaged1061=soloVanish||roomVanish;
 const hitId=reflectClaws&&enemyHitId1061(en);
 if(hitId){
  const ctx=context(en,{attack:{...enemyAttack.meta,damage:dealt}}),defender=ctx.heroes.find(hero=>hero.id===target.id);
  const plan=A.afterDamage(ctx,defender,dealt);
  const reflections=await prepareSpellReflection1061(game,en,plan,
   {id:hitId,defender:target.id,before,after,heroKey:defender?.key,sourceHp:num(en.hp)});
  W.applyPlan(game,en,plan,options({filterEffects:(source,effects)=>filterEffects(source,effects,reflections)}));
  settleSpellReflection1061(game,en,reflections);
 }else if(!await standFirmEnemyDamage1061(game,en,target,before,after))enemyAfterDamage322(en,p,target,dealt,{vanishManaged1061});
 if(soloVanish&&dealt>0)await ordinarySoloCloakVanish1061(game,en,target.id,before,after);
 if(equipmentReprisal)await stormwovenReprisal(equipmentReprisal);
 if(dealt===0)await steelLongswordRiposte1061(game,en,target.id,before,after);
 if(dealt===0&&G().equipped?.[target.id]?.Shield==='EQ080')await spikedShield(en,target.id,before,after);
 if(enemyAttack?.en===en&&enemyAttack.meta.melee&&S.wearWeapon(game,target.id,'EQ010')){
  const order=enemyAttack.meta.riposteOrder1061,commander=order?.game===game?order.source:null;
  const turn=commander?enemyTurnHistory1061.get(commander):enemyTurns.findLast(turn=>turn.enemy===en);
  if(turn?.game===game&&(!commander||turn.id===order.activationToken)){
   const hitId=enemyHitId1061(en,turn);
   if(hitId)enemyAttack.duelistRiposte={hero:target.id,immediate:turn.immediate,matronVeinEffect:turn.matronVeinEffect,hitId,
    melee:true,attackResolved:true,heroHpBefore:before,heroHpAfter:after,...(commander?{command:order.proof}:{})};
  }
 }
 if(dealt>0){
  await legendaryBastionRetaliation1061(game,en,target.id,{before,after,p});
  await lastCitadelReaction1061(game,en,target.id,{before,after});
 }
 return {before,after,dealt};
}
async function legendaryBastionRetaliation1061(game,en,hero,{before,after,p}){
 const rules=window.ascAldricLegendaryBastion1061;
 if(!rules?.receipt(game)?.active)return;
 const hit={hitId:enemyHitId1061(en),heroHpBefore:before,heroHpAfter:after};
 if(!rules.eligible(game,hero,hit))return;
 const source=W.find(game,en,true),sourceId=en.roomEnemyId3301||source?.uid||W.uid(game,en);
 let accepted;
 if(boundObjectiveRoom()){
  const phaseTxnId=equipmentPhaseId();
  if(!online()||!phaseTxnId||!en.roomEnemyId3301)return;
  const id=crypto.randomUUID(),wait=new Promise((resolve,reject)=>choiceWaiters.set(id,{resolve,reject}));
  const recorded=enemyEntryRoutes1074.get(en),route=recorded?.token===phaseTxnId?recorded.keys:undefined;
  const proof={...hit,enemyHp:num(en.hp),heroKey:W.key(S.position(game,hero)),enemyKey:source?.key||W.key(p),
   heroConditions:copy(S.body(game,hero).conditions||[]),enemyConditions:copy(en.conditions||[]),route};
  mpSend('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId,sourceUid:sourceId,targetId:hero,sourceHash1074:C.source.sha256,
   legendaryBastion1061:proof});
  accepted=(await wait).legendaryBastion1061;
  if(!accepted||G()!==game)return;
 }
 const plan=rules.plan(game,hero,sourceId,hit);
 const strike=accepted?!!accepted.attack:!!plan&&await confirmEnemyReaction1074('Legendary Bastion',
  `${heroDisplayName(hero)} may make a free Basic Attack against ${en.name}.`,'Retaliate · Free Basic Attack');
 if(G()!==game)return;
 const result=rules.resolve(game,hero,sourceId,hit,strike,{log,allowDragonfire:!accepted||!!accepted.attack?.dragonfire,credit:target=>{
  if(typeof recordKill32521==='function')recordKill32521(hero,target,'Legendary Bastion');
  else window.creditKill3259?.(hero,target,'Legendary Bastion');
 }});
 if(accepted&&JSON.stringify(result)!==JSON.stringify(accepted))throw Error('Legendary Bastion did not match the approved Attack.');
 if(accepted)recordBastionDragonfire1061(game,hero,result?.attack);
 if(result?.attack?.defeated)window.q001AfterEnemyDefeat?.();
}
async function lastCitadelReaction1061(game,en,hero,{before,after,directEffect}){
 const rules=window.ascAldricLegendaryBastion1061?.lastCitadel;
 if(!rules?.receipt(game)?.active)return;
 const hit={hitId:directEffect?window.ascKnightsLongsword1061?.directHitId(directEffect):enemyHitId1061(en),heroHpBefore:before,heroHpAfter:after};
 if(!rules.eligible(game,hero,hit))return;
 const sourceId=en.roomEnemyId3301||W.uid(game,en),options=rules.options(game,hero,hit);
 let approved,targetId;
 if(boundObjectiveRoom()){
  const phaseTxnId=equipmentPhaseId();
  if(!online()||!phaseTxnId||!en.roomEnemyId3301)return;
  const targets=options.slice(0,40).map(option=>{
   const row=W.find(game,option.id,false),route=enemyEntryRoutes1074.get(row.en);
   return {id:option.id,key:row.key,hp:num(row.en.hp),conditions:copy(row.en.conditions||[]),
    ...(route?.token===phaseTxnId?{route:route.keys}:{})};
  });
  const requestId=crypto.randomUUID(),wait=new Promise((resolve,reject)=>choiceWaiters.set(requestId,{resolve,reject}));
  const body=S.body(game,hero),proof={...hit,heroKey:W.key(S.position(game,hero)),
   actions:num(body.actions),heroConditions:copy(body.conditions||[]),targets};
  if(directEffect){
   const route=enemyEntryRoutes1074.get(en);
   Object.assign(proof,{directEffect,sourceKey:W.find(game,en,true)?.key,sourceRoute:route?.token===phaseTxnId?route.keys:undefined});
  }
  mpSend('ENEMY_CHOICE_REQUEST1074',{id:requestId,phaseTxnId,sourceUid:sourceId,targetId:hero,sourceHash1074:C.source.sha256,lastCitadel1061:proof});
  approved=(await wait).lastCitadel1061;
  if(!approved||G()!==game)return;
  targetId=approved.targetId;
 }else if(options.length){
  const answer=await showEnemyReactionChoice({id:crypto.randomUUID(),ability:rules.name,
   prompt:`${heroDisplayName(hero)} took damage. Spend one saved Action on a Basic Attack?`,
   options:[...options.map(option=>({...option,label:`Attack ${option.label} · 1 Action`})),{id:'decline',label:'Decline Reaction'}]});
  if(answer?.optionId!=='decline')targetId=answer?.optionId;
 }
 const result=rules.resolve(game,hero,sourceId,hit,targetId,{log,allowDragonfire:!approved||!!approved.attack?.dragonfire,credit:target=>{
  if(typeof recordKill32521==='function')recordKill32521(hero,target,rules.name);
  else window.creditKill3259?.(hero,target,rules.name);
 }});
 if(approved&&JSON.stringify(result)!==JSON.stringify(approved))throw Error('Last Citadel did not match the approved Attack.');
 if(approved)recordBastionDragonfire1061(game,hero,result?.attack);
 if(result?.attack?.defeated)window.q001AfterEnemyDefeat?.();
}
let lastCitadelDamagePrompt1061=null;
function renderLastCitadelDamage1061(){
 const rules=window.ascAldricLegendaryBastion1061?.lastCitadel,game=G();
 if(!rules||!game||enemyReactionPrompt||lastCitadelDamagePrompt1061||game.phase!=='Hero Phase')return;
 const remote=boundObjectiveRoom();
 const hero=remote?(online()?mpRole:null):game.partyHeroes?.find(h=>rules.pending(game,h));
 const offer=hero&&rules.pending(game,hero);
 if(!offer)return;
 lastCitadelDamagePrompt1061=offer.hit.hitId;
 queueMicrotask(async()=>{
  try{
   if(G()!==game||!rules.pending(game,hero)||enemyReactionPrompt)return;
   const current=rules.options(game,hero,offer.hit),options=offer.options.filter(option=>current.some(candidate=>candidate.id===option.id));
   const answer=options.length?await showEnemyReactionChoice({id:offer.hit.hitId,ability:rules.name,
    prompt:`${heroDisplayName(hero)} took damage. Spend one saved Action on a Basic Attack?`,
    options:[...options.map(option=>({...option,label:`Attack ${option.label} · 1 Action`})),{id:'decline',label:'Decline Reaction'}]}):null;
   const targetId=answer?.optionId&&answer.optionId!=='decline'?answer.optionId:null;
   if(remote)await ascMechanics33621.command(rules.damageOp,{hitId:offer.hit.hitId,targetId},hero);
   else if(G()===game){
    const result=rules.answer(game,hero,offer.hit.hitId,targetId,{log,credit:enemy=>{
     if(typeof recordKill32521==='function')recordKill32521(hero,enemy,rules.name);
     else window.creditKill3259?.(hero,enemy,rules.name);
    }});
    if(result?.attack?.defeated)window.q001AfterEnemyDefeat?.();
    if(result){render();mpScheduleState()}
   }
  }finally{
   lastCitadelDamagePrompt1061=null;
   if(G()&&!rules.pending(G(),hero))render();
  }
 });
}
async function resolveRageBeyondDeath1061(game,en,phaseTxnId,{loss,settle}){
 const rule=window.ascGarrukRageBeyondDeath1061,hero=rule.hero;
 const targets=rule.targets(game);
 const sourceId=en.roomEnemyId3301||W.uid(game,en),hitId=enemyHitId1061(en);
 const proof={before:loss.before,damage:loss.damage,sourceId,lossId:hitId||crypto.randomUUID()};
 let approved,targetId;
 if(phaseTxnId&&en.roomEnemyId3301){
  const id=crypto.randomUUID();
  const wait=new Promise((resolve,reject)=>choiceWaiters.set(id,{resolve,reject}));
  const snapshots=W.all(game).filter(row=>row.en.roomEnemyId3301&&row.en.hp>0).map(row=>{
   const route=enemyEntryRoutes1074.get(row.en);
   return {id:row.en.roomEnemyId3301,tileKey:row.key,hp:num(row.en.hp),conditions:copy(row.en.conditions||[]),
    route:route?.token===phaseTxnId?route.keys:undefined};
  });
  mpSend('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId,sourceUid:sourceId,targetId:hero,sourceHash1074:C.source.sha256,
   rageBeyondDeath1061:{...proof,witness:loss.witness,heroKey:W.key(S.position(game,hero)),enemies:snapshots}});
  approved=await wait;
  if(G()!==game)throw Error('The room changed before Rage Beyond Death could settle.');
  targetId=approved.optionId==='decline'?null:approved.optionId;
 }else if(targets.length===1)targetId=targets[0].id;
 else if(targets.length){
  targetId=await window.ascGameChoice.choose({title:'Rage Beyond Death',message:'Choose an Enemy for the free Basic Attack.',
   options:targets.map(({id,name,hp})=>({id,label:`${name} (${hp} Health)`})),cancelLabel:'Skip the free Basic Attack'});
  if(G()!==game)return;
 }
 let receipt;
 settle(()=>{
  receipt=rule.resolve(game,{...proof,targetId},{log,allowDragonfire:!approved||!!approved.rageBeyondDeath?.attack?.dragonfire,credit:target=>{
   if(typeof recordKill32521==='function')recordKill32521(hero,target,'Rage Beyond Death');
   else window.creditKill3259?.(hero,target,'Rage Beyond Death');
  }});
  return !!receipt;
 });
 if(!receipt||approved?.rageBeyondDeath&&JSON.stringify(approved.rageBeyondDeath)!==JSON.stringify(receipt))
  throw Error('Rage Beyond Death did not match its approved Basic Attack.');
 const attack=receipt.attack;
 if(approved&&attack?.dragonfire&&attack.after>0){
  const target=W.find(game,attack.enemyId,false);
  if(target)recordRiposteDragonfire1061(target.en,{hero,enemyId:attack.enemyId,hpAfter:attack.after,dragonfire:attack.dragonfire});
 }
 if(receipt.attack?.defeated)window.q001AfterEnemyDefeat?.();
}
function equipmentPhaseId(){return immediateJobId||window.ascRoomPhaseWorker33625?.id?.()}
async function offerDuelistRapierRiposte1061(game,en,attack){
 const {hero,immediate,matronVeinEffect,...hit}=attack;
 const plan=W.duelistRapierRiposteReady(game,hero,en,{immediate});
 if(G()!==game||!plan||num(plan.unit.hp)!==hit.heroHpAfter)return;
 const spend={...hit,heroActionsBefore:Number(plan.unit.actions),attackOnlyActions:Number(plan.unit.attackOnlyActions||0)};
 let expected;
 if(boundObjectiveRoom()){
  const phaseTxnId=equipmentPhaseId();
  if(!online()||!phaseTxnId||!en.roomEnemyId3301)return;
  const route=enemyEntryRoutes1074.get(en);
  const evidence={...spend,enemyId:en.roomEnemyId3301,enemyKey:plan.target.key,enemyHpBefore:num(en.hp),
   beforeState:copy(en.enemyState1074||{}),heroConditions:copy(plan.unit.conditions||[]),enemyConditions:copy(en.conditions||[]),
   ...(!hit.command&&route?.token===phaseTxnId?{route:route.keys}:{})};
  const answer=await roomEquipmentDamage(hero,phaseTxnId,'duelistRapierRiposte1061',evidence);
  expected=answer.riposte;
  if(answer.optionId!=='riposte'||!expected||G()!==game)return;
 }else if(!await confirmEnemyReaction1074('Riposte Master',
  `Duelist’s Rapier lets ${heroDisplayName(hero)} make a Basic Attack against ${en.name}.`,'Riposte Master (1 Action)'))return;
 if(G()!==game)return;
 let result;
 damageDepth++;
 try{result=W.duelistRapierRiposte(game,hero,en,spend,options({immediate,matronVeinEffect}))}finally{damageDepth--}
 if(expected&&(!result||JSON.stringify(result.receipt)!==JSON.stringify(expected)))
  throw Error('Riposte Master no longer matches its authenticated Enemy Attack.');
 recordRiposteDragonfire1061(en,result?.receipt);
 if(!result?.defeated)return;
 if(typeof window.recordKill32521==='function')window.recordKill32521(hero,en,"Duelist's Rapier — Riposte Master");
 else window.creditKill3259?.(hero,en,"Duelist's Rapier — Riposte Master");
 plan.target.t.enemies=plan.target.t.enemies.filter(enemy=>enemy!==en);
 window.q001AfterEnemyDefeat();
}
async function steelLongswordRiposte1061(game,en,hero,before,after){
 if(G()!==game||before!==after||enemyAttack?.meta.melee!==true)return;
 const order=enemyAttack.meta.riposteOrder1061,commander=order?.game===game?order.source:null;
 // Activation-start orders can be deferred while another queued effect drains.
 // An exact recorded commander turn still identifies the order after that turn closes.
 const turn=commander?enemyTurnHistory1061.get(commander):enemyTurns.findLast(turn=>turn.enemy===en);
 if(turn?.game!==game||commander&&turn.id!==order.activationToken||!W.steelLongswordRiposteReady(game,hero,en,turn))return;
 const phaseTxnId=equipmentPhaseId(),bound=boundObjectiveRoom(),target=W.find(game,en,false),hitId=enemyHitId1061(en,turn);
 const hit={hitId,melee:true,heroHpBefore:before,heroHpAfter:after,...(commander?{command:order.proof}:{})};
 let expectation;
 if(bound){
  if(!online()||!phaseTxnId||!en.roomEnemyId3301||!hitId)return;
  const route=enemyEntryRoutes1074.get(en);
  const evidence={...hit,enemyId:en.roomEnemyId3301,enemyKey:target.key,enemyHpBefore:num(en.hp),
   beforeState:copy(en.enemyState1074||{}),heroConditions:copy(S.body(game,hero).conditions||[]),enemyConditions:copy(en.conditions||[]),
   ...(!commander&&route?.token===phaseTxnId?{route:route.keys}:{})};
  const reply=await roomEquipmentDamage(hero,phaseTxnId,'steelLongswordRiposte1061',evidence);
  expectation=reply.riposte;
  if(!expectation||G()!==game)return;
 }
 settleSteelLongswordRiposte1061(game,hero,en,hit,target,{immediate:turn.immediate,
  finalBellEffect:turn.finalBellEffect,matronVeinEffect:turn.matronVeinEffect},expectation);
}
function settleSteelLongswordRiposte1061(game,hero,en,hit,target,context,expectation){
 let result;
 damageDepth++;
 try{result=W.steelLongswordRiposte(game,hero,en,hit,options(context))}finally{damageDepth--}
 if(expectation&&(!result||JSON.stringify(expectation)!==JSON.stringify(result.receipt)))throw Error('Steel Longsword Riposte no longer matches the authenticated Enemy turn.');
 recordRiposteDragonfire1061(en,result?.receipt);
 if(!result?.defeated)return;
 if(typeof window.recordKill32521==='function')window.recordKill32521(hero,en,'Steel Longsword — Riposte');
 else window.creditKill3259?.(hero,en,'Steel Longsword — Riposte');
 target.t.enemies=target.t.enemies.filter(enemy=>enemy!==en);
 window.q001AfterEnemyDefeat();
}
function soloFinalBellRiposte1061(game,en,hero,lockId,before,after){
 if(G()!==game||boundObjectiveRoom()||before!==after||!W.soloQ051FinalBellAttack(game,en,lockId)||
    B.attackKind(context(en).enemy,0)!=='melee')return;
 const target=W.find(game,en,false),serial=num(en.enemyState1074?.activationSerial)+1;
 const hitId=`${W.phaseToken(game)}:${W.uid(game,en)}:${serial}/1`;
 settleSteelLongswordRiposte1061(game,hero,en,{hitId,melee:true,heroHpBefore:before,heroHpAfter:after},
  target,{immediate:true,soloBellLockId:lockId});
}
async function offerMaleficEcho(enemy,status){
 const gg=G(),hero='Veyra',actor=S.body(gg,hero),token=enemy?.statusEnemyToken33627,found=W.find(gg,enemy,false);
 if(!found||!token||enemy.statusActivation33627?.start!==token||enemy.statusActivation33627?.end===token||
    !S.isHarmful(status)||S.has(enemy,status)||!W.party(gg).includes(hero)||num(actor?.hp)<=0||
    S.actionError(actor,{duringTurn:false}))return false;
 const from=W.key(S.position(gg,hero)),to=found.key;
 if(B.distance(context(enemy),from,to)>2)return false;
 const card=actor.hand?.find(card=>card.id==='H013-017'&&card.uid&&card.cost===1&&card.speed==='Reaction');
 if(!card)return false;
 const gear=window.ascApprenticeStaff1061;
 const payment=gear.apprenticeWeapon(gg,hero)?gear.reactionPayment(gg,hero,card):null;
 const cost=payment?.cost??card.cost;
 if(num(actor.actions)-num(actor.attackOnlyActions)<cost)return false;
 const description=`${enemy.name} removed ${status}. Malefic Echo can reapply it for the current activation.`;
 let receiptId;
 if(online()){
  const phaseTxnId=equipmentPhaseId();if(!phaseTxnId||!enemy.roomEnemyId3301)return false;
  receiptId=crypto.randomUUID();
  const wait=new Promise((resolve,reject)=>choiceWaiters.set(receiptId,{resolve,reject}));
  const route=enemyEntryRoutes1074.get(enemy);
  mpSend('ENEMY_CHOICE_REQUEST1074',{id:receiptId,phaseTxnId,targetId:hero,sourceUid:enemy.roomEnemyId3301,
   sourceHash1074:C.source.sha256,maleficEcho1061:{cardUid:card.uid,status,token,from,to,
    ...(payment&&route?.token===phaseTxnId?{route:route.keys}:{})}});
  const answer=await wait;
  if(answer.optionId!=='echo')return false;
  if(payment&&(answer.apprenticePayment1061?.cost!==cost||answer.apprenticePayment1061.staffEncounter!==payment.staffEncounter))
   throw Error('Malefic Echo must use its approved Apprentice equipment payment.');
 }else if(!await confirmEnemyReaction1074('Malefic Echo',description,
  `Reapply ${status} (${cost} Action${cost===1?'':'s'})`))return false;
 if(G()!==gg||!W.find(gg,enemy,false)||S.has(enemy,status)||!actor.hand.some(held=>held.uid===card.uid)||
    !spendExtraReaction(hero,card,payment))return false;
 addCond(enemy,status);
 S.recordTemporaryApplication(enemy,status,{source:'H013-017',token,round:gg.round,duration:'Until the end of its current activation.'});
 if(receiptId)(gg.maleficEchoReceipts1061??={})[receiptId]={cardUid:card.uid,enemyId:enemy.roomEnemyId3301,status,token};
 log('Malefic Echo: '+status+' is reapplied to '+enemy.name+' for this activation.');
 await shadowAfterReaction({game:gg,hero,enemy,card,castId:receiptId});
 return true;
}
const shadowReactions=[];
let settlingShadows=false;
async function settleShadowReactions(){
 if(settlingShadows)return;
 settlingShadows=true;
 try{
  while(shadowReactions.length)await shadowAfterReaction(shadowReactions.shift());
 }finally{settlingShadows=false;}
}
async function shadowAfterReaction({game,hero,enemy,card,castId,paid}){
 const wand=window.ascWandShadows1061;
 if(G()!==game)return;
 if(!wand?.ownsReactionSpell(hero,card))return;
 const choices=wand.reactionOptions(game,hero);
 if(!choices.length)return;
 let answer;
 if(online()){
  const phaseTxnId=equipmentPhaseId();
  if(!phaseTxnId||(!castId&&!paid)||!enemy?.roomEnemyId3301)return;
  const id=crypto.randomUUID(),wait=new Promise((resolve,reject)=>choiceWaiters.set(id,{resolve,reject}));
  mpSend('ENEMY_CHOICE_REQUEST1074',{id,targetId:hero,phaseTxnId,sourceUid:enemy.roomEnemyId3301,
   sourceHash1074:C.source.sha256,wandReaction1061:{castId,paid,cardUid:card.uid,cardId:card.id,
    from:W.key(S.position(game,hero))}});
  answer=await wait;
 }else answer=await chooseEnemyOption1074({hero,prompt:'Wand of Shadows — Shadow Step: move to a connected Location without reactions?',
  options:[{id:'decline',label:'Decline Shadow Step'},...choices]});
 if(G()!==game||!answer||answer.optionId==='decline')return;
 const result=wand.reactionStep(game,hero,answer.optionId,options());
 if(result.error)throw Error(result.error);
 if(answer.wandReaction1061)(game.wandReactionReceipts1061??={})[answer.id]=answer.wandReaction1061;
}
function roomEquipmentDamage(hero,phaseTxnId,field,evidence){
 const id=crypto.randomUUID(),wait=new Promise((resolve,reject)=>choiceWaiters.set(id,{resolve,reject}));
 mpSend('ENEMY_CHOICE_REQUEST1074',{id,targetId:hero,phaseTxnId,sourceUid:evidence.enemyId,sourceHash1074:C.source.sha256,[field]:evidence});
 return wait;
}
async function commandTheFallen(en,route,entryId){
 const game=G(),rule=window.ascCommandTheFallen1061,hosted=boundObjectiveRoom();
 const turn=en.enemyState1074?.activationToken||(!hosted&&W.phaseToken(game));
 const offer=rule?.offer(game,en,route,turn,undefined,entryId);
 if(!offer)return;
 const {options:choices,...entry}=offer;
 const label=`${en.name} enters ${game.tiles[entry.to].name}. Choose a Bone Servant to deal damage.`;
 let answer,approved;
 if(hosted){
  const phaseTxnId=equipmentPhaseId();
  if(!online()||!phaseTxnId||!en.roomEnemyId3301)return;
  answer=await roomEquipmentDamage(rule.hero,phaseTxnId,'commandTheFallen1061',{
   ...entry,route,enemyHp:Number(en.hp),
  });
  approved=answer?.commandTheFallen1061;
  if(!approved)return;
 }else{
  answer=await showEnemyReactionChoice({id:crypto.randomUUID(),hero:rule.hero,ability:rule.name,
   prompt:label,options:[...choices,{id:'decline',label:'Decline Reaction'}]});
 }
 if(G()!==game||!choices.some(choice=>choice.id===answer?.optionId))return;
 const turnHero=game.phase==='Hero Phase'?(game.roomAuthority3300?.turnHero||game.activeHero):null;
 damageDepth++;
 let result;
 try{result=rule.play(game,en,route,turn,entry.cardUid,answer.optionId,options({turnHero,entryId}))}
 finally{damageDepth--}
 if(approved){
  if(JSON.stringify(approved)!==JSON.stringify(result))throw Error('Command the Fallen no longer matches the approved Enemy entry.');
  (game[rule.proofField]??={})[answer.id]=result;
 }
 if(result?.hpAfter===0)window.q001AfterEnemyDefeat?.();
}
async function automaticCountermeasure(en,route){
 const game=G(),rule=window.ascAutomaticCountermeasure1061,turn=en.enemyState1074?.activationToken;
 const offer=rule?.offer(game,en,route,turn);
 if(!offer)return;
 let approved;
 if(boundObjectiveRoom()){
  const phaseTxnId=equipmentPhaseId(),caster=S.body(game,rule.hero);
  if(!online()||!phaseTxnId||!en.roomEnemyId3301)return;
  approved=await roomEquipmentDamage(rule.hero,phaseTxnId,'automaticCountermeasure1061',{
   ...offer,route,enemyHp:Number(en.hp),heroHp:Number(caster.hp),
  });
  if(approved.optionId!=='countermeasure')return;
 }else if(!await confirmEnemyReaction1074('Automatic Countermeasure',`${en.name} enters Mira’s Location.`,
  'Play Automatic Countermeasure (0 Actions)'))return;
 if(G()!==game)return;
 let result;
 damageDepth++;
 try{
  const receipt=approved?.automaticCountermeasure1061;
  const equipment=receipt?{concussiveStrike:true,sunderingBlow:true,concussiveRolls1061:receipt.concussiveRolls,
   deepWounds:true,deepWoundsRolls1061:receipt.deepWounds?.rolls}:{};
  result=rule.play(game,en,route,turn,offer.cardUid,options(equipment));
 }finally{damageDepth--;}
 if(approved){
  if(JSON.stringify(approved.automaticCountermeasure1061)!==JSON.stringify(result))
   throw Error('Automatic Countermeasure no longer matches its approved Enemy entry.');
  (game[rule.proofField]??={})[approved.id]=result;
 }
 if(result?.hpAfter===0)window.q001AfterEnemyDefeat?.();
 else if(result&&(!approved||approved.tidalPullOffered))await damagedEnemyTidalPull(game,en,rule.hero,result,approved?.id);
}
async function damagedEnemyTidalPull(game,enemy,hero,damage,sourceId){
 const rules=window.ascTridentOfTheTides1061,enemyTurn=damage.turn;
 const eventId=sourceId?`${sourceId}:tidal`:crypto.randomUUID();
 const offer=rules?.record(game,hero,enemy,{eventId,hpBefore:damage.hpBefore,enemyTurn});
 if(!offer){
  if(sourceId)throw Error('The approved Tidal Pull target changed during the Enemy turn.');
  return;
 }
 const response=sourceId?await roomEquipmentDamage(hero,equipmentPhaseId(),'phaseTidalPull1061',
  {sourceId,enemyId:damage.enemyId}):await showEnemyReactionChoice({id:offer.id,
   ability:'EQ034.TidalPull',prompt:`Tidal Pull — move ${enemy.name}?`,options:[{id:rules.decline,label:'Decline Tidal Pull'},
    ...offer.moves.map(move=>({id:move.tileKey,label:`${move.direction} to ${move.name}`}))]});
 if(game!==G())return;
 const destination=response?.optionId||rules.decline,receipt={enemyId:damage.enemyId,destination,turn:enemyTurn};
 if(sourceId&&JSON.stringify(response.phaseTidalPull1061)!==JSON.stringify(receipt))
  throw Error('The room did not confirm the Tidal Pull choice.');
 const result=rules.decide(game,hero,{offerId:offer.id,destination},options({enemyTurn}));
 if(result.error)throw Error(result.error);
 if(result.moved){
  if(enemy.hp>0)await moveArcaneWard1061(game,enemy,offer.from,destination,[offer.from,destination],{forced:true});
  log(`Tidal Pull: ${enemy.name} moves to ${game.tiles[destination].name}.`);
  if(enemy.hp>0&&(!boundObjectiveRoom()||sourceId&&response.id))
   await steelSpearBrace1061(enemy,[offer.from,destination],{forcedEntryId:sourceId?response.id:undefined});
 }
 if(sourceId)(game[rules.phaseProofField]??={})[sourceId]=receipt;
}
async function localForcedCountermeasure(game,enemy,{entryId,sourceHero,from,to}){
 const rule=window.ascAutomaticCountermeasure1061;
 if(!rule?.recordForced(game,enemy,{entryId,sourceHero,from,to}))return;
 const accept=await confirmEnemyReaction1074('Automatic Countermeasure',`${enemy.name} enters Mira’s Location.`,
  'Play Automatic Countermeasure (0 Actions)');
 if(G()!==game||rule.pendingForced(game)?.entryId!==entryId)return true;
 let result;
 damageDepth++;
 try{result=rule.resolveForced(game,rule.hero,{entryId,accept},options());}finally{damageDepth--;}
 if(result.countermeasure?.hpAfter===0)window.q001AfterEnemyDefeat?.();
 return true;
}
let settlingForcedCountermeasure=false;
function renderForcedCountermeasure(){
 document.getElementById('automaticCountermeasureChoice1061')?.remove();
 const game=G(),rule=window.ascAutomaticCountermeasure1061,pending=rule?.pendingForced(game);
 const host=document.getElementById('questObjectiveStatus');
 if(!online()||!pending||!host)return;
 const group=document.createElement('div');group.id='automaticCountermeasureChoice1061';group.className='panel';
 group.setAttribute('role','group');group.setAttribute('aria-label','Automatic Countermeasure');
 const owning=controlledHero()===rule.hero;
 const title=document.createElement('b');
 const enemy=W.find(game,pending.enemyId,false)?.en;
 title.textContent=owning?`${enemy?.name||'An Enemy'} enters Mira’s Location.`:'Waiting for Mira’s Automatic Countermeasure choice.';
 group.append(title);
 if(owning)for(const accept of [true,false]){
  const button=document.createElement('button');button.textContent=accept?'Play Automatic Countermeasure (0 Actions)':'Decline Reaction';
  button.disabled=settlingForcedCountermeasure;
  button.onclick=async()=>{
   if(settlingForcedCountermeasure||rule.pendingForced(G())?.entryId!==pending.entryId)return;
   settlingForcedCountermeasure=true;renderForcedCountermeasure();
   try{await ascMechanics33621.command(rule.forcedChoice,{entryId:pending.entryId,accept},rule.hero);}
   finally{settlingForcedCountermeasure=false;render();}
  };
  group.append(button);
 }
 host.append(group);
}
let settlingForcedFallen=false;
function renderForcedFallen(){
 document.getElementById('commandTheFallenChoice1061')?.remove();
 const game=G(),rule=window.ascCommandTheFallen1061,pending=rule?.pendingForced(game);
 const host=document.getElementById('questObjectiveStatus');
 if(!pending||!host||boundObjectiveRoom()&&!online())return;
 const group=document.createElement('div');group.id='commandTheFallenChoice1061';group.className='panel';
 group.setAttribute('role','group');group.setAttribute('aria-label',rule.name);
 const owner=!online()||controlledHero()===rule.hero,enemy=W.find(game,pending.enemyId,false)?.en;
 const title=document.createElement('b');
 title.textContent=owner?`${enemy?.name||'An Enemy'} enters ${game.tiles[pending.to].name}.`:'Waiting for Mordren’s Command the Fallen choice.';
 group.append(title);
 const choices=owner&&rule.offer(game,enemy,[pending.from,pending.to],pending.turn,pending.cardUid,pending.entryId)?.options;
 if(owner)for(const choice of [...(choices||[]),{id:null,label:'Decline Reaction'}]){
  const button=document.createElement('button');button.type='button';button.textContent=choice.label;
  button.disabled=settlingForcedFallen;
  button.onclick=async()=>{
   if(settlingForcedFallen||rule.pendingForced(G())?.entryId!==pending.entryId)return;
   settlingForcedFallen=true;renderForcedFallen();
   try{
    const answer={entryId:pending.entryId,pieceId:choice.id};
    if(online())await ascMechanics33621.command(rule.forcedChoice,answer,rule.hero);
    else{
     damageDepth++;
     let result;
     try{result=rule.resolveForced(game,rule.hero,answer,options())}finally{damageDepth--}
     if(result.error)log(result.error);
     else if(result.commandTheFallen?.hpAfter===0)window.q001AfterEnemyDefeat?.();
     mpScheduleState();
    }
   }
   finally{settlingForcedFallen=false;render()}
  };
  group.append(button);
 }
 host.append(group);
}
let answeringSteelSpearForced1061=false;
function renderSteelSpearForced1061(){
 document.getElementById('steelSpearForcedChoice1061')?.remove();
 const game=G(),entry=W.steelSpearForcedPending1061(game),host=document.getElementById('questObjectiveStatus');
 if(!entry||!host||boundObjectiveRoom()&&!online()||window.ascAutomaticCountermeasure1061?.pendingForced(game)||
    window.ascCommandTheFallen1061?.pendingForced(game))return;
 const group=document.createElement('div'),title=document.createElement('b');
 group.id='steelSpearForcedChoice1061';group.className='panel';
 group.setAttribute('role','group');group.setAttribute('aria-label','Steel Spear — Brace');
 const {hero}=entry.wearer,enemy=W.find(game,entry.enemyId,false).en;
 const owning=!online()||controlledHero()===hero;
 title.textContent=owning?`${enemy.name} entered ${game.tiles[entry.to].name}.`:
  `Waiting for ${heroDisplayName(hero)} to answer Steel Spear — Brace.`;
 group.append(title);
 if(owning)for(const accept of [true,false]){
  const button=document.createElement('button');button.type='button';
  button.textContent=accept?`Brace against ${enemy.name}`:'Decline Brace';
  button.disabled=answeringSteelSpearForced1061;
  button.onclick=async()=>{
   const current=W.steelSpearForcedPending1061(G());
   if(answeringSteelSpearForced1061||current?.entryId!==entry.entryId||current.wearer.hero!==hero)return;
   answeringSteelSpearForced1061=true;renderSteelSpearForced1061();
   try{
    const input={entryId:entry.entryId,accept};
    if(online())await ascMechanics33621.command(W.steelSpearForcedOp1061,input,hero);
    else{
     let result;
     damageDepth++;
     try{result=W.resolveSteelSpearForced1061(game,hero,input,options({commandId:crypto.randomUUID()}));}
     finally{damageDepth--}
     if(result.error)log(result.error);
     else if(result.steelSpearBrace1061?.defeated)window.q001AfterEnemyDefeat?.();
     if(!W.steelSpearForcedPending1061(game))window.ascLucienStorm1061?.finishIfNoTarget(game,entry.sourceHero);
    }
   }finally{answeringSteelSpearForced1061=false;render();mpScheduleState()}
  };
  group.append(button);
 }
 host.append(group);
}
function queueStormwoven(game,en,hero,heroHpBefore,heroHpAfter,awaitedAttack){
 const target=G()===game&&W.find(game,en);
 if(!target||game.equipped?.[hero]?.Armor!=='EQ090'||heroHpBefore<=heroHpAfter||en.hp<=0||
    W.stormwovenUsed(game,hero)||online()&&!equipmentPhaseId())return;
 W.markStormwoven(game,hero);
 const active=enemyTurns.at(-1),phaseTxnId=equipmentPhaseId(),route=enemyEntryRoutes1074.get(en);
 const hitId=window.ascTridentOfTheTides1061?.weapon(game,hero)&&active?.game===game&&active.enemy===en&&
  enemyAttack?.en===en&&enemyAttack.targetId===hero&&target.key===W.key(S.position(game,hero))&&enemyHitId1061(en,active);
 const tidalHit=hitId?{hitId,turn:active.id,...(route&&route.token===phaseTxnId?{route:route.keys}:{})}:null;
 const wand=S.wearWeapon(game,hero,'EQ070');
 // Keep a named follow-up inside the Attack that can await it.
 const soloLightning=awaitedAttack===true&&!boundObjectiveRoom()&&wand;
 const reprisal={type:'stormwovenReprisal1061',game,en,hero,heroHpBefore,heroHpAfter,tidalHit,soloLightning};
 if(tidalHit||wand&&(online()||soloLightning))return reprisal;
 pending.push(reprisal);
 scheduleDrain();
}
function phaseArcLightningRoutes1061(game,phaseTxnId){
 return Object.fromEntries(W.all(game).flatMap(({en:enemy})=>{
  const route=enemyEntryRoutes1074.get(enemy);
  return enemy.roomEnemyId3301&&route?.token===phaseTxnId?[[enemy.roomEnemyId3301,route.keys]]:[];
 }));
}
function applyPhaseArcLightning1061(game,en,hero,damage,answer,card){
 const approved=answer?.phaseArcLightning1061,sourceId=answer?.arcLightningSource1061??answer?.id;
 if(!approved||G()!==game||game[W.arcLightningPhaseField]?.[sourceId])return;
 const unit=W.find(game,approved.enemyId,false);
 const attack={attackerId:hero,attackerKind:'hero',isAttack:false,weaponAttack:false,damageType:'Lightning',eventId:sourceId,
  ...(card?{arcLightningCardUid1061:card.uid}:{})};
 const ability=W.secondaryLightningAbility(game,attack);
 const arc=W.resolveArcLightning(game,approved.tileKey,en,attack,damage,approved.enemyId,options());
 if(!unit||!arc||arc.error||JSON.stringify(arc)!==JSON.stringify(approved))
  throw Error('The approved Arc Lightning target or damage changed during the Enemy phase.');
 if(arc.defeated){
  creditKill3259(hero,unit.en,ability==='Static Focus'?'Storm Wand — Static Focus':'Wand of Sparks — Arc Lightning');
  unit.t.enemies=unit.t.enemies.filter(enemy=>enemy!==unit.en);
 }
 (game[W.arcLightningPhaseField]??={})[sourceId]=arc;
}
async function stormwovenReprisal({game,en,hero,heroHpBefore,heroHpAfter,tidalHit,soloLightning}){
 const target=G()===game&&W.find(game,en,false);
 if(!target)return;
 const phaseTxnId=equipmentPhaseId(),rolls=online()&&phaseTxnId&&en.roomEnemyId3301?{}:undefined;
 const phaseWand=!!rolls&&S.wearWeapon(game,hero,'EQ070');
 let secondary;
 const routes=phaseWand?phaseArcLightningRoutes1061(game,phaseTxnId):null;
 const evidence={enemyId:en.roomEnemyId3301,round:game.round,heroHpBefore,heroHpAfter,
  heroKey:W.key(S.position(game,hero)),enemyKey:target.key,enemyHpBefore:Number(en.hp),
  beforeState:copy(en.enemyState1074||{}),heroConditions:copy(S.body(game,hero)?.conditions||[]),enemyConditions:copy(en.conditions||[]),
  ...(tidalHit?{hitId:tidalHit.hitId,...(tidalHit.route?{route:tidalHit.route}:{})}:{}),
  ...(phaseWand?{arcLightningRoutes1061:routes}:{})};
 const damage=incoming(en,1,{attackerId:hero,isAttack:false,weaponAttack:false,damageType:'Lightning',
  authoritativePhaseArc1061:phaseWand},rolls,soloLightning?effect=>{secondary=effect}:undefined);
 if(secondary){
  await settleLocalPhaseLightning1061(secondary);
  if(G()!==game)return;
  if(secondary.defeated)queueDefeatedEnemyObjectives1061(game,en);
 }
 evidence.enemyHpAfter=Number(en.hp);
 if(rolls&&Object.keys(rolls).length)evidence.deepWoundsRolls1061=rolls;
 log(`Stormwoven Mail — Static Reprisal: ${heroDisplayName(hero)} deals ${damage} Lightning damage to ${en.name}.`);
 if(en.hp<=0){
  creditKill3259(hero,en,'Stormwoven Mail — Static Reprisal');
  target.t.enemies=target.t.enemies.filter(enemy=>enemy!==en);
 }
 const answer=online()&&phaseTxnId&&evidence.enemyId?await roomEquipmentDamage(hero,phaseTxnId,'stormwovenReprisal',evidence):null;
 if(G()!==game)return;
 applyPhaseSundering1061(game,en,answer);
 applyPhaseArcLightning1061(game,en,hero,damage,answer);
 if(answer?.reward?.used&&G()===game)window.ascHealingSummonsRules33627.divineResolve(game,hero,en,{encounter:answer.reward.encounter,log});
 if(en.hp<=0&&G()===game)q001AfterEnemyDefeat();
 else if(G()===game&&tidalHit&&(answer?.tidalPullOffered||!boundObjectiveRoom()))
  await damagedEnemyTidalPull(game,en,hero,{enemyId:evidence.enemyId,hpBefore:evidence.enemyHpBefore,turn:tidalHit.turn},answer?.id);
}
function applyPhaseSundering1061(game,enemy,result){
 if(!result?.sunderingBlow)return;
 W.rememberSteelDamage(game,result);
 if(result.sunderingBlow.applied)log(`Steel Battle Axe — Sundering Blow: ${enemy.name} suffers −1 Armor for the rest of this encounter.`);
}
async function spikedShield(en,hero,heroHpBefore,heroHpAfter){
 const game=G(),turn=enemyTurns.at(-1);
 if(turn?.game!==game||turn.shieldWearers.has(hero)||heroHpBefore!==heroHpAfter||heroHpAfter<=0||
    heroCurrentHp(hero)<=0||en.hp<=0||S.actionError(S.body(game,hero),{duringTurn:false}))return;
 const target=W.find(game,en);
 if(!target)return;
 turn.shieldWearers.add(hero);
 const heroKey=W.key(S.position(game,hero)),enemyKey=target.key;
 const room=online(),phaseTxnId=equipmentPhaseId(),rolls=room&&phaseTxnId&&en.roomEnemyId3301&&turn.enemy.roomEnemyId3301?{}:undefined;
 const evidence={turnId:turn.id,activeEnemyId:turn.enemy.roomEnemyId3301,enemyId:en.roomEnemyId3301,
  heroHpBefore,heroHpAfter,heroKey,enemyKey,enemyHpBefore:Number(en.hp),beforeState:copy(en.enemyState1074||{}),
  heroConditions:copy(S.body(game,hero)?.conditions||[]),enemyConditions:copy(en.conditions||[])};
 const damage=incoming(en,1,{attackerId:hero,isAttack:false,weaponAttack:false,damageType:'Physical'},rolls);
 evidence.enemyHpAfter=Number(en.hp);
 if(rolls&&Object.keys(rolls).length)evidence.deepWoundsRolls1061=rolls;
 log(`Spiked Shield — Shield Bash: ${heroDisplayName(hero)} deals ${damage} Physical Damage to ${en.name}.`);
 if(en.hp<=0){
  creditKill3259(hero,en,'Spiked Shield — Shield Bash');
  target.t.enemies=target.t.enemies.filter(enemy=>enemy!==en);
 }
 let answer;
 if(room&&phaseTxnId&&evidence.enemyId&&evidence.activeEnemyId){
  answer=await roomEquipmentDamage(hero,phaseTxnId,'shieldBash',evidence);
 }else if(!room&&en.hp>0&&heroKey===enemyKey){
  const choices=W.edges(game,enemyKey).filter(edge=>!edge.blocked&&!edge.fractured&&game.tiles[edge.key]?.revealed!==false&&
   !game.tiles[edge.key]?.unrevealed&&!game.tiles[edge.key]?.faceDown).map(edge=>({id:edge.key,label:`Push to ${game.tiles[edge.key].name}`}));
  if(choices.length)answer=await chooseEnemyOption1074({hero,prompt:`Spiked Shield — Brutal Counter: Push ${en.name}?`,options:[{id:'decline',label:'Decline Push'},...choices]});
 }
 if(G()!==game)return;
 applyPhaseSundering1061(game,en,answer);
 if(answer?.reward?.used)window.ascHealingSummonsRules33627.divineResolve(game,hero,en,{encounter:answer.reward.encounter,log});
 if(en.hp<=0){q001AfterEnemyDefeat();return}
 if(answer?.optionId&&answer.optionId!=='decline'&&W.key(S.position(game,hero))===W.find(game,en)?.key&&forceEnemy(en,answer.optionId,hero)){
  log(`Spiked Shield — Brutal Counter: ${en.name} is pushed to ${game.tiles[answer.optionId]?.name}.`);
  if(en.hp>0&&(!room||answer.id))await steelSpearBrace1061(en,[enemyKey,answer.optionId],{forcedEntryId:room?answer.id:undefined});
 }
}
function questEffect(e){const gg=G();if(e.kind&&e.key&&gg.tiles[e.key])gg.tiles[e.key]['enemy'+e.kind+'1074']=true;}
function cardHand(h){return (h==='Aldric'?G().heroHand:h==='Lyra'?G().lyraHand:h==='Seraphine'?G().seraphineHand:S.body(G(),h)?.hand)||[]}
async function pathfinderAfterReelIn1061(game,e){
 const rules=window.ascScoutCompass1061,hero=e.targetId,source=W.find(game,e.sourceUid);
 const card=rules.phaseCard(game,hero),at=W.key(S.position(game,hero));
 if(!card||!['Enemy Phase','World Phase'].includes(game.phase)||at!==e.toKey||!source||source.key!==at||num(source.en.hp)<=0||
    pLoc||pSearch||pEnc||window.ascFirstVisit1061?.blocking(game,hero))return;
 const activation=source.en.enemyState1074?.activationToken;
 if(!activation||activation!==e.activationToken)return;
 let receipt;
 if(online()){
  const phase=equipmentPhaseId();if(!phase||immediateWorker)return;
  const look=await roomEquipmentDamage(hero,phase,'phasePathfinder1061',{
   stage:'offer',activation,from:e.fromKey,to:e.toKey,enemyId:source.en.roomEnemyId3301});
  if(look?.optionId!=='look')return;
  const settled=await roomEquipmentDamage(hero,phase,'phasePathfinder1061',{
   stage:'order',lookId:look.id,enemyId:source.en.roomEnemyId3301});
  receipt=settled?.phasePathfinder1061;
 }else{
  const ask=(prompt,options)=>showEnemyReactionChoice({id:crypto.randomUUID(),hero,ability:rules.phaseAbility,prompt,options});
  const peek=await ask(`${heroDisplayName(hero)} entered through Reel In. Look at the top Encounter card with Pathfinder?`,
   [{id:'look',label:'Look at top Encounter card'},{id:'decline',label:'Skip Pathfinder'}]);
  if(peek?.optionId!=='look')return;
  const choice=await ask(rules.describe(card),[{id:'bottom',label:'Put on bottom'},{id:'decline',label:'Leave on top'}]);
  receipt={hero,round:Number(game.round),to:at,choice:choice?.optionId==='bottom'?'bottom':'leave'};
 }
 if(G()!==game||!receipt||!rules.finishReelIn(game,receipt))throw Error('The approved Scout’s Compass entry changed.');
 if(online())(game[rules.phaseField]??={})[receipt.id]=receipt;
 log(receipt.choice==='bottom'?'Pathfinder puts the Encounter card on the bottom.':'Pathfinder leaves the Encounter card on top.');
}
const phaseFreshTracksAbility1061='L001.FreshTracks';
const phaseFreshTracksPrompt1061='Choose one Enemy in a connected revealed Location. It gets −1 Movement until the end of this Round.';
const showPhaseFreshTracks1061=(options,signal)=>window.ascGameChoice.choose({title:'Fresh Tracks',
 message:phaseFreshTracksPrompt1061,options,cancelLabel:null,signal});
async function settlePhaseFreshTracks1061(game,entry){
 const rules=window.ascLocationQuestRules33627,hero=entry.targetId,witness=entry.weatheredFreshTracks1061;
 if(!witness||!rules.phaseFreshTracksPending(game,hero,entry.toKey))return;
 const candidates=rules.freshTracksTargets(game,entry.toKey);
 let receipt;
 if(boundObjectiveRoom()){
  const phaseTxnId=equipmentPhaseId();
  if(!online()||!phaseTxnId||immediateWorker||!witness.enemyId)return;
  const targets=candidates.map(target=>{
   const targetLocation=W.find(game,target.enemy,false).key;
   const route=enemyEntryRoutes1074.get(target.enemy);
   return {id:target.id,tileKey:targetLocation,...(route?.token===phaseTxnId&&route.keys.length>1?{route:route.keys}:{})};
  });
  const answer=await roomEquipmentDamage(hero,phaseTxnId,'phaseFreshTracks1061',{...witness,targets});
  if(answer?.phaseFreshTracksUnavailable1061)return;
  receipt=answer?.phaseFreshTracks1061;
  if(!receipt||receipt.hero!==hero||receipt.to!==entry.toKey||receipt.hitId!==witness.hitId||receipt.round!==game.round)
   throw Error('The Forest Path Reveal does not match the approved Enemy entry.');
 }else{
  const enemyId=candidates.length?await showPhaseFreshTracks1061(candidates.map(({id,name,location})=>({id,label:name,description:location}))):null;
  if(candidates.length&&!enemyId)return;
  receipt={enemyId};
 }
 if(G()!==game)return;
 const result=rules.applyPhaseFreshTracks(game,entry.toKey,hero,receipt.enemyId,log);
 if(result.error)throw Error(result.error);
 if(boundObjectiveRoom())(game.weatheredFreshTracksPhase1061??={})[entry.toKey]=receipt;
 else await resolveForcedForestFirstVisit1061(game,entry.toKey,hero);
}
async function resolveForcedForestFirstVisit1061(game,tileKey,hero){
 // Encounter and Arrival reducers can replace the board, while this Enemy phase
 // still holds references from before the First Visit.
 const enemies=new Map(W.all(game,true).map(({uid,en})=>[uid,en]));
 try{await window.ascFirstVisitRuntime1061.resolveForcedForestEntry(game,tileKey,hero,
  ()=>resolveForestSweepOpenings1061(game,tileKey))}
 finally{
  if(G()===game)for(const {uid,en,t} of W.all(game,true)){
   const original=enemies.get(uid);
   if(!original||original===en)continue;
   for(const field of Object.keys(original))if(!Object.hasOwn(en,field))delete original[field];
   Object.assign(original,en);
   t.enemies[t.enemies.indexOf(en)]=original;
  }
 }
}
const quietRespiteAbility1061='L003.QuietRespite';
const quietRespiteOptions1061=[{id:'recover',label:'Recover 1 Health'},{id:'decline',label:'Decline recovery'}];
const quietRespiteMessage1061='You may recover 1 Health before this Location’s First Visit.';
const showQuietRespite1061=(options,signal)=>window.ascGameChoice.choose({title:'Quiet Respite',
 message:quietRespiteMessage1061,options,cancelLabel:null,signal});
async function settlePhaseQuietRespite1061(game,entry){
 const rules=window.ascLocationQuestRules33627,hero=entry.targetId,witness=entry.weatheredQuietRespite1061;
 if(!rules.phaseQuietRespitePending(game,hero,entry.toKey))return;
 let choice,receipt;
 if(boundObjectiveRoom()){
  const phaseTxnId=equipmentPhaseId();
  if(!online()||!phaseTxnId||immediateWorker||!witness.enemyId)return;
  const answer=await roomEquipmentDamage(hero,phaseTxnId,'phaseQuietRespite1061',witness);
  if(answer?.phaseQuietRespiteUnavailable1061)return;
  receipt=answer?.phaseQuietRespite1061;
  if(!receipt||receipt.hero!==hero||receipt.to!==entry.toKey||receipt.hitId!==witness.hitId||receipt.round!==game.round)
   throw Error('Quiet Respite does not match the approved Enemy entry.');
  choice=receipt.choice;
 }else choice=await showQuietRespite1061(quietRespiteOptions1061);
 if(G()!==game||!choice)return;
 const outcome=rules.applyPhaseQuietRespite(game,entry.toKey,hero,choice,log);
 if(outcome.error)throw Error(outcome.error);
 if(receipt)(game.weatheredQuietRespitePhase1061??={})[entry.toKey]={...receipt,...outcome};
 else{
  const [x,y]=entry.toKey.split(',').map(Number);
  triggerFirstVisitIfEligible(game.tiles[entry.toKey],x,y,hero);
 }
}
async function resolveForestSweepOpenings1061(game,tileKey){
 const encounters=window.ascEncounterEffects1070;
 const belongs=effect=>effect&&Object.values(game.printedHazardCombat1070||{}).some(row=>
  row.cardId==='EN023'&&row.firstVisitTileKey===tileKey&&row.round===game.round&&row.stage==='combat'&&
  row.enemyIds.includes(effect.targetUid));
 let effect=encounters.pendingWolfRiderSweep(game);
 if(!belongs(effect))return;
 // The outer drain is waiting on this Arrival. Keep its following work parked
 // while the linked opening and its deferred movement finish in natural order.
 const following=pending.splice(0);
 try{
  while(G()===game&&belongs(effect)){
   pending.push(copy(effect));
   await drainPendingEnemyEffects1061();
   const next=encounters.pendingWolfRiderSweep(game);
   if(pending.length||next?.id===effect.id)break;
   effect=next;
  }
 }finally{pending.push(...following)}
}

async function drainPendingEnemyEffects1061(elaraGroups){
 let count=0;while(pending.length){if(++count>300)throw Error('Enemy effect chain exceeded its finite action limit.');const e=pending.shift(),gg=G();
  if(e.type==='temporalStasisDefeat1061'){
   let settled=false;
   resolvingAbilityStasis1061=e;
   try{if(gg&&e.game===gg){await settleAbilityStasis1061(e);settled=true;}}
   finally{resolvingAbilityStasis1061=null;e.finish?.(settled);}
   continue;
  }
  if(!gg)continue;
  if(e.type==='lavaHeroBurst1061'&&e.game===gg)W.lavaVentHeroReactionBurst(gg,e.hero,options());
  else if(e.type==='stormwovenReprisal1061')await stormwovenReprisal(e);
  else if(e.type==='dragonfireRecovery1061'&&e.game===gg)await settleDragonfireRecovery1061(e);
  else if(e.type==='immediateAttack'){
   const en=W.find(gg,e.attackerUid)?.en;
   if(en)await resolveAttack(en,heroTarget(e.targetId),{...e,...elaraGroups?.get(e.ability),riposteOrder1061:commandedAttacks1061.get(e)});
  }
  else if(e.type==='immediateActivation'){
   if(online()&&gg.phase==='Hero Phase'&&!gg.enemyImmediateWorker1074)continue;
   if(e.sourceId==='Q030')W.state(gg).pending=W.state(gg).pending.filter(x=>x.id!==e.id);
   const en=W.find(gg,e.targetUid)?.en;
   const sweep=e.sourceId==='EN023';
   const durable=sweep||W.isQ012FinalBannerActivation(e)||['Q039','Q057','Q060','Q072'].includes(e.sourceId);
   if(en&&(!durable||en.hp>0)){log(en.name+' immediately activates ('+e.ability+').');await activate(en,{extra:!sweep,immediate:true,matronVeinEffect:e.sourceId==='Q039'?e:undefined})}
   if(sweep&&G()===gg)window.ascEncounterEffects1070?.recordWolfRiderActivation?.(gg,e);
   else if(durable)W.state(gg).pending=W.state(gg).pending.filter(x=>x.id!==e.id);
  }
  else if(e.type==='moveEnemy'){const en=W.find(gg,e.targetUid)?.en;if(en)await moveEnemy(en,e.toKey,e)}
  else if(e.type==='moveHero'){
   const from=W.key(S.position(gg,e.targetId));
   if(from===e.fromKey&&W.edges(gg,from).some(x=>x.key===e.toKey&&!x.blocked&&!x.fractured)){
    const [x,y]=e.toKey.split(',').map(Number);
    enterHeroLocation(e.targetId,x,y,(e.forced?'Enemy forced Move: ':'Move: ')+e.ability,{forced:!!e.forced,forcedKind:e.ability,
     enemyEffect1061:!!(e.sourceUid&&W.find(gg,e.sourceUid,true)),enemyMove1061:e,deferQuietRespite1061:!!e.weatheredQuietRespite1061});
    if(e.weatheredQuietRespite1061)await settlePhaseQuietRespite1061(gg,e);
    if(e.weatheredFreshTracks1061)await settlePhaseFreshTracks1061(gg,e);
    if(['Enemy Phase','World Phase'].includes(gg.phase)&&e.forced&&e.ability===window.ascScoutCompass1061?.reelIn&&
       W.key(S.position(gg,e.targetId))===e.toKey&&window.ascScoutCompass1061.phaseCard(gg,e.targetId))
     pending.push({type:'pathfinderReelIn1061',game:gg,entry:e});
   }
  }else if(e.type==='pathfinderReelIn1061'&&e.game===gg)await pathfinderAfterReelIn1061(gg,e.entry);
  else if(e.type==='choice'){
   const choices=(e.options||[]).filter(o=>!o.effects.some(x=>x.type==='discard')||cardHand(e.targetId).length>0).filter(o=>!o.effects.some(x=>x.type==='actionLoss'&&x.timing==='now'&&num(S.body(G(),e.targetId)?.actions)<num(x.amount)));
   if(!choices.length)continue;let choice;
   if(online()){
    try{choice=await roomChoice(e,choices)}catch(error){
     if(!canonicalEnemyChoice(e.sourceId)||!(/^(?:Hold the Line|Temporal Stasis|Coordinated Strike|Heroic Charge) could not be saved\./).test(error.message))throw error;
     log(error.message);questChoicesQueued.delete(W.scope(G())+'|'+e.id);syncQuestChoices();continue;
    }
   }else choice=await chooseEnemyOption1074({hero:e.targetId,prompt:e.prompt,
    options:choices.map(o=>({id:o.id,label:o.label,requiresCard:o.effects.some(x=>x.type==='discard')})),hand:cardHand(e.targetId)});
   if(G()!==gg)return;
   if(!choice){pending.unshift(e);break;}
   if(choice.canonical){if(canonicalEnemyChoice(e.sourceId)){questChoicesQueued.delete(W.scope(G())+'|'+e.id);syncQuestChoices()}continue}const selected=choices.find(o=>o.id===choice.optionId);if(!selected)throw Error('The selected Enemy choice is unavailable.');
   if(questEnemyChoice(e.sourceId)){
    const resolve={Q030:W.q030ResolveChoice,Q039:W.q039ResolveChoice,Q054:W.q054ResolveChoice}[e.sourceId];
    const result=resolve(G(),e,choice.optionId,options({cardUid:choice.cardUid}));
    questChoicesQueued.delete(W.scope(G())+'|'+e.id);if(result.error)throw Error(result.error);continue;
   }
   for(const effect of selected.effects){
    const hand=cardHand(e.targetId),discardIndex=choice.cardUid?hand.findIndex(c=>c.uid===choice.cardUid):0;
    if(effect.type==='discard'&&discardIndex<0)throw Error('The selected discard card is no longer in hand.');
    const opts=aegisEffectOptions(gg,elaraGroups);
    const toll=effect.type==='damage'&&effect.ability==='E096.ResonantToll'?W.find(gg,effect.sourceUid,false):null;
    const redirected=toll&&await namedHoldTheLine1061(gg,toll.en,effect,{minimumHealth:opts.healthFloor?.(effect)},choice.id);
    const shifted=toll?await phaseShiftTollDamage1061(gg,toll.en,effect,redirected||effect,opts,choice.id):effect;
    const pendingToll=toll?await boneProtectionToll1071(gg,toll.en,effect,shifted,choice.id):shifted;
    if(pendingToll)W.apply(gg,pendingToll,{...opts,discardIndex});
   }
  }else if(e.type==='pendingStatusRoll'){const en=W.find(gg,e.targetUid)?.en;if(en)addCond(en,e.status)}
 }await settleShadowReactions();
}

async function drain(elaraGroups){
 if(draining||basicWandPending1061?.game===G()||window.ascBasicWeaponFollowUp1061?.waiting(G()))return;
 draining=true;
 try{await drainPendingEnemyEffects1061(elaraGroups)}finally{draining=false}
 if(G()){
  if(!boundObjectiveRoom()&&Charge.resume(G()))mpScheduleState();
  render();
 }
}

async function chooseEnemyOption1074(data,{signal}={}){
 const picker=window.ascGameChoice,hero=heroDisplayName(data.hero),hand=data.hand||[];
 const title=data.fallback?`Owner offline — resolve for ${hero}`:`Enemy decision — ${hero}`;
 const choices=data.options.filter(option=>!option.disabled&&(!option.requiresCard||hand.length));
 if(!choices.length||signal?.aborted)return null;
 if(data.requireConfirmation){
  if(!await picker.confirm({title,message:`${hero} is offline. ${data.prompt} You can leave this choice pending.`,
   acceptLabel:choices[0].label,declineLabel:'Keep pending',signal}))return null;
 }
 const cancelLabel=choices.some(option=>option.id==='decline')?'Cancel':null;
 const selectedId=choices.length===1?choices[0].id:await picker.choose({title,message:data.prompt,options:choices,cancelLabel,signal});
 const selected=choices.find(option=>option.id===selectedId);
 if(!selected)return null;
 if(!selected.requiresCard)return {optionId:selected.id,cardUid:null};
 const copies=new Map();
 for(const card of hand)copies.set(card.id,(copies.get(card.id)||0)+1);
 const numbered=new Map();
 const cardUid=await picker.choose({title:'Choose a card to discard',message:data.prompt,cancelLabel,signal,
  options:hand.map(card=>{
   const copy=(numbered.get(card.id)||0)+1;
   numbered.set(card.id,copy);
   return {id:card.uid,label:card.name||card.id,description:copies.get(card.id)>1?`${card.id} · Copy ${copy} of ${copies.get(card.id)}`:card.id};
  })});
 return hand.some(card=>card.uid===cardUid)?{optionId:selected.id,cardUid}:null;
}
function showEnemyReactionChoice(data){
 if(enemyReactionPrompt?.id===data.id)return enemyReactionPrompt.answer;
 enemyReactionPrompt?.finish(null);
 const promptState={id:data.id};
 promptState.answer=new Promise(resolve=>{
  const overlay=document.getElementById('reactionOverlay'),use=document.getElementById('useReaction'),decline=document.getElementById('declineReaction');
  const choices=data.options.filter(option=>option.id!=='decline');
  const tidal=data.ability==='EQ034.TidalPull',staticFocus=data.ability==='EQ122.StaticFocus';
  const arcLightning=data.ability==='EQ070.ArcLightning'||staticFocus,lastCitadel=data.ability==='Last Citadel',blink=data.ability===window.ascBlink1061?.ability,phaseShift=data.ability===window.ascPhaseShift1061?.ability;
  const coordinated=[Coordinated.attackAbility,Coordinated.moveAbility].includes(data.ability),timeShift=!!TimeShift&&data.ability===TimeShift.op;
  const heroic=[Charge.selfAttackAbility,Charge.chooseAllyAbility,Charge.allyAttackAbility].includes(data.ability);
  const braceReckless=choices.some(choice=>choice.id==='reckless-counter'),sharedDefense=data.ability==='Shared Defense Order';
  const boneProtection=data.ability==='Mordren.BoneProtection'||data.ability===window.ascCommandTheFallen1061?.name;
  const previousUseHidden=use.hidden;
  const pathfinder=data.ability===window.ascScoutCompass1061?.phaseAbility,previousDecline=decline.textContent;
  let destinations;
  const text=document.getElementById('reactionText'),priorWhitespace=text.style.whiteSpace;
  const heading=overlay.querySelector('h2'),previousHeading=heading.textContent;
  text.textContent=data.prompt;
  if(pathfinder){heading.textContent='Scout’s Compass — Pathfinder';text.style.whiteSpace='pre-line';decline.textContent=data.options.find(option=>option.id==='decline').label;}
  if(sharedDefense){heading.textContent='Choose Reaction Order';decline.textContent='Decline my Reaction';}
  if(boneProtection)heading.textContent='Choose a Bone Servant Reaction';
  if(blink)heading.textContent='Blink';
  if(data.ability==='H015-014.Sidestep')heading.textContent='Sidestep';
  if(coordinated||heroic){heading.textContent=heroic?'Heroic Charge':'Coordinated Strike';decline.textContent='Decline';}
  if(timeShift){heading.textContent='Temporal Shift';decline.textContent='Decline Temporal Shift';}
  if(arcLightning)heading.textContent=staticFocus?'Storm Wand — Static Focus':'Wand of Sparks — Arc Lightning';
  use.textContent=data.phaseWandCurse1061?'Choose Hex':choices.length===1?choices[0].label:data.phaseMaulCounter1061?'Choose Push destination':'Choose Defensive Reaction';
  decline.hidden=Boolean(data.phaseWandCurse1061||arcLightning);
  use.disabled=false;overlay.classList.remove('hidden');
  const finish=optionId=>{overlay.classList.add('hidden');use.onclick=null;use.hidden=previousUseHidden;decline.onclick=null;decline.hidden=false;decline.textContent=previousDecline;heading.textContent=previousHeading;text.style.whiteSpace=priorWhitespace;destinations?.remove();enemyReactionPrompt=null;resolve(optionId?{optionId}:null)};
  promptState.finish=finish;
  if(choices.length>1||tidal||arcLightning||braceReckless||lastCitadel||blink||coordinated||heroic||timeShift||sharedDefense||boneProtection){
   destinations=document.createElement('div');destinations.setAttribute('role','group');
   destinations.setAttribute('aria-label',boneProtection?'Bone Servant Reaction choices':sharedDefense?'Reaction order':arcLightning?(staticFocus?'Static Focus targets':'Arc Lightning targets'):phaseShift?'Phase Shift choices':lastCitadel?'Last Citadel attack targets':blink?'Blink destinations':coordinated?'Coordinated Strike choices':heroic?'Heroic Charge choices':timeShift?'Temporal Shift choices':tidal?'Tidal Pull destinations':braceReckless?'Brace counterattack choices':'Reaction choices');
   destinations.style.cssText='display:flex;gap:8px;flex-wrap:wrap';
   for(const choice of choices){
    const button=document.createElement('button');button.type='button';button.textContent=choice.label;
    button.onclick=()=>finish(choice.id);destinations.append(button);
   }
   use.before(destinations);use.hidden=true;
  }
  use.onclick=()=>{
   if(choices.length===1)finish(choices[0].id);
  };
  decline.onclick=()=>finish('decline');
 });
 enemyReactionPrompt=promptState;
 return promptState.answer;
}
let timeShiftInFlight1061=false;
function timeShiftHolder1061(game){
 return (boundObjectiveRoom()?[controlledHero()]:game?.partyHeroes||[]).find(h=>TimeShift?.pending(game,h));
}
function syncTimeShift1061(){
 const game=G(),room=boundObjectiveRoom();
 if(!game||timeShiftInFlight1061||enemyReactionPrompt||pLoc||pSearch||pEnc||room&&!online())return;
 const wearer=timeShiftHolder1061(game),offer=wearer&&TimeShift.pending(game,wearer);
 if(!offer)return;
 timeShiftInFlight1061=true;
 const {targetHero,round,id:offerId}=offer,{moves,attacks}=TimeShift.options(game,targetHero);
 const options=moves.map(({tileKey,surcharge})=>({id:`move:${tileKey}`,choice:'move',tileKey,
  label:`Move to ${game.tiles[tileKey].name}${surcharge?` · ${surcharge} extra Action${surcharge===1?'':'s'}`:''}`}));
 options.push(...attacks.map(({id:enemyId,name})=>({id:`attack:${enemyId}`,label:`Basic Attack: ${name}`,choice:'attack',enemyId})),
  {id:'decline',label:'Decline Temporal Shift',choice:'decline'});
 const prompt=`${heroDisplayName(targetHero)} finished their turn. ${heroDisplayName(wearer)} may give them one immediate Move or Basic Attack.`;
 queueMicrotask(async()=>{
  try{
   if(G()!==game||TimeShift.pending(game,wearer)?.id!==offerId||enemyReactionPrompt)return;
   const picked=await showEnemyReactionChoice({id:offerId,ability:TimeShift.op,prompt,options});
   const selected=options.find(row=>row.id===picked?.optionId);
   const current=G();
   if(!selected||current?.round!==round||TimeShift.pending(current,wearer)?.id!==offerId)return;
   const args={offerId,targetHero,choice:selected.choice,...(selected.tileKey?{tileKey:selected.tileKey}:{}),
    ...(selected.enemyId?{enemyId:selected.enemyId}:{})};
   if(room){await window.ascMechanics33621.command(TimeShift.op,args,wearer);return}
   if(current!==game)return;
   const commandId=crypto.randomUUID(),healing=window.ascHealingSummonsRules33627;
   const entry=(mover,from,to)=>{
    const [fx,fy]=from.split(',').map(Number),[x,y]=to.split(',').map(Number);
    window.ascPartyResourceEntry1058?.(mover,{x:fx,y:fy},{x,y});
    healing.entryPassives(game,[mover],to,{}, {log},mover);
    const receipt=healing.makeEntryReceipt(game,mover,to,{commandId});
    if(!receipt&&game.tiles[to]?.visited&&window.ascFirstVisit1061.catalog[game.tiles[to].id]?.campaign)
     window.ascFirstVisit1061.entry(game,to,mover);
    return receipt;
   };
   const result=TimeShift.answer(game,wearer,args,{commandId,log,entry,credit:en=>creditKill3259(targetHero,en,'Temporal Shift')});
   if(result.error){log(result.error);return}
   if(result.enemyDamage?.some(hit=>hit.removed)){
    q001AfterEnemyDefeat();checkQ003Objective();window.encounterCompletion320?.();
   }
   if(result.moved?.length){
    await window.ascHealingSummons33627?.resolvePassives(targetHero);
    if(result.entryReceipt)await window.ascHealingSummons33627?.processEntry(result.entryReceipt);
   }
   mpScheduleState();scheduleDrain();
  }catch(error){log(error.message)}finally{timeShiftInFlight1061=false;if(G())render()}
 });
}
function roomBraceChoice(en,braceStage,details){
 const id=crypto.randomUUID(),wait=new Promise((resolve,reject)=>choiceWaiters.set(id,{resolve,reject}));
 mpSend('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:equipmentPhaseId(),sourceUid:en.roomEnemyId3301,sourceHash1074:C.source.sha256,braceStage,...details});
 return wait;
}
function arrowsReactionWitness1061(enemy,hero,phaseTxnId,{allowImmediate=false,legacySpiderling=false}={}){
 const turn=enemyTurns.findLast(entry=>entry.enemy===enemy),route=enemyEntryRoutes1074.get(enemy),game=G();
 const position={from:W.key(S.position(game,hero)),enemyKey:W.find(game,enemy,false)?.key,
  route:route?.token===phaseTxnId?route.keys:undefined,actions:Number(S.body(game,hero)?.actions)};
 if(legacySpiderling&&!immediateWorker&&window.ascKnightsLongsword1061?.legacyEnemy(enemy)){
  return {...position,legacySpiderling:true,hitId:window.ascKnightsLongsword1061.legacyHitId(game,enemy)};
 }
 if(immediateWorker&&!allowImmediate||!turn||enemyAttack?.en!==enemy||enemyAttack.targetId!==hero)return null;
 return {...position,activation:turn.id,hitId:enemyHitId1061(enemy,turn)};
}
async function sidestepReaction1061(enemy,range){
 const game=G(),hero='Lucien',unit=S.body(game,hero),rules=globalThis.ascEncounterEffects1070;
 const hosted=boundObjectiveRoom(),movement={includeUnvisited:!hosted};
 const card=unit?.hand?.find(held=>held.id==='H015-014'&&held.uid);
 if(!card||!rules)return null;
 const options=rules.arrowsReactionChoices(game,hero,card.uid,0,movement);
 const retainLegacyRoom=hosted&&(immediateWorker||!rules.armedArrows(game).length);
 if(retainLegacyRoom&&(immediateWorker||rules.arrowsReactionChoices(game,hero,card.uid,0,{includeUnvisited:true})
  .some(option=>!game.tiles[option.to]?.visited)))return undefined;
 if(!options.length)return null;
 if(!hosted){
  const source=W.find(game,enemy,false);
  if(!source)return null;
  const {phase,round}=game,origin=W.key(S.position(game,hero));
  const current=()=>G()===game&&!boundObjectiveRoom()&&game.phase===phase&&game.round===round&&
   W.key(S.position(game,hero))===origin&&W.find(game,enemy,false)?.key===source.key&&Number(enemy.hp)>0;
  const controller=new AbortController();
  const monitor=setInterval(()=>{if(!current())controller.abort()},100);
  let selected;
  try{
   selected=await window.ascGameChoice.choose({title:'Sidestep',message:`${enemy.name} declares an Attack against ${hero}.`,
    options,cancelLabel:'Decline Reaction',signal:controller.signal});
   if(controller.signal.aborted||!current())return null;
  }finally{clearInterval(monitor);controller.abort()}
  const option=options.find(choice=>choice.id===selected);
  const result=option&&rules.applyArrowsReaction(game,hero,card.uid,option,{log,...movement});
  if(!result?.to)return null;
  const [x,y]=result.to.split(',').map(Number);
  triggerFirstVisitIfEligible(game.tiles[result.to],x,y,hero);
  return {ended:!reactionAttackApplies1061(game,enemy,hero,range)};
 }
 const phaseTxnId=equipmentPhaseId(),witness=online()&&arrowsReactionWitness1061(enemy,hero,phaseTxnId);
 if(!witness||!phaseTxnId||!enemy.roomEnemyId3301)return retainLegacyRoom?undefined:null;
 const command=(sidestepStage,detail)=>{
  const id=crypto.randomUUID(),wait=new Promise((resolve,reject)=>choiceWaiters.set(id,{resolve,reject}));
  mpSend('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId,targetId:hero,sourceUid:enemy.roomEnemyId3301,sourceHash1074:C.source.sha256,
   sidestepStage,cardUid:card.uid,...detail});
  return wait;
 };
 const offered=await command('offer',{sidestepProof:witness});
 if(!offered.sidestepOption||G()!==game)return null;
 const result=rules.applyArrowsReaction(game,hero,card.uid,offered.sidestepOption,{log});
 if(!result)throw Error('Lucien’s approved Sidestep no longer matches this Enemy Attack.');
 const settled=await command('settle',{priorId:offered.id,sidestepResult:result});
 if(!settled.sidestepSettled)throw Error('The room did not confirm Lucien’s Sidestep.');
 (game.sidestepReceipts1061??={})[offered.id]={cardUid:card.uid,optionId:offered.optionId,discardUid:null};
 return {ended:!reactionAttackApplies1061(game,enemy,hero,range)};
}
function keepBackEntryWitness1061(game,enemy){
 const rules=window.ascFightingSpear1061,hero='Lyra',turn=enemyTurns.findLast(entry=>entry.game===game&&entry.enemy===enemy);
 if(immediateWorker||!rules.weapon(game,hero)||!openActivations.has(enemy)||turn?.id!==enemy.enemyState1074?.activationToken)return null;
 const {from,enemyKey,route,hitId}=arrowsReactionWitness1061(enemy,hero,equipmentPhaseId()||W.phaseToken(game))||{};
 if(from!==enemyKey||!rules.regularRaiderEntry(game,enemy,hero,route)||hitId!==turn.id+'/1')return null;
 const frame={...reactionDragonLanceAttack1061(hero),weaponId:'EQ132'};
 if(W.A.redirectTarget(W.context(game,enemy,{attack:frame,preview:true}),frame).redirectUid)return null;
 return {hitId,heroKey:from,enemyKey,route};
}
function chooseLyraTiming({enemy,lyraStage,cardUid,before,after,damage,canDraw,canExpose,priorId,hand,evasiveResult,smokeResult,escapeHit,escapeResult,legacySpiderling=false}){
 const phaseTxnId=equipmentPhaseId();
 if(!online()||!phaseTxnId||!enemy.roomEnemyId3301)return {optionId:'decline'};
 const vampiricTurn=lyraStage==='declare'&&G().equipped?.Lyra?.Weapon==='EQ007'?enemyTurns.findLast(entry=>entry.enemy===enemy)?.id:undefined;
 const ambush=['evasive','smoke','escape'].includes(lyraStage);
 const witness=ambush?arrowsReactionWitness1061(enemy,'Lyra',phaseTxnId,{allowImmediate:true,
  legacySpiderling:lyraStage==='evasive'||lyraStage==='escape'&&legacySpiderling}):undefined;
 if(ambush&&!witness)return {optionId:'decline'};
 const lance=lyraStage==='declare'&&currentLanceCounterActivation1061(G(),enemy,'Lyra')&&
  arrowsReactionWitness1061(enemy,'Lyra',phaseTxnId,{allowImmediate:true});
 const spear=lyraStage==='declare'&&keepBackEntryWitness1061(G(),enemy);

 const id=crypto.randomUUID(),wait=new Promise((resolve,reject)=>choiceWaiters.set(id,{resolve,reject}));
 mpSend('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId,targetId:'Lyra',sourceUid:enemy.roomEnemyId3301,sourceHash1074:C.source.sha256,
  lyraStage,cardUid,before,after,damage,canDraw,canExpose,priorId,hand:hand?.map(card=>({uid:card.uid})),evasiveResult,smokeResult,escapeResult,
  ...(witness?lyraStage==='evasive'?{evasiveProof:witness}:lyraStage==='smoke'?{smokeProof:witness}:{escapeProof:{...witness,hit:escapeHit}}:{}),
  ...(lance?{dragonLanceUncanny1061:{hitId:lance.hitId,heroKey:lance.from,enemyKey:lance.enemyKey,...(lance.route?{route:lance.route}:{})}}:{}),
  ...(spear?{fightingSpearEntry1061:spear}:{}),
  ...(vampiricTurn?{vampiricTurn1061:vampiricTurn}:{})});
 return wait;
}
async function applyPhaseMaulChoice1061(game,hero,enemyId,result){
 if(!result.maulCounter)return;
 const maul=globalThis.ascMaulOfTheMountain1061,{offer,destination}=result.maulCounter;
 const target=W.find(game,offer.target,false)?.en;
 if(!maul.record(game,offer))throw Error('The approved Earthbreaker attack is no longer current.');
 const applied=maul.decide(game,hero,offer.id,destination,options());
 if(applied.error)throw Error(applied.error);
 (game[maul.phaseReceipts]??={})[offer.id]={hero,enemyId,destination};
 if(applied.moved){
  log(`Earthbreaker: ${target.name} moves to ${game.tiles[applied.tileKey].name}.`);
  if(target.hp>0)await steelSpearBrace1061(target,[offer.from,applied.tileKey],{forcedEntryId:offer.id});
 }
}
async function chooseLocalPhaseMaul1061(game,hero){
 const maul=globalThis.ascMaulOfTheMountain1061,offer=maul?.pending(game,hero)[0];
 if(!offer)return;
 const target=W.find(game,offer.target,false)?.en;
 const answer=await showEnemyReactionChoice({id:offer.id,phaseMaulCounter1061:true,
  prompt:`Earthbreaker — Push ${target?.name||'the Enemy'}?`,options:[{id:maul.decline,label:'Decline Push'},...offer.moves.map(move=>({id:move.tileKey,label:`Push to ${move.name}`}))]});
 const destination=answer?.optionId||maul.decline,applied=maul.decide(game,hero,offer.id,destination,options());
 if(applied.error)throw Error(applied.error);
 if(applied.moved){
  log(`Earthbreaker: ${target.name} moves to ${game.tiles[applied.tileKey].name}.`);
  if(target.hp>0)await steelSpearBrace1061(target,[offer.from,applied.tileKey]);
 }
}
function chooseKeepBack1061(prompt,options,signal){
 return window.ascGameChoice.choose({title:'Fighting Spear — Keep Back',message:prompt,options,cancelLabel:'Decline Push',signal});
}
async function applyPhaseKeepBack1061(game,enemy,exchange,receipt){
 const rules=window.ascFightingSpear1061,hero='Lyra',strike=exchange.receipt;
 const copy=rules.weapon(game,hero);
 if(G()!==game||!copy||!strike||!openActivations.has(enemy)||enemy!==exchange.target)return;
 rules.enter(game,{enemyId:W.uid(game,enemy),tileKey:exchange.spearEntry.heroKey});
 const offer=rules.record(game,hero,enemy,{offerId:strike.attack.eventId,damage:strike.afterDamage},true);
 if(receipt&&(!offer||offer.id!==receipt.offer.id||offer.target!==receipt.offer.target||offer.weapon!==receipt.offer.weapon))
  throw Error('The approved Fighting Spear Push is no longer current.');
 if(!offer)return;
 const destination=receipt?receipt.destination:await chooseKeepBack1061(`Choose a connected Location to Push ${enemy.name}.`,
  offer.moves.map(move=>({id:move.tileKey,label:move.name})));
 if(G()!==game||!openActivations.has(enemy))return;
 const applied=rules.decide(game,hero,{offerId:offer.id,destination:destination||'decline'},options(),true);
 if(applied.error)throw Error(applied.error);
 if(receipt){
  const hp=Number(W.find(game,offer.target,false)?.en.hp||0);
  if(hp!==receipt.hp)throw Error('The Fighting Spear Push must match the approved Enemy Health.');
  (game[rules.phaseReceipt]??={})[offer.id]=receipt;
 }
 if(applied.moved){
  log(`Keep Back: ${enemy.name} moves to ${game.tiles[applied.tileKey].name}.`);
  if(enemy.hp>0)await steelSpearBrace1061(enemy,[offer.from,applied.tileKey],receipt?{forcedEntryId:offer.id}:{});
 }
}
async function uncannyReflexesStrike(enemy,reaction){
 const game=G(),phaseTxnId=equipmentPhaseId(),source=W.find(game,enemy,false),bound=boundObjectiveRoom();
 const heroAttacks=window.ascEnemyHeroAttack1074,heavyCrossbow=heroAttacks?.reloadableCrossbow(game,'Lyra','EQ054');
 if(heavyCrossbow&&heroAttacks.crossbowUnloaded(game,'Lyra'))return;
 if(bound&&(!online()||!phaseTxnId||!reaction.choiceId||!source?.en.roomEnemyId3301))return;
 const ballistaCopy=heroAttacks?.arcaneBallistaCopy(game,'Lyra');
 if(ballistaCopy&&(heroAttacks.arcaneBallistaExhausted(game,'Lyra')||
    !heroAttacks.arcaneBallistaPlan(game,'Lyra',{basic:true,tileKey:source?.key})))return;
 const vampiricTurn=enemyTurns.findLast(entry=>entry.enemy===enemy)?.id;
 const lanceActivation=reaction.lanceHitId1061&&currentLanceCounterActivation1061(game,enemy,'Lyra',reaction.lanceHitId1061);
 const spearEntry=reaction.spearEntry1061;
 const exchange={spearEntry,sourceEnemyId:enemy.roomEnemyId3301,sourceKey:source?.key,
  sourceConditions:copy(enemy.conditions||[]),payment:reaction.payment,receipt:null,
  card:game.lyraDiscard?.find(card=>card.id==='H002-010'&&card.uid===reaction.payment.cardUid),
  ...(ballistaCopy?{arcaneBallista:{copy:ballistaCopy,cardUid:reaction.payment.cardUid}}:{}),
  lanceActivation,vampiricTurn,vampiric:vampiricTurn?W.vampiricSwordCopy(game,'Lyra'):null};
 if(bound||lanceActivation||spearEntry||ballistaCopy||exchange.vampiric||globalThis.ascMaulOfTheMountain1061?.weapon(game,'Lyra')||
    S.wearWeapon(game,'Lyra','EQ116')||W.starterCounterWeapon(game,'Lyra'))uncannyStrike=exchange;
 try{
  if(lanceActivation||spearEntry)fireReactionReach1061(game,enemy,'Lyra','Uncanny Reflexes counterattack',spearEntry?'EQ132':'EQ033');
  else lyraAttackEnemy(enemy,'Uncanny Reflexes counterattack');
 }finally{uncannyStrike=null}
 if(!bound){
  if(lanceActivation&&exchange.lanceHit?.result.defeated)await window.ascDragonLanceSkewerRuntime1061.chooseEnemyActivation(
   game,'Lyra',lanceActivation.id,()=>G()===game&&openActivations.has(enemy)&&enemyTurns.includes(lanceActivation));
  else if(spearEntry)await applyPhaseKeepBack1061(game,enemy,exchange);
  else await chooseLocalPhaseMaul1061(game,'Lyra');
  return;
 }
 if(!exchange.receipt||G()!==game)return;
 const id=crypto.randomUUID(),wait=new Promise((resolve,reject)=>choiceWaiters.set(id,{resolve,reject}));
 mpSend('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId,targetId:'Lyra',sourceUid:exchange.sourceEnemyId,
  sourceHash1074:C.source.sha256,lyraStage:'settle-counter',priorId:reaction.choiceId,
  cardUid:reaction.payment.cardUid,strike:exchange.receipt});
 const result=await wait;
 if(G()===game&&heavyCrossbow&&result.heavyCrossbowCopy!==heavyCrossbow.copy)
  throw Error('Uncanny Reflexes must settle the Heavy Crossbow Attack.');
 if(G()===game&&ballistaCopy&&result.arcaneBallistaCopy!==ballistaCopy)
  throw Error('Uncanny Reflexes must settle the Arcane Ballista Attack.');
 if(G()===game&&lanceActivation){
  const proof=result.dragonLanceUncanny1061,hit=exchange.lanceHit;
  if(proof?.activationToken!==lanceActivation.id||proof.enemyId!==hit?.enemyId||
     proof.hpAfter!==exchange.target.hp||proof.primaryDamage!==hit.result.actual)
   throw Error('Uncanny Reflexes must settle the approved Dragon Lance Attack.');
  if(result.dragonLanceSkewer1061)window.ascDragonLanceSkewerRuntime1061.applyEnemyActivation(game,'Lyra',hit,result.dragonLanceSkewer1061);
 }
 if(G()===game&&game.lyraTimingReceipts1061?.[reaction.choiceId]){
  game.lyraTimingReceipts1061[reaction.choiceId].strike=result.strike;
  applyPhaseSundering1061(game,exchange.target,result);
  if(result.wandCurseHex1061)W.settleWandCurseHex(game,result.wandCurseHex1061,options());
  applyPhaseDragonfire(game,exchange.target,result.dragonfire,exchange.receipt,{vampiricLongsword:!exchange.vampiric});
  rememberPhaseStrikeDamage1061(game,exchange.target,result);
  if(result.fightingSpearPush1061)await applyPhaseKeepBack1061(game,enemy,exchange,result.fightingSpearPush1061);
  if(exchange.vampiric)applyPhaseVampiricCounter(game,'Lyra',exchange.target,exchange.receipt,result.vampiricUncanny);
  await applyPhaseMaulChoice1061(game,'Lyra',exchange.receipt.enemyId,result);
  applyPhaseDivineResolve1061(game,'Lyra',exchange.target,result.divineResolve);
 }
}
function aldricDefenseWitness1061(game,en,legacySpiderling){
 const phaseTxnId=equipmentPhaseId(),route=enemyEntryRoutes1074.get(en);
 const position={heroKey:W.key(S.position(game,'Aldric')),enemyKey:W.find(game,en,false)?.key};
 const movement=route&&route.token===phaseTxnId?{route:route.keys}:{};
 if(legacySpiderling)return {legacyBrace1061:{...position,...movement,hitId:window.ascKnightsLongsword1061.legacyHitId(game,en)}};
 const order=enemyAttack?.meta.riposteOrder1061,commander=order?.game===game?order.source:null;
 const turn=commander?enemyTurnHistory1061.get(commander):enemyTurns.findLast(entry=>entry.enemy===en);
 if(turn?.game!==game||commander&&turn.id!==order.activationToken)return {};
 const hit={...position,hitId:enemyHitId1061(en,turn),...(commander?{command:order.proof}:movement)};
 return {attack:hit,...(immediateWorker&&immediateJobEnemy===en?{immediate:hit}:{})};
}
async function aldricProtectionChoice1061(en,die,attack,target,{legacySpiderling=false,interposeOnly=false,q010Ballista}={}){
 if(!boundObjectiveRoom())return allyProtectionWindow(en,die,attack,target,{interposeOnly});
 const game=G(),card=game.heroHand.find(held=>held.id==='H001-009'&&held.uid);
 const generalActions=num(game.actions)-num(game.attackOnlyActions);
 const sameLocation=W.key(S.position(game,'Aldric'))===W.key(S.position(game,target.id));
 if(online()&&equipmentPhaseId()&&card&&en.roomEnemyId3301&&generalActions>=1&&sameLocation&&
    heroCanBeEnemyTarget('Aldric')&&!S.actionError(game,{duringTurn:false})&&!suppressed('Aldric')){
  const witness=q010Ballista?{q010BallistaBrace1061:q010Ballista}:aldricDefenseWitness1061(game,en,legacySpiderling);
  if(q010Ballista||witness.attack||witness.legacyBrace1061){
   const answer=await roomBraceChoice(en,'interpose',{cardUid:card.uid,generalActions,victim:target.id,...witness});
   if(G()!==game)return null;
   if(answer.optionId==='interpose'&&answer.interpose1061?.cardUid===card.uid){
    game.actions--;game.reactionsUsed=num(game.reactionsUsed)+1;discardHeroCard(card);
    log(`PROTECTION: Aldric spends 1 saved Action and becomes the target of ${en.name}’s Attack instead of ${heroDisplayName(target.id)}.`);
    return {kind:'Interpose',bonus:1,hitId:answer.interpose1061.hitId};
   }
  }
 }
 return interposeOnly?null:allyProtectionWindow(en,die,attack,target,{skipInterpose:true});
}
function availableAldricDefenses1061(game,calculation={}){
 const generalActions=num(game.actions)-num(game.attackOnlyActions);
 if(S.actionError(game,{duringTurn:false})||suppressed('Aldric'))return {};
 const held=id=>game.heroHand.find(card=>card.id===id&&!pendingAldricDefenses1061.has(card));
 const brace=!calculation.shieldOnly&&!calculation.used?.includes('Brace')&&generalActions>=2?held('H001-010'):null;
 const shield=!calculation.used?.includes('Raise Shield')&&generalActions>=1?held('H001-007'):null;
 return {brace,shield};
}
async function chooseSharedDefenseOrder1061(game,en){
 if(!['Enemy Phase','World Phase'].includes(game.phase)||enemyAttack?.meta.riposteOrder1061||
    enemyAttack?.meta.followUp||game.enemyImmediateWorker1074)return null;
 const {brace,shield}=availableAldricDefenses1061(game);
 const aldric=brace||shield,barrier=window.ascArcaneBarrier1061?.offer(game,'Aldric');
 if(!aldric||brace&&shield||!barrier)return null;
 if(!boundObjectiveRoom()){
  const choices=[
   {id:'aldric-first',label:`${aldric.name} first`,order:['Aldric','Vaelis']},
   {id:'vaelis-first',label:'Arcane Barrier first',order:['Vaelis','Aldric']},
   {id:'aldric-only',label:`Only ${aldric.name}`,order:['Aldric']},
   {id:'vaelis-only',label:'Only Arcane Barrier',order:['Vaelis']},
  ];
  const chosen=await window.ascGameChoice.choose({title:'Reaction order',
   message:`${en.name} targets Aldric. Which Reaction should come first?`,options:choices,cancelLabel:'Decline both'});
  return G()===game?choices.find(choice=>choice.id===chosen)?.order??[]:[];
 }
 const phaseTxnId=equipmentPhaseId(),{attack}=aldricDefenseWitness1061(game,en,false);
 if(!online()||!phaseTxnId||!attack||!en.roomEnemyId3301)return null;
 const answer=await roomEquipmentDamage('Aldric',phaseTxnId,'sharedDefenseOrder1061',{
  enemyId:en.roomEnemyId3301,attack,defenseUid:aldric.uid,barrierUid:barrier.cardUid,
 });
 return answer.sharedDefenseOrder1061??null;
}
async function aldricDefense(en,die,damage,calculation){
 const game=G(),generalActions=num(game.actions)-num(game.attackOnlyActions);
 if(S.actionError(game,{duringTurn:false})||suppressed('Aldric'))return null;
 const {brace,shield}=availableAldricDefenses1061(game,calculation);
 const ballista=calculation.q010Ballista;
 const defense={...calculation,shieldCard:shield??null,braceCard:brace??null,deferRaiseShield:true,deferBrace:true};
 if(!brace&&!shield){
  if(calculation.shieldOnly||calculation.used?.length||ballista||calculation.legacySpiderling&&boundObjectiveRoom())return null;
  return reactionWindow(en,die,damage,defense);
 }
 if(!boundObjectiveRoom()){
  const pick=await reactionWindow(en,die,damage,defense);
  if(pick?.discardAfterAttack)pendingAldricDefenses1061.add(pick.card);
  return pick;
 }
 if(!online()||!equipmentPhaseId()||!en.roomEnemyId3301||!brace?.uid&&!shield?.uid)return null;
 const witness=ballista?{}:aldricDefenseWitness1061(game,en,calculation.legacySpiderling);
 const answer=await roomBraceChoice(en,'play',{cardUid:brace?.uid,shieldUid:shield?.uid,generalActions,damage,
  ...witness,...(calculation.interposeHitId?{interposeHitId:calculation.interposeHitId}:{}),...(ballista?{q010BallistaBrace1061:ballista}:{})});
 if(G()!==game||!['brace','raise-shield'].includes(answer.optionId))return null;
 const pick=answer.optionId==='brace'?{card:brace,name:'Brace',cost:2,bonus:3,room:true}:{card:shield,name:'Raise Shield',cost:1,bonus:2};
 if(witness.attack)pick.hitId=witness.attack.hitId;
 if(witness.legacyBrace1061)pick.legacyHitId=witness.legacyBrace1061.hitId;
 game.actions-=pick.cost;
 game.reactionsUsed=num(game.reactionsUsed)+1;
 pick.discardAfterAttack=true;
 pendingAldricDefenses1061.add(pick.card);
 log(`REACTION: Aldric plays ${pick.name} and spends ${pick.cost} saved Action${pick.cost===1?'':'s'} for +${pick.bonus} Armor against this Attack.`);
 render();return pick;
}
function finishAldricDefense1061(pick){
 if(!pick?.discardAfterAttack)return;
 pendingAldricDefenses1061.delete(pick.card);
 discardHeroCard(pick.card);
 log(`REACTION: Aldric discards ${pick.name} after it resolves.`);
}
async function aldricDefenses1061(en,die,attack,armorWithBonus,calculation={}){
 const game=G(),picks=[];
 let bonus=0,armor=armorWithBonus(0);
 while(G()===game&&picks.length<2){
  const damage=Math.max(1,die+attack-armor);
  const reaction=await aldricDefense(en,die,damage,{...calculation,armor,attack,used:picks.map(pick=>pick.name)});
  if(!reaction)break;
  picks.push(reaction);
  bonus+=num(reaction.bonus);armor=armorWithBonus(bonus);
 }
 return {armor,picks,brace:picks.find(pick=>pick.name==='Brace')};
}
function finishAldricDefenses1061(game,picks){
 for(const pick of picks){
  if(G()===game)finishAldricDefense1061(pick);
  else pendingAldricDefenses1061.delete(pick.card);
 }
}
async function scriptedAldricDefense1061(en,die,damage,{armor,attack,applyDamage,armorWithBonus=bonus=>armor+bonus,legacySpiderling=false,q010Ballista,interposeHitId}){
 const game=G();
 const defense=await aldricDefenses1061(en,die,attack,armorWithBonus,{legacySpiderling,q010Ballista,interposeHitId});
 try{
  if(G()!==game)return null;
  const effectiveArmor=defense.armor,before=heroCurrentHp('Aldric');
  await applyDamage(defense.picks.length?Math.max(1,die+attack-effectiveArmor):damage,effectiveArmor);
  if(G()!==game)return null;
  const after=heroCurrentHp('Aldric'),dealt=Math.max(0,before-after);
  if(!q010Ballista&&defense.brace&&dealt>2&&after>0&&G()===game)await braceCounter(en,defense.brace,before,after);
  return {armor:effectiveArmor,damage:dealt};
 }finally{finishAldricDefenses1061(game,defense.picks)}
}
function recordBastionDragonfire1061(game,hero,attack){
 if(!attack?.dragonfire||attack.after<=0)return;
 const target=W.find(game,attack.enemyId,false)?.en;
 if(target)recordRiposteDragonfire1061(target,{hero,enemyId:attack.enemyId,hpAfter:attack.after,dragonfire:attack.dragonfire});
}
function recordRiposteDragonfire1061(enemy,strike){
 const receipt=strike?.dragonfire??(strike?.guidingLight1061?{eventId:strike.hitId}:null);
 if(receipt&&strike.hpAfter>0)dragonfirePhaseHits1061.set(enemy,{hero:strike.hero,targetId:strike.enemyId,
  afterHp:strike.hpAfter,receipt,phaseTxnId:equipmentPhaseId()});
}
function queueDragonfireRecovery1061({effect,source,target,tileKey,beforeHp,afterHp}){
 const game=G(),phaseTxnId=equipmentPhaseId(),proof=dragonfirePhaseHits1061.get(target);
 if(!online()||immediateWorker||!phaseTxnId||proof?.phaseTxnId!==phaseTxnId||
    effect.ability!=='E005.TribalBlessing'||!source?.roomEnemyId3301)return;
 pending.push({type:'dragonfireRecovery1061',game,phaseTxnId,hero:proof.hero,witness:{
  eventId:proof.receipt.eventId,sourceId:source.roomEnemyId3301,targetId:proof.targetId,
  activationToken:effect.activationToken,tileKey,beforeHp,afterHp,ability:effect.ability}});
}
async function settleDragonfireRecovery1061({phaseTxnId,hero,witness}){
 const id=crypto.randomUUID(),wait=new Promise((resolve,reject)=>choiceWaiters.set(id,{resolve,reject}));
 mpSend('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId,targetId:hero,sourceUid:witness.sourceId,
  sourceHash1074:C.source.sha256,dragonfireRecovery1061:witness});
 await wait;
}
function rememberPhaseStrikeDamage1061(game,enemy,result){
 const verified=(result.arcaneBallistaCopy||result.steelUncannyCounter1061)&&result.strike;
 const strike=result.channelAttack1061||result.starterRiposte1061||result.openChannelOverwatch1061||
  (verified?{hero:verified.hero,receipt:verified}:null);
 const afterHp=result.afterHp??result.channelBraceAfterHp??result.strike?.afterHp;
 if(!strike||result.dragonfire||G()!==game||num(enemy.hp)!==afterHp||afterHp<=0)return;
 const phaseTxnId=equipmentPhaseId();
 dragonfirePhaseHits1061.set(enemy,{...strike,targetId:enemy.roomEnemyId3301,afterHp,phaseTxnId});
}
function applyPhaseDragonfire(game,en,proof,strike,overrides={}){
 if(!proof||G()!==game||proof.targetId!==en.roomEnemyId3301||en.hp!==proof.baseHp)return;
 const target=W.find(game,en);let applied;
 damageDepth++;
 try{applied=W.resolveDragonfire(game,en,proof.hero,strike.afterDamage,proof.receipt.eventId,options(overrides))}finally{damageDepth--}
 if(applied&&!applied.defeated)dragonfirePhaseHits1061.set(en,{...proof,phaseTxnId:equipmentPhaseId()});
 if(applied?.defeated&&target){
  if(typeof window.recordKill32521==='function')window.recordKill32521(proof.hero,en,'Dragonfire Ember');
  else window.creditKill3259?.(proof.hero,en,'Dragonfire Ember');
  target.t.enemies=target.t.enemies.filter(enemy=>enemy!==en);
  window.q001AfterEnemyDefeat();
 }
}
function applyPhaseVampiricCounter(game,hero,en,strike,proof){
 const unit=S.body(game,hero),receipts=(game[W.vampiricBraceField]??={});
 if(!proof||G()!==game||proof.hero!==hero||proof.enemyId!==en.roomEnemyId3301||proof.eventId!==strike.attack.eventId||
    proof.weapon!==W.vampiricSwordCopy(game,hero)||proof.turn!==(strike.vampiricTurn1061??strike.beforeState.activationToken)||
    proof.sourceEnemyId!==strike.sourceEnemyId||
    proof.heroHpBefore!==unit.hp||proof.enemyHpBefore!==strike.enemyHpBefore||proof.enemyHpAfter!==en.hp||receipts[proof.eventId])
  throw Error('Vampiric Longsword requires the approved counterattack.');
 const effects=W.vampiricLongswordFollowThrough(game,en,hero,proof.enemyHpBefore-en.hp,strike.attack,options({vampiricTurn:proof.turn}));
 if(JSON.stringify(effects)!==JSON.stringify(proof.effects)||unit.hp!==proof.heroHpAfter)
  throw Error('Vampiric Longsword recovery changed during the Enemy activation.');
 receipts[proof.eventId]=proof;
}
function applyPhaseDivineResolve1061(game,hero,enemy,receipt,{exactHeal=true}={}){
 if(!receipt||G()!==game)return;
 if(!enemy||enemy.roomEnemyId3301!==receipt.enemyId||num(enemy.hp)!==0)
  throw Error('Divine Resolve requires the verified defeated Enemy.');
 const recovered=window.ascHealingSummonsRules33627.divineResolve(game,hero,enemy,{encounter:receipt.encounter,log});
 if(!game.divineResolve1061?.includes(receipt.encounter)||exactHeal&&recovered!==receipt.heal)
  throw Error('Divine Resolve recovery changed during the Enemy phase.');
}
function resolveArcaneWard1061(game,enemy,fromKey,toKey,context){
 const rules=window.ascArcaneWard1061;
 if(!boundObjectiveRoom()&&!rules.active(game)&&(game[rules.field]||game.tiles?.[toKey]?.arcaneWard32527))rules.restore(game);
 damageDepth++;
 try{return rules.enter(game,enemy,fromKey,toKey,options(context))}finally{damageDepth--}
}
async function moveArcaneWard1061(game,enemy,fromKey,toKey,route,{forced=false,trapDefeatBeforeHp}={}){
 const rules=window.ascArcaneWard1061;
 if(!rules||G()!==game)return null;
 const trapDefeat=Number.isSafeInteger(trapDefeatBeforeHp);
 if(!boundObjectiveRoom()){
  if(trapDefeat)return null;
  const result=resolveArcaneWard1061(game,enemy,fromKey,toKey);
  if(result?.killed)window.ascMechanicsRules33621?.resolveDeathPatience?.(game,toKey);
  if(result?.credited)window.ascHealingSummonsRules33627.divineResolve(game,rules.hero,enemy,{log});
  if(result?.killed)window.q001AfterEnemyDefeat?.();
  return result;
 }
 const phaseTxnId=equipmentPhaseId(),ward=rules.active(game);
 if(!online()||!phaseTxnId||forced||!enemy.roomEnemyId3301||!ward||!rules.ready(game,fromKey,toKey))return null;
 const reply=await roomEquipmentDamage(rules.hero,phaseTxnId,'arcaneWardEntry1061',{
  wardId:ward.id,enemyId:enemy.roomEnemyId3301,tileKey:toKey,route,
  beforeHp:trapDefeat?trapDefeatBeforeHp:Number(enemy.hp),...(trapDefeat?{trapDefeat:true}:{}),
 });
 if(G()!==game)return null;
 if(trapDefeat){
  const receipt=reply.wardTrapDefeat;
  if(receipt&&(receipt.enemyId!==enemy.roomEnemyId3301||receipt.tileKey!==toKey||
      receipt.remaining!==W.mechanicalTrapCount1061(game.tiles[toKey])))
   throw Error('The Mechanical Trap defeat changed during the Enemy phase.');
  return null;
 }
 if(!reply.wardEntry)return null;
 const result=resolveArcaneWard1061(game,enemy,fromKey,toKey,{sunderingBlow:!!reply.wardEntry.sunderingBlow});
 if(!result||result.enemyId!==reply.wardEntry.enemyId||result.afterHp!==reply.wardEntry.afterHp||result.credited!==reply.wardEntry.credited||
    JSON.stringify(result.vampiricDefeat1061)!==JSON.stringify(reply.wardEntry.vampiricDefeat1061)||
    JSON.stringify(result.sunderingBlow)!==JSON.stringify(reply.wardEntry.sunderingBlow))
  throw Error('The Arcane Ward entry changed during the Enemy phase.');
 applyPhaseDivineResolve1061(game,rules.hero,enemy,reply.divineResolve,{exactHeal:false});
 if(result.killed)window.q001AfterEnemyDefeat?.();
 return result;
}
async function settleSnareEntry1061(game,enemy,route){
 const phaseTxnId=equipmentPhaseId();
 if(!online()||!phaseTxnId||G()!==game||enemy.hp!==0)return;
 const hit=window.ascSnare33622?.takeDefeat(enemy);
 if(!hit||hit.enemyId!==enemy.roomEnemyId3301||hit.tileKey!==route.at(-1))return;
 recordImmediatePatienceDefeat(enemy,hit.tileKey,hit.beforeHp,'Set Snare');
 const healing=window.ascHealingSummonsRules33627,hero=hit.hero,gear=game.equipped?.[hero];
 if(!hit.credited||
    !healing.morningstarTarget(enemy)||!healing.alive(game,hero)||
    (gear?.Weapon!=='EQ024'&&gear?.Offhand!=='EQ024')||S.has(S.body(game,hero),'Disarmed'))return;
 const receipt=await roomEquipmentDamage(hero,phaseTxnId,'snareDivineResolve1061',{
  snareId:hit.snareId,enemyId:hit.enemyId,beforeHp:hit.beforeHp,tileKey:hit.tileKey,route,
 });
 applyPhaseDivineResolve1061(game,hero,enemy,receipt.divineResolve,{exactHeal:false});
}
function firePhaseArcaneBallista1061(game,hero,target,frame,label,minimum=0){
 const weapons=window.ascEnemyHeroAttack1074,enemy=target.en;
 S.breakConcealment(S.body(game,hero));
 const value=weapons.arcaneBallistaCounterValue(game,hero,target.key,enemy,frame,minimum);
 frame.etchedWeapon1061=weapons.etchedWeaponAttack(game,hero,{tileKey:target.key,basic:true});
 const damage=incoming(enemy,value,frame);
 log(`${label}: ${hero}’s Arcane Ballista deals ${damage} Force damage to ${enemy.name}.`);
 if(enemy.hp<=0){
  window.recordKill32521?.(hero,enemy,label);
  target.t.enemies=target.t.enemies.filter(figure=>figure!==enemy);
  window.q001AfterEnemyDefeat?.();
 }
}
function fireBraceArcaneBallista1061(game,en,card,plan){
 const hero='Aldric',ranged=W.key(S.position(game,hero))!==W.find(game,en)?.key;
 const frame={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,ranged,melee:!ranged,damageType:'Force',
  weaponId:'EQ058',equipmentCard1061:'BASIC',arcaneBallista1061:{...plan,cardUid:card.uid}};
 const defender=redirect(en,frame),target=defender&&W.find(game,defender,false);
 if(!target)return null;
 const exchange={enemy:defender,receipt:null,card,arcaneBallista:plan.copy,sourceEnemyId:en.roomEnemyId3301,
  sourceActivationToken:en.enemyState1074?.activationToken};
 braceStrike=exchange;
 try{firePhaseArcaneBallista1061(game,hero,target,frame,'Brace',1)}finally{braceStrike=null}
 return exchange;
}
function currentLanceCounterActivation1061(game,en,hero,hitId,directEffect){
 const turn=enemyTurns.findLast(entry=>entry.game===game&&entry.enemy===en);
 if(!S.wearWeapon(game,hero,'EQ033')||!turn||!openActivations.has(en)||turn.id!==en.enemyState1074?.activationToken||
    !window.ascDragonLanceSkewer1061.enemyTurn(game,turn.id))return null;
 if(directEffect){
  const sword=window.ascKnightsLongsword1061;
  return hero==='Garruk'&&directEffect.ability==='E097.DrowningToll'&&sword.directRule(directEffect)&&
   directEffect.targetId===hero&&directEffect.activationToken===turn.id&&hitId===sword.directHitId(directEffect)?turn:null;
 }
 if(hitId===undefined)return enemyAttack?.en===en&&enemyAttack.targetId===hero?turn:null;
 const prefix=`${turn.id}/`;
 return typeof hitId==='string'&&hitId.startsWith(prefix)&&/^[1-9]\d*$/.test(hitId.slice(prefix.length))?turn:null;
}
function currentRiposteGlaive1061(game,en,hero,hit){
 const activation=enemyTurns.findLast(entry=>entry.game===game&&entry.enemy===en);
 const tileKey=W.find(game,en,false)?.key,copyId=W.glaiveRiposteCopy1061(game,hero,tileKey);
 if(!copyId||immediateWorker||!activation||!openActivations.has(en)||W.enemyId(en)!=='E001'||hit.command||hit.directEffect||
    activation.id!==en.enemyState1074?.activationToken||hit.hitId!==`${activation.id}/1`)return null;
 const attack={...reactionDragonLanceAttack1061(hero),weaponId:'EQ035'};
 if(W.A.redirectTarget(W.context(game,en,{attack,preview:true}),attack).redirectUid)return null;
 return {activation,copyId,tileKey};
}
function applyRiposteGlaiveSweep1061(game,proof,targetId,expected){
 if(G()!==game||!targetId)return;
 const target=W.find(game,targetId,false);
 if(!target||expected&&target.en.hp!==expected.hpBefore)throw Error('The approved Sweeping Arc target has changed.');
 let result;
 damageDepth++;
 try{result=W.resolveGlaiveRiposteArc1061(game,proof,targetId,options())}finally{damageDepth--}
 if(result.error||expected&&JSON.stringify(result)!==JSON.stringify(expected))
  throw Error('The approved Sweeping Arc damage has changed.');
 if(result.defeated){
  window.recordKill32521?.(proof.hero,target.en,'Sweeping Arc');
  target.t.enemies=target.t.enemies.filter(enemy=>enemy!==target.en);
  window.q001AfterEnemyDefeat?.();
  window.checkQ003Objective?.();
 }
}
async function chooseRiposteGlaiveSweep1061(game,enemy,proof,attack){
 const current=()=>G()===game&&openActivations.has(enemy)&&enemyTurns.includes(attack.activation);
 const targets=W.glaiveRiposteArcTargets1061(game,proof);
 if(!current()||!targets.length)return;
 const targetId=await window.ascGameChoice.choose({title:'Glaive of the Eclipse — Sweeping Arc',
  message:'Choose another Enemy in the Attack target’s Location to deal 2 Damage.',cancelLabel:'Decline Sweeping Arc',
  options:targets.map(target=>({id:W.arcLightningTargetId(game,target),label:target.name,description:`${target.hp} Health`}))});
 if(targetId&&current())applyRiposteGlaiveSweep1061(game,proof,targetId);
}
function reactionDragonLanceAttack1061(hero){
 return {attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,ranged:false,melee:true,
  damageType:'Physical',weaponId:'EQ033',equipmentCard1061:'BASIC'};
}
function fireReactionReach1061(game,en,hero,label,weaponId='EQ033'){
 const attack={...reactionDragonLanceAttack1061(hero),weaponId};
 if(hero==='Lyra')en=redirect(en,attack);
 const target=en&&W.find(game,en,false);
 const spear=weaponId==='EQ132';
 if(!target||!(spear?W.equipmentMeleeReachTarget(game,hero,target.key):W.dragonLanceBasicAttack(game,en,attack)))return;
 const exposed=S.has(en,'Exposed');
 clearHiddenOnAttack(hero);
 const damage=incoming(en,0,attack);
 if(exposed)consumeExposed(en);
 log(`${label}: ${hero}’s ${spear?'Fighting Spear':'Dragon Lance'} deals ${damage} damage to ${en.name}.`);
 if(en.hp<=0){
  if(hero==='Lyra')shadowSignalDefeatDraw(hero,exposed,true);
  window.recordKill32521?.(hero,en,label);
  target.t.enemies=target.t.enemies.filter(figure=>figure!==en);
  window.q001AfterEnemyDefeat?.();
  window.checkQ003Objective?.();
 }
}
function fireBraceDragonLance1061(game,en,card,activation){
 const exchange={enemy:en,receipt:null,card,lanceActivation:activation};
 braceStrike=exchange;
 try{fireReactionReach1061(game,en,'Aldric','Brace counterattack')}finally{braceStrike=null}
 return exchange;
}
async function braceCounter(en,reaction,heroHpBefore,heroHpAfter){
 const game=G(),target=W.find(game,en,false);
 if(heroHpAfter<=0||!target||target.t.revealed===false||target.t.unrevealed||target.t.faceDown||
    S.actionError(game,{duringTurn:false})||S.isConcealed(en)||!enemiesInWeaponRange('Aldric').some(row=>row.en===en))return;
 const maul=globalThis.ascMaulOfTheMountain1061;
 const channel=game.equipped?.Aldric?.Weapon==='EQ116';
 const starter=['EQ133','EQ134'].includes(game.equipped?.Aldric?.Weapon);
 const steelBrace=W.steelBattleAxe(game,'Aldric');
 const heroAttacks=window.ascEnemyHeroAttack1074,heavyCrossbow=heroAttacks?.reloadableCrossbow(game,'Aldric','EQ054');
 const ballistaCopy=heroAttacks?.arcaneBallistaCopy(game,'Aldric'),enemyKey=target.key;
 const ballista=ballistaCopy&&heroAttacks.arcaneBallistaPlan(game,'Aldric',{tileKey:enemyKey,basic:true});
 const lanceActivation=!reaction.legacyHitId&&currentLanceCounterActivation1061(game,en,'Aldric');
 if(ballistaCopy&&(!ballista||heroAttacks.arcaneBallistaExhausted(game,'Aldric')))return;
 if(heavyCrossbow&&heroAttacks.crossbowUnloaded(game,'Aldric'))return;
 if(!reaction.room){
  const localMaul=maul?.weapon(game,'Aldric')&&!boundObjectiveRoom();
  const localVampiric=!boundObjectiveRoom()&&W.vampiricSwordCopy(game,'Aldric');
  if(await confirmEnemyReaction1074('Brace counterattack',
   `The Attack dealt ${heroHpBefore-heroHpAfter} damage. Aldric can make an immediate Basic Attack against ${en.name}.`,
   'Make basic Attack')){
   if(G()!==game||!W.find(game,en,false))return;
   if(ballista&&handles(en)){fireBraceArcaneBallista1061(game,en,reaction.card,ballista);return;}
   if(lanceActivation){
    const exchange=fireBraceDragonLance1061(game,en,reaction.card,lanceActivation);
    if(exchange?.lanceHit?.result.defeated)await window.ascDragonLanceSkewerRuntime1061.chooseEnemyActivation(
     game,'Aldric',lanceActivation.id,()=>G()===game&&openActivations.has(en)&&enemyTurns.includes(lanceActivation));
    return;
   }
   const legacySteelBrace=steelBrace&&!handles(en),healthBefore=en.hp;
   if(localMaul||localVampiric||channel||starter)braceStrike={enemy:en,receipt:null,card:reaction.card,vampiric:localVampiric};
   try{aldricCardAttack(en,'Brace counterattack')}finally{if(localMaul||localVampiric||channel||starter)braceStrike=null}
   if(legacySteelBrace)W.legacyBraceSundering1061(game,target,healthBefore,reaction.hitId??null,log);
   log('Brace: Aldric immediately makes a basic Attack against the attacker.');
   if(localMaul)await chooseLocalPhaseMaul1061(game,'Aldric');
  }
  return;
 }
 const heroKey=W.key(S.position(game,'Aldric'));
 const cardUid=reaction.card.uid;
 const legacyHitId=reaction.legacyHitId;
 const recklessHitId=!legacyHitId&&!immediateWorker&&W.recklessAssaultReady(game,'Aldric')?enemyHitId1061(en):null;
 const hitId=legacyHitId||reaction.hitId||(ballista||lanceActivation?enemyHitId1061(en):null);
 const route=!legacyHitId&&(ballista||lanceActivation)&&enemyEntryRoutes1074.get(en);
 const answer=await roomBraceChoice(en,'counter',{cardUid,hit:{heroHpBefore,heroHpAfter,heroKey,enemyKey,
  ...(legacyHitId||steelBrace||lanceActivation||['EQ054','EQ058'].includes(game.equipped?.Aldric?.Weapon)?{heroConditions:copy(game.conditions||[])}:{}),
  ...(recklessHitId?{recklessHitId}:{}),...(hitId?{hitId,attackResolved:true}:{}),
  ...(route&&route.token===equipmentPhaseId()?{route:route.keys}:{})}});
 if(!['counter','reckless-counter'].includes(answer.optionId)||G()!==game||en.hp<=0)return;
 if(legacyHitId){
  const enemyId=en.roomEnemyId3301,enemyHpBefore=en.hp;
  aldricCardAttack(en,'Brace counterattack');
  const enemyHpAfter=en.hp,strike={enemyId,hitId:legacyHitId,enemyHpBefore,enemyHpAfter};
  const result=await roomBraceChoice(en,'settle',{cardUid,strike});
  if(result.legacyBrace1061?.targetId!==enemyId||result.legacyBrace1061.afterHp!==enemyHpAfter)
   throw Error('Brace must settle the approved Spiderling Attack.');
  if(G()===game)applyPhaseSundering1061(game,en,result);
  log('Brace: Aldric immediately makes a basic Attack against the attacker.');
  return;
 }
 if(ballista){
  const exchange=fireBraceArcaneBallista1061(game,en,reaction.card,ballista);
  const result=await roomBraceChoice(en,'settle',{cardUid,strike:exchange?.receipt});
  if(result.arcaneBallistaCopy!==ballista.copy)throw Error('Brace must settle the approved Arcane Ballista Attack.');
  applyPhaseDragonfire(game,exchange.enemy,result.dragonfire,exchange.receipt);
  rememberPhaseStrikeDamage1061(game,exchange.enemy,result);
  return;
 }
 if(lanceActivation){
  const exchange=fireBraceDragonLance1061(game,en,reaction.card,lanceActivation);
  if(!exchange?.receipt)throw Error('Brace needs the verified Dragon Lance Attack.');
  const result=await roomBraceChoice(en,'settle',{cardUid,strike:exchange.receipt});
  const proof=result.dragonLanceBrace1061,hit=exchange.lanceHit;
  if(G()!==game||proof?.activationToken!==lanceActivation.id||proof.enemyId!==hit?.enemyId||
     proof.hpAfter!==en.hp||proof.primaryDamage!==hit.result.actual)
   throw Error('Brace must settle the approved Dragon Lance Attack.');
  if(result.dragonLanceSkewer1061)window.ascDragonLanceSkewerRuntime1061.applyEnemyActivation(
   game,'Aldric',hit,result.dragonLanceSkewer1061);
  if(result.used)window.ascHealingSummonsRules33627.divineResolve(game,'Aldric',en,{encounter:result.encounter,log});
  return;
 }
 const exchange={enemy:en,receipt:null,card:reaction.card,wandCurse:S.wearWeapon(game,'Aldric','EQ073'),vampiric:W.vampiricSwordCopy(game,'Aldric'),
  ...(steelBrace?{steelBrace,sourceEnemyId:en.roomEnemyId3301}:{}),
  recklessAssault1061:answer.optionId==='reckless-counter'};
 braceStrike=exchange;
 try{aldricCardAttack(en,'Brace counterattack')}finally{braceStrike=null}
 log('Brace: Aldric immediately makes a basic Attack against the attacker.');
 const equippedMaul=maul&&game.equipped?.Aldric?.Weapon===maul.id;
 if(!exchange.receipt||G()!==game||en.hp>0&&!channel&&!starter&&!steelBrace&&!equippedMaul&&!heavyCrossbow&&game.equipped?.Aldric?.Weapon!=='EQ007'&&
    !exchange.wandCurse&&!exchange.recklessAssault1061&&!W.bloodletterAxe(game,'Aldric')&&
    !W.dragonfireAvailable(game,'Aldric')&&!W.flamingLongswordCopy(game,'Aldric'))return;
 const result=await roomBraceChoice(en,'settle',{cardUid,strike:exchange.receipt});
 if(G()===game)applyPhaseSundering1061(game,exchange.enemy,result);
 if(G()===game&&heavyCrossbow&&result.heavyCrossbowCopy!==heavyCrossbow.copy)
  throw Error('Brace must settle the Heavy Crossbow Attack.');
 if(exchange.recklessAssault1061){
  const proof=result.recklessBrace1061;
  if(proof?.eventId!==exchange.receipt.attack.eventId||proof.heroHpAfter!==game.hp||proof.enemyHpAfter!==en.hp)
   throw Error('Reckless Assault requires the approved Brace counterattack and Health payment.');
  (game.recklessBrace1061??={})[proof.eventId]=proof;
 }
 if(result.wandCurseHex1061&&G()===game)W.settleWandCurseHex(game,result.wandCurseHex1061,options());
 applyPhaseDragonfire(game,en,result.dragonfire,exchange.receipt,{vampiricLongsword:!exchange.vampiric});
 rememberPhaseStrikeDamage1061(game,en,result);
 if(exchange.vampiric)applyPhaseVampiricCounter(game,'Aldric',en,exchange.receipt,result.vampiricBrace);
 await applyPhaseMaulChoice1061(game,'Aldric',exchange.receipt.enemyId,result);
 if(result.used&&G()===game)window.ascHealingSummonsRules33627.divineResolve(game,'Aldric',en,{encounter:result.encounter,log});
}
const postDamageCounters1061={
 Kael:{id:'H009-018',label:'Counter Strike',cost:0,requiresDamage:false},
 Garruk:{id:'H012-018',label:'Blood for Blood',cost:1,requiresDamage:true},
 Lucien:{id:'H015-005',label:'Riposte',cost:1,requiresDamage:false},
 Malachar:{id:'H011-018',label:'Static Reprisal',cost:1,requiresDamage:true,direct:true,range:3},
};
function staticReprisalAttack1061(enemy){
 return enemyAttack?.en===enemy&&enemyAttack.targetId==='Malachar';
}
function starterCounterCard1061(hero,enemy){
 if(hero==='Rowan'&&overwatchStrike?.starter&&overwatchStrike.enemy===enemy&&!overwatchStrike.receipt)return overwatchStrike.card;
 if(hero==='Aldric'&&braceStrike?.enemy===enemy&&!braceStrike.receipt&&braceStrike.card?.id==='H001-010')return braceStrike.card;
 if(hero==='Lyra'&&uncannyStrike?.card?.id==='H002-010'&&!uncannyStrike.receipt&&heroAttack?.targetUid===W.uid(G(),enemy))return uncannyStrike.card;
 return postDamageStrike?.hero===hero&&postDamageStrike.enemy===enemy&&
  postDamageStrike.card?.id===postDamageCounters1061[hero]?.id&&!postDamageStrike.direct&&!postDamageStrike.receipt?postDamageStrike.card:null;
}
function deferStarterCounter1061(hero,enemy){
 return starterCounterCard1061(hero,enemy)?W.starterCounterWeapon(G(),hero):null;
}
async function perfectRiposte1061(game,en,hit){
 const rules=globalThis.ascPerfectRiposte1061,source=W.find(game,en,false),hero='Lucien';
 const plan=source&&rules?.plan(game,source.uid,hit);
 if(!plan)return;
 let approved;
 if(boundObjectiveRoom()){
  const phaseTxnId=equipmentPhaseId();
  if(!online()||!phaseTxnId||!en.roomEnemyId3301)return;
  const id=crypto.randomUUID(),wait=new Promise((resolve,reject)=>choiceWaiters.set(id,{resolve,reject}));
  const recorded=enemyEntryRoutes1074.get(en),route=recorded?.token===phaseTxnId?recorded.keys:undefined;
  mpSend('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId,sourceUid:en.roomEnemyId3301,targetId:hero,sourceHash1074:C.source.sha256,
   perfectRiposte1061:{...hit,route,enemyHp:num(en.hp),heroConditions:copy(S.body(game,hero).conditions||[]),enemyConditions:copy(en.conditions||[])}});
  approved=(await wait).perfectRiposte;
  if(!approved||G()!==game)return;
 }
 const directReplay=!!plan.attack.arcaneBallista1061||plan.attack.weaponId==='EQ015';
 let result;
 if(directReplay)damageDepth++;
 try{
  result=rules.resolve(game,en.roomEnemyId3301||source.uid,hit,{eventId:hit.hitId,log,credit:target=>{
   if(typeof recordKill32521==='function')recordKill32521(hero,target,'Perfect Riposte');
   else window.creditKill3259?.(hero,target,'Perfect Riposte');
  }});
 }finally{if(directReplay)damageDepth--;}
 if(approved&&JSON.stringify(result)!==JSON.stringify(approved))throw Error('Perfect Riposte did not match the approved Attack.');
 if(approved&&result.afterHp>0&&(result.dragonfire||result.arcaneBallistaCopy||result.weaponId==='EQ015')){
  const target=W.find(game,result.enemyId,false)?.en;
  if(target&&result.dragonfire)recordRiposteDragonfire1061(target,{hero,enemyId:result.enemyId,hpAfter:result.afterHp,dragonfire:result.dragonfire});
  else if(target&&result.weaponId==='EQ015')dragonfirePhaseHits1061.set(target,{hero,targetId:result.enemyId,afterHp:result.afterHp,
   receipt:result,phaseTxnId:equipmentPhaseId()});
  else if(target)rememberPhaseStrikeDamage1061(game,target,{arcaneBallistaCopy:result.arcaneBallistaCopy,
    strike:{hero,eventId:result.eventId,afterHp:result.afterHp}});
 }
 if(result?.defeated)window.q001AfterEnemyDefeat?.();
}
function enemyHitId1061(en,turn=enemyTurns.findLast(entry=>entry.enemy===en)){
 const active=enemyAttack?.en===en?enemyAttack:null;
 if(active?.hitId)return active.hitId;
 if(!turn)return boundObjectiveRoom()?null:crypto.randomUUID();
 turn.attackOrdinal=(turn.attackOrdinal||0)+1;
 const hitId=turn.id+'/'+turn.attackOrdinal;
 if(active)active.hitId=hitId;
 return hitId;
}
async function postDamageCounter1061(en,hero,hit){
 const game=G(),rule=postDamageCounters1061[hero],unit=S.body(game,hero);
 const dealt=hit.heroHpBefore-hit.heroHpAfter;
 const weapons=window.ascEnemyHeroAttack1074,riposte=rule.id==='H015-005';
 const gear=window.ascApprenticeStaff1061,apprentice=rule.direct&&gear.apprenticeWeapon(game,hero);
 const wand=rule.direct&&W.secondaryLightningWeapon(game,hero);
 if(dealt<0||(dealt>0)!==rule.requiresDamage)return;
 const canAttack=()=>{
  const entry=W.find(game,en,false),from=W.key(S.position(game,hero));
  if(G()!==game||!(num(unit?.hp)>0)||!entry||S.actionError(unit,{duringTurn:false}))return false;
  return rule.direct?W.B.distance(W.context(game,en),from,entry.key)<=rule.range:
   !weapons?.crossbowUnloaded(game,hero)&&(!riposte||!weapons?.arcaneBallistaExhausted(game,hero))&&
   !S.isConcealed(en)&&entry.key===from&&enemiesInWeaponRange(hero).some(target=>target.en===en);
 };
 if(!canAttack()||!rule.direct&&hit.heroKey!==hit.enemyKey)return;
 const card=unit.hand?.find(held=>held.id===rule.id&&held.uid&&held.cost===rule.cost&&held.speed==='Reaction');
 if(!card)return;
 const payment=apprentice?gear.reactionPayment(game,hero,card):null,cost=payment?.cost??rule.cost;
 const canPay=()=>num(unit.actions)-num(unit.attackOnlyActions)>=cost&&unit.hand.some(held=>held.uid===card.uid);
 if(!canPay())return;
 const bound=boundObjectiveRoom(),phaseTxnId=equipmentPhaseId(),sourceUid=en.roomEnemyId3301;
 const lanceField=riposte?'dragonLanceRiposte1061':rule.id==='H012-018'?'dragonLanceBloodForBlood1061':null;
 let lanceActivation=lanceField&&currentLanceCounterActivation1061(game,en,hero,hit.hitId,hit.directEffect);
 let glaiveRiposte=riposte&&currentRiposteGlaive1061(game,en,hero,hit);
 const request=(stage,detail={})=>{
  const id=crypto.randomUUID(),result=new Promise((resolve,reject)=>choiceWaiters.set(id,{resolve,reject}));
  mpSend('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId,sourceUid,targetId:hero,sourceHash1074:C.source.sha256,
   postDamageCounter1061:{stage,cardUid:card.uid,hitId:hit.hitId,...detail}});
  return result;
 };
 if(bound){
  if(!online()||!phaseTxnId||!sourceUid)return;
  const route=enemyEntryRoutes1074.get(en);
  const onOriginalTile=hero==='Garruk'&&hit.directEffect?.ability==='E097.DrowningToll';
  const answer=await request('offer',{hit:{...hit,
   enemyRoute:!onOriginalTile&&!hit.command&&route?.token===phaseTxnId?route.keys:undefined}});
  if(answer.optionId!=='counter')return;
  if(!answer[lanceField])lanceActivation=null;
  if(!answer.glaiveRiposte1061)glaiveRiposte=null;
  if(payment&&(answer.apprenticePayment1061?.cost!==cost||answer.apprenticePayment1061.staffEncounter!==payment.staffEncounter))
   throw Error('Static Reprisal must use its approved Apprentice equipment payment.');
 }else if(!await confirmEnemyReaction1074(rule.label,
  `${en.name} dealt ${dealt} damage.`,`Use ${rule.label} (${cost} Action${cost===1?'':'s'})`))return;
 if(!canAttack()||!canPay()||lanceActivation&&lanceActivation!==currentLanceCounterActivation1061(game,en,hero,hit.hitId,hit.directEffect))return;
 if(glaiveRiposte&&currentRiposteGlaive1061(game,en,hero,hit)?.activation!==glaiveRiposte.activation)return;
 const location=W.find(game,en),ballista=riposte&&weapons?.arcaneBallistaPlan(game,hero,{tileKey:location.key,basic:true});
 const frame=ballista?{attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,ranged:false,melee:true,damageType:'Force',
  weaponId:'EQ058',equipmentCard1061:'BASIC',arcaneBallista1061:{...ballista,cardUid:card.uid}}:
  lanceActivation?reactionDragonLanceAttack1061(hero):glaiveRiposte?{...reactionDragonLanceAttack1061(hero),weaponId:'EQ035'}:null;
 const defender=frame?redirect(en,frame):en,target=defender&&W.find(game,defender,false);
 if(!target||frame&&target.key!==location.key||glaiveRiposte&&defender!==en)return;
 const actionsBefore=num(unit.actions),attackOnly=num(unit.attackOnlyActions);
 if(!window.spendExtraReaction(hero,card,payment))return;
 const steelBasicCounter=!rule.direct&&[game.equipped?.[hero]?.Weapon,game.equipped?.[hero]?.Offhand].includes('EQ015');
 const stormcleaverCounter1061=rule.id==='H012-018'&&handles(defender)&&S.wearWeapon(game,hero,'EQ018');
 const strike={hero,enemy:defender,receipt:null,direct:rule.direct,card,vampiric:!rule.direct&&W.vampiricSwordCopy(game,hero),stormcleaverCounter1061,
  lanceActivation,glaiveRiposte,
  ...(steelBasicCounter?{steelBasicCounter,sourceEnemyId:sourceUid}:{}),
  ...(ballista?{arcaneBallista:ballista.copy}:{}),
  ...(ballista||lanceActivation||glaiveRiposte?{sourceEnemyId:sourceUid,
   payment:{cardUid:card.uid,before:actionsBefore,after:num(unit.actions),attackOnly,discarded:unit.discard.some(row=>row.uid===card.uid)}}:{})};
 const maul=globalThis.ascMaulOfTheMountain1061?.weapon(game,hero);
 const phaseWand=!!(bound&&wand);
 const routes=phaseWand||bound&&stormcleaverCounter1061?phaseArcLightningRoutes1061(game,phaseTxnId):null;
 if(bound||lanceActivation||glaiveRiposte||ballista||maul||strike.vampiric||stormcleaverCounter1061||S.wearWeapon(game,hero,'EQ116')||W.starterCounterWeapon(game,hero))postDamageStrike=strike;
 try{
  if(ballista)firePhaseArcaneBallista1061(game,hero,target,frame,rule.label);
  else if(lanceActivation)fireReactionReach1061(game,defender,hero,rule.label);
  else if(glaiveRiposte){
   const exposed=S.has(defender,'Exposed');
   const damage=incoming(defender,0,frame);
   if(exposed)consumeExposed(defender);
   log(`Riposte: Lucien’s Glaive of the Eclipse deals ${damage} damage to ${defender.name}.`);
   if(defender.hp<=0){
    window.recordKill32521?.(hero,defender,rule.label);
    target.t.enemies=target.t.enemies.filter(figure=>figure!==defender);
    window.q001AfterEnemyDefeat?.();
    window.checkQ003Objective?.();
   }
  }else if(rule.direct){
   let secondary;
   const damage=incoming(en,2,{attackerId:hero,attackerKind:'hero',isAttack:false,weaponAttack:false,damageType:'Lightning',
    equipmentCard1061:card.id,arcLightningCardUid1061:card.uid,authoritativePhaseArc1061:phaseWand},undefined,
    !bound&&wand?effect=>{secondary=effect}:undefined);
   if(secondary){
    await settleLocalPhaseLightning1061(secondary);
    if(G()!==game)return;
    if(secondary.defeated)queueDefeatedEnemyObjectives1061(game,en);
   }
   log(`Static Reprisal: ${en.name} suffers ${damage} Lightning damage.`);
   if(en.hp<=0){
    if(!bound)creditKill3259(hero,en,rule.label);
    target.t.enemies=target.t.enemies.filter(figure=>figure!==en);
    window.q001AfterEnemyDefeat?.();
   }
  }else window.extraBasicAttackAgainst(hero,{en,t:target.t,dist:0},rule.label);
 }finally{postDamageStrike=null}
 if(bound){
  const result=await request('settle',{strike:strike.receipt,...(phaseWand?{arcLightningRoutes1061:routes}:{}),
   ...(stormcleaverCounter1061?{stormcleaverRoutes1061:routes}:{})});
  if(ballista&&result.arcaneBallistaCopy!==ballista.copy)throw Error('Riposte must settle the approved Arcane Ballista Attack.');
  if(lanceActivation&&G()===game){
   const proof=result[lanceField],hit=strike.lanceHit;
   if(!hit||proof?.activationToken!==lanceActivation.id||proof.enemyId!==hit.enemyId||
      proof.hpAfter!==strike.enemy.hp||proof.primaryDamage!==hit.result.actual)
    throw Error(`${rule.label} must settle the approved Dragon Lance Attack.`);
   if(result.dragonLanceSkewer1061)window.ascDragonLanceSkewerRuntime1061.applyEnemyActivation(game,hero,hit,result.dragonLanceSkewer1061);
  }
  if((rule.direct||steelBasicCounter)&&G()===game)applyPhaseSundering1061(game,strike.enemy,result);
  if(phaseWand)applyPhaseArcLightning1061(game,en,hero,strike.receipt?.afterDamage,result,card);
  if(strike.receipt)applyPhaseDragonfire(game,strike.enemy,result.dragonfire,strike.receipt,{vampiricLongsword:!strike.vampiric});
  rememberPhaseStrikeDamage1061(game,strike.enemy,result);
  if(glaiveRiposte&&G()===game){
   const proof=result.glaiveRiposte1061,primary=strike.glaiveHit;
   if(!primary||proof?.activationToken!==glaiveRiposte.activation.id||proof.copyId!==glaiveRiposte.copyId||
      proof.enemyId!==primary.enemyId||proof.hpAfter!==primary.hpAfter||proof.primaryDamage!==primary.primaryDamage)
    throw Error('Riposte must settle the approved Glaive of the Eclipse Attack.');
   const sweep=result.glaiveSweepingArc1061;
   if(sweep)applyRiposteGlaiveSweep1061(game,proof,sweep.enemyId,sweep);
  }
  if(strike.vampiric)applyPhaseVampiricCounter(game,hero,en,strike.receipt,result.vampiricCounter);
  await applyPhaseMaulChoice1061(game,hero,sourceUid,result);
  applyPhaseDivineResolve1061(game,hero,strike.enemy,result.divineResolve);
 }else if(lanceActivation&&strike.lanceHit?.result.defeated)await window.ascDragonLanceSkewerRuntime1061.chooseEnemyActivation(
  game,hero,lanceActivation.id,()=>G()===game&&openActivations.has(en)&&enemyTurns.includes(lanceActivation));
 else if(glaiveRiposte&&strike.glaiveHit)await chooseRiposteGlaiveSweep1061(game,en,strike.glaiveHit,glaiveRiposte);
 else if(maul)await chooseLocalPhaseMaul1061(game,hero);
}
async function dragonfireOverwatch(en,p,card,route){
 const game=G(),phaseTxnId=equipmentPhaseId();
 const recorded=enemyEntryRoutes1074.get(en),entryRoute=Array.isArray(route)?route:recorded&&recorded.token===phaseTxnId?recorded.keys:null;
 const gear=window.ascEnemyHeroAttack1074,heavy=gear?.reloadableCrossbow(game,'Rowan','EQ054');
 const ballista=gear?.arcaneBallistaCopy(game,'Rowan');
 const channel=S.wearWeapon(game,'Rowan','EQ116');
 const robes=game.equipped?.Rowan?.Armor==='EQ136';
 const starter=W.starterCounterWeapon(game,'Rowan');
 if(starter&&W.key(S.position(game,'Rowan'))!==W.find(game,en)?.key)return true;
 const unit=S.body(game,'Rowan'),actions=Number(unit?.actions||0),cost=Number(card?.cost||1);
 if((heavy||ballista||starter)&&(heavy&&gear.crossbowUnloaded(game,'Rowan')||ballista&&gear.arcaneBallistaExhausted(game,'Rowan')||
    actions-Number(unit?.attackOnlyActions||0)<cost||S.actionError(unit,{duringTurn:false})||S.isConcealed(en)))return true;
 if(ballista&&!gear.arcaneBallistaOverwatch(game,'Rowan',{tileKey:W.find(game,en)?.key,card}))return true;
 if(!online()||!phaseTxnId||!card?.uid||!en.roomEnemyId3301||!entryRoute||
    !heavy&&!ballista&&!channel&&!robes&&!starter&&!W.dragonfireAvailable(game,'Rowan')||actions<cost)return Boolean((heavy||ballista||robes||starter)&&boundObjectiveRoom());
 const request=(stage,detail={})=>{
  const id=crypto.randomUUID(),result=new Promise((resolve,reject)=>choiceWaiters.set(id,{resolve,reject}));
  mpSend('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId,sourceUid:en.roomEnemyId3301,targetId:'Rowan',
   sourceHash1074:C.source.sha256,dragonfireOverwatchStage:stage,cardUid:card.uid,route:entryRoute,...detail});
  return result;
 };
 const offer=await request('offer');
 if(offer.unavailable)return Boolean(heavy||ballista||robes||starter);
 if(offer.optionId!=='overwatch'||G()!==game||en.hp<=0)return true;
 if(!window.spendExtraReaction('Rowan',card)){
  if(heavy)throw Error('The approved Heavy Crossbow Overwatch needs its saved Action.');
  if(ballista)throw Error('The approved Arcane Ballista Overwatch needs its saved Action.');
  return true;
 }
 const strike={enemy:en,receipt:null,card,starter},position=window.heroPos('Rowan');
 overwatchStrike=strike;
 try{
  const dist=window.graphDistance(position.x,position.y,p.x,p.y);
  window.extraBasicAttackAgainst('Rowan',{en,t:p.t,dist},'Overwatch',card.uid);
 }finally{overwatchStrike=null}
 if(strike.receipt){
  const result=await request('settle',{strike:strike.receipt});
  if(heavy&&(result.heavyCrossbowCopy!==heavy.copy||!gear.crossbowUnloaded(game,'Rowan')))
   throw Error('Overwatch must unload Rowan’s approved Heavy Crossbow.');
  if(ballista&&(result.arcaneBallistaCopy!==ballista||!gear.arcaneBallistaExhausted(game,'Rowan')))
   throw Error('Overwatch must exhaust Rowan’s approved Arcane Ballista.');
  applyPhaseDragonfire(game,strike.enemy,result.dragonfire,strike.receipt);
  rememberPhaseStrikeDamage1061(game,strike.enemy,result);
 }else if(heavy||ballista||channel||robes||starter){
  throw Error('The approved Overwatch needs its Attack receipt.');
 }
 return true;
}
async function roomChoice(effect,choices){
 const id=crypto.randomUUID(),wait=new Promise((resolve,reject)=>choiceWaiters.set(id,{resolve,reject,sourceId:effect.sourceId,effectId:effect.id,scope:W.scope(G())}));
 if(G().phase==='Hero Phase'&&!immediateWorker&&!canonicalEnemyChoice(effect.sourceId)){window.ascCombat33621?.flush('before-enemy-choice');mpSend('STATE',serializableGameState())}
 const request={id,sourceUid:effect.sourceUid,ability:effect.ability,targetId:effect.targetId,sourceHash1074:C.source.sha256};
 if(effect.sourceId!=='Q054')Object.assign(request,{prompt:effect.prompt,options:choices.map(o=>({id:o.id,label:o.label,requiresCard:o.effects.some(x=>x.type==='discard')})),hand:cardHand(effect.targetId).map(c=>({uid:c.uid,id:c.id,name:c.name}))});
 mpSend('ENEMY_CHOICE_REQUEST1074',request);
 return wait;
}

function scheduleDrain(){if(!pending.length||draining||attackDepth)return;queueMicrotask(()=>{drain().catch(error=>{console.error(error);log('Enemy effect resolution stopped: '+error.message)})})}
function retainBasicAttackFrame1061(resolve){
 const game=G(),frame=heroAttack;
 return (...args)=>{
  if(G()!==game)return;
  const prior=heroAttack;
  heroAttack=frame;attackDepth++;
  try{return resolve(...args)}finally{attackDepth--;heroAttack=prior}
 };
}
function captureBasicAttackEffects1061(resolve,followUp){
 const before=new Set(pending);
 try{return resolve()}finally{
  const own=new Set(pending.filter(effect=>!before.has(effect)));
  followUp.discardBasicEffects=()=>{
   for(let index=pending.length-1;index>=0;index--)if(own.has(pending[index]))pending.splice(index,1);
  };
 }
}
function redirect(en,frame,announce=true){
 if(!en||!handles(en)||!frame.isAttack)return en;
 if(S.isConcealed(en)&&!flameWaveAreaFrames1061.has(frame)&&!frame.corpseExplosionArea1061&&!frame.graveBurstArea1061&&!frame.rainOfArrowsTarget1061&&
    !frame.longbowVolleyTarget1061&&!frame.arrowStormTarget1061&&!infernoAreaFrames1061.has(frame)){
  if(announce)log(en.name+' is Hidden and cannot be targeted.');
  return null;
 }
 const r=A.redirectTarget(context(en),frame),guard=r.redirectUid&&W.find(G(),r.redirectUid)?.en;
 if(guard){
  if(announce)log(guard.name+' intercepts the Attack using Shield the Chieftain.');
  return guard;
 }
 return en;
}
const frameMordrenSpell1061=new WeakMap();
function etchingCardKey(hero,card){return card?.uid?JSON.stringify([hero,card.uid]):null}
let realityPlay1061=null;
const realityUtilities1061=new WeakMap();
function realityEchoCard1061(hero,card){
 const game=G(),state=game?.runicMasterReality1061,echo=state?.echoes?.[card?.uid];
 if(!online()||hero!=='Vaelis'||mpRole!==hero||state?.round!==game?.round||!echo||echo.used||
    !card._free3360||card.id!==echo.cardId)return null;
 return {cardUid:echo.uid,cardId:echo.cardId,sourceUid:echo.sourceUid};
}
function realityUtilityClaim1061(hero,zones){
 const claim=hero==='Vaelis'&&realityUtilities1061.get(G());
 return claim&&!zones?.hand?.some(card=>card.uid===claim.cardUid)?claim:null;
}
let timeStopPlay1061=null;
let timeStopRequest1061=false;
const timeStopUtilities1061=new WeakMap();
function timeStopOfferFor1061(hero){
 const game=G(),offer=game?.runicTimeStopOffer1061;
 return online()&&hero==='Vaelis'&&mpRole===hero&&game?.phase==='Hero Phase'&&offer?.round===game.round?offer:null;
}
let entryCardChoice1061=null;
function beginEntryCardChoice1061(game,hero,card){
 if(entryCardChoice1061||!game||!card?.uid||!window.ascGameChoice)return null;
 const round=game.round,scope=W.scope(game),origin=W.key(S.position(game,hero)),turn=S.activationToken(game,hero);
 const mode=mpMode,room=mpRoom,remote=boundObjectiveRoom();
 const body=S.body(game,hero),actions=body?.actions,attackOnly=body?.attackOnlyActions;
 const current=()=>{
  const owner=S.body(game,hero);
  return G()===game&&game.phase==='Hero Phase'&&game.round===round&&W.scope(game)===scope&&!game.campaign?.downtime&&!game.campaign?.campaignEnded&&
   controlledHero()===hero&&mpMode===mode&&mpRoom===room&&!game.passedHeroes32521?.[hero]&&num(owner?.hp)>0&&!S.actionError(owner)&&
   owner.actions===actions&&owner.attackOnlyActions===attackOnly&&W.key(S.position(game,hero))===origin&&S.activationToken(game,hero)===turn&&
   !window.busy()&&cardHand(hero).some(held=>held.uid===card.uid&&held.id===card.id)&&
   (!remote||online()&&mpJoinReady&&window.ascRoomTurn33618?.canTakeNormalAction(hero)===true);
 };
 if(!current())return null;
 const controller=new AbortController();
 entryCardChoice1061=controller;
 const monitor=setInterval(()=>{if(!current())controller.abort()},100);
 return {current,signal:controller.signal,release(){
  clearInterval(monitor);controller.abort();
  if(entryCardChoice1061===controller)entryCardChoice1061=null;
 }};
}
async function playArcaneWard1061(card){
 const rules=window.ascArcaneWard1061,game=G(),hero=rules.hero;
 const inquiry=beginEntryCardChoice1061(game,hero,card);
 if(!inquiry)return false;
 try{
  const locations=rules.locations(game);
  if(!locations.length)return false;
  const tiles=new Map(locations.map(({key})=>[key,game.tiles[key]]));
  const offer=timeStopOfferFor1061(hero);
  const free=offer?{offerId:offer.id,cardId:card.id,cardUid:card.uid}:null;
  // The solo Time Stop wrapper lends this exact card before its synchronous caller returns.
  const localTimeStop=!boundObjectiveRoom()&&window.isTimeStopFreeCard32525?.(card)===true;
  const timeStop=localTimeStop?game.timeStop32525:null;
  const cost=free||localTimeStop?0:rules.actionCost(game);
  const tileKey=await window.ascGameChoice.choose({title:'Arcane Ward',
   message:`Choose a revealed Location · ${cost} Action${cost===1?'':'s'}.`,
   options:locations.map(location=>({id:location.key,label:location.name})),signal:inquiry.signal});
  if(!tileKey||!inquiry.current()||!tiles.has(tileKey)||tiles.get(tileKey)!==game.tiles[tileKey]||
     !rules.locations(game).some(location=>location.key===tileKey)||timeStopOfferFor1061(hero)?.id!==offer?.id||
     localTimeStop&&(game.timeStop32525!==timeStop||timeStop?.round!==game.round)||
     !free&&!localTimeStop&&rules.actionCost(game)!==cost)return false;
  return await window.ascMechanics33621.command(rules.op,{tileKey,cardUid:card.uid,
   ...(free?{runicTimeStop1061:free}:{}),...(localTimeStop?{localTimeStop:true}:{})},hero);
 }finally{inquiry.release();render()}
}
function timeStopFreeCard1061(hero,card){
 return timeStopPlay1061?.game===G()&&timeStopPlay1061?.cardUid===card?.uid&&hero==='Vaelis'||
  card?.id==='H004-002'&&card.speed==='Action'&&!card._free3360&&!!timeStopOfferFor1061(hero)&&cardHand(hero).includes(card);
}
function timeStopUtilityClaim1061(hero,zones){
 const claim=hero==='Vaelis'&&timeStopUtilities1061.get(G());
 return claim&&timeStopOfferFor1061(hero)?.id===claim.offerId&&
  !zones?.hand?.some(card=>card.uid===claim.cardUid)&&zones?.discard?.some(card=>card.uid===claim.cardUid)?claim:null;
}
function runicCardCombatPending({submittingHunt=false}={}){
 return !submittingHunt&&window.ascHeroCardParity33611?.mastersHuntRoomPending(G())||
  realityPlay1061?.game===G()||timeStopPlay1061?.game===G()||
  arcaneMissileRoomPending1061()||channelCast1061?.game===G()||twinBladesPlay1061?.game===G()||duelistTempo1061?.game===G()||
  !!meteorShardGame1061&&meteorShardGame1061===G()||
  activeRunicCardPlays.size>0&&G()?.pendingEnemyEvents1074?.some(event=>event.attack?.etchedWeapon1061)===true;
}
function arcaneMissileEquipmentDiscount1061(game,hero,card,unit){
 if(window.archmageStaffDiscountAvailable32612?.(hero,card,unit))return {archmage:true};
 const encounter=game?.activeEncounter320?.token;
 const etched=online()&&globalThis.ascEquipmentInstances1061?.weaponEtchingDamage(game,hero,game?.equipped?.[hero]?.Weapon);
 if(!encounter||etched)return null;
 const staff=apprenticeCast(hero,card)?.encounter===encounter||
  !boundObjectiveRoom()&&window.apprenticeStaffDiscountAvailable32611?.(hero,card);
 const wand=S.wearWeapon(game,hero,'EQ074')&&unit.wandTimeEncounter32612!==encounter&&!etchedWandCastUsed(hero,encounter);
 return staff||wand?{encounter}:null;
}
function canDeferArcaneMissile1061(hero,card){
 if(hero!=='Vaelis'||card?.id!=='H004-002')return false;
 if(!boundObjectiveRoom())return true;
 const game=G(),unit=S.body(game,hero);
 if(!online()||card.speed!=='Action'||!unit?.hand?.some(held=>held.id===card.id&&held.uid===card.uid))return false;
 if(timeStopOfferFor1061(hero))return timeStopFreeCard1061(hero,card);
 if(realityEchoCard1061(hero,card)||archmageEchoFreeCard1061(hero,card))return true;
 const cost=window.extraCardActionCost32611?.(hero,card,unit);
 return cost===1||cost===0&&!!(runicVaelisParallel1061(hero,card)||arcaneMissileEquipmentDiscount1061(game,hero,card,unit));
}
function queueArcaneMissileChoice1061(hero,card,resolve){
 const choice=arcaneMissileChoice1061;
 if(choice?.game!==G()||choice.hero!==hero||choice.cardUid!==card?.uid||choice.resolve||typeof resolve!=='function')return false;
 if(choice.hosted){
  const play=arcaneMissilePlay1061;
  const primary=play?.game===choice.game&&play.cardUid===card.uid&&arcaneMissilePrimary1061(play);
  if(!primary)return false;
  claimArcaneMissile1061(play,primary);
 }
 choice.resolve=resolve;
 return true;
}
function arcaneMissilePrimary1061(play,enemyId){
 return (play.game.pendingEnemyEvents1074||[]).slice(play.firstEvent).find(event=>
  (!enemyId||event.enemyId===enemyId)&&event.attack?.isAttack===true&&
  event.attack.attackerId==='Vaelis'&&event.attack.equipmentCard1061==='H004-002');
}
function claimArcaneMissile1061(play,primary,secondary,sovereignty=false){
 primary.attack.arcaneMissileCardUid1061=play.cardUid;
 const claims=play.game.pendingWeaponAttack33621??={};
 if(play.timeStop){
  primary.attack.timeStopCardUid1061=play.cardUid;
  claims.runicTimeStop1061=play.timeStop;
 }else if(play.reality){
  primary.attack.runicEchoUid1061=play.cardUid;
  claims.runicRealityEcho1061=play.reality;
 }
 claims.arcaneMissile1061={cardUid:play.cardUid,
  ...(play.paid?{paid:true}:{}),
  ...(play.encounter?{encounter:play.encounter}:{}),
  ...(play.spellEchoId?{spellEchoId:play.spellEchoId}:{}),...(play.parallel?{parallel:play.parallel}:{}),
  primaryEventId:primary.attack.eventId,...(secondary?{secondaryEventId:secondary.attack.eventId}:{}),
  ...(sovereignty?{sovereignty:true}:{})};
}
function arcaneMissileDamage1061(hero,card,original,target,sovereignty=false){
 const game=G(),origin=sovereignty?W.arcaneMissileSovereignty(game,hero,card):W.arcaneMissileOrigin(game,hero);
 if(!origin||card?.id!=='H004-002'||original===target||!W.arcaneMissileTarget(game,origin,target))return null;
 const frame={attackerId:hero,attackerKind:'hero',isAttack:false,weaponAttack:false};
 const lens=arcaneLensMissile1061?.game===game&&arcaneLensMissile1061.card.uid===card.uid?
  {...arcaneLensMissile1061.card,missileFollowUp:true}:undefined;
 if(!boundObjectiveRoom()){
  const result=incoming(target,1,{...frame,arcaneLensCard1061:lens});
  if(result!=null&&sovereignty&&W.useArcaneMissileSovereignty(game,hero,card))
   log('Arcane Sovereignty: Arcane Missile treats its Arcane Location prerequisite as satisfied.');
  return result;
 }
 const play=arcaneMissilePlay1061;
 if(play?.game!==game||play.cardUid!==card.uid||!target.roomEnemyId3301||!original.roomEnemyId3301)return null;
 const events=game.pendingEnemyEvents1074||[];
 const primary=arcaneMissilePrimary1061(play,original.roomEnemyId3301);
 if(!primary)return null;
 const result=incoming(target,1,{...frame,arcaneMissileSecond1061:true,arcaneLensCard1061:lens});
 const secondary=events.at(-1);
 if(result===null||!secondary?.attack?.arcaneMissileSecond1061)return null;
 claimArcaneMissile1061(play,primary,secondary,sovereignty);
 return result;
}
function paidArcaneBoltLens1061(card,enemy){
 const game=G(),hero='Vaelis',body=S.body(game,hero),capture=basicWandCapture1061;
 if(game?.phase!=='Hero Phase'||controlledHero()!==hero||!body||!W.wearsArcaneLens1061(game,hero)||
    !card?.uid||Number(body?.actions)<1||S.actionError(body))return null;
 const held=body.hand?.find(copy=>copy.id==='H004-001'&&copy.uid===card.uid);
 if(!held||held.speed!=='Action'||held.category!=='Attack'||held.cost!==1||held._free3360||
    window.extraCardActionCost32611?.(hero,held,body)!==1)return null;
 if(boundObjectiveRoom()&&(capture?.game!==game||capture.hero!==hero||
    capture.followUp.kind!=='wand-of-curses-card'||capture.followUp.card!==held||
    capture.followUp.target!==enemy||!capture.followUp.namedArcaneBolt))return null;
 return {id:held.id,uid:held.uid};
}
function renderTimeStop1061(){
 const parent=document.querySelector('#extraDeckPanel');
 if(!parent)return;
 let panel=parent.querySelector('#runicTimeStopOffer1061');
 const offer=timeStopOfferFor1061(controlledHero());
 if(!offer){panel?.remove();return}
 if(!panel){panel=document.createElement('section');panel.id='runicTimeStopOffer1061';parent.prepend(panel)}
 if(panel.dataset.offer===offer.id)return;
 panel.dataset.offer=offer.id;
 const title=document.createElement('p');title.textContent='Time Stop · Play one additional Hero card for 0 Actions';
 panel.append(title);
 for(const card of cardHand('Vaelis').filter(card=>/^H004-\d{3}$/.test(card.id)&&card.id!=='H004-020'&&!card._free3360&&card.speed==='Action')){
  const button=document.createElement('button');button.type='button';button.dataset.timeStopCard=card.id;button.textContent=card.name;
  button.onclick=()=>{
   if(card.id==='H004-002'){
    if(timeStopOfferFor1061(controlledHero())?.id!==offer.id)return;
    const held=cardHand('Vaelis').find(row=>row.id===card.id&&row.uid===card.uid);
    return held&&window.ascPlayTargetedHandAttack(held);
   }
   return card.id==='H004-012'&&window.ascHealingSummonsRules33627?.timeStopArcaneIntellect1061(G(),card)?
    window.ascHealingSummons33627.playArcaneIntellect1061(card,window.playExtraCard):window.playExtraCard(card);
  };
  panel.append(button);
 }
 const decline=document.createElement('button');decline.type='button';decline.dataset.timeStopDecline='true';decline.textContent='Decline';
 decline.onclick=()=>window.ascMechanics33621.command('RUNIC_TIME_STOP_DECLINE_1061',{offerId:offer.id},'Vaelis');
 panel.append(decline);
}
async function playArchmageEcho1061(hero,offerId,cardUid){
 const game=G(),rules=window.ascArchmageSpellEcho1061;
 const card=cardHand(hero).find(held=>held.uid===cardUid),offer=rules.choice(game,hero,offerId,card);
 if(archmageEchoPlay1061||!offer)return false;
 archmageEchoPlay1061={game,hero,cardUid:card.uid,offer,room:mpRoom,scope:W.scope(game)};
 try{
  const result=hero==='Vaelis'?await window.ascPlayTargetedHandAttack(card):window.playExtraCard(card);
  if(!boundObjectiveRoom()&&G()===game&&!cardHand(hero).some(held=>held.uid===card.uid)&&
     rules.spend(game,offer,card,{settledLocal:true})){
   log(`Archmage's Staff — Spell Echo: ${card.name} resolves for 0 Actions.`);
   render();mpScheduleState();
  }
  return result;
 }finally{archmageEchoPlay1061=null}
}
function renderArchmageEcho1061(){
 const parent=document.querySelector('#extraDeckPanel'),game=G(),hero=controlledHero(),rules=window.ascArchmageSpellEcho1061;
 if(!parent||!game||!rules)return;
 let panel=parent.querySelector('#archmageSpellEchoOffer1061');
 const offer=rules.offer(game,hero);
 if(!offer){panel?.remove();return}
 if(!panel){panel=document.createElement('section');panel.id='archmageSpellEchoOffer1061';parent.prepend(panel)}
 const disabled=!!busy({forVaelisSpellEcho1061:true});
 if(panel.dataset.offer===offer.id){for(const button of panel.querySelectorAll('button'))button.disabled=disabled;return}
 panel.dataset.offer=offer.id;panel.replaceChildren();
 const title=document.createElement('p');title.textContent='Spell Echo · Play one additional Arcane card for 0 Actions';
 panel.append(title);
 const cards=rules.cards(game,hero);
 for(const card of cards){
  const copies=hero==='Vaelis'?cards.filter(held=>held.name===card.name):[];
  const label=copies.length>1?`${card.name} · Copy ${copies.indexOf(card)+1}`:card.name;
  const button=document.createElement('button');button.type='button';button.textContent=`${label} · 0 Actions`;
  button.disabled=disabled;
  button.onclick=()=>playArchmageEcho1061(hero,offer.id,card.uid);panel.append(button);
 }
 const decline=document.createElement('button');decline.type='button';decline.textContent='Decline Spell Echo';
 decline.disabled=disabled;
 decline.onclick=()=>{
  if(boundObjectiveRoom())return window.ascMechanics33621.command(rules.declineOp,{offerId:offer.id},hero);
  if(!rules.decline(G(),hero,offer.id).error){render();mpScheduleState()}
 };
 panel.append(decline);
}
function etchedWandCastUsed(hero,token){
 return G()?.enemyRules1074?.runicWandCasts1061?.[hero]?.encounter===token;
}
function etchedWandCast(hero,card){
 const game=G(),unit=S.body(game,hero),rune=globalThis.ascEquipmentInstances1061;
 const token=game?.activeEncounter320?.token;
 if(game?.phase!=='Hero Phase'||!online()||typeof token!=='string'||!token||card?.speed!=='Action'||
    !rune?.weaponEtchingDamage(game,hero,'EQ074')||!(/\bArcane\b/i.test(card.traits||''))||
    !(/\bSpell\b/i.test(card.traits||''))||(globalThis.isTimeStopFreeCard32525?.(card)||timeStopFreeCard1061(hero,card)||realityEchoCard1061(hero,card))||
    unit?.wandTimeEncounter32612===token||etchedWandCastUsed(hero,token))return null;
 return {cardId:card.id,cardUid:card.uid,encounter:token};
}
function runicCardCastClaim(kind,hero,zones){
 const game=G();
 const active=[...activeRunicCasts.values()].find(row=>row.game===game&&row.hero===hero)?.claims;
 const claim=active?.[kind]||savedRunicCasts.get(game)?.[hero]?.[kind];
 if(!claim||zones?.hand?.some(card=>card.uid===claim.cardUid)||
    !zones?.discard?.some(card=>card.id===claim.cardId&&card.uid===claim.cardUid))return null;
 return claim;
}
function etchedWandCastClaim(hero,zones){return runicCardCastClaim('wand',hero,zones)}
function apprenticeCastClaim(hero,zones){return runicCardCastClaim('staff',hero,zones)}
function apprenticeQuickCastClaim(hero,zones){return runicCardCastClaim('quickCast',hero,zones)}
function spellweaverCastClaim(hero,zones){return runicCardCastClaim('spellweaver',hero,zones)}
function apprenticeCastUsed(hero,token){
 return G()?.enemyRules1074?.runicApprenticeCasts1061?.[hero]?.encounter===token;
}
function apprenticeCast(hero,card){
 const game=G(),token=globalThis.apprenticeStaffEncounterKey32611?.();
 if(!online()||game?.phase!=='Hero Phase'||typeof token!=='string'||!token||
    !/\bArcane\b/i.test(card?.traits||'')||(globalThis.isTimeStopFreeCard32525?.(card)||timeStopFreeCard1061(hero,card)||realityEchoCard1061(hero,card))||
    !S.wearWeapon(game,hero,'EQ061')||
    !globalThis.apprenticeStaffDiscountAvailable32611?.(hero,card)||apprenticeCastUsed(hero,token))return null;
 return {cardId:card.id,cardUid:card.uid,encounter:token};
}
function spellweaverCastUsed(hero,round){
 return hero==='Vaelis'&&Number(G()?.enemyRules1074?.runicSpellweaver1061?.round)===Number(round);
}
function spellweaverCast(hero,card,staff){
 const game=G(),unit=S.body(game,hero);
 if(hero!=='Vaelis'||!online()||game?.phase!=='Hero Phase'||card?.speed!=='Action'||
    !/\bSpell\b/i.test(card.traits||'')||unit?.playedSpellRound===game.round||spellweaverCastUsed(hero,game.round)||
    (globalThis.isTimeStopFreeCard32525?.(card)||timeStopFreeCard1061(hero,card)||realityEchoCard1061(hero,card))||
    !staff&&globalThis.apprenticeStaffDiscountAvailable32611?.(hero,card))return null;
 return {cardId:card.id,cardUid:card.uid,round:game.round};
}
function runicVaelisSpell1061(hero,card){
 const game=G();
 if(hero!=='Vaelis'||!online()||game?.phase!=='Hero Phase'||Number(game.levels?.[hero]||1)<7||
    card?.speed!=='Action'||typeof card.uid!=='string'||card._free3360||!/^H004-\d{3}$/.test(card.id)||!/\bSpell\b/i.test(card.traits||''))return null;
 return {cardId:card.id,cardUid:card.uid,round:game.round};
}
function runicVaelisProgression1061(hero,card){
 const claim=runicVaelisSpell1061(hero,card);
 if(!claim)return undefined;
 const game=G(),store=game.enemyRules1074,progress=store?.runicVaelisSpells1061,first=store?.runicSpellweaver1061;
 const resolved=progress?.round===game.round?progress.resolved:first?.round===game.round?[first]:null;
 if(!Array.isArray(resolved))return undefined;
 const previous=resolved.length;
 if((previous!==1&&(previous!==2||Number(game.levels[hero])<9))||resolved.some(row=>row.cardUid===card.uid))return false;
 return {...claim,previous};
}
function runicVaelisParallel1061(hero,card){
 const claim=runicVaelisSpell1061(hero,card),game=G();
 if(!claim||Number(game.levels[hero])<14)return undefined;
 const store=game.enemyRules1074,progress=store?.runicVaelisSpells1061,innate=store?.runicSpellweaver1061;
 const first=progress?.round===claim.round?progress.resolved[0]:innate?.round===claim.round?innate:null;
 if(!first||first.cardId===card.id||progress?.round===claim.round&&progress.parallel)return false;
 return {...claim,firstCardId:first.cardId,firstCardUid:first.cardUid};
}
function runicVaelisSpellClaim1061(hero,zones){
 const claim=runicCardCastClaim('vaelis',hero,zones);
 if(!claim)return null;
 const received=G()?.enemyRules1074?.runicVaelisSpells1061;
 if(received?.round===claim.round&&received.resolved?.some(card=>card.cardUid===claim.cardUid))return null;
 if(!window.ascRoomTurn33618?.commitSpent(hero,'runic-vaelis-spell-payment:'+claim.cardUid))return null;
 return claim;
}
function unverifiedEtchingCardCost(hero,card,{spellweaver=false,staff=false,progression=false,parallel=false}={}){
 const game=G();
 if(!card||!online()||game?.phase!=='Hero Phase')return false;
 if(globalThis.isTimeStopFreeCard32525?.(card))return true;
 if(globalThis.ascHeroCardParity33611?.mastersHuntProof?.(hero)===card.uid)return false;
 const unit=S.body(game,hero),base=Number(card.cost);
 const discount=spellweaver?1:Math.max(0,Number(unit?.nextCardDiscount)||0);
 let expected=parallel&&base<=1?0:Math.max(0,Math.max(1,base-discount-Number(parallel))-Number(staff));
 if(progression&&expected>0)expected=Math.max(1,expected-1);
 const actual=globalThis.extraCardActionCost32611?.(hero,{...card},unit);
 // Legacy Action discounts may still resolve their card. Only a known room payment can attest its etching.
 return Number.isFinite(actual)&&actual<expected;
}
function printedHeroAttackCard(hero,card,label){
 const heroId={Aldric:'H001',Lyra:'H002',Seraphine:'H006'}[hero];
 const rows=typeof WORKBOOK_DATABASE!=='undefined'?WORKBOOK_DATABASE['Hero Deck Cards']||[]:[];
 const name=typeof label==='string'?label.replace(/ second Attack$/,''):null;
 return rows.find(row=>card?.id?row['Card ID']===card.id:name&&row['Card ID']?.startsWith(heroId+'-')&&row.Name===name);
}
function fireExplosiveBolt(){
 const game=G(),hero=controlledHero(),crossbow=globalThis.ascEnemyHeroAttack1074;
 if(!crossbow?.crossbowCopy(game,hero)||boundObjectiveRoom()&&!online()||window.busy?.())return false;
 if(crossbow.crossbowUnloaded(game,hero)){log(crossbow.crossbowError);return false}
 return window.withBasicAttackTarget(hero,()=>{
  const previous=explosiveBoltAttempt;
  explosiveBoltAttempt={game,hero};
  try{return window.attack()}finally{explosiveBoltAttempt=previous}
 });
}
function explosiveBoltTargetAllowed(h,target){
 if(explosiveBoltAttempt?.game!==G()||explosiveBoltAttempt.hero!==h)return true;
 const location=W.find(G(),target?.en);
 const plan=globalThis.ascEnemyHeroAttack1074.explosiveBoltPlan(G(),h,{tileKey:location?.key,enemy:target?.en});
 if(plan&&(!boundObjectiveRoom()||online()&&mpJoinReady&&target.en.roomEnemyId3301)){
  if(heroAttack?.attackerId===h)heroAttack.targetUid=W.uid(G(),target.en);
  return true;
 }
 log('Choose a living Enemy in range of the Explosive Crossbow.');
 return false;
}
function weaponCard(hero,card,label){
 if(['BASIC','BASIC-EQ'].includes(card?.id)||['Basic Attack','Heroic Charge — Aldric basic Attack','Brace counterattack','Uncanny Reflexes counterattack'].includes(label))return true;
 const printed=printedHeroAttackCard(hero,card,label);
 if(!printed&&!card?.traits&&!card?.rules)return undefined;
 const traits=String(printed?.Traits||card?.traits||'').split(';').map(trait=>trait.trim());
 if(traits.some(trait=>['Spell','Shield','Bow','Monk'].includes(trait)))return false;
 return traits.includes('Martial')||/\bmake (?:a |one |1 )?(?:basic|weapon) attacks?\b/i.test(printed?.['Rules Text']||card?.rules||'');
}
function attackBannerBonus(hero){
 if(heroAttack?.attackerId!==hero)return 0;
 if(!bannerAttackValues.has(heroAttack))bannerAttackValues.set(heroAttack,W.bannerAttackBonus(G(),hero));
 return bannerAttackValues.get(heroAttack);
}
const shamanicTotemAttackValues=new WeakMap(),wargHunterFrames=new WeakMap();
function shamanicTotemPenalty(hero){
 if(heroAttack?.attackerId!==hero||!heroAttack.isAttack)return 0;
 if(!shamanicTotemAttackValues.has(heroAttack))
  shamanicTotemAttackValues.set(heroAttack,Number(!!window.ascEncounterEffects1070?.shamanicTotemAttack?.(G())?.length));
 return shamanicTotemAttackValues.get(heroAttack);
}
function wrapAttack(name,identify){
 const before=window[name];if(typeof before!=='function')return;
 window[name]=function(...args){
  ensure();
  if(activeGrant&&!activeGrant.coordinated&&!activeGrant.heroicCharge&&online()&&!attackDepth){ascRoomTurn33618.commitSpent(activeGrant.byHero,'granted-attack-card-payment');mpScheduleState()}
  const info=identify(args);if(!info)return before.apply(this,args);
  if(W.wargHunterAttackBlocked(G(),info.hero)){log(W.wargHunterSlowReload);return false}
  const gear=globalThis.ascEnemyHeroAttack1074;
  if(gear?.crossbowUnloaded(G(),info.hero)&&(name==='attack'||gear.crossbowCard(G(),info.hero,info.card)||
    info.weaponAttack===true||['BASIC','BASIC-EQ'].includes(info.card?.id)||weaponCard(info.hero,info.card,info.label)===true&&!info.card)){
   log(gear.reloadError(G(),info.hero));return false;
  }
  const prior=heroAttack,printed=printedHeroAttackCard(info.hero,info.card,info.label);
  const slots=G()?.equipped?.[info.hero];
  const trackedWeapon=['EQ006','EQ008','EQ010','EQ033'].includes(slots?.Weapon);
  const trackedStarterCard=slots?.Armor==='EQ136'||slots?.Accessory?.includes('EQ139');
  const printedId=printed?.['Card ID']??info.card?.id;
  const trackedEquipmentCard=trackedWeapon||trackedStarterCard||gear?.arcaneBallistaCopy(G(),info.hero);
  const held=trackedEquipmentCard&&printedId?cardHand(info.hero).filter(card=>card.id===printedId):[];
  const cardUid=info.card?.uid||(held.length===1?held[0].uid:null)||
   (printedId===prior?.equipmentCard1061?prior?.equipmentCardUid1061:null);
  const primaryWeapon=G()?.equipped?.[info.hero]?.Weapon;
  const executionerBasic=name==='attack'&&!activeGrant&&W.executionerAxe(G(),info.hero)?crypto.randomUUID():undefined;
  const wearsLance=S.wearWeapon(G(),info.hero,'EQ033');
  const lanceBasic=name==='attack'&&!activeGrant&&wearsLance?crypto.randomUUID():undefined;
  const inheritedLanceBasic=prior?.attackerId===info.hero&&(!printedId||printedId==='BASIC')?prior.dragonLanceBasic1061:undefined;
  const basicAttack=name==='attack'||info.owlbearBasic1061===true||info.card?.id==='BASIC'||info.label==='Basic Attack'||
   !printedId&&heroicChargeBasicActor===info.hero;
  const lanceCard=wearsLance&&!activeGrant&&printedId?.startsWith('H')&&cardUid&&weaponCard(info.hero,info.card,info.label)===true?
   {cardId:printedId,cardUid}:undefined;
  const lanceGrant=wearsLance&&activeGrant&&(basicAttack||info.weaponAttack===true);
  const lanceAttack=lanceBasic||inheritedLanceBasic||lanceCard||lanceGrant;
  const stormcleaverCounter=info.card?.id==='BASIC'&&ownsStormcleaverCounter1061(info.hero,info.enemy)&&
   S.wearWeapon(G(),info.hero,'EQ018');
  const inheritBallista=!printedId&&prior?.attackerId===info.hero&&prior.arcaneBallista1061&&!prior.arcaneBallista1061.cardUid;
  const mastersHunt=globalThis.ascHeroCardParity33611?.mastersHuntProof?.(info.hero);
  const ballistaTarget=info.enemy?W.find(G(),info.enemy)?.key:W.key(S.position(G(),info.hero));
  const twin=printedId==='H002-004'&&twinBladesPlay1061?.game===G()?twinBladesPlay1061.claim:null;
  const overwatchUid=info.card?.overwatchUid1061;
  const overwatch=overwatchUid&&S.body(G(),info.hero)?.discard?.find(row=>row.uid===overwatchUid);
  const uncannyBallista=info.label==='Uncanny Reflexes counterattack'?uncannyStrike?.arcaneBallista:null;
  const coordinated=activeGrant?.coordinated===true&&activeGrant.cardId===Coordinated.cardId;
  const charged=activeGrant?.heroicCharge===true&&activeGrant.cardId===Charge.cardId;
  const ballista=(!activeGrant||coordinated||charged)&&(uncannyBallista||(overwatchUid?gear?.arcaneBallistaOverwatch(G(),info.hero,{tileKey:ballistaTarget,card:overwatch}):
   G()?.phase==='Hero Phase'&&gear?.arcaneBallistaPlan(G(),info.hero,{
    basic:basicAttack||!!twin||!!inheritBallista||(!printedId&&info.weaponAttack===true),
    card:info.card?.uid?info.card:held.length===1?held[0]:null,tileKey:ballistaTarget,
   })));
  if(ballista&&gear.arcaneBallistaExhausted(G(),info.hero)){log(gear.arcaneBallistaError);return false}
  const wandBasic=['EQ070','EQ122'].includes(primaryWeapon)&&S.wearWeapon(G(),info.hero,primaryWeapon)&&
   basicAttack;
  const bowCapture=basicWandCapture1061;
  const stormBowBasic1061=name==='attack'&&!activeGrant&&bowCapture?.game===G()&&bowCapture.hero===info.hero?
   bowCapture.stormBowBasic1061:undefined;
  const stormBowCard1061=name==='runtimeHeroAttackEnemy'&&!activeGrant&&W.stormBowPaidCard1061(printedId)&&
   bowCapture?.game===G()&&bowCapture.hero===info.hero&&bowCapture.followUp.card?.id===printedId&&
   bowCapture.stormBowCard1061?.cardUid===cardUid?bowCapture.stormBowCard1061:undefined;
  const bladeBasic=name==='attack'&&!activeGrant&&W.ascendantStrikeWeapon(G(),info.hero);
  const glaiveBasic=name==='attack'&&!activeGrant&&info.equipmentBasic==='EQ035';
  const glaiveCard=name==='lyraAttackEnemy'&&!activeGrant&&
   window.ascBasicWeaponFollowUp1061?.holdsGlaiveCard1061(info.hero,info.card)?{cardId:printedId,cardUid}:null;
  const shadowBasic=(basicAttack||!printedId&&prior?.attackerId===info.hero&&prior.weaponId===primaryWeapon)&&
   gear?.basicDamageType(G(),info.hero)==='Shadow';
  const lightningCard=W.lightningHeroCard(info.card)||W.lightningHeroCard(printed);
  const piercingWeapon=primaryWeapon==='EQ053'||primaryWeapon==='EQ054'&&
   (info.weaponAttack===true||gear.crossbowCard(G(),info.hero,info.card)||['BASIC','BASIC-EQ'].includes(info.card?.id)||
    prior?.attackerId===info.hero&&prior.weaponId==='EQ054'||weaponCard(info.hero,info.card,info.label)===true&&!info.card);
  const frostLens=name==='runtimeHeroAttackEnemy'&&info.hero==='Vaelis'&&!activeGrant&&
   printedId==='H004-003'&&soloFrostNovaCast1061?.game===G()&&
   soloFrostNovaCast1061.cardUid===cardUid?{id:printedId,uid:cardUid}:null;
  const lensSource=printedId==='H004-002'&&arcaneLensMissile1061?.game===G()&&
   arcaneLensMissile1061.card.uid===cardUid?arcaneLensMissile1061.card:
   printedId==='H002-006'&&name==='lyraAttackEnemy'&&info.card?.uid&&
   cardHand(info.hero).some(held=>held.id===printedId&&held.uid===info.card.uid)?{id:printedId,uid:info.card.uid}:frostLens;
  const fightingSpearBasic=info.equipmentBasic==='EQ132'&&name==='attack'&&!activeGrant;
  const sniperBasic=info.owlbearBasic1061===true&&name==='attack'&&!activeGrant&&S.wearWeapon(G(),info.hero,'EQ056');
  const dragonkiller=info.equipmentBasic==='EQ059';
  const frame={...(prior||{}),attackerId:info.hero,isAttack:true,
   ...(lensSource?{arcaneLensCard1061:lensSource}:{}),
   ...(stormBowBasic1061?{stormBowBasic1061}:{}),
   ...(stormBowCard1061?printedId==='H005-001'?{stormBowHunterShot1061:stormBowCard1061}:{stormBowCard1061}:{}),
   ...(name==='attack'&&window.ascTwinfangFlurry1061?.copyId(G(),info.hero)&&!activeGrant?{twinfangBasic1061:true}:{}),
   ...(glaiveCard?{glaiveSweepingCard1061:glaiveCard}:{}),
   ...((wandBasic||stormBowBasic1061||stormBowCard1061||shadowBasic||bladeBasic||glaiveBasic||glaiveCard||stormcleaverCounter||lanceAttack||fightingSpearBasic||sniperBasic||piercingWeapon&&S.wearWeapon(G(),info.hero,primaryWeapon))?{weaponId:primaryWeapon}:{}),
   equipmentBasic1061:info.equipmentBasic,owlbearBasic1061:info.owlbearBasic1061===true,
   explosiveBoltIntent1061:name==='attack'&&explosiveBoltAttempt?.game===G()&&explosiveBoltAttempt.hero===info.hero,
   equipmentCard1061:printedId??(wandBasic||stormBowBasic1061||shadowBasic||bladeBasic||glaiveBasic||executionerBasic||lanceAttack||fightingSpearBasic?'BASIC':undefined),
   executionerBasic1061:executionerBasic||(!printedId||printedId==='BASIC'?prior?.executionerBasic1061:undefined),
   dragonLanceBasic1061:lanceBasic||inheritedLanceBasic,dragonLanceCard1061:lanceCard,
   ...(printedId==='H001-006'&&info.card?.uid===cardUid?{shieldChargeCardUid1061:cardUid}:{}),
   kindledFocus1061:kindledCast1061?.game===G()&&kindledCast1061.hero===info.hero&&kindledCast1061.cardId===printedId&&
    (!cardUid||cardUid===kindledCast1061.proof.cardUid)?kindledCast1061.proof:undefined,
   ...(['EQ070','EQ122'].includes(primaryWeapon)&&lightningCard&&cardUid?{arcLightningCardUid1061:cardUid}:{}),
   ...(glaiveCard||trackedWeapon||trackedStarterCard||stormBowCard1061||S.printedAttackStatus(printedId)?{equipmentCardUid1061:cardUid}:{}),
   consecrationClaim33627:info.hero==='Elara'&&globalThis.ascHealingSummonsRules33627?.isConsecratingAttack(printedId)&&info.card?.uid?{id:printedId,uid:info.card.uid}:undefined,
   ...(info.hero==='Garruk'&&printedId?.startsWith('H012-')&&cardUid?{relentlessFuryCard1061:cardUid}:{}),
   beganHidden:prior?.attackerId===info.hero?prior.beganHidden:S.has(S.body(G(),info.hero),'Hidden'),
   weaponAttack:glaiveBasic||!!glaiveCard||!!stormcleaverCounter||!!executionerBasic||!!lanceAttack||fightingSpearBasic||sniperBasic||
    !!prior?.executionerBasic1061&&(!printedId||printedId==='BASIC')||
    wandBasic||!!stormBowBasic1061||!!stormBowCard1061||shadowBasic||bladeBasic||(['Brace counterattack','Uncanny Reflexes counterattack'].includes(info.label)&&
    !!W.starterCounterWeapon(G(),info.hero))||(['EQ006','EQ008','EQ009','EQ010','EQ024'].includes(G()?.equipped?.[info.hero]?.Weapon)||W.steelDaggerEquipped(G(),info.hero)||
    W.vampiricLongsword(G(),info.hero)||globalThis.ascMaulOfTheMountain1061?.weapon(G(),info.hero))&&
    (info.weaponAttack??weaponCard(info.hero,info.card,info.label)??(prior?.attackerId===info.hero&&prior?.weaponAttack===true)),
   eventId:'HA1074-'+(++sequence),damageType:lightningCard||wandBasic?'Lightning':
    /\bFire\b/i.test(String(info.card?.traits||info.card?.keywords||''))?'Fire':shadowBasic?'Shadow':prior?.damageType||'Physical',
   ...(activeGrant?{grant:copy(activeGrant)}:{})};
  if(name==='runtimeHeroAttackEnemy'&&info.hero==='Vaelis'&&printedId==='H004-001'&&!activeGrant){
   const boltLens=paidArcaneBoltLens1061(info.card,info.enemy);
   if(boltLens)frame.arcaneLensCard1061=boltLens;
  }
  if(dragonkiller)Object.assign(frame,{weaponId:'EQ059',weaponAttack:true,equipmentCard1061:'BASIC',ranged:true,melee:false,damageType:'Piercing'});
  if(info.label==='Brace counterattack'&&W.steelBattleAxe(G(),info.hero))frame.weaponAttack=true;
  if(ballista){
   const paidCardUid=twin?.cardUid||ballista.cardUid;
   frame.weaponId='EQ058';frame.weaponAttack=true;frame.damageType='Force';
   frame.arcaneBallista1061=paidCardUid?{...ballista,cardUid:paidCardUid}:ballista;
   frame.equipmentCard1061=paidCardUid&&printedId?printedId:'BASIC';
   if(paidCardUid)frame.equipmentCardUid1061=paidCardUid;
  }
  if(mastersHunt)frame.mastersHunt1061=mastersHunt;
  const perfectForm=globalThis.ascHeroCardParity33611?.perfectFormAttackProof?.(info.hero,info.card);
  if(perfectForm)frame.perfectFormCard1061=perfectForm;
  else delete frame.perfectFormCard1061;
  if(online()&&name==='playCard'&&aldricDefeatCards1061.has(info.card?.id)&&info.card.uid){
   frame.aldricDefeat1061={cardId:info.card.id,cardUid:String(info.card.uid),resolutionId:crypto.randomUUID()};
  }
  if(name==='playCard'&&paidLocalStrikeClaims1061[info.card?.id]&&info.card.uid)frame.aldricLocalCard1061=info.card;
  if(name==='lyraAttackEnemy'&&info.source?.twinfangRoute?.cardId===info.card?.id&&info.card?.id)frame.lyraCardTwin1061=info.source;
 if(name==='playCard'&&info.card?.id==='H001-005')frame.drivingAssaultCard1061=globalThis.ascAldricDrivingAssault1061?.current(G());
  const finaleRules=globalThis.ascHealingSummonsRules33627;
  const finale=info.card?.id==='H015-020'&&globalThis.ascHealingSummons33627?.playingPerfectFinaleAttack()&&
   finaleRules?.perfectFinaleReceipt(G(),info.hero);
  if(info.enemy){
   const selectedEnemy=info.enemy;
   if(name==='runtimeHeroAttackEnemy'&&!activeGrant&&cardUid&&info.hero==='Elara'&&printedId===finaleRules?.judgmentCardId1061)
    frame.judgmentFrame1061={cardUid,selectedEnemyId:selectedEnemy.roomEnemyId3301||W.uid(G(),selectedEnemy),
     drawEligible:finaleRules.judgmentDrawTarget1061(selectedEnemy)};
   if(name==='runtimeHeroAttackEnemy'&&!activeGrant&&cardUid&&finaleRules?.attackMoveCard1061(printedId)?.hero===info.hero)
    frame.attackMoveFrame1061={id:printedId,uid:cardUid,selectedEnemyId:selectedEnemy.roomEnemyId3301};
   const namedBowCard=typeof legacyAttackFollowUp1061!=='undefined'&&legacyAttackFollowUp1061;
   const bowClaim=globalThis.ascEnemyHeroAttack1074.paidRecurveBowCard1061(printedId)?.claim;
   if(name==='runtimeHeroAttackEnemy'&&info.hero==='Rowan'&&bowClaim&&info.card?.uid&&
      namedBowCard?.game===G()&&namedBowCard.card?.uid===cardUid&&(namedBowCard.weaponKind==='recurve-bow'||stormBowCard1061))
    frame[bowClaim]={cardUid,selectedEnemyId:selectedEnemy.roomEnemyId3301||W.uid(G(),selectedEnemy)};
   const mordrenSpell=currentMordrenSpell1061;
   if(mordrenSpell?.game===G()&&info.hero==='Mordren'&&mordrenSpell.cardUid===cardUid&&mordrenSpell.selected===selectedEnemy){
    frameMordrenSpell1061.set(frame,mordrenSpell);
    frame.equipmentCardUid1061=cardUid;
    frame.mordrenSelectedEnemy1061=selectedEnemy.roomEnemyId3301;
   }
   if(name==='lyraAttackEnemy'&&info.source?.roomStrike&&paidLocalStrikeClaims1061[info.card?.id]&&selectedEnemy.roomEnemyId3301)
    frame.paidLyraLocalCard1061={cardId:info.card.id,cardUid:info.card.uid,selectedEnemyId:selectedEnemy.roomEnemyId3301};
   if(flameWaveAreaResolving1061()&&info.hero==='Malachar'&&printedId==='H011-008'&&
      flameWaveArea1061.cardUid===cardUid&&flameWaveArea1061.targets.includes(selectedEnemy)){
    flameWaveAreaFrames1061.add(frame);
    frame.flameWaveTarget1061=selectedEnemy.roomEnemyId3301||W.uid(G(),selectedEnemy);
    frame.equipmentCardUid1061=cardUid;
    if(S.body(G(),'Malachar')?.overloaded===true)frame.flameWaveOverload1061=true;
   }
   if(holdingLightningLanceOverload1061(info.card)&&info.hero==='Malachar'&&
      selectedEnemy.roomEnemyId3301===heldAreaPlay1061.claim.enemyId){
    frame.lightningLanceTarget1061=selectedEnemy.roomEnemyId3301;
    frame.equipmentCardUid1061=cardUid;
   }
   const area=heldArea1061;
   if(printedId==='H011-006'&&info.hero==='Malachar'&&area?.game===G()&&area.cardId===printedId&&area.cardUid===cardUid&&
      area.targets?.has(selectedEnemy)){
    infernoAreaFrames1061.add(frame);
    if(heldAreaPlay1061?.game===G()&&heldAreaPlay1061.cardUid===cardUid&&heldAreaPlay1061.claim){
     frame.infernoTarget1061=selectedEnemy.roomEnemyId3301;
     frame.equipmentCardUid1061=cardUid;
     if(holdingInfernoOverload1061(info.card)&&frame.infernoTarget1061===heldAreaPlay1061.claim.overloadEnemyId)
      frame.infernoOverload1061=true;
    }
   }
   if(area?.game===G()&&area.cardId===printedId&&area.cardUid===cardUid&&W.find(G(),selectedEnemy)?.key===area.locationKey){
    if(['H005-004','H005-008','H005-020'].includes(printedId)&&info.hero==='Rowan'){
     const targetField=printedId==='H005-004'?'longbowVolleyTarget1061':printedId==='H005-008'?'rainOfArrowsTarget1061':'arrowStormTarget1061';
     frame[targetField]=selectedEnemy.roomEnemyId3301||W.uid(G(),selectedEnemy);
     frame.equipmentCardUid1061=cardUid;
    }else if(printedId==='H014-007'&&info.hero==='Mordren'){
     frame.corpseExplosionArea1061=true;
     frame.corpseExplosionTarget1061=selectedEnemy.roomEnemyId3301;
    }else if(printedId==='H014-004'&&info.hero==='Mordren'){
     frame.graveBurstArea1061=true;
     frame.graveBurstTarget1061=selectedEnemy.roomEnemyId3301;
    }
   }
   const en=redirect(info.enemy,frame);if(!en)return false;
   if(braceStrike?.steelBrace&&braceStrike.enemy===selectedEnemy)braceStrike.enemy=en;
   if(postDamageStrike?.steelBasicCounter&&postDamageStrike.enemy===selectedEnemy)postDamageStrike.enemy=en;
   if(overwatchStrike?.enemy===selectedEnemy&&overwatchUid&&frame.arcaneBallista1061)overwatchStrike.enemy=en;
   if(online()&&info.hero==='Mira'&&printedId==='H010-008'&&selectedEnemy.roomEnemyId3301){
    const receipt=globalThis.ascHealingSummonsRules33627?.grandReceipt(G(),info.hero);
    if(receipt?.card?.id===printedId&&receipt.card.uid===cardUid)
     frame.overloadedReactor1061={receiptId:receipt.id,cardUid,selectedEnemyId:selectedEnemy.roomEnemyId3301};
   }
   if(en!==selectedEnemy&&selectedEnemy.roomEnemyId3301&&W.channelSingleAttack(printedId))
    channelSelectedEnemies.set(frame,selectedEnemy.roomEnemyId3301);
   const finaleTempo=finale?.card?.uid===info.card?.uid&&W.duelistTempoFinale(G(),info.hero,finale);
   if(finaleTempo)frame.duelistTempoFinaleFrame1061=finaleTempo;
   else if(duelistTempoCard1061(info.hero,info.card))
    frame.duelistTempoCard1061={cardUid:info.card.uid,
     ...(en!==selectedEnemy&&selectedEnemy.roomEnemyId3301?{selectedEnemyId:selectedEnemy.roomEnemyId3301}:{})};
   info.replace?.(en);frame.targetUid=W.uid(G(),en);
   const craneMelee=craneStanceMelee1061(info.hero,basicAttack?null:printed??info.card);
   frame.ranged=!craneMelee&&W.key(S.position(G(),info.hero))!==W.find(G(),en)?.key;frame.melee=!frame.ranged;
   if(dragonkiller||bowClaim&&frame[bowClaim]){frame.ranged=true;frame.melee=false}
   frame.equipmentMelee1061=!!frame.equipmentBasic1061&&!dragonkiller||!!craneMelee||S.meleeAttackSource(printed??info.card,frame.ranged);
  }
  const source={basic:info.owlbearBasic1061===true||['BASIC','BASIC-EQ'].includes(info.card?.id),card:info.card,overwatchUid:info.card?.overwatchUid1061};
  deepQuiverFrames.set(frame,source);
  if(S.wearWeapon(G(),info.hero,'EQ114')){
   const frameId=finale&&info.card.uid===finale.card?.uid?finaleRules.perfectFinaleAttackFrame(finale.id):crypto.randomUUID();
   wargHunterFrames.set(frame,frameId);
  }
  const inherited=prior?.attackerId===info.hero?livingArrowFrames.get(prior):null;
  livingArrowFrames.set(frame,info.card||source.basic||!inherited?source:inherited);
  const inheritedOil=prior?.attackerId===info.hero?goblinbaneSources.get(prior):null;
  const basic=info.owlbearBasic1061===true||['BASIC','BASIC-EQ'].includes(info.card?.id);
  const oilSource=basic?{basic:true}:info.card?.uid?{card:info.card}:inheritedOil;
  if(oilSource)goblinbaneSources.set(frame,oilSource);
  const playedCard=legacyEtchedCards.get(info.hero);
  const equippedCard=info.card||(playedCard?.id===printed?.['Card ID']&&playedCard?.uid?playedCard:null);
  if(primaryWeapon==='EQ116'&&equippedCard?.uid){
   const driving=frame.drivingAssaultCard1061;
   const paidDriving=driving?.cardUid===equippedCard.uid&&G().heroDiscard?.find(card=>
    card.id===equippedCard.id&&card.uid===driving.cardUid);
   channelAttackFrames.set(frame,paidDriving||equippedCard);
  }
  const namedBasic=['Basic Attack','Heroic Charge — Aldric basic Attack','Brace counterattack','Uncanny Reflexes counterattack'].includes(info.label);
  const priorEtching=prior?.attackerId===info.hero?etchedWeaponFrames.get(prior):null;
  const equippedWeapon=G()?.equipped?.[info.hero]?.Weapon;
  const cardKey=etchingCardKey(info.hero,equippedCard);
  const hasUnverifiedCardCost=unverifiedEtchingCardCosts.has(cardKey);
  const casts=activeRunicCasts.get(cardKey)?.claims;
  const wandCast=casts?.wand,staffCast=casts?.staff,progressionCast=casts?.progression,parallelCast=casts?.parallel;
  const spellweaver=!wandCast&&equippedWeapon&&(staffCast||Number(equippedCard?.cost)>0)?casts?.spellweaver:undefined;
  if(!hasUnverifiedCardCost&&info.card?.uid&&['H005-006','H008-006'].includes(info.card.id)&&
     globalThis.ascEquipmentInstances1061?.weaponEtchingDamage(G(),info.hero,equippedWeapon))etchedCardOrigins.set(frame,info.card);
  const etchedSource=hasUnverifiedCardCost?null:
   priorEtching?.continuation&&info.card?.id==='BASIC'?priorEtching:
   source.overwatchUid?{overwatchUid:source.overwatchUid}:
   finale&&info.card.uid===finale.card?.uid?{basic:true,finaleId:finale.id}:
   info.card?.id==='BASIC-EQ'?priorEtching?.equipmentAttack&&priorEtching:
   basic||namedBasic||name==='heroBasicAttackFor'?{basic:true}:
   equippedCard?.uid?{card:equippedCard,wandCast,staffCast,spellweaverCast:spellweaver,progressionCast,parallelCast}:priorEtching;
  if(etchedSource)etchedWeaponFrames.set(frame,etchedSource);
  const holdDeathPatienceEnd=!attackDepth&&!online()&&info.hero==='Mordren'&&window.ascMechanicsRules33621?.activeDeathPatience?.(G());
  if(holdDeathPatienceEnd)soloDeathPatienceAttack=true;
  if(name==='seraphineAttackEnemy'&&printedId==='H006-016'){
   const game=G(),card=legacyEtchedCards.get(info.hero),target=W.find(game,frame.targetUid,false);
   if(target&&W.guardianChargeTempoMelee1061(game,info.hero,card,target.key)&&
      W.starterAttackBonuses(game,info.hero,target.en,{...frame,melee:true}).includes('EQ143')){
    args[2]=num(args[2])+1;
    W.recordStarterAttackBonuses(game,info.hero,['EQ143'],frame.eventId);
    log(W.starterAttackMessages.EQ143);
   }
  }else if(name==='lyraAttackEnemy'||name==='seraphineAttackEnemy'){
   const heroicCharge=heroicChargeBasicActor===info.hero;
   const coordinated=localCoordinatedHit?.ally===info.hero||frame.grant?.coordinated===true;
   if(heroicCharge||coordinated){
    const target=W.find(G(),frame.targetUid,false);
    const tempo=target&&(heroicCharge?takeHeroicChargeTempo1061(info.hero,target.en,frame):
     takeCardMoveTempo1061(info.hero,target.en,frame));
    if(tempo)args[2]=num(args[2])+tempo;
   }else if(W.ordinaryLocalTempoCard1061(info.hero,printedId)&&
      !info.source?.glaiveBackstab&&info.source?.twinfangRoute?.cardId!=='H002-002'){
    // Those Backstab routes use their shared primary quote to apply Tempo.
    const target=W.find(G(),frame.targetUid,false);
    const tempo=target&&takeOrdinaryLocalCardTempo1061(info.hero,target.en,equippedCard,frame);
    if(tempo)args[2]=num(args[2])+tempo;
   }
  }
  heroAttack=frame;attackDepth++;
  try{return before.apply(this,args)}finally{
   attackDepth--;heroAttack=prior;
   if(holdDeathPatienceEnd){soloDeathPatienceAttack=false;window.ascStatus33627?.syncSolo?.()}
   if(!attackDepth)scheduleDrain();
  }
 };
}

function forceEnemy(en,toKey,h=controlledHero(),coordinationId,shieldChargeCardUid){
 const gg=G(),q=W.find(gg,en);if(!q||en.hp<=0||!W.edges(gg,q.key).some(e=>e.key===toKey&&!e.blocked&&!e.fractured))return false;
 const beforeState=copy(en.enemyState1074||{}),fromKey=q.key;
 let allowed,entry,pending;
 damageDepth++;
 try{allowed=W.moveUnit(gg,{type:'moveEnemy',targetUid:q.uid,fromKey,toKey,forced:true},options({forcedMove:{byHero:true},
  entryLoot:resolved=>{entry=resolved},onHoldLineDeparture:offer=>{pending=offer}}));}
 finally{damageDepth--}
 if(allowed&&en.hp>0&&window.ascArcaneWard1061&&!boundObjectiveRoom()){
  const ward=resolveArcaneWard1061(gg,en,fromKey,toKey);
  if(ward?.credited)window.ascHealingSummonsRules33627.divineResolve(gg,'Vaelis',en,{log});
 }
 if(allowed&&en.hp>0&&!boundObjectiveRoom()){
  const entryId=crypto.randomUUID(),arrival={entryId,sourceHero:h,from:fromKey,to:toKey};
  if(shieldChargeCardUid){
   const turn=S.activationToken(gg,h);
   if(!window.ascAutomaticCountermeasure1061?.offer(gg,en,[fromKey,toKey],turn,undefined,entryId))
    window.ascCommandTheFallen1061?.recordForced(gg,en,arrival);
  }
  W.stageSteelSpearForced1061(gg,en,arrival);
 }
 if(allowed&&en.hp<=0)gg.tiles[toKey].enemies=gg.tiles[toKey].enemies.filter(enemy=>enemy!==en);
 if(online()&&gg.phase==='Hero Phase'&&en.roomEnemyId3301)(gg.pendingEnemyEvents1074??=[]).push({kind:'forcedMove',enemyId:en.roomEnemyId3301,eventId:crypto.randomUUID(),fromKey,toKey,attackerId:h,beforeState,allowed:!!(allowed||pending),...(coordinationId?{coordinatedStrike1061:coordinationId}:{}),...(shieldChargeCardUid?{shieldChargeCardUid1061:shieldChargeCardUid}:{}),...(entry?.trap?.rolls?{trapRolls:entry.trap.rolls}:{}),
  ...(entry?.mechanicalTrap?.length?{mechanicalTrapRolls:entry.mechanicalTrap.map(trap=>trap.rooted?.rolls||{})}:{}),...(entry?.worldroot?.rolls?{worldrootRolls:entry.worldroot.rolls}:{})});
 if(!allowed&&!pending)log(en.name+' prevents the forced movement.');
 if(pending)render();
 scheduleDrain();return allowed;
}

function canPlaySoloFrostNova1061(hero,card){
 const game=G(),body=S.body(game,hero);
 return hero==='Vaelis'&&card?.id==='H004-003'&&card.speed==='Action'&&card.category==='Attack'&&
  Number(card.cost)===2&&!!card.uid&&!boundObjectiveRoom()&&game?.phase==='Hero Phase'&&
  !game.campaign?.downtime&&!game.campaign?.campaignEnded&&!currentSoloFrostNovaMoves1061(game)&&
  !!body?.hand?.includes(card)&&Number(body.actions)>=2&&window.extraCardActionCost32611?.(hero,card,body)===2;
}
function currentSoloFrostNovaMoves1061(game){
 const move=game?.soloFrostNovaMoves1061,body=S.body(game,'Vaelis');
 return move&&move.scope===W.scope(game)&&move.turn===S.activationToken(game,'Vaelis')&&
  game.phase==='Hero Phase'&&!boundObjectiveRoom()&&controlledHero()==='Vaelis'&&
  Number(body?.hp)>0&&body.discard?.some(card=>card.id==='H004-003'&&card.uid===move.cardUid)&&
  Array.isArray(move.damaged)&&move.origin===W.key(S.position(game,'Vaelis'))?move:null;
}
function soloFrostNovaDestinations1061(game,move){
 return move.damaged.flatMap(id=>{
  const target=W.find(game,id,false);
  if(target?.key!==move.origin||S.isConcealed(target.en))return [];
  return W.edges(game,target.key).filter(edge=>W.openRevealedConnection(game,target.key,edge.key))
   .map(edge=>({enemy:target.en,to:edge.key,id}));
 });
}
async function resumeSoloFrostNova1061(){
 const game=G(),move=currentSoloFrostNovaMoves1061(game);
 if(!move||soloFrostNovaChoice1061)return;
 const current=()=>G()===game&&currentSoloFrostNovaMoves1061(game)===move;
 const controller=new AbortController();
 soloFrostNovaChoice1061=controller;
 const monitor=setInterval(()=>{if(!current())controller.abort()},100);
 try{
  while(current()&&move.remaining>0){
   const destinations=soloFrostNovaDestinations1061(game,move);
   if(!destinations.length)break;
   const picked=await window.ascGameChoice.choose({title:'Frost Nova: move a damaged Enemy',
    message:move.arcane?`${move.remaining} Enemy Move${move.remaining===1?'':'s'} available.`:'Choose one damaged Enemy and its connected Location.',
    options:destinations.map(({enemy,to},id)=>({id,label:`${enemy.name} → ${game.tiles[to].name}`})),
    cancelLabel:move.arcane?'Finish Frost Nova':null,signal:controller.signal});
   if(!current())return;
   if(picked===null)break;
   const chosen=destinations[picked];
   const legal=chosen&&soloFrostNovaDestinations1061(game,move).find(({id,to})=>id===chosen.id&&to===chosen.to);
   if(!legal)continue;
   if(forceEnemy(legal.enemy,legal.to,'Vaelis'))
    log(`Frost Nova: ${legal.enemy.name} moves to ${game.tiles[legal.to].name}.`);
   move.remaining--;
   move.damaged=move.damaged.filter(id=>id!==legal.id);
   mpScheduleState();
  }
  if(current())delete game.soloFrostNovaMoves1061;
 }finally{
  clearInterval(monitor);controller.abort();soloFrostNovaChoice1061=null;
  if(G()===game){render();mpScheduleState()}
  else if(currentSoloFrostNovaMoves1061(G()))queueMicrotask(()=>void resumeSoloFrostNova1061());
 }
}
async function playSoloFrostNova1061(card,dispatch){
 const game=G(),hero='Vaelis',body=S.body(game,hero);
 if(!canPlaySoloFrostNova1061(hero,card)||soloFrostNovaCast1061)return false;
 const origin=W.key(S.position(game,hero)),arcane=W.arcaneLocation(game,origin)||window.extraArcaneHere?.(hero);
 const turn=S.activationToken(game,hero);
 const cast={game,cardUid:card.uid,damaged:new Set()};
 soloFrostNovaCast1061=cast;
 let result;
 try{result=dispatch();if(result?.then)result=await result}
 finally{soloFrostNovaCast1061=null}
 if(G()!==game||body.hand.some(held=>held.uid===card.uid)||!body.discard.some(held=>held.uid===card.uid))return result;
 if(cast.damaged.size){
  game.soloFrostNovaMoves1061={scope:W.scope(game),turn,origin,arcane,cardUid:card.uid,
   remaining:arcane?2:1,damaged:[...cast.damaged]};
  mpScheduleState();
  await resumeSoloFrostNova1061();
 }
 return result;
}

let answeringHoldLineDeparture=false;
function renderHoldLineDeparture(){
 document.getElementById('holdLineDeparture1061')?.remove();
 const game=G(),hero=controlledHero(),anchor=document.getElementById('questObjectiveStatus');
 window.ascBattlefieldSupport1071.clearExpiredHoldLine(game);
 const pending=W.pendingHoldLineDeparture(game,hero);
 if(!pending||!anchor||boundObjectiveRoom()&&!online())return;
 const source=W.find(game,pending.enemyId,false);
 const panel=document.createElement('div');panel.id='holdLineDeparture1061';panel.className='panel';
 panel.setAttribute('role','group');panel.setAttribute('aria-label','Hold the Line departure');
 const title=document.createElement('b');title.textContent=`Hold the Line — ${source?.en.name||'the Enemy'} is about to leave.`;
 panel.append(title);
 for(const accept of [true,false]){
  const button=document.createElement('button');button.type='button';
  button.textContent=accept?'Strike (1 Action)':'Decline';
  button.disabled=answeringHoldLineDeparture||accept&&(Number(game.actions)-Number(game.attackOnlyActions||0)<1||!source);
  button.onclick=async()=>{
   if(answeringHoldLineDeparture)return;
   answeringHoldLineDeparture=true;renderHoldLineDeparture();
   try{await ascMechanics33621.command(W.holdLineChoiceOp,{offerId:pending.id,accept},hero)}
   finally{answeringHoldLineDeparture=false;render()}
  };
  panel.append(button);
 }
 anchor.append(panel);
}

let settlingArcLightningChoice=false;
function renderArcLightningChoice(){
 document.getElementById('arcLightningChoice1061')?.remove();
 const game=G(),hero=controlledHero(),offer=online()?W.pendingArcLightning(game,hero)[0]:null;
 const anchor=document.getElementById('questObjectiveStatus');
 if(!offer||!anchor)return;
 const panel=document.createElement('div');
 panel.id='arcLightningChoice1061';panel.className='panel';
 panel.setAttribute('role','group');panel.setAttribute('aria-label','Arc Lightning target');
 const title=document.createElement('b');
 title.textContent='Wand of Sparks — choose an Enemy for 1 Lightning Damage';panel.append(title);
 for(const enemy of game.tiles[offer.tileKey]?.enemies||[]){
  if(Number(enemy.hp)<=0)continue;
  const targetId=W.arcLightningTargetId(game,enemy);
  if(!offer.candidates.includes(targetId))continue;
  const button=document.createElement('button');button.type='button';button.textContent=enemy.name;
  button.disabled=settlingArcLightningChoice;button.dataset.arcLightningTarget1061=targetId;
  button.onclick=async()=>{
   if(settlingArcLightningChoice)return;
   settlingArcLightningChoice=true;renderArcLightningChoice();
   try{
    const result=await ascMechanics33621.command(W.arcLightningChoiceOp,{offerId:offer.id,targetId},hero);
    if(result?.error)log(result.error);
   }finally{settlingArcLightningChoice=false;render()}
  };
  panel.append(button);
 }
 anchor.append(panel);
}
let settlingMaulChoice=false;
function maulChoice(){return globalThis.ascMaulOfTheMountain1061?.pending(G(),online()?controlledHero():undefined)[0]}
function renderMaulChoice(){
 document.getElementById('earthbreakerChoice1061')?.remove();
 const offer=maulChoice(),anchor=document.getElementById('questObjectiveStatus');
 if(!offer||!anchor)return;
 const rule=globalThis.ascMaulOfTheMountain1061,unit=W.find(G(),offer.target,false)?.en;
 const group=document.createElement('div');group.id='earthbreakerChoice1061';group.className='panel';
 group.setAttribute('role','group');group.setAttribute('aria-label','Earthbreaker choice');
 const label=document.createElement('b');label.textContent=`Earthbreaker — Push ${unit?.name||'the Enemy'}?`;group.append(label);
 for(const option of [{tileKey:rule.decline,name:'Decline Push'},...offer.moves.map(move=>({...move,name:`Push to ${move.name}`}))]){
  const button=document.createElement('button');button.textContent=option.name;
  button.disabled=settlingMaulChoice||(option.tileKey!==rule.decline&&!(S.body(G(),offer.hero)?.hp>0));
  button.dataset.earthbreaker1061=option.tileKey;
  button.onclick=async()=>{
   if(settlingMaulChoice||maulChoice()?.id!==offer.id)return;
   settlingMaulChoice=true;renderMaulChoice();
   try{
    const result=online()?await ascMechanics33621.command('MAUL_PUSH_1061',{offerId:offer.id,destination:option.tileKey},offer.hero):
     rule.decide(G(),offer.hero,offer.id,option.tileKey,options());
    if(result?.error)log(result.error);
    else if(!online()){
     if(result?.moved&&unit&&unit.hp>0&&window.ascArcaneWard1061){
      const ward=resolveArcaneWard1061(G(),unit,offer.from,result.tileKey);
      if(ward?.credited)window.ascHealingSummonsRules33627.divineResolve(G(),'Vaelis',unit,{log});
     }
     const game=G();
     if(result?.moved&&unit?.hp>0&&!await localForcedCountermeasure(game,unit,
      {entryId:offer.id,sourceHero:offer.hero,from:offer.from,to:result.tileKey}))
      await commandTheFallen(unit,[offer.from,result.tileKey],offer.id);
     if(G()!==game)return;
     if(result?.moved&&unit?.hp>0)W.stageSteelSpearForced1061(game,unit,
      {entryId:offer.id,sourceHero:offer.hero,from:offer.from,to:result.tileKey});
     if(!W.steelSpearForcedPending1061(game))window.ascLucienStorm1061?.finishIfNoTarget(game,offer.hero);
     if(result?.moved)log(`Earthbreaker: ${unit?.name||'the Enemy'} moves to ${G().tiles[result.tileKey].name}.`);
    }
   }finally{settlingMaulChoice=false;render()}
  };
  group.append(button);
 }
 anchor.append(group);
}

let settlingTidalPull=false;
function renderTidalPull(){
 document.getElementById('tidalPullChoice1061')?.remove();
 const game=G(),rules=window.ascTridentOfTheTides1061;
 const [offer]=rules?.pending(game,online()?controlledHero():undefined)||[];
 const anchor=document.getElementById('questObjectiveStatus');
 if(!offer||!anchor)return;
 const target=W.find(game,offer.target,false)?.en,group=document.createElement('div');
 group.id='tidalPullChoice1061';group.className='panel';
 group.setAttribute('role','group');group.setAttribute('aria-label','Tidal Pull');
 const label=document.createElement('b');label.textContent=`Tidal Pull — move ${target?.name||'the Enemy'}?`;group.append(label);
 const moves=offer.moves.map(move=>({...move,name:`${move.direction} to ${move.name}`}));
 for(const option of [{tileKey:rules.decline,name:'Decline Tidal Pull'},...moves]){
  const button=document.createElement('button');button.type='button';button.textContent=option.name;
  button.disabled=settlingTidalPull;
  button.onclick=async()=>{
   if(settlingTidalPull||!rules.pending(G(),offer.hero).some(row=>row.id===offer.id))return;
   settlingTidalPull=true;renderTidalPull();
   const choice={offerId:offer.id,destination:option.tileKey};
   try{
    if(online())await ascMechanics33621.command(rules.op,choice,offer.hero);
    else if(!boundObjectiveRoom()){
     const result=rules.decide(game,offer.hero,choice,options());
     if(result.error)log(result.error);
     else if(result.moved){
      if(target?.hp>0&&window.ascArcaneWard1061){
       const ward=resolveArcaneWard1061(game,target,offer.from,result.tileKey);
       if(ward?.credited)window.ascHealingSummonsRules33627.divineResolve(game,'Vaelis',target,{log});
      }
      if(target?.hp>0&&!await localForcedCountermeasure(game,target,{entryId:offer.id,sourceHero:offer.hero,from:offer.from,to:result.tileKey}))
       await commandTheFallen(target,[offer.from,result.tileKey],offer.id);
      if(G()!==game)return;
      if(target?.hp>0)W.stageSteelSpearForced1061(game,target,
       {entryId:offer.id,sourceHero:offer.hero,from:offer.from,to:result.tileKey});
      log(`Tidal Pull: ${target?.name||'the Enemy'} moves to ${game.tiles[result.tileKey].name}.`);
     }
    }
   }finally{settlingTidalPull=false;render();}
  };
  group.append(button);
 }
 anchor.append(group);
}

let settlingKeepBack1061=false;
function renderKeepBack1061(){
 document.getElementById('fightingSpearChoice1061')?.remove();
 if(!online())return;
 const rules=window.ascFightingSpear1061;
 const [offer]=rules.pending(G(),controlledHero());
 const anchor=document.getElementById('questObjectiveStatus');
 if(!offer||!anchor)return;
 const group=document.createElement('div');
 group.id='fightingSpearChoice1061';group.className='panel';
 group.setAttribute('role','group');group.setAttribute('aria-label','Fighting Spear — Keep Back');
 const label=document.createElement('b'),target=W.find(G(),offer.target,false)?.en;
 label.textContent=`Keep Back — Push ${target?.name||'the Enemy'}?`;group.append(label);
 for(const move of [{tileKey:'decline',name:'Decline Push'},...offer.moves]){
  const button=document.createElement('button');button.type='button';button.textContent=move.name;
  button.disabled=settlingKeepBack1061;
  button.onclick=async()=>{
   if(settlingKeepBack1061||!rules.pending(G(),offer.hero).some(row=>row.id===offer.id))return;
   settlingKeepBack1061=true;renderKeepBack1061();
   try{await ascMechanics33621.command(rules.op,{offerId:offer.id,destination:move.tileKey},offer.hero)}
   finally{settlingKeepBack1061=false;render()}
  };
  group.append(button);
 }
 anchor.append(group);
}

function earlyForgeHeat1061(hero,from,to){
 const receipt=W.forgeHeatEntry1061(G(),hero,from,to,{log});
 if(receipt&&moving?.hero===hero&&moving.from===from)moving.forgeHeatDamage=receipt.damage;
 return receipt;
}
function recordMove(h,from,forced,cost,free=false,source={}){
 const gg=G(),to=W.key(S.position(gg,h));if(!to||from===to)return;
 const ordinary=source.ordinaryPaid||source.freeMoveAction;
 if(ordinary&&!forced){Tower?.record(gg,h);S.recordMoveActions(gg,h,1+Number(source.shortcutTerrain||0)+Number(source.caveInDeparture?.cost||0));}
 if(h==='Kael'&&ordinary&&!forced&&!online())window.ascKaelPerfectSequence1061?.recordLocal(gg,h,'Move');
 const hp=num(S.body(gg,h)?.hp);W.heroMoved(gg,h,from,{...options(),forced,arrowsMove:source.arrows,moveGrant1061:source.moveGrant1061,
  vanguardMove:!!ordinary&&!source.specialMove1061,caveInDeparture:online()?undefined:source.caveInDeparture,
  teleport1061:source.teleport1061===true||!!source.specialMove1061});
 if(online()&&gg.phase==='Hero Phase'){
  const earlyHeat=moving?.hero===h&&moving.from===from?num(moving.forgeHeatDamage):0;
  const event={hero:h,fromKey:from,toKey:to,forced:!!forced,surcharge:num(cost),entryHpDelta:num(S.body(gg,h)?.hp)-hp-earlyHeat};
  if(free&&['Q047','Q055','Q059','Q071'].includes(gg.campaign?.currentQuest))event.free=true;
  if(source.choked)event.q047Choked=true;
  if(source.oasisTax)event.q071OasisTax=source.oasisTax;
  if(source.caveInDeparture){event.caveInDeparture=source.caveInDeparture;if(free)event.free=true;}
  if(source.freeMoveAction)event.heavySwingFree1061=true;
  if(source.attackLinkedMove1061)event.attackLinkedMove1061=source.attackLinkedMove1061;
  if(source.moveGrant1061)event.moveGrant1061=source.moveGrant1061;
  if(source.shortcutTerrain)event.shortcutTerrain1061=source.shortcutTerrain;
  if(source.ordinaryPaid)event.ordinaryPaid1061=true;
  if(source.towerCharge1061)event.towerCharge1061=source.towerCharge1061;
  if(source.arrows)event.arrowsMove1061=source.arrows;
  if(source.specialMove1061)event.specialMove1061=source.specialMove1061;
  if(source.forcedKind)event.forcedKind1061=source.forcedKind;
  (gg.pendingEnemyMoves1074??=[]).push(event);
 }
 scheduleDrain();
}
function availableMovementActions(g,h,cost){
 const unit=S.body(g,h),kind={Q055:'Gale',Q059:'Crushed'}[g?.campaign?.currentQuest];
 const scoped=cost.tower>0||cost.arrows?.cost>0||cost.caveInDeparture||cost.markers?.choked||cost.markers?.oasisTax||cost.markers?.reasons?.some(reason=>
  reason.kind===kind||reason.kind==='Heat'||reason.source==='Encounter Deck!I77:J77');
 return num(unit?.actions)-(scoped?num(unit?.attackOnlyActions):0);
}
function localFreeMoveQuote1061(game,hero,to){
 if(G()!==game||online()||moving||!W.openRevealedConnection(game,W.key(S.position(game,hero)),to)||
    S.movementError(S.body(game,hero))||S.heavyMoveError(game,hero,1))return null;
 const cost=W.moveCost(game,hero,to,{free:true,moveAction:true,caveInMove:true});
 return cost.allowed&&availableMovementActions(game,hero,cost)>=cost.cost?cost:null;
}
function wrapMove(name,hero){
 const before=window[name];if(typeof before!=='function')return;
 window[name]=function(x,y){
  const h=typeof hero==='function'?hero():hero,gg=G(),b=S.body(gg,h);
  if(!gg||!b)return before.apply(this,arguments);
  const from=W.key(S.position(gg,h)),to=x+','+y,cost=W.moveCost(gg,h,to,{moveAction:true,caveInMove:true}),shortcut=window.ascSearchShortcut1061;
  const canAct=gg.phase==='Hero Phase'&&!gg.passedHeroes32521?.[h]&&(!online()||window.ascRoomTurn33618?.state()?.turnHero===h);
  const pathfinder=canAct&&h===controlledHero()&&!window.busy?.()&&shortcut?.pathfinderPlan(gg,h,to);
  const plan=pathfinder||(canAct&&shortcut?.plan(gg,h,to));
  if(plan&&Math.max(0,num(b.actions)-num(b.attackOnlyActions))>=plan.total){
   const guard=window.ascActionGuard33621,ownsGuard=guard&&guard.depth()===0;
   if(ownsGuard)guard.begin(h,name);
   try{
    const result=enterHeroLocation(h,x,y,pathfinder?'Ring of the Pathfinder':'Useful Shortcut',{
     freeMoveAction:true,moveGrant1061:pathfinder?'LT140':'SD033',shortcutTerrain:plan.terrainCost,sureFooting:plan.sureFooting,
    });
    if(W.key(S.position(gg,h))!==from){render();mpScheduleState()}
    return result;
   }finally{if(ownsGuard)guard.finish()}
  }
  if(!cost.allowed){log(cost.error);return false}
  const start=gg.tiles?.[from],terrain=window.ascMerchantTerrainRules33627;
  const needsPreparation=terrain?.separateDifficultDeparture(start)&&!b.difficultPrepared&&!terrain.terrainFree(gg,h,start,false);
  const heavyError=S.heavyMoveError(gg,h,1+Number(needsPreparation)+Number(cost.caveInDeparture?.cost||0));
  if(heavyError){log(heavyError);return false}
  const needed=1+cost.cost+Number(!!cost.caveInDeparture&&needsPreparation);
  if(availableMovementActions(gg,h,cost)<needed){log('Move needs '+needed+' Actions, including movement penalties.');return false}
  const previous=moving,transaction={hero:h,from,schedule:false},guard=window.ascActionGuard33621,ownsGuard=guard&&guard.depth()===0;
  if(ownsGuard)guard.begin(h,name);
  moving=transaction;window.ascEnemyMoveTransaction1074=true;
  try{
   b.actions=Math.max(0,num(b.actions)-cost.cost);
   const out=before.apply(this,arguments);
   if(W.key(S.position(gg,h))!==from){
    recordMove(h,from,false,cost.cost,false,{ordinaryPaid:true,towerCharge1061:cost.tower,arrows:cost.arrows,
     choked:cost.markers?.choked,oasisTax:cost.markers?.oasisTax,caveInDeparture:cost.caveInDeparture});render();mpScheduleState();
   }else if(needsPreparation&&b.difficultPrepared){
    b.actions+=cost.cost-cost.tower;
    if(online())window.ascRoomTurn33618?.commitSpent(h,'ordinary-terrain-preparation');
    Tower?.record(gg,h);
    S.recordMoveActions(gg,h);
   }else b.actions+=cost.cost;
   return out;
  }finally{if(ownsGuard)guard.finish();moving=previous;window.ascEnemyMoveTransaction1074=!!previous;if(transaction.schedule)mpScheduleState()}
 };
}
function guardObjectives(){
 const gg=G();if(!gg?.campaign)return;const id=gg.campaign.currentQuest;if(questEnemyChoice(id)||['Q048','Q056','Q058','Q060','Q065','Q069'].includes(id))return;for(const q of [gg.campaign.c2Quest,gg.campaign.genericQuest,gg.campaign.c34Quest,gg.campaign.c56Quest])if(q&&(!q.id||q.id===id))for(const [name,o] of Object.entries(q.objectives||{})){if(!o||typeof o!=='object'||o.hp==null)continue;const desc=Object.getOwnPropertyDescriptor(o,'hp');if(objectiveGuards.get(o)===desc?.get)continue;let value=num(o.hp);const get=()=>value;try{Object.defineProperty(o,'hp',{enumerable:true,configurable:true,get,set(v){let n=Math.max(0,num(v));if(n<value&&G()===gg&&gg.phase==='Hero Phase'){const obj=W.objectives(gg).find(x=>x.id===name)||{id:name,kind:'Quest objective',key:W.key(heroPos(controlledHero()))},amount=W.objectiveDamage(gg,obj,value-n,controlledHero(),options()),before=value;value=Math.max(0,value-amount);W.objectiveAfterDamage(gg,obj,before-value,controlledHero(),options());scheduleDrain()}else value=n}});objectiveGuards.set(o,get)}catch(_){}}
}
async function playCoordinatedStrike1061(card){
 const game=G(),price=Coordinated.cost(game);
 if(game.phase!=='Hero Phase'||controlledHero()!=='Aldric'||window.busy()||num(game.actions)-num(game.attackOnlyActions)<price)return;
 if(boundObjectiveRoom()&&!online()){log('Reconnect to play Coordinated Strike.');return}
 const allies=Coordinated.eligibleAllies(game);
 if(!allies.length){log('Coordinated Strike: no eligible allied Hero is within two connected Locations.');return}
 const ally=chooseHeroFromList(allies,'Coordinated Strike: choose allied Hero');
 if(!ally)return;
 if(online()){
  const result=await ascMechanics33621.command(Coordinated.op,{cardUid:card.uid,ally},'Aldric');
  if(result.error)log(result.error);
  return result;
 }
 const result=Coordinated.start(game,'Aldric',{id:crypto.randomUUID(),cardUid:card.uid,ally},{turnHero:'Aldric'});
 if(result.error){log(result.error);return result}
 render();mpScheduleState();
 return result;
}
async function resolveLocalCoordinatedStrike1061(game){
 if(localCoordinatedGame===game)return;
 localCoordinatedGame=game;
 try{
  let record=Coordinated.current(game);
  while(record&&G()===game){
   const choice=game.enemyRules1074.pending.find(effect=>Coordinated.isChoice(effect)&&effect.sourceUid===record.id);
   if(choice){
    const answer=await showEnemyReactionChoice(choice);
    if(G()!==game||!answer||!Coordinated.answer(game,choice,answer.optionId))return;
   }else if(record.stage==='attack'){
    const target=W.find(game,record.enemyId,false)?.en,hit={ally:record.ally};
    localCoordinatedHit=hit;
    try{if(target)heroBasicAttackFor(record.ally,target,'Coordinated Strike')}finally{localCoordinatedHit=null}
    Coordinated.finishAttack(game,hit.enemy,hit.damage);
   }else if(record.stage==='push'){
    const target=W.find(game,record.enemyId,false)?.en;
    if(target)forceEnemy(target,record.destination,'Aldric');
    delete game.enemyRules1074[Coordinated.field];
   }else return;
   record=Coordinated.current(game);
   mpScheduleState();
  }
 }finally{
  if(localCoordinatedGame===game)localCoordinatedGame=null;
  if(G()===game&&!Coordinated.current(game))render();
 }
}
function syncCoordinatedStrike1061(){
 const game=G(),record=Coordinated.current(game);
 if(!record)return;
 if(!boundObjectiveRoom()){
  if(localCoordinatedGame!==game)queueMicrotask(()=>{if(G()===game)resolveLocalCoordinatedStrike1061(game).catch(error=>log(error.message))});
  return;
 }
 if(!online()||controlledHero()!=='Aldric'||!['attack','push'].includes(record.stage))return;
 const attempt=`${record.id}:${record.stage}`;
 queueMicrotask(()=>{
  const current=G(),next=Coordinated.current(current);
  if(next?.id!==record.id||next.stage!==record.stage||coordinatedRoomAttempts.has(attempt))return;
  const target=W.find(current,next.enemyId,false)?.en;
  if(!target)return;
  coordinatedRoomAttempts.add(attempt);
  if(coordinatedRoomAttempts.size>100)coordinatedRoomAttempts.delete(coordinatedRoomAttempts.values().next().value);
  if(next.stage==='attack'){
   const prior=activeGrant;
   activeGrant={cardId:Coordinated.cardId,cardUid:next.cardUid,byHero:'Aldric',resolutionId:next.id,coordinated:true};
   try{heroBasicAttackFor(next.ally,target,'Coordinated Strike')}finally{activeGrant=prior}
  }else forceEnemy(target,next.destination,'Aldric',next.id);
  window.ascCombat33621?.flush('coordinated-strike');
 });
}
async function playHeroicCharge1061(card){
 const game=G(),hero=Charge.hero;
 if(boundObjectiveRoom()&&!online()){log('Reconnect to play Heroic Charge.');return false}
 const inquiry=beginEntryCardChoice1061(game,hero,card);
 if(!inquiry)return false;
 try{
  const price=Charge.cost(game);
  if(num(game.actions)-num(game.attackOnlyActions)<price)return false;
  const destinations=Charge.destinations(game);
  if(!destinations.length){log('Heroic Charge needs an open connected Location.');return false}
  const tiles=new Map(destinations.map(({key})=>[key,game.tiles[key]]));
  const destination=await window.ascGameChoice.choose({title:'Heroic Charge: Choose a destination',
   message:'Choose an open connected Location.',signal:inquiry.signal,
   options:destinations.map(({key})=>({id:key,label:game.tiles[key].name||game.tiles[key].id}))});
  const current=()=>inquiry.current()&&Charge.cost(game)===price&&tiles.get(destination)===game.tiles[destination]&&
   Charge.destinations(game).some(edge=>edge.key===destination);
  if(!destination||!current())return false;
  const allies=[];
  const available=()=>Charge.alliesAtOrigin(game).filter(ally=>!allies.includes(ally));
  while(allies.length<2){
   const candidates=available();
   if(!candidates.length)break;
   const selection=await window.ascGameChoice.choose({title:'Heroic Charge: Choose allies',
    message:allies.length?`${heroDisplayName(allies[0])} will charge with Aldric. You may add one ally.`:'You may bring up to two allied Heroes.',
    options:[...candidates.map(ally=>({id:ally,label:heroDisplayName(ally)})),
     {id:'continue',label:allies.length?'Charge with selected allies':'Charge without allies'}],signal:inquiry.signal});
   if(!selection||!current())return false;
   if(selection==='continue')break;
   if(!candidates.includes(selection)||!available().includes(selection))return false;
   allies.push(selection);
  }
  if(!current())return false;
  // Entry passives keep the established party order after both selections.
  const movers=Charge.alliesAtOrigin(game).filter(ally=>allies.includes(ally));
  if(movers.length!==allies.length)return false;
  const request={cardUid:card.uid,allies:movers,destination,sourceHash1074:C.source.sha256};
  if(online())return await ascMechanics33621.command(Charge.op,request,hero);
  const entry=(movers,_from,to)=>{
   const [x,y]=to.split(',').map(Number),tile=game.tiles[to];
   window.ascHealingSummonsRules33627.entryPassives(game,movers,to,{}, {log},hero);
   for(const mover of movers)triggerFirstVisitIfEligible(tile,x,y,mover);
  };
  const result=Charge.start(game,hero,{...request,id:crypto.randomUUID()},{turnHero:hero,entry,log});
  if(result.error){log(result.error);return result}
  render();mpScheduleState();
  return result;
 }finally{inquiry.release()}
}
function heroicChargeAttack1061(record,enemy){
 const prior=heroicChargeBasicActor;
 heroicChargeBasicActor=record.attacker;
 try{return heroBasicAttackFor(record.attacker,enemy,`Heroic Charge — ${record.attacker} basic Attack`)}
 finally{heroicChargeBasicActor=prior}
}
async function resolveLocalHeroicCharge1061(game){
 if(localHeroicChargeGame===game)return;
 localHeroicChargeGame=game;
 try{
  let record=Charge.current(game);
  while(record&&G()===game){
   const choice=game.enemyRules1074.pending.find(effect=>Charge.isChoice(effect)&&effect.sourceUid===record.id);
   if(choice){
    const answer=await showEnemyReactionChoice(choice);
    if(G()!==game||!answer||!Charge.answer(game,choice,answer.optionId))return;
   }else if(record.stage==='attack'){
    const target=W.find(game,record.enemyId,false)?.en;
    if(target)heroicChargeAttack1061(record,target);
    Charge.finishAttack(game,pending.some(effect=>effect.type==='immediateActivation'));
   }else return;
   record=Charge.current(game);
   mpScheduleState();
  }
 }finally{
  if(localHeroicChargeGame===game)localHeroicChargeGame=null;
  if(G()===game&&!Charge.current(game))render();
 }
}
function syncHeroicCharge1061(){
 const game=G(),record=Charge.current(game);
 if(!record)return;
 if(!boundObjectiveRoom()){
  if(Charge.deferred(game)&&Charge.resume(game,draining||pending.some(effect=>effect.type==='immediateActivation')))mpScheduleState();
  if(Charge.deferred(game))return;
  if(localHeroicChargeGame!==game)queueMicrotask(()=>{if(G()===game)resolveLocalHeroicCharge1061(game).catch(error=>log(error.message))});
  return;
 }
 if(!online()||controlledHero()!=='Aldric'||record.stage!=='attack')return;
 const attempt=`${record.id}:heroic-charge:${record.attacker}`;
 queueMicrotask(()=>{
  const current=G(),next=Charge.current(current);
  if(next?.id!==record.id||next.stage!=='attack'||next.attacker!==record.attacker||coordinatedRoomAttempts.has(attempt))return;
  const target=W.find(current,next.enemyId,false)?.en;
  if(!target)return;
  coordinatedRoomAttempts.add(attempt);
  if(coordinatedRoomAttempts.size>100)coordinatedRoomAttempts.delete(coordinatedRoomAttempts.values().next().value);
  const prior=activeGrant;
  activeGrant={cardId:Charge.cardId,cardUid:next.cardUid,byHero:'Aldric',resolutionId:next.id,heroicCharge:true};
  try{heroicChargeAttack1061(next,target)}finally{activeGrant=prior}
  window.ascCombat33621?.flush('heroic-charge');
 });
}
function syncQuestChoices(reconcile=false){
 const gg=G(),scope=gg&&W.scope(gg),quest=gg?.campaign?.currentQuest;
 const pendingChoices=quest==='Q030'?W.q030Pending(gg):quest==='Q054'?W.q054Pending(gg):quest==='Q039'?(gg.enemyRules1074?.pending||[]).filter(effect=>effect.sourceId==='Q039'):[];
 const savedDamage=gg?.enemyRules1074?.pending||[],stasis=window.ascTemporalStasis1061;
 const protectedDamage=savedDamage.filter(e=>window.ascKnightsLongsword1061?.isDamageChoice(e));
 const stasisChoice=stasis&&savedDamage.find(e=>e.type==='choice'&&e.sourceId===stasis.cardId&&e.ability===stasis.ability);
 const grants=savedDamage.filter(e=>Coordinated.isChoice(e)||Charge.isChoice(e));
 const choices=[...pendingChoices.filter(e=>e.type==='choice'),...protectedDamage,...(stasisChoice?[stasisChoice]:[]),...grants];
 const owned=e=>{
  const store=gg.enemyRules1074;
  if(Coordinated.isChoice(e)||Charge.isChoice(e))return online()&&e.targetId===mpRole;
  if(e.sourceId==='EQ005'||e.sourceId===stasis?.cardId)return online()&&e.targetId===controlledHero();
  if(e.sourceId==='Q039')return !boundObjectiveRoom()||(online()&&store.q039?.choiceResolver===controlledHero());
  if(e.sourceId==='Q054')return !boundObjectiveRoom()||(online()&&store.q054?.choiceResolver===controlledHero());
  return !online()||(store.q030?.choiceResolver||store.q030?.swings?.[e.ordinal]?.actor)===controlledHero();
 };
 if(reconcile){
  // A reconnect can leave a Promise waiting for a choice the room has already
  // committed, or transferred to another resolver.
  for(const [id,wait]of choiceWaiters)if(canonicalEnemyChoice(wait.sourceId)){const e=wait.scope===scope&&choices.find(e=>e.id===wait.effectId);if(!e||!owned(e)){choiceWaiters.delete(id);questChoicesQueued.delete(wait.scope+'|'+wait.effectId);wait.resolve({id,canonical:true,superseded:true})}}
  for(let i=pending.length-1;i>=0;i--)if(canonicalEnemyChoice(pending[i].sourceId)&&pending[i].type==='choice'&&!choices.some(e=>e.id===pending[i].id&&owned(e)))pending.splice(i,1);
  const active=new Set(choices.filter(owned).map(e=>scope+'|'+e.id));for(const id of questChoicesQueued)if(!active.has(id))questChoicesQueued.delete(id);
 }
 for(const e of choices){if(!owned(e))continue;const id=scope+'|'+e.id;if(questChoicesQueued.has(id)||pending.some(x=>x.id===e.id))continue;questChoicesQueued.add(id);pending.push(copy(e))}scheduleDrain();
}
async function chainLock(lockId){const h=controlledHero();let out;if(online()){window.ascCombat33621?.flush('before-chain-lock');mpSend('STATE',serializableGameState());out=await ascMechanics33621.command('Q030_CHAIN_LOCK_1074',{lockId,sourceHash1074:C.source.sha256},h);syncQuestChoices()}else{out=W.q030DamageLock(G(),h,{lockId},options({turnHero:h}));if(!out.error)await drain()}if(out.error)log(out.error);else{log(heroDisplayName(h)+': Chain Lock '+out.afterHp+' Health (1 Action).');window.checkGenericQuestObjective?.()}render();if(!online())mpScheduleState();return out}
const boundObjectiveRoom=()=>typeof mpMode!=='undefined'&&mpMode==='remote'&&typeof mpRoom!=='undefined'&&!!mpRoom;
function objectiveInteractionError(h,activity){
 const gg=G();
 if(boundObjectiveRoom()&&(!online()||typeof mpJoinReady==='undefined'||!mpJoinReady))return `Reconnect to the party before ${activity}.`;
 const turn=boundObjectiveRoom()?window.ascRoomTurn33618?.state():null;
 if(gg?.phase!=='Hero Phase'||turn?.resolving)return `Wait for Hero Phase before ${activity}.`;
 if(pLoc||pSearch||pEnc||pending.length||draining||immediatePending||choiceWaiters.size||turn?.pendingByHero?.[h]||window.ascFirstVisit1061?.blocking(gg,h)||window.ascPartyResourceExtras1058?.pending?.(gg))return `Resolve the current effect before ${activity}.`;
 return null;
}
let q010AttackPending=false;
async function q010AttackFortress(targetId){
 const game=G(),hero=controlledHero(),error=objectiveInteractionError(hero,'attacking the Fortress defenses');
 if(error){log(error);return {error};}
 if(q010AttackPending)return {error:'Wait for the current Fortress Attack to finish.'};
 const targets=W.q010FortressTargets(game);
 const args={tileKey:W.key(S.position(game,hero)),targetId:targetId||targets[0]?.id};
 q010AttackPending=true;
 try{
  let result;
  if(boundObjectiveRoom()){
   window.ascCombat33621?.flush('before-fortress-attack');
   result=await ascMechanics33621.command(W.q010FortressAttackOp,{...args,sourceHash1074:C.source.sha256},hero);
  }else{
   result=W.q010AttackFortress(game,hero,args,options({turnHero:hero}));
   if(result.error)log(result.error);
   else mpScheduleState();
  }
  if(result&&!result.error)window.checkGenericQuestObjective?.();
  return result;
 }finally{q010AttackPending=false;render();}
}
let q033Pending=false;
async function q033Node(){
 const hero=controlledHero(),error=objectiveInteractionError(hero,'destroying a Forge Node');
 if(error){log(error);return {error};}
 if(q033Pending)return {error:'Wait for the current Forge Node interaction to finish.'};
 q033Pending=true;
 try{
  const bound=boundObjectiveRoom();
  let result;
  if(bound){
   window.ascCombat33621?.flush('before-forge-node');
   result=await ascMechanics33621.command('Q033_FORGE_NODE_1074',{sourceHash1074:C.source.sha256},hero);
  }else{
   result=W.resolveQ033Node(G(),hero,options({turnHero:hero}));
   if(!result.error){await drain();mpScheduleState();}
  }
  if(result?.error)log(result.error);else window.checkGenericQuestObjective?.();
  return result;
 }finally{q033Pending=false;render();}
}
let q038Pending=false;
async function q038Action(choice){
 const hero=controlledHero(),error=objectiveInteractionError(hero,'using the Q038 objective');
 if(error){log(error);return {error};}
 if(q038Pending)return {error:'Wait for the current Q038 action to finish.'};
 q038Pending=true;
 try{
  const bound=boundObjectiveRoom();
  const result=bound?await ascMechanics33621.command('Q038_HERBALIST_ACTION_1074',{choice,sourceHash1074:C.source.sha256},hero):
   W.resolveQ038Action(G(),hero,choice,options({turnHero:hero}));
  if(result?.error)log(result.error);
  else{window.checkGenericQuestObjective?.();if(!bound)mpScheduleState();}
  return result;
 }finally{q038Pending=false;render();}
}
function q012BannerDestroyed(){
 if(boundObjectiveRoom())return;
 const game=G(),remaining=game.campaign.genericQuest.counters.banners;
 const imported=game.q012BannerAuthority1061;
 if(imported)imported.remaining=remaining;
 const effect=remaining===0&&W.q012QueueFinalBanner(game);
 if(!effect)return;
 pending.push(effect);
 scheduleDrain();
}
let q039Pending=false;
async function q039Vein(id){
 const hero=controlledHero(),error=objectiveInteractionError(hero,'damaging a Root Vein');
 if(error){log(error);return {error};}
 if(q039Pending)return {error:'Wait for the current Root Vein interaction to finish.'};
 q039Pending=true;
 try{
  const bound=boundObjectiveRoom();
  if(bound)window.ascCombat33621?.flush('before-root-vein');
  const result=bound?await ascMechanics33621.command('Q039_ROOT_VEIN_1074',{rootId:id,sourceHash1074:C.source.sha256},hero):
   W.q039DamageVein(G(),hero,id,options({turnHero:hero}));
  if(result?.error){log(result.error);return result;}
  if(bound)syncQuestChoices();else{await drain();mpScheduleState();}
  window.checkGenericQuestObjective?.();
  return result;
 }finally{q039Pending=false;render();}
}
let q035LiftPending=false;
async function q035Lift(ally,toKey){
 const hero=controlledHero(),error=objectiveInteractionError(hero,'using the Core Lift');
 if(error){log(error);return {error};}
 if(q035LiftPending)return {error:'Wait for the current Core Lift trip to finish.'};
 q035LiftPending=true;
 try{
  let result;
  if(boundObjectiveRoom()){
   window.ascCombat33621?.flush('before-core-lift');
   result=await ascMechanics33621.command('Q035_CORE_LIFT_1074',{ally,toKey,sourceHash1074:C.source.sha256},hero);
  }else{
   result=W.moveQ035Lift(G(),hero,{ally,toKey},options({turnHero:hero}));
   if(!result.error){
    window.ascPartyResourceExtras1058?.pursuitEntry(G(),hero,result.toKey,sides=>1+Math.floor(Math.random()*sides));
    await drain();mpScheduleState();
   }
  }
  if(result?.error)log(result.error);else if(!window.ascPartyResourceExtras1058?.pending(G()))window.checkGenericQuestObjective?.();
  return result;
 }finally{q035LiftPending=false;render();}
}
function q048InteractionError(h){return q048Pending?'Wait for the current Hollow Bloom interaction to finish.':objectiveInteractionError(h,'using the Hollow Bloom objective')}
function q048CanRecoverTrinket(){
 const gg=G(),h=controlledHero();
 return gg?.campaign?.currentQuest==='Q048'&&!q048InteractionError(h)&&W.q048RecoveryEligibility(gg,h).ok;
}
async function q048Interact(heal,args={}){
 const h=controlledHero(),gg=G(),bound=boundObjectiveRoom(),error=q048InteractionError(h);
 if(error){log(error);return {error}}
 q048Pending=true;
 try{
  if(bound){
   window.ascCombat33621?.flush('before-hollow-bloom-objective');
   const op=heal?'Q048_HEARTSEED_RECOVER_1074':'Q048_BLOOM_ROOT_1074';
   return await ascMechanics33621.command(op,{...args,sourceHash1074:C.source.sha256},h);
  }
  const opts=options({turnHero:h});
  let result;
  damageDepth++;
  try{result=heal?W.recoverQ048Trinket(gg,h,opts):W.resolveQ048Root(gg,h,args,opts)}finally{damageDepth--}
  if(result.error)log(result.error);
  else{
   if(result.enemyDamage?.some(change=>change.removed))window.encounterCompletion320?.();
   await drain();
   window.checkGenericQuestObjective?.();mpScheduleState();
  }
  return result;
 }finally{q048Pending=false;render()}
}
function q048Root(tileKey,rootId){return q048Interact(false,{tileKey,rootId})}
function q048RecoverTrinket(){return q048Interact(true)}
function q052RepairEligibility(tileKey,sectionId){
 if(q052Pending)return {ok:false,reason:'Wait for the current Breakwater repair to finish.'};
 const h=controlledHero(),error=objectiveInteractionError(h,'repairing a Breakwater Section');
 if(error)return {ok:false,reason:error};
 const turnHero=boundObjectiveRoom()?window.ascRoomTurn33618?.state()?.turnHero:h;
 if(turnHero!==h)return {ok:false,reason:'Repair a Breakwater Section during your active Hero turn.'};
 return W.q052RepairEligibility(G(),h,{tileKey,sectionId},{turnHero});
}
async function q052Repair(tileKey,sectionId){
 const eligible=q052RepairEligibility(tileKey,sectionId);
 if(!eligible.ok){log(eligible.reason);return {error:eligible.reason}}
 const h=controlledHero(),args={tileKey,sectionId};q052Pending=true;
 try{
  if(boundObjectiveRoom()){
   window.ascCombat33621?.flush('before-breakwater-repair');
   return await ascMechanics33621.command('Q052_BREAKWATER_REPAIR_1074',{...args,sourceHash1074:C.source.sha256},h);
  }
  const result=W.resolveQ052Repair(G(),h,args,options({turnHero:h}));
  if(result.error)log(result.error);else mpScheduleState();
  return result;
 }finally{q052Pending=false;render()}
}
let q053AnchorPending=false;
function q053AnchorEligibility(tileKey,anchorId){
 if(q053AnchorPending)return {ok:false,reason:'Wait for the current Memory Anchor interaction to finish.'};
 const h=controlledHero(),error=objectiveInteractionError(h,'resolving a Memory Anchor');
 if(error)return {ok:false,reason:error};
 const turnHero=boundObjectiveRoom()?window.ascRoomTurn33618?.state()?.turnHero:h;
 if(turnHero!==h)return {ok:false,reason:'Resolve a Memory Anchor during your active Hero turn.'};
 return W.q053AnchorEligibility(G(),h,{tileKey,anchorId},{turnHero});
}
async function q053ResolveAnchor(tileKey,anchorId){
 const eligibility=q053AnchorEligibility(tileKey,anchorId);
 if(!eligibility.ok){log(eligibility.reason);return {error:eligibility.reason}}
 const h=controlledHero(),args={tileKey,anchorId};q053AnchorPending=true;
 try{
  if(boundObjectiveRoom()){
   window.ascCombat33621?.flush('before-memory-anchor');
   return await ascMechanics33621.command('Q053_MEMORY_ANCHOR_1074',{...args,sourceHash1074:C.source.sha256},h);
  }
  const result=W.resolveQ053Anchor(G(),h,args,options({turnHero:h}));
  if(result.error)log(result.error);
  else{window.checkGenericQuestObjective?.();mpScheduleState()}
  return result;
 }finally{q053AnchorPending=false;render()}
}
let covenantObjectivePending=false;
function covenantObjectiveEligibility(tileKey,objectiveId){
 if(covenantObjectivePending)return {ok:false,reason:'Wait for the current Quest interaction to finish.'};
 const hero=controlledHero(),error=objectiveInteractionError(hero,'using this Quest objective');
 if(error)return {ok:false,reason:error};
 const turnHero=boundObjectiveRoom()?window.ascRoomTurn33618?.state()?.turnHero:hero;
 if(turnHero!==hero)return {ok:false,reason:'Use this objective during your active Hero turn.'};
 return W.covenantObjectiveEligibility(G(),hero,{tileKey,objectiveId},{turnHero});
}
async function covenantObjective(tileKey,objectiveId){
 const eligible=covenantObjectiveEligibility(tileKey,objectiveId);
 if(!eligible.ok){log(eligible.reason);return {error:eligible.reason}}
 const hero=controlledHero(),args={tileKey,objectiveId};
 covenantObjectivePending=true;
 try{
  if(boundObjectiveRoom()){
   window.ascCombat33621?.flush('before-covenant-objective');
   return await ascMechanics33621.command('COVENANT_OBJECTIVE_1074',{...args,sourceHash1074:C.source.sha256},hero);
  }
  const result=W.resolveCovenantObjective(G(),hero,args,options({turnHero:hero}));
  if(result.error)log(result.error);
  else{await drain();window.checkGenericQuestObjective?.();mpScheduleState()}
  return result;
 }finally{covenantObjectivePending=false;render()}
}
function q054BellEligibility(tileKey,bellId){
 if(q054BellPending)return {ok:false,reason:'Wait for the current Choir Bell interaction to finish.'};
 const h=controlledHero(),error=objectiveInteractionError(h,'damaging a Choir Bell');
 if(error)return {ok:false,reason:error};
 const turnHero=boundObjectiveRoom()?window.ascRoomTurn33618?.state()?.turnHero:h;
 if(turnHero!==h)return {ok:false,reason:'Damage a Choir Bell during your active Hero turn.'};
 return W.q054BellEligibility(G(),h,{tileKey,bellId},{turnHero});
}
async function q054Bell(tileKey,bellId){
 const eligibility=q054BellEligibility(tileKey,bellId);
 if(!eligibility.ok){log(eligibility.reason);return {error:eligibility.reason}}
 const h=controlledHero(),args={tileKey,bellId};q054BellPending=true;
 try{
  if(boundObjectiveRoom()){
   window.ascCombat33621?.flush('before-choir-bell');
   const result=await ascMechanics33621.command('Q054_CHOIR_BELL_1074',{...args,sourceHash1074:C.source.sha256},h);
   syncQuestChoices();return result;
  }
  const result=W.resolveQ054Bell(G(),h,args,options({turnHero:h}));
  if(result.error)log(result.error);
  else{await drain();window.checkGenericQuestObjective?.();mpScheduleState()}
  return result;
 }finally{q054BellPending=false;render()}
}
function q056LensEligibility(tileKey,segmentId){
 if(q056LensPending)return {ok:false,reason:'Wait for the current Lens restoration to finish.'};
 const h=controlledHero(),error=objectiveInteractionError(h,'restoring a Lens Segment');
 if(error)return {ok:false,reason:error};
 const turnHero=boundObjectiveRoom()?window.ascRoomTurn33618?.state()?.turnHero:h;
 if(turnHero!==h)return {ok:false,reason:'Restore a Lens Segment during your active Hero turn.'};
 return W.q056RestoreEligibility(G(),h,{tileKey,segmentId},{turnHero});
}
async function q056RestoreLens(tileKey,segmentId){
 const eligibility=q056LensEligibility(tileKey,segmentId);
 if(!eligibility.ok){log(eligibility.reason);return {error:eligibility.reason}}
 const h=controlledHero(),args={tileKey,segmentId};q056LensPending=true;
 try{
  if(boundObjectiveRoom()){
   window.ascCombat33621?.flush('before-lens-restoration');
   return await ascMechanics33621.command('Q056_RESTORE_LENS_1074',{...args,sourceHash1074:C.source.sha256},h);
  }
  const result=W.resolveQ056Segment(G(),h,args,options({turnHero:h}));
  if(result.error)log(result.error);
  else{await drain();window.checkGenericQuestObjective?.();mpScheduleState()}
  return result;
 }finally{q056LensPending=false;render()}
}
let q057AnchorPending=false;
function q057AnchorEligibility(tileKey,anchorId){
 if(q057AnchorPending)return {ok:false,reason:'Wait for the current Chain Anchor interaction to finish.'};
 const h=controlledHero(),error=objectiveInteractionError(h,'damaging a Chain Anchor');
 if(error)return {ok:false,reason:error};
 const turnHero=boundObjectiveRoom()?window.ascRoomTurn33618?.state()?.turnHero:h;
 if(turnHero!==h)return {ok:false,reason:'Damage a Chain Anchor during your active Hero turn.'};
 return W.q057AnchorEligibility(G(),h,{tileKey,anchorId},{turnHero});
}
async function q057DamageAnchor(tileKey,anchorId){
 const eligibility=q057AnchorEligibility(tileKey,anchorId);
 if(!eligibility.ok){log(eligibility.reason);return {error:eligibility.reason}}
 const h=controlledHero(),args={tileKey,anchorId};q057AnchorPending=true;
 try{
  if(boundObjectiveRoom()){
   window.ascCombat33621?.flush('before-chain-anchor');
   return await ascMechanics33621.command('Q057_DAMAGE_ANCHOR_1074',{...args,sourceHash1074:C.source.sha256},h);
  }
  const result=W.resolveQ057Anchor(G(),h,args,options({turnHero:h}));
  if(result.error)log(result.error);
  else{await drain();window.checkGenericQuestObjective?.();mpScheduleState()}
  return result;
 }finally{q057AnchorPending=false;render()}
}
let q058SitePending=false;
function q058SiteError(hero,choosing){
 if(q058SitePending)return 'Wait for the current city defense interaction to finish.';
 const activity=choosing?'choosing Sites to defend':'saving a Site';
 const problem=objectiveInteractionError(hero,activity);if(problem)return problem;
 if(boundObjectiveRoom()&&!choosing&&window.ascRoomTurn33618?.state()?.turnHero!==hero)return 'Defend Ashenport during your active Hero turn.';
 return null;
}
function q058SiteEligibility(tileKey,siteId){
 const hero=controlledHero(),error=q058SiteError(hero,false);
 return error?{ok:false,reason:error}:W.q058SaveSiteEligibility(G(),hero,{tileKey,siteId},{turnHero:hero});
}
async function q058CityDefense(args,choosing){
 const hero=controlledHero();
 const error=choosing?q058SiteError(hero,true):q058SiteEligibility(args.tileKey,args.siteId).reason;
 if(error){log(error);return {error}}
 q058SitePending=true;
 try{
  if(boundObjectiveRoom()){
   if(!choosing)window.ascCombat33621?.flush('before-save-site');
   const op=choosing?'Q058_CHOOSE_SITES_1074':'Q058_SAVE_SITE_1074';
   return await ascMechanics33621.command(op,{...args,sourceHash1074:C.source.sha256},hero);
  }
  const opts=options({turnHero:hero}),gg=G();
  const result=choosing?W.q058ChooseSites(gg,hero,args.omittedId,opts):W.resolveQ058Site(gg,hero,args,opts);
  if(result.error)log(result.error);
  else{window.checkGenericQuestObjective?.();mpScheduleState()}
  return result;
 }finally{q058SitePending=false;render()}
}
function q058ChooseSites(omittedId){return q058CityDefense({omittedId},true)}
function q058SaveSite(tileKey,siteId){return q058CityDefense({tileKey,siteId},false)}
let q060ChainPending=false;
function q060ChainEligibility(tileKey,chainId){
 if(q060ChainPending)return {ok:false,reason:'Wait for the current Deep Chain interaction to finish.'};
 const hero=controlledHero(),error=objectiveInteractionError(hero,'damaging a Deep Chain');
 if(error)return {ok:false,reason:error};
 const turnHero=boundObjectiveRoom()?window.ascRoomTurn33618?.state()?.turnHero:hero;
 if(turnHero!==hero)return {ok:false,reason:'Damage a Deep Chain during your active Hero turn.'};
 return W.q060DeepChainEligibility(G(),hero,{tileKey,chainId},{turnHero});
}
async function q060DamageChain(tileKey,chainId){
 const eligibility=q060ChainEligibility(tileKey,chainId);
 if(!eligibility.ok){log(eligibility.reason);return {error:eligibility.reason}}
 const hero=controlledHero(),args={tileKey,chainId};q060ChainPending=true;
 try{
  if(boundObjectiveRoom()){
   window.ascCombat33621?.flush('before-deep-chain');
   return await ascMechanics33621.command('Q060_DAMAGE_CHAIN_1074',{...args,sourceHash1074:C.source.sha256},hero);
  }
  let result;
  damageDepth++;
  try{result=W.resolveQ060DeepChain(G(),hero,args,options({turnHero:hero}))}finally{damageDepth--}
  if(result.error)log(result.error);
  else{
   if(result.enemyDamage?.some(change=>change.removed))window.encounterCompletion320?.();
   await drain();window.checkGenericQuestObjective?.();mpScheduleState();
  }
  return result;
 }finally{q060ChainPending=false;render()}
}
let q072WardPending=false;
let finalObjectivePaymentPending=false;
async function payFinalObjectiveAttack(tileKey,objectiveId){
 const hero=controlledHero(),spec=W.finalObjectiveAttackSpec(G());
 if(!spec)return {error:'Choose the final objective for the current Quest.'};
 const error=objectiveInteractionError(hero,`damaging the final ${spec.label}`);
 if(finalObjectivePaymentPending||error){const reason=error||`Wait for the final ${spec.label} payment.`;log(reason);return {error:reason};}
 finalObjectivePaymentPending=true;
 try{
  window.ascCombat33621?.flush('before-final-objective-payment');
  return await ascMechanics33621.command(spec.op,{tileKey,[spec.objectiveField]:objectiveId,sourceHash1074:C.source.sha256},hero);
 }finally{finalObjectivePaymentPending=false;render();}
}
function q072WardEligibility(tileKey,wardId){
 const hero=controlledHero(),error=objectiveInteractionError(hero,'damaging a Solar Crown Ward');
 if(q072WardPending||error)return {ok:false,reason:error||'Wait for the current Solar Crown Ward interaction.'};
 const turnHero=boundObjectiveRoom()?window.ascRoomTurn33618?.state()?.turnHero:hero;
 return W.q072WardEligibility(G(),hero,{tileKey,wardId},{turnHero});
}
async function q072Ward(tileKey,wardId){
 const eligible=q072WardEligibility(tileKey,wardId);
 if(!eligible.ok){log(eligible.reason);return {error:eligible.reason}}
 const hero=controlledHero(),args={tileKey,wardId};
 q072WardPending=true;
 try{
  if(boundObjectiveRoom()){
   window.ascCombat33621?.flush('before-solar-crown-ward');
   return await ascMechanics33621.command('Q072_DAMAGE_WARD_1074',{...args,sourceHash1074:C.source.sha256},hero);
  }
  let result;
  damageDepth++;
  try{result=W.q072DamageWard(G(),hero,args,options({turnHero:hero}))}finally{damageDepth--}
  if(result.error)log(result.error);
  else{
   if(result.enemyDamage?.some(delta=>delta.removed))window.encounterCompletion320?.();
   await drain();window.checkGenericQuestObjective?.();mpScheduleState();
  }
  return result;
 }finally{q072WardPending=false;render()}
}
async function interact(kind,id){
 const h=controlledHero();
 if(boundObjectiveRoom()){
  if(!online())return {error:'Reconnect to the room before attacking an Enemy object.'};
  return ascMechanics33621.command('ENEMY_INTERACT_1074',{interaction:{kind,id},sourceHash1074:C.source.sha256},h);
 }
 const out=W.interact(G(),h,{kind,id},options({turnHero:h,attackValue:(who,piece)=>{
  const result=globalThis.ascOwlbearFletching1061.resolvePieceAttack(G(),who,piece);
  if(result.spent)log('Owlbear Fletching: +1 Weapon Bonus. The bundle is discarded.');
  return result.value;
 }}));
 if(out.error)log(out.error);else log(heroDisplayName(h)+': '+kind.replaceAll(/([A-Z])/g,' $1')+' ('+out.cost+' Action).');
 render();mpScheduleState();
 return out;
}
function controls(){const gg=G();if(!gg)return;let panel=document.getElementById('enemyInteractions1074');if(!panel){panel=document.createElement('div');panel.id='enemyInteractions1074';panel.className='panel';panel.style.marginBottom='12px';document.getElementById('questObjectivePanel')?.after(panel)}const h=controlledHero(),opts=W.interactionOptions(gg,h);panel.replaceChildren();panel.hidden=!opts.length;if(!opts.length)return;const title=document.createElement('b');title.textContent='Enemy effects here';panel.append(title);const actions=document.createElement('div');actions.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-top:7px';for(const o of opts){const b=document.createElement('button');b.textContent=o.label;b.dataset.enemyAction1074=o.kind;b.dataset.enemyId1074=o.id;b.disabled=o.allowed===false||gg.phase!=='Hero Phase'||heroDefeated(h)||!mpCanControl(h)||num(S.body(gg,h)?.actions)<1;b.onclick=()=>interact(o.kind,o.id);actions.append(b)}panel.append(actions)}

function filterEffects(en,effects,reflections,crudeHex){
 if(!en||typeof window.heroEnemyAbilityWindow33611!=='function'||!effects.length)return effects;
 const internal=new Set(['expire','setState','mark','tether','releaseTether','removePiece','removeEnemy','preventStatus','pendingStatusRoll']);
 const groups=new Map();
 for(const effect of effects){
  if(internal.has(effect.type))continue;
  const ability=effect.ability||effect.type;
  if(!groups.has(ability))groups.set(ability,[]);
  groups.get(ability).push(effect);
 }
 const cancelled=new Set();
 for(const [ability,list] of groups){
  if(ability===crudeHexAbility1061&&crudeHex!==undefined){
   if(crudeHex===true)cancelled.add(ability);
   continue;
  }
  const targets=[...new Set(list.map(effect=>effect.targetId).filter(hero=>(G().partyHeroes||[]).includes(hero)))];
  const label=ability.replace(/^E\d+\./,'').replace(/([a-z])([A-Z])/g,'$1 $2');
  if(reflections?.get(ability)||window.heroEnemyAbilityWindow33611(en,targets,label,{skipVaelis:reflections?.has(ability)}).canceled)
   cancelled.add(ability);
 }
 return effects.filter(e=>e!==crudeHex&&!cancelled.has(e.ability));
}
async function answerRoomEnemyChoice1074(data,room=mpRoom){
 if(mpRoom!==room)return;
 const prior=choiceAnswers.get(data.id);
 if(prior){mpSend('ENEMY_CHOICE_RESPONSE1074',{id:data.id,...prior});return;}
 if(enemyChoicePickers.has(data.id))return;
 const controller=new AbortController();
 enemyChoicePickers.set(data.id,controller);
 try{
  const reaction=data.braceStage||['evasive','smoke'].includes(data.lyraStage)||data.phaseWandCurse1061||
   data.phaseMaulCounter1061||data.postDamageCounter1061||
   [Coordinated.attackAbility,Coordinated.moveAbility,Charge.selfAttackAbility,Charge.chooseAllyAbility,Charge.allyAttackAbility,
    window.ascSoulShield1061?.ability,window.ascScoutCompass1061?.phaseAbility,window.ascKnightsLongsword1061?.ability,
    'Mordren.BoneProtection','Command the Fallen','Shared Defense Order','H003-009.Sanctuary','H003-011.Aegis',
    'H004-007.ArcaneBarrier','H004-008.Blink','H004-009.SpellReflection','H004-010.PhaseShift','H004-011.TemporalStasis',
    'H005-017.Overwatch','H005-018','H006-018','H010-018.AutomaticCountermeasure','EQ034.TidalPull','EQ070.ArcLightning',
    'EQ122.StaticFocus','H015-014.Sidestep','EQ010.RiposteMaster','Legendary Bastion','Last Citadel'].includes(data.ability);
  let answer;
  if(data.ability===quietRespiteAbility1061){
   if(data.hero!==mpRole||data.fallback)return;
   const optionId=await showQuietRespite1061(data.options,controller.signal);
   if(optionId)answer={optionId};
  }else if(data.ability===phaseFreshTracksAbility1061){
   if(data.hero!==mpRole||data.fallback)return;
   const optionId=await showPhaseFreshTracks1061(data.options,controller.signal);
   if(optionId)answer={optionId};
  }else if(data.ability&&data.ability===window.ascFightingSpear1061?.phaseAbility){
   if(data.hero!==mpRole||data.fallback)return;
   const picks=data.options.filter(option=>option.id!=='decline');
   const optionId=await chooseKeepBack1061(data.prompt,picks,controller.signal);
   answer={optionId:optionId||'decline'};
  }else if(['EQ033.Skewer','EQ035.SweepingArc'].includes(data.ability)){
   if(data.hero!==mpRole||data.fallback)return;
   const choices=data.options.filter(option=>option.id!=='decline'),decline=data.options.find(option=>option.id==='decline');
   if(!choices.length||!decline)return;
   const title=data.ability==='EQ033.Skewer'?'Dragon Lance — Skewer':'Glaive of the Eclipse — Sweeping Arc';
   const optionId=await window.ascGameChoice.choose({title,message:data.prompt,
    options:choices,cancelLabel:decline.label,signal:controller.signal});
   answer={optionId:optionId??decline.id};
  }
  else if(data.ability==='H003-007.DivineShield'){
   if(data.hero!==mpRole||data.fallback)return;
   const accepted=await confirmEnemyReaction1074('Divine Shield',data.prompt,'Play Divine Shield (1 Action)',controller.signal);
   answer={optionId:accepted?'shield':'decline'};
  }
  else if(data.ability&&data.ability===window.ascEnergyShield1061?.ability){
   if(data.hero!==mpRole||data.fallback)return;
   const accepted=await confirmEnemyReaction1074('Energy Shield',data.prompt,'Play Energy Shield (1 Action)',controller.signal);
   answer={optionId:accepted?'shield':'decline'};
  }
  else if(data.ability===unyieldingStandAbility1061){
   const accepted=await confirmUnyieldingStand1061(data.prompt,controller.signal);
   answer={optionId:accepted?'redirect':'decline'};
  }
  else if(data.ability==='EQ030.Brace'){
   const brace=data.options.find(option=>option.id==='brace');
   if(!brace)return;
   const accepted=await confirmSteelSpearBrace1061(data.prompt,brace.label,controller.signal);
   answer={optionId:accepted?'brace':'decline'};
  }
  else if(reaction)answer=await showEnemyReactionChoice(data);
  else if(data.lyraStage)answer=await lyraReactionDialog1061(data,{signal:controller.signal});
  else if(data.ability===counterMelodyAbility1061){
   const accepted=await confirmCounterMelody1061(data.prompt,controller.signal);
   answer={optionId:accepted?'counter':'decline'};
  }
  else if(data.maleficEcho1061){
   const reapply=data.options.find(option=>option.id==='echo');
   if(!reapply)return;
   const accepted=await confirmEnemyReaction1074('Malefic Echo',data.prompt,reapply.label,controller.signal);
   answer={optionId:accepted?'echo':'decline'};
  }
  else if(data.tooAngryToFall1061){
   const play=await confirmEnemyReaction1074('Too Angry to Fall',data.prompt,'Play Too Angry to Fall',controller.signal);
   answer={optionId:play?'survive':'decline'};
  }
  else answer=await chooseEnemyOption1074(data,{signal:controller.signal});
  if(!answer||controller.signal.aborted||mpRoom!==room)return;
  choiceAnswers.set(data.id,answer);
  mpSend('ENEMY_CHOICE_RESPONSE1074',{id:data.id,...answer});
 }catch(error){if(!controller.signal.aborted)log(error.message);}
 finally{enemyChoicePickers.delete(data.id);}
}
function installRoom(){
 const receive=window.mpHandleMessage;
 window.mpHandleMessage=function(message){
  if(message?.room!==mpRoom)return receive.apply(this,arguments);const data=message.data||{};if(immediateWorker&&!/^ENEMY_ACTIVATION_/.test(message.type)&&/^(?:ROOM_STATE|STATE|HERO_|COMBAT_|RESOURCE_|EXPLORATION_|TURN_|PHASE_)/.test(message.type))return;
  if(message.type==='ENEMY_CHOICE_OFFER1074'){queueMicrotask(()=>answerRoomEnemyChoice1074(data,message.room));return;}
  if(message.type==='ENEMY_CHOICE_RESULT1074'){const waiting=choiceWaiters.get(data.id);if(waiting){choiceWaiters.delete(data.id);waiting.resolve(data)}return;}
  if(['ENEMY_CHOICE_REJECTED1074','ENEMY_CHOICE_CANCELLED1074'].includes(message.type)){choiceAnswers.delete(data.id);enemyChoicePickers.get(data.id)?.abort();if(enemyReactionPrompt?.id===data.id)enemyReactionPrompt.finish(null);const waiting=choiceWaiters.get(data.id);if(waiting){choiceWaiters.delete(data.id);waiting.reject(new Error(data.reason||'Enemy choice was cancelled.'))}else log(data.reason||'Enemy choice was cancelled.');return;}
  if(message.type==='ENEMY_ACTIVATION_PENDING1074'){
   immediatePending=true;queueMicrotask(()=>{if(!['EN023','Q012','Q030','Q039','Q051','Q057','Q060','Q063','Q066','Q072'].includes(data.sourceId)){window.ascCombat33621?.flush('before-immediate-enemy');mpSend('STATE',serializableGameState())}mpSend('ENEMY_ACTIVATION_REQUEST1074',{enemyId:data.enemyId,sourceHash1074:C.source.sha256})});return;
  }
  if(message.type==='ENEMY_ACTIVATION_RESOLVE1074'){
   immediatePending=true;queueMicrotask(async()=>{
    const oldRandom=Math.random;let seed=Number(data.seed)>>>0;
    const random=()=>{seed=(seed+0x6D2B79F5)>>>0;let t=seed;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296};
    try{
     if(data.sourceHash1074!==C.source.sha256)throw Error('The room Enemy rules version differs; refresh the game.');
     window.ascApplyingRoom33621=true;try{applySerializedGameState(copy(data.state))}finally{window.ascApplyingRoom33621=false}
     immediateWorker=true;immediateJobId=data.token;window.ascEnemyImmediateWorker1074=true;document.body.classList.add('roomResolving3300');G().enemyImmediateWorker1074=true;Math.random=random;ensure();const en=W.find(G(),data.enemyId)?.en;if(!en)throw Error('The immediate Enemy is no longer in play.');immediateJobEnemy=en;W.state(G()).pending=W.state(G()).pending.filter(e=>!(e.type==='immediateActivation'&&[W.uid(G(),en),String(en.roomEnemyId3301),String(en.enemyUid1074)].includes(String(e.targetUid))));
     const sweep=data.effect?.sourceId==='EN023';
     if(sweep)log(en.name+' immediately activates (Wolf Rider Sweep).');
     if(W.isQ012FinalBannerActivation(data.effect))log(en.name+' immediately activates (final Banner).');
     if(W.isFinalObjectiveAttack(data.effect))await resolveFinalObjectiveAttack(en,data.effect);
     else await activate(en,{extra:!sweep,immediate:true,matronVeinEffect:data.effect?.sourceId==='Q039'?data.effect:undefined});
     await drain();
     if(sweep)window.ascEncounterEffects1070?.recordWolfRiderActivation?.(G(),data.effect);
     delete G().enemyImmediateWorker1074;delete G().pendingEnemyEvents1074;delete G().pendingEnemyMoves1074;delete G().pendingEnemyHeroEffects1074;
     // This snapshot carries the entire activation. Keep ordinary ledger diffs
     // from sending its damage, movement, or reactions again after unlocking.
     window.ascCombat33621?.rebase('immediate-enemy-result');
     window.ascHeroLedger33621?.rebase('immediate-enemy-result');
     window.ascResourceLedger33621?.rebase();
     mpSend('ENEMY_ACTIVATION_RESULT1074',{token:data.token,beforeDigest:data.beforeDigest,enemyId:data.enemyId,sourceHash1074:C.source.sha256,
      ...(immediatePatienceDefeat?{patienceDefeat1061:immediatePatienceDefeat}:{}),
      ...(sweep?{wolfRiderActivationSerial:en.statusEnemySerial33627}:{}),state:serializableGameState()});
    }catch(error){mpSend('ENEMY_ACTIVATION_ERROR1074',{token:data.token,error:String(error?.stack||error)})}finally{Math.random=oldRandom;immediateWorker=false;immediateJobId=null;immediateJobEnemy=null;immediatePatienceDefeat=null;window.ascEnemyImmediateWorker1074=false;delete G()?.enemyImmediateWorker1074;}
   });return;
  }
  if(['ENEMY_ACTIVATION_ACK1074','ENEMY_ACTIVATION_REJECTED1074','ENEMY_ACTIVATION_ERROR1074'].includes(message.type)){immediatePending=false;document.body.classList.remove('roomResolving3300');const out=receive.apply(this,arguments);if(data.state){window.ascApplyingRoom33621=true;try{applySerializedGameState(copy(data.state))}finally{window.ascApplyingRoom33621=false}}ensure();render();return out}
  const meta=data.enemyRules1074||data.combat?.enemyRules1074||data.heroState?.enemyRules1074;
  if(meta&&G()&&meta.scope===W.scope(G()))G().enemyRules1074=copy(meta);
  if(message.type==='COMBAT_COMMAND_REJECTED'&&data.reason?.startsWith('Heroic Charge could not be saved.'))log(data.reason);
  if(['COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED','ADVENTURE_RESUME'].includes(message.type)){pendingFletching.clear();pendingGoblinbaneOil.clear()}
  if(message.type==='ADVENTURE_RESUME')pendingSacrificialAttacks1061.clear();
  if(['COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED'].includes(message.type)&&pendingSacrificialAttacks1061.delete(data.id)&&
     message.type==='COMBAT_COMMAND_REJECTED'&&online())mpSend('REQUEST_STATE',{});
  if(message.type==='ADVENTURE_RESUME'||paidLocalStrikePending1061?.id&&data.id===paidLocalStrikePending1061.id&&
     ['COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED'].includes(message.type)){
   paidLocalStrikePending1061=null;
   if(message.type==='COMBAT_COMMAND_REJECTED'&&data.reason)log(data.reason);
  }
  const missile=arcaneMissileSettlement1061;
  const missileReply=missile?.id&&data.id===missile.id&&['COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED'].includes(message.type);
  if(message.type==='ADVENTURE_RESUME'||missile?.abandoned&&message.type==='ROOM_STATE'||missileReply){
   arcaneMissileSettlement1061=null;
   if(missileReply&&message.type==='COMBAT_COMMAND_REJECTED'&&data.reason){
    log(data.reason);
    if(online())mpSend('REQUEST_STATE',{});
   }
  }
  if(message.type==='ADVENTURE_RESUME'||heldAreaPending1061?.id&&data.id===heldAreaPending1061.id&&
     ['COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED'].includes(message.type)){
   heldAreaPending1061=null;
   if(message.type==='COMBAT_COMMAND_REJECTED'){
    log(data.reason);
    if(online())mpSend('REQUEST_STATE',{});
   }
  }
  if(message.type==='ADVENTURE_RESUME'||mordrenSpellPending1061?.id&&data.id===mordrenSpellPending1061.id&&
     ['COMBAT_COMMAND_ACK','COMBAT_COMMAND_REJECTED'].includes(message.type)){
   mordrenSpellPending1061=null;
   if(message.type==='COMBAT_COMMAND_REJECTED'){
    log(data.reason);
    if(online())mpSend('REQUEST_STATE',{});
   }
  }
 const out=receive.apply(this,arguments);
 if(['COMBAT_STATE','HERO_STATE','COMBAT_COMMAND_ACK','HERO_COMMAND_ACK','ROOM_STATE','STATE','TURN_STATE','ADVENTURE_RESUME'].includes(message.type)){
  ensure();
  if(message.type==='COMBAT_COMMAND_ACK')renderArchmageEcho1061();
  if(message.type==='ADVENTURE_RESUME')coordinatedRoomAttempts.clear();
  syncQuestChoices(['ROOM_STATE','STATE','ADVENTURE_RESUME'].includes(message.type));syncCoordinatedStrike1061();syncHeroicCharge1061();
  if(['ROOM_STATE','STATE','ADVENTURE_RESUME'].includes(message.type)&&W.q039Victory(G())&&
     window.ascRoomTurn33618?.state()?.turnHero===controlledHero())window.checkGenericQuestObjective?.();
  if(['COMBAT_STATE','COMBAT_COMMAND_ACK','ROOM_STATE','STATE','ADVENTURE_RESUME'].includes(message.type)&&(W.q045Victory(G())||W.q051Victory(G())||W.q063Victory(G()))&&
     window.ascRoomTurn33618?.state()?.turnHero===controlledHero())window.checkGenericQuestObjective?.();
 }
 return out;
 };
 const busy0=window.busy;if(busy0)window.busy=function(){return !!Coordinated.current(G())||!!Charge.current(G())||!!W.pendingArcLightning(G()).length||!!window.ascTridentOfTheTides1061?.pending(G()).length||!!window.ascFightingSpear1061?.pending(G(),controlledHero()).length||arcaneMissileSettlement1061?.game===G()||arcaneMissileChoice1061?.game===G()&&arcaneMissileChoice1061.open||mordrenSpellPending1061?.game===G()||heldAreaPending1061?.game===G()||!!globalThis.ascAldricDrivingAssault1061?.current(G(),controlledHero())||paidLocalStrikePending1061?.game===G()&&!!paidLocalStrikePending1061||!!window.ascGarrukRelentlessFury1061?.pending(G(),controlledHero())||!!maulChoice()||!!window.ascAutomaticCountermeasure1061?.pendingForced(G())||!!window.ascCommandTheFallen1061?.pendingForced(G())||choiceWaiters.size>0||immediatePending&&!immediateWorker||!immediateWorker&&window.ascEncounterEffects1070?.pendingWolfRiderSweep?.(G())||G()?.enemyRules1074?.pending?.some(e=>W.isQ012FinalBannerActivation(e)||questEnemyChoice(e.sourceId)||e.ability===window.ascTemporalStasis1061?.ability)||busy0.apply(this,arguments)};
}

function install(){
 if(installed)return;if(!globalThis.ascWorkbookParity33628?.ready||!globalThis.ascBattlefieldSupportRuntime1071?.ready?.()||!ascStatus33627.ready()){setTimeout(install,20);return}
 patchCatalog();for(const h of typeof ALL_HEROES!=='undefined'?ALL_HEROES:['Aldric','Lyra','Seraphine']){const ar=h==='Aldric'?window.aldricArmor:h==='Lyra'?window.lyraArmor:h==='Seraphine'?window.seraphineArmor:()=>window.extraArmor(h),at=h==='Aldric'?()=>window.aldricBaseAttackValue()+(S.has(S.body(G(),h),'Inspired')||G()?.inspired?1:0):h==='Lyra'?window.lyraAttackValue:h==='Seraphine'?window.seraphineAttackValue:()=>window.extraAttack(h);baseArmor[h]=ar;baseAttack[h]=at}
 // Capture each leaf before wrapping: context reads cannot recurse through their own modifiers.
 const aldricAt=window.aldricBaseAttackValue;baseAttack.Aldric=()=>aldricAt()+(S.has(S.body(G(),'Aldric'),'Inspired')||G()?.inspired?1:0);const extraAr=window.extraArmor,extraAt=window.extraAttack;for(const h of Object.keys(baseArmor))if(!['Aldric','Lyra','Seraphine'].includes(h)){baseArmor[h]=()=>extraAr(h);baseAttack[h]=()=>extraAt(h)}
 for(const [name,who]of [['aldricArmor','Aldric'],['lyraArmor','Lyra'],['seraphineArmor','Seraphine'],['extraArmor',null]]){const old=window[name];window[name]=function(h){h=who||h;let n=num(old.apply(this,arguments));if(enemyAttack&&suppressed(h)){const base=ascHeroStats33628?.get(h,num(G().levels?.[h],1))?.armor||0;n=S.armorValue(S.body(G(),h),base+num(equipmentArmor(h)))}return Math.max(0,n+W.buffs(G(),h,'armor')+(W.state(G()).pieces.some(p=>p.key===W.key(heroPos(h))&&p.kind==='WebZone')?-1:0))}}
 for(const [name,who]of [['aldricBaseAttackValue','Aldric'],['lyraAttackValue','Lyra'],['seraphineAttackValue','Seraphine'],['extraAttack',null]]){const old=window[name];window[name]=function(h){h=who||h;return Math.max(0,num(old.apply(this,arguments))+attackBannerBonus(h)-shamanicTotemPenalty(h)+W.buffs(G(),h,'attack')-(heroAttack?.targetUid?W.enemyAttackPenalty(G(),W.find(G(),heroAttack.targetUid)?.en||{},currentHeroAttack(W.find(G(),heroAttack.targetUid)?.en||{}),options()):0))}}
 const armor0=window.effArmor;window.effArmor=function(en){if(!handles(en))return armor0.apply(this,arguments);return W.effectiveEnemyArmor(G(),en,currentHeroAttack(en),options())};
 window.ascLevel3360?.reconnectEnemyArmor?.();
 const atk0=window.enemyAttackValue322;window.enemyAttackValue322=function(en,p,target){if(enemyAttack?.en===en)return enemyAttack.attack;if(!handles(en))return atk0.apply(this,arguments);const previewTarget=target?.key?target:target&&Number.isFinite(target.x)&&Number.isFinite(target.y)?{...target,key:W.key(target)}:target?.id||null;return Math.max(0,effAttack(en)+num(W.attackMods(G(),en,previewTarget,{preview:true},options()).attackBonus))};
 const ignore0=window.enemyArmorIgnore322;window.enemyArmorIgnore322=function(en){return enemyAttack?.en===en?enemyAttack.ignore:ignore0.apply(this,arguments)};
 const dealt0=window.enemyAfterDamage322;window.enemyAfterDamage322=function(en,p,t,n){return handles(en)?afterDamage(en,p,t,n):dealt0.apply(this,arguments)};

 for(const name of ['enemiesInWeaponRange','extraLegalEnemyTargets','itemEnemyTargets']){const old=window[name];if(old)window[name]=function(){return (old.apply(this,arguments)||[]).filter(q=>!S.isConcealed(q.en||q.enemy||q))}};
 for(const name of ['chooseEnemyAtTile','chooseEnemyForCard','chooseExtraEnemy']){const old=window[name];if(old)window[name]=function(){const living=window.livingEnemies;window.livingEnemies=function(){return (living.apply(this,arguments)||[]).filter(en=>!S.isConcealed(en))};try{return old.apply(this,arguments)}finally{window.livingEnemies=living}}};
 const chooseWeapon=window.chooseWeaponTarget;window.chooseWeaponTarget=function(h){
  const target=chooseWeapon.apply(this,arguments);
  if(!target||!heroAttack)return target;
  const en=redirect(target.en,heroAttack);
  if(!en)return null;
  heroAttack.targetUid=W.uid(G(),en);
  heroAttack.ranged=heroAttack.equipmentBasic1061==='EQ059'||!heroAttack.equipmentBasic1061&&
   !target.equipmentReach1061&&W.key(heroPos(h))!==W.find(G(),en)?.key;
  heroAttack.melee=!heroAttack.ranged;
  heroAttack.equipmentMelee1061=heroAttack.melee;
  return {...target,en,t:findE(en)?.t};
 };

 const target0=window.chooseEnemyTarget;window.chooseEnemyTarget=function(en){return handles(en)?choose(en):target0.apply(this,arguments)};
 S.setDamageInterceptor1074((unit,n,opts)=>incoming(unit,n,opts));S.setRecoveryInterceptor1074((unit,n)=>{const h=G()&&W.party(G()).find(h=>S.body(G(),h)===unit);return h?W.recover(G(),h,n,options()):n});
 const start=S.heroStart;S.heroStart=function(gg,h,opts={}){const out=start.apply(this,arguments);if(gg===G()&&!online()&&!out.duplicate){S.body(gg,h).actions=out.actions;W.heroStart(gg,h,{...options(),token:opts.token});out.actions=num(S.body(gg,h).actions);out.hp=num(S.body(gg,h).hp);out.alive=out.hp>0;scheduleDrain()}return out};
 const end=S.heroEnd;S.heroEnd=function(gg,h,opts={}){const out=end.apply(this,arguments);if(gg===G()&&!online()&&!out.duplicate){globalThis.ascOwlbearFletching1061.clear(gg,h);globalThis.ascGoblinbaneOil1061.clear(gg,h);W.heroEnd(gg,h,{...options(),token:opts.token});}return out};

 for(const [name,h] of [['playLyraCard','Lyra'],['playSeraphineCard','Seraphine']]){
  const before=window[name];
  if(typeof before!=='function')continue;
  window[name]=function(card){
   const previous=legacyEtchedCards.get(h);
   if(card?.uid&&cardHand(h).some(held=>held.uid===card.uid&&held.id===card.id))legacyEtchedCards.set(h,card);
   else legacyEtchedCards.delete(h);
   try{return before.apply(this,arguments)}finally{
    if(previous)legacyEtchedCards.set(h,previous);else legacyEtchedCards.delete(h);
    const twin=twinBladesPlay1061;
    if(twin&&h==='Lyra'&&card?.uid===twin.claim.cardUid){
     twinBladesPlay1061=null;
     if(G()===twin.game&&online()&&twin.game.pendingEnemyEvents1074?.some(ev=>ev.attack?.twinBlades1061)){
      // The legacy strike writes its own metadata after the card's Actions are committed.
      (twin.game.pendingWeaponAttack33621??={}).twinBlades1061=twin.claim;
      if(!window.ascCombat33621?.flush('twin-blades-card'))mpScheduleState();
     }
    }
   }
  };
 }
 const playExtra=window.playExtraCard;
 if(playExtra)window.playExtraCard=function(card){
  const game=G(),hero=controlledHero(),key=etchingCardKey(hero,card);
  if(hero==='Garruk'&&card?.id==='H012-007')return playGarrukRampage1061(card);
  if(hero==='Vaelis'&&card?.id===window.ascArcaneWard1061?.cardId)return playArcaneWard1061(card);
  if(!key)return playExtra.apply(this,arguments);
  if(online()&&hero==='Vaelis'&&card.id==='H004-020'){
   if(timeStopRequest1061)return false;
   timeStopRequest1061=true;
   return window.ascMechanics33621.command('RUNIC_TIME_STOP_START_1061',{cardUid:card.uid},hero).finally(()=>{timeStopRequest1061=false;render()});
  }
  const offer=timeStopOfferFor1061(hero);
  const free=offer&&!card._free3360&&/^H004-\d{3}$/.test(card.id)&&card.speed==='Action'&&cardHand(hero).some(row=>row.id===card.id&&row.uid===card.uid);
  const timeStopClaim=free&&{offerId:offer.id,cardId:card.id,cardUid:card.uid};
  const realityClaim=!offer&&realityEchoCard1061(hero,card);
  if(realityClaim){if(realityPlay1061?.game===game)return false;realityPlay1061={game,...realityClaim}}
  if(timeStopClaim){
   if(timeStopPlay1061?.game===game)return false;
   timeStopPlay1061={game,...timeStopClaim};
  }
  const wand=etchedWandCast(hero,card),staff=apprenticeCast(hero,card),firstSpell=spellweaverCast(hero,card,staff);
  const progression=!free&&!wand&&runicVaelisProgression1061(hero,card);
  const parallel=!free&&!wand&&runicVaelisParallel1061(hero,card);
  const vaelis=!free&&runicVaelisSpell1061(hero,card);
  const unknown=!free&&!realityClaim&&!wand&&unverifiedEtchingCardCost(hero,card,{spellweaver:!!firstSpell,staff:!!staff,progression:!!progression,parallel:!!parallel});
  const quickCast=online()&&game?.phase==='Hero Phase'&&card.speed==='Action'&&S.wearWeapon(game,hero,'EQ069')&&
   /\bSpell\b/i.test(card.traits||'')&&!free&&!realityClaim&&
   game.enemyRules1074?.apprenticeWandCasts1061?.[hero]?.round!==game.round?{cardId:card.id,cardUid:card.uid,round:game.round}:undefined;
  const claims=unknown?(quickCast?{quickCast}:null):{wand,staff,quickCast,spellweaver:firstSpell,progression,parallel,vaelis};
  const wearsRune=online()&&globalThis.ascEquipmentInstances1061?.weaponEtchingDamage(game,hero,game?.equipped?.[hero]?.Weapon);
  const playingMissile=hero==='Vaelis'&&card.id==='H004-002'&&game.phase==='Hero Phase';
  const ownMissile=playingMissile&&online();
  const waivedMissile=ownMissile&&(timeStopClaim||realityClaim);
  const wearingLens=playingMissile&&W.wearsArcaneLens1061(game,hero);
  const soloMissile=wearingLens&&!boundObjectiveRoom()&&!window.isTimeStopFreeCard32525?.(card)&&
   archmageEchoPlay1061?.game!==game;
  if(ownMissile&&arcaneMissileSettlement1061?.game===game||
     arcaneMissileChoice1061?.game===game&&arcaneMissileChoice1061.open)return false;
  const caster=(ownMissile||soloMissile)&&S.body(game,hero);
  const missileCost=caster&&window.extraCardActionCost32611?.(hero,card,caster);
  const freeHeldMissile=caster&&!waivedMissile&&missileCost===0&&caster.hand.some(held=>held.id===card.id&&held.uid===card.uid);
  const echoMissile=freeHeldMissile&&archmageEchoFreeCard1061(hero,card)?archmageEchoPlay1061.offer:null;
  const missileDiscount=freeHeldMissile&&!echoMissile&&arcaneMissileEquipmentDiscount1061(game,hero,card,caster);
  const freeWeaponMissile=ownMissile&&(echoMissile||missileDiscount);
  const parallelMissile=ownMissile&&freeHeldMissile&&!echoMissile&&
   !(missileDiscount?.encounter&&S.wearWeapon(game,hero,'EQ074'))&&parallel;
  const heldLensMissile=(ownMissile||soloMissile)&&wearingLens&&card.speed==='Action'&&
   cardHand(hero).some(held=>held.id===card.id&&held.uid===card.uid);
  const paidMissile=ownMissile&&missileCost===1&&canDeferArcaneMissile1061(hero,card);
  const soloLensMissile=soloMissile&&(missileCost===1||missileDiscount);
  const arcaneMissile=freeWeaponMissile||paidMissile||waivedMissile||parallelMissile;
  const priorLensMissile=arcaneLensMissile1061;
  if(heldLensMissile&&(soloLensMissile||arcaneMissile))
   arcaneLensMissile1061={game,card:{id:card.id,uid:card.uid}};
  const priorMissile=arcaneMissile&&{hand:[...caster.hand],discard:[...caster.discard],deck:[...caster.deck],
   archmageStaffRound32612:caster.archmageStaffRound32612,playedSpellRound:caster.playedSpellRound,
   apprenticeStaffUsedEncounter32611:caster.apprenticeStaffUsedEncounter32611,wandTimeEncounter32612:caster.wandTimeEncounter32612,
   ...(paidMissile?{actions:caster.actions,attackOnlyActions:caster.attackOnlyActions,difficultPrepared:caster.difficultPrepared}:{})};
  if(arcaneMissile)arcaneMissilePlay1061={game,room:mpRoom,cardUid:card.uid,firstEvent:game.pendingEnemyEvents1074?.length||0,
   paid:paidMissile&&!wearingLens,encounter:missileDiscount?.encounter,spellEchoId:echoMissile?.id,
   timeStop:timeStopClaim,reality:realityClaim,parallel:parallelMissile};
  if(claims&&(wand||staff||quickCast||firstSpell||vaelis))activeRunicCasts.set(key,{game,hero,claims});
  if(unknown)unverifiedEtchingCardCosts.add(key);
  if(wearsRune)activeRunicCardPlays.add(key);
  const roomMeteor=online()&&hero==='Vaelis'&&card.id==='H004-006',priorMeteor=meteorShardGame1061;
  if(roomMeteor)meteorShardGame1061=game;
  const priorKindled=kindledCast1061;
  kindledCast1061=W.kindledFocusReady(game,hero)&&W.fireHeroCard(card)&&card.speed==='Action'&&
   cardHand(hero).some(held=>held.id===card.id&&held.uid===card.uid)?
    {game,hero,cardId:card.id,proof:{cardUid:card.uid,castId:crypto.randomUUID()}}:null;
  const priorChannel=channelCast1061;
  channelCast1061=W.channelSingleAttack(card.id)&&S.wearWeapon(game,hero,'EQ116')&&card.speed==='Action'&&
   cardHand(hero).some(held=>held.id===card.id&&held.uid===card.uid)?
    {game,hero,cardUid:card.uid,id:crypto.randomUUID()}:null;
  const priorTempo=duelistTempo1061;
  const tempo=W.duelistTempoGroupedCard(hero,card)&&
   cardHand(hero).some(held=>held.id===card.id&&held.uid===card.uid)&&
   W.starterAttackBonuses(game,hero,null,{isAttack:true,melee:true}).includes('EQ143')?
    {game,hero,cardId:card.id,cardUid:card.uid}:null;
  duelistTempo1061=tempo;
  const finish=()=>{
   meteorShardGame1061=priorMeteor;
   kindledCast1061=priorKindled;
   channelCast1061=priorChannel;
   duelistTempo1061=priorTempo;
   arcaneLensMissile1061=priorLensMissile;
   if(priorMissile&&G()===game&&!caster.hand.some(held=>held.uid===card.uid)){
    const primary=arcaneMissilePrimary1061(arcaneMissilePlay1061);
    if(primary&&!game.pendingWeaponAttack33621?.arcaneMissile1061)claimArcaneMissile1061(arcaneMissilePlay1061,primary);
    if(primary)Object.assign(caster,priorMissile);
   }
   const roomMissile=arcaneMissile&&game.pendingWeaponAttack33621?.arcaneMissile1061?.cardUid===card.uid;
   unverifiedEtchingCardCosts.delete(key);
   activeRunicCasts.delete(key);
   activeRunicCardPlays.delete(key);
   if(timeStopClaim)timeStopPlay1061=null;
   if(realityClaim)realityPlay1061=null;
   if(arcaneMissile)arcaneMissilePlay1061=null;
   if(choice?.abandoned)return;
   if(G()===game&&roomMissile){
    if(!window.ascCombat33621?.flush('arcane-missile-card'))mpScheduleState();
    return;
   }
   if(G()!==game||cardHand(hero).some(held=>held.uid===card.uid))return;
   if(tempo?.eventId&&online()){
    (game.pendingWeaponAttack33621??={}).duelistTempoAttack1061={cardUid:tempo.cardUid};
    if(!window.ascCombat33621?.flush('duelist-tempo-card'))mpScheduleState();
   }
   if(timeStopClaim){
    const attack=game.pendingEnemyEvents1074?.some(event=>event.attack?.attackerId===hero&&
     event.attack.isAttack===true&&event.attack.equipmentCard1061===card.id);
    if(attack){
     for(const event of game.pendingEnemyEvents1074)if(event.attack?.attackerId===hero&&
       event.attack.isAttack===true&&event.attack.equipmentCard1061===card.id)event.attack.timeStopCardUid1061=card.uid;
     (game.pendingWeaponAttack33621??={}).runicTimeStop1061=timeStopClaim;
    }
    else timeStopUtilities1061.set(game,timeStopClaim);
    if(attack)window.ascCombat33621?.flush('time-stop-card');
    mpScheduleState();
   }
   if(claims&&(wand||staff||quickCast||firstSpell||vaelis)){
    if(!savedRunicCasts.has(game))savedRunicCasts.set(game,{});
    savedRunicCasts.get(game)[hero]=claims;
   }
   if(realityClaim){
    const strikes=game.pendingEnemyEvents1074?.filter(event=>event.attack?.attackerId===hero&&
     event.attack.isAttack===true&&event.attack.equipmentCard1061===card.id)||[];
    const body=S.body(game,hero);
    body.discard=body.discard.filter(held=>held.uid!==card.uid);
    if(strikes.length){
     for(const event of strikes)event.attack.runicEchoUid1061=card.uid;
     (game.pendingWeaponAttack33621??={}).runicRealityEcho1061=realityClaim;
     window.ascCombat33621?.flush('master-reality-echo');
    }else realityUtilities1061.set(game,realityClaim);
    mpScheduleState();
   }
   if(roomMeteor&&!timeStopClaim&&!realityClaim){
    // All the card's hit and status receipts belong in the same combat update.
    window.ascRoomTurn33618?.commitSpent(hero,'card-action-payment');
    window.ascCombat33621?.flush('meteor-shard-card');
    mpScheduleState();
   }
   if(arcaneMissile||wearsRune&&game.pendingEnemyEvents1074?.some(event=>event.attack?.etchedWeapon1061)){
    window.ascCombat33621?.flush(arcaneMissile?'arcane-missile-card':'resolved-runic-card');
    mpScheduleState();
   }
  };
  const hosted=boundObjectiveRoom();
  const choice=(hosted?arcaneMissile&&canDeferArcaneMissile1061(hero,card):
   canDeferArcaneMissile1061(hero,card))?
   {game,hero,cardUid:card.uid,hosted,room:hosted?mpRoom:null}:null;
  if(choice)arcaneMissileChoice1061=choice;
  const close=()=>{
   if(choice?.abandoned&&G()===game&&mpRoom===choice.room&&boundObjectiveRoom())
    arcaneMissileSettlement1061={game,room:choice.room,abandoned:true};
   if(arcaneMissileChoice1061===choice)arcaneMissileChoice1061=null;
   finish();
   if(arcaneMissileSettlement1061?.abandoned&&arcaneMissileRoomPending1061(game)&&online())mpSend('REQUEST_STATE',{});
   if(choice?.open&&!choice.hosted&&G()===game){render();mpScheduleState();}
  };
  let result;
  try{result=playExtra.apply(this,arguments)}catch(error){close();throw error}
  if(choice?.resolve){
   choice.open=true;
   return Promise.resolve(result).then(async value=>{
    const complete=await choice.resolve();
    if(choice.hosted&&!complete)choice.abandoned=true;
    return value;
   }).catch(error=>{
    if(choice.hosted)choice.abandoned=true;
    throw error;
   }).finally(close);
  }
  if(result&&typeof result.finally==='function')return result.finally(close);
  close();
  return result;
 };
 const playWithAttackReceipts=window.playExtraCard;
 if(playWithAttackReceipts)window.playExtraCard=function(card){
  const game=G(),hero=controlledHero(),echo=window.ascArchmageSpellEcho1061;
  if(echo?.offer(game,hero)&&!archmageEchoFreeCard1061(hero,card)){
   log('Choose or decline Spell Echo first.');return false;
  }
  if(boundObjectiveRoom()&&hero==='Rowan'&&['H005-004','H005-008','H005-020'].includes(card?.id)&&!globalThis.ascHeroCardParity33611?.mastersHuntProof(hero))
   return playRoomHeldArea1061(hero,card,()=>playWithAttackReceipts.apply(this,arguments));
  if(boundObjectiveRoom()&&hero==='Mordren'){
   if(Object.hasOwn(heldAreaCards1061,card?.id))return playRoomHeldArea1061(hero,card,()=>playWithAttackReceipts.apply(this,arguments));
   if(window.ascMechanicsRules33621?.mordrenSpell1061(card?.id))
    return playRoomMordrenSpell1061(card,()=>playWithAttackReceipts.apply(this,arguments));
  }
  const held=hero==='Mordren'&&cardHand(hero).includes(card);
  const result=playWithAttackReceipts.apply(this,arguments);
  if(held&&G()===game&&!cardHand(hero).some(row=>row.uid===card.uid)&&echo?.arm(game,hero,card,crypto.randomUUID())){
   render();mpScheduleState();
  }
  return result;
 };
 wrapAttack('heroBasicAttackFor',a=>({hero:a[0],enemy:a[1],weaponAttack:true,replace:e=>{a[1]=e}}));
 wrapAttack('playCard',a=>({hero:'Aldric',card:a[2],label:a[0],enemy:a[1],replace:e=>{a[1]=e}}));
 for(const name of ['playHandCard','playExtraCard','playHeroCard']){
  const play=window[name];if(typeof play!=='function')continue;
  window[name]=function(card){
   const gear=globalThis.ascEnemyHeroAttack1074,h=controlledHero();
   if(W.wargHunterAttackBlocked(G(),h)&&card?.category==='Attack'){log(W.wargHunterSlowReload);return false}
   if(gear?.crossbowUnloaded(G(),h)&&gear.crossbowCard(G(),h,card)){log(gear.reloadError(G(),h));return false}
   if(gear?.arcaneBallistaExhausted(G(),h)&&
      Object.keys(G().tiles||{}).some(tileKey=>gear.arcaneBallistaPlan(G(),h,{card,tileKey}))){
    log(gear.arcaneBallistaError);return false;
   }
   return play.apply(this,arguments);
  };
 }
 wrapAttack('attack',()=>{
  const hero=controlledHero();
  const weapon=S.wearWeapon(G(),hero,'EQ059')?'EQ059':W.equipmentMeleeReachWeapon(G(),hero);
  return {hero,weaponAttack:true,owlbearBasic1061:true,equipmentBasic:weapon==='EQ033'?undefined:weapon||undefined};
 });
 for(const [name,hero] of [['lyraAttackEnemy','Lyra'],['aldricCardAttack','Aldric'],['seraphineAttackEnemy','Seraphine']])wrapAttack(name,a=>({
  hero,label:a[1],enemy:a[0],card:hero==='Aldric'?a[2]?.card:hero==='Lyra'?a[3]?.card:undefined,source:hero==='Lyra'?a[3]:undefined,
  replace:e=>{a[0]=e;if(hero==='Aldric'&&a[2]?.card)a[2].target=e;if(hero==='Lyra'&&a[3]?.card)a[3].target=e},
 }));
 window.mastersHuntAttack1061=function(h,card,target){
  const en=target.en,game=G(),rule=globalThis.ascMastersHunt1061;
  if(!rule||Number(en?.hp)<=0)return null;
  const value=rule.damage(game,en,{consume:true});
  if(value===null)return null;
  window.clearHiddenOnAttack?.(h);
  const damage=S.damage(en,value,{deepQuiverDamage1061:{withoutBonus:value,minimum:0,armor:0}});
  log(`Master’s Hunt: ${en.name} suffers ${damage} Damage, ignoring Armor.`);
  if(Number(en.hp)<=0){
   window.recordKill32521?.(h,en,card.name);
   target.t.enemies=target.t.enemies.filter(enemy=>enemy!==en);
   window.q001AfterEnemyDefeat?.();
  }
  return {enemy:en};
 };
 wrapAttack('mastersHuntAttack1061',a=>({hero:a[0],card:a[1],enemy:a[2]?.en,replace:e=>{a[2]={...a[2],en:e,t:findE(e)?.t}}}));
 wrapAttack('runtimeHeroAttackEnemy',a=>({hero:a[0],card:a[1],enemy:a[2]?.en,replace:e=>{Object.assign(a[2],{en:e,t:findE(e)?.t})}}));
 wrapAttack('resolveHeroAttack',a=>({hero:controlledHero(),enemy:a[0],weaponAttack:true,replace:e=>{a[0]=e}}));
 for(const [n,h]of [['move','Aldric'],['moveLyra','Lyra'],['moveSeraphine','Seraphine'],['runtimeHeroMove',()=>controlledHero()]])wrapMove(n,h);
 const entry=window.enterHeroLocation;
 window.enterHeroLocation=function(h,x,y,label='Move',source={}){
  const from=W.key(heroPos(h)),forced=source.forced??/push|pull|forced|knockback|enemy|crushing command/i.test(label);
  const specialMove1061=/^(Teleport|Blink|Dimension Door)(?: \(Spell Echo\))?$/i.exec(label)?.[1];
  const vanguardError=!forced&&S.vanguardFreeMoveError1061(G(),h,source.attackLinkedMove1061);
  if(vanguardError){log(vanguardError);return false}
  if(source.freeMoveAction&&!forced&&window.heroMayMoveFree33621?.(h)===false)return false;
  if(forced&&window.ascAldricLegendaryBastion1061?.active(G(),h)){
   log('Legendary Bastion prevents the forced movement.');return false;
  }
  if(forced&&(source.enemyEffect1061??/^CRUSHING COMMAND\b/i.test(label))&&window.ascAldricLegendaryBastion1061?.lastCitadel?.active(G(),h)){
   log('Last Citadel prevents movement by the Enemy effect.');return false;
  }
  if(forced&&Tower?.protectsPush(G(),h,source.forcedKind||label)){log('Tower Shield — Fortress prevents the Push.');return false}
  const moveAction=!moving&&source.freeMoveAction===true;
  const arrowsMove=!specialMove1061&&(!boundObjectiveRoom()||G().phase==='Hero Phase'&&!window.ascEnemyImmediateWorker1074);
  const forcedKind=source.forcedKind||label;
  const cost=W.moveCost(G(),h,x+','+y,{forced,forcedKind,free:!moving,moveAction,caveInMove:moveAction&&!specialMove1061,arrowsMove});
  if(!cost.allowed){log(cost.error);return false}
  if(forced&&W.holdFastPreventsMove1061(G(),source.enemyMove1061,{log}))return false;
  const heavyMove=source.freeMoveAction&&!forced&&S.heavyMoveError(G(),h,1+Number(source.shortcutTerrain||0)+Number(cost.caveInDeparture?.cost||0));
  if(heavyMove){log(heavyMove);return false}
  if(!moving&&!forced&&availableMovementActions(G(),h,cost)<cost.cost){log('This Move needs '+cost.cost+' additional Action.');return false}
  if(moving)return entry.apply(this,arguments);
  const transaction={hero:h,from,schedule:false};moving=transaction;window.ascEnemyMoveTransaction1074=true;
  try{
   const out=entry.apply(this,arguments);
   if(W.key(heroPos(h))!==from){
    const body=S.body(G(),h);
    const plannedFreeMove=['SD022','SD033','LT140'].includes(source.moveGrant1061);
    if(!forced&&!(online()&&plannedFreeMove))body.actions=Math.max(0,num(body.actions)-cost.cost-num(source.shortcutTerrain));
    if(plannedFreeMove){
     if(source.sureFooting)window.ascMerchantTerrainRules33627?.terrainFree(G(),h,G().tiles[from]);
     body.difficultPrepared=false;
    }
    recordMove(h,from,forced,cost.cost,true,{...source,towerCharge1061:plannedFreeMove?0:cost.tower,arrows:cost.arrows,
     specialMove1061,choked:cost.markers?.choked,oasisTax:cost.markers?.oasisTax,caveInDeparture:cost.caveInDeparture});
   }
   return out;
  }finally{moving=null;window.ascEnemyMoveTransaction1074=false;if(transaction.schedule)mpScheduleState()}
 };
 const schedule=window.mpScheduleState;window.mpScheduleState=function(){if(moving){moving.schedule=true;return}return schedule.apply(this,arguments)};
 const free=window.heroMayMoveFree33621;window.heroMayMoveFree33621=function(h){if(W.heroEffects(G(),h,'suppressFreeMove').length){log('Suppressing Bolt prevents a free Move.');return false}return free.apply(this,arguments)};
 for(const [name,hero]of [['lyraDeclaredReactionWindow',()=> 'Lyra'],['runtimeHeroReactionWindow',a=>a[1]?.id],['reactionWindow',()=> 'Aldric']]){const old=window[name];window[name]=async function(...args){if(suppressed(hero(args))){log('Dirty Tricks prevents defensive bonuses.');return name==='reactionWindow'?null:{}}return old.apply(this,args)}}
 for(const name of ['sanctuaryReduce','seraphineIntercession']){const old=window[name];window[name]=function(h,damage){return suppressed(h)?damage:old.apply(this,arguments)}}
 const addHero=window.addHeroCondition;window.addHeroCondition=function(h,status){for(const q of W.all(G())){const r=A.statusApplication(context(q.en),W.normalHero(G(),h,options()),status);if(r.allowed===false){W.applyPlan(G(),q.en,r,options());log(heroDisplayName(h)+' cannot gain '+status+' while '+q.en.name+' is here.');return false}}return addHero.apply(this,arguments)};
 const add=window.addCond;window.addCond=function(en,status){if(handles(en)){const beforeState=copy(en.enemyState1074||{}),roll=1+Math.floor(Math.random()*6),r=A.statusApplication(context(en,{randomRoll:roll,statusHarmful:S.isHarmful(status)}),context(en).enemy,status);W.applyPlan(G(),en,r,options());if(online()&&G().phase==='Hero Phase'&&W.enemyId(en)==='E109'&&S.isHarmful(status)&&en.roomEnemyId3301)(G().pendingEnemyEvents1074??=[]).push({kind:'statusApplication',enemyId:en.roomEnemyId3301,eventId:crypto.randomUUID(),attackerId:controlledHero(),status:S.name(status),roll,beforeState,allowed:r.allowed!==false});if(r.allowed===false){log(en.name+' ignores '+status+' (Zeal).');return false}}return add.apply(this,arguments)};
 installRoom();
 const pass=window.passHero32521;
 if(pass)window.passHero32521=function(){
  if(W.pendingHoldLineDeparture(G(),controlledHero())){log('Answer the pending departure choice before ending your turn.');return false}
  if(globalThis.ascDragonLanceSkewerRuntime1061?.busy())return false;
  if(W.q058NeedsChoice(G())){log('Choose the three Sites you will defend before ending your turn.');return false}
  return pass.apply(this,arguments);
 };
 const spendReaction=window.spendExtraReaction;
 if(spendReaction)window.spendExtraReaction=function(hero,card){
  const game=G(),wand=window.ascWandShadows1061,unit=S.body(game,hero);
  const before=num(unit?.actions),from=W.key(S.position(game,hero));
  const valid=card?.id!=='H013-017'&&wand?.ownsReactionSpell(hero,card)&&S.wearWeapon(game,hero,'EQ072')&&
   before-num(unit?.attackOnlyActions)>=card.cost&&unit.hand?.some(held=>held.uid===card.uid&&held.id===card.id);
  const enemy=enemyAttack?.en||enemyTurns.at(-1)?.enemy;
  const result=spendReaction.apply(this,arguments);
  if(valid&&result&&G()===game&&before-num(unit.actions)===card.cost&&
     unit.discard?.some(discarded=>discarded.uid===card.uid))
   shadowReactions.push({game,hero,enemy,card,paid:{from,before,after:num(unit.actions)}});
  return result;
 };
 const questAction=window.genericQuestAction;window.genericQuestAction=function(kind){if(G()?.campaign?.currentQuest==='Q030'&&kind==='primary')return chainLock();return questAction.apply(this,arguments)};
 const credit=window.creditKill3259;if(credit)window.creditKill3259=function(h,en){if(en?.noXp1074||en?.noLoot1074){log((en.name||'Summon')+' is Summoned: no XP or loot.');return}return credit.apply(this,arguments)};
 const busy0=window.busy;
 window.busy=function(options){return window.ascHeroCardParity33611?.mastersHuntChoiceOpen(G())||
  (!options?.forVaelisSpellEcho1061&&localVaelisEchoPending1061())||
  busy0.apply(this,arguments)||!!timeShiftHolder1061(G())||
  !!currentSoloFrostNovaMoves1061(G())||!!globalThis.ascDragonLanceSkewerRuntime1061?.busy()||!!W.steelSpearForcedPending1061(G())||!!window.ascCombat33621?.lungingRubblePending?.()};
 const render0=window.render;window.render=function(){if(rendering)return render0.apply(this,arguments);rendering=true;try{patchCatalog();ensure();const r=render0.apply(this,arguments);controls();renderLastCitadelDamage1061();renderDrivingAssault1061();renderHoldLineDeparture();renderMaulChoice();renderArcLightningChoice();renderTidalPull();renderKeepBack1061();renderForcedCountermeasure();renderForcedFallen();renderSteelSpearForced1061();renderTimeStop1061();renderArchmageEcho1061();renderRecklessMomentum1061();globalThis.ascDragonLanceSkewerRuntime1061?.render();renderRelentlessFury1061();renderTitanFollowUp1061();renderRampage1061();syncTimeShift1061();if(!soloFrostNovaChoice1061&&currentSoloFrostNovaMoves1061(G()))queueMicrotask(()=>void resumeSoloFrostNova1061());if(!boundObjectiveRoom()){if(G()?.campaign?.currentQuest==='Q054')syncQuestChoices();syncCoordinatedStrike1061();syncHeroicCharge1061()}const release=document.querySelector('.frontVersion32714');if(release)release.textContent='v10.78';return r}finally{rendering=false}};
 const init0=window.init;window.init=function(){const out=init0.apply(this,arguments);ensure();return out};
 const complete=window.encounterCompletion320;if(complete)window.encounterCompletion320=function(){const token=G()?.activeEncounter320?.token,out=complete.apply(this,arguments);if(token&&!G()?.activeEncounter320?.token){W.encounterEnd(G(),options());scheduleDrain()}return out};
 const command=ascMechanics33621.command;ascMechanics33621.command=async function(op,args,h){if(op==='ENEMY_INTERACT_1074'&&!online())return interact(args.interaction?.kind||args.kind,args.interaction?.id||args.id);if(op==='Q030_CHAIN_LOCK_1074'&&!online())return chainLock(args.lockId);return command.apply(this,arguments)};
 installed=true;ensure();
}
async function choosePaidCardMovement1061(game,rules,card,choices,inquiry,getContext){
 const hero=rules.hero,picker=window.ascGameChoice,signal=inquiry.signal;
 const selectedKey=await picker.choose({title:`${card.name}: Choose a destination`,message:'Choose a connected revealed Location.',signal,
  options:choices.map(row=>({id:row.key,label:row.t.name,description:row.cost?`+${row.cost} Action${row.cost===1?'':'s'} for movement`:undefined}))});
 const selected=choices.find(row=>row.key===selectedKey);
 const current=()=>selected&&!signal.aborted&&inquiry.current()&&rules.moves(game,hero,card.uid,getContext()).some(row=>
  row.key===selectedKey&&row.t===selected.t&&row.cost===selected.cost);
 if(!current())return null;
 const entry={},tile=selected.t;
 const fogApplies=()=>tile.id==='L043'&&tile.hiddenMovementByHero33627?.[hero]!==game.round;
 const growthApplies=()=>S.body(game,'Thorne')?.hp>0&&W.key(S.position(game,'Thorne'))===selectedKey&&
  game.heroAbilityRuntime3362?.round?.['Thorne::Wild Growth']!==game.round;
 const needsFog=fogApplies(),canGrow=growthApplies();
 if(needsFog){
  entry.fog=await picker.choose({title:'Foggy Meadow',message:'Choose your Hidden Movement benefit.',signal,
   options:[{id:'Hidden',label:'Gain Hidden'},{id:'Armor',label:'Gain +1 Armor'}]});
  if(!entry.fog||!current())return null;
 }
 if(canGrow)entry.wildGrowth=await picker.confirm({title:'Wild Growth',message:`Give ${heroDisplayName(hero)} Regenerating?`,
  acceptLabel:'Give Regenerating',declineLabel:'Skip Wild Growth',signal});
 if(!current()||fogApplies()!==needsFog||growthApplies()!==canGrow)return null;
 return {cardUid:card.uid,tileKey:selectedKey,entryChoices:{[hero]:entry}};
}
let drivingAssaultBusy1061=false;
function drivingAssaultContext1061(){
 const game=G(),h='Aldric';
 return {turnHero:online()?window.ascRoomTurn33618?.state()?.turnHero:controlledHero(),
  pending:!!(pLoc||pSearch||pEnc||immediatePending||maulChoice()||window.ascHealingSummonsRules33627?.hasPending(game,h))};
}
function takeCardMoveTempo1061(hero,enemy,frame){
 const game=G();
 if(frame?.attackerId!==hero||!frame.equipmentMelee1061||frame.targetUid!==W.uid(game,enemy)||
    !W.starterAttackBonuses(game,hero,enemy,{...frame,melee:true}).includes('EQ143'))return 0;
 W.recordStarterAttackBonuses(game,hero,['EQ143'],frame.eventId);
 log(W.starterAttackMessages.EQ143);
 return 1;
}
function takeOrdinaryLocalCardTempo1061(hero,enemy,card,frame=heroAttack){
 const game=G(),location=W.find(game,enemy,false);
 if(!location||location.key!==W.key(S.position(game,hero))||!card?.uid||card.speed!=='Action'||frame?.grant||
    !W.ordinaryLocalTempoCard1061(hero,card.id)||frame?.equipmentCard1061!==card.id||
    !cardHand(hero).some(held=>held.id===card.id&&held.uid===card.uid))return 0;
 return takeCardMoveTempo1061(hero,enemy,frame);
}
function takeDrivingAssaultTempo1061(enemy,cardUid){
 const frame=heroAttack;
 if(frame?.equipmentCard1061!=='H001-005'||frame.drivingAssaultCard1061?.cardUid!==cardUid||
    !drivingAttackReady1061(enemy,cardUid))return 0;
 return takeCardMoveTempo1061('Aldric',enemy,frame);
}
function takeShieldChargeTempo1061(enemy,card){
 const game=G(),frame=heroAttack;
 if(card?.id!=='H001-006'||!card.uid||frame?.shieldChargeCardUid1061!==card.uid||
    !cardHand('Aldric').some(held=>held.id===card.id&&held.uid===card.uid)||
    W.find(game,enemy,false)?.key!==W.key(S.position(game,'Aldric')))return 0;
 return takeCardMoveTempo1061('Aldric',enemy,frame);
}
function takeHeroicChargeTempo1061(hero,enemy,frame){
 const game=G(),charge=Charge.current(game);
 if(!frame?.equipmentMelee1061||heroicChargeBasicActor!==hero||charge?.stage!=='attack'||charge.attacker!==hero||
    !charge.movers?.includes(hero)||!game.heroDiscard?.some(card=>card.id===Charge.cardId&&card.uid===charge.cardUid)||
    W.heroicChargeTarget1061(game,charge,hero,frame)?.en!==enemy)return 0;
 if(boundObjectiveRoom()){
  const grant=frame.grant;
  if(!grant?.heroicCharge||grant.cardId!==Charge.cardId||grant.cardUid!==charge.cardUid||
     grant.byHero!=='Aldric'||grant.resolutionId!==charge.id)return 0;
 }
 const weapon=game.equipped?.[hero]?.Weapon;
 const range=weapon&&S.wearWeapon(game,hero,weapon)?globalThis.ascEnemyHeroAttack1074.equipment[weapon]?.range:null;
 if(/ranged|long range/i.test(range||''))return 0;
 return takeCardMoveTempo1061(hero,enemy,frame);
}
function takeOwnHeroicChargeTempo1061(enemy){
 return takeHeroicChargeTempo1061('Aldric',enemy,heroAttack);
}
function drivingAttackReady1061(enemy,cardUid){
 const game=G(),rules=globalThis.ascAldricDrivingAssault1061,stage=rules?.current(game);
 if(!stage||stage.cardUid!==cardUid||controlledHero()!=='Aldric'||boundObjectiveRoom()&&!online()||
    paidLocalStrikePending1061?.game===game)return false;
 return !!rules.attack(game,'Aldric',{id:stage.id,enemyId:enemy.roomEnemyId3301||W.uid(game,enemy)},drivingAssaultContext1061());
}
async function beginDrivingAssault1061(card){
 const game=G(),rules=globalThis.ascAldricDrivingAssault1061,hero='Aldric';
 if(!game||!rules||drivingAssaultBusy1061||boundObjectiveRoom()&&!online()||busy())return false;
 const choices=rules.moves(game,hero,card.uid,drivingAssaultContext1061());
 if(!choices.length){log('Driving Assault needs 2 Actions, any movement costs, and a connected Location with a visible Enemy.');return false}
 const inquiry=beginEntryCardChoice1061(game,hero,card);
 if(!inquiry)return false;
 try{
  const request=await choosePaidCardMovement1061(game,rules,card,choices,inquiry,drivingAssaultContext1061);
  if(!request||!inquiry.current())return false;
  drivingAssaultBusy1061=true;
  const result=online()?await window.ascMechanics33621?.command('DRIVING_ASSAULT_MOVE_1061',request,hero):
   rules.move(game,hero,request,options({...drivingAssaultContext1061(),commandId:crypto.randomUUID()}));
  if(!result||result.error){if(result?.error&&!boundObjectiveRoom())log(result.error);return false}
  if(!online()){
   const [movement]=result.enemyEntries1074;
   const [x,y]=movement.fromKey.split(',').map(Number),[tx,ty]=request.tileKey.split(',').map(Number);
   window.ascPartyResourceEntry1058?.(hero,{x,y},{x:tx,y:ty});
  }
  if(result?.entryReceipt){
   await window.ascHealingSummons33627?.resolvePassives(hero);
   await window.ascHealingSummons33627?.processEntry(result.entryReceipt);
  }
  return result;
 }finally{inquiry.release();drivingAssaultBusy1061=false;render();mpScheduleState()}
}
async function chooseDrivingAssault1061(tileKey){
 const game=G(),rules=globalThis.ascAldricDrivingAssault1061,stage=rules?.current(game);
 if(!stage||drivingAssaultBusy1061||boundObjectiveRoom()&&!online())return false;
 const request={moveId:stage.id,tileKey};
 drivingAssaultBusy1061=true;
 try{
  let result;
  if(online())result=await window.ascMechanics33621?.command('DRIVING_ASSAULT_CHOICE_1061',request,'Aldric');
  else{
   result=rules.choose(game,'Aldric',request,options(drivingAssaultContext1061()));
   if(result?.error)log(result.error);
   else{
    const entry=result.forcedEnemyEntry,enemy=entry&&W.find(game,entry.enemyId,false)?.en;
    const arrival=entry&&{...entry,entryId:stage.id,sourceHero:'Aldric'};
    if(enemy?.hp>0&&!await localForcedCountermeasure(game,enemy,arrival))
     await commandTheFallen(enemy,[entry.from,entry.to],stage.id);
    if(G()!==game)return false;
    if(enemy?.hp>0)W.stageSteelSpearForced1061(game,enemy,arrival);
    await drain();
   }
  }
  return result;
 }finally{drivingAssaultBusy1061=false;render();mpScheduleState()}
}
function renderDrivingAssault1061(){
 const game=G(),rules=globalThis.ascAldricDrivingAssault1061,old=document.getElementById('drivingAssault1061');
 const stage=controlledHero()==='Aldric'&&rules?.current(game);
 if(!stage){old?.remove();return}
 const panel=old||document.createElement('div');
 panel.id='drivingAssault1061';panel.className='panel';
 panel.setAttribute('role','group');panel.setAttribute('aria-label','Driving Assault');
 if(!old)document.getElementById('questObjectiveStatus')?.after(panel);
 panel.replaceChildren();
 const context=drivingAssaultContext1061(),disabled=drivingAssaultBusy1061||paidLocalStrikePending1061?.game===game||
  boundObjectiveRoom()&&(!online()||context.turnHero!=='Aldric')||context.pending;
 const button=(label,fn)=>{
  const element=document.createElement('button');element.type='button';element.textContent=label;element.disabled=disabled;
  element.onclick=fn;panel.append(element);
 };
 if(stage.stage==='attack'){
  const targets=rules.targets(game,'Aldric');
  if(!targets.length){button('Finish Driving Assault',()=>chooseDrivingAssault1061(null));return}
  for(const {en} of targets)button(`Attack ${en.name} · ${en.hp} Health`,()=>{
   const current=rules.current(game,'Aldric');
   if(G()!==game||current?.id!==stage.id||current.stage!=='attack'||drivingAssaultBusy1061||!drivingAttackReady1061(en,stage.cardUid))return false;
   return window.playCard('Driving Assault',en,{id:rules.cardId,uid:stage.cardUid,name:'Driving Assault',cost:0});
  });
 }else{
  for(const edge of rules.destinations(game,'Aldric'))button('Move Enemy to '+game.tiles[edge.key].name,()=>chooseDrivingAssault1061(edge.key));
  button('Leave Enemy in place',()=>chooseDrivingAssault1061(null));
 }
}

let rampageBusy1061=false,rampagePrompted1061=null,rampageManual1061=null;
function rampageContext1061(){return {turnHero:online()?window.ascRoomTurn33618?.state()?.turnHero:controlledHero()}}
async function playGarrukRampage1061(card){
 const game=G(),rules=window.ascGarrukRampage1061,hero='Garruk';
 if(!game||!rules||rampageBusy1061||boundObjectiveRoom()&&!online()||busy())return false;
 const choices=rules.moves(game,hero,card.uid,rampageContext1061());
 if(!choices.length){log('Rampage needs 2 Actions and a connected revealed Location with a visible Enemy.');return false}
 const inquiry=beginEntryCardChoice1061(game,hero,card);
 if(!inquiry)return false;
 try{
  const request=await choosePaidCardMovement1061(game,rules,card,choices,inquiry,rampageContext1061);
  if(!request||!inquiry.current())return false;
  rampageBusy1061=true;
  let result;
  if(online())result=await window.ascMechanics33621?.command('GARRUK_RAMPAGE_MOVE_1061',request,hero);
  else{
   result=rules.move(game,hero,request,options({...rampageContext1061(),commandId:crypto.randomUUID()}));
   if(result.error){log(result.error);return false}
   const [movement]=result.enemyEntries1074,[x,y]=movement.fromKey.split(',').map(Number),[tx,ty]=request.tileKey.split(',').map(Number);
   window.ascPartyResourceEntry1058?.(hero,{x,y},{x:tx,y:ty});
  }
  if(result?.error)return false;
  if(result?.entryReceipt){
   await window.ascHealingSummons33627?.resolvePassives(hero);
   await window.ascHealingSummons33627?.processEntry(result.entryReceipt);
  }
  return result;
 }finally{inquiry.release();rampageBusy1061=false;render();mpScheduleState()}
}
function rampageStageReady1061(game,rules){
 const hero=rules.hero;
 return G()===game&&controlledHero()===hero&&!busy()&&!rules.eligible(game,hero,rampageContext1061())&&
  (!boundObjectiveRoom()||online()&&mpJoinReady&&window.ascRoomTurn33618?.canTakeNormalAction(hero)===true);
}
async function chooseRampageAttack1061(game,rules,id,stage,hero){
 const controller=new AbortController(),room=mpRoom,mode=mpMode,hosted=boundObjectiveRoom();
 const scope=W.scope(game),turn=S.activationToken(game,hero),activation=window.ascRoomTurn33618?.state()?.activationSeq;
 const paid=rules.current(game,hero),cardUid=paid?.cardUid,tileKey=paid?.tileKey;
 const current=()=>{
  const live=G();if(!live)return null;
  const receipt=rules.current(live,hero);
  // Room state packets can replace the board while preserving the very same paid attack.
  if(controller.signal.aborted||!rampageStageReady1061(live,rules)||mpRoom!==room||mpMode!==mode||W.scope(live)!==scope||
   S.activationToken(live,hero)!==turn||receipt?.id!==id||receipt.stage!==stage||receipt.cardUid!==cardUid||receipt.tileKey!==tileKey||
   W.key(S.position(live,hero))!==tileKey||
   (hosted?mpRole!==hero||window.ascRoomTurn33618?.state()?.activationSeq!==activation:live!==game))return null;
  return live;
 };
 const monitor=setInterval(()=>{if(!current())controller.abort()},100);
 try{
  const offered=current();if(!offered)return;
  const enemyId=row=>row.en.roomEnemyId3301||row.uid;
  const targets=rules.targets(offered,hero);
  const title=stage==='primary'?'Rampage: Choose an Enemy for the +2 Attack':'Rampage: Choose another Enemy for the Basic Attack';
  const choice=targets.length?await window.ascGameChoice.choose({title,signal:controller.signal,
   options:targets.map(row=>({id:enemyId(row),label:row.en.name,description:`${row.en.hp} Health`}))}):null;
  const live=current();if(!live)return;
  const selected=targets.find(row=>enemyId(row)===choice);
  const available=rules.targets(live,hero);
  const reviewed=choice===null?targets.length===0&&available.length===0:
   selected&&available.some(row=>row.key===selected.key&&enemyId(row)===choice&&(hosted||row.en===selected.en));
  if(!reviewed){
   rampageManual1061=`${id}:${stage}`;return;
  }
  const request={moveId:id,enemyId:choice};
  rampageBusy1061=true;
  if(hosted){
   const result=await window.ascMechanics33621?.command('GARRUK_RAMPAGE_STRIKE_1061',request,hero);
   if(result?.error)rampageManual1061=`${id}:${stage}`;
  }else{
   let result;
   damageDepth++;
   try{result=rules.strike(game,hero,request,options({turnHero:hero,credit:enemy=>window.creditKill3259?.(hero,enemy,'Rampage')}))}
   finally{damageDepth--;scheduleDrain()}
   if(result.error){log(result.error);rampageManual1061=`${id}:${stage}`}
   else if(!rules.current(game,hero)&&!window.ascGarrukTitan1061?.pending(game,hero))window.checkGenericQuestObjective?.();
  }
 }finally{
  clearInterval(monitor);controller.abort();
  const committed=rampageBusy1061;
  rampageBusy1061=false;rampagePrompted1061=null;render();
  if(committed)mpScheduleState();
 }
}
function renderRampage1061(){
 const game=G(),rules=window.ascGarrukRampage1061,hero='Garruk';
 if(!game||!rules||rampageBusy1061||!rampageStageReady1061(game,rules))return;
 const stage=rules.current(game,hero),id=stage&&`${stage.id}:${stage.stage}`;
 let resume=document.querySelector('#rampageResume1061');
 if(!id||rampageManual1061!==id)resume?.remove();
 if(!id||rampagePrompted1061)return;
 if(rampageManual1061===id&&W.wargHunterAttackBlocked(game,hero)){rampageManual1061=null;resume?.remove()}
 if(rampageManual1061===id){
  if(!resume){
   resume=document.createElement('button');resume.id='rampageResume1061';resume.type='button';resume.textContent='Choose Rampage target';
   resume.onclick=()=>{rampageManual1061=null;resume.remove();renderRampage1061()};
   document.querySelector('#attack')?.insertAdjacentElement('afterend',resume);
  }
  return;
 }
 rampagePrompted1061=id;
 const moveId=stage.id,strikeStage=stage.stage;
 queueMicrotask(()=>{chooseRampageAttack1061(game,rules,moveId,strikeStage,hero).catch(error=>log(error.message))});
}
async function chooseGarrukFollowUp1061(game,hero,rules,offer,ability,label){
 const round=game.round,phase=game.phase,scope=W.scope(game),room=mpRoom,hosted=online();
 const activation=S.activationToken(game,hero);
 const current=()=>G()===game&&game.round===round&&game.phase===phase&&W.scope(game)===scope&&
  mpRoom===room&&online()===hosted&&(!boundObjectiveRoom()||hosted)&&
  controlledHero()===hero&&S.activationToken(game,hero)===activation&&
  (!hosted||mpJoinReady&&window.ascRoomTurn33618?.state()?.turnHero===hero)&&
  !window.ascMaulOfTheMountain1061?.pending(game).length&&rules.pending(game,hero)?.id===offer.id;
 if(!current())return null;
 const targets=rules.targets(game);
 if(!targets.length)return {offerId:offer.id,targetId:null};
 const controller=new AbortController();
 const monitor=setInterval(()=>{if(!current())controller.abort()},100);
 try{
  const targetId=await window.ascGameChoice.choose({title:ability,message:label,
   options:targets.map(target=>({id:target.id,label:target.name,description:`${target.hp} Health`})),
   cancelLabel:'Decline extra Attack',signal:controller.signal});
  if(!current()||controller.signal.aborted)return null;
  return {offerId:offer.id,targetId};
 }finally{clearInterval(monitor);controller.abort()}
}
let momentumPrompted1061=null;
function renderRecklessMomentum1061(){
 const game=G(),rules=window.ascGarrukRecklessMomentum1061,hero=controlledHero(),offer=rules?.pending(game,hero);
 if(!offer||momentumPrompted1061===offer.id||boundObjectiveRoom()&&!online()||
    window.ascDragonLanceSkewerRuntime1061?.busy(hero)||
    window.ascMaulOfTheMountain1061?.pending(game,hero).length||
    rules.blockedByRampage(game,hero)||window.ascHealingSummonsRules33627?.hasPending(game,hero))return;
 momentumPrompted1061=offer.id;
 queueMicrotask(()=>resolveRecklessMomentum1061(game,rules,offer).catch(error=>log(error.message)));
}
async function resolveRecklessMomentum1061(game,rules,offer){
 const hero=rules.hero,room=mpRoom,mode=mpMode,hosted=boundObjectiveRoom(),controller=new AbortController();
 const scope=W.scope(game),turn=window.ascRoomTurn33618?.state()?.activationSeq;
 const current=()=>{
  const live=G(),row=rules.pending(live,hero);
  if(!row||controller.signal.aborted||W.scope(live)!==scope||mpRoom!==room||mpMode!==mode||
     online()!==hosted||controlledHero()!==hero||row.id!==offer.id||row.fromKey!==offer.fromKey||
     row.activation!==offer.activation||rules.blockedByRampage(live,hero)||
     (hosted?!mpJoinReady||mpRole!==hero||window.ascRoomTurn33618?.state()?.activationSeq!==turn:live!==game))return null;
  return live;
 };
 const monitor=setInterval(()=>{if(!current())controller.abort()},100);
 let result;
 try{
  const opening=current();
  if(!opening)return;
  const options=rules.moves(opening,hero);
  const tileKey=options.length?await window.ascGameChoice.choose({
   title:'Reckless Momentum',message:'Garruk defeated an Enemy. Choose a connected Location for the free Move.',
   options:options.map(move=>({id:move.tileKey,label:move.name,
    ...(move.cost?{description:`${move.cost} additional Action${move.cost===1?'':'s'}`}:{})})),
   cancelLabel:'Decline free Move',signal:controller.signal,
  }):null;
  const live=current();
  if(!live)return;
  const choices={};
  if(tileKey){
   const entry=window.ascQuickStrike1061.entryOptions(live,hero,tileKey);
   if(entry.fog){
    choices.fog=await window.ascGameChoice.choose({title:'Foggy Meadow: Choose a Movement benefit',
     options:[{id:'Hidden',label:'Gain Hidden'},{id:'Armor',label:'Gain +1 Armor'}],cancelLabel:'Decline free Move',signal:controller.signal});
   }
   if((!entry.fog||choices.fog)&&entry.wildGrowth&&current()){
    choices.wildGrowth=await window.ascGameChoice.confirm({title:'Wild Growth: Grant Regenerating?',
     acceptLabel:'Grant Regenerating',declineLabel:'Skip Regenerating',signal:controller.signal});
   }
   if(!current()||controller.signal.aborted)return;
   if(entry.fog&&!choices.fog)result={cancelled:true};
  }
  const request={offerId:offer.id,tileKey:result?.cancelled?null:tileKey,choices};
  if(hosted)result=await window.ascMechanics33621.command(rules.op,request,hero);
  else{
   const from=offer.fromKey.split(',').map(Number);
   result=rules.decide(game,hero,request,{log,random:Math.random});
   if(result.moved&&G()===game){
    const [x,y]=from,[nx,ny]=tileKey.split(',').map(Number);
    window.ascPartyResourceEntry1058?.(hero,{x,y},{x:nx,y:ny});
    await window.ascHealingSummons33627?.resolvePassives?.(hero);
    if(result.entryReceipt)await window.ascHealingSummons33627?.processEntry?.(result.entryReceipt);
   }
  }
  if(result?.error&&!hosted)log(result.error);
 }finally{
  clearInterval(monitor);controller.abort();
  if(momentumPrompted1061===offer.id)momentumPrompted1061=null;
  if(result&&!result.error){
   if(!hosted)window.ascMechanics33621?.localPendingExtra(hero);
   render();mpScheduleState();
  }
 }
}
let furyPrompted1061=null;
function renderRelentlessFury1061(){
 const rules=window.ascGarrukRelentlessFury1061,game=G(),h=controlledHero(),offer=rules?.pending(game,h);
 if(!offer||window.ascGarrukRecklessMomentum1061?.pending(game,h)||window.ascMaulOfTheMountain1061?.pending(game).length||furyPrompted1061===offer.id||boundObjectiveRoom()&&!online()||
    window.ascDragonLanceSkewerRuntime1061?.busy(h)||
    online()&&window.ascRoomTurn33618?.state()?.turnHero!==h||
    window.ascHealingSummonsRules33627?.hasPending(game,h))return;
 furyPrompted1061=offer.id;
 queueMicrotask(async()=>{
  if(game!==G()){furyPrompted1061=null;renderRelentlessFury1061();return}
  if(window.ascMaulOfTheMountain1061?.pending(game).length){furyPrompted1061=null;return}
  if(rules.pending(game,h)?.id!==offer.id)return;
  const request=await chooseGarrukFollowUp1061(game,h,rules,offer,'Relentless Fury',
   'Choose a different Enemy here for the free Basic Attack.');
  if(!request){if(furyPrompted1061===offer.id)furyPrompted1061=null;return}
  let result;
  if(online())result=await window.ascMechanics33621?.command('GARRUK_RELENTLESS_FURY_1061',request,h);
  else{
   damageDepth++;
   try{result=rules.resolve(game,h,request,options({turnHero:h,credit:enemy=>window.creditKill3259(h,enemy,'Relentless Fury')}))}
   finally{damageDepth--;scheduleDrain()}
   if(result?.error)log(result.error);
  }
  if(result?.error&&rules.pending(game,h)?.id===offer.id)furyPrompted1061=null;
  if(!result?.error){
   if(!online())window.ascMechanics33621?.localPendingExtra(h);
   window.checkGenericQuestObjective?.();render();mpScheduleState();
  }
 });
}
let titanPrompted1061=null;
function renderTitanFollowUp1061(){
 const titan=window.ascGarrukTitan1061,game=G();
 if(!game)return;
 const offer=titan?.pending(game,controlledHero());
 if(!offer||window.ascGarrukRecklessMomentum1061?.pending(game,'Garruk')||window.ascMaulOfTheMountain1061?.pending(game).length||window.ascGarrukRelentlessFury1061?.pending(game,'Garruk')||titanPrompted1061===offer.id||
    window.ascDragonLanceSkewerRuntime1061?.busy('Garruk')||
    online()&&window.ascRoomTurn33618?.state()?.turnHero!=='Garruk')return;
 titanPrompted1061=offer.id;
 queueMicrotask(async()=>{
  if(game!==G()){titanPrompted1061=null;renderTitanFollowUp1061();return}
  if(window.ascMaulOfTheMountain1061?.pending(game).length){titanPrompted1061=null;return}
  if(titan.pending(game,'Garruk')?.id!==offer.id)return;
  const request=await chooseGarrukFollowUp1061(game,'Garruk',titan,offer,'Titan Unbound',
   'Choose a different Enemy here for the extra Basic Attack.');
  if(!request){if(titanPrompted1061===offer.id)titanPrompted1061=null;return}
  let result;
  if(online())result=await window.ascMechanics33621?.command('TITAN_UNBOUND_EXTRA_1061',request,'Garruk');
  else{
   damageDepth++;
   try{result=titan.resolve(game,'Garruk',request,{turnHero:'Garruk',log,credit:enemy=>window.creditKill3259?.('Garruk',enemy,'Titan Unbound')})}
   finally{damageDepth--;scheduleDrain()}
   if(result?.error)log(result.error);
  }
  if(result?.error&&titan.pending(game,'Garruk')?.id===offer.id)titanPrompted1061=null;
  if(!result?.error){if(!online())window.ascMechanics33621?.localPendingExtra('Garruk');window.checkGenericQuestObjective?.();render();mpScheduleState()}
 });
}
function localRowanOneShot1061(pick){
 const gg=G();
 if(!gg||online()||controlledHero()!=='Rowan')return {error:'Start Rowan’s own Hero turn.'};
 const armed=globalThis.ascRowanOneShot1061;
 damageDepth++;
 try{
  const result=armed.resolve(gg,'Rowan',pick,{turnHero:'Rowan',pending:busy(),
   log,credit:enemy=>window.creditKill3259?.('Rowan',enemy,'One Shot, One Legend')});
  if(!result.error){window.checkQ001Objective?.();window.checkGenericQuestObjective?.();render();mpScheduleState()}
  return result;
 }finally{damageDepth--;scheduleDrain()}
}
function localLucienStorm1061(request){
 const gg=G();
 if(!gg||online()||controlledHero()!=='Lucien')return {error:'Start Lucien’s own Hero turn.'};
 damageDepth++;
 try{
  const result=window.ascLucienStorm1061.resolve(gg,'Lucien',request,{turnHero:'Lucien',prompts:busy(),
   log,credit:enemy=>window.creditKill3259('Lucien',enemy,'Storm of Blades')});
  if(!result.error){if(result.enemyDamage?.some(hit=>hit.removed)){
   window.checkQ001Objective?.();window.checkGenericQuestObjective?.();
  }render();mpScheduleState()}
  return result;
 }finally{damageDepth--;scheduleDrain()}
}
function localPerfectSequence1061(request){
 const game=G(),hero='Kael';
 if(!game||boundObjectiveRoom()||controlledHero()!==hero)return {error:'Start Kael’s own Hero turn.'};
 damageDepth++;
 try{
  const result=window.ascKaelPerfectSequence1061.resolve(game,hero,request,options({
   turnHero:game.activeHero,pending:busy()||window.ascHealingSummonsRules33627?.hasPending(game,hero),
   commandId:crypto.randomUUID(),credit:enemy=>window.creditKill3259(hero,enemy,'Perfect Sequence')}));
  if(result.error)return result;
  if(result.enemyDamage.some(hit=>hit.removed)){window.checkQ001Objective?.();window.checkGenericQuestObjective?.()}
  render();mpScheduleState();
  return result;
 }finally{damageDepth--;scheduleDrain()}
}
async function kaelBeyondMotion1061(request){
 const gg=G(),hero='Kael';
 if(!gg||controlledHero()!==hero||boundObjectiveRoom()&&!online())return {error:'Start Kael’s own Hero turn.'};
 let result;
 if(online())result=await window.ascMechanics33621?.command('KAEL_BEYOND_MOTION_1061',request,hero);
 else{
  damageDepth++;
  try{
   result=window.ascKaelBeyondMotion1061.resolve(gg,hero,request,options({turnHero:hero,pendingEffect:busy(),
    commandId:crypto.randomUUID(),credit:enemy=>window.creditKill3259(hero,enemy,'Beyond Motion')}));
   if(result.error)return result;
   for(const move of result.enemyEntries1074||[]){
    const [x,y]=move.fromKey.split(',').map(Number),[tx,ty]=move.toKey.split(',').map(Number);
    window.ascPartyResourceEntry1058?.(hero,{x,y},{x:tx,y:ty});
   }
  }finally{damageDepth--;scheduleDrain()}
 }
 if(result?.error)return result;
 if(result?.entryReceipt){
  await window.ascHealingSummons33627?.resolvePassives(hero);
  await window.ascHealingSummons33627?.processEntry(result.entryReceipt);
 }
 if(!online()&&result?.enemyDamage?.some(hit=>hit.removed)){
  window.checkQ001Objective?.();window.checkGenericQuestObjective?.();
 }
 render();mpScheduleState();
 return result;
}
window.ascEnemyRuntime1074={earlyForgeHeat1061,steelSpearBrace1061,glaiveSweepingArcPrimary1061,settleGlaiveSweepingArc1061,recordImmediatePatienceDefeat,soloDeathPatienceAttackPending,deflectReaction1061,dodgeRollReaction1061,q010DodgeRoll1061,q010DodgeRollPriorCasualty1061,finishDodgeRoll1061,playCoordinatedStrike1061,playHeroicCharge1061,sidestepReaction1061,kaelBeyondMotion1061,localPerfectSequence1061,localRowanOneShot1061,localLucienStorm1061,dragonsteelWindow,selectDragonStrike,equipmentAttackId:()=>heroAttack?.eventId,equipmentAttackSource:()=>heroAttack,ready:()=>installed,mastersHuntAttack:(...args)=>window.mastersHuntAttack1061?.(...args),handles,context,begin,finish,activate,resolveAttack,blinkReaction1061,legacyHoldTheLine1061,legacyHoldTheLineEntry1061,scriptedHoldTheLine1061,scriptedAldricDefense1061,energyShieldAttack1061,soloFinalBellRiposte1061,aldricProtectionChoice1061,q010BallistaRedirect1061,q010BallistaInterpose1061,q010BallistaBrace1061,chooseLyraTiming,uncannyReflexesStrike,fireExplosiveBolt,explosiveBoltTargetAllowed,dragonfireOverwatch,offerMaleficEcho,phaseStart:async()=>{ensure();W.phaseStart(G(),options());await drain()},phaseEnd:async()=>{W.phaseEnd(G(),options());await drain()},
 closeGuardAttackArmor1061,settleCloseGuardAttack1061,
 ownsStormcleaverCounter1061,
 lavaVentReveal:(tileKey,hero)=>W.lavaVentReveal(G(),tileKey,hero,options()),
 lavaVentRoundEnd:async()=>{const result=W.lavaVentRoundEnd(G(),options({heroDefeat:window.handleHeroZero}));await drain();return result},
 interact,commandTheFallen,automaticCountermeasure,staticReprisalAttack1061,deferStarterCounter1061,payFinalObjectiveAttack,q072Ward,q072WardEligibility,chainLock,q010AttackFortress,q033Node,q035Lift,q038Action,q012BannerDestroyed,q039Vein,q048Root,q048CanRecoverTrinket,q048RecoverTrinket,q052Repair,q052RepairEligibility,q053ResolveAnchor,q053AnchorEligibility,covenantObjective,covenantObjectiveEligibility,q054Bell,q054BellEligibility,q056RestoreLens,q056LensEligibility,q057DamageAnchor,q057AnchorEligibility,q058ChooseSites,q058SaveSite,q058SiteEligibility,q060DamageChain,q060ChainEligibility,forceEnemy,entryLoot,drain,takeAldricDefeatPayment1061,reservePaidLocalStrike1061,beginDrivingAssault1061,drivingAttackReady1061,takeDrivingAssaultTempo1061,takeOrdinaryLocalCardTempo1061,takeShieldChargeTempo1061,takeOwnHeroicChargeTempo1061,owesAldricDefeatCredit1061:enemy=>aldricDefeatPayment1061?.enemy===enemy&&aldricDefeatPayment1061.game===G()||paidLocalStrikePending1061?.enemy===enemy&&paidLocalStrikePending1061.game===G(),pending:()=>pending.length||draining||immediatePending||choiceWaiters.size>0,ensure,damage:incoming,arcaneMissileDamage1061,canDeferArcaneMissile1061,queueArcaneMissileChoice1061,reserveArcaneMissile1061,arcaneMissileRoomPending1061,beginTwinBlades1061,withEtchedEquipmentAttack,withEtchedCardContinuation,etchedWandCastClaim,etchedWandCastUsed,apprenticeCastClaim,apprenticeCastUsed,apprenticeQuickCastClaim,spellweaverCastClaim,spellweaverCastUsed,runicVaelisProgression1061,runicVaelisParallel1061,runicVaelisSpellClaim1061,runicCardCombatPending,duelistTempoCard1061,timeStopFreeCard1061,timeStopUtilityClaim1061,realityEchoCard1061,realityUtilityClaim1061,noteWhetstone,noteOwlbearFletching,objectiveDamage:(obj,n,h)=>W.objectiveDamage(G(),obj,n,h,options()),objectiveAfterDamage:(obj,n,h)=>W.objectiveAfterDamage(G(),obj,n,h,options())};
Object.assign(window.ascEnemyRuntime1074,{namedBasicWandFollowUpType1061,namedBasicWandFollowUp1061,
 handlesStormBowChainShot1061:hero=>[basicWandCapture1061,basicWandPending1061].some(
  capture=>capture?.game===G()&&capture.hero===hero&&!!(capture.followUp.stormBowBasic1061||capture.followUp.stormBowCard1061)),
 finishNamedLightning1061,hasNamedLightningDefeat1061,withCorpseExplosionArea1061,withHeldArea1061,reserveHeldAreaCombat1061,withMordrenSpell1061,reserveMordrenSpell1061,reserveSacrificialAttack1061,archmageEchoFreeCard1061});
Object.assign(window.ascEnemyRuntime1074,{canPlaySoloFrostNova1061,playSoloFrostNova1061,
 playRoomInfernoOverload1061,holdingInferno1061,holdingInfernoOverload1061,withInfernoArea1061,withFlameWaveArea1061,flameWaveAreaResolving1061,
 playRoomLightningLanceOverload1061,holdingLightningLanceOverload1061});
window.ascEnemyRuntime1074.waitForOrbFireStasis1061=waitForOrbFireStasis1061;
window.ascEnemyRuntime1074.waitForNightstalkerRotCloud1061=waitForNightstalkerRotCloud1061;
window.ascEnemyRuntime1074.localFreeMoveQuote1061=localFreeMoveQuote1061;
window.ascEnemyRuntime1074.unyieldingStandRedirect1061=unyieldingStandRedirect1061;
window.ascEnemyRuntime1074.soloWolfPackDefeat1061=soloWolfPackDefeat1061;
window.ascEnemyRuntime1074.roomWolfPackDefeat1061=roomWolfPackDefeat1061;
Object.assign(window.ascEnemyRuntime1074,{retainBasicAttackFrame1061,twinfangPrimaryHit1061,rapidShotPrimaryHit1061,captureBasicAttackEffects1061,resumeBasicAttackEffects1061:scheduleDrain});
Object.assign(window.ascEnemyRuntime1074,{basicDragonStrikePlan1061,stageBasicDragonStrike1061,basicAscendantStrikePlan1061,stageBasicAscendantStrike1061,basicDragonStrikeDecision1061});
Object.assign(window.ascEnemyRuntime1074,{basicRecklessAssaultPlan1061,stageBasicRecklessAssault1061});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
