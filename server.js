const express=require('express');
const http=require('http');
const {WebSocketServer}=require('ws');
const path=require('path');
const fs=require('fs');
const crypto=require('crypto');
const {isDeepStrictEqual}=require('node:util');
const mechanics33621=require('./public/mechanics-rules-33621.js');
const worldTreeBow1061=require('./public/world-tree-bow-1061.js');
const arcaneWard1061=require('./public/arcane-ward-1061.js');
const coordinatedStrike1061=require('./public/coordinated-strike-1061.js');
const heroicCharge1061=require('./public/heroic-charge-1061.js');
const arcaneBarrier1061=require('./public/arcane-barrier-1061.js');
const apprenticeStaff1061=require('./public/apprentice-staff-1061.js');
const apprenticeWand1061=require('./public/apprentice-wand-1061.js');
const blink1061=require('./public/blink-1061.js');
const blinkRoom1061=require('./server/blink-1061.js');
const temporalStasis1061=require('./public/temporal-stasis-1061.js');
const temporalStasisRoom1061=require('./server/temporal-stasis-1061.js');
const spellReflection1061=require('./public/spell-reflection-1061.js');
const spellReflectionRoom1061=require('./server/spell-reflection-1061.js');
const arcaneBarrierRoom1061=require('./server/arcane-barrier-1061.js');
const phaseShift1061=require('./public/phase-shift-1061.js');
const phaseShiftRoom1061=require('./server/phase-shift-1061.js');
const dodgeRoll1061=require('./public/dodge-roll-1061.js');
const dodgeRollRoom1061=require('./server/dodge-roll-1061.js');
const bloodletter1061=require('./server/bloodletter-axe-1061.js');
const automaticCountermeasure1061=require('./public/automatic-countermeasure-1061.js');
const snares33622=require('./public/snare-rules-33622.js');
const downtime33622=require('./public/downtime-rules-33622.js');
const downtimeResources33622=require('./public/downtime-resource-rules-33622.js');
const partyResources1058=require('./public/party-resources-v1058.js');
const partyResourceRoom1058=require('./server/party-resource-room-v1058.js');
const partyResourceSources1058=require('./public/party-resource-sources-v1058.js');
const C1058=require('./public/party-resource-extras-v1058.js');
const resourceEnemies1058=require('./server/party-resource-enemies-v1058.js');
const resourceEnemy1058=id=>resourceEnemies1058[id]?clone3301(resourceEnemies1058[id]):null;
const coreEncounterEnemies1070=require('./server/encounter-core-enemies-v1070.js');
const encounterEnemy1070=id=>resourceEnemy1058(id)||(coreEncounterEnemies1070[id]?clone3301(coreEncounterEnemies1070[id]):null);
const resourceDie1058=sides=>crypto.randomInt(1,sides+1);
function resourceRollEnv1058(){return {roll:resourceDie1058,spawn:(t,id,n)=>{const es=Array.from({length:n},()=>resourceEnemy1058(id)).filter(Boolean);(t.enemies??=[]).push(...es);return es.length;},damage:(g,h,n,source)=>{statusRules33627.heroDamage(g,h,n,{damageType:source==='L033_BURST'||source==='L035_FORGE'?'fire':'physical'});statusRules33627.markHeroDefeated(g,h);},heal:(g,h,n)=>{if(heroHpRead3303(g,h)>0)heroHpWrite3303(g,h,Math.min(questTransition33626.maxHealth(g,h),heroHpRead3303(g,h)+n));},status:(g,h,name)=>{const b=statusRules33627.body(g,h);if(statusRules33627.application(b,name).allowed&&!statusRules33627.has(b,name)){(b.conditions??=[]).push(name);statusRules33627.recordApplication(b,name,{round:g.round});}}};}
const resourceRollPending1058=g=>C1058.pending(g)||((g.partyResourceSources1058?.scope===partyResources1058.scope(g)&&g.partyResourceSources1058.witness&&!g.partyResourceSources1058.witness.resolved)?g.partyResourceSources1058.witness:null);
const questRewards33622=require('./public/quest-rewards-rules-33622.js');
const q012Banner1061=require('./server/q012-banner-1061.js');
const blightOutcome33624=require('./server/blight-outcome-rules-33624.js');
const tooAngryToFall1061=require('./public/too-angry-to-fall-1061.js');
const knightsLongsword1061=require('./public/knights-longsword-1061.js');
const garrukRageBeyondDeath1061=require('./public/garruk-rage-beyond-death-1061.js');
const garrukStatusReaction1061=require('./server/garruk-room-status-reaction-1061.js');
const blightGarrukOfferField1061='blightGarrukOffer1061';
const blightRules33624=require('./public/blight-encounter-rules-33624.js');
const encounterDeck33624=require('./public/encounter-deck-rules-33624.js');
const questTransition33626=require('./public/quest-transition-rules-33626.js');
const masterworksDowntimeCapability1061=require('./public/masterworks-downtime-capability-1061.js');
const masterworksPreparation1061=require('./public/masterworks-downtime-rules-1061.js');
const masterworksRecon1061=require('./public/masterworks-recon-1061.js');
const masterworksReconSetup1061=require('./server/masterworks-recon-setup-1061.js');
const masterworksResearch1061=require('./public/masterworks-research-1061.js');
const masterworksForge1061=require('./public/masterworks-forge-1061.js');
const equipmentInstances1061=require('./public/equipment-instances-1061.js');
const masterworksSalvage1061=require('./public/masterworks-salvage-1061.js');
const masterworksRemembrance1061=require('./public/masterworks-remembrance-1061.js');
const partyStashAllocation1061=require('./public/party-stash-allocation-1061.js');
const merchantTerrain33627=require('./public/merchant-terrain-rules-33627.js');
const statusRules33627=require('./public/status-rules-33627.js');
const searchShortcut1061=require('./public/search-shortcut-rules-1061.js');
const scoutCompass1061=require('./public/scout-compass-1061.js');
const scoutCompassPhase1061=require('./server/scout-compass-phase-1061.js');
const lightingLoot1061=require('./public/lighting-loot-rules-1061.js');
const locationQuest33627=require('./public/location-quest-rules-33627.js');
const explorationRelics1061=locationQuest33627.explorationRelics1061;
const scoutKit1061=require('./server/scout-kit-explore-1061.js');
const trackingMap1061=require('./server/scout-tracking-map-explore-1061.js');
const ownsPaidExplore1061=pending=>scoutKit1061.owned(pending)||trackingMap1061.owned(pending);
const firstVisit1061=require('./public/first-visit-rules-v1061.js');
const firstVisitCache1061=require('./server/first-visit-cache-1061.js');
const worldEventChain33627=require('./public/world-event-chain-rules-33627.js');
const healingSummons33627=require('./public/healing-summons-rules-33627.js');
const roomBrace1061=require('./room-brace-reaction-1061.js');
const dragonfireOverwatch1061=require('./server/dragonfire-overwatch-1061.js');
const dragonfireCounter1061=require('./server/dragonfire-counter-1061.js');
const steelLongswordRiposte1061=require('./server/steel-longsword-riposte-1061.js');
const dragonfireRecovery1061=require('./server/dragonfire-recovery-1061.js');
const uncannyReflexes1061=require('./server/uncanny-reflexes-1061.js');
const spikedShield1061=require('./server/spiked-shield-1061.js');
const encounterCompletion33627=require('./server/encounter-completion-rules-33627.js');
const encounterGold1065=require('./server/encounter-gold-1065.js');
const searchTravelGold1061=require('./public/search-travel-gold-1061.js');
const preparedAmbush1061=require('./public/search-prepared-ambush-1061.js');
const scoutPatrol1061=require('./public/scout-patrol-1061.js');
const goblinSignal1061=require('./server/goblin-signal-1061.js');
const encounterEffects1070=require('./public/encounter-effects-v1070.js');
const searchGoldRewards1061=require('./public/search-gold-rewards-1061.js');
const searchPackCache1061=require('./public/search-pack-cache-1061.js');
const woundedHunter1061=require('./public/search-wounded-hunter-1061.js');
const scatteredDebris1061=require('./public/scattered-debris-1061.js');
const masterwork1066=require('./public/masterwork-rules-1066.js');
const hotfix1067=require('./public/hotfix-rules-v1067.js');
const battlefield1071=require('./public/battlefield-support-v1071.js');
const enemyWorld1074=require('./public/enemy-world-v1074.js');
const garrukTitan1061=require('./public/garruk-titan-unbound-1061.js');
const garrukFury1061=require('./public/garruk-relentless-fury-1061.js');
const garrukRampage1061=require('./public/garruk-rampage-1061.js');
const drivingAssault1061=require('./public/aldric-driving-assault-1061.js');
const rowanOneShot1061=require('./public/rowan-one-shot-1061.js');
const nightSovereign1061=require('./public/night-sovereign-1061.js');
const noWitnesses1061=require('./public/lyra-no-witnesses-1061.js');
const lucienStorm1061=require('./public/lucien-storm-blades-1061.js');
const perfectRiposte1061=require('./public/perfect-riposte-1061.js');
const legendaryBastion1061=require('./public/aldric-legendary-bastion-1061.js');
const kaelBeyond1061=require('./public/kael-beyond-motion-1061.js');
const kaelSequence1061=require('./public/kael-perfect-sequence-1061.js');
const mastersHunt1061=require('./public/masters-hunt-rules-1061.js');
const quickStrike1061=require('./public/quick-strike-rules-1061.js');
const maulOfTheMountain1061=require('./public/maul-of-the-mountain-1061.js');
const tridentOfTheTides1061=require('./public/trident-of-the-tides-1061.js');
const wandShadows1061=require('./public/wand-shadows-1061.js');
const whetstone1061=require('./public/whetstone-rules-1061.js');
const combatResourceRebase1075=require('./server/combat-resource-rebase-v1075.js');
const partyChat1078=require('./server/party-chat-v1078.js');
const q001Victory1079=require('./server/q001-victory-v1079.js');
const q002Strongbox1061=require('./server/q002-strongbox-1061.js');
const captainsOrders1061=require('./public/captains-orders-1061.js');
const owlbearHunt1061=require('./public/q004-owlbear-hunt-1061.js');
const q004Journal1061=require('./public/q004-scout-journal-1061.js');
const q004WarCampCard1061=require('./server/masterworks-recon-locations-1061.json').locations.L019;
const towerShield1061=require('./public/tower-shield-1061.js');
const owlbearFletching1061=require('./public/owlbear-fletching-1061.js');
const goblinbaneOil1061=require('./public/goblinbane-oil-1061.js');
const wargHunterSalve1061=require('./public/warg-hunter-salve-1061.js');
const bearHidePadding1061=require('./public/bear-hide-padding-1061.js');
const heroAttackValue1074=require('./public/enemy-hero-attack-v1074.js');
const q005Supply1061=require('./public/q005-supply-rules-1061.js');
const q010MineCharge1061=require('./public/q010-mine-charge-rules-1061.js');
const SERVER_BUILD_33621='3.36.21';

const sabotageCharges1061=new Set([q005Supply1061.charge,q010MineCharge1061.charge]);

function preserveSabotageCharges1061(before,next){
 const previous=Array.isArray(before?.partyQuestItems)?before.partyQuestItems:[];
 const proposed=Array.isArray(next.partyQuestItems)?next.partyQuestItems:[];
 const exact=previous.filter(item=>sabotageCharges1061.has(item));
 if(!Object.hasOwn(next,'partyQuestItems')&&!exact.length)return;
 next.partyQuestItems=[...proposed.filter(item=>!sabotageCharges1061.has(item)),...exact];
}

function preserveQ005Progress1061(before,next,freshAttempt){
 const c=before?.campaign,nc=next.campaign;
 if(c?.currentQuest!=='Q005'||nc.currentQuest!=='Q005'||freshAttempt)return;
 if(c.genericQuest?.id==='Q005')nc.genericQuest=clone3301(c.genericQuest);
 else if(nc.genericQuest?.id==='Q005')delete nc.genericQuest;
 if(c.questStatus?.Q005!=='Completed')return;
 const dismiss=nc.downtime===true&&nc.afterQuestExploreDismissed32920?.Q005===true;
 for(const field of ['q005RewardClaimed','lastQuestOutcome','history','day','afterQuestExplore32920','afterQuestExploreDismissed32920','downtime']){
  if(Object.hasOwn(c,field))nc[field]=clone3301(c[field]);
 }
 (nc.questStatus??={}).Q005='Completed';
 if(dismiss&&c.afterQuestExplore32920?.active){
  nc.afterQuestExplore32920.active=false;
  (nc.afterQuestExploreDismissed32920??={}).Q005=true;
  nc.downtime=true;
 }
}

function clearFreshSabotage1061(game,previous){
 preserveSabotageCharges1061(previous,game);
 if(game.campaign)delete game.campaign[q010MineCharge1061.marker];
 delete game.sabotageActionReceipts1061;
 if(game.campaign?.currentQuest==='Q005'&&game.campaign.genericQuest?.id==='Q005')delete game.campaign.genericQuest;
}

function statusReceiptUpdate33628(unit,change,incoming){
 const n=statusRules33627.name(incoming);return statusRules33627.has(unit,n)&&(Array.isArray(change.removeConditions)?change.removeConditions:[]).some(prior=>statusRules33627.name(prior)===n);
}

function resolveCardEffect33627(trial,hero,cmd,id){
 const context={actor:hero,commandId:id,random:()=>crypto.randomInt(0,0x100000000)/0x100000000};
 try{
  if(cmd.op==='FIRE_TURRET')return healingSummons33627.fireTurret(trial,hero,cmd,context);
  if(cmd.op==='PLAY_HEAL_SUMMON'){
   if(healingSummons33627.isRestorationCard1061(cmd.cardId))return {error:'Each recipient’s owner must choose their own Restoration options.'};
   return healingSummons33627.playCard(trial,hero,cmd,context);
  }
  if(cmd.op==='RESOLVE_HEAL_PASSIVE')return healingSummons33627.resolveChoice(trial,hero,cmd,context);
  if(cmd.op==='CARD_ENTRY_COMPLETE')return healingSummons33627.completeEntry(trial,hero,cmd);
  if(cmd.op==='ROCKET_BOOTS_CONTINUE')return healingSummons33627.continueRocketBoots(trial,hero,cmd,context);
  if(cmd.op==='PERFECT_FINALE_CONTINUE_1061')return healingSummons33627.continuePerfectFinale(trial,hero,cmd,context);
  return healingSummons33627.defeat(trial,hero,cmd);
 }catch(_){return {error:'Invalid card effect choices. Review the current card and try again.'}}
}


const restorationOps1061=new Set(['BEGIN_RESTORATION_1061','ANSWER_RESTORATION_1061','CANCEL_RESTORATION_1061']);
const restorationMutations1061=new Set([
 'TURN_COMMAND','MECHANICS_COMMAND','HERO_COMMAND','COMBAT_COMMAND','RESOURCE_COMMAND','EXPLORATION_COMMAND','DOWNTIME_COMMAND',
 'GAME_PATCH_3322','STATE','LEAVE_PARTY','KICK_PLAYER','SET_AWAY','ROUND_RESOLVE_RESULT','QUEST_RETREAT_1061',
 'WORLD_EVENT_ADVANCE_33627','QUEST_TRANSITION_33626','MASTERWORK_SELECT_1066','RECONNAISSANCE_1061',
]);
function restorationCommand1061(r,rn,ws,cmd){
 const rules=healingSummons33627,g=gameFromRoom3300(r),t=ensureTurnAuthority3300(r);
 const {id,hero,op,round,cardId,cardUid,recipients,graceHero,draftId,options,condition}=cmd;
 const publish=(type,data)=>send(ws,{type,room:rn,from:'SERVER',data:{id,...data}});
 const reject=reason=>publish('MECHANICS_COMMAND_REJECTED',{reason});
 if(!g||typeof id!=='string'||!id.trim()||id.length>200||!ws.joinReady||hero!==ws.role||!party3300(g).includes(hero)){
  reject('Restoration requires a command id and the authenticated Hero owner.');return;
 }
 const signature=JSON.stringify([op,hero,round,cardId,cardUid,recipients,graceHero,draftId,options,condition]);
 const ledger=g[rules.restorationReceipts1061]||{},prior=Object.hasOwn(ledger,id)?ledger[id]:null;
 if(prior){
  if(prior.signature!==signature){reject('That Restoration command id was already used for another choice.');return}
  publish('MECHANICS_COMMAND_ACK',{duplicate:true,result:prior.result,turn:turnPublic3300(r)});return;
 }
 const begin=op==='BEGIN_RESTORATION_1061';
 if(!r.adventureStarted||t?.phase!=='Hero Phase'||t.resolving||Number(round)!==t.round||t.turnHero!=='Elara'||
    t.passed.Elara||heroDefeated3300(g,'Elara')||g.campaign?.downtime){
  reject('Restoration needs Elara’s current living Hero turn.');return;
 }
 if(begin&&(t.pendingByHero.Elara||resourceRollPending1058(g)||firstVisit1061.blocking(g,'Elara')||
    r.enemyActivation1074||pendingEnemyActivation1074(g)||canonicalChoicePending1074(r)||r.explorePending3305?.Elara)){
  reject('Finish the current effect before starting Restoration.');return;
 }
 const next=clone3301(r.latestState),trial=next.game,context={commandId:id,random:()=>crypto.randomInt(0,0x100000000)/0x100000000};
 const result=withEnemyRules1074(trial,()=>begin?rules.beginRestoration1061(trial,hero,cmd,context):rules.replyRestoration1061(trial,hero,cmd,context));
 if(result.error){reject(result.error);return}
 const baseline=scoutRoomBaseline1061(r);
 trial[rules.restorationReceipts1061]=Object.fromEntries([...Object.entries(ledger),[id,{signature,result}]].slice(-60));
 r.latestState=next;
 t.actions.Elara=getHeroActions3300(trial,'Elara');
 t.pendingByHero.Elara=rules.hasPending(trial,'Elara');
 t.seq++;r.revision++;r.heroSeq3303=Number(r.heroSeq3303||0)+1;
 const authority={version:ROOM_HERO_VERSION_3303,seq:r.heroSeq3303};
 trial.heroAuthority3303=next.heroAuthority3303=authority;
 applyTurnAuthorityToGame3300(r);
 if(!t.pendingByHero.Elara)autoCompleteSpentHero3300(r,'Elara');
 if(!saveRoomState(rn,r.latestState)){
  Object.assign(r,baseline);reject('The Restoration choice could not be saved. Retry the same choice.');return;
 }
 for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
 broadcastTurn3300(r,rn,{reason:'restoration-choice'});broadcastHero3303(r,rn,{reason:'restoration-choice'});
 publish('MECHANICS_COMMAND_ACK',{result,turn:turnPublic3300(r)});
 maybeRequestRoundResolution3300(r,rn,'restoration-choice','Elara');
}

const app=express();
app.use(express.json({limit:'256kb'}));
const noCacheHeaders=(res)=>{res.setHeader('Cache-Control','no-store, no-cache, must-revalidate, proxy-revalidate');res.setHeader('Pragma','no-cache');res.setHeader('Expires','0')};
// Browser artwork has one canonical home under public/assets.
// Explicitly expose that folder at /assets before serving the rest of the public app.
app.use('/assets',express.static(path.join(__dirname,'public','assets'),{etag:false,lastModified:false,setHeaders:noCacheHeaders}));
app.use(express.static(path.join(__dirname,'public'),{etag:false,lastModified:false,setHeaders:noCacheHeaders}));
const server=http.createServer(app);
const wss=new WebSocketServer({server,path:'/ws'});
const rooms=new Map();
const debugEvents=[];
function debugEvent(kind,detail={}){debugEvents.push({at:new Date().toISOString(),kind,...detail});if(debugEvents.length>500)debugEvents.shift()}
app.get('/api/debug/events',(req,res)=>res.json({version:SERVER_BUILD_33621,authority:'room-turn-owner',events:debugEvents.slice(-300)}));

const DATA_DIR=process.env.ASCENDANCE_DATA_DIR || '/var/data/ascendance';
require('./server/audio-scenes-v1060.cjs').mountAudioScenes(app,{dataDir:DATA_DIR});
require('./server/quest-cinematics-1059.cjs').mountQuestCinematics(app,{dataDir:DATA_DIR});
const persistenceEnabled=(()=>{try{fs.mkdirSync(DATA_DIR,{recursive:true});fs.accessSync(DATA_DIR,fs.constants.W_OK);return true}catch(e){console.warn(`Persistent room saves unavailable at ${DATA_DIR}: ${e.message}`);return false}})();
// ===== 3.27.15 ACCOUNT AUTHENTICATION =====
const ACCOUNT_DIR=path.join(DATA_DIR,'accounts');
try{fs.mkdirSync(ACCOUNT_DIR,{recursive:true})}catch(_){}
const authSessions=new Map();
// 3.27.35 — persist login sessions on the Render disk so a deploy/restart does not
// make an already signed-in browser look authenticated locally while the server
// has forgotten its token.
const SESSION_FILE=path.join(DATA_DIR,'auth-sessions.json');
const SESSION_MAX_AGE_MS=30*24*60*60*1000;
function saveAuthSessions(){
 if(!persistenceEnabled)return;
 try{
  const now=Date.now(),rows=[];
  for(const [token,sess] of authSessions){if(sess?.username&&now-Number(sess.createdAt||0)<=SESSION_MAX_AGE_MS)rows.push([token,sess])}
  const tmp=SESSION_FILE+'.tmp';fs.writeFileSync(tmp,JSON.stringify({savedAt:new Date().toISOString(),sessions:rows}),'utf8');fs.renameSync(tmp,SESSION_FILE)
 }catch(e){console.warn('[AUTH SESSION SAVE]',e.message)}
}
function loadAuthSessions(){
 if(!persistenceEnabled)return;
 try{
  if(!fs.existsSync(SESSION_FILE))return;
  const j=JSON.parse(fs.readFileSync(SESSION_FILE,'utf8')),now=Date.now();
  for(const row of (Array.isArray(j.sessions)?j.sessions:[])){
   const token=String(row?.[0]||''),sess=row?.[1];
   if(token&&sess?.username&&now-Number(sess.createdAt||0)<=SESSION_MAX_AGE_MS&&fs.existsSync(path.join(ACCOUNT_DIR,`${sess.username}.json`)))authSessions.set(token,sess)
  }
 }catch(e){console.warn('[AUTH SESSION LOAD]',e.message)}
}
loadAuthSessions();
function cleanUsername(v){return String(v||'').trim().toLowerCase()}
function validUsername(v){return /^[a-z0-9_]{3,24}$/.test(v)}
function accountFile(username){return path.join(ACCOUNT_DIR,`${username}.json`)}
function hashPassword(password,salt){return crypto.scryptSync(String(password),salt,64).toString('hex')}
function safeEqualHex(a,b){try{const x=Buffer.from(a,'hex'),y=Buffer.from(b,'hex');return x.length===y.length&&crypto.timingSafeEqual(x,y)}catch{return false}}
function issueSession(username){const token=crypto.randomBytes(32).toString('hex');authSessions.set(token,{username,createdAt:Date.now()});saveAuthSessions();return token}
function authFromReq(req){const h=String(req.headers.authorization||'');const token=h.startsWith('Bearer ')?h.slice(7):'';return token&&authSessions.get(token)||null}
app.post('/api/auth/register',(req,res)=>{
 try{
  const username=cleanUsername(req.body?.username),displayName=String(req.body?.displayName||req.body?.username||'').trim().slice(0,32),password=String(req.body?.password||'');
  if(!validUsername(username))return res.status(400).json({error:'Username must be 3–24 characters using letters, numbers, or underscore.'});
  if(displayName.length<1)return res.status(400).json({error:'Enter a player name.'});
  if(password.length<8)return res.status(400).json({error:'Password must be at least 8 characters.'});
  const f=accountFile(username);if(fs.existsSync(f))return res.status(409).json({error:'That username already exists.'});
  const salt=crypto.randomBytes(16).toString('hex'),passwordHash=hashPassword(password,salt);
  const account={username,displayName,salt,passwordHash,createdAt:new Date().toISOString()};fs.writeFileSync(f,JSON.stringify(account,null,2),'utf8');
  const token=issueSession(username);return res.json({ok:true,token,user:{username,displayName}});
 }catch(e){console.error('[AUTH REGISTER]',e);return res.status(500).json({error:'Could not create account.'})}
});
app.post('/api/auth/login',(req,res)=>{
 try{
  const username=cleanUsername(req.body?.username),password=String(req.body?.password||''),f=accountFile(username);
  if(!validUsername(username)||!fs.existsSync(f))return res.status(401).json({error:'Invalid username or password.'});
  const a=JSON.parse(fs.readFileSync(f,'utf8')),candidate=hashPassword(password,a.salt);
  if(!safeEqualHex(candidate,a.passwordHash))return res.status(401).json({error:'Invalid username or password.'});
  const token=issueSession(username);return res.json({ok:true,token,user:{username:a.username,displayName:a.displayName}});
 }catch(e){console.error('[AUTH LOGIN]',e);return res.status(500).json({error:'Could not sign in.'})}
});
app.get('/api/auth/me',(req,res)=>{const sess=authFromReq(req);if(!sess)return res.status(401).json({error:'Not signed in.'});try{const a=JSON.parse(fs.readFileSync(accountFile(sess.username),'utf8'));res.json({ok:true,user:{username:a.username,displayName:a.displayName}})}catch{res.status(401).json({error:'Account unavailable.'})}});

// 3.27.16 — account-owned custom characters
function publicAccount(a){return {username:a.username,displayName:a.displayName}}
function readAccount(username){return JSON.parse(fs.readFileSync(accountFile(username),'utf8'))}
function writeAccount(a){fs.writeFileSync(accountFile(a.username),JSON.stringify(a,null,2),'utf8')}
function requireAuth(req,res){const sess=authFromReq(req);if(!sess){res.status(401).json({error:'Not signed in.'});return null}return sess}
app.get('/api/account/characters',(req,res)=>{const sess=requireAuth(req,res);if(!sess)return;try{const a=readAccount(sess.username);res.json({ok:true,characters:Array.isArray(a.characters)?a.characters:[]})}catch(e){res.status(500).json({error:'Could not load characters.'})}});
app.put('/api/account/characters',(req,res)=>{const sess=requireAuth(req,res);if(!sess)return;try{const list=Array.isArray(req.body?.characters)?req.body.characters:[];if(list.length>50)return res.status(400).json({error:'Too many characters.'});for(const c of list){if(!c||typeof c!=='object'||!/^CH\d+$/i.test(String(c.id||''))||!String(c.name||'').trim())return res.status(400).json({error:'Invalid character data.'});if(JSON.stringify(c).length>100000)return res.status(400).json({error:'Character data is too large.'})}const a=readAccount(sess.username);a.characters=list;a.updatedAt=new Date().toISOString();writeAccount(a);res.json({ok:true,characters:a.characters})}catch(e){console.error('[CHAR SAVE]',e);res.status(500).json({error:'Could not save characters.'})}});
app.post('/api/auth/logout',(req,res)=>{const h=String(req.headers.authorization||'');if(h.startsWith('Bearer ')){authSessions.delete(h.slice(7));saveAuthSessions()}res.json({ok:true})});

function safeRoomName(name){return String(name).trim().toUpperCase().replace(/[^A-Z0-9_-]/g,'').slice(0,64)}
function roomFile(name){return path.join(DATA_DIR,`${safeRoomName(name)}.json`)}
function roomBackupFile(name){return roomFile(name)+'.bak'}
const PERSISTENCE_SCHEMA_3364='3.36.4';
function persistLog(message){console.log(`[PERSIST] ${message}`);debugEvent('SERVER',{message})}
function migrateRoomLootStock1061(state){
 // The browser's serialized-state version and initialized equipment flag
 // identify a player campaign with an established Loot supply.
 if(state?.version==='3.14.3'||state?.game?.startingEquipmentInitialized===true)
  downtime33622.migrateExpandedMaterialStock(state.game);
}
function parseSavedRoom3364(f){
 const raw=fs.readFileSync(f,'utf8'),saved=JSON.parse(raw);if(!saved||!saved.state||typeof saved.state!=='object')throw new Error('Saved room has no state object.');
 migrateRoomLootStock1061(saved.state);
 hotfix1067.preserveHiddenTrail(saved.state.game,saved.state.game);
 enemyWorld1074.preserveMilitiaSpearBrace(saved.state.game,saved.state.game);
 arcaneWard1061.restore(saved.state.game);
 locationQuest33627.restoreQ002StrongboxKey(saved.state.game);
 if(saved.state.game)q004Journal1061.recoverChief(saved.state.game,enemy=>enemyWorld1074.uid(saved.state.game,enemy));
 const campaign=saved.state.game?.campaign;
 if(campaign&&!Object.hasOwn(campaign,'legacyArcaneForge1061')){
  campaign.legacyArcaneForge1061=campaign.questStatus?.Q025==='Completed'&&
   Array.isArray(campaign.history)&&campaign.history.some(entry=>entry?.quest==='Q025'&&entry.event==='WE009'&&entry.outcome==='Completed');
 }
 if(campaign&&!Object.hasOwn(campaign,'legacyLegendaryForge1061')){
  campaign.legacyLegendaryForge1061=campaign.questStatus?.Q036==='Completed'&&campaign.c3CampaignVictory===true&&
   questRewards33622.mountainHeartChoices.includes(campaign.c3MountainHeartChoice)&&
   Array.isArray(campaign.history)&&campaign.history.some(entry=>entry?.quest==='Q036'&&entry.event==='WE012'&&entry.outcome==='Completed');
 }
 if(campaign&&!Object.hasOwn(campaign,'sacredForgeLegacyChecked1061')){
  Object.keys(saved.state.game.tiles||{}).some(key=>firstVisit1061.rememberSacredForge(saved.state.game,key));
  partyResourceSources1058.migrateQuietNetwork(saved.state.game);
  campaign.sacredForgeLegacyChecked1061=true;
 }
 if(campaign&&!Object.hasOwn(campaign,'ancientBannerLegacyChecked1061')){
  questRewards33622.historicalGoblinBanner(saved.state.game);
  campaign.ancientBannerLegacyChecked1061=true;
 }
 if(campaign&&!Object.hasOwn(campaign,'q012TrophiesLegacyChecked1061')){
  questRewards33622.historicalGoblinTrophies(saved.state.game);
  campaign.q012TrophiesLegacyChecked1061=true;
 }
 questRewards33622.historicalHeroWrit(saved.state.game);
 const mountainLoot=questRewards33622.restoreMountainHeartLoot(saved.state.game);
 if(mountainLoot.some(item=>item.status==='awarded')){
  // The old resource sequence cannot describe the migrated physical cards.
  const state=saved.state,seq=Number(state.resourceAuthority3310?.seq??state.game.resourceAuthority3310?.seq??0);
  const authority={version:ROOM_RESOURCE_VERSION_3310,seq:(Number.isSafeInteger(seq)&&seq>=0?seq:0)+1};
  state.resourceAuthority3310=authority;
  state.game.resourceAuthority3310={...authority};
 }
 q012Banner1061.init(saved.state.game,{saved:true});
 questRewards33622.restoreWardens(saved.state.game);enemyWorld1074.q024LegacySovereign(saved.state.game);
 questRewards33622.restoreDawnbearers(saved.state.game);enemyWorld1074.q072RecoverOpening(saved.state.game);
 return {raw,saved,state:saved.state};
}
function preserveForgeAccess1061(game,previous){
 const campaign=game?.campaign;if(!campaign)return;
 encounterEffects1070.preserveDragonHoard(previous,game);
 encounterEffects1070.preservePhoenixHeart(previous,game);
 encounterEffects1070.preserveFirstKingCrown(previous,game);
 const existing=previous?.campaign;
 const sameCampaign=existing&&existing.instanceId32537===campaign.instanceId32537;
 campaign.legacyArcaneForge1061=!!sameCampaign&&existing.legacyArcaneForge1061===true;
 campaign.legacyLegendaryForge1061=!!sameCampaign&&existing.legacyLegendaryForge1061===true;
 campaign.sacredForgeLegacyChecked1061=true;
 if(game.firstVisitCampaign1063&&typeof game.firstVisitCampaign1063==='object')delete game.firstVisitCampaign1063.sacredForge;
 if(sameCampaign&&firstVisit1061.sacredForgeDiscovered(previous))firstVisit1061.campaignState(game).sacredForge=true;
 const receipts=campaign.questRewardReceipts33622;
 if(receipts&&typeof receipts==='object'&&!Array.isArray(receipts)){
  for(const [key,receipt] of Object.entries(receipts))if(['Q025','Q036'].includes(receipt?.quest))delete receipts[key];
 }else delete campaign.questRewardReceipts33622;
 if(sameCampaign)for(const [key,receipt] of Object.entries(existing.questRewardReceipts33622||{})){
  if(['Q025','Q036'].includes(receipt?.quest))(campaign.questRewardReceipts33622??={})[key]=clone3301(receipt);
 }
}
function loadRoomState(name){
 if(!persistenceEnabled){persistLog(`LOAD ${name} -> persistence disabled`);return null}
 const f=roomFile(name),bak=roomBackupFile(name);persistLog(`LOAD ${name} -> ${f}`);
 try{if(!fs.existsSync(f)){if(!fs.existsSync(bak)){persistLog(`LOAD ${name} -> NOT FOUND`);return null}throw new Error('Primary save missing.')}const parsed=parseSavedRoom3364(f);persistLog(`LOAD ${name} -> FOUND (${parsed.raw.length} bytes)`);return parsed.state}catch(e){
  console.warn(`[PERSIST] LOAD ${name} primary -> ERROR: ${e.message}`);
  try{if(!fs.existsSync(bak)){persistLog(`LOAD ${name} -> BACKUP NOT FOUND`);return null}const parsed=parseSavedRoom3364(bak);persistLog(`LOAD ${name} -> BACKUP RECOVERED (${parsed.raw.length} bytes)`);try{const heal=f+'.recover.tmp';fs.writeFileSync(heal,JSON.stringify({...parsed.saved,recoveredAt:new Date().toISOString(),persistenceSchema3364:PERSISTENCE_SCHEMA_3364}),'utf8');fs.renameSync(heal,f)}catch(healErr){console.warn(`[PERSIST] HEAL ${name} -> ERROR: ${healErr.message}`)}return parsed.state}catch(bakErr){console.warn(`[PERSIST] LOAD ${name} backup -> ERROR: ${bakErr.message}`);return null}
 }
}
function saveRoomState(name,state){
 const active=rooms.get(safeRoomName(name));
 if(state?.game){
  migrateRoomLootStock1061(state);
  questTransition33626.sealStartingItems(state.game);
 }
 if(active&&state?.game===active.latestState?.game){const gg=state.game;const prior=active.goldLedger1067?.scope===hotfix1067.scope(gg)?active.goldLedger1067:gg.goldLedger1067||null;active.goldLedger1067=hotfix1067.ledger(gg,prior,active.goldContext1067||{});delete active.goldContext1067;}
 if(active&&state?.game===active.latestState?.game){
  if(typeof active.adventureStarted==='boolean'){state.adventureStarted32723=active.adventureStarted;state.game.adventureStarted32723=active.adventureStarted}
  battlefield1071.reconcile(state.game);battlefield1071.reconcileTotems(state.game);enemyStore1074(state.game);enemyWorld1074.reconcileTethers(state.game);
  syncHeavySwingMarks1061(state.game);
  const changedFirstVisit=firstVisit1061.reconcile(state.game),changedWounds=statusRules33627.woundReconcile(state.game);
  if(changedFirstVisit||changedWounds)active.heroSeq3303=Number(active.heroSeq3303||0)+1;
  // Clear ordinary Evidence at Quest end before persisting/broadcasting the room.
  const migratedResources1058=partyResourceSources1058.migrate(state.game),escortFailure1058=C1058.abandonEscorts(state.game);
  const campaign=state.game.campaign,lastOutcome=campaign?.lastQuestOutcome;
  const rescueLost=state.game.phase==='Defeat'||campaign?.downtime&&lastOutcome?.quest===campaign.currentQuest&&
   ['Failed','Retreated','Abandoned'].includes(lastOutcome?.outcome);
  const lostChildFailure=rescueLost&&scoutPatrol1061.failLostChildRescues(state.game).length;
  if(partyResources1058.reconcile(state.game)||migratedResources1058||escortFailure1058||lostChildFailure){
   ensureResourceStore3310(active);active.resourceSeq3310++;
   state.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:active.resourceSeq3310};state.game.resourceAuthority3310={...state.resourceAuthority3310};
  }
  ensureEnemyIds3301(state.game,active);
  ensureHeroStore3303(active);ensureCombatStore3301(active);
  state.combatAuthority3301={version:ROOM_COMBAT_VERSION_3301,seq:active.combatSeq3301};state.game.combatAuthority3301={...state.combatAuthority3301};
  state.heroAuthority3303={version:ROOM_HERO_VERSION_3303,seq:active.heroSeq3303};
  state.game.heroAuthority3303={...state.heroAuthority3303};
   ensureExploreStore3305(active);
 }
 if(!state)return false;
 if(!persistenceEnabled)return true;
 const f=roomFile(name),bak=roomBackupFile(name),tmp=f+'.tmp';
 try{
  const rr=rooms.get(safeRoomName(name));if(rr)syncCampaignAuthority3321(rr,name,state);
  const raw=JSON.stringify({room:name,savedAt:new Date().toISOString(),persistenceSchema3364:PERSISTENCE_SCHEMA_3364,state});
  fs.writeFileSync(tmp,raw,'utf8');parseSavedRoom3364(tmp);
  if(fs.existsSync(f)){try{parseSavedRoom3364(f);fs.copyFileSync(f,bak)}catch(prevErr){console.warn(`[PERSIST] BACKUP ${name} skipped invalid primary: ${prevErr.message}`)}}
  fs.renameSync(tmp,f);
  if(active?.latestState===state)delete active.pendingRouteMoveRefund1061;
  persistLog(`SAVE ${name} -> ${f} (${raw.length} bytes)`);
  return true;
 }catch(e){try{if(fs.existsSync(tmp))fs.unlinkSync(tmp)}catch(_){}console.warn(`[PERSIST] SAVE ${name} -> ERROR: ${e.message}`);return false}
}
function room(name){if(!rooms.has(name))rooms.set(name,{clients:new Set(),latestState:null,host:null,revision:0,turnAuthority3300:null,processedCommands3300:new Map(),combatSeq3301:0,enemySeq3301:0,processedCombat3301:new Map(),enemyTombstones3301:new Set(),heroSeq3303:0,processedHero3303:new Map(),exploreSeq3305:0,processedExplore3305:new Map(),explorePending3305:{},resourceSeq3310:0,processedResource3310:new Map(),phaseSeq3311:0,phaseTxn3320:null,rejoinClaims3321:{},legacyPatchSeq3322:0});return rooms.get(name)}
function send(ws,obj){
 if(ws.readyState===1)ws.send(JSON.stringify(obj,(key,value)=>{
  if(key===scoutCompass1061.field)return undefined;
  if(key===scoutCompass1061.privateKey){
   return ws.joinReady&&ws.rejoinToken3321&&value?.hero===ws.role&&
    value.claim===hashRejoin3321(ws.rejoinToken3321)?value.card:undefined;
  }
  if(key===masterworksRecon1061.key||key===scoutKit1061.claimKey||key===scoutKit1061.receiptsKey)return undefined;
  if(key!==scoutKit1061.privateKey&&key!==trackingMap1061.privateKey)return value;
  if(!ws.joinReady||!ws.rejoinToken3321||value?.hero!==ws.role||value.claim!==hashRejoin3321(ws.rejoinToken3321))return undefined;
  return {token:value.token,options:value.options};
 }));
}

// ===== 3.30.0 ROOM-AUTHORITATIVE TURN ENGINE =====
// Stage 1 of the room-authority migration: the server owns Hero Actions, Pass state,
// round-completion decisions, and the single Enemy/World/End-phase resolution token.
// Clients may still submit ordinary gameplay snapshots for movement/combat/etc., but
// those snapshots are never allowed to overwrite server-owned turn fields.
const ROOM_ENGINE_VERSION_3300='3.36.21';
const HERO_ROSTER_3300=['Aldric','Lyra','Elara','Vaelis','Rowan','Seraphine','Thorne','Cassian','Kael','Mira','Malachar','Garruk','Veyra','Mordren','Lucien','Asha'];
function gameFromRoom3300(r){return r?.latestState?.game||null}
function heroState3300(g,h){
 if(!g)return null;
 if(h==='Aldric')return {get actions(){return Number(g.actions||0)},set actions(v){g.actions=v},get hp(){return Number(g.hp||0)}};
 if(h==='Lyra')return g.lyra||null;
 if(h==='Seraphine')return g.seraphine||null;
 return g.heroRuntimeStates?.[h]||g.extraHeroes?.[h]||null;
}
function getHeroActions3300(g,h){const st=heroState3300(g,h);return Math.max(0,Number(st?.actions||0))}
function setHeroActions3300(g,h,v){const st=heroState3300(g,h);if(!st)return false;st.actions=Math.max(0,Math.min(6,Number(v)||0));return true}
function heroDefeated3300(g,h){const st=heroState3300(g,h);return !!st&&Number(st.hp||0)<=0}
function party3300(g){return [...new Set((Array.isArray(g?.partyHeroes)?g.partyHeroes:[]).filter(h=>HERO_ROSTER_3300.includes(h)))]}
function shuffleHeroCards33621(a){
 const out=[...(Array.isArray(a)?a:[])];
 for(let i=out.length-1;i>0;i--){const j=crypto.randomInt(i+1);[out[i],out[j]]=[out[j],out[i]]}
 return out;
}
function heroCardZones33621(g,h){
 if(h==='Aldric')return {deck:g.heroDeck||(g.heroDeck=[]),hand:g.heroHand||(g.heroHand=[]),discard:g.heroDiscard||(g.heroDiscard=[])};
 if(h==='Lyra')return {deck:g.lyraDeck||(g.lyraDeck=[]),hand:g.lyraHand||(g.lyraHand=[]),discard:g.lyraDiscard||(g.lyraDiscard=[])};
 if(h==='Seraphine')return {deck:g.seraphineDeck||(g.seraphineDeck=[]),hand:g.seraphineHand||(g.seraphineHand=[]),discard:g.seraphineDiscard||(g.seraphineDiscard=[])};
 const st=g.heroRuntimeStates?.[h]||g.extraHeroes?.[h];return st?{deck:st.deck||(st.deck=[]),hand:st.hand||(st.hand=[]),discard:st.discard||(st.discard=[])}:null;
}
function drawHeroStartCards33621(g,h,n=2){
 const z=heroCardZones33621(g,h);if(!z)return 0;let drawn=0;
 for(let i=0;i<n;i++){
  if(!z.deck.length&&z.discard.length){z.deck.push(...shuffleHeroCards33621(z.discard.splice(0)))}
  const c=z.deck.shift();if(!c)break;z.hand.push(c);drawn++;
 }
 return drawn;
}
function resetHeroTurnFlags33621(g,h){
 const st=heroState3300(g,h);if(st&&typeof st==='object')st.difficultPrepared=false;
 if(h==='Aldric'){
  g.difficultPrepared=false;g.reactionsUsed=0;g.armorBuff=0;battlefield1071.expireHoldLine(g);battlefield1071.expireStand(g);g.lastBastion=false;g.shieldEscort=false;
  if(g.holdFastInspiredGranted?.Seraphine&&typeof g.seraphine==='object'){} // condition cleanup remains in authored client resolver.
  g.holdFast=false;g.holdFastHeroes=[];g.holdFastMoveProtected={};g.holdFastInspiredGranted={};
 }else if(h==='Lyra'&&g.lyra){
  g.lyra.opportunistUsedThisTurn=false;g.lyra.difficultPrepared=false;g.lyra.travelersCharmUsed=false;g.lyra.vanishUntargetable=false;g.shadowSignal=false;g.shadowSignalDefeatDrawUsed=false;
 }else if(h==='Seraphine'&&g.seraphine){
  g.seraphine.attackedSinceTurn=false;g.seraphine.difficultPrepared=false;g.seraphine.blessedAttack=0;
 }else if(st){
  st.difficultPrepared=false;
 }
}
function prepareHeroTurnStatuses33621(g,t,hero){
 g.partyResourceSetupOpen1058=false;
 t.started[hero]=true;t.startSeqByHero=t.startSeqByHero||{};t.startSeqByHero[hero]=Number(t.startSeqByHero[hero]||0)+1;
 t.actions[hero]=3;setHeroActions3300(g,hero,3);resetHeroTurnFlags33621(g,hero);
 const token=lightingLoot1061.roomActivationToken(g,hero,t);
 healingSummons33627.expireOnHeroStart?.(g,hero,{token});
 return token;
}
function startHeroTurn33621(r,hero,reaction=null){
 const t=r?.turnAuthority3300,g=gameFromRoom3300(r);if(!t||!g)return {started:false,drawn:0,canActivate:false};
 if(t.started?.[hero])return {started:false,drawn:0,canActivate:!t.passed?.[hero]&&!heroDefeated3300(g,hero)&&!statusRules33627.has(statusRules33627.body(g,hero),'Stunned')};
 const statusToken=prepareHeroTurnStatuses33621(g,t,hero);
 temporalStasis1061.returnAtStart(g,hero,statusToken,{draw:target=>drawHeroStartCards33621(g,target,1)});
 const status=statusRules33627.heroStart(g,hero,{token:statusToken,random:reaction?.random,beforeStatusDefeat:reaction?.beforeStatusDefeat,reduceHealing:n=>blightRules33624.reduceHealing(g,hero,n)});
 status.actions=Math.max(0,status.actions-(reaction?.spent()||0));
 setHeroActions3300(g,hero,status.actions);
 enemyWorld1074.heroStart(g,hero,{token:statusToken});
 const canActivate=heroHpRead3303(g,hero)>0&&!statusRules33627.has(statusRules33627.body(g,hero),'Stunned');
 t.actions[hero]=canActivate?getHeroActions3300(g,hero):0;setHeroActions3300(g,hero,t.actions[hero]);
 if(!canActivate){statusRules33627.heroEnd(g,hero,{token:statusToken});enemyWorld1074.heroEnd(g,hero,{token:statusToken});t.passed[hero]=true;(g.passedHeroes32521??={})[hero]=true;t.turnHero=null}
 const beforeGrantCards1074=hero==='Aldric'?clone3301(heroCardZones3310(g,hero)):null,drawn=canActivate?drawHeroStartCards33621(g,hero,2):0;if(beforeGrantCards1074)recordEnemyCardRecovery1074(g,beforeGrantCards1074,heroCardZones3310(g,hero));
 ensureResourceStore3310(r);r.resourceSeq3310=Number(r.resourceSeq3310||0)+1;
 r.latestState.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};if(r.latestState.game)r.latestState.game.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};
 ensureHeroStore3303(r);r.heroSeq3303=Number(r.heroSeq3303||0)+1;
 debugEvent('ROOM_HERO_TURN_START_33621',{hero,round:t.round,actions:3,drawn,startSeq:t.startSeqByHero[hero]});
 return {started:true,drawn,canActivate,status};
}
function endActiveStunnedHero33627(r){
 const t=r?.turnAuthority3300,g=gameFromRoom3300(r),hero=t?.turnHero;
 if(!hero||!statusRules33627.has(statusRules33627.body(g,hero),'Stunned'))return false;
 t.actions[hero]=0;setHeroActions3300(g,hero,0);finishHeroStatuses33627(r,hero);
 t.passed[hero]=true;(g.passedHeroes32521??={})[hero]=true;t.turnHero=null;t.activationSeq=Number(t.activationSeq||0)+1;t.seq++;applyTurnAuthorityToGame3300(r);return true;
}
function applyHeroEndStatuses33627(g,t,hero,reaction=null){
 if(!t.started?.[hero])return null;
 const token=lightingLoot1061.roomActivationToken(g,hero,t);
 whetstone1061.expire(g,hero);
 owlbearFletching1061.clear(g,hero);
 goblinbaneOil1061.clear(g,hero);
 const out=statusRules33627.heroEnd(g,hero,{token,beforeStatusDefeat:reaction?.beforeStatusDefeat});
 if(reaction?.spent())t.actions[hero]=getHeroActions3300(g,hero);
 lightingLoot1061.expireHeroEnd(g,hero,token);
 enemyWorld1074.heroEnd(g,hero,{token});
 firstVisit1061.expireReserved(g,hero);
 if(!out.alive){t.actions[hero]=0;setHeroActions3300(g,hero,0);t.passed[hero]=true;(g.passedHeroes32521??={})[hero]=true;if(t.turnHero===hero)t.turnHero=null}
 return out;
}
function finishHeroStatuses33627(r,hero,reaction=null){
 const t=r?.turnAuthority3300,g=gameFromRoom3300(r);
 const out=t&&g?applyHeroEndStatuses33627(g,t,hero,reaction):null;
 if(out&&!out.duplicate){ensureHeroStore3303(r);r.heroSeq3303=Number(r.heroSeq3303||0)+1}
 return out;
}
function offerGarrukStatus1061(r,rn,ws,offer){
 if(ws.role!==garrukStatusReaction1061.hero)return;
 send(ws,{type:'GARRUK_STATUS_OFFER1061',room:rn,from:'SERVER',data:{
  requestId:offer.requestId,source:offer.sourceId,extraTurnSource:offer.extraTurnSource,
  command:{op:offer.op,id:offer.commandId,hero:ws.role,round:offer.round},
 }});
}
function currentGarrukStatusOffer1061(r){
 const A=garrukStatusReaction1061,g=gameFromRoom3300(r),t=r.turnAuthority3300,offer=g?.[A.field];
 if(!offer||!t)return null;
 const fingerprint=offer.extraTurnSource?extraTurnStatusFingerprint1061(g,t):A.fingerprint(g,t,r.heroSeq3303,r.resourceSeq3310);
 return fingerprint===offer.fingerprint?offer:null;
}
function prepareGarrukStatusReaction1061(r,rn,ws,cmd,side){
 if(ws.role!==garrukStatusReaction1061.hero)return {};
 const A=garrukStatusReaction1061,g=gameFromRoom3300(r),t=r.turnAuthority3300;
 const fingerprint=A.fingerprint(g,t,r.heroSeq3303,r.resourceSeq3310);
 const existing=g[A.field];
 if(existing?.fingerprint===fingerprint){
  if(existing.op!==cmd.op||existing.commandId!==cmd.id)return {error:'Answer Garruk’s pending damage Reaction first.'};
  const choice=cmd.garrukStatusChoice1061;
  if(choice?.requestId!==existing.requestId||typeof choice.accept!=='boolean'){
   offerGarrukStatus1061(r,rn,ws,existing);
   return {waiting:true};
  }
  const reaction=A.resolution(g,side,existing.token,hit=>choice.accept&&A.sameHit(existing,hit)?hit.cardUid:null);
  reaction.random=()=>existing.random;
  return {reaction,baseline:{...scoutRoomBaseline1061(r),processedCommands3300:new Map(r.processedCommands3300)},pending:true};
 }
 if(!A.possible(g,side))return {};
 const trial=clone3301(g),turn=clone3301(t),random=crypto.randomInt(0,0x100000000)/0x100000000,hero=ws.role;
 const token=side==='start'?prepareHeroTurnStatuses33621(trial,turn,hero):lightingLoot1061.roomActivationToken(trial,hero,turn);
 if(side==='end'){whetstone1061.expire(trial,hero);owlbearFletching1061.clear(trial,hero);goblinbaneOil1061.clear(trial,hero)}
 let hit=null;
 const probe=A.resolution(trial,side,token,option=>{hit=option;return null});
 const options={token,random:()=>random,beforeStatusDefeat:probe.beforeStatusDefeat};
 if(side==='start')statusRules33627.heroStart(trial,hero,{...options,reduceHealing:n=>blightRules33624.reduceHealing(trial,hero,n)});
 else statusRules33627.heroEnd(trial,hero,options);
 if(!hit)return {};
 const offer={...hit,requestId:crypto.randomUUID(),op:cmd.op,commandId:cmd.id,round:t.round,fingerprint,random};
 g[A.field]=offer;
 if(!saveRoomState(rn,r.latestState)){
  if(existing)g[A.field]=existing;else delete g[A.field];
  return {error:'The damage Reaction could not be saved. Retry from the current room state.'};
 }
 offerGarrukStatus1061(r,rn,ws,offer);
 return {waiting:true};
}
function buildTurnAuthority3300(r,carrySeq=0){
 const g=gameFromRoom3300(r);if(!g)return null;
 const heroes=party3300(g),saved=g.roomAuthority3300||r.latestState?.roomAuthority3300||{},sameRound=Number(saved.round)===Number(g.round),modern=sameRound&&String(saved.version||'')==='3.36.21';
 const savedHero=String(saved.turnHero||''),actions={},started={},startSeqByHero={},passed={},pendingByHero={};
 for(const h of heroes){
  passed[h]=!!g.passedHeroes32521?.[h];pendingByHero[h]=!!(enemyWorld1074.pendingHoldLineDeparture(g,h)||enemyWorld1074.pendingArcLightning(g,h).length||maulOfTheMountain1061.pending(g,h).length||tridentOfTheTides1061.pending(g,h).length||lucienStorm1061.pending(g,h)||noWitnesses1061.pending(g,h)||kaelBeyond1061.pending(g,h)||garrukRampage1061.current(g,h)||drivingAssault1061.current(g,h)||garrukTitan1061.pending(g,h)||garrukFury1061.pending(g,h)||runicTimeStopOffer1061(g,h)||wandShadows1061.offer(g,h)||g.mechanics33621?.heroes?.[h]?.rapidPendingId||g.mechanics33621?.heroes?.[h]?.combatPending||paidSkullcrusherMove1061(g,h)||healingSummons33627.hasPending(g,h)||scoutKit1061.owned(r.explorePending3305?.[h]||r.latestState?.explorationAuthority3305?.pendingByHero?.[h]));
  if(modern){started[h]=!!saved.started?.[h]||passed[h];actions[h]=started[h]?Math.max(0,Number((saved.actions?.[h]??getHeroActions3300(g,h))||0)):0;startSeqByHero[h]=Math.max(0,Number(saved.startSeqByHero?.[h]||0));}
  else if(sameRound&&Object.keys(saved).length){ // one-round migration from 3.36.19: preserve the live room, then V2 fully applies next round.
   started[h]=true;actions[h]=getHeroActions3300(g,h);startSeqByHero[h]=0;
  }else{started[h]=false;actions[h]=0;startSeqByHero[h]=0;setHeroActions3300(g,h,0)}
 }
 const turnHero=sameRound&&heroes.includes(savedHero)&&started[savedHero]&&!passed[savedHero]&&!heroDefeated3300(g,savedHero)?savedHero:null;
 return {round:Number(g.round||1),phase:String(g.phase||'Hero Phase'),actions,started,startSeqByHero,passed,pendingByHero,turnHero,activationSeq:Number(saved.activationSeq||0),seq:Math.max(Number(carrySeq||0),Number(saved.seq||0)),resolving:false,resolveToken:null,resolverRole:null,resolveRequestedAt:0};
}
function extraTurnState33621(g){return g.extraTurns33621||(g.extraTurns33621={used:{},active:{}})}
function extraTurnStatusFingerprint1061(g,t){
 return garrukStatusReaction1061.fingerprint(g,{...t,seq:0},0,0);
}
function eligibleExtraTurn33621(g,t,hero,source,earnedKey){
 const orb=source==='LT150',key=earnedKey??(orb?mechanics33621.orbScenarioKey(g):`${hero}:${source}:${mechanics33621.encounter(g)}`);
 if(orb&&!mechanics33621.orbAvailable(g,hero))return {error:'Orb of Ages needs its owner in a normal turn and can only be used once per Scenario.'};
 if(g.extraTurns33621?.used?.[key])return {error:'This extra-turn effect was already used.'};
 if(t.turnHero!==hero||t.passed[hero]||heroDefeated3300(g,hero)||t.resolving)return {error:'End your own active turn to take an extra turn.'};
 return {key};
}
function stageExtraTurn33621(g,t,hero,source,key){
 const extra=extraTurnState33621(g);
 extra.used[key]=true;extra.active[hero]=source;t.started[hero]=false;t.passed[hero]=false;
 const st=heroState3300(g,hero);
 if(st)for(const flag of ['turnAttackBonus','nextAttackBonus','connectedAttackThisTurn','movedTurn'])st[flag]=0;
}
function beginExtraTurn33621(r,hero,source,{earnedKey,reaction,side}={}){
 const g=gameFromRoom3300(r),t=ensureTurnAuthority3300(r);
 const eligible=eligibleExtraTurn33621(g,t,hero,source,earnedKey);
 if(eligible.error)return eligible;
 finishHeroStatuses33627(r,hero,side==='end'?reaction:null);
 if(heroDefeated3300(g,hero)){t.seq++;applyTurnAuthorityToGame3300(r);return {extraTurn:null,ended:true,fatal:true}}
 stageExtraTurn33621(g,t,hero,source,eligible.key);
 const life=startHeroTurn33621(r,hero,side==='start'?reaction:null);
 t.turnHero=life.canActivate?hero:null;t.activationSeq++;t.seq++;
 applyTurnAuthorityToGame3300(r);
 return {extraTurn:source,drawn:life.drawn};
}
function probeGarrukExtraTurn1061(g,t,hero,source,key,id){
 const A=garrukStatusReaction1061,unit=statusRules33627.body(g,hero);
 if(hero!==A.hero||tooAngryToFall1061.priorUse(g)||!unit?.hand?.some(card=>card.id==='H012-014')||
    !['Burning','Bleeding','Poisoned'].some(status=>statusRules33627.has(unit,status)))return null;
 const trial=clone3301(g),turn=clone3301(t),random=crypto.randomInt(0,0x100000000)/0x100000000;
 let hit=null;
 const capture=option=>{hit=option;return null};
 const endToken=lightingLoot1061.roomActivationToken(trial,hero,turn);
 applyHeroEndStatuses33627(trial,turn,hero,A.resolution(trial,'end',endToken,capture));
 if(!hit&&!heroDefeated3300(trial,hero)){
  stageExtraTurn33621(trial,turn,hero,source,key);
  const token=prepareHeroTurnStatuses33621(trial,turn,hero);
  const start=A.resolution(trial,'start',token,capture);
  statusRules33627.heroStart(trial,hero,{token,random:()=>random,beforeStatusDefeat:start.beforeStatusDefeat});
 }
 if(!hit)return null;
 return {...hit,extraTurnSource:source,extraTurnKey:key,requestId:crypto.randomUUID(),random,round:t.round,
  op:source==='LT150'?'EXTRA_TURN':'NIGHTSTALKER_EXTRA_TURN_1061',commandId:id};
}
function prepareGarrukExtraTurn1061(r,rn,ws,cmd,source){
 const g=gameFromRoom3300(r),t=r.turnAuthority3300,A=garrukStatusReaction1061;
 const current=currentGarrukStatusOffer1061(r);
 if(current?.extraTurnSource===source&&current.commandId===cmd.id){
  const choice=cmd.garrukStatusChoice1061;
  if(choice?.requestId!==current.requestId||typeof choice.accept!=='boolean'){
   offerGarrukStatus1061(r,rn,ws,current);
   return {waiting:true};
  }
  const reaction=A.resolution(g,current.side,current.token,hit=>choice.accept&&A.sameHit(current,hit)?hit.cardUid:null);
  reaction.random=()=>current.random;
  return {pending:true,sourceOptions:{earnedKey:current.extraTurnKey,side:current.side,reaction}};
 }
 if(source==='EQ044'||cmd.garrukStatusChoice1061)return {error:'This extra-turn damage choice is no longer current.'};
 const eligible=eligibleExtraTurn33621(g,t,ws.role,source);
 if(eligible.error)return eligible;
 const offer=probeGarrukExtraTurn1061(g,t,ws.role,source,eligible.key,cmd.id);
 if(!offer)return {};
 const original=g[A.field];
 g[A.field]={...offer,fingerprint:extraTurnStatusFingerprint1061(g,t)};
 if(!saveRoomState(rn,r.latestState)){
  if(original)g[A.field]=original;else delete g[A.field];
  return {error:'The extra-turn damage Reaction could not be saved. Retry from the current room state.'};
 }
 offerGarrukStatus1061(r,rn,ws,g[A.field]);
 return {waiting:true};
}
function normalizeTurnHero3300(r){
 const t=r?.turnAuthority3300,g=gameFromRoom3300(r);if(!t||!g)return false;
 const h=String(t.turnHero||'');
 if(!h)return false;
 if(!party3300(g).includes(h)||heroDefeated3300(g,h)||statusRules33627.offBoard(statusRules33627.body(g,h))||t.passed?.[h]===true){t.turnHero=null;t.activationSeq=Number(t.activationSeq||0)+1;return true}
 return false;
}
function ensureTurnAuthority3300(r){
 const g=gameFromRoom3300(r);if(!g)return null;
 const t=r.turnAuthority3300;
 if(!t||Number(t.round)!==Number(g.round)||(!t.resolving&&String(t.phase)!==String(g.phase))){r.turnAuthority3300=buildTurnAuthority3300(r,t?.seq||0)}
 normalizeTurnHero3300(r);
 return r.turnAuthority3300;
}
function applyTurnAuthorityToGame3300(r,targetState=r.latestState){
 const t=r.turnAuthority3300,g=targetState?.game;if(!t||!g)return;
 if(t.turnHero&&t.turnHero!==g.roomAuthority3300?.turnHero){
  for(const hero of party3300(g))if(hero!==t.turnHero)statusRules33627.expireSmoke(g,hero);
 }
 // While a room resolution token is outstanding, the canonical gameplay snapshot stays
 // in Hero Phase until the designated resolver returns the complete result. This prevents
 // clients from independently entering World Phase.
 if(!t.resolving){g.round=t.round;g.phase=t.phase}
 g.passedHeroes32521=g.passedHeroes32521||{};
 for(const h of party3300(g)){
   if(Object.prototype.hasOwnProperty.call(t.actions,h))setHeroActions3300(g,h,t.actions[h]);
   if(t.passed?.[h])g.passedHeroes32521[h]=true;else delete g.passedHeroes32521[h];
 }
 g.roomAuthority3300={version:ROOM_ENGINE_VERSION_3300,turnProtocol:'room-turn-owner-v2',round:t.round,phase:t.phase,seq:t.seq,actions:{...t.actions},started:{...t.started},startSeqByHero:{...t.startSeqByHero},turnHero:t.turnHero||null,activationSeq:Number(t.activationSeq||0),resolving:!!t.resolving,resolverRole:t.resolverRole||null};
 targetState.roomAuthority3300={...g.roomAuthority3300};
}
function turnPublic3300(r){
 const t=ensureTurnAuthority3300(r);if(!t)return null;
 const sequenceActions=kaelSequence1061.types(gameFromRoom3300(r),true);
 return {...(sequenceActions.length?{kaelSequenceActions1061:sequenceActions}:{}),version:ROOM_ENGINE_VERSION_3300,serverBuild:SERVER_BUILD_33621,damageConsumables1089:true,turnProtocol:'room-turn-owner-v2',round:t.round,phase:t.phase,actions:{...t.actions},started:{...t.started},startSeqByHero:{...t.startSeqByHero},passed:{...t.passed},pendingByHero:{...t.pendingByHero},turnHero:t.turnHero||null,activationSeq:Number(t.activationSeq||0),seq:t.seq,resolving:!!t.resolving,resolverRole:t.resolverRole||null};
}
function broadcastTurn3300(r,rn,extra={}){const data={...turnPublic3300(r),...extra};for(const peer of r.clients)send(peer,{type:'TURN_STATE',room:rn,from:'SERVER',data})}
function pruneProcessed3300(r){if(!r.processedCommands3300)r.processedCommands3300=new Map();while(r.processedCommands3300.size>1500){const first=r.processedCommands3300.keys().next().value;r.processedCommands3300.delete(first)}}
function commandSeen3300(r,id){return !!id&&r.processedCommands3300?.has(id)}
function rememberCommand3300(r,id,result){if(!id)return;if(!r.processedCommands3300)r.processedCommands3300=new Map();r.processedCommands3300.set(id,result||true);pruneProcessed3300(r)}
function autoCompleteSpentHero3300(r,settledHero=null){
 if(aldricGrantPending1061(gameFromRoom3300(r)))return false;
 const t=ensureTurnAuthority3300(r),g=gameFromRoom3300(r);if(!t||!g||t.phase!=='Hero Phase'||t.resolving||!t.turnHero)return false;
 const h=t.turnHero,roomPending=r.explorePending3305||{};
 if(scoutCompass1061.candidate(g,h))return false;
 if(currentGarrukStatusOffer1061(r)?.extraTurnSource)return false;
 if(merchantTerrain33627.hasLostMerchantChoice(g,h))return false;
 if(Number(t.actions?.[h]||0)>0||t.pendingByHero?.[h]||lucienStorm1061.pending(g,h)||noWitnesses1061.pending(g,h)||kaelBeyond1061.pending(g,h)||garrukRampage1061.current(g,h)||drivingAssault1061.current(g,h)||garrukTitan1061.pending(g,h)||garrukFury1061.pending(g,h)||runicRealityPending1061(g,h)||roomPending[h]||resourceRollPending1058(g)||firstVisit1061.blocking(g,h)||searchShortcut1061.canMove(g,h)||searchShortcut1061.pathfinderCanMove(g,h)||quickStrike1061.moves(g,h).length||wandShadows1061.offer(g,h)||worldTreeBow1061.pending(g,h))return false;
 if(h==='Kael'&&!kaelSequence1061.offer(g,h,{turnHero:h,room:true}).error)return false;
 const nightKey=`${h}:EQ044:${mechanics33621.encounter(g)}`;
 if(h!==settledHero&&mechanics33621.equipped(g,h,'EQ044')&&!extraTurnState33621(g).used[nightKey])return false;
 finishHeroStatuses33627(r,h);
 if(g.extraTurns33621?.active)delete g.extraTurns33621.active[h];
 t.passed[h]=true;g.passedHeroes32521=g.passedHeroes32521||{};g.passedHeroes32521[h]=true;t.turnHero=null;t.activationSeq=Number(t.activationSeq||0)+1;t.seq++;applyTurnAuthorityToGame3300(r);
 debugEvent('ROOM_TURN_AUTO_COMPLETE_33621',{hero:h,round:t.round,activationSeq:t.activationSeq});return true;
}
function pendingLastCitadelOwner1061(r,g){
 const rules=legendaryBastion1061.lastCitadel;
 return [...r.clients].find(client=>client.readyState===1&&client.joinReady&&rules.pending(g,client.role))?.role;
}
function allHeroesFinished3300(r){
 const t=ensureTurnAuthority3300(r),g=gameFromRoom3300(r);if(!t||!g||t.phase!=='Hero Phase'||t.resolving)return false;
 if(pendingLastCitadelOwner1061(r,g))return false;
 if(g.campaign?.downtime===true||resourceRollPending1058(g)||questRewards33622.veiledCrownReady(g)||questRewards33622.mountainHeartReady(g)||questRewards33622.hollowBloomReady(g)||questRewards33622.drownedTideReady(g)||questRewards33622.fallenSunReady(g))return false;
 const crossing=encounterEffects1070.hazardFollowUp(g);
 if(crossing&&encounterEffects1070.hazardFollowUpHero(g,crossing))return false;
 if(scoutPatrol1061.watchtowerPending(g))return false;
 const heroes=party3300(g).filter(h=>!heroDefeated3300(g,h)&&(!statusRules33627.offBoard(statusRules33627.body(g,h))||
  h===temporalStasis1061.hero&&!t.started?.[h])),roomPending=r.explorePending3305||{};
 if(!heroes.length)return party3300(g).length>0&&!Object.keys(roomPending).length;
 return heroes.every(h=>t.passed?.[h]===true&&!t.pendingByHero?.[h]&&!roomPending[h]&&!firstVisit1061.blocking(g,h)&&!scoutCompass1061.candidate(g,h));
}
function liveResolver3300(r){
 const live=[...r.clients].filter(c=>c.readyState===1&&c.joinReady);
 if(r.host&&live.includes(r.host))return r.host;
 return live[0]||null;
}
// Check the authoritative board before any automatic last-Action turn release.
function settleQ001Victory1079(r,rn){
 const g=gameFromRoom3300(r),t=ensureTurnAuthority3300(r);
 if(!r.adventureStarted||!q001Victory1079.active(g)||!t||t.resolving||r.phaseTxn3320||g.phase!=='Hero Phase')return false;
 if(r.enemyActivation1074||pendingEnemyActivation1074(g)||(enemyStore1074(g).pending||[]).some(e=>e.type==='choice'&&heroHpRead3303(g,e.targetId)>0))return false;
 if(Object.values(t.pendingByHero||{}).some(Boolean)||terminalPromptPending1061(r))return false;
 const result=q001Victory1079.settle(g,{actor:party3300(g).includes(t.turnHero)?t.turnHero:undefined});
 if(result.error){persistLog(`Q001 VICTORY ${rn} settlement deferred: ${result.error}`);return false}
 if(!result.changed)return false;
 if(result.receipt&&result.game.campaign.downtime&&masterworksDowntimeCapability1061.enabled(result.game)){
  const deaths=questTransition33626.settlePermanentDeaths(result.game);
  if(deaths.error){persistLog(`Q001 VICTORY ${rn} memorial settlement deferred: ${deaths.error}`);return false}
 }
 r.latestState.game=result.game;
 if(result.receipt){
  ensureResourceStore3310(r);r.resourceSeq3310++;
  r.latestState.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};result.game.resourceAuthority3310={...r.latestState.resourceAuthority3310};
  r.combatResourceRebase1075=null;r.goldContext1067={source:'Quest reward',cardId:'Q001',detail:'Room-confirmed Captain victory'};
  debugEvent('ROOM_QUEST_REWARD_33622',{room:rn,receipt:result.receipt});
 }
 r.revision=Number(r.revision||0)+1;
 saveRoomState(rn,r.latestState);
 persistLog(`Q001 VICTORY ${rn} captain confirmed; completed=${!!result.receipt} rev=${r.revision}`);
 for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
 if(result.receipt){broadcastResources3310(r,rn,{reason:'q001-victory'});broadcastHero3303(r,rn,{reason:'q001-victory'});broadcastTurn3300(r,rn,{reason:'q001-victory'})}
 return true;
}
function placedObjectiveVictoryReady1061(g){
 return (locationQuest33627.beaconVictory(g)||q004Journal1061.chiefVictory(g)||q005Supply1061.victory(g)||
  partyResourceSources1058.caravanAmbushVictory(g)||partyResourceSources1058.questLedgerVictory(g))&&party3300(g).some(hero=>!heroDefeated3300(g,hero));
}

function settlePlacedObjectiveVictory1061(r,rn,actor){
 const current=gameFromRoom3300(r);
 if(!r.adventureStarted||!placedObjectiveVictoryReady1061(current)||current.phase!=='Hero Phase')return false;
 const turn=ensureTurnAuthority3300(r);
 if(turn.resolving||r.phaseTxn3320||r.enemyActivation1074||pendingEnemyActivation1074(current)||
    Object.values(turn.pendingByHero||{}).some(Boolean)||terminalPromptPending1061(r))return false;
 const state=clone3301(r.latestState),game=state.game,outcome=clone3301(game),campaign=outcome.campaign;
 const quest=campaign.currentQuest;
 const day=Number(campaign.day||1),event={Q003:'WE001',Q004:'WE002',Q005:'WE002',Q013:'WE005',Q017:'WE006'}[quest];
 const finalDay=campaign.activeEvent===event&&day>=(quest==='Q003'?5:6);
 if(quest==='Q003'){
  campaign.q003.resolved=true;campaign.q003RewardClaimed=true;
  const effects=campaign.effects??=[];
  if(!effects.includes(locationQuest33627.beaconTravelEffect))effects.push(locationQuest33627.beaconTravelEffect);
 }else{
  campaign.genericQuest.resolved=true;
  campaign[`${quest}RewardClaimed`]=true;
 }
 (campaign.questStatus??={})[quest]='Completed';
 campaign.lastQuestOutcome={quest,outcome:'Completed',day};
 (campaign.history??=[]).push({event:campaign.activeEvent,...campaign.lastQuestOutcome,at:new Date().toISOString(),
  heroes32548:party3300(game),kills32548:Object.fromEntries(party3300(game).map(hero=>[hero,Number(game.heroKills3259?.[hero]||0)]))});
 campaign.day=finalDay?day:day+1;
 campaign.downtime=finalDay;
 campaign.afterQuestExplore32920={active:!finalDay,quest,startedRound:Number(game.round||1),legacy:false};
 (campaign.afterQuestExploreDismissed32920??={})[quest]=finalDay;
 const reward=questRewards33622.awardTransition(game,outcome,{actor:party3300(game).includes(actor)?actor:undefined});
 if(!reward.changed)return false;
 questRewards33622.preserve(game,outcome);
 if(quest==='Q017')partyResourceSources1058.rememberQuietNetwork(outcome);
 if(game.campaign.factionReputation3342)campaign.factionReputation3342=clone3301(game.campaign.factionReputation3342);
 game.campaign=campaign;
 if(finalDay&&masterworksDowntimeCapability1061.enabled(game)&&questTransition33626.settlePermanentDeaths(game).error)return false;
 const victoryText={Q003:'Fallen Watchtower is clear and the Beacon is lit.',Q004:'Goblin War Camp revealed and the War Chief defeated.',Q005:'All Supply Crates destroyed and the Goblin War Chief defeated.',
  Q013:'Both Survivors rescued and the Black Wax Seal recovered from the Veiled Agent.',Q017:'Quiet Crown Supply Network Destroyed.'}[quest];
 (game.adventureLog??=[]).unshift(`${quest} COMPLETE — ${victoryText}`);
 const signet=reward.receipt.q005WarChiefSignet1061;
 if(signet?.status==='awarded')game.adventureLog.unshift(`${signet.hero} gains LT093 — War Chief’s Signet.`);
 ensureResourceStore3310(r);
 const previous={latestState:r.latestState,resourceSeq3310:r.resourceSeq3310,revision:r.revision,goldLedger1067:r.goldLedger1067,
  goldContext1067:r.goldContext1067,combatResourceRebase1075:r.combatResourceRebase1075};
 r.latestState=state;r.revision++;r.resourceSeq3310++;
 r.goldContext1067={source:'Quest reward',cardId:quest,detail:quest==='Q003'?'Watchtower Beacon victory':quest==='Q013'?'Caravan rescue':quest==='Q017'?'Guildhall escape':'War Camp victory'};
 r.combatResourceRebase1075=null;
 state.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};game.resourceAuthority3310={...state.resourceAuthority3310};
 if(!saveRoomState(rn,state)){Object.assign(r,previous);return false;}
 debugEvent('ROOM_QUEST_REWARD_33622',{room:rn,receipt:reward.receipt});
 for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:state});
 broadcastResources3310(r,rn,{reason:`${quest.toLowerCase()}-victory`});broadcastHero3303(r,rn,{reason:`${quest.toLowerCase()}-victory`});broadcastTurn3300(r,rn,{reason:`${quest.toLowerCase()}-victory`});
 return true;
}

function roomMaulContinuation1061(r,g,hero){
 return enemyWorld1074.pendingArcLightning(g,hero).length>0||maulOfTheMountain1061.pending(g,hero).length>0||tridentOfTheTides1061.pending(g,hero).length>0||!!lucienStorm1061.pending(g,hero)||!!noWitnesses1061.pending(g,hero)||!!kaelBeyond1061.pending(g,hero)||
  healingSummons33627.hasPending(g,hero)||!!garrukFury1061.pending(g,hero)||!!garrukTitan1061.pending(g,hero)||
  !!garrukRampage1061.current(g,hero)||!!drivingAssault1061.current(g,hero)||!!r.explorePending3305?.[hero]||
  !!mechanics33621.hero(g,hero).rapidPendingId;
}
function goblinTrapQuestDefeat1061(g){
 const c=g?.campaign,heroes=party3300(g);
 return !!c?.currentQuest&&!c.downtime&&!c.campaignEnded&&c.questStatus?.[c.currentQuest]!=='Completed'&&
  heroes.length>0&&heroes.every(hero=>heroDefeated3300(g,hero));
}
function pendingGoblinTrapQuestDefeat1061(g){
 const defeat=g?.goblinTrapQuestDefeat1061;
 return !!defeat&&defeat.quest===g.campaign?.currentQuest&&defeat.round===g.round&&goblinTrapQuestDefeat1061(g);
}
function maybeRequestRoundResolution3300(r,rn,reason='turn-state',settledHero=null){
 const activeGame1074=gameFromRoom3300(r),trapDefeat=pendingGoblinTrapQuestDefeat1061(activeGame1074);
 if(trapDefeat)reason='goblin-trap-quest-defeat';
 else{
  if(r.enemyActivation1074||activeGame1074&&(pendingEnemyActivation1074(activeGame1074)||(enemyStore1074(activeGame1074).pending||[]).some(e=>e.type==='choice'&&heroHpRead3303(activeGame1074,e.targetId)>0)))return false;
  if(enemyWorld1074.pendingArcLightning(activeGame1074).length||maulOfTheMountain1061.pending(activeGame1074).length||tridentOfTheTides1061.pending(activeGame1074).length||automaticCountermeasure1061.pendingForced(activeGame1074))return false;
  settleQ001Victory1079(r,rn);
  settlePlacedObjectiveVictory1061(r,rn,settledHero);
  if(placedObjectiveVictoryReady1061(gameFromRoom3300(r)))return false;
  // Keep the same turn and revision while the confirmed final Action settles the Quest.
  if(enemyWorld1074.q039Victory(activeGame1074)||enemyWorld1074.q045Victory(activeGame1074)||enemyWorld1074.q051Victory(activeGame1074)||enemyWorld1074.q063Victory(activeGame1074)||enemyWorld1074.q053Victory(activeGame1074)||enemyWorld1074.q065Victory(activeGame1074)||enemyWorld1074.q068Victory(activeGame1074)||enemyWorld1074.q069Victory(activeGame1074)||enemyWorld1074.q056VictoryEvidence(activeGame1074)||enemyWorld1074.q057VictoryEvidence(activeGame1074)||
     enemyWorld1074.q058NeedsChoice(activeGame1074)||enemyWorld1074.q058VictoryEvidence(activeGame1074)||
     enemyWorld1074.q059VictoryEvidence(activeGame1074))return false;
  const completed=autoCompleteSpentHero3300(r,settledHero);if(completed){r.revision=Number(r.revision||0)+1;saveRoomState(rn,r.latestState);broadcastHero3303(r,rn,{reason:'hero-activation-ended'});for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,statusOnly33627:true,data:r.latestState});broadcastTurn3300(r,rn,{reason:'hero-actions-spent'})}if(!allHeroesFinished3300(r))return false;
 }
 const t=ensureTurnAuthority3300(r);
 if(!t||!r.adventureStarted||t.resolving)return false;
 const resolver=liveResolver3300(r);if(!resolver)return false;
 t.resolving=true;t.phase='Resolving';t.resolverRole=resolver.role||null;t.resolveToken=crypto.randomBytes(18).toString('hex');t.resolveRequestedAt=Date.now();t.seq++;
 applyTurnAuthorityToGame3300(r);const phaseJob3320=beginPhaseJob3320(r,rn,resolver,reason);saveRoomState(rn,r.latestState);
 broadcastTurn3300(r,rn,{reason:'round-complete'});broadcastPhase3311(r,rn,{reason:'phase-job-start'});
 send(resolver,{type:'ROUND_RESOLVE',room:rn,from:'SERVER',data:{token:t.resolveToken,round:t.round,seq:t.seq,resolverRole:t.resolverRole,reason,phaseTxnId:phaseJob3320?.id||null,serverSeed3320:phaseJob3320?.seed??null,beforeDigest:phaseJob3320?.beforeDigest||null,phaseJobVersion:ROOM_PHASE_JOB_VERSION_3320}});
 for(const peer of r.clients)if(peer!==resolver)send(peer,{type:'ROUND_RESOLVE_WAIT',room:rn,from:'SERVER',data:{round:t.round,resolverRole:t.resolverRole,seq:t.seq,phaseTxnId:phaseJob3320?.id||null}});
 debugEvent('ROOM_PHASE_JOB_3320',{room:rn,round:t.round,resolverRole:t.resolverRole,reason,seq:t.seq,phaseTxnId:phaseJob3320?.id,beforeDigest:phaseJob3320?.beforeDigest});
 persistLog(`ROOM AUTH ${rn} round=${t.round} complete -> phaseJob=${phaseJob3320?.id||'none'} resolver=${t.resolverRole} seq=${t.seq}`);
 return true;
}
function resetResolverIfGone3300(r,rn,role){
 if(r.enemyActivation1074?.resolverRole===role){cancelEnemyChoices1074(r,rn,r.enemyActivation1074.token,'The rules worker disconnected.');r.enemyActivation1074=null;setImmediate(()=>announceEnemyActivation1074(r,rn))}
 const t=r.turnAuthority3300;if(!t?.resolving||t.resolverRole!==role)return;
 cancelEnemyChoices1074(r,rn,t.resolveToken,'The rules worker disconnected.');
 t.resolving=false;t.phase='Hero Phase';t.resolveToken=null;t.resolverRole=null;t.resolveRequestedAt=0;t.seq++;r.phaseTxn3320=null;
 broadcastTurn3300(r,rn,{reason:'resolver-disconnected'});setTimeout(()=>maybeRequestRoundResolution3300(r,rn,'resolver-disconnected'),50);
}
function preserveServerTurnFields3300(r,incoming){
 const t=ensureTurnAuthority3300(r);if(!t||!incoming?.game)return incoming;
 // A snapshot can be sent before the room grants an extra turn. Keep the
 // room's current grant and use receipts when accepting that snapshot.
 const extra=gameFromRoom3300(r).extraTurns33621;
 if(extra)incoming.game.extraTurns33621=clone3301(extra);
 else delete incoming.game.extraTurns33621;
 applyTurnAuthorityToGame3300(r,incoming);return incoming;
}

// 3.30.2: a failed Quest intentionally rebuilds the same scenario at Round 1 while
// the room's round-resolution token is still outstanding. That is a terminal result
// of the old round, not a round regression. Only accept the reset when the returned
// state proves the Quest failed and is now in Campaign Downtime.
function failedQuestResetResolution3302(state,t,fromRound){
 const g=state?.game,c=g?.campaign,last=c?.lastQuestOutcome;
 if(!g||!c||!last||!t)return false;
 const from=Number(fromRound||0),roomRound=Number(t.round||0),to=Number(g.round||0);
 const q=String(c.currentQuest||''),lastQ=String(last.quest||'');
 return from===roomRound && to===1 && String(g.phase||'')==='Hero Phase' &&
   String(last.outcome||'')==='Failed' && c.downtime===true && !!q && q===lastQ;
}

// ===== 3.30.1 ROOM-AUTHORITATIVE SHARED COMBAT LEDGER =====
// Clients still calculate card text during this migration stage, but changes to shared Enemy
// state are committed as additive room commands. Whole-game snapshots cannot resurrect,
// heal, remove, or move an existing Enemy behind the room ledger.
const ROOM_COMBAT_VERSION_3301='3.30.3';
function clone3301(v){return v==null?v:JSON.parse(JSON.stringify(v))}
// Enemy rule receipts are durable even when a prevention leaves Health unchanged.
// Ordinary compatibility snapshots cannot author these fields; shared reducers or
// the designated, source-checked phase worker are their only mutation paths.
function enemyStore1074(g){const store=enemyWorld1074.state(g);if(store)store.sourceHash=enemyWorld1074.C.source.sha256;return store}
function enemyMetadata1074(g){return {sourceHash1074:enemyWorld1074.C.source.sha256,enemyRules1074:clone3301(enemyStore1074(g)),[statusRules33627.defensiveSlashField1061]:clone3301(g[statusRules33627.defensiveSlashField1061]||null)}}
function enemyProofSource1074(cmd){return cmd.sourceHash1074===enemyWorld1074.C.source.sha256?null:'Enemy rules changed. Refresh before resolving this effect.'}
const enemyTransactions1074=[];
function withEnemyRules1074(g,fn){enemyTransactions1074.push(g);try{return fn()}finally{enemyTransactions1074.pop()}}
function gameForEnemy1074(unit){
 const games=[...enemyTransactions1074].reverse();for(const r of rooms.values())if(r.latestState?.game)games.push(r.latestState.game);
 return games.find(g=>Object.values(g.tiles||{}).some(t=>(t.enemies||[]).includes(unit)))||null;
}
statusRules33627.setDamageInterceptor1074((unit,amount,options)=>{const g=gameForEnemy1074(unit);return g?enemyWorld1074.damageEnemy(g,unit,amount,options).damage:null});
statusRules33627.setRecoveryInterceptor1074((unit,amount)=>{
 const games=[...enemyTransactions1074].reverse();for(const r of rooms.values())if(r.latestState?.game)games.push(r.latestState.game);
 for(const g of games){const h=party3300(g).find(h=>statusRules33627.body(g,h)===unit);if(h)return enemyWorld1074.recover(g,h,amount)}return amount;
});
function enemyNeedsProof1074(en){return en?.q005WarChief1061===true||(enemyWorld1074.A.contracts[enemyWorld1074.enemyId(en)]?.clauses||[]).some(c=>c.hooks.some(h=>['defense','receivedDamage','enemyDefeat'].includes(h)))}
function enemyMoveSignature1074(g){return {rules:clone3301(enemyStore1074(g)),enemies:[...enemyMap3301(g)].map(([id,q])=>({id,key:q.tileKey,hp:q.enemy.hp,conditions:q.enemy.conditions||[],state:q.enemy.enemyState1074||{}}))}}
const enemyGrantedAttacks1074=Object.freeze({'H001-013':{cost:2,distance:2,self:false},'H001-020':{cost:2,distance:0,self:true}});
function enemyGrantActivation1074(g,h){return [enemyWorld1074.scope(g),g.round,h,g.roomAuthority3300?.startSeqByHero?.[h]||0].join(':')}
function volatileReinforcedActive1061(g,hero){
 return hero==='Malachar'&&g.reinforcedVolatile1061?.activation===enemyGrantActivation1074(g,hero);
}
// The existing combat and Hero movement receipts resolve before the Action
// ledger may publish the card cost. Count the defeat once both facts arrive.
const aldricDefeatCards1061=new Set(['H001-001','H001-002']);
const aldricDefeatId1061=/^[a-f0-9-]{36}$/;
function settleAldricDefeat1061(g,resolutionId,fact){
 const store=enemyStore1074(g),activation=enemyGrantActivation1074(g,'Aldric');
 if(store.aldricDefeatCredits1061?.activation!==activation)store.aldricDefeatCredits1061={activation,receipts:{}};
 const receipt=store.aldricDefeatCredits1061.receipts[resolutionId]??={};
 if(receipt.settled)return false;
 Object.assign(receipt,fact);
 if(!receipt.paid||!receipt.enemyId)return false;
 receipt.settled=true;
 const kills=g.heroKills3259??={};
 kills.Aldric=Number(kills.Aldric||0)+1;
 return true;
}
function recordEnemyActionSpend1074(g,h,amount,command={}){
 if(amount<=0)return;const store=enemyStore1074(g),activation=enemyGrantActivation1074(g,h),entries=store.heroActionSpends??={},prior=entries[h];
 const row=prior?.activation===activation?prior:(entries[h]={activation,spent:0,claimed:0});row.spent+=amount;
 const shieldChargeUid=h==='Aldric'&&/^shield-charge-card:(.{1,140})$/.exec(String(command.reason||''))?.[1];
 if(amount===2&&shieldChargeUid&&heroCardZones3310(g,h).hand.some(card=>card.id==='H001-006'&&card.uid===shieldChargeUid))
  row.shieldCharge1061={cardUid:shieldChargeUid};
 const twinBladesUid=h==='Lyra'&&/^twin-blades-attack-payment:(.{1,140})$/.exec(String(command.reason||''))?.[1];
 const paidTwinBlades=amount===2&&twinBladesUid&&heroCardZones3310(g,h).hand.some(card=>card.id==='H002-004'&&card.uid===twinBladesUid);
 if(paidTwinBlades)row.twinBladesPaid1061=twinBladesUid;
 const tempoUid=/^duelist-tempo-card:(.{1,140})$/.exec(String(command.reason||''))?.[1];
 // Keep the saved payment field so a pending Flashing Blades can still settle after reload.
 if(amount===2&&tempoUid&&duelistTempoCard1061(g,h,tempoUid))row.flashingTempoPaid1061=tempoUid;
 const resolutionId=h==='Aldric'&&/^aldric-defeat-payment:([a-f0-9-]{36})$/.exec(String(command.reason||''))?.[1];
 if(garrukFury1061.qualifies(g,h)&&
    (command.combatPending33621===true||command.reason==='relentless-fury-attack-payment')){
  row.relentlessFuryPaid1061=Number(row.relentlessFuryPaid1061||0)+amount;
  row.relentlessFuryHeld1061=heroCardZones3310(g,h).hand.map(card=>card.uid);
 }
 if(statusRules33627.wearWeapon(g,h,'EQ016')&&
    (command.recklessAssault1061===true||command.combatPending33621===true||resolutionId))
  row.recklessAssaultPaid1061=Number(row.recklessAssaultPaid1061||0)+amount;
 const spell=/^shadow-step-spell:([a-zA-Z0-9:_-]{1,140})$/.exec(String(command.reason||''))?.[1];
 if(spell&&statusRules33627.wearWeapon(g,h,'EQ072')){
  const paid=row.wandSpellPaid1061??={};
  paid[spell]=Number(paid[spell]||0)+amount;
 }
 if(command.combatPending33621===true||command.reason==='skullcrusher-attack-payment')row.heavySwingAttackPaid1061=Number(row.heavySwingAttackPaid1061||0)+amount;
 if(h==='Elara'&&(command.combatPending33621===true||['consecrating-attack-payment','maul-attack-payment','runic-weapon-attack-payment','skullcrusher-attack-payment',
    'whetstone-attack-payment','goblinbane-oil-attack-payment','flaming-longsword-combat-payment'].includes(command.reason)))
  row.consecrationAttackPaid33627=Number(row.consecrationAttackPaid33627||0)+amount;
 if(maulOfTheMountain1061.weapon(g,h)&&(command.combatPending33621===true||['maul-attack-payment','consecrating-attack-payment','runic-weapon-attack-payment','whetstone-attack-payment'].includes(command.reason)))
  row.maulAttackPaid1061=Number(row.maulAttackPaid1061||0)+amount;
 if(maulOfTheMountain1061.weapon(g,h)&&command.reason==='maul-attack-payment')row.maulAttackWaiting1061=true;
 if(enemyWorld1074.carriesDragonfire(g,h)&&(command.combatPending33621===true||resolutionId||[
    'dragonfire-attack-payment','runic-weapon-attack-payment','titan-basic-attack-payment','skullcrusher-attack-payment','whetstone-attack-payment','equipment-basic-attack-payment',
    'quick-strike-combat-payment','living-arrow-attack-payment','deep-quiver-attack-payment','rowan-quarry-attack-payment',
    'volcanic-burst-attack-payment','goblinbane-oil-attack-payment','nights-whisper-basic-attack','explosive-crossbow-attack-payment',
    'flaming-longsword-combat-payment','consecrating-attack-payment','maul-attack-payment',
   ].includes(command.reason)||String(command.reason||'').startsWith('owlbear-fletching-payment:')))
  row.dragonfirePaid1061=Number(row.dragonfirePaid1061||0)+amount;
 if(statusRules33627.wearWeapon(g,h,'EQ006')&&(command.combatPending33621===true||resolutionId||
    ['flaming-longsword-combat-payment','whetstone-attack-payment','goblinbane-oil-attack-payment'].includes(command.reason)))
  row.flamingLongswordPaid1061=Number(row.flamingLongswordPaid1061||0)+amount;
 if(statusRules33627.wearWeapon(g,h,'EQ010')&&(command.combatPending33621===true||resolutionId||[
    'precise-strike-attack-payment','whetstone-attack-payment','goblinbane-oil-attack-payment',
    'consecrating-attack-payment','runic-weapon-attack-payment','dragonfire-attack-payment'
   ].includes(command.reason)))
  row.preciseStrikePaid1061=Number(row.preciseStrikePaid1061||0)+amount;
 if(enemyWorld1074.dragonsteelLongsword(g,h)&&(command.combatPending33621===true||[
    'dragonsteel-attack-payment','whetstone-attack-payment','goblinbane-oil-attack-payment','runic-weapon-attack-payment',
    'dragonfire-attack-payment'
   ].includes(command.reason)))
  row.dragonsteelPaid1061=Number(row.dragonsteelPaid1061||0)+amount;
 if(command.combatPending33621===true||['deep-quiver-attack-payment','living-arrow-attack-payment'].includes(command.reason))row.deepQuiverPaid1061=Number(row.deepQuiverPaid1061||0)+amount;
 if(statusRules33627.wearWeapon(g,h,'EQ116')&&(command.combatPending33621===true||
    /(?:^card-action-payment$|attack-payment$|^owlbear-fletching-payment:)/.test(command.reason||'')))
  row.channelAttackPaid1061=Number(row.channelAttackPaid1061||0)+amount;
 const roundWeapon=g.equipped?.[h]?.Weapon;
 if(['EQ123','EQ126'].includes(roundWeapon)&&statusRules33627.wearWeapon(g,h,roundWeapon)&&(command.combatPending33621===true||resolutionId||
    ['hex-focus-attack-payment','skirmish-shot-attack-payment','deep-quiver-attack-payment','whetstone-attack-payment','rowan-quarry-attack-payment',
     'goblinbane-oil-attack-payment','dragonfire-attack-payment','runic-weapon-attack-payment','consecrating-attack-payment',
     'volcanic-burst-attack-payment','relentless-fury-attack-payment','titan-basic-attack-payment'].includes(command.reason)||
    String(command.reason||'').startsWith('owlbear-fletching-payment:'))){
  const field=roundWeapon==='EQ123'?'hexFocusPaid1061':'skirmishShotPaid1061';
  row[field]=Number(row[field]||0)+amount;
 }
 const bow=worldTreeBow1061.current(g,h);
 if(bow?.mode&&(command.combatPending33621===true||command.reason==='living-arrow-attack-payment'||command.reason==='deep-quiver-attack-payment'||
    command.reason==='whetstone-attack-payment'||String(command.reason||'').startsWith('owlbear-fletching-payment:')))
  row.livingArrowPaid1061=Number(row.livingArrowPaid1061||0)+amount;
 if(h==='Rowan'&&(command.combatPending33621===true||['rowan-quarry-attack-payment','deep-quiver-attack-payment',
    'living-arrow-attack-payment','goblinbane-oil-attack-payment','whetstone-attack-payment','quick-strike-combat-payment','maul-attack-payment'].includes(command.reason)||
    String(command.reason||'').startsWith('owlbear-fletching-payment:')))
  row.rowanQuarryPaid1061=Number(row.rowanQuarryPaid1061||0)+amount;
 if(!paidTwinBlades&&heroAttackValue1074.crossbowCopy(g,h)&&(command.combatPending33621===true||command.reason==='explosive-crossbow-attack-payment'))
  row.explosiveBoltPaid1061=Number(row.explosiveBoltPaid1061||0)+amount;
 if(!paidTwinBlades&&heroAttackValue1074.arcaneBallistaCopy(g,h)&&(command.combatPending33621===true||
    /^(?:card-action-payment|.*attack-payment|owlbear-fletching-payment:.*)$/.test(command.reason||''))){
  row.arcaneBallistaPaid1061=Number(row.arcaneBallistaPaid1061||0)+amount;
  row.arcaneBallistaCards1061=[...new Set([...(row.arcaneBallistaCards1061||[]),...heroCardZones3310(g,h).hand.map(card=>card.uid)])];
 }
 if(command.combatPending33621===true||['runic-weapon-attack-payment','dragonfire-attack-payment','titan-basic-attack-payment','explosive-crossbow-attack-payment','rowan-quarry-attack-payment',
    'deep-quiver-attack-payment','living-arrow-attack-payment','goblinbane-oil-attack-payment','whetstone-attack-payment',
    'skullcrusher-attack-payment','quick-strike-combat-payment','volcanic-burst-attack-payment','flaming-longsword-combat-payment',
    'maul-attack-payment','consecrating-attack-payment'].includes(command.reason)||
    String(command.reason||'').startsWith('owlbear-fletching-payment:'))
  row.etchedWeaponPaid1061=Number(row.etchedWeaponPaid1061||0)+amount;
 if(h==='Garruk'&&garrukTitan1061.active(g)&&(command.combatPending33621===true||command.reason==='titan-basic-attack-payment'))
  row.titanBasicPaid1061=Number(row.titanBasicPaid1061||0)+amount;
 if(command.reason==='skullcrusher-move-payment')row.heavySwingMovePaid1061=Number(row.heavySwingMovePaid1061||0)+amount;
 if(command.reason==='tower-shield-move-payment'&&towerShield1061.equipped(g,h))row.towerShieldMovePaid1061=Number(row.towerShieldMovePaid1061||0)+amount;
 if(g.campaign?.currentQuest==='Q047'&&['q047-choked-move-payment','skullcrusher-move-payment','tower-shield-move-payment'].includes(command.reason))
  row.q047ChokedMovePaid=Number(row.q047ChokedMovePaid||0)+amount;
 if(command.arrowsMovePayment1061)row.arrowsMovePayment1061={...clone3301(command.arrowsMovePayment1061),amount};
 if(command.oasisMovePayment1061)row.oasisMovePayment1061={...clone3301(command.oasisMovePayment1061),amount};
 if(command.reason==='equipment-basic-attack-payment'&&amount===1&&enemyWorld1074.equipmentMeleeReachWeapon(g,h))row.equipmentBasicPaid1061=Number(row.equipmentBasicPaid1061||0)+amount;
 const selectedFletching=owlbearFletching1061.selection(g,h);
 if(selectedFletching&&command.reason===`owlbear-fletching-payment:${selectedFletching.id}`)
  row.owlbearFletchingPaid1061={id:selectedFletching.id,amount};
 const oil=goblinbaneOil1061.selection(g,h);
 if(oil&&command.goblinbaneOil1061===oil.id)row.goblinbaneOilPaid1061={id:oil.id,amount};
 const vaelisUid=h==='Vaelis'&&/^runic-vaelis-spell-payment:([a-zA-Z0-9:_-]{1,140})$/.exec(String(command.reason||''))?.[1];
 if(vaelisUid&&heroCardZones3310(g,h).hand.some(card=>card.uid===vaelisUid&&runicVaelisSpell1061(card))){
  const paid=row.vaelisSpellPaid1061??={};
  paid[vaelisUid]=Number(paid[vaelisUid]||0)+amount;
 }
 return resolutionId?settleAldricDefeat1061(g,resolutionId,{paid:true}):false;
}
function verifiedAttackTurn1061(g,h){
 const proof=g.heavySwing1061?.attacks?.[h];
 return proof?.activation===enemyGrantActivation1074(g,h)?proof.turn:null;
}
function rememberVerifiedAttack1061(g,h,id){
 kaelSequence1061.record(g,h,'Attack');
 if(verifiedAttackTurn1061(g,h))return false;
 if(g.roomAuthority3300?.turnHero!==h)return false;
 mechanics33621.markAttack(g,h);
 const ledger=g.heavySwing1061??={},attacks=ledger.attacks??={};
 attacks[h]={activation:enemyGrantActivation1074(g,h),turn:mechanics33621.turn(g,h),id};
 return true;
}
function syncHeavySwingMarks1061(g){
 for(const h of party3300(g)){
  const state=g.mechanics33621?.heroes?.[h],turn=verifiedAttackTurn1061(g,h);
  if(turn)mechanics33621.markAttack(g,h);
  else if(state)delete state.lastAttackTurn;
  const stagger=g.heavySwing1061?.stagger?.[h];
  if(stagger?.activation===enemyGrantActivation1074(g,h))mechanics33621.hero(g,h).staggerTurn=stagger.turn;
  else if(state)delete state.staggerTurn;
 }
}
function preserveHeavySwing1061(before,next,freshAttempt=false){
 const same=before&&!freshAttempt&&enemyWorld1074.scope(before)===enemyWorld1074.scope(next);
 for(const field of ['heavySwing1061',searchShortcut1061.field,searchShortcut1061.pathfinderField]){
  if(same&&before[field])next[field]=clone3301(before[field]);else delete next[field];
 }
 syncHeavySwingMarks1061(next);
}
function holdSearchMove1061(g,h,source){
 const ledger=g.heavySwing1061??={},moves=ledger.searchMoves??={},activation=enemyGrantActivation1074(g,h);
 (moves[h]??={})[source]=activation;
}
function paidSkullcrusherMove1061(g,h){
 const receipt=g.enemyRules1074?.heroActionSpends?.[h];
 return receipt?.activation===enemyGrantActivation1074(g,h)&&Number(receipt.heavySwingMovePaid1061||0)>0?receipt:null;
}
function towerMovePayment1061(g,h){
 const row=g.enemyRules1074?.heroActionSpends?.[h];
 return row?.activation===enemyGrantActivation1074(g,h)&&Number(row.towerShieldMovePaid1061||0)>0?row:null;
}
function paidQ047Move(g,h){
 const row=g.enemyRules1074?.heroActionSpends?.[h];
 return row?.activation===enemyGrantActivation1074(g,h)&&Number(row.q047ChokedMovePaid||0)>0?row:null;
}
function paidOasisMove1061(g,h){
 const row=g.enemyRules1074?.heroActionSpends?.[h];
 return row?.activation===enemyGrantActivation1074(g,h)?row.oasisMovePayment1061:null;
}
function validateOasisMovePayment1061(g,h,claim,amount){
 const W=enemyWorld1074,from=W.key(statusRules33627.position(g,h));
 if(!claim||claim.fromKey!==from||typeof claim.toKey!=='string'||typeof claim.ordinary!=='boolean'||typeof claim.free!=='boolean'||
    !claim.ordinary&&!claim.free||paidOasisMove1061(g,h)||!W.openRevealedConnection(g,from,claim.toKey))return false;
 const cost=W.moveCost(g,h,claim.toKey,{free:claim.free,moveAction:claim.ordinary});
 const unit=statusRules33627.body(g,h),general=Number(unit.actions||0)-Number(unit.attackOnlyActions||0);
 return cost.allowed&&cost.markers?.oasisTax&&isDeepStrictEqual(cost.markers.oasisTax,claim.quote)&&
  amount<=general&&amount>=cost.cost+Number(!claim.free);
}
function arrowsMovePayment1061(g,h){
 const row=g.enemyRules1074?.heroActionSpends?.[h];
 return row?.activation===enemyGrantActivation1074(g,h)?row.arrowsMovePayment1061:null;
}
function refundPendingRouteMove1061(r,h){
 const g=gameFromRoom3300(r),turn=ensureTurnAuthority3300(r),paid=g&&(arrowsMovePayment1061(g,h)||paidOasisMove1061(g,h));
 if(!paid||!turn||turn.resolving||turn.phase!=='Hero Phase')return false;
 const record=enemyStore1074(g).heroActionSpends[h];
 delete record.arrowsMovePayment1061;
 delete record.oasisMovePayment1061;
 if(record.towerShieldMovePaid1061)record.towerShieldMovePaid1061=0;
 if(record.heavySwingMovePaid1061)record.heavySwingMovePaid1061=0;
 if(record.q047ChokedMovePaid)record.q047ChokedMovePaid=0;
 turn.actions[h]=Math.min(6,Number(turn.actions[h])+paid.amount);
 turn.pendingByHero[h]=false;
 turn.seq++;
 applyTurnAuthorityToGame3300(r);
 return true;
}
function validateArrowsMovePayment1061(g,h,claim,amount){
 const from=enemyWorld1074.key(statusRules33627.position(g,h));
 if(!claim||claim.fromKey!==from||typeof claim.toKey!=='string'||typeof claim.ordinary!=='boolean'||
    arrowsMovePayment1061(g,h)||!enemyWorld1074.openRevealedConnection(g,from,claim.toKey))return false;
 const cost=enemyWorld1074.moveCost(g,h,claim.toKey,{free:!claim.ordinary,moveAction:claim.ordinary});
 const unit=statusRules33627.body(g,h),general=Number(unit.actions||0)-Number(unit.attackOnlyActions||0);
 return cost.allowed&&cost.arrows?.cost>0&&isDeepStrictEqual(cost.arrows,claim.quote)&&
  amount<=general&&amount>=cost.arrows.cost+Number(claim.ordinary);
}
function claimTowerMove1061(g,h,actor,ev,amount){
 const edge=enemyWorld1074.edges(g,ev.fromKey).find(row=>row.key===ev.toKey),to=g.tiles?.[ev.toKey];
 if(!edge||edge.blocked||edge.fractured||!to||to.revealed===false||to.unrevealed||to.faceDown)return 'Tower Shield — Bulky requires a connected revealed Location.';
 const paid=towerMovePayment1061(g,h);
 if(h!==actor||Number(paid?.towerShieldMovePaid1061||0)<amount)return `Tower Shield — Bulky needs ${amount} paid Actions for this Move.`;
 paid.towerShieldMovePaid1061=0;
 return null;
}
function heavySwingMoveError1061(g,h,actor,ev,cost){
 const free=ev.heavySwingFree1061===true,grant=ev.moveGrant1061;
 if(grant!==undefined){
  const available=grant==='LT140'?searchShortcut1061.pathfinderPlan(g,h,ev.toKey):grant==='SD033'?searchShortcut1061.available(g,h):grant==='SD022'&&g.heavySwing1061?.searchMoves?.[h]?.SD022===enemyGrantActivation1074(g,h);
  if(!free||h!==actor||!available)return grant==='LT140'?'The Ring of the Pathfinder no longer grants this Move.':'That Search card no longer grants this Move.';
 }
 const restricted=mechanics33621.equipped(g,h,'EQ025')&&(!verifiedAttackTurn1061(g,h)||!mechanics33621.freeMoveAllowed(g,h));
 if(restricted&&free)return 'Skullcrusher — Heavy Swing: make an Attack before taking a free Move Action.';
 if(!free&&h===actor&&ev.ordinaryPaid1061===true&&mechanics33621.equipped(g,h,'EQ025')){
  const paid=paidSkullcrusherMove1061(g,h);
  if(Number(paid?.heavySwingMovePaid1061||0)<1+cost)return 'Confirm this paid Move before moving with Skullcrusher.';
  const edge=enemyWorld1074.edges(g,ev.fromKey).find(row=>row.key===ev.toKey);
  if(!edge||edge.blocked||edge.fractured)return 'A paid Move needs a connected revealed Location.';
  paid.heavySwingMovePaid1061=0;
 }
 if(grant==='SD022')delete g.heavySwing1061.searchMoves[h].SD022;
 return null;
}
function recordEnemyCardRecovery1074(g,beforeCards,afterCards){
 const wasDiscarded=new Set((beforeCards?.discard||[]).filter(c=>enemyGrantedAttacks1074[c.id]).map(c=>c.uid));
 for(const card of afterCards?.hand||[]){if(!enemyGrantedAttacks1074[card.id]||!card.uid||!wasDiscarded.has(card.uid))continue;const cycles=enemyStore1074(g).grantPlayCycles??={},key=JSON.stringify(card.uid);cycles[key]=Number(cycles[key]||0)+1}
}
const aldricLocalStrikes1061={
 'H001-003':{name:'Defensive Slash',claim:'defensiveSlash1061'},
 'H001-004':{name:'Pommel Strike',claim:'pommelStrike1061'},
};
function planAldricLocalStrike1061(r,g,t,hero,command){
 const events=Array.isArray(command.enemyEvents1074)?command.enemyEvents1074:[];
 const rows=events.filter(event=>event?.attack?.defensiveSlash1061!==undefined||event?.attack?.pommelStrike1061!==undefined||
  aldricLocalStrikes1061[event?.attack?.equipmentCard1061]);
 if(!rows.length)return null;
 const [hit]=rows,attack=hit.attack,cardId=attack.equipmentCard1061,card=aldricLocalStrikes1061[cardId],uid=card&&attack[card.claim]?.cardUid;
 const refuse={error:`${card?.name||'This Attack'} needs your current Hero turn, one held card, and one Enemy in your Location.`};
 if(rows.length!==1||hero!=='Aldric'||!t||t.turnHero!==hero||t.round!==Number(command.round)||t.resolving||t.passed?.[hero]||
    g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||!(t.actions[hero]>=1)||
    firstVisit1061.blocking(g,hero)||r.explorePending3305?.[hero]||resourceRollPending1058(g)||
    typeof uid!=='string'||!uid||uid.length>200||attack.attackerId!==hero||
    attack.defensiveSlash1061!==undefined&&cardId!=='H001-003'||attack.pommelStrike1061!==undefined&&cardId!=='H001-004'||
    attack.isAttack!==true||attack.attackerKind!=='hero'||attack.ranged||attack.grant||attack.equipmentRider1061||hit.kind&&hit.kind!=='damage'||
    typeof attack.eventId!=='string'||!attack.eventId||!Number.isSafeInteger(hit.incoming)||hit.incoming<=0)return refuse;
 if(!heroCardZones3310(g,hero).hand.some(held=>held.uid===uid&&held.id===cardId&&held.speed==='Action'&&Number(held.cost)===1))return refuse;
 const target=enemyMap3301(g).get(String(hit.enemyId));
 if(!target||target.tileKey!==enemyWorld1074.key(statusRules33627.position(g,hero))||
    target.tile.revealed===false||target.tile.unrevealed||target.tile.faceDown||
    !(target.enemy.hp>0)||statusRules33627.isConcealed(target.enemy))return refuse;
 if(cardId==='H001-004'&&Array.isArray(command.changes)&&command.changes.some(row=>
    Array.isArray(row?.addConditions)&&row.addConditions.some(status=>statusRules33627.name(status)==='Stunned')))
  return {error:'Pommel Strike’s Stunned must come from the verified Attack damage.'};
 return {cardId,cardName:card.name,cardUid:uid,enemyId:String(hit.enemyId),eventId:attack.eventId};
}
function validateEnemyAttackActor1074(g,attack,actor,q,commandId){
 if(!attack.grant){if(attack.attackerId&&attack.attackerId!==actor||attack.isAttack&&attack.attackerId!==actor)return 'An Enemy damage receipt must belong to your current resolution.';return null}
 const grant=attack.grant,rule=enemyGrantedAttacks1074[grant.cardId],attacker=String(attack.attackerId||''),cardUid=String(grant.cardUid||''),resolution=String(grant.resolutionId||''),cards=heroCardZones3310(g,'Aldric');
 if(!rule||actor!=='Aldric'||grant.byHero!=='Aldric'||!attack.isAttack||!party3300(g).includes(attacker)||heroDefeated3300(g,attacker)||!rule.self&&attacker===actor||statusRules33627.actionError(statusRules33627.body(g,attacker),{duringTurn:attacker===actor}))return 'This granted Attack needs its living eligible Hero and authored Aldric card.';
 if(!cardUid||cardUid.length>200||!resolution||resolution.length>200||![...cards.hand,...cards.discard].some(c=>c.uid===cardUid&&c.id===grant.cardId))return 'The granted Attack must name the actual played Aldric card.';
 const from=enemyWorld1074.key(statusRules33627.position(g,actor)),at=enemyWorld1074.key(statusRules33627.position(g,attacker)),ctx=enemyWorld1074.context(g,q.enemy);
 if(at!==q.tileKey||enemyWorld1074.B.distance(ctx,from,at)>rule.distance)return 'The granted basic Attack requires the printed ally distance and an Enemy in that Hero’s Location.';
 const store=enemyStore1074(g),cycle=Number(store.grantPlayCycles?.[JSON.stringify(cardUid)]||0),key=JSON.stringify([cardUid,cycle]),uses=store.grantAttackUses??={},activation=enemyGrantActivation1074(g,actor);let receipt=uses[key];
 const coordinated=grant.cardId===coordinatedStrike1061.cardId;
 const grantRules=coordinated?coordinatedStrike1061:heroicCharge1061;
 const choice=grantRules.current(g),selected=choice&&enemyWorld1074.find(g,choice.enemyId,false);
 const redirect=selected&&enemyWorld1074.A.redirectTarget(enemyWorld1074.context(g,selected.en),attack).redirectUid;
 const target=redirect?enemyWorld1074.find(g,redirect,false):selected;
 const allowed=coordinated?coordinatedStrike1061.eligibleAllies(g).includes(attacker):
  choice&&heroicCharge1061.targets(g,choice,attacker).some(row=>row.en===selected?.en);
 if(choice?.stage!=='attack'||choice.id!==resolution||choice.cardUid!==cardUid||choice.cycle!==cycle||
    attack.equipmentRider1061||attack.equipmentCard1061&&!['BASIC','BASIC-EQ'].includes(attack.equipmentCard1061)||
    (coordinated?choice.ally:choice.attacker)!==attacker||target?.en!==q.enemy||attack.ranged||!allowed||
    !cards.discard.some(card=>card.id===grant.cardId&&card.uid===cardUid))
  return coordinated?'Coordinated Strike needs the paid card and the allied owner’s approved Basic Attack.':
   'Heroic Charge needs the paid card, chosen mover and Hero owner’s approved Basic Attack.';
 if(!receipt)receipt=uses[key]={cardId:grant.cardId,cardUid,resolutionId:resolution,activation,cost:choice.cost,attackers:{}};
 if(receipt.resolutionId!==resolution||receipt.cardId!==grant.cardId||receipt.activation!==activation)
  return 'This card play has already granted its Attack; a new resolution id does not grant another.';
 if(receipt.attackers[attacker]||attacker!==actor&&Object.keys(receipt.attackers).some(h=>h!==actor))return 'This card play has already used its one granted Attack for that Hero or allied Hero.';
 receipt.attackers[attacker]={commandId,enemyId:q.enemy.roomEnemyId3301,eventId:attack.eventId};return null;
}
function prepareRowanQuarryAttack1061(g,q,attack,actor,incoming,mastersHuntPaid=false,piercing=0){
 const claim=attack.rowanQuarry1061,hero='Rowan';
 if(claim===undefined)return null;
 const fail={error:'Rowan’s Quarry bonus requires the actual paid Attack on his current visible Quarry.'};
 if(actor!==hero||attack.attackerId!==hero||attack.isAttack!==true||attack.grant||
    g.phase!=='Hero Phase'||g.roomAuthority3300?.turnHero!==hero||
    statusRules33627.actionError(statusRules33627.body(g,hero)))return fail;
 const expected=healingSummons33627.rowanAttackQuote(g,hero,q.enemy,piercing?{...claim,armor:claim.armor-piercing}:claim);
 const payment=enemyStore1074(g).heroActionSpends?.[hero];
 if(!expected||claim.enemyId!==expected.enemyId||Math.max(expected.minimum,expected.withoutBonus)!==incoming||
    !mastersHuntPaid&&(payment?.activation!==enemyGrantActivation1074(g,hero)||!(payment.rowanQuarryPaid1061>0)))return fail;
 const from=enemyWorld1074.key(statusRules33627.position(g,hero)),origin=g.tiles[from];
 const ctx=enemyWorld1074.context(g,q.enemy),distance=enemyWorld1074.B.distance(ctx,from,q.tileKey);
 if(q.tile.revealed===false||q.tile.unrevealed||q.tile.faceDown)return fail;
 let cost=1,played=null;
 if(claim.basic===true){
  if(claim.cardUid||attack.equipmentCard1061&&attack.equipmentCard1061!=='BASIC'||expected.minimum!==1)return fail;
  const weapon=g.equipped?.Rowan?.Weapon,gear=heroAttackValue1074.equipment[weapon];
  const reach=statusRules33627.wearWeapon(g,hero,weapon)&&/reach/i.test(gear?.range||'')?(/long reach/i.test(gear.range)?2:1):0;
  if(distance!==0&&distance>reach&&!owlbearFletching1061.rangedAttack(g,hero,{tileKey:q.tileKey,basic:true}))return fail;
 }else{
  const z=heroCardZones3310(g,hero);
  const card=[...z.hand,...z.discard].find(row=>row.uid===claim.cardUid&&row.id===attack.equipmentCard1061);
  if(!card?.id?.startsWith('H005-')||card.category!=='Attack'&&!(mastersHuntPaid&&card.id==='H005-019')||card.speed!=='Action'||expected.minimum!==0)return fail;
  const range=String(card.range||''),ranged=/\bRanged\b/i.test([card.traits,card.keywords].join(';'));
  const printedRange=Number(range.match(/\d+/)?.[0]??Number(/connected/i.test(range)));
  if(distance>(ranged?lightingLoot1061.attackRange(g,hero,printedRange,origin,q.tile):printedRange))return fail;
  cost=Math.max(1,Number(card.cost||1)-Math.max(0,Number(statusRules33627.body(g,hero).nextCardDiscount||0)));
  if(mastersHuntPaid)return expected;
  const used=payment.rowanCards1061??=[];
  if(used.includes(card.uid))return fail;
  used.push(card.uid);
  played={zones:z,card};
 }
 if(payment.rowanQuarryPaid1061<cost)return fail;
 payment.rowanQuarryPaid1061-=cost;
 if(played){
  const index=played.zones.hand.indexOf(played.card);
  if(index>=0)played.zones.discard.push(played.zones.hand.splice(index,1)[0]);
 }
 return {...expected,cardPlayed:!!played};
}
const entryLootFields1061=['caltrops','traps'];
const divineResolveEnemyScope1061='roomDivineResolveEncounter1061';
function divineResolveCombatEncounter1061(g,enemy){
 const token=Object.hasOwn(enemy,divineResolveEnemyScope1061)?enemy[divineResolveEnemyScope1061]:enemy.encounterToken;
 return healingSummons33627.divineResolveEncounter(g,{encounterToken:token});
}
function typedDivineResolveCredit1061(before,trial,hero,receipts,context){
 if(!mechanics33621.equipped(trial,hero,'EQ024'))return undefined;
 const enemies=enemyMap3301(before);
 return enemy=>{
  if(Number(enemy.hp)!==0||enemy._killOwner32521||enemy.noXp1074||enemy.noLoot1074)return;
  enemy._killOwner32521=enemy._heroKillCredited32519=hero;
  const kills=trial.heroKills3259??={};kills[hero]=Number(kills[hero]||0)+1;
  const enemyId=enemy.roomEnemyId3301,original=enemies.get(enemyId)?.enemy;
  if(!(Number(original?.hp)>0)||original._killOwner32521)return;
  const encounter=divineResolveCombatEncounter1061(before,original);
  if(!encounter||trial.divineResolve1061?.includes(encounter))return;
  const amount=healingSummons33627.divineResolve(trial,hero,enemy,{...context,encounter,actor:hero});
  if(trial.divineResolve1061?.includes(encounter))receipts.push({hero,enemyId,amount});
 };
}
function enterRoomArcaneWard1061(game,enemy,fromKey,toKey,options={}){
 const encounter=divineResolveCombatEncounter1061(game,enemy);
 return withEnemyRules1074(game,()=>{
  const result=arcaneWard1061.enter(game,enemy,fromKey,toKey,options);
  if(!result)return null;
  if(result.credited&&encounter){
   const amount=healingSummons33627.divineResolve(game,result.hero,enemy,{encounter,actor:result.hero,log:options.log});
   if(amount)result.divineResolve={hero:result.hero,enemyId:result.enemyId,amount};
  }
  return result;
 });
}
function preserveDivineResolveEnemyScopes1061(current,next,freshAttempt){
 const prior=freshAttempt?new Map():enemyMap3301(current);
 for(const tile of Object.values(next.tiles||{}))for(const enemy of tile?.enemies||[]){
  if(!enemy||typeof enemy!=='object')continue;
  const previous=prior.get(enemy.roomEnemyId3301)?.enemy;
  if(previous&&Object.hasOwn(previous,divineResolveEnemyScope1061))enemy[divineResolveEnemyScope1061]=previous[divineResolveEnemyScope1061];
  else if(previous&&previous.encounterToken===enemy.encounterToken)delete enemy[divineResolveEnemyScope1061];
  else if(enemy.encounterToken||previous?.encounterToken||Object.hasOwn(enemy,divineResolveEnemyScope1061)){
   enemy[divineResolveEnemyScope1061]=previous?.encounterToken??null;
  }
 }
}
function verifyPaidSwordAttack1074(g,attack,hero,target,payment,{weapon='EQ006',paid='flamingLongswordPaid1061',allowGrant=true}={}){
 const wearer=attack.attackerId;
 if(!statusRules33627.wearWeapon(g,wearer,weapon)||attack.isAttack!==true||attack.weaponAttack!==true||attack.equipmentRider1061)return false;
 if(attack.grant)return allowGrant; // The granted Attack owner, paid card, distance and replay guard are already verified.
 if(wearer!==hero||g.phase!=='Hero Phase'||g.roomAuthority3300?.turnHero!==hero||
    payment?.activation!==enemyGrantActivation1074(g,hero)||!(payment[paid]>=1))return false;
 if(attack.ranged||enemyWorld1074.key(statusRules33627.position(g,hero))!==target.tileKey)return false;
 const id=attack.equipmentCard1061,basic=!id||id==='BASIC'||id==='BASIC-EQ';
 if(!basic){
  const zones=heroCardZones3310(g,hero);
  const card=[...zones.hand,...zones.discard].find(row=>row.id===id&&row.uid&&row.uid===attack.equipmentCardUid1061);
  const tags=String(card?.traits||'').split(';').map(trait=>trait.trim().toLowerCase());
  if(!card||tags.some(trait=>['spell','shield','bow','monk'].includes(trait))||
    !tags.includes('martial')&&!/\bmake (?:a |one |1 )?(?:basic|weapon) attacks?\b/i.test(card.rules||''))return false;
 }
 payment[paid]--;
 return true;
}
function authorizeEtchedEquipmentAttack1061(g,q,attack,actor,claim,confirmed){
 const proof=claim.equipmentAttack,spec=heroAttackValue1074.etchedEquipmentAttack(proof?.label);
 const hero=attack.attackerId,store=enemyStore1074(g);
 if(!spec||spec.enemyTurn||spec.weaponId!==claim.weaponId||attack.equipmentCard1061!=='BASIC-EQ'||
    attack.grant||hero!==actor||g.roomAuthority3300?.turnHero!==hero)return false;
 if(spec.rapid){
  const pendingId=g.mechanics33621?.heroes?.[hero]?.rapidPendingId;
  if(!pendingId||!isDeepStrictEqual(proof,{label:proof.label,pendingId}))return false;
  const shots=store.etchedRapidShots1061??={};
  const count=shots[hero]?.pendingId===pendingId?shots[hero].count:0;
  if(count>=2)return false;
  shots[hero]={pendingId,count:count+1};
  return true;
 }
 const prior=confirmed.get(proof.priorEventId),targetId=q.enemy.roomEnemyId3301;
 if(!prior||!isDeepStrictEqual(proof,{label:proof.label,priorEventId:proof.priorEventId})||
    prior.hero!==hero||prior.instanceId!==claim.instanceId||prior.continued)return false;
 if(spec.prior==='defeat'){
  if(!prior.defeated||prior.enemyId===targetId||prior.tileKey!==q.tileKey||
     q.tileKey!==enemyWorld1074.key(statusRules33627.position(g,hero)))return false;
 }else{
  const payment=store.heroActionSpends?.[hero];
  if(!(prior.damage>0)||payment?.activation!==enemyGrantActivation1074(g,hero))return false;
  if(spec.prior==='same'&&(prior.enemyId!==targetId||prior.defeated))return false;
  if(spec.prior==='different'&&prior.enemyId===targetId)return false;
  const uses=payment.etchedFollowups1061??={};
  if(uses[claim.weaponId])return false;
  uses[claim.weaponId]=true;
 }
 prior.continued=true;
 return true;
}
function runicEquipmentCastScope1061(game,hero,card,claim,weapon){
 const encounter=encounterCompletion33627.capture(game);
 const quest=game.campaign?.currentQuest||game.scenario;
 const encounterKey=encounter?.aliveCount?encounter.token:
  weapon==='EQ061'&&!encounter&&quest&&enemyWorld1074.all(game).length?'QUEST:'+quest:null;
 if(!encounterKey||!card||card.speed!=='Action'||!card.uid||!card.id||
    !isDeepStrictEqual(claim,{cardId:card.id,cardUid:card.uid,encounter:encounterKey})||
    !/\bArcane\b/i.test(card.traits||'')||weapon==='EQ074'&&!/\bSpell\b/i.test(card.traits||'')||
    game.phase!=='Hero Phase'||game.roomAuthority3300?.turnHero!==hero||
    !(weapon==='EQ061'?statusRules33627.wearWeapon(game,hero,weapon):
      equipmentInstances1061.weaponEtchingDamage(game,hero,weapon))||
    weapon==='EQ061'&&statusRules33627.body(game,hero)?.apprenticeStaffUsedEncounter32611===encounterKey)return null;
 const store=enemyStore1074(game),field=weapon==='EQ061'?'runicApprenticeCasts1061':'runicWandCasts1061';
 const used=store[field]?.[hero];
 return {store,field,current:used?.encounter===encounterKey?used:null};
}
function unspentRunicCard1061(current,card,zones){
 return current?current.cardUid===card.uid&&current.attack!==true:
  zones.hand.some(row=>row.uid===card.uid&&row.id===card.id);
}
function consumeRunicEquipmentCast1061(game,hero,card,claim,paidCards,weapon,spellweaverClaim,progression,parallel){
 const scope=runicEquipmentCastScope1061(game,hero,card,claim,weapon);
 if(!scope)return false;
 if(paidCards.has(card.uid))return true;
 const zones=heroCardZones3310(game,hero);
 if(!unspentRunicCard1061(scope.current,card,zones))return false;
 const innate=spellweaverClaim?runicSpellweaverScope1061(game,hero,card,spellweaverClaim):null;
 if(spellweaverClaim&&(!innate||!unspentRunicCard1061(innate.previous,card,zones)))return false;
 const cost=weapon==='EQ074'?0:runicVaelisPrice1061(game,hero,card,{innate:!!innate,staff:true,progression:!!progression,parallel:!!parallel});
 if(cost&&!takeEtchedAttackPayment1061(game,hero,cost))return false;
 (scope.store[scope.field]??={})[hero]={...claim,attack:true};
 if(innate)innate.store.runicSpellweaver1061={...spellweaverClaim,attack:true};
 paidCards.add(card.uid);
 return true;
}
function runicResourceCastCard1061(game,hero,claim,nextCards){
 if(!claim||!Array.isArray(nextCards?.hand)||!Array.isArray(nextCards?.discard))return null;
 const oldCards=heroCardZones3310(game,hero);
 const card=oldCards.hand.find(row=>row.id===claim.cardId&&row.uid===claim.cardUid);
 if(!card||nextCards.hand.some(row=>row.uid===card.uid)||
    !nextCards.discard.some(row=>row.id===card.id&&row.uid===card.uid))return null;
 return card;
}
function recordRunicEquipmentCast1061(game,hero,claim,nextCards,weapon){
 const card=runicResourceCastCard1061(game,hero,claim,nextCards);
 const scope=card&&runicEquipmentCastScope1061(game,hero,card,claim,weapon);
 if(!scope||scope.current)return null;
 return {...scope,claim:{...claim,attack:false}};
}
function recordApprenticeQuickCast1061(game,hero,claim,nextCards){
 const card=runicResourceCastCard1061(game,hero,claim,nextCards);
 if(card?.speed!=='Action'||game.phase!=='Hero Phase'||game.roomAuthority3300?.turnHero!==hero)return null;
 const receipt=apprenticeWand1061.firstCast(game,hero,card);
 return isDeepStrictEqual(claim,receipt)?receipt:null;
}
function runicSpellweaverScope1061(game,hero,card,claim){
 if(hero!=='Vaelis'||!card||!card.uid||card.speed!=='Action'||!/\bSpell\b/i.test(card.traits||'')||
    game.phase!=='Hero Phase'||game.roomAuthority3300?.turnHero!==hero||
    !isDeepStrictEqual(claim,{cardId:card.id,cardUid:card.uid,round:game.round}))return null;
 const store=enemyStore1074(game),previous=store.runicSpellweaver1061;
 return {store,previous:previous?.round===game.round?previous:null};
}
function consumeRunicSpellweaver1061(game,hero,card,claim,paidCards){
 const scope=runicSpellweaverScope1061(game,hero,card,claim);
 if(!scope)return false;
 if(paidCards.has(card.uid))return true;
 const zones=heroCardZones3310(game,hero),cost=Math.max(1,Number(card.cost||1)-1);
 if(!unspentRunicCard1061(scope.previous,card,zones)||!takeEtchedAttackPayment1061(game,hero,cost))return false;
 scope.store.runicSpellweaver1061={...claim,attack:true};
 paidCards.add(card.uid);
 return true;
}
function recordRunicSpellweaver1061(game,hero,claim,nextCards){
 const card=runicResourceCastCard1061(game,hero,claim,nextCards);
 const scope=card&&runicSpellweaverScope1061(game,hero,card,claim);
 if(!scope||scope.previous)return null;
 return {store:scope.store,claim:{...claim,attack:false}};
}
function runicVaelisSpell1061(card){
 return card?.speed==='Action'&&typeof card.uid==='string'&&/^H004-\d{3}$/.test(card.id)&&/\bSpell\b/i.test(card.traits||'');
}
function runicVaelisProgress1061(g){
 const store=enemyStore1074(g),current=store.runicVaelisSpells1061;
 if(current?.round===g.round)return current;
 const before=store.runicSpellweaver1061;
 return {round:g.round,resolved:before?.round===g.round?[{cardId:before.cardId,cardUid:before.cardUid}]:[]};
}
function runicVaelisDiscount1061(g,hero,card){
 const level=Number(g.levels?.[hero]||1);
 if(hero!=='Vaelis'||level<7||!runicVaelisSpell1061(card))return null;
 const record=runicVaelisProgress1061(g),count=record.resolved.length;
 if((count!==1&&(count!==2||level<9))||record.resolved.some(row=>row.cardUid===card.uid))return null;
 return {cardId:card.id,cardUid:card.uid,round:g.round,previous:count};
}
function runicVaelisParallel1061(g,hero,card){
 if(hero!=='Vaelis'||Number(g.levels?.[hero]||1)<14||!runicVaelisSpell1061(card))return null;
 const progress=runicVaelisProgress1061(g),first=progress.resolved[0];
 if(!first||first.cardId===card.id||progress.parallel)return null;
 return {round:g.round,firstCardId:first.cardId,firstCardUid:first.cardUid,cardId:card.id,cardUid:card.uid};
}
function runicVaelisPrice1061(g,hero,card,{innate=false,staff=false,progression=false,parallel=false}={}){
 const printed=Number(card.cost||1);
 const generic=Math.max(0,Number(statusRules33627.body(g,hero).nextCardDiscount)||0);
 const base=Math.max(0,printed-Number(parallel));
 const reduced=base===0?0:Math.max(1,base-generic-Number(innate));
 const afterStaff=Math.max(0,reduced-Number(staff));
 return afterStaff>0&&progression?Math.max(1,afterStaff-1):afterStaff;
}
function recordRunicVaelisSpell1061(g,hero,card,{parallel}={}){
 if(hero!=='Vaelis'||Number(g.levels?.[hero]||1)<7||!runicVaelisSpell1061(card))return false;
 const progress=runicVaelisProgress1061(g);
 if(parallel)progress.parallel=parallel;
 if(progress.resolved.length<3)progress.resolved.push({cardId:card.id,cardUid:card.uid});
 enemyStore1074(g).runicVaelisSpells1061=progress;
 return true;
}
function runicVaelisResource1061(g,hero,claim,zones){
 if(hero!=='Vaelis'||Number(g.levels?.[hero]||1)<7||g.roomAuthority3300?.turnHero!==hero||
    !claim||claim.round!==g.round)return null;
 const card=runicResourceCastCard1061(g,hero,claim,zones);
 if(!runicVaelisSpell1061(card))return null;
 const own=enemyStore1074(g).heroActionSpends?.[hero];
 const paid=own?.activation===enemyGrantActivation1074(g,hero)?own.vaelisSpellPaid1061?.[card.uid]:null;
 const innate=runicSpellweaverScope1061(g,hero,card,claim)?.previous==null&&
    statusRules33627.body(g,hero).playedSpellRound!==g.round;
 const parallel=runicVaelisParallel1061(g,hero,card);
 const cost=runicVaelisPrice1061(g,hero,card,{innate,parallel:!!parallel,progression:!!runicVaelisDiscount1061(g,hero,card)});
 return Number(paid||0)===cost?{card,parallel,paid:own?.vaelisSpellPaid1061}:null;
}
function takeEtchedAttackPayment1061(g,hero,cost){
 const payment=enemyStore1074(g).heroActionSpends?.[hero];
 if(payment?.activation!==enemyGrantActivation1074(g,hero)||!(payment.etchedWeaponPaid1061>=cost))return false;
 payment.etchedWeaponPaid1061-=cost;
 return true;
}
function payEtchedAttackCard1061(g,hero,card,paidCards){
 if(card&&paidCards.has(card.uid))return true;
 const cost=card?Math.max(1,Number(card.cost||1)-Math.max(0,Number(statusRules33627.body(g,hero).nextCardDiscount)||0)):1;
 if(!takeEtchedAttackPayment1061(g,hero,cost))return false;
 if(card)paidCards.add(card.uid);
 return true;
}
function prepareEtchedCardContinuation1061(g,q,attack,actor,claim,paidCards,confirmed){
 const prior=confirmed.get(claim.priorEventId),hero=attack.attackerId;
 if(!prior||prior.continued||prior.enemyId===q.enemy.roomEnemyId3301||prior.hero!==hero||
    hero!==actor||g.roomAuthority3300?.turnHero!==hero||attack.grant||attack.equipmentCard1061!=='BASIC'||
    prior.cardOrigin?.id!==claim.cardId||prior.cardOrigin?.uid!==claim.cardUid)return null;
 if(claim.cardId==='H005-006'&&prior.damage<=0||claim.cardId==='H008-006'&&!prior.defeated)return null;
 const zones=heroCardZones3310(g,hero),card=[...zones.hand,...zones.discard].find(row=>row.id===claim.cardId&&row.uid===claim.cardUid);
 const expected=heroAttackValue1074.etchedCardContinuation(g,hero,card,{tileKey:q.tileKey,originalTile:prior.tileKey});
 if(!expected||!isDeepStrictEqual(claim,{...expected,priorEventId:claim.priorEventId})||
    !payEtchedAttackCard1061(g,hero,card,paidCards))return null;
 prior.continued=true;
 return expected;
}
function prepareEtchedWeaponAttack1061(g,q,attack,actor,paidCards,confirmed,finale){
 const claim=attack.etchedWeapon1061;
 if(claim===undefined)return null;
 const fail={error:'The Runic Weapon Etching requires the actual Attack with this etched Weapon.'};
 const h=attack.attackerId,basic=!claim?.cardUid;
 if(attack.isAttack!==true||attack.equipmentRider1061||!h||!claim)return fail;
 if(claim.priorEventId!==undefined)
  return prepareEtchedCardContinuation1061(g,q,attack,actor,claim,paidCards,confirmed)||fail;
 if(claim.finaleId!==undefined){
  const expected=heroAttackValue1074.etchedWeaponAttack(g,h,{tileKey:q.tileKey,basic:true});
  if(!finale||h!==actor||attack.equipmentCard1061!=='H015-020'||attack.grant||
     q.enemy.roomEnemyId3301!==finale.enemyId||!expected||
     !isDeepStrictEqual(claim,{...expected,finaleId:finale.id}))return fail;
  return expected;
 }
 if(basic&&attack.equipmentCard1061&&!['BASIC','BASIC-EQ'].includes(attack.equipmentCard1061))return fail;
 const zones=heroCardZones3310(g,h),card=!basic&&[...zones.hand,...zones.discard].find(row=>row.uid===claim.cardUid&&row.id===claim.cardId);
 if(!basic&&(!card||attack.equipmentCard1061!==card.id))return fail;
 const expected=heroAttackValue1074.etchedWeaponAttack(g,h,{tileKey:q.tileKey,basic,card});
 if(!expected)return fail;
 const progression=claim.progressionCast,parallel=claim.parallelCast;
 if(parallel!==undefined&&(!card||h!==actor||attack.grant||!paidCards.has(card.uid)&&!isDeepStrictEqual(parallel,runicVaelisParallel1061(g,h,card))))return fail;
 if(parallel)expected.parallelCast=parallel;
 if(progression!==undefined&&(!card||h!==actor||attack.grant||
    !paidCards.has(card.uid)&&!isDeepStrictEqual(progression,runicVaelisDiscount1061(g,h,card))))return fail;
 if(progression)expected.progressionCast=progression;
 if(claim.staffCast!==undefined){
  const spellweaver=claim.spellweaverCast;
  const source={...expected,staffCast:claim.staffCast,...(spellweaver?{spellweaverCast:spellweaver}:{})};
  if(!card||h!==actor||attack.grant||!isDeepStrictEqual(claim,source)||
     !consumeRunicEquipmentCast1061(g,h,card,claim.staffCast,paidCards,'EQ061',spellweaver,progression,parallel))return fail;
  return expected;
 }
 if(claim.spellweaverCast!==undefined){
  if(!card||h!==actor||attack.grant||!isDeepStrictEqual(claim,{...expected,spellweaverCast:claim.spellweaverCast})||
     !consumeRunicSpellweaver1061(g,h,card,claim.spellweaverCast,paidCards))return fail;
  return expected;
 }
 if(claim.wandCast!==undefined){
  if(!card||h!==actor||attack.grant||!isDeepStrictEqual(claim,{...expected,wandCast:claim.wandCast})||
     !consumeRunicEquipmentCast1061(g,h,card,claim.wandCast,paidCards,'EQ074'))return fail;
  return expected;
 }
 if(claim.equipmentAttack!==undefined){
  if(!basic||!isDeepStrictEqual(claim,{...expected,equipmentAttack:claim.equipmentAttack})||
     !authorizeEtchedEquipmentAttack1061(g,q,attack,actor,claim,confirmed))return fail;
  return expected;
 }
 if(!isDeepStrictEqual(expected,claim)||attack.equipmentCard1061==='BASIC-EQ'&&!attack.grant)return fail;
 if(attack.grant)return expected;
  if(h!==actor||g.roomAuthority3300?.turnHero!==h)return fail;
 if(progression||parallel){
  const cost=runicVaelisPrice1061(g,h,card,{progression:!!progression,parallel:!!parallel});
  if(cost&&!paidCards.has(card.uid)&&!takeEtchedAttackPayment1061(g,h,cost))return fail;
  paidCards.add(card.uid);
 }else if(!payEtchedAttackCard1061(g,h,card,paidCards))return fail;
 return expected;
}
function runicRealityScope1061(g){
 return JSON.stringify([g?.campaign?.instanceId32537||'',g?.campaign?.currentQuest||g?.scenario||'',g?.questTransitionAuthority33626?.epoch||0]);
}
function runicReality1061(g){
 const state=g?.runicMasterReality1061;
 return state&&state.round===g.round&&state.scope===runicRealityScope1061(g)?state:null;
}
function runicRealityPending1061(g,hero){
 return hero==='Vaelis'&&Object.values(runicReality1061(g)?.echoes||{}).some(echo=>!echo.used);
}
function runicRealityEligibleCard1061(card){
 return runicVaelisSpell1061(card)&&!card._free3360;
}
function startRunicReality1061(g,hero,cmd){
 if(hero!=='Vaelis'||Number(g.levels?.[hero]||1)<16||!g.campaign||g.campaign.downtime||g.campaign.campaignEnded)
  return {error:'Master of Reality requires Vaelis at level 16 in an active Quest.'};
 const quest=g.campaign.currentQuest||g.scenario;
 if(!quest||g.campaign.runicMasterRealityUses1061?.[quest])
  return {error:'Master of Reality has already been used in this Quest.'};
 const body=statusRules33627.body(g,hero);
 if(getHeroActions3300(g,hero)-Number(body.attackOnlyActions||0)<1)return {error:'Master of Reality costs 1 general Action.'};
 setHeroActions3300(g,hero,getHeroActions3300(g,hero)-1);
 (g.campaign.runicMasterRealityUses1061??={})[quest]={commandId:cmd.id,round:g.round};
 g.runicMasterReality1061={scope:runicRealityScope1061(g),round:g.round,echoes:{}};
 runicTimeStopLog1061(g,'Master of Reality: Vaelis can copy each of the first three Spells he resolves this round.');
 return {masterReality:true,cost:1};
}
function grantRunicEcho1061(g,hero,card){
 const state=hero==='Vaelis'&&runicReality1061(g);
 if(!state||!runicRealityEligibleCard1061(card))return false;
 const index=Object.keys(state.echoes).length;
 if(index>=3)return false;
 const uid=`RUNICECHO-${crypto.randomUUID()}`;
 state.echoes[uid]={uid,sourceUid:card.uid,cardId:card.id,used:false};
 const zones=heroCardZones3310(g,hero);
 zones.hand.push({...card,uid,name:'Echo: '+card.name,cost:0,_free3360:true});
 writeHeroCardZones3310(g,hero,zones);
 runicTimeStopLog1061(g,`Master of Reality: Vaelis can resolve an echo of ${card.name} for 0 Actions.`);
 return true;
}
function runicRealityEchoCard1061(g,hero,claim){
 const echo=hero==='Vaelis'&&runicReality1061(g)?.echoes?.[claim?.cardUid];
 if(!echo||echo.used||echo.sourceUid!==claim.sourceUid||echo.cardId!==claim.cardId||
    g.roomAuthority3300?.turnHero!==hero||g.phase!=='Hero Phase')return null;
 return heroCardZones3310(g,hero).hand.find(card=>card._free3360&&card.id===echo.cardId&&card.uid===echo.uid)||null;
}
function useRunicRealityEcho1061(g,hero,card){
 const state=runicReality1061(g),echo=state?.echoes[card.uid];
 if(!echo||echo.used)return false;
 echo.used=true;
 const zones=heroCardZones3310(g,hero);
 writeHeroCardZones3310(g,hero,{...zones,hand:zones.hand.filter(row=>row.uid!==card.uid),discard:zones.discard.filter(row=>row.uid!==card.uid)});
 runicTimeStopLog1061(g,`Master of Reality: ${card.name} resolves for 0 Actions.`);
 return true;
}
function stripRunicRealityEchoes1061(zones){
 return Object.fromEntries(['hand','deck','discard'].map(zone=>[zone,(zones[zone]||[]).filter(card=>!/^RUNICECHO-/.test(card.uid||''))]));
}
function preserveRunicReality1061(before,after,{phaseResult,freshAttempt}){
 const scope=before.campaign?.instanceId32537===after.campaign?.instanceId32537;
 if(scope&&before.campaign?.runicMasterRealityUses1061)after.campaign.runicMasterRealityUses1061=clone3301(before.campaign.runicMasterRealityUses1061);
 else delete after.campaign.runicMasterRealityUses1061;
 const state=runicReality1061(before);
 if(state&&!phaseResult&&!freshAttempt&&state.round===after.round&&state.scope===runicRealityScope1061(after))
  after.runicMasterReality1061=clone3301(state);
 else {
  delete after.runicMasterReality1061;
  const zones=heroCardZones3310(after,'Vaelis');
  if(Object.values(zones).some(rows=>rows.some(card=>/^RUNICECHO-/.test(card.uid||''))))
   writeHeroCardZones3310(after,'Vaelis',stripRunicRealityEchoes1061(zones));
 }
}
const runicTimeStopCard1061='H004-020';
function runicTimeStopOffer1061(g,hero){
 const offer=g?.runicTimeStopOffer1061;
 return hero==='Vaelis'&&g&&offer?.round===g.round&&offer.activation===enemyGrantActivation1074(g,hero)?offer:null;
}
function runicTimeStopEligible1061(card){
 return card?.speed==='Action'&&typeof card.uid==='string'&&!card._free3360&&/^H004-\d{3}$/.test(card.id)&&card.id!==runicTimeStopCard1061;
}
function runicTimeStopLog1061(g,message){
 const history=g.adventureLog??=[];
 history.unshift(message);
 history.length=Math.min(history.length,250);
}
function startRunicTimeStop1061(g,hero,cmd){
 const ids=g.campaign?.signatureUses32525;
 if(hero!=='Vaelis'||g.campaign?.downtime||g.campaign?.campaignEnded||!g.campaign||ids?.[runicTimeStopCard1061]||g.campaign.runicTimeStopUse1061)
  return {error:'Time Stop is limited to one use per campaign.'};
 const zones=heroCardZones3310(g,hero);
 const card=zones.hand.find(row=>row.id===runicTimeStopCard1061&&row.uid===cmd.cardUid&&row.speed==='Action');
 if(!card||!card.uid)return {error:'Time Stop must be in Vaelis’s hand.'};
 const store=enemyStore1074(g),body=statusRules33627.body(g,hero);
 if(Number(g.levels?.[hero]||1)>=7)store.runicVaelisSpells1061=runicVaelisProgress1061(g);
 const innate=store.runicSpellweaver1061?.round!==g.round&&body.playedSpellRound!==g.round;
 const encounter=encounterCompletion33627.capture(g);
 const quest=g.campaign?.currentQuest||g.scenario;
 const weapon=g.equipped?.[hero]?.Weapon;
 const staffEncounter=encounter?.aliveCount?encounter.token:
  !encounter&&quest&&enemyWorld1074.all(g).length?'QUEST:'+quest:null;
 const apprentice=weapon==='EQ061'&&staffEncounter&&store.runicApprenticeCasts1061?.[hero]?.encounter!==staffEncounter&&
  body.apprenticeStaffUsedEncounter32611!==staffEncounter;
 const wand=weapon==='EQ074'&&encounter?.aliveCount&&store.runicWandCasts1061?.[hero]?.encounter!==encounter.token&&
  body.wandTimeEncounter32612!==encounter.token;
 const parallel=runicVaelisParallel1061(g,hero,card);
 let cost=runicVaelisPrice1061(g,hero,{...card,cost:3},{innate,staff:!!apprentice,parallel:!!parallel,progression:!!runicVaelisDiscount1061(g,hero,card)});
 if(wand)cost=0;
 if(getHeroActions3300(g,hero)-Number(body.attackOnlyActions||0)<cost)
  return {error:'Vaelis does not have enough Actions to play Time Stop.'};
 setHeroActions3300(g,hero,getHeroActions3300(g,hero)-cost);
 const claim={cardId:card.id,cardUid:card.uid};
 if(innate)store.runicSpellweaver1061={...claim,round:g.round,attack:true};
 if(apprentice)(store.runicApprenticeCasts1061??={})[hero]={...claim,encounter:staffEncounter,attack:true};
 if(wand)(store.runicWandCasts1061??={})[hero]={...claim,encounter:encounter.token,attack:true};
 recordRunicVaelisSpell1061(g,hero,card,{parallel});
 body.playedSpellRound=g.round;
 if(body.nextCardDiscount)body.nextCardDiscount=0;
 zones.discard.push(zones.hand.splice(zones.hand.indexOf(card),1)[0]);
 writeHeroCardZones3310(g,hero,zones);
 (g.campaign.signatureUses32525??={})[runicTimeStopCard1061]=true;
 g.campaign.runicTimeStopUse1061={commandId:cmd.id,cardUid:card.uid};
 g.timeStop32525={hero,round:g.round,attackBonus:Object.fromEntries(party3300(g).filter(h=>!heroDefeated3300(g,h)).map(h=>[h,true]))};
 const tile=mechanics33621.tile(g,hero);
 const locationArcane=(tile?.traits||[]).some(trait=>/arcane/i.test(String(trait)))||Number(tile?.arcaneUntilRound||0)>=g.round||
  arcaneWard1061.active(g)?.locationKey===enemyWorld1074.key(statusRules33627.position(g,hero));
 if(locationArcane)healingSummons33627.draw(g,hero,2);
 grantRunicEcho1061(g,hero,card);
 const legal=heroCardZones3310(g,hero).hand.some(runicTimeStopEligible1061);
 if(legal)g.runicTimeStopOffer1061={id:crypto.randomUUID(),round:g.round,activation:enemyGrantActivation1074(g,hero)};
 runicTimeStopLog1061(g,'Time Stop: Enemies cannot Move during the next Enemy Phase. Each allied Hero’s first Attack this round gains +1 Attack.');
 return {timeStop:true,cost,pending:legal};
}
function resolveRunicTimeStopCard1061(g,hero,claim){
 const offer=runicTimeStopOffer1061(g,hero);
 if(!offer||g.roomAuthority3300?.turnHero!==hero||g.phase!=='Hero Phase'||claim?.offerId!==offer.id)return null;
 return heroCardZones3310(g,hero).hand.find(card=>card.id===claim.cardId&&card.uid===claim.cardUid&&runicTimeStopEligible1061(card))||null;
}
function settleRunicTimeStopCard1061(g,hero,card){
 const zones=heroCardZones3310(g,hero),index=zones.hand.findIndex(row=>row.uid===card.uid);
 if(index<0)return false;
 zones.discard.push(zones.hand.splice(index,1)[0]);
 writeHeroCardZones3310(g,hero,zones);
 delete g.runicTimeStopOffer1061;
 runicTimeStopLog1061(g,`Time Stop: ${card.name} was played without spending an Action.`);
 return true;
}
function preserveRunicTimeStop1061(before,after,{phaseResult,freshAttempt}){
 const use=before.campaign?.runicTimeStopUse1061;
 const scope=before.campaign?.instanceId32537===after.campaign?.instanceId32537;
 if(use&&scope){
  after.campaign.runicTimeStopUse1061=clone3301(use);
  (after.campaign.signatureUses32525??={})[runicTimeStopCard1061]=true;
 }else delete after.campaign.runicTimeStopUse1061;
 const board=scope&&!freshAttempt&&!phaseResult&&before.round===after.round&&enemyWorld1074.scope(before)===enemyWorld1074.scope(after);
 if(board&&before.runicTimeStopOffer1061)after.runicTimeStopOffer1061=clone3301(before.runicTimeStopOffer1061);
 else delete after.runicTimeStopOffer1061;
 if(board&&use&&before.timeStop32525)after.timeStop32525=clone3301(before.timeStop32525);
 else if(use||after.campaign.runicTimeStopUse1061)delete after.timeStop32525;
}
function clearRunicTimeStopSeed1061(game){
 delete game.runicTimeStopOffer1061;
 delete game.runicMasterReality1061;
 if(game.campaign){
  delete game.campaign.runicTimeStopUse1061;
  delete game.campaign.runicMasterRealityUses1061;
 }
 const cards=heroCardZones3310(game,'Vaelis');
 writeHeroCardZones3310(game,'Vaelis',stripRunicRealityEchoes1061(cards));
}
function verifyConsecratingAttack33627(g,attack,hero,target,payment){
 const claim=attack.consecrationClaim33627;
 if(hero!=='Elara'||attack.attackerId!==hero||g.roomAuthority3300?.turnHero!==hero||
    attack.isAttack!==true||attack.grant||attack.equipmentRider1061||
    !healingSummons33627.isConsecratingAttack(claim?.id)||claim.id!==attack.equipmentCard1061||
    typeof claim.uid!=='string')return null;
 const zones=heroCardZones3310(g,hero),index=zones.hand.findIndex(c=>c.uid===claim.uid&&c.id===claim.id),card=zones.hand[index];
 const from=enemyWorld1074.key(statusRules33627.position(g,hero));
 const sameLocation=target.tileKey===from;
 if(!card||!sameLocation&&(card.id!=='H003-004'||!healingSummons33627.neighbors(g,hero).some(row=>row.key===target.tileKey)))return null;
 if(payment?.activation!==enemyGrantActivation1074(g,hero)||!(payment.consecrationAttackPaid33627>0))return null;
 const discount=Math.max(0,Number(statusRules33627.body(g,hero)?.nextCardDiscount)||0);
 const cost=Math.max(1,(card.id==='H003-006'?2:1)-discount);
 if(payment.consecrationAttackPaid33627<cost)return null;
 payment.consecrationAttackPaid33627-=cost;
 return {card,zones,index};
}
function verifyRelentlessFuryAttack1061(g,cmd,attack,target,hero,paidCards){
 if(hero!=='Garruk'||attack.attackerId!==hero||attack.isAttack!==true||attack.equipmentRider1061||attack.grant||
    !garrukFury1061.qualifies(g,hero))return false;
 const payment=enemyStore1074(g).heroActionSpends?.[hero];
 if(payment?.activation!==enemyGrantActivation1074(g,hero))return false;
 const id=attack.equipmentCard1061;
 if(!id||id==='BASIC'){
  if(cmd.weaponAttack33621?.enemyId!==target.enemy.roomEnemyId3301||Number(payment.relentlessFuryPaid1061)<1||
     !Number.isSafeInteger(payment.relentlessFuryPaid1061))return false;
  payment.relentlessFuryPaid1061--;
  return true;
 }
 const uid=attack.relentlessFuryCard1061;
 if(uid&&paidCards.has(uid))return true;
 const {hand,discard}=heroCardZones3310(g,hero);
 const card=typeof uid==='string'&&payment.relentlessFuryHeld1061?.includes(uid)&&
  typeof id==='string'&&id.startsWith('H012-')&&[...hand,...discard].find(row=>row.id===id&&row.uid===uid&&
  row.speed==='Action'&&row.category==='Attack'&&Number.isSafeInteger(row.cost)&&row.cost>0);
 if(!card||!Number.isSafeInteger(payment.relentlessFuryPaid1061)||payment.relentlessFuryPaid1061<card.cost)return false;
 const used=payment.relentlessFuryCards1061??=[];
 if(used.includes(card.uid))return false;
 payment.relentlessFuryPaid1061-=card.cost;
 used.push(card.uid);
 paidCards.add(card.uid);
 return true;
}
function planArcaneMissile1061(g,cmd,hero,events){
 const claim=cmd.weaponAttack33621?.arcaneMissile1061;
 const tagged=events.filter(event=>event?.attack?.arcaneMissileCardUid1061!==undefined||event?.attack?.arcaneMissileSecond1061!==undefined);
 if(claim===undefined&&!tagged.length)return null;
 const fail={error:'Arcane Missile needs Vaelis’s exact paid card, its resolved Attack, and one different Enemy.'};
 if(hero!=='Vaelis'||g.phase!=='Hero Phase'||g.roomAuthority3300?.turnHero!==hero||
    (!enemyWorld1074.vampiricLongsword(g,hero)&&!enemyWorld1074.bloodletterAxe(g,hero)&&!statusRules33627.wearWeapon(g,hero,'EQ115'))||
    !claim||tagged.length!==2||
    !isDeepStrictEqual(claim,{cardUid:claim.cardUid,primaryEventId:claim.primaryEventId,secondaryEventId:claim.secondaryEventId}))return fail;
 const [primary,secondary]=tagged,first=primary.attack,second=secondary.attack;
 if(first.eventId!==claim.primaryEventId||second.eventId!==claim.secondaryEventId||
    first.arcaneMissileCardUid1061!==claim.cardUid||first.arcaneMissileSecond1061!==undefined||
    first.attackerId!==hero||first.attackerKind!=='hero'||first.equipmentCard1061!=='H004-002'||first.isAttack!==true||
    second.arcaneMissileSecond1061!==true||second.arcaneMissileCardUid1061!==undefined||
    second.attackerId!==hero||second.attackerKind!=='hero'||second.isAttack!==false||second.weaponAttack!==false||
    first.grant||second.grant||first.equipmentRider1061||second.equipmentRider1061||first.eventId===second.eventId||
    primary.enemyId===secondary.enemyId||secondary.incoming!==1||second.damageType!=='Physical')return fail;
 const held=heroCardZones3310(g,hero).hand.filter(row=>row.uid===claim.cardUid);
 const card=held.length===1&&held[0];
 const body=statusRules33627.body(g,hero);
 if(card?.id!=='H004-002'||Number(card.cost)!==1||!runicVaelisSpell1061(card)||
    !body||statusRules33627.actionError(body)||getHeroActions3300(g,hero)-Number(body.attackOnlyActions||0)<1||
    runicVaelisParallel1061(g,hero,card))return fail;
 return {card,primary,secondary,claim};
}
function planCorpseExplosion1061(g,cmd,hero,events,changes){
 const claim=cmd.weaponAttack33621?.corpseExplosion1061;
 const hits=events.filter(event=>event?.attack?.equipmentCard1061==='H014-007'&&
  event.attack.isAttack===true&&!event.attack.equipmentRider1061);
 if(claim===undefined&&!hits.length)return null;
 const fail={error:'Corpse Explosion needs Mordren’s held card and one Bone Servant within 2 connections.'};
 const body=statusRules33627.body(g,hero),location=g.tiles?.[claim?.locationKey];
 if(hero!=='Mordren'||!body||!claim||typeof claim.cardUid!=='string'||typeof claim.servantId!=='string'||
    !Array.isArray(claim.targets)||!location||location.revealed===false||location.unrevealed||location.faceDown||
    g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||statusRules33627.actionError(body))return fail;
 const origin=enemyWorld1074.key(statusRules33627.position(g,hero));
 const link=(from,to)=>enemyWorld1074.openRevealedConnection(g,from,to);
 if(origin!==claim.locationKey&&!link(origin,claim.locationKey)&&!Object.keys(g.tiles).some(via=>
    link(origin,via)&&link(via,claim.locationKey)))return fail;
 const owned=heroCardZones3310(g,hero).hand.filter(row=>row.uid===claim.cardUid);
 const card=owned.length===1&&owned[0];
 const servant=battlefield1071.pieces(g).find(piece=>piece.id===claim.servantId&&
  piece.locationKey===claim.locationKey&&Number(piece.hp)>0);
 if(!card||card.id!=='H014-007'||card.speed!=='Action'||card.category!=='Attack'||Number(card.cost)!==2||!servant)return fail;
 const targets=(location.enemies||[]).filter(enemy=>Number(enemy.hp)>0).map(enemy=>enemy.roomEnemyId3301);
 if(targets.some(id=>typeof id!=='string'||!id)||!isDeepStrictEqual([...targets].sort(),[...claim.targets].sort()))return fail;
 const targetSet=new Set(targets),selected=new Set();
 for(const hit of hits){
  const attack=hit.attack,selectedId=attack.corpseExplosionTarget1061;
  const original=enemyWorld1074.find(g,selectedId,false)?.en;
  const guard=original&&enemyWorld1074.A.redirectTarget(enemyWorld1074.context(g,original),attack).redirectUid;
  if(attack.attackerId!==hero||attack.attackerKind!=='hero'||attack.grant||!targetSet.has(selectedId)||selected.has(selectedId)||
     selectedId!==hit.enemyId&&enemyWorld1074.find(g,guard,false)?.en?.roomEnemyId3301!==hit.enemyId)return fail;
  selected.add(selectedId);
 }
 const resolved=new Set(events.map(event=>event?.enemyId));
 if(changes.some(change=>!targetSet.has(change?.enemyId)&&!resolved.has(change?.enemyId)))return fail;
 const encounter=g.activeEncounter320?.token,staffEncounter=encounter||`QUEST:${g.campaign?.currentQuest||g.scenario}`;
 const weapon=id=>statusRules33627.wearWeapon(g,hero,id);
 const staff=weapon('EQ061')&&body.apprenticeStaffUsedEncounter32611!==staffEncounter&&
  g.enemyRules1074?.runicApprenticeCasts1061?.[hero]?.encounter!==staffEncounter;
 const archmage=weapon('EQ067')&&body.archmageStaffRound32612!==g.round;
 const wand=weapon('EQ074')&&encounter&&body.wandTimeEncounter32612!==encounter&&
  g.enemyRules1074?.runicWandCasts1061?.[hero]?.encounter!==encounter;
 const conduit=body.arcaneConduitFreeCard32612===card.uid;
 const cost=archmage||wand||conduit?0:2-Number(staff);
 if(getHeroActions3300(g,hero)<cost)return {error:`Corpse Explosion needs ${cost} Actions.`};
 return {cardUid:card.uid,servantId:servant.id,locationKey:servant.locationKey,origin,cost,
  staffEncounter:staff?staffEncounter:null,archmage,wandEncounter:wand?encounter:null,conduit};
}
function finishCorpseExplosion1061(game,hero,plan){
 const zones=heroCardZones3310(game,hero),card=zones.hand.find(row=>row.uid===plan.cardUid&&row.id==='H014-007');
 if(!card)return false;
 writeHeroCardZones3310(game,hero,{...zones,hand:zones.hand.filter(row=>row!==card),discard:[...zones.discard,card]});
 const body=statusRules33627.body(game,hero);
 if(plan.staffEncounter)body.apprenticeStaffUsedEncounter32611=plan.staffEncounter;
 if(plan.archmage)body.archmageStaffRound32612=game.round;
 if(plan.wandEncounter)body.wandTimeEncounter32612=plan.wandEncounter;
 if(plan.conduit)delete body.arcaneConduitFreeCard32612;
 (game.adventureLog??=[]).unshift(`Corpse Explosion resolves for ${plan.cost} Actions and one Bone Servant.`);
 return true;
}
function kindledFocusClaim1061(g,attack,actor,commandId){
 const claim=attack.kindledFocus1061;
 if(claim===undefined)return null;
 if(!claim||typeof claim.cardUid!=='string'||typeof claim.castId!=='string'||!claim.castId||claim.castId.length>200||
    attack.attackerId!==actor||attack.isAttack!==true||attack.equipmentRider1061||
    !statusRules33627.wearWeapon(g,actor,'EQ121'))return false;
 const {hand,discard}=heroCardZones3310(g,actor);
 const card=[...hand,...discard].find(row=>row.id===attack.equipmentCard1061&&row.uid===claim.cardUid);
 return card?.speed==='Action'&&enemyWorld1074.fireHeroCard(card)?{cardUid:card.uid,castId:commandId+':'+claim.castId}:false;
}
function planMeteorShard1061(g,hero,events){
 const hits=events.filter(event=>event?.attack?.equipmentCard1061==='H004-006'&&event.attack.isAttack===true&&!event.attack.equipmentRider1061);
 if(!hits.length)return null;
 const {hand,discard}=heroCardZones3310(g,hero);
 const cardUid=hits[0].attack.equipmentCardUid1061;
 const card=cardUid&&[...hand,...discard].find(row=>row.id==='H004-006'&&row.uid===cardUid);
 const target=enemyWorld1074.find(g,hits[0].enemyId,false)?.key;
 const origin=enemyWorld1074.key(statusRules33627.position(g,hero));
 if(hero!=='Vaelis'||!card||hits.length>3||!enemyWorld1074.openRevealedConnection(g,origin,target)||
    hits.some(event=>event.attack.attackerId!==hero||event.attack.equipmentCardUid1061!==cardUid||
     enemyWorld1074.find(g,event.enemyId,false)?.key!==target))
  return {error:'Meteor Shard requires Vaelis’s card and up to three Enemies in one connected Location.'};
 return {arcane:enemyWorld1074.arcaneLocation(g,origin)};
}
function verifySunhammerArcCannon1061(g,cmd,hero,events,changes){
 const tagged=events.filter(event=>event?.attack?.miraArcCannon1061!==undefined);
 const receipt=healingSummons33627.grandReceipt(g,hero);
 const fail='Arc Cannon needs Mira’s exact paid card, its original Attack, and the chosen different Enemy for 2 direct damage.';
 if(!receipt?.attack1069||receipt.card?.id!=='H010-007'||!statusRules33627.wearWeapon(g,hero,'EQ115'))
  return tagged.length?fail:null;
 const cardUid=receipt.card.uid;
 if(!cardUid||cmd.weaponAttack33621?.grandInventionId!==receipt.id||
    !heroCardZones3310(g,hero).discard.some(card=>card.id===receipt.card.id&&card.uid===cardUid))return fail;
 const primary=healingSummons33627.miraTarget(g,receipt.targets?.[0]);
 const secondary=receipt.secondary&&healingSummons33627.miraTarget(g,receipt.secondary);
 if(!primary||receipt.secondary&&(!secondary||primary.t!==secondary.t||primary.en===secondary.en))return fail;
 const intercepted=enemyWorld1074.A.redirectTarget(enemyWorld1074.context(g,primary.en),{isAttack:true}).redirectUid;
 const receiver=intercepted?enemyWorld1074.find(g,intercepted,false)?.en:primary.en;
 if(!receiver)return fail;
 const hitEvents=events.filter(event=>!event?.kind||event.kind==='damage');
 const [first,second]=hitEvents,attack=first?.attack,direct=second?.attack;
 // A preselected secondary that intercepted and was defeated is no longer available to take the next hit.
 const secondaryDefeated=secondary?.en===receiver&&first?.afterDamage===Number(receiver.hp)&&!second;
 const needsSecondary=!!secondary&&!secondaryDefeated;
 if(hitEvents.length!==(needsSecondary?2:1)||tagged.length!==(needsSecondary?1:0)||
    first?.enemyId!==receiver.roomEnemyId3301||attack?.attackerId!==hero||attack.attackerKind!=='hero'||
    attack.isAttack!==true||attack.equipmentCard1061!==receipt.card.id||attack.equipmentRider1061||attack.grant)return fail;
 if(needsSecondary&&(second?.enemyId!==secondary.en.roomEnemyId3301||second.incoming!==2||direct?.attackerId!==hero||
    direct.attackerKind!=='hero'||direct.isAttack!==false||direct.weaponAttack!==false||direct.equipmentRider1061||direct.grant||
    direct.equipmentCard1061!==receipt.card.id||direct.damageType!=='Physical'||
    direct.miraArcCannon1061?.receiptId!==receipt.id||direct.miraArcCannon1061?.cardUid!==cardUid))return fail;
 const targets=new Set(hitEvents.map(event=>event.enemyId));
 return changes.some(change=>(change?.remove||Number(change?.hpDelta)<0)&&!targets.has(change.enemyId))?fail:null;
}
const overloadedReactorError1061='Overloaded Reactor needs Mira’s exact paid card and one Attack for each eligible Enemy in her Location.';
function planOverloadedReactor1061(g,cmd,hero,events,changes){
 const receipt=healingSummons33627.grandReceipt(g,hero);
 if(!receipt?.attack1069||receipt.card?.id!=='H010-008')
  return events.some(event=>event?.attack?.overloadedReactor1061!==undefined||event?.attack?.equipmentCard1061==='H010-008')?
   {error:overloadedReactorError1061}:null;
 const cardUid=receipt.card.uid;
 if(!cardUid||cmd.weaponAttack33621?.grandInventionId!==receipt.id||receipt.round!==g.round||
    receipt.tileKey!==enemyWorld1074.key(statusRules33627.position(g,hero))||
    !heroCardZones3310(g,hero).discard.some(card=>card.id===receipt.card.id&&card.uid===cardUid))return {error:overloadedReactorError1061};
 const hits=events.filter(event=>!event?.kind||event.kind==='damage');
 if(hits.length!==events.length)return {error:overloadedReactorError1061};
 for(const hit of hits){
  const attack=hit?.attack;
  const claim=attack?.overloadedReactor1061;
  if(!claim||claim.receiptId!==receipt.id||claim.cardUid!==cardUid||attack.equipmentCard1061!==receipt.card.id||
     attack.attackerId!==hero||attack.attackerKind!=='hero'||attack.isAttack!==true||attack.ranged||attack.grant||attack.equipmentRider1061)
   return {error:overloadedReactorError1061};
 }
 const damaged=new Set(hits.map(hit=>hit?.enemyId));
 if(changes.some(change=>(change?.remove||Number(change?.hpDelta)<0)&&!damaged.has(change.enemyId)))return {error:overloadedReactorError1061};
 return {tileKey:receipt.tileKey,remaining:receipt.targets.map(target=>target.id)};
}
function nextOverloadedReactorTarget1061(g,plan){
 while(plan.remaining.length){
  const selected=enemyWorld1074.find(g,plan.remaining[0],false);
  if(selected?.key===plan.tileKey&&!statusRules33627.isConcealed(selected.en))return selected;
  plan.remaining.shift();
 }
 return null;
}
function arcLightningAttackSource1061(g,attack,tileKey){
 const hero=attack.attackerId,id=attack.equipmentCard1061;
 if(statusRules33627.wearWeapon(g,hero,'EQ018'))return g.phase==='Hero Phase'&&attack.attackerKind==='hero';
 if(attack.isAttack!==true&&statusRules33627.wearWeapon(g,hero,'EQ070'))return true;
 if(!id||id==='BASIC'||id==='BASIC-EQ')
  return attack.weaponAttack===true&&attack.weaponId==='EQ070'&&!!owlbearFletching1061.rangedAttack(g,hero,{tileKey,basic:true});
 const {hand,discard}=heroCardZones3310(g,hero);
 const held=[...hand,...discard].find(card=>card.id===id&&card.uid===attack.arcLightningCardUid1061);
 return enemyWorld1074.lightningHeroCard(held);
}
function planMiraBallista1061(g,cmd,hero,events,changes){
 const receipt=healingSummons33627.grandReceipt(g,hero);
 const equipped=heroAttackValue1074.arcaneBallistaCopy(g,hero);
 const tagged=events.some(event=>event?.attack?.arcCannonSecondary1061!==undefined);
 if(!(receipt?.attack1069&&heroAttackValue1074.arcaneBallistaMiraCard(receipt.card?.id)&&(equipped||receipt.ballista))&&!tagged)return null;
 const fail={error:'Mira’s Arcane Ballista needs the exact paid card and its selected Enemies.'};
 if(!equipped||!receipt?.attack1069||receipt.id!==cmd.weaponAttack33621?.grandInventionId||
    receipt.round!==g.round||g.phase!=='Hero Phase'||g.roomAuthority3300?.turnHero!==hero||receipt.targets?.length!==1)return fail;
 const [target]=receipt.targets;
 const selected=healingSummons33627.miraTarget(g,target),secondary=healingSummons33627.miraTarget(g,receipt.secondary);
 const plan=heroAttackValue1074.arcaneBallistaPlan(g,hero,{card:receipt.card,tileKey:target.tileKey});
 if(!selected||statusRules33627.isConcealed(selected.en)||!plan||receipt.ballista&&!isDeepStrictEqual(receipt.ballista,plan)||
    receipt.secondary&&(!secondary||selected.en===secondary.en||selected.t!==secondary.t||receipt.card.id!=='H010-007'))return fail;
 const damage=events.filter(event=>!event?.kind||event.kind==='damage');
 const [primary,rider]=damage,attack=primary?.attack;
 const isMira=e=>e?.attackerId===hero&&e.attackerKind==='hero'&&!e.grant&&!e.equipmentRider1061;
 if(!isMira(attack)||attack.isAttack!==true||attack.weaponAttack!==true||attack.weaponId!=='EQ058'||
    attack.damageType!=='Force'||attack.equipmentCard1061!==receipt.card.id||attack.equipmentCardUid1061!==receipt.card.uid||
    attack.arcCannonSecondary1061!==undefined||!isDeepStrictEqual(attack.arcaneBallista1061,plan))return fail;
 const redirect=enemyWorld1074.A.redirectTarget(enemyWorld1074.context(g,selected.en),{isAttack:true}).redirectUid;
 const actual=redirect?enemyWorld1074.find(g,redirect,false)?.en:selected.en;
 if(!actual?.roomEnemyId3301||primary.enemyId!==actual.roomEnemyId3301)return fail;
 const secondId=secondary?.en.roomEnemyId3301;
 const requiresRider=secondId&&!(secondary.en===actual&&Number(primary.afterDamage)>=Number(actual.hp));
 if(damage.length!==(requiresRider?2:1))return fail;
 if(requiresRider){
  const direct=rider.attack;
  if(rider.enemyId!==secondId||rider.incoming!==2||!isMira(direct)||direct.isAttack!==false||direct.weaponAttack!==false||
     direct.damageType!=='Physical'||direct.arcCannonSecondary1061!==receipt.id||direct.arcaneBallista1061!==undefined||direct.weaponId)return fail;
 }
 if(changes.some(change=>(change?.remove||Number(change.hpDelta||0)<0)&&
    change.enemyId!==primary.enemyId&&change.enemyId!==rider?.enemyId))return fail;
 return {primary,card:receipt.card};
}
const twinBladesError1061='Twin Blades needs Lyra’s paid card and its separate Basic Attacks against the chosen local Enemies.';
function planTwinBlades1061(g,hero,claim,events){
 const weapon=enemyWorld1074.starterCounterWeapon(g,'Lyra');
 const hits=events.filter(ev=>ev?.attack?.twinBlades1061!==undefined||
  ev?.attack?.attackerId==='Lyra'&&ev.attack.equipmentCard1061==='H002-004'&&!ev.attack.equipmentRider1061&&!ev.attack.grant);
 if(claim===undefined&&!hits.length)return null;
 const payment=enemyStore1074(g).heroActionSpends?.Lyra,zones=heroCardZones3310(g,'Lyra');
 const card=claim&&zones.hand.find(row=>row.id==='H002-004'&&row.uid===claim.cardUid);
 const origin=enemyWorld1074.key(statusRules33627.position(g,'Lyra'));
 const targets=claim?.targets,distinct=claim?.mode==='distinct',map=enemyMap3301(g);
 const frames=hits.map(ev=>ev.attack.equipmentAttackId);
 if(hero!=='Lyra'||!card||g.phase!=='Hero Phase'||g.roomAuthority3300?.turnHero!==hero||
    payment?.activation!==enemyGrantActivation1074(g,hero)||payment?.twinBladesPaid1061!==card.uid||
    enemyWorld1074.wargHunterAttackBlocked(g,hero)||
    !Array.isArray(targets)||!targets.length||targets.length>(distinct?2:1)||!distinct&&claim.mode!=='same'||
    new Set(targets).size!==targets.length||!hits.length||hits.length>2||new Set(frames).size!==frames.length||
    frames.some(frame=>typeof frame!=='string'||!/^HA1074-\d{1,16}$/.test(frame))||
    hits.some(ev=>ev.kind&&ev.kind!=='damage'||ev.attack.attackerId!==hero||ev.attack.attackerKind!=='hero'||ev.attack.isAttack!==true||
     ev.attack.equipmentRider1061||ev.attack.grant||ev.attack.ranged||ev.attack.equipmentCard1061!==card.id)||
    targets.some(id=>{
     const row=map.get(id);
     return row?.tileKey!==origin||Number(row.enemy.hp)<=0||statusRules33627.isConcealed(row.enemy);
    }))return {error:twinBladesError1061};
 const weaponError=heroAttackValue1074.twinBladesWeaponError(g,hero);
 if(weaponError)return {error:weaponError};
 return {weapon,card,hits,remaining:distinct?[...targets]:[targets[0],targets[0]]};
}
function nextTwinBladesTarget1061(game,plan){
 const map=enemyMap3301(game);
 while(plan.remaining.length){
  const row=map.get(plan.remaining[0]);
  if(Number(row?.enemy.hp)>0&&!statusRules33627.isConcealed(row.enemy))return row.enemy;
  plan.remaining.shift();
 }
 return null;
}
const duelistTempoError1061='Tempo needs the Hero’s paid melee card and different legal targets in their Location.';
function duelistTempoCard1061(game,hero,uid){
 return heroCardZones3310(game,hero).hand.find(card=>card.uid===uid&&enemyWorld1074.duelistTempoGroupedCard(hero,card));
}
function planDuelistTempo1061(game,cmd,hero,events){
 const claim=cmd.weaponAttack33621?.duelistTempoAttack1061;
 const hits=events.filter(event=>event?.attack?.duelistTempoAttack1061!==undefined);
 if(claim===undefined&&!hits.length)return null;
 const card=duelistTempoCard1061(game,hero,claim?.cardUid);
 const paid=enemyStore1074(game).heroActionSpends?.[hero];
 if(!card||!hits.length||hits.length>2||
    paid?.activation!==enemyGrantActivation1074(game,hero)||paid.flashingTempoPaid1061!==card.uid||
    !enemyWorld1074.starterAttackBonuses(game,hero,null,{isAttack:true,melee:true}).includes('EQ143')||
    events.some(event=>event?.attack?.attackerId===hero&&event.attack.isAttack===true&&
     !event.attack.equipmentRider1061&&!hits.includes(event)))
  return {error:duelistTempoError1061};
 return {card,selected:new Set(),hits};
}
function prepareEnemyCombat1074(g,cmd,hero,{finale,rotCloudChoice}={}){
 const events=cmd.enemyEvents1074||[],changes=Array.isArray(cmd.changes)?cmd.changes:[];
 if(!Array.isArray(events)||events.length>80)return {error:'Invalid Enemy damage receipts.'};
 const combustion=events.filter(event=>event?.attack?.equipmentCard1061==='H011-009'&&
  event.attack.isAttack===true&&!event.attack.equipmentRider1061);
 if(combustion.length){
  const reachable=enemyWorld1074.combustionDistances1061(g,hero);
  if(hero!=='Malachar'||combustion.some(event=>event.attack.attackerId!==hero||
    !reachable.has(enemyWorld1074.find(g,event.enemyId,false)?.key)))
   return {error:'Combustion requires Malachar’s target within three legal connections.'};
 }
 const miraBallista=planMiraBallista1061(g,cmd,hero,events,changes);
 if(miraBallista?.error)return miraBallista;
 const printedStatusHits=new Map();
 const meteorShard=planMeteorShard1061(g,hero,events);
 if(meteorShard?.error)return meteorShard;
 const missile=planArcaneMissile1061(g,cmd,hero,events);
 if(missile?.error)return missile;
 const corpseExplosion=planCorpseExplosion1061(g,cmd,hero,events,changes);
 if(corpseExplosion?.error)return corpseExplosion;
 const arcCannonError=verifySunhammerArcCannon1061(g,cmd,hero,events,changes);
 if(arcCannonError)return {error:arcCannonError};
 const overloadedReactor=planOverloadedReactor1061(g,cmd,hero,events,changes);
 if(overloadedReactor?.error)return overloadedReactor;
 const twinBlades=planTwinBlades1061(g,hero,cmd.weaponAttack33621?.twinBlades1061,events);
 if(twinBlades?.error)return twinBlades;
 const duelistTempo=planDuelistTempo1061(g,cmd,hero,events);
 if(duelistTempo?.error)return duelistTempo;
 let arcaneMissile1061;
 const covered=new Set(events.map(e=>String(e?.enemyId||''))),damaged=new Set(events.filter(e=>!e?.kind||e.kind==='damage'||e.kind==='forcedMove'&&g.tiles?.[e.toKey]?.caltrops>0).map(e=>String(e?.enemyId||''))),statusEvents=events.filter(e=>e?.kind==='statusApplication'),handledStatuses=new Map(),map=enemyMap3301(g);
 for(const ev of events){
  const target=ev?.attack?.arcLightningTarget1061;
  if(target===undefined)continue;
  if(ev.kind&&ev.kind!=='damage'||typeof target!=='string'||!map.has(target))return {error:'Choose a current Enemy for Arc Lightning.'};
  damaged.add(target);covered.add(target);
 }
 const whetstoneClaim=cmd.weaponAttack33621?.whetstone1061;
 if(whetstoneClaim!==undefined&&(whetstoneClaim?.hero!==hero||typeof whetstoneClaim.weaponId!=='string'||!whetstoneClaim.weaponId||typeof whetstoneClaim.enemyId!=='string'||!map.has(whetstoneClaim.enemyId)))return {error:'The Whetstone claim needs its Hero, equipped Weapon, and current Attack target.'};
 const fletchingClaim=cmd.weaponAttack33621?.owlbearFletching1061;
 const fletchingEvents=events.filter(event=>event?.attack?.owlbearFletching1061!==undefined);
 if((fletchingClaim!==undefined||fletchingEvents.length)&&
    (fletchingClaim?.hero!==hero||typeof fletchingClaim.id!=='string'||fletchingEvents.length!==1||
     fletchingEvents[0].attack.owlbearFletching1061?.id!==fletchingClaim.id)){
  return {error:'Owlbear Fletching needs one current ranged Weapon Attack.'};
 }
 const oilClaim=cmd.weaponAttack33621?.goblinbaneOil1061;
 const oilEvents=events.filter(event=>event?.attack?.goblinbaneOil1061!==undefined);
 if((oilClaim!==undefined||oilEvents.length)&&
    (oilClaim?.hero!==hero||typeof oilClaim.id!=='string'||oilEvents.length!==1||
     oilEvents[0].attack.goblinbaneOil1061?.id!==oilClaim.id)){
  return {error:'Goblinbane Oil needs one current Weapon Attack against a Goblin.'};
 }
 const witnessedWhetstone=whetstoneClaim&&events.some(e=>e?.enemyId===whetstoneClaim.enemyId&&e.attack?.attackerId===hero&&e.attack.whetstoneWeaponId===whetstoneClaim.weaponId);
 if(whetstoneClaim&&!witnessedWhetstone){
  const pending=g.mechanics33621?.heroes?.[hero],paidCard=healingSummons33627.grandReceipt(g,hero);
  if(!pending?.combatPending&&!pending?.rapidPendingId&&!(paidCard&&paidCard.id===cmd.weaponAttack33621.grandInventionId))return {error:'Commit the Attack’s Action before spending Whetstone.'};
 }
 const trapMoves=new Set(events.filter(e=>e?.kind==='forcedMove'&&Number(g.tiles?.[e.toKey]?.traps)>0).map(e=>String(e.enemyId||'')));
 let entryLootChanged1061=false,whetstoneChanged1061=false,fletchingSpent1061=false,goblinbaneOilSpent1061=false;
 let arcLightningChanged1061=false;
 for(const c of changes){const en=map.get(String(c?.enemyId||''))?.enemy;if(!en||Number(c.hpDelta||0)>=0&&!c.remove)continue;
  if(!damaged.has(String(c.enemyId))&&(enemyNeedsProof1074(en)||q004Journal1061.isOpeningScout(g,en)||q004Journal1061.boundChief(g,en)||owlbearHunt1061.target(g,en)||enemyWorld1074.q055IsGuard(g,en)||enemyWorld1074.q057IsBoss(g,en)||enemyWorld1074.q059IsGuard(g,en)||enemyWorld1074.q060IsBoss(g,en)||enemyWorld1074.q072Boss(g,en)||statusRules33627.isConcealed(en)))return {error:'This Enemy damage needs its current rules receipt.'};
 }
 for(const c of changes){const q=map.get(String(c?.enemyId||''));if(q&&c.toTileKey&&c.toTileKey!==q.tileKey&&!covered.has(String(c.enemyId)))return {error:'Enemy movement needs its current forced-movement receipt.'}}
 const igniteZeal=new Set();
 const concussiveZeal=new Set();
 const deepWoundsZeal=new Set();
 for(const c of changes){
  const id=String(c?.enemyId||''),q=map.get(id);
  if(!q||enemyWorld1074.enemyId(q.enemy)!=='E109')continue;
  for(const status of Array.isArray(c.addConditions)?c.addConditions:[]){
   const name=statusRules33627.name(status);
   if(!statusRules33627.isHarmful(name)||name==='Rooted'&&trapMoves.has(id)||
      statusEvents.some(e=>e.enemyId===c.enemyId&&statusRules33627.name(e.status)===name))continue;
   const ctx=enemyWorld1074.context(g,q.enemy,{statusHarmful:true});
   if(!enemyWorld1074.A.statusApplication(ctx,ctx.enemy,name).needsRoll)continue;
   if(name==='Burning'&&events.some(event=>event.enemyId===id&&event.attack?.flamingLongswordRolls1061?.zeal)){
    igniteZeal.add(id);continue;
   }
   if(name==='Staggered'&&events.some(event=>event.enemyId===id&&event.attack?.concussiveRolls1061?.zeal)){
    concussiveZeal.add(id);continue;
   }
   if(name==='Bleeding'&&events.some(event=>event.enemyId===id&&event.attack?.deepWoundsRolls1061?.zeal)){
    deepWoundsZeal.add(id);continue;
   }
   return {error:'Zeal needs its current harmful-Condition application receipt.'};
  }
 }
 const realityClaim=cmd.weaponAttack33621?.runicRealityEcho1061;
 const realityCard=realityClaim&&runicRealityEchoCard1061(g,hero,realityClaim);
 if(realityClaim&&(!realityCard||!events.some(ev=>ev.attack?.attackerId===hero&&
    ev.attack.isAttack===true&&ev.attack.equipmentCard1061===realityCard.id)||
    events.some(ev=>ev.attack?.isAttack===true&&!ev.attack.equipmentRider1061&&
     (ev.attack.attackerId!==hero||ev.attack.equipmentCard1061!==realityCard.id||ev.attack.runicEchoUid1061!==realityCard.uid))))
  return {error:'Master of Reality requires one current exact Spell echo.'};
 const timeStopClaim=cmd.weaponAttack33621?.runicTimeStop1061;
 const timeStopCard=timeStopClaim!==undefined&&resolveRunicTimeStopCard1061(g,hero,timeStopClaim);
 if(timeStopClaim!==undefined&&(!timeStopCard||!events.some(ev=>ev.attack?.attackerId===hero&&
    ev.attack.isAttack===true&&ev.attack.equipmentCard1061===timeStopCard.id)||
    events.some(ev=>ev.attack?.isAttack===true&&!ev.attack.equipmentRider1061&&
     (ev.attack.attackerId!==hero||ev.attack.equipmentCard1061!==timeStopCard.id))))
  return {error:'Time Stop requires one Attack with the exact additional card.'};
 if(runicTimeStopOffer1061(g,hero)&&!timeStopCard)return {error:'Choose or decline the additional Time Stop card first.'};
 const mastersHuntClaim=cmd.weaponAttack33621?.mastersHunt1061;
 if(!events.length&&!whetstoneClaim&&!mastersHuntClaim&&!corpseExplosion){
  if(overloadedReactor&&nextOverloadedReactorTarget1061(g,overloadedReactor))return {error:overloadedReactorError1061};
  return {changed:false,changes};
 }
 const sourceError=enemyProofSource1074(cmd);if(sourceError)return {error:sourceError};
 const lavaAttacks=[];
 const trial=clone3301(g),before=enemyMap3301(trial),beforeHp=new Map([...before].map(([id,q])=>[id,Number(q.enemy.hp||0)])),applied=[],store=enemyStore1074(trial),verifiedAttackers=new Set(),verifiedAttackDamage=[],divineResolve=[];
 if(missile){
  setHeroActions3300(trial,hero,getHeroActions3300(trial,hero)-1);
  recordEnemyActionSpend1074(trial,hero,1,{combatPending33621:true});
 }
 if(corpseExplosion){
  if(!battlefield1071.remove(trial,corpseExplosion.locationKey,corpseExplosion.servantId))
   return {error:'The selected Bone Servant is no longer in play.'};
  setHeroActions3300(trial,hero,getHeroActions3300(trial,hero)-corpseExplosion.cost);
  recordEnemyActionSpend1074(trial,hero,corpseExplosion.cost,{combatPending33621:true});
 }
 let resolvedVolatileAttack1061=false,overloadAttackCardId1061=null;
 const stormwovenReprisals=[],reprisalDefeats=new Map(),resolvedHits=new Set(),bowPaidCards=new Set(),maulPaidCards=new Set(),etchedPaidCards=new Set(),etchedHits=new Map();
 const initializeVaelis=hero==='Vaelis'&&Number(trial.levels?.[hero]||1)>=7;
 if(initializeVaelis)store.runicVaelisSpells1061=runicVaelisProgress1061(trial);
 let vaelisCardsPlayed=false;
 const vaelisParallelCasts=new Map();
 if(timeStopCard)etchedPaidCards.add(timeStopCard.uid);
 if(realityCard)etchedPaidCards.add(realityCard.uid);
 let livingArrowUsed1061=false,titanOffer=null,furyResult=null,consecratedChanged33627=false,consecratingCardPlayed33627=false,shieldChargePlayed=false;
 const furyPaidCards=new Set();
 let rowanArrow1061=null,mastersHuntPlan=null,mastersHuntResult=null;
 if(mastersHuntClaim!==undefined||events.some(event=>event?.attack?.mastersHunt1061!==undefined)){
  mastersHuntPlan=withEnemyRules1074(trial,()=>mastersHunt1061.begin(trial,hero,mastersHuntClaim,events));
  if(mastersHuntPlan.error)return mastersHuntPlan;
 }
 const log=message=>{const history=trial.adventureLog??=[];history.unshift(message);history.length=Math.min(history.length,250)};
 const channelTargets=new Set();
 let channelTile;
 const afterHeroDamage=(game,enemy,wearer,hpBefore,hpAfter)=>{
  if(game.phase!=='Hero Phase'||game.campaign?.downtime||game.campaign?.campaignEnded||
     game.equipped?.[wearer]?.Armor!=='EQ090'||hpBefore<=hpAfter||!enemy.roomEnemyId3301||
     !enemyWorld1074.find(game,enemy,false)||enemyWorld1074.stormwovenUsed(game,wearer))return;
  enemyWorld1074.markStormwoven(game,wearer);
  stormwovenReprisals.push({wearer,enemyId:enemy.roomEnemyId3301});
 };
 store.damageEventIds??=[];store.damageCredits??={};
 if(whetstoneClaim&&!witnessedWhetstone){
  // Legacy Attack paths can commit the Weapon use even when no Enemy damage packet is emitted.
  const target=before.get(whetstoneClaim.enemyId)?.enemy;
  if(!(Number(target?.hp)>0)||statusRules33627.isConcealed(target))return {error:'The Whetstone Attack target is no longer available.'};
  if(whetstone1061.bonus(trial,hero,{weaponId:whetstoneClaim.weaponId,consume:true})!==1)return {error:'The Whetstone effect no longer matches this Weapon or turn.'};
  whetstoneChanged1061=true;
 }
 for(const [eventIndex,ev] of events.entries()){
  const id=String(ev?.enemyId||''),q=enemyMap3301(trial).get(id),incoming=ev?.incoming,afterDamage=ev?.afterDamage;
  if(!q||Number(q.enemy.hp)<=0)return {error:'The Enemy damage target is no longer available.'};
  if(!ev.beforeState||typeof ev.beforeState!=='object'||Array.isArray(ev.beforeState)||!isDeepStrictEqual(ev.beforeState,q.enemy.enemyState1074||{}))return {error:'Enemy ability state changed. Resolve against the current room state.'};
  const attack=ev.attack||{},eventId=String((ev.kind&&ev.kind!=='damage'?ev.eventId:attack.eventId)||'');
  if(timeStopCard&&attack.isAttack===true&&!attack.equipmentRider1061&&attack.timeStopCardUid1061!==timeStopCard.uid)
   return {error:'The Time Stop Attack does not use the selected card.'};
  if(!eventId||eventId.length>200||store.damageEventIds.includes(eventId))return {error:'An Enemy event id is required and may resolve only once.'};
  if(ev.kind==='statusApplication'){
   const status=statusRules33627.name(ev.status);if(ev.attackerId!==hero||!statusRules33627.definitions.byName[status]||!Number.isInteger(ev.roll)||ev.roll<1||ev.roll>6)return {error:'Use a valid Hero, Condition, and d6 roll for this Enemy application.'};
   const ctx=enemyWorld1074.context(trial,q.enemy,{randomRoll:ev.roll,statusHarmful:statusRules33627.isHarmful(status)}),permit=enemyWorld1074.A.statusApplication(ctx,ctx.enemy,status);if(ev.allowed!==!!permit.allowed)return {error:'This Condition does not match the Enemy’s application protection.'};
   enemyWorld1074.applyPlan(trial,q.enemy,permit);
   if(!permit.allowed&&changes.some(c=>String(c.enemyId)===id&&(c.addConditions||[]).some(n=>statusRules33627.name(n)===status)))return {error:'A Condition prevented by the Enemy ability cannot be applied.'};
   if(permit.allowed){
    const application=statusRules33627.application(q.enemy,status);
    if(application.allowed){
     const wasPresent=statusRules33627.has(q.enemy,status);
     if(!wasPresent)(q.enemy.conditions??=[]).push(status);
     const cardId=printedStatusHits.get(id)?.get(status);
     if(cardId)statusRules33627.recordPrintedAttackStatus(q.enemy,cardId,{round:g.round,wasPresent});
     else statusRules33627.recordApplication(q.enemy,status,{round:g.round});
    }
   }
   if(!handledStatuses.has(id))handledStatuses.set(id,new Set());handledStatuses.get(id).add(status);store.damageEventIds.push(eventId);store.damageEventIds=store.damageEventIds.slice(-2000);continue;
  }
  if(ev.kind==='forcedMove'){
   if(ev.coordinatedStrike1061!==undefined){
    const choice=coordinatedStrike1061.current(trial),row=choice&&enemyWorld1074.find(trial,choice.enemyId,false);
    if(hero!=='Aldric'||choice?.stage!=='push'||choice.id!==ev.coordinatedStrike1061||row?.en!==q.enemy||
       choice.destination!==ev.toKey||!coordinatedStrike1061.destinations(trial,row).some(edge=>edge.key===ev.toKey))
     return {error:'Coordinated Strike can move only the surviving Enemy Aldric chose after the verified damage.'};
    delete store[coordinatedStrike1061.field];
   }
   if(ev.attackerId!==hero||ev.fromKey!==q.tileKey||!trial.tiles?.[ev.toKey]||!enemyWorld1074.edges(trial,q.tileKey).some(e=>e.key===ev.toKey&&!e.blocked&&!e.fractured))return {error:'Choose a legally connected destination for the current Enemy movement.'};
   if(statusRules33627.isConcealed(q.enemy))return {error:'Hidden or Stealthed Enemies cannot be targeted.'};
   const shieldChargeUid=ev.shieldChargeCardUid1061;
   if(shieldChargeUid!==undefined){
    const payment=store.heroActionSpends?.Aldric,charge=payment?.shieldCharge1061;
    if(hero!=='Aldric'||payment?.activation!==enemyGrantActivation1074(trial,hero)||charge?.cardUid!==shieldChargeUid||
       charge.enemyId!==id||charge.fromKey!==q.tileKey||charge.moved||
       q.tileKey!==enemyWorld1074.key(statusRules33627.position(trial,hero)))
     return {error:'Shield Charge can move only the surviving Enemy damaged by its paid card.'};
    charge.moved=true;
   }
   const rolls=ev.trapRolls;
   if(rolls!=null&&(typeof rolls!=='object'||Array.isArray(rolls)||Object.entries(rolls).some(([key,value])=>!['zeal','sanctified'].includes(key)||!Number.isInteger(value)||value<1||value>6)))return {error:'Use valid d6 results for the Hunting Trap protection rolls.'};
   const moveOptions={forcedMove:{byHero:true,attackerId:hero}},beforeContext=enemyWorld1074.context(trial,q.enemy,moveOptions);
   const permit=enemyWorld1074.A.forcedMoveAllowed(beforeContext);if(ev.allowed!==!!permit.allowed)return {error:'The forced movement does not match this Enemy’s movement protection.'};
   enemyWorld1074.applyPlan(trial,q.enemy,permit);
   const hpBefore=Number(q.enemy.hp);
   const move={type:'moveEnemy',targetUid:beforeContext.enemy.uid,fromKey:q.tileKey,toKey:ev.toKey,forced:true};
   const holdLine=permit.allowed&&enemyWorld1074.deferHoldLineDeparture(trial,q.enemy,move,{trapRolls:rolls});
   if(permit.allowed&&!holdLine){
    q.tile.enemies=q.tile.enemies.filter(e=>e!==q.enemy);(trial.tiles[ev.toKey].enemies??=[]).push(q.enemy);
    const enemyState=q.enemy.enemyState1074??={};
    enemyState.movedThisActivation=Number(enemyState.movedThisActivation||0)+1;
    q.enemy.movedThisActivation322=enemyState.movedThisActivation;
    const entry=withEnemyRules1074(trial,()=>enemyWorld1074.entryLoot1061(trial,q.enemy,{...moveOptions,trapRolls:rolls,log:message=>(trial.adventureLog??=[]).unshift(message)}));
    if(entry){entryLootChanged1061=true;if(entry.caltrops)damaged.add(id)}
    if(q.enemy.hp>0&&enemyWorld1074.find(trial,q.enemy,false)){
     enemyWorld1074.run(trial,q.enemy,'unitMoved',[enemyWorld1074.context(trial,q.enemy,moveOptions).enemy,q.tileKey,move],moveOptions);
    }
    enemyWorld1074.reconcileTethers(trial);
   }
   store.damageEventIds.push(eventId);store.damageEventIds=store.damageEventIds.slice(-2000);applied.push({enemyId:id,hpBefore,hpAfter:Number(q.enemy.hp),tileBefore:q.tileKey,tileAfter:permit.allowed&&!holdLine?ev.toKey:q.tileKey,removed:q.enemy.hp<=0,forcedMove:true,allowed:!!permit.allowed,...(holdLine?{holdLinePending:true}:{})});continue;
  }
  if(ev.kind&&ev.kind!=='damage')return {error:'Unknown Enemy event receipt type.'};
  if(!Number.isSafeInteger(incoming)||incoming<0||incoming>9999||!Number.isSafeInteger(afterDamage)||afterDamage<0||afterDamage>9999)return {error:'Invalid Enemy damage receipt amount.'};
  if(overloadedReactor){
   const selected=nextOverloadedReactorTarget1061(trial,overloadedReactor);
   const redirect=selected&&enemyWorld1074.A.redirectTarget(enemyWorld1074.context(trial,selected.en),{isAttack:true}).redirectUid;
   const target=redirect?enemyWorld1074.find(trial,redirect,false):selected;
   if(attack.overloadedReactor1061.selectedEnemyId!==selected?.en.roomEnemyId3301||target?.en!==q.enemy)
    return {error:overloadedReactorError1061};
   overloadedReactor.remaining.shift();
  }
  if(ev===missile?.primary){
   const origin=enemyWorld1074.key(statusRules33627.position(trial,hero));
   if(!enemyWorld1074.arcaneMissileTarget(trial,origin,q.enemy))
    return {error:'Arcane Missile’s primary Enemy must be visible in Vaelis’s Location or one revealed open connection away.'};
  }
  if(ev===missile?.secondary){
   const origin=enemyWorld1074.arcaneMissileOrigin(trial,hero);
   if(!origin||!enemyWorld1074.arcaneMissileTarget(trial,origin,q.enemy)||attack.ranged!==(origin!==q.tileKey))
    return {error:'Arcane Missile’s second Enemy must be visible in Vaelis’s Arcane Location or one revealed open connection away.'};
  }
  if(mastersHuntPlan){
   const verified=withEnemyRules1074(trial,()=>mastersHunt1061.hit(trial,mastersHuntPlan,eventIndex,q,attack,incoming));
   if(verified.error)return verified;
   const card=eventIndex===mastersHuntPlan.primary?mastersHuntPlan.original:
    mastersHuntPlan.followIndices.includes(eventIndex)?mastersHuntPlan.follow:null;
   if(card&&attack.mastersHunt1061===card.uid&&attack.etchedWeapon1061?.cardUid===card.uid)etchedPaidCards.add(card.uid);
  }
  if(attack.ranged&&attack.melee)return {error:'An Attack cannot be both ranged and melee.'};const actorError=validateEnemyAttackActor1074(trial,attack,hero,q,cmd.id);if(actorError)return {error:actorError};
  if(attack.isAttack&&statusRules33627.isConcealed(q.enemy))return {error:'Hidden or Stealthed Enemies cannot be targeted.'};
  let shieldCharge=null;
  if(attack.shieldChargeCardUid1061!==undefined){
   const payment=store.heroActionSpends?.Aldric,charge=payment?.shieldCharge1061,zones=heroCardZones3310(trial,hero);
   const card=zones.hand.find(row=>row.id==='H001-006'&&row.uid===attack.shieldChargeCardUid1061);
   if(hero!=='Aldric'||attack.attackerId!==hero||attack.isAttack!==true||attack.grant||attack.equipmentRider1061||
      attack.equipmentCard1061!=='H001-006'||!card||payment?.activation!==enemyGrantActivation1074(trial,hero)||
      charge?.cardUid!==card.uid||charge.attackEventId||attack.ranged||
      q.tileKey!==enemyWorld1074.key(statusRules33627.position(trial,hero)))
    return {error:'Shield Charge needs its paid physical card and an Enemy in Aldric’s Location.'};
   shieldCharge={charge,zones,card};
  }
  const reckless=attack.recklessAssault1061;
  if(reckless!==undefined){
   const payment=store.heroActionSpends?.[hero];
   // A free follow-up uses the card grant already bound and spent by validateEnemyAttackActor1074.
   const ownGrant=enemyWorld1074.recklessAssaultOwnGrant(hero,attack.grant);
   const paidAttack=!attack.grant&&payment?.activation===enemyGrantActivation1074(trial,hero)&&payment.recklessAssaultPaid1061>0;
   const basic=ownGrant||!attack.equipmentCard1061||['BASIC','BASIC-EQ'].includes(attack.equipmentCard1061);
   if(reckless!==true||attack.attackerId!==hero||attack.attackerKind!=='hero'||attack.isAttack!==true||
      attack.equipmentRider1061||trial.phase!=='Hero Phase'||trial.roomAuthority3300?.turnHero!==hero||
      !enemyWorld1074.recklessAssaultReady(trial,hero)||!(ownGrant||paidAttack)||basic&&(attack.ranged||
       enemyWorld1074.key(statusRules33627.position(trial,hero))!==q.tileKey)){
    return {error:'Reckless Assault needs a paid Attack with the equipped Berserker’s Greataxe.'};
   }
   if(paidAttack)payment.recklessAssaultPaid1061--;
  }
  const finaleReceipt=finale&&healingSummons33627.perfectFinaleReceipt(trial,hero),finaleCard=finaleReceipt?.card;
  const paidFinaleStrike=finaleReceipt&&finaleReceipt.id===finale.id&&attack.attackerId===hero&&attack.isAttack===true&&
   !attack.grant&&!attack.equipmentRider1061&&attack.equipmentCard1061==='H015-020'&&finaleCard?.id==='H015-020'&&
   q.enemy.roomEnemyId3301===finale.enemyId;
  const finaleTempo=paidFinaleStrike&&enemyWorld1074.duelistTempoFinale(trial,hero,finaleReceipt);
  const finaleTempoQuote=attack.duelistTempoFinale1061;
  const maulClaim=attack.maulAttack1061;
  if(maulClaim!==undefined){
   const attacker=attack.attackerId,basic=!attack.equipmentCard1061||['BASIC','BASIC-EQ'].includes(attack.equipmentCard1061);
   const finaleStrike=paidFinaleStrike&&finaleCard.uid&&finaleCard.uid===maulClaim?.cardUid;
   const zones=basic||finaleStrike?null:heroCardZones3310(trial,attacker);
   const card=finaleStrike?finaleCard:zones&&[...zones.hand,...zones.discard].find(row=>row.id===attack.equipmentCard1061&&row.uid===maulClaim?.cardUid);
   const currentWeapon=maulOfTheMountain1061.weapon(trial,attacker);
   const paid=store.heroActionSpends?.[attacker],body=statusRules33627.body(trial,attacker);
   const cost=basic?1:Math.max(1,Number(card?.cost||1)-Math.max(0,Number(body?.nextCardDiscount||0)));
   const needsPayment=!finaleStrike&&!attack.grant&&(!card?.uid||!maulPaidCards.has(card.uid));
   if(!currentWeapon||maulClaim?.weapon!==currentWeapon||attack.isAttack!==true||attack.weaponAttack!==true||attack.equipmentRider1061||
      enemyWorld1074.key(statusRules33627.position(trial,attacker))!==q.tileKey||(!basic&&!maulOfTheMountain1061.weaponCard(card))||basic&&maulClaim.cardUid||
      needsPayment&&(paid?.activation!==enemyGrantActivation1074(trial,attacker)||Number(paid?.maulAttackPaid1061||0)<cost)){
    return {error:'Earthbreaker needs an actual paid or authorized granted Attack with the equipped Maul.'};
   }
   if(needsPayment){
    paid.maulAttackPaid1061-=cost;delete paid.maulAttackWaiting1061;if(card?.uid)maulPaidCards.add(card.uid);
   }
  }
  const boltClaim=attack.explosiveBolt1061;
  const crossbowOwner=attack.attackerId,sourceCardId=attack.equipmentCard1061;
  const twinBladesHit=twinBlades?.hits.includes(ev);
  const ballistaClaim=attack.arcaneBallista1061;
  const ballistaCopy=heroAttackValue1074.arcaneBallistaCopy(trial,crossbowOwner);
  const coordinatedGrant=attack.grant?.cardId===coordinatedStrike1061.cardId;
  const chargeGrant=attack.grant?.cardId===heroicCharge1061.cardId;
  let ballista=false;
  if(ballistaCopy&&(coordinatedGrant||chargeGrant)){
   const plan=heroAttackValue1074.arcaneBallistaPlan(trial,crossbowOwner,{tileKey:q.tileKey,basic:true});
   if(heroAttackValue1074.arcaneBallistaExhausted(trial,crossbowOwner))return {error:heroAttackValue1074.arcaneBallistaError};
   if(!plan||!isDeepStrictEqual(plan,ballistaClaim)||sourceCardId!=='BASIC'||attack.weaponId!=='EQ058'||
      attack.damageType!=='Force'||attack.weaponAttack!==true)
    return {error:coordinatedGrant?'Coordinated Strike requires the allied Hero’s exact equipped Arcane Ballista and Force Attack.':
     'Heroic Charge requires the acting Hero’s exact equipped Arcane Ballista and Force Attack.'};
   ballista=true;
  }else if(ballistaCopy&&attack.isAttack===true&&!attack.grant&&!attack.equipmentRider1061){
   const basic=!sourceCardId||sourceCardId==='BASIC';
   const zones=basic?null:heroCardZones3310(trial,crossbowOwner),cards=zones&&[...zones.hand,...zones.discard];
   const paidMira=miraBallista?.primary===ev,paidHunt=mastersHuntPlan?.primary===eventIndex&&attack.mastersHunt1061===mastersHuntPlan.original.uid;
   const card=paidMira?miraBallista.card:paidHunt?mastersHuntPlan.original:
    cards?.find(row=>row.id===sourceCardId&&(ballistaClaim?.cardUid==null||row.uid===ballistaClaim.cardUid));
   const basicPlan=heroAttackValue1074.arcaneBallistaPlan(trial,crossbowOwner,{tileKey:q.tileKey,basic:basic||twinBladesHit,card});
   const plan=twinBladesHit&&basicPlan?{...basicPlan,cardUid:twinBlades.card.uid}:basicPlan;
   if(basic||plan||ballistaClaim||attack.weaponId==='EQ058'||sourceCardId==='H005-019'){
    if(heroAttackValue1074.arcaneBallistaExhausted(trial,crossbowOwner))return {error:heroAttackValue1074.arcaneBallistaError};
    const payment=store.heroActionSpends?.[crossbowOwner];
    const cost=basic?1:Math.max(1,Number(card?.cost||1)-Math.max(0,Number(statusRules33627.body(trial,crossbowOwner).nextCardDiscount)||0));
    const dedicatedPayment=paidMira||paidHunt||twinBladesHit;
    const paid=dedicatedPayment||!['H010-007','H005-019'].includes(sourceCardId)&&payment?.activation===enemyGrantActivation1074(trial,hero)&&
     payment.arcaneBallistaPaid1061>=cost&&(basic||card?.uid&&payment.arcaneBallistaCards1061?.includes(card.uid));
    if(!plan||!isDeepStrictEqual(plan,ballistaClaim)||twinBladesHit&&
       (attack.weaponId!=='EQ058'||attack.weaponAttack!==true||attack.damageType!=='Force')||
       hero!==crossbowOwner||trial.phase!=='Hero Phase'||
       trial.roomAuthority3300?.turnHero!==hero||!paid){
     return {error:'Arcane Bolt requires the current paid Attack with the exact equipped Arcane Ballista.'};
    }
    if(!dedicatedPayment)payment.arcaneBallistaPaid1061-=cost;
    ballista=true;
   }
  }else if(ballistaClaim||attack.weaponId==='EQ058')return {error:'This Attack did not fire the equipped Arcane Ballista.'};
  const heavyCrossbow=heroAttackValue1074.reloadableCrossbow(trial,crossbowOwner,'EQ054');
  let heavyCrossbowAttack=false;
  if(heavyCrossbow&&attack.isAttack===true&&!attack.equipmentRider1061){
   const basic=!sourceCardId||['BASIC','BASIC-EQ'].includes(sourceCardId);
   const zones=!basic?heroCardZones3310(trial,crossbowOwner):null;
   const card=zones&&[...zones.hand,...zones.discard].find(row=>row.id===sourceCardId);
   const source=owlbearFletching1061.rangedAttack(trial,crossbowOwner,{tileKey:q.tileKey,basic:basic||twinBladesHit,card,allowLocalBow:true});
   heavyCrossbowAttack=source?.weaponId==='EQ054';
   if(heavyCrossbowAttack&&crossbowOwner===hero)kaelSequence1061.record(trial,hero,'Attack');
   if((attack.weaponId==='EQ054'||basic||twinBladesHit)&&!heavyCrossbowAttack)return {error:'Choose a legal Enemy for the equipped Heavy Crossbow.'};
   if(twinBladesHit&&attack.weaponId!=='EQ054')return {error:'Twin Blades must fire the equipped Heavy Crossbow.'};
   if(heavyCrossbowAttack&&heroAttackValue1074.crossbowUnloaded(trial,crossbowOwner))
    return {error:heroAttackValue1074.reloadError(trial,crossbowOwner)};
  }
  let bolt=null;
  if(attack.isAttack&&heroAttackValue1074.crossbowCopy(trial,crossbowOwner)){
   const basic=!sourceCardId||['BASIC','BASIC-EQ'].includes(sourceCardId);
   const zones=!basic?heroCardZones3310(trial,crossbowOwner):null;
   const card=zones&&[...zones.hand,...zones.discard].find(row=>row.id===sourceCardId);
   const crossbowPlan=heroAttackValue1074.explosiveBoltPlan(trial,crossbowOwner,{tileKey:q.tileKey,enemy:q.enemy,basic,card});
   if(heroAttackValue1074.crossbowUnloaded(trial,crossbowOwner)&&(crossbowPlan||attack.explosiveCrossbowAttack1061||attack.weaponAttack||boltClaim))
    return {error:heroAttackValue1074.crossbowError};
   if(boltClaim!==undefined){
    const payment=store.heroActionSpends?.[crossbowOwner];
    if(!basic||!crossbowPlan||!isDeepStrictEqual(boltClaim,crossbowPlan)||hero!==crossbowOwner||attack.grant||attack.weaponAttack!==true||
       attack.equipmentRider1061||trial.roomAuthority3300?.turnHero!==hero||payment?.activation!==enemyGrantActivation1074(trial,hero)||
       Number(payment?.explosiveBoltPaid1061||0)<1){
     return {error:'Explosive Bolt requires one paid Attack with the loaded Explosive Crossbow.'};
    }
    payment.explosiveBoltPaid1061--;
    bolt=crossbowPlan;
   }
  }else if(boltClaim!==undefined)return {error:'Explosive Bolt requires the equipped Explosive Crossbow and its Attack.'};
  const paidWeapon=attack.equipmentBasic1061;
  const hexwoodBasic=attack.weaponId==='EQ123';
  if(hexwoodBasic&&(attack.isAttack!==true||attack.weaponAttack!==true||attack.equipmentRider1061||
     !['BASIC','BASIC-EQ'].includes(attack.equipmentCard1061)||attack.damageType!=='Shadow'||
     heroAttackValue1074.basicDamageType(trial,attack.attackerId)!=='Shadow'))
   return {error:'A Hexwood Wand Basic Attack needs the equipped Wand and Shadow damage.'};
  if(paidWeapon!==undefined){
   const currentHero=attack.attackerId,spend=store.heroActionSpends?.[currentHero];
   const validTarget=paidWeapon===enemyWorld1074.equipmentMeleeReachWeapon(trial,currentHero)&&attack.melee===true&&enemyWorld1074.equipmentMeleeReachTarget(trial,currentHero,q.tileKey);
   if(!validTarget||attack.isAttack!==true||currentHero!==hero||attack.grant||spend?.activation!==enemyGrantActivation1074(trial,currentHero)||!spend.equipmentBasicPaid1061)return {error:'This weapon Attack needs one committed Action and a legal target.'};
   spend.equipmentBasicPaid1061--;
  }
  if(attack.whetstoneWeaponId!==undefined){
   if(attack.isAttack!==true||typeof attack.whetstoneWeaponId!=='string'||!attack.whetstoneWeaponId)return {error:'Whetstone needs a resolved Attack using the equipped Weapon.'};
   if(whetstone1061.bonus(trial,attack.attackerId,{weaponId:attack.whetstoneWeaponId,consume:true})!==1)return {error:'The Whetstone effect no longer matches this Weapon or turn.'};
   whetstoneChanged1061=true;
  }
  const heroHp=Object.fromEntries(party3300(trial).map(h=>[h,heroHpRead3303(trial,h)]));
  const divineHero=attack.isAttack===true&&mechanics33621.equipped(trial,attack.attackerId,'EQ024')?attack.attackerId:null;
  const divineEncounter=divineHero&&divineResolveCombatEncounter1061(trial,q.enemy);
  const frameId=typeof attack.equipmentAttackId==='string'&&/^HA1074-\d{1,16}$/.test(attack.equipmentAttackId)?attack.equipmentAttackId:null;
  const equipmentAttackId=frameId?`${cmd.id}:${frameId}`:cmd.id;
  let twinBladesBonus=0;
  if(attack.isAttack===true){
   statusRules33627.takeFirstAttackWeaponBonus(trial,attack.attackerId);
   const attacker=attack.attackerId;
   const zones=attack.equipmentCard1061?heroCardZones3310(trial,attacker):null;
   const attackCard=zones&&[...zones.hand,...zones.discard].find(row=>row.id===attack.equipmentCard1061);
   const local=enemyWorld1074.key(statusRules33627.position(trial,attacker))===q.tileKey;
   const melee=!!paidWeapon||(attackCard?statusRules33627.meleeAttackSource(attackCard,!local):attack.melee===true&&local);
   statusRules33627.takeRootedStance(trial,attacker,melee);
   const range=heroAttackValue1074.equipment[trial.equipped?.[attacker]?.Weapon]?.range;
   const starterMelee=!!paidWeapon||(attackCard?enemyWorld1074.starterMeleeCard(attackCard,local):melee&&!/ranged|long range/i.test(range||''));
   const starterBonuses=enemyWorld1074.starterAttackBonuses(trial,attacker,q.enemy,{...attack,melee:starterMelee});
   if(finaleTempo&&starterBonuses.includes('EQ143'))starterBonuses.splice(starterBonuses.indexOf('EQ143'),1);
   const starterCard=attack.equipmentCardUid1061&&zones&&[...zones.hand,...zones.discard].find(row=>
    row.id===attack.equipmentCard1061&&row.uid===attack.equipmentCardUid1061);
   if(!attack.equipmentRider1061)starterBonuses.push(...enemyWorld1074.starterSpellBonuses(trial,attacker,starterCard));
   if(twinBladesHit){
    const selected=nextTwinBladesTarget1061(trial,twinBlades),basis=attack.twinBlades1061;
    const redirect=selected&&enemyWorld1074.A.redirectTarget(enemyWorld1074.context(trial,selected),attack).redirectUid;
    const target=redirect?enemyWorld1074.find(trial,redirect,false)?.en:selected;
    if(target!==q.enemy||basis?.minimum!==1||!Number.isSafeInteger(basis.withoutBonus)||
       Math.max(1,basis.withoutBonus)!==incoming)return {error:twinBladesError1061};
    twinBlades.remaining.shift();
    if(starterBonuses.includes(twinBlades.weapon)){
     twinBladesBonus=enemyWorld1074.roundAttackBonusDamage(incoming,basis);
     if(twinBladesBonus===null)return {error:twinBladesError1061};
     log(enemyWorld1074.starterAttackMessages[twinBlades.weapon]);
    }
   }
   enemyWorld1074.recordStarterAttackBonuses(trial,attacker,starterBonuses,eventId);
   statusRules33627.takeWornEdge(trial,attack.attackerId);
   statusRules33627.takeCleavingEdge(trial,attack.attackerId,equipmentAttackId);
  }
  const fletching=attack.owlbearFletching1061;
  if(fletching!==undefined){
   const selected=owlbearFletching1061.selection(trial,hero),spend=store.heroActionSpends?.[hero];
   const zones=fletching.cardId?heroCardZones3310(trial,hero):null;
   const card=zones&&[...zones.hand,...zones.discard].find(row=>row.id===fletching.cardId&&row.uid===fletching.cardUid);
   const basic=!fletching.cardId&&!fletching.cardUid&&!attack.equipmentCard1061;
   const plan=owlbearFletching1061.attack(trial,hero,{tileKey:q.tileKey,card,basic});
   if(!selected||!plan||!isDeepStrictEqual(fletching,plan)||!attack.isAttack||attack.attackerId!==hero||
      attack.grant||!basic&&attack.equipmentCard1061!==card?.id||
      spend?.activation!==enemyGrantActivation1074(trial,hero)||spend.owlbearFletchingPaid1061?.id!==selected.id||
      Number(spend.owlbearFletchingPaid1061.amount)<(basic?1:Math.max(1,Number(card?.cost)||0))||
      !owlbearFletching1061.spend(trial,hero,selected.id))return {error:'Owlbear Fletching needs its held bundle and this paid ranged Weapon Attack.'};
   delete spend.owlbearFletchingPaid1061;
   (trial.adventureLog??=[]).unshift('Owlbear Fletching: +1 Weapon Bonus. The bundle is discarded.');
   fletchingSpent1061=true;
  }
  const pierceClaim=attack.encounterPiercing1061;
  const piercing=pierceClaim&&enemyWorld1074.encounterPiercingMath(
   enemyWorld1074.encounterPiercingPlan(trial,attack.attackerId,q.enemy,attack),incoming,{...pierceClaim,armor:pierceClaim.remainingArmor});
  if(pierceClaim!==undefined&&(!piercing||!isDeepStrictEqual(pierceClaim,piercing)))
   return {error:'Prepared Bolt or Crushing Weight requires the equipped weapon’s first qualifying Attack and current Armor.'};
  const quiver=attack.deepQuiver1061;
  let damage=incoming+twinBladesBonus;
  const precise=attack.preciseStrike1061;
  if(precise!==undefined){
   const turn=enemyWorld1074.preciseStrikeTurn(trial,q.enemy,attack);
   const boosted=enemyWorld1074.preciseStrikeDamage(incoming,precise?.minimum,precise?.withoutBonus);
   if(!turn||boosted===null||!isDeepStrictEqual(precise,{turn,minimum:precise.minimum,withoutBonus:precise.withoutBonus})||
      !verifyPaidSwordAttack1074(trial,attack,hero,q,store.heroActionSpends?.[hero],{
       weapon:'EQ010',paid:'preciseStrikePaid1061',allowGrant:false
      }))return {error:'Precise Strike needs a paid Attack against the only Enemy in the wielder’s Location this turn.'};
   damage=boosted;
   enemyWorld1074.recordPreciseStrike(trial,hero,turn);
   log(enemyWorld1074.preciseStrikeMessage);
  }
  if(quiver!==undefined){
   const h=attack.attackerId,basic=!!quiver?.weaponId&&!quiver.cardId&&!quiver.cardUid;
   const zones=quiver?.cardUid?heroCardZones3310(trial,h):null;
   const card=zones&&[...zones.hand,...zones.discard].find(row=>row.id===quiver.cardId&&row.uid===quiver.cardUid);
   const plan=heroAttackValue1074.deepQuiverPlan(trial,h,{tileKey:q.tileKey,basic,card});
   const payment=store.heroActionSpends?.[h],floor=basic&&!attack.equipmentCard1061?1:0;
   const boosted=heroAttackValue1074.deepQuiverDamage(incoming,floor,quiver?.withoutBonus);
   if(!plan||!isDeepStrictEqual(quiver,{...plan,withoutBonus:quiver.withoutBonus,minimum:floor})||boosted===null||
      attack.isAttack!==true||basic&&attack.equipmentCard1061&&!['BASIC','BASIC-EQ'].includes(attack.equipmentCard1061)||
      !basic&&attack.equipmentCard1061!==card?.id||!attack.grant&&(h!==hero||trial.roomAuthority3300?.turnHero!==h||
        payment?.activation!==enemyGrantActivation1074(trial,h)||!(payment.deepQuiverPaid1061>0))){
    return {error:'Deep Quiver needs the first resolved Attack this Round with the equipped ranged Weapon.'};
   }
   if(!attack.grant)payment.deepQuiverPaid1061--;
   damage=boosted;
   (trial.adventureLog??=[]).unshift('Deep Quiver: +1 Weapon Bonus on this ranged Attack.');
  }
  const hexFocus=attack.hexFocus1061!==undefined;
  const roundBonus=hexFocus?attack.hexFocus1061:attack.skirmishShot1061;
  if(roundBonus!==undefined){
   const h=attack.attackerId;
   const round=hexFocus?enemyWorld1074.hexFocusRound(trial,h,q.enemy,attack):enemyWorld1074.skirmishShotRound(trial,h,attack);
   const bonus=roundBonus&&enemyWorld1074.roundAttackBonusDamage(incoming,roundBonus,Number(!!quiver)+Number(!!precise));
   const payment=store.heroActionSpends?.[h];
   const paymentField=hexFocus?'hexFocusPaid1061':'skirmishShotPaid1061';
   const paid=payment?.activation===enemyGrantActivation1074(trial,h)&&payment[paymentField]>0;
   const freeSpell=timeStopCard||realityCard;
   const alternate=paidFinaleStrike||mastersHuntPlan&&attack.mastersHunt1061||freeSpell&&freeSpell.id===attack.equipmentCard1061;
   if(hexFocus&&attack.skirmishShot1061!==undefined||round===null||!roundBonus||bonus===null||
      !isDeepStrictEqual(roundBonus,{round,minimum:roundBonus.minimum,withoutBonus:roundBonus.withoutBonus})||
      !attack.grant&&(h!==hero||trial.roomAuthority3300?.turnHero!==h||!paid&&!alternate))
    return {error:hexFocus?'Hex Focus needs the equipped Wand and first Attack on an Enemy with a harmful Status Effect this Round.':
     'Skirmish Shot needs this Hero’s Move and first qualifying Attack in the current Round.'};
   if(paid&&!attack.grant&&!alternate)payment[paymentField]--;
   if(hexFocus){enemyWorld1074.takeHexFocus(trial,h,q.enemy,attack);log(enemyWorld1074.hexFocusMessage)}
   else{enemyWorld1074.takeSkirmishShot(trial,h,attack);log(enemyWorld1074.skirmishShotMessage)}
   damage+=bonus;
  }
  let channelBonus=0;
  const channel=attack.channelAttack1061;
  if(channel!==undefined){
   const {hand,discard}=heroCardZones3310(trial,hero);
   const ownCharge=enemyWorld1074.recklessAssaultOwnGrant(hero,attack.grant)&&attack.grant.cardUid===channel?.cardUid;
   const source=ownCharge?heroicCharge1061.cardId:attack.equipmentCard1061;
   const card=paidFinaleStrike&&finaleCard.uid===channel?.cardUid?finaleCard:
    [...hand,...discard].find(row=>row.id===source&&row.uid===channel?.cardUid);
   const paidFinale=paidFinaleStrike&&card?.uid===finaleCard.uid;
   const group=enemyWorld1074.channelSingleAttack(card?.id);
   const plan=enemyWorld1074.channelAttack(trial,hero,card,attack,{
    ownCharge,finaleId:paidFinale?finale.id:undefined,groupId:group?cmd.id:undefined,
   });
   const payment=store.heroActionSpends?.[hero],freeCard=timeStopCard||realityCard;
   const parallel=!freeCard&&plan&&hand.includes(card)&&runicVaelisParallel1061(trial,hero,card);
   const freeParallel=parallel&&runicVaelisPrice1061(trial,hero,card,{parallel:true})===0;
   const paidHunt=mastersHuntPlan&&card?.uid&&attack.mastersHunt1061===card.uid&&
    (eventIndex===mastersHuntPlan.primary||mastersHuntPlan.followIndices.includes(eventIndex));
   const driving=attack.drivingAssault1061&&drivingAssault1061.current(trial,hero);
   const paidDriving=driving?.stage==='attack'&&driving.id===attack.drivingAssault1061.moveId&&driving.cardUid===card?.uid;
   const approvedPayment=plan?.continuation||ownCharge||paidHunt||paidFinale||paidDriving||
    !!shieldCharge&&shieldCharge.card.uid===card?.uid||freeParallel||!!card&&freeCard?.uid===card.uid;
   const bonus=plan&&channel&&enemyWorld1074.roundAttackBonusDamage(incoming,channel,Number(!!quiver),plan.bonus);
   const {selectedEnemyId}=channel??{};
   if(!plan||!channel||bonus===null||trial.roomAuthority3300?.turnHero!==hero||
      !isDeepStrictEqual(channel,{cardUid:plan.cardUid,round:plan.round,minimum:channel.minimum,
       withoutBonus:channel.withoutBonus,...(group&&selectedEnemyId?{selectedEnemyId}:{})})||
      !approvedPayment&&(payment?.activation!==enemyGrantActivation1074(trial,hero)||!(payment.channelAttackPaid1061>0)))
    return {error:'Channel needs the equipped Staff and this Hero’s paid Attack card using its Weapon Bonus.'};
   if(group){
    const selectedId=selectedEnemyId??id,selected=enemyMap3301(trial).get(selectedId);
    if(!selected||Number(selected.enemy.hp)<=0||statusRules33627.isConcealed(selected.enemy)||
       channelTargets.size>=group.targets||channelTargets.has(selectedId)||channelTile&&channelTile!==selected.tileKey)
     return {error:'This Channel Attack needs distinct selected Enemies in the same printed Location.'};
    const ctx=enemyWorld1074.context(trial,selected.enemy);
    const origin=enemyWorld1074.key(statusRules33627.position(trial,hero));
    const guard=enemyWorld1074.A.redirectTarget(ctx,{isAttack:true}).redirectUid;
    if(enemyWorld1074.B.distance(ctx,origin,selected.tileKey)>group.range||
       (guard?enemyWorld1074.find(trial,guard,false)?.en:selected.enemy)!==q.enemy)
     return {error:'This Channel Attack needs a target in its printed range or that target’s Bodyguard.'};
    channelTargets.add(selectedId);
    channelTile=selected.tileKey;
   }
   if(!approvedPayment)payment.channelAttackPaid1061--;
   if(freeParallel){
    etchedPaidCards.add(card.uid);
    vaelisParallelCasts.set(card.uid,parallel);
   }
   channelBonus=plan.bonus;damage+=bonus;
   enemyWorld1074.takeChannelAttack(trial,hero,plan,eventId);
   if(!plan.continuation)log(`Arcane Channeling Staff — Channel: +${channelBonus} Attack.`);
  }
  if(finaleTempo||finaleTempoQuote!==undefined){
   const quote=finaleTempoQuote;
   const extra=quote&&enemyWorld1074.roundAttackBonusDamage(incoming,quote,channelBonus);
   if(!finaleTempo||!quote||quote.finaleId!==finaleTempo.finaleId||quote.cardUid!==finaleTempo.cardUid||
      quote.minimum!==0||extra===null||!frameId||attack.attackerKind!=='hero'||attack.ranged||attack.melee!==true)
    return {error:'Tempo needs Lucien’s paid Perfect Finale and its current melee target.'};
   damage+=extra;
   if(enemyWorld1074.recordDuelistTempoFinale(trial,hero,finaleTempo,eventId))log(enemyWorld1074.starterAttackMessages.EQ143);
  }
  if(duelistTempo?.hits.includes(ev)){
   const quote=attack.duelistTempoAttack1061,selectedId=quote?.selectedEnemyId??id;
   const selected=enemyMap3301(trial).get(selectedId);
   const origin=enemyWorld1074.key(statusRules33627.position(trial,hero));
   const redirect=selected&&enemyWorld1074.A.redirectTarget(enemyWorld1074.context(trial,selected.enemy),attack).redirectUid;
   const target=redirect?enemyWorld1074.find(trial,redirect,false)?.en:selected?.enemy;
   if(attack.attackerId!==hero||attack.attackerKind!=='hero'||attack.isAttack!==true||attack.ranged||
      attack.grant||attack.equipmentRider1061||attack.equipmentCard1061!==duelistTempo.card.id||
      quote?.cardUid!==duelistTempo.card.uid||quote.minimum!==0||!frameId||target!==q.enemy||
      selected?.tileKey!==origin||Number(selected.enemy.hp)<=0||statusRules33627.isConcealed(selected.enemy)||
      duelistTempo.selected.has(selectedId))return {error:duelistTempoError1061};
   const extra=enemyWorld1074.roundAttackBonusDamage(incoming,quote,channelBonus);
   if(extra===null)return {error:duelistTempoError1061};
   damage+=extra;
   if(!duelistTempo.selected.size)log(enemyWorld1074.starterAttackMessages.EQ143);
   duelistTempo.selected.add(selectedId);
  }
  const claimedBow=attack.livingArrow1061;
  let bow=null;
  if(claimedBow!==undefined){
   const h=attack.attackerId,basic=!claimedBow?.cardId&&!claimedBow?.cardUid;
   const zones=!basic?heroCardZones3310(trial,h):null;
   const card=zones&&[...zones.hand,...zones.discard].find(c=>c.id===claimedBow.cardId&&c.uid===claimedBow.cardUid);
   bow=worldTreeBow1061.attack(trial,h,{tileKey:q.tileKey,basic,card});
   const payment=store.heroActionSpends?.[h],cost=basic?1:Math.max(1,Number(card?.cost)||0);
   const cardPaid=card&&bowPaidCards.has(card.uid);
   if(!bow||!isDeepStrictEqual(bow,claimedBow)||attack.isAttack!==true||attack.grant||attack.equipmentRider1061||h!==hero||
      (basic?attack.equipmentCard1061&&!['BASIC','BASIC-EQ'].includes(attack.equipmentCard1061):attack.equipmentCard1061!==card?.id)||
      (!cardPaid&&(payment?.activation!==enemyGrantActivation1074(trial,h)||!(payment.livingArrowPaid1061>=cost))))
    return {error:'Living Arrow needs the selected mode and its paid Attack with the equipped Bow of the World Tree.'};
   if(!cardPaid){payment.livingArrowPaid1061-=cost;if(card)bowPaidCards.add(card.uid)}
   damage=worldTreeBow1061.damage(damage,bow);
   livingArrowUsed1061=true;
  }
  const oil=attack.goblinbaneOil1061;
  if(oil!==undefined){
   const selected=goblinbaneOil1061.selection(trial,hero),payment=store.heroActionSpends?.[hero];
   const zones=oil?.cardUid?heroCardZones3310(trial,hero):null;
   const card=zones&&[...zones.hand,...zones.discard].find(row=>row.id===oil.cardId&&row.uid===oil.cardUid);
   const basic=!oil?.cardId&&!oil?.cardUid&&(!attack.equipmentCard1061||['BASIC','BASIC-EQ'].includes(attack.equipmentCard1061));
   const plan=goblinbaneOil1061.attack(trial,hero,{enemy:q.enemy,tileKey:q.tileKey,card,basic});
   if(!selected||!plan||!isDeepStrictEqual(oil,plan)||attack.isAttack!==true||attack.attackerId!==hero||
      attack.grant||attack.equipmentRider1061||!basic&&attack.equipmentCard1061!==card?.id||
      payment?.activation!==enemyGrantActivation1074(trial,hero)||payment.goblinbaneOilPaid1061?.id!==selected.id||
      Number(payment.goblinbaneOilPaid1061.amount)<(basic?1:Math.max(1,Number(card?.cost)||0))||
      !goblinbaneOil1061.spend(trial,hero,selected.id))return {error:'Goblinbane Oil requires its carried copy and this paid Weapon Attack against a Goblin.'};
   delete payment.goblinbaneOilPaid1061;
   damage+=2;
   (trial.adventureLog??=[]).unshift(goblinbaneOil1061.message);
   goblinbaneOilSpent1061=true;
  }
  const ignored=piercing?.ignored||0;
  const rowan=prepareRowanQuarryAttack1061(trial,q,attack,hero,incoming,!!(mastersHuntPlan&&attack.mastersHunt1061),ignored);
  if(rowan?.error)return rowan;
  const attackBonus=Number(quiver!==undefined)+Number(precise!==undefined)+Number(roundBonus!==undefined)+channelBonus;
  if(rowan){
   damage+=Math.max(rowan.minimum,rowan.withoutBonus+rowan.adjustment+attackBonus+ignored)-Math.max(rowan.minimum,rowan.withoutBonus+attackBonus);
  }else if(ignored){
   const {minimum,withoutBonus}=piercing;
   damage+=Math.max(minimum,withoutBonus+attackBonus+ignored)-Math.max(minimum,withoutBonus+attackBonus);
  }
  if(attack.isAttack)heroAttackValue1074.recordDeepQuiverAttack(trial,attack.attackerId,{eventId,weaponId:quiver?.weaponId??null});
  const kindledFocus=kindledFocusClaim1061(trial,attack,hero,cmd.id);
  if(kindledFocus===false)return {error:'Kindled Focus requires the owner’s exact Fire Hero card.'};
  const hitKey=JSON.stringify([attack.attackerId,id]);
  const equipmentRider=attack.equipmentRider1061===true&&resolvedHits.has(hitKey);
  const etching=prepareEtchedWeaponAttack1061(trial,q,attack,hero,etchedPaidCards,etchedHits,finale);
  if(etching?.error)return etching;
  if(etching){
   if(attack.etchedWeapon1061.parallelCast)vaelisParallelCasts.set(attack.etchedWeapon1061.cardUid,attack.etchedWeapon1061.parallelCast);
   log('Runic Weapon Etching: +1 damage from this Weapon Attack.');
  }
  const dragonfire=attack.dragonfireEmber1061===true,emberHero=attack.attackerId,emberPayment=store.heroActionSpends?.[emberHero];
  const paidEmber=emberPayment?.activation===enemyGrantActivation1074(trial,emberHero)&&emberPayment.dragonfirePaid1061>0;
  const freeSpell=timeStopCard||realityCard;
  const authorizedAlternate=emberHero===hero&&(paidFinaleStrike||freeSpell&&freeSpell.id===attack.equipmentCard1061||
   etching&&attack.etchedWeapon1061?.cardUid&&etchedPaidCards.has(attack.etchedWeapon1061.cardUid));
  if(dragonfire&&(attack.isAttack!==true||attack.equipmentRider1061||!enemyWorld1074.dragonfireAvailable(trial,emberHero)||
     !attack.grant&&(emberHero!==hero||trial.roomAuthority3300?.turnHero!==emberHero||!paidEmber&&!authorizedAlternate)))
   return {error:'Dragonfire Ember needs the carried relic and a successful paid or granted Attack this Round.'};
  const curseClaim=attack.wandCurseHex1061;
  const curseActor=attack.attackerKind==='hero'&&!attack.equipmentRider1061&&(attack.attackerId===hero||attack.grant);
  const chooseWandCurseHex=curseActor?()=>curseClaim?.stat:undefined;
  let weaponAttack=attack.weaponAttack===true;
  if(weaponAttack&&statusRules33627.wearWeapon(trial,attack.attackerId,'EQ006')){
   weaponAttack=verifyPaidSwordAttack1074(trial,attack,hero,q,store.heroActionSpends?.[attack.attackerId]);
   if(!weaponAttack)return {error:'Ignite needs the equipped Flaming Longsword and its current paid Weapon Attack.'};
  }
  if(attack.dragonStrike1061!==undefined){
   const current=enemyWorld1074.dragonsteelEncounter(trial,hero,q.enemy);
   if(typeof attack.dragonStrike1061!=='string'||!current||attack.dragonStrike1061!==current||
      !verifyPaidSwordAttack1074(trial,attack,hero,q,store.heroActionSpends?.[hero],{
       weapon:'EQ008',paid:'dragonsteelPaid1061',allowGrant:false
      }))return {error:'Dragon Strike needs an unused Encounter and a paid Attack with the equipped Dragonsteel Longsword.'};
   enemyWorld1074.recordDragonStrike(trial,current);
   log('Dragonsteel Longsword — Dragon Strike: +3 Attack and ignore all Armor.');
  }
  const flamingLongswordRolls=attack.flamingLongswordRolls1061;
  if(flamingLongswordRolls!==undefined&&(!flamingLongswordRolls||typeof flamingLongswordRolls!=='object'||
     Array.isArray(flamingLongswordRolls)||Object.entries(flamingLongswordRolls).some(([kind,value])=>
      !['zeal','sanctified'].includes(kind)||!Number.isInteger(value)||value<1||value>6)))
   return {error:'Ignite needs its current harmful-Condition roll.'};
  const concussiveRolls=attack.concussiveRolls1061;
  if(concussiveRolls!==undefined&&(!concussiveRolls||typeof concussiveRolls!=='object'||Array.isArray(concussiveRolls)||
     Object.entries(concussiveRolls).some(([kind,value])=>!['zeal','sanctified'].includes(kind)||!Number.isInteger(value)||value<1||value>6)))
   return {error:'Concussive Strike needs its current harmful-Condition roll.'};
  const deepWoundsRolls=attack.deepWoundsRolls1061;
  if(deepWoundsRolls!==undefined&&(!deepWoundsRolls||typeof deepWoundsRolls!=='object'||Array.isArray(deepWoundsRolls)||
     Object.entries(deepWoundsRolls).some(([kind,value])=>!['zeal','sanctified'].includes(kind)||!Number.isInteger(value)||value<1||value>6)))
   return {error:'Deep Wounds needs its current harmful-Condition roll.'};
  const stormcleaverRolls=attack.stormcleaverRolls1061;
  if(stormcleaverRolls!==undefined&&(!stormcleaverRolls||typeof stormcleaverRolls!=='object'||Array.isArray(stormcleaverRolls)||
     Object.entries(stormcleaverRolls).some(([enemyId,rolls])=>!map.has(enemyId)||!rolls||typeof rolls!=='object'||Array.isArray(rolls)||
      Object.entries(rolls).some(([kind,roll])=>!['zeal','sanctified'].includes(kind)||!Number.isInteger(roll)||roll<1||roll>6))))
   return {error:'Thunder Crash needs the current harmful-Condition rolls for its Enemies.'};
  const usedStormcleaverRolls={};
  const stormcleaverOptions={stormcleaverRolls1061:stormcleaverRolls,
   recordStormcleaverRoll1061:(enemyId,kind,roll)=>{(usedStormcleaverRolls[enemyId]??={})[kind]=roll}};
  const bloodletterDamage=(attack.attackerKind==null||attack.attackerKind==='hero')&&enemyWorld1074.bloodletterAxe(trial,attack.attackerId);
  const usedConcussiveRolls={},usedDeepWoundsRolls={};
  let missingIgniteRoll=false;
  let consecratingCard;
  if(attack.consecrationClaim33627!==undefined){
   consecratingCard=verifyConsecratingAttack33627(trial,attack,hero,q,store.heroActionSpends?.[hero]);
   if(!consecratingCard)return {error:'Consecrating the Location requires Elara’s current paid Attack card and its legal target.'};
  }
  const rotCloudEvent=rotCloudChoice&&attack.isAttack===true&&attack.attackerKind==='hero'&&
   attack.attackerId===hero&&enemyWorld1074.enemyId(q.enemy)==='E069';
  const rotCloudDeltas={};
  const recordHeroDamage=rotCloudEvent?(game,source,target,before,after,effect)=>{
   if(source===q.enemy&&effect?.ability==='E069.RotCloud')rotCloudDeltas[target]=after-before;
   afterHeroDamage(game,source,target,before,after);
  }:afterHeroDamage;
  const hp=Number(q.enemy.hp),result=withEnemyRules1074(trial,()=>enemyWorld1074.damageEnemy(trial,q.enemy,damage,
   {attackerId:attack.attackerId||null,attackerKind:attack.attackerKind,isAttack:!!attack.isAttack,weaponAttack,ranged:!!attack.ranged,melee:!!attack.melee,
    ...(overloadedReactor?{equipmentCard1061:'H010-008'}:{}),
    ...(ballista?{weaponId:'EQ058'}:heavyCrossbowAttack?{weaponId:'EQ054'}:hexwoodBasic?{weaponId:'EQ123'}:{}),
    damageType:ballista?'Force':String(attack.damageType||''),equipmentRider1061:equipmentRider,etchedWeapon1061:etching,recklessAssault1061:reckless,
    encounterPiercing1061:piercing,...(kindledFocus?{kindledFocus1061:kindledFocus}:{}),eventId},
   {afterHeroDamage:recordHeroDamage,equipmentAttackId,trophyHunter:true,...stormcleaverOptions,
    wargHunterAttackId:paidFinaleStrike?healingSummons33627.perfectFinaleAttackFrame(finale.id):frameId?equipmentAttackId:eventId,
    dragonfireAttack:dragonfire,maulAttack:maulClaim!==undefined,chooseWandCurseHex,flamingLongswordRolls,log,consecrationCard33627:consecratingCard?.card.id,
    ...(rotCloudEvent?
     {holdTheLineDamage:(effect,context)=>context.rotCloudDefeat?.attacker===hero&&context.rotCloudDefeat.eventId===eventId?
      rotCloudChoice(trial,effect,context):null}:{}),
    concussiveStrike:attack.attackerId===hero||!!attack.grant,sunderingBlow:attack.attackerId===hero||!!attack.grant,concussiveRolls1061:concussiveRolls,
    deepWounds:bloodletterDamage,deepWoundsRolls1061:deepWoundsRolls,
    recordConcussiveRoll1061:(kind,value)=>{usedConcussiveRolls[kind]=value},
    recordDeepWoundsRoll1061:(kind,value)=>{usedDeepWoundsRolls[kind]=value},
    recordFlamingLongswordRolls:kind=>{if(flamingLongswordRolls?.[kind]===undefined)missingIgniteRoll=true}}));
  if(result.error===enemyWorld1074.wargHunterSlowReload)return {error:result.error};
  if(ev===missile?.secondary)arcaneMissile1061={...missile.claim,secondaryEnemyId:id,damage:result.damage,killed:q.enemy.hp===0};
  if(ev===missile?.primary||ev===missile?.secondary){
   if(q.enemy.hp===0&&!q.enemy._killOwner32521&&!q.enemy.noXp1074&&!q.enemy.noLoot1074){
    q.enemy._killOwner32521=q.enemy._heroKillCredited32519=hero;
    const kills=trial.heroKills3259??={};
    kills[hero]=Number(kills[hero]||0)+1;
   }
  }
  if(missingIgniteRoll)return {error:'Ignite needs its current harmful-Condition roll.'};
  if(!isDeepStrictEqual(concussiveRolls??{},usedConcussiveRolls))return {error:'Concussive Strike needs its current harmful-Condition roll.'};
  if(!isDeepStrictEqual(deepWoundsRolls??{},usedDeepWoundsRolls))return {error:'Deep Wounds needs its current harmful-Condition roll.'};
  if(bloodletterDamage){
   // The damage receipt owns Deep Wounds. Independent status events still replay on their own.
   if(!handledStatuses.has(id))handledStatuses.set(id,new Set());
   handledStatuses.get(id).add('Bleeding');
   if(result.deepWounds)deepWoundsZeal.delete(id);
  }
  if(attack.attackerId&&attack.attackerKind!=='enemy'&&attack.attackerKind!=='environment')
   tridentOfTheTides1061.record(trial,attack.attackerId,q.enemy,{eventId,hpBefore:hp});
  if(result.concussiveStrike){
   if(result.concussiveStrike.applied)concussiveZeal.delete(id);
   if(!handledStatuses.has(id))handledStatuses.set(id,new Set());
   handledStatuses.get(id).add('Staggered');
   if(!result.concussiveStrike.applied&&changes.some(c=>String(c.enemyId)===id&&(c.addConditions||[]).some(n=>statusRules33627.name(n)==='Staggered')))
    return {error:'Concussive Strike did not apply Staggered.'};
  }
  if(result.consecrated)consecratedChanged33627=true;
  if(Object.hasOwn(result.flamingLongsword||{},'ignite')){
   if(result.flamingLongsword.ignite)igniteZeal.delete(id);
   if(!handledStatuses.has(id))handledStatuses.set(id,new Set());
   handledStatuses.get(id).add('Burning');
   if(!result.flamingLongsword.ignite&&changes.some(c=>String(c.enemyId)===id&&(c.addConditions||[]).some(n=>statusRules33627.name(n)==='Burning')))
    return {error:'Ignite was resisted and cannot add Burning.'};
  }
  if(dragonfire&&!result.dragonfire)return {error:'Dragonfire Ember requires at least 1 actual Attack damage and a surviving target.'};
  if(result.dragonfire&&!attack.grant&&paidEmber)emberPayment.dragonfirePaid1061--;
  if(result.curseHex?.error||!isDeepStrictEqual(result.curseHex,curseClaim)){
   return {error:'Wand of Curses requires the exact first damaged Enemy and its chosen Hex.'};
  }
  if(attack.isAttack&&damage>0&&!attack.equipmentRider1061)resolvedHits.add(hitKey);
  if(result.damage!==afterDamage)return {error:'Enemy damage no longer matches its printed defenses. Refresh the combat result.'};
  const printedStatus=attack.equipmentCard1061==='H004-006'&&!meteorShard?.arcane?null:
   statusRules33627.printedAttackStatus(attack.equipmentCard1061);
  if(printedStatus&&attack.isAttack===true&&attack.attackerId===hero&&attack.equipmentCardUid1061&&
     !attack.equipmentRider1061&&result.damage>0&&q.enemy.hp>0){
   const zones=heroCardZones3310(trial,hero);
   const card=[...zones.hand,...zones.discard].find(row=>row.id===attack.equipmentCard1061&&row.uid===attack.equipmentCardUid1061);
   if(card){
    if(statusEvents.some(event=>event.enemyId===id&&statusRules33627.name(event.status)===printedStatus)){
     if(!printedStatusHits.has(id))printedStatusHits.set(id,new Map());
     printedStatusHits.get(id).set(printedStatus,card.id);
    }else{
     const ctx=enemyWorld1074.context(trial,q.enemy,{statusHarmful:true});
     const permit=enemyWorld1074.A.statusApplication(ctx,ctx.enemy,printedStatus);
     const application=permit.allowed&&statusRules33627.application(q.enemy,printedStatus);
     if(application?.allowed){
      const wasPresent=statusRules33627.has(q.enemy,printedStatus);
      if(!wasPresent)(q.enemy.conditions??=[]).push(printedStatus);
      statusRules33627.recordPrintedAttackStatus(q.enemy,card.id,{round:g.round,wasPresent});
     }
     if(!handledStatuses.has(id))handledStatuses.set(id,new Set());
     handledStatuses.get(id).add(printedStatus);
    }
   }
  }
  const arcDamage=result.primaryDamage??result.damage;
  if((attack.arcLightningTarget1061!==undefined||
     enemyWorld1074.arcLightningTargets(trial,q.tileKey,q.enemy,attack,arcDamage).length)&&
     !arcLightningAttackSource1061(trial,attack,q.tileKey))return {error:
      statusRules33627.wearWeapon(trial,attack.attackerId,'EQ018')?'Chain Lightning needs the wearer’s actual damage source.':
       'Arc Lightning needs the actual Lightning Attack source.'};
  const arc=withEnemyRules1074(trial,()=>enemyWorld1074.resolveArcLightning(trial,q.tileKey,q.enemy,attack,
   arcDamage,attack.arcLightningTarget1061,{log,afterHeroDamage,...stormcleaverOptions}));
  if(arc?.error)return arc;
  if(!isDeepStrictEqual(stormcleaverRolls??{},usedStormcleaverRolls))
   return {error:'Thunder Crash needs the current harmful-Condition rolls for its Enemies.'};
  for(const crash of [result.thunderCrash,arc?.thunderCrash]){
   if(!crash)continue;
   arcLightningChanged1061=true;
   for(const {enemyId,applied:staggered} of crash.targets){
    if(!staggered&&changes.some(change=>String(change.enemyId)===enemyId&&(change.addConditions||[]).some(n=>statusRules33627.name(n)==='Staggered')))
     return {error:'The Enemy resisted Thunder Crash.'};
    covered.add(enemyId);
    if(!handledStatuses.has(enemyId))handledStatuses.set(enemyId,new Set());
    handledStatuses.get(enemyId).add('Staggered');
   }
  }
  if(arc){
   arcLightningChanged1061=true;
   damaged.add(arc.enemyId);covered.add(arc.enemyId);
   applied.push({enemyId:arc.enemyId,hpBefore:arc.hpBefore,hpAfter:arc.hpAfter,
    tileBefore:arc.tileKey,tileAfter:arc.tileKey,removed:arc.defeated});
  }

  if(consecratingCard){
   const {zones,index}=consecratingCard;
   zones.discard.push(zones.hand.splice(index,1)[0]);
   writeHeroCardZones3310(trial,hero,zones);
   consecratingCardPlayed33627=true;
  }
  if(bolt){
   const splash=withEnemyRules1074(trial,()=>heroAttackValue1074.resolveExplosiveBolt(trial,hero,bolt,q.enemy,(enemy,n,fire)=>{
    const before=Number(enemy.hp),result=enemyWorld1074.damageEnemy(trial,enemy,n,fire,{afterHeroDamage,equipmentAttackId,trophyHunter:true});
    const secondaryId=enemy.roomEnemyId3301;
    damaged.add(secondaryId);covered.add(secondaryId);
    applied.push({enemyId:secondaryId,hpBefore:before,hpAfter:Number(enemy.hp),tileBefore:bolt.tileKey,tileAfter:bolt.tileKey,removed:result.defeated});
    log(`Explosive Bolt: ${enemy.name} suffers ${result.damage} Fire Damage.`);
   }));
   if(!splash)return {error:'The Explosive Crossbow is no longer loaded.'};
   log('Explosive Crossbow needs a Reload before firing again.');
  }
  if(mastersHuntPlan)mastersHunt1061.witness(mastersHuntPlan,eventIndex,q,result);
  const cardOrigin=attack.etchedCardOrigin1061;
  const actualCardOrigin=attack.isAttack===true&&!attack.equipmentRider1061&&cardOrigin?.id===attack.equipmentCard1061&&
   ['H005-006','H008-006'].includes(cardOrigin?.id)&&typeof cardOrigin?.uid==='string'?cardOrigin:null;
  if(etching||actualCardOrigin)etchedHits.set(eventId,{hero:attack.attackerId,enemyId:id,tileKey:q.tileKey,
   instanceId:etching?.instanceId,cardOrigin:actualCardOrigin,damage:result.damage,defeated:result.defeated});
  if(rowan){
   const settled=healingSummons33627.settleRowanAttack(trial,rowan,{eventId,defeated:result.defeated},
    {random:()=>crypto.randomInt(0,0x100000000)/0x100000000,log});
   if(settled?.changed||rowan.cardPlayed)rowanArrow1061={...settled,cardPlayed:rowan.cardPlayed};
  }
  if(attack.isAttack===true&&!attack.equipmentRider1061&&C1058.volcanicVent(trial,attack.attackerId)){
   const frame=typeof attack.lavaAttack1061==='string'&&attack.lavaAttack1061.length<=200?attack.lavaAttack1061:null;
   lavaAttacks.push({hero:attack.attackerId,id:frame||cmd.id});
  }
  const defeat=attack.aldricDefeat1061;
  if(defeat&&hero==='Aldric'&&attack.isAttack===true&&attack.attackerId===hero&&hp>0&&q.enemy.hp===0&&
     !q.enemy._killOwner32521&&!q.enemy.noXp1074&&!q.enemy.noLoot1074&&
     aldricDefeatCards1061.has(defeat.cardId)&&aldricDefeatId1061.test(String(defeat.resolutionId||''))&&
     q.tileKey===enemyWorld1074.key(statusRules33627.position(trial,hero))){
   const cards=heroCardZones3310(trial,hero);
   if([...cards.hand,...cards.discard].some(card=>card.uid===defeat.cardUid&&card.id===defeat.cardId)){
    q.enemy._killOwner32521=q.enemy._heroKillCredited32519=hero;
    settleAldricDefeat1061(trial,defeat.resolutionId,{enemyId:id,cardUid:defeat.cardUid,commandId:cmd.id});
   }
  }
  if(attack.isAttack===true){
   statusRules33627.takeOpeningCut(trial,attack.attackerId);
   if(trial.timeStop32525?.attackBonus?.[attack.attackerId])trial.timeStop32525.attackBonus[attack.attackerId]=false;
  }
  if(attack.titanBasic1061===true){
   const paid=store.heroActionSpends?.Garruk;
   if(hero!=='Garruk'||attack.attackerId!==hero||attack.isAttack!==true||attack.equipmentRider1061||
      attack.equipmentCard1061||attack.grant||titanOffer||!garrukTitan1061.active(trial)||g.roomAuthority3300?.turnHero!==hero||
      String(cmd.weaponAttack33621?.enemyId||'')!==id||
      paid?.activation!==enemyGrantActivation1074(trial,hero)||!(paid.titanBasicPaid1061>0))
    return {error:'Titan Unbound requires one current paid Basic Attack by Garruk.'};
   paid.titanBasicPaid1061--;
   titanOffer=garrukTitan1061.offer(trial,hero,{eventId,enemyId:id},{turnHero:hero});
  }
  if(hero==='Malachar'&&attack.attackerId===hero&&attack.isAttack===true&&!attack.equipmentRider1061){
   resolvedVolatileAttack1061||=volatileReinforcedActive1061(trial,hero);
   if(statusRules33627.armorDefenseReady1061(trial,hero,'EQ083')&&
      heroCardZones3310(trial,hero).hand.some(card=>card.id===attack.equipmentCard1061&&statusRules33627.arcaneOverloadEligible1061(card)))
    overloadAttackCardId1061=attack.equipmentCard1061;
  }
  if(!furyResult&&incoming>0&&verifyRelentlessFuryAttack1061(trial,cmd,attack,q,hero,furyPaidCards)&&result.defeated){
   furyResult=garrukFury1061.noteDefeat(trial,hero,{eventId,enemyId:id,hpBefore:hp,hpAfter:Number(q.enemy.hp)});
  }
  if(attack.isAttack===true&&incoming>0){
   const h=attack.attackerId,payment=store.heroActionSpends?.[h];
   if(attack.grant||payment?.activation===enemyGrantActivation1074(trial,h)&&Number(payment.heavySwingAttackPaid1061||0)>0){
    verifiedAttackers.add(h);
    if(result.damage>0)verifiedAttackDamage.push({hero:h,enemyId:id,damage:result.damage,hp:Number(q.enemy.hp)});
   }
  }
  if(attack.grant?.cardId===coordinatedStrike1061.cardId){
   statusRules33627.breakConcealment(statusRules33627.body(trial,attack.attackerId));
   coordinatedStrike1061.finishAttack(trial,q.enemy,result.damage);
  }else if(attack.grant?.cardId===heroicCharge1061.cardId){
   statusRules33627.breakConcealment(statusRules33627.body(trial,attack.attackerId));
   heroicCharge1061.finishAttack(trial);
  }
  store.damageEventIds.push(eventId);store.damageEventIds=store.damageEventIds.slice(-2000);
  const heroDeltas=Object.fromEntries(party3300(trial).map(h=>[h,heroHpRead3303(trial,h)-heroHp[h]-(rotCloudDeltas[h]||0)]).filter(([,v])=>v!==0));if(Object.keys(heroDeltas).length)store.damageCredits[eventId]={commandId:cmd.id,actor:hero,round:g.round,deltas:heroDeltas,consumed:{}};
  if(bow)withEnemyRules1074(trial,()=>worldTreeBow1061.settle(trial,hero,bow,{tileKey:q.tileKey,enemy:q.enemy,eventId,log,random:()=>crypto.randomInt(0,6)/6}));
  if(divineEncounter&&hp>0&&Number(q.enemy.hp)===0){
   const amount=withEnemyRules1074(trial,()=>healingSummons33627.divineResolve(trial,divineHero,q.enemy,{encounter:divineEncounter,actor:hero,commandId:cmd.id,random:Math.random}));
   if(amount)divineResolve.push({hero:divineHero,enemyId:id,amount});
  }
  if(shieldCharge){
   const {charge,zones,card}=shieldCharge;
   charge.attackEventId=eventId;
   if(result.damage>0&&Number(q.enemy.hp)>0){charge.enemyId=id;charge.fromKey=q.tileKey}
   writeHeroCardZones3310(trial,hero,{...zones,hand:zones.hand.filter(row=>row.uid!==card.uid),discard:[...zones.discard,card]});
   verifiedAttackers.add(hero);
   shieldChargePlayed=true;
  }
  applied.push({enemyId:id,hpBefore:hp,hpAfter:Number(q.enemy.hp),tileBefore:q.tileKey,tileAfter:enemyMap3301(trial).get(id)?.tileKey||q.tileKey,removed:Number(q.enemy.hp)<=0});
 }
 if(duelistTempo){
  if(duelistTempo.selected.size!==duelistTempo.hits.length)return {error:duelistTempoError1061};
  const zones=heroCardZones3310(trial,hero),uid=duelistTempo.card.uid;
  writeHeroCardZones3310(trial,hero,{...zones,hand:zones.hand.filter(card=>card.uid!==uid),discard:[...zones.discard,duelistTempo.card]});
  delete store.heroActionSpends[hero].flashingTempoPaid1061;
  verifiedAttackers.add(hero);
 }
 if(twinBlades){
  if(nextTwinBladesTarget1061(trial,twinBlades)&&!enemyWorld1074.wargHunterAttackBlocked(trial,hero)&&
     !heroAttackValue1074.twinBladesWeaponError(trial,hero))
   return {error:twinBladesError1061};
  const zones=heroCardZones3310(trial,hero),uid=twinBlades.card.uid;
  writeHeroCardZones3310(trial,hero,{...zones,hand:zones.hand.filter(card=>card.uid!==uid),discard:[...zones.discard,twinBlades.card]});
  delete store.heroActionSpends[hero].twinBladesPaid1061;
  verifiedAttackers.add(hero);
 }
 if(igniteZeal.size)return {error:'Zeal needs an Ignite that actually applied Burning.'};
 if(concussiveZeal.size)return {error:'Zeal needs a Concussive Strike that actually applied Staggered.'};
 if(deepWoundsZeal.size)return {error:'Zeal needs a Deep Wounds hit that actually applied Bleeding.'};
 if(overloadedReactor&&nextOverloadedReactorTarget1061(trial,overloadedReactor))return {error:overloadedReactorError1061};
 const predicted=enemyMap3301(trial);
 if(overloadedReactor&&changes.some(change=>Array.isArray(change?.addConditions)&&
    change.addConditions.some(status=>statusRules33627.name(status)==='Burning')&&
    !statusRules33627.has(predicted.get(change.enemyId)?.enemy,'Burning')))
  return {error:'Overloaded Reactor’s damage bonus requires an existing Burning condition.'};
 const reactorSunhammer=overloadedReactor&&enemyWorld1074.sunhammerWielder(g,{attackerId:hero});
 if((reactorSunhammer||events.some(event=>event?.attack?.miraArcCannon1061))&&changes.some(change=>
    Array.isArray(change?.removeConditions)&&change.removeConditions.some(status=>statusRules33627.name(status)==='Guarded')&&
    statusRules33627.has(predicted.get(change.enemyId)?.enemy,'Guarded')))
  return {error:'Radiant Impact only removes Guarded on the first Enemy Mira damages this Round.'};
 for(const id of damaged){const expected=Number(predicted.get(id)?.enemy.hp||0)-Number(beforeHp.get(id)||0),rows=changes.filter(c=>String(c?.enemyId||'')===id),delta=rows.reduce((n,c)=>n+Number(c.hpDelta||0),0);
  const verifiedRemoval=Number(predicted.get(id)?.enemy.hp||0)===0&&rows.some(c=>c.remove===true)&&rows.every(c=>!Object.prototype.hasOwnProperty.call(c,'hpDelta'));
  if(rows.some(c=>c.remove&&Number(predicted.get(id)?.enemy.hp)>0)||rows.length&&delta!==expected&&!verifiedRemoval)return {error:'Enemy Health changes must match the verified damage receipts.'};
 }
 for(const c of changes){if(!c.toTileKey||!covered.has(String(c.enemyId)))continue;const q=predicted.get(String(c.enemyId));if(q&&c.toTileKey!==q.tileKey)return {error:'The Enemy Location must match its verified movement result.'}}
 // The browser predicts the original hit and its raw Hero retaliation receipt.
 // Static Reprisal and any healing are server effects after those inputs match.
 for(const {wearer,enemyId} of stormwovenReprisals){
  const target=enemyMap3301(trial).get(enemyId),enemy=target?.enemy;
  if(!(Number(enemy?.hp)>0))continue;
  const encounter=divineResolveCombatEncounter1061(trial,enemy);
  const sparkEvent=cmd.id+':stormwoven:'+enemyId+':'+wearer;
  const result=withEnemyRules1074(trial,()=>enemyWorld1074.damageEnemy(trial,enemy,1,
   {attackerId:wearer,attackerKind:'hero',isAttack:false,weaponAttack:false,damageType:'Lightning',eventId:sparkEvent},{log,trophyHunter:true}));
  log(`Stormwoven Mail — Static Reprisal: ${wearer} deals ${result.damage} Lightning damage to ${enemy.name}.`);
  damaged.add(enemyId);covered.add(enemyId);
  const arc=withEnemyRules1074(trial,()=>enemyWorld1074.stormwovenArcLightning(
   trial,target.tileKey,enemy,wearer,result.damage,sparkEvent,{log}));
  if(arc){
   arcLightningChanged1061=true;
   if(!arc.offer){
    damaged.add(arc.enemyId);covered.add(arc.enemyId);
    applied.push({enemyId:arc.enemyId,hpBefore:arc.hpBefore,hpAfter:arc.hpAfter,
     tileBefore:arc.tileKey,tileAfter:arc.tileKey,removed:arc.defeated});
    if(arc.defeated)reprisalDefeats.set(arc.enemyId,wearer);
   }
  }
  if(!result.defeated)continue;
  reprisalDefeats.set(enemyId,wearer);
  if(enemy.noXp1074||enemy.noLoot1074||enemy._killOwner32521)continue;
  enemy._killOwner32521=enemy._heroKillCredited32519=wearer;
  const kills=trial.heroKills3259??={};
  kills[wearer]=Number(kills[wearer]||0)+1;
  log(`${wearer} defeated ${enemy.name} with Stormwoven Mail — Static Reprisal.`);
  const amount=withEnemyRules1074(trial,()=>healingSummons33627.divineResolve(trial,wearer,enemy,{encounter,actor:wearer,commandId:cmd.id,random:Math.random,log}));
  if(amount)divineResolve.push({hero:wearer,enemyId,amount});
 }
 if(mastersHuntPlan){
  mastersHuntResult=mastersHunt1061.settle(trial,mastersHuntPlan,(game,h,count)=>healingSummons33627.draw(game,h,count,{log}));
  if(!mastersHuntResult)return {error:'Master’s Hunt no longer has the committed cards.'};
  verifiedAttackers.add(hero);
 }
 if(initializeVaelis&&etchedPaidCards.size){
  const zones=heroCardZones3310(trial,hero);
  // Resolve the physical hand copy before the last Action can end the Hero's turn.
  const cards=zones.hand.filter(card=>etchedPaidCards.has(card.uid)&&runicRealityEligibleCard1061(card));
  for(const card of cards)recordRunicVaelisSpell1061(trial,hero,card,{parallel:vaelisParallelCasts.get(card.uid)});
  const ordinary=cards.filter(card=>card.uid!==timeStopCard?.uid);
  if(ordinary.length){
   const used=new Set(ordinary.map(card=>card.uid));
   writeHeroCardZones3310(trial,hero,{...zones,hand:zones.hand.filter(card=>!used.has(card.uid)),discard:[...zones.discard,...ordinary]});
   vaelisCardsPlayed=true;
  }
  for(const card of cards)grantRunicEcho1061(trial,hero,card);
 }
 if(realityCard){
  if(!useRunicRealityEcho1061(trial,hero,realityCard))return {error:'This Spell echo was already used.'};
  vaelisCardsPlayed=true;
 }
 if(timeStopCard){
  if(!settleRunicTimeStopCard1061(trial,hero,timeStopCard))return {error:'The additional Time Stop card is no longer held.'};
  verifiedAttackers.add(hero);
 }
 if(arcaneMissile1061){
  const zones=heroCardZones3310(trial,hero),card=zones.hand.find(row=>row.uid===missile.card.uid);
  if(!card)return {error:'Vaelis no longer holds this Arcane Missile.'};
  writeHeroCardZones3310(trial,hero,{...zones,hand:zones.hand.filter(row=>row!==card),discard:[...zones.discard,card]});
  recordRunicVaelisSpell1061(trial,hero,card);
  const caster=statusRules33627.body(trial,hero);
  if(caster.playedSpellRound!==trial.round&&store.runicSpellweaver1061?.round!==trial.round)
   store.runicSpellweaver1061={cardId:card.id,cardUid:card.uid,round:trial.round,attack:true};
  caster.playedSpellRound=trial.round;
  grantRunicEcho1061(trial,hero,card);
  vaelisCardsPlayed=true;
 }
 if(corpseExplosion&&!finishCorpseExplosion1061(trial,hero,corpseExplosion))
  return {error:'Mordren no longer holds this Corpse Explosion.'};
 const after=enemyMap3301(trial);
 const clean=changes.map(c=>{
  const id=String(c?.enemyId||'');if(!covered.has(id))return c;
  const trap=trapMoves.has(id),handled=handledStatuses.get(id),next={...c,toTileKey:''};
  if(damaged.has(id)){next.hpDelta=0;next.remove=Number(after.get(id)?.enemy.hp)<=0}
  if((trap||handled)&&Array.isArray(c.addConditions))next.addConditions=c.addConditions.filter(n=>{const name=statusRules33627.name(n);return !(trap&&name==='Rooted'||handled?.has(name))});
  if(trap&&Array.isArray(c.removeConditions))next.removeConditions=c.removeConditions.filter(n=>!['Ward','Unstoppable'].includes(statusRules33627.name(n)));
  return next;
 });
 for(const id of covered)if(!clean.some(c=>String(c?.enemyId||'')===id))clean.push({enemyId:id,hpDelta:0,remove:Number(after.get(id)?.enemy.hp)<=0});
 return {changed:true,trial,changes:clean,applied,covered,verifiedAttackers,verifiedAttackDamage,lavaAttacks,arcLightningChanged1061,entryLootChanged1061,whetstoneChanged1061,fletchingSpent1061,
  livingArrowUsed1061,goblinbaneOilSpent1061,divineResolve,rowanArrow1061,mastersHuntResult,titanOffer,furyResult,arcaneMissile1061,corpseExplosion,
  militiaSpearChanged:!isDeepStrictEqual(g[enemyWorld1074.militiaSpearField],trial[enemyWorld1074.militiaSpearField]),
  encounterPiercingChanged:!isDeepStrictEqual(g.enemyRules1074?.receipts?.encounterPiercing1061,store.receipts?.encounterPiercing1061),
  concussiveChanged:!isDeepStrictEqual(g[enemyWorld1074.steelWarhammerField],trial[enemyWorld1074.steelWarhammerField]),
  sunderingChanged:!isDeepStrictEqual(g[enemyWorld1074.steelBattleAxeField],trial[enemyWorld1074.steelBattleAxeField]),
  trophyHunterAwarded:!isDeepStrictEqual(g[enemyWorld1074.trophyHunterField],trial[enemyWorld1074.trophyHunterField]),
  wargHunterChanged:!isDeepStrictEqual(g.enemyRules1074?.receipts?.wargHunter1061,trial.enemyRules1074?.receipts?.wargHunter1061),timeStopSpent:!!timeStopCard,vaelisCardsPlayed,reprisalDefeats,resolvedVolatileAttack1061,overloadAttackCardId1061,consecratedChanged33627,consecratingCardPlayed33627,shieldChargePlayed,twinBladesPlayed:!!twinBlades,duelistTempoPlayed:duelistTempo&&(duelistTempo.card.name||"The Tempo Attack"),stormwovenChanged1061:stormwovenReprisals.length>0};
}
function prepareEnemyHero1074(g,cmd,actor){
 const events=cmd.enemyDamageEvents1074||[];if(!Array.isArray(events)||events.length>80)return {error:'Invalid Enemy retaliation receipts.'};
 let base=g,changes=Array.isArray(cmd.changes)?clone3301(cmd.changes):[],creditsChanged=false;
 if(events.length){const err=enemyProofSource1074(cmd);if(err)return {error:err};base=clone3301(g);const store=enemyStore1074(base),totals={};
  for(const e of events){const h=String(e?.hero||''),credit=store.damageCredits?.[String(e?.eventId||'')];if(!credit||credit.actor!==actor||credit.consumed?.[h]||credit.deltas?.[h]!==e.hpDelta||!Number.isSafeInteger(e.hpDelta))return {error:'The Enemy retaliation receipt is missing, changed, or already committed.'};
   (credit.consumed??={})[h]=true;totals[h]=(totals[h]||0)+e.hpDelta;creditsChanged=true;
  }
  for(const [h,delta]of Object.entries(totals)){let row=changes.find(c=>c.hero===h&&Object.prototype.hasOwnProperty.call(c,'hpDelta'))||changes.find(c=>c.hero===h);if(!row){row={hero:h};changes.push(row)}const residual=Number(row.hpDelta||0)-delta;if(!Number.isFinite(residual)||Math.abs(residual)>99)return {error:'Remaining Hero Health change is out of bounds.'};row.hpDelta=residual}
 }
 const move=prepareEnemyMoves1074(base,{...cmd,changes},actor);if(move.error)return move;
 return {...move,changed:creditsChanged||move.changed,trial:move.trial||(creditsChanged?base:null),changes:move.changes||changes};
}
function prepareEnemyMoves1074(g,cmd,actor){
 const explicit=cmd.enemyMoves1074||[],changes=Array.isArray(cmd.changes)?clone3301(cmd.changes):[];
 if(!Array.isArray(explicit)||explicit.length>40)return {error:'Invalid Enemy movement receipts.'};
 const moving=changes.filter(c=>c?.to&&party3300(g).includes(c.hero)&&Number.isFinite(Number(c.to.x))&&Number.isFinite(Number(c.to.y))&&enemyWorld1074.key(statusRules33627.position(g,c.hero))!==Math.trunc(Number(c.to.x))+','+Math.trunc(Number(c.to.y)));
 if(!explicit.length&&!moving.length)return {changed:false,changes};
 if(explicit.length){const err=enemyProofSource1074(cmd);if(err)return {error:err}}
 const trial=clone3301(g),beforeSignature=enemyMoveSignature1074(trial),beforePositions=Object.fromEntries(party3300(trial).map(h=>[h,enemyWorld1074.key(statusRules33627.position(trial,h))])),deltas={},moved=new Set(),actionChangedHeroes=new Set();
 let tempestChanged=false,equipmentMoveChanged=false;
 const events=explicit.length?explicit:moving.map(c=>({hero:c.hero,fromKey:beforePositions[c.hero],toKey:Math.trunc(Number(c.to.x))+','+Math.trunc(Number(c.to.y)),forced:c.hero!==actor}));
 for(const ev of events){const h=String(ev?.hero||''),from=enemyWorld1074.key(statusRules33627.position(trial,h)),to=String(ev?.toKey||'');
  if(!party3300(trial).includes(h)||from!==ev.fromKey||!trial.tiles?.[to]||from===to||!/^-?\d+,-?\d+$/.test(to))return {error:'The Enemy entry receipt does not match the current Hero movement.'};
  if(ev.forced&&towerShield1061.protectsPush(trial,h,ev.forcedKind1061))return {error:'Tower Shield — Fortress prevents the Push.'};
  const ring=ev.moveGrant1061==='LT140',planned=ring||ev.moveGrant1061==='SD033';
  const shortcut=ring?searchShortcut1061.pathfinderPlan(trial,h,to):planned?searchShortcut1061.plan(trial,h,to):null;
  if(planned){
   const source=ring?'Ring of the Pathfinder':'Useful Shortcut';
   if(!shortcut||ev.forced||h!==actor||Number(ev.shortcutTerrain1061||0)!==shortcut.terrainCost)return {error:`This Move is not eligible for ${source}.`};
   const unit=statusRules33627.body(trial,h);
   if(Number(unit.actions||0)-Number(unit.attackOnlyActions||0)<shortcut.total)return {error:`${source} still requires its terrain and Enemy movement costs.`};
   if(shortcut.total){unit.actions-=shortcut.total;actionChangedHeroes.add(h);}
   if(shortcut.sureFooting)merchantTerrain33627.terrainFree(trial,h,trial.tiles[shortcut.from],true);
   unit.difficultPrepared=false;
  }
  const ordinary=!ev.forced&&(ev.ordinaryPaid1061===true||ev.heavySwingFree1061===true||planned);
  const route=trial.campaign?.currentQuest==='Q047'&&enemyWorld1074.M.movementCost(trial,h,from,to,enemyStore1074(trial).pieces);
  const special=['Teleport','Blink','Dimension Door'].includes(ev.specialMove1061)&&!ordinary;
  const cost=enemyWorld1074.moveCost(trial,h,to,{forced:!!ev.forced,forcedKind:ev.forcedKind1061,free:!!ev.free||!!shortcut,moveAction:ordinary,arrowsMove:!special});if(!cost.allowed)return {error:cost.error};
  const oasisTax=cost.markers?.oasisTax,oasisPayment=paidOasisMove1061(trial,h);
  if(oasisTax||ev.q071OasisTax||oasisPayment){
   const error='The Mirage or Heat route requires its exact connected Move and paid general Actions.';
   if(!explicit.length||ev.forced||!enemyWorld1074.openRevealedConnection(trial,from,to)||
      !oasisTax||!isDeepStrictEqual(ev.q071OasisTax,oasisTax))return {error};
   const required=cost.cost+Number(ev.free!==true);
   if(h===actor&&!shortcut&&required&&(!oasisPayment||oasisPayment.fromKey!==from||oasisPayment.toKey!==to||
      oasisPayment.amount<required||oasisPayment.ordinary!==(ev.ordinaryPaid1061===true)||oasisPayment.free!==(ev.free===true)||
      !isDeepStrictEqual(oasisPayment.quote,oasisTax)))return {error};
   if(oasisPayment)delete enemyStore1074(trial).heroActionSpends[h].oasisMovePayment1061;
  }
  if(cost.arrows||ev.arrowsMove1061){
   if(!explicit.length||!isDeepStrictEqual(ev.arrowsMove1061,cost.arrows)||!enemyWorld1074.openRevealedConnection(trial,from,to))
    return {error:'The first voluntary Move during Arrows of the Dead needs its exact encounter cost.'};
   if(cost.arrows.cost&&h===actor&&!shortcut){
    const paid=arrowsMovePayment1061(trial,h);
    if(!paid||paid.fromKey!==from||paid.toKey!==to||paid.ordinary!==(ev.ordinaryPaid1061===true)||
       paid.amount<cost.arrows.cost+Number(paid.ordinary)||!isDeepStrictEqual(paid.quote,cost.arrows))
     return {error:'Pay the extra Action for Arrows of the Dead before moving.'};
    delete enemyStore1074(trial).heroActionSpends[h].arrowsMovePayment1061;
   }
  }
  if(route?.choked){
   const error='A Choked route needs a legal connected Move and its paid general Actions.';
   if(!explicit.length||ev.forced||heroHpRead3303(trial,h)<=0||!enemyWorld1074.openRevealedConnection(trial,from,to))return {error};
   const required=cost.cost+Number(ev.ordinaryPaid1061===true);
   if(h===actor&&!shortcut&&required){
    const paid=paidQ047Move(trial,h);
    if(Number(paid?.q047ChokedMovePaid||0)<required)return {error};
    paid.q047ChokedMovePaid=0;
   }
  }else if(paidQ047Move(trial,h)&&h===actor&&ordinary){paidQ047Move(trial,h).q047ChokedMovePaid=0;}
  if(cost.tower&&!shortcut){
   const base=ev.ordinaryPaid1061===true?1:0;
   if(ev.towerCharge1061!==cost.tower)return {error:'Tower Shield — Bulky needs its first Move Action cost.'};
   const error=claimTowerMove1061(trial,h,actor,ev,base+cost.cost);if(error)return {error};
  }
  if(explicit.length&&(!Number.isSafeInteger(ev.surcharge)||ev.surcharge!==cost.cost))return {error:'The Enemy movement surcharge changed. Review this Move.'};
  const swingError=heavySwingMoveError1061(trial,h,actor,ev,cost.cost);if(swingError)return {error:swingError};
  if(ordinary){
   const count=1+(shortcut?.terrainCost||0),heavyError=statusRules33627.heavyMoveError(trial,h,count);
   if(heavyError)return {error:heavyError};
   towerShield1061.record(trial,h);
   statusRules33627.recordMoveActions(trial,h,count);
  }
  const markerKind={Q055:'Gale',Q059:'Crushed'}[trial.campaign?.currentQuest];
  const routeMarker=cost.markers?.reasons?.find(reason=>reason.kind===markerKind||reason.kind==='Heat'||
   reason.source==='Encounter Deck!I77:J77');
  if(routeMarker&&h===actor&&!ring){
   const unit=statusRules33627.body(trial,h),payment=enemyStore1074(trial).heroActionSpends?.[h];
   const general=Number(unit.actions||0)-Number(unit.attackOnlyActions||0),required=cost.cost+(ev.free?0:1);
   const prepaid=payment?.activation===enemyGrantActivation1074(trial,h)&&payment.spent-payment.claimed>=required;
   if(!explicit.length||general<0||general<required&&!prepaid)return {error:routeMarker.kind==='Crushed'?'Entering or leaving a Crushed Route requires 1 extra general Action.':
    routeMarker.kind==='Heat'?'Moving through a Heat Hazard requires its extra general Action.':'Leaving a Gale requires its extra general Action.'};
   if(general<required)payment.claimed+=required;
  }
  // The actor's TURN command accounts for its movement cost. A card can also
  // move an allied Hero whose Actions are absent from this actor's ledger;
  // charge that ally's verified Enemy surcharge on this same detached trial.
  if(h!==actor&&cost.cost){const b=statusRules33627.body(trial,h);if(Number(b.actions||0)-Number(b.attackOnlyActions||0)<cost.cost)return {error:h+' needs '+cost.cost+' general Action for this voluntary Move’s Enemy effects.'};b.actions-=cost.cost;actionChangedHeroes.add(h)}
  const hp=heroHpRead3303(trial,h),[x,y]=to.split(',').map(Number);
  const beforeEquipmentMove=statusRules33627.body(trial,h)?.statusActivation33627?.voluntaryMove1061;
  heroPosWrite3303(trial,h,x,y);withEnemyRules1074(trial,()=>enemyWorld1074.heroMoved(trial,h,from,{
   forced:!!ev.forced,arrowsMove:cost.arrows,scoutCompass:explicit.length>0,moveGrant1061:ev.moveGrant1061,
  }));
  equipmentMoveChanged||=beforeEquipmentMove!==statusRules33627.body(trial,h)?.statusActivation33627?.voluntaryMove1061;
  const delta=heroHpRead3303(trial,h)-hp;if(explicit.length&&ev.entryHpDelta!==delta)return {error:'Enemy entry damage changed. Resolve this Move against the current state.'};
  if(healingSummons33627.q060TempestEntry(trial,h,to,{random:()=>crypto.randomInt(0,6)/6}))tempestChanged=true;
  if(ordinary&&h===actor)kaelSequence1061.record(trial,h,'Move');
  deltas[h]=(deltas[h]||0)+delta;moved.add(h);
 }
 for(const h of moved){const rows=changes.filter(c=>c.hero===h),last=rows.filter(c=>c.to).at(-1),to=enemyWorld1074.key(statusRules33627.position(trial,h));if(last&&Math.trunc(Number(last.to.x))+','+Math.trunc(Number(last.to.y))!==to||!last&&to!==beforePositions[h])return {error:'Enemy entry receipts and the final Hero Location disagree.'};
  if(deltas[h]){let row=rows.find(c=>Object.prototype.hasOwnProperty.call(c,'hpDelta'))||rows[0];if(!row){row={hero:h};changes.push(row)}const residual=Number(row.hpDelta||0)-deltas[h];if(!Number.isFinite(residual)||Math.abs(residual)>99)return {error:'Remaining Hero Health change is out of bounds.'};row.hpDelta=residual}
 }
 const afterSignature=enemyMoveSignature1074(trial),effectChanged=!isDeepStrictEqual(beforeSignature,afterSignature)||Object.values(deltas).some(Boolean);
 if(!explicit.length&&effectChanged)return {error:'This Move needs its Enemy entry receipt.'};
 // The generic Hero ledger owns the final position, so restore only positions
 // before applying its remaining deltas; Enemy entry effects stay on the trial.
 for(const h of moved){const [x,y]=beforePositions[h].split(',').map(Number);heroPosWrite3303(trial,h,x,y)}
 return {changed:effectChanged||equipmentMoveChanged||explicit.length>0||!isDeepStrictEqual(g.ancientOak1061,trial.ancientOak1061),tempestChanged,trial,changes,moved:[...moved],actionChangedHeroes:[...actionChangedHeroes]};
}
function canonicalEnemyEntry1074(before,trial,actor,result){
 for(const h of party3300(trial)){const from=enemyWorld1074.key(statusRules33627.position(before,h)),to=enemyWorld1074.key(statusRules33627.position(trial,h));if(!from||!to||from===to)continue;
  if((result.enemyEntries1074||[]).some(e=>e.hero===h&&e.fromKey===from&&e.toKey===to)){result.enemyChanged1074=true;continue}
  const forced=result.forced===true,route=before.campaign?.currentQuest==='Q047',arrowsMove=!result.arrowsMovePaid1070&&result.fvMove?.hero!==h;
  const cost=enemyWorld1074.moveCost(route?trial:before,h,to,{forced,arrowsMove,...(route?{fromKey:from}:{})});if(!cost.allowed)return {error:cost.error};
  const b=statusRules33627.body(trial,h);if(Number(b.actions||0)-Number(b.attackOnlyActions||0)<cost.cost)return {error:'This Move also needs '+cost.cost+' Action for Enemy effects.'};
  if(cost.cost){b.actions-=cost.cost;result.cost=Number(result.cost||0)+cost.cost;result.enemySurcharge1074=Number(result.enemySurcharge1074||0)+cost.cost}
  withEnemyRules1074(trial,()=>enemyWorld1074.heroMoved(trial,h,from,{forced,arrowsMove:cost.arrows}));result.enemyChanged1074=true;
  if(healingSummons33627.q060TempestEntry(trial,h,to,{random:()=>crypto.randomInt(0,6)/6}))result.patchChanged=true;
 }
 return result;
}
function enemyPhaseSource1074(before,next,failedReset=false){
 if(failedReset){delete next.enemyRules1074;for(const t of Object.values(next.tiles||{}))for(const en of t.enemies||[])delete en.enemyState1074;enemyStore1074(next);return null}
 if(!next.enemyRules1074||next.enemyRules1074.sourceHash!==enemyWorld1074.C.source.sha256||next.enemyRules1074.scope!==enemyWorld1074.scope(next))return 'The Enemy phase result is missing the current v10.59 rules source.';
 if(enemyWorld1074.scope(before)===enemyWorld1074.scope(next))for(const [key,tile] of Object.entries(next.tiles||{})){
  const prior=before.tiles?.[key];
  for(const field of entryLootFields1061){
   if(!tile||!Object.hasOwn(tile,field))continue;
   const startingValue=prior?.id===tile.id?prior?.[field]:undefined;
   if(isDeepStrictEqual(startingValue,tile[field]))continue;
   const count=Number(tile[field]),startingCount=Number(startingValue||0);
   if(!Number.isSafeInteger(count)||count<0||count>(Number.isSafeInteger(startingCount)?Math.max(0,startingCount):0))return 'The Enemy phase cannot create or move placed Loot tokens.';
  }
 }
 // The worker can advance Enemy effects, but cannot erase server replay guards.
 const prior=enemyStore1074(before),store=next.enemyRules1074;for(const key of ['combatCommands','heroCommands','damageEventIds'])store[key]=[...new Set([...(prior[key]||[]),...(store[key]||[])])].slice(-2000);
 if(prior.scope===store.scope&&before.campaign?.currentQuest==='Q071'){
  const held=prior.markerReceipts?.oasisCovenantRoute,offered=store.markerReceipts?.oasisCovenantRoute;
  if(held)(store.markerReceipts??={}).oasisCovenantRoute=clone3301(held);
  else if(offered){
   const W=enemyWorld1074,{hero,from,to}=offered;
   const expected=W.moveCost(before,hero,to,{fromKey:from}).markers?.oasisWaiver;
   if(!isDeepStrictEqual(expected,offered)||W.key(statusRules33627.position(before,hero))!==from||
      W.key(statusRules33627.position(next,hero))!==to)return 'The Oasis Covenant Seal needs its exact qualifying route Move.';
  }
 }
 enemyWorld1074.preserveBannerAttacks(before,next);
 encounterEffects1070.preserveShamanicTotemAttack(before,next);
 encounterEffects1070.preserveWolfRiderActivations(before,next);
 const staticFocus=prior.receipts?.staticFocus1061;
 if(prior.scope===store.scope&&staticFocus)(store.receipts??={}).staticFocus1061=clone3301(staticFocus);
 else if(store.receipts)delete store.receipts.staticFocus1061;
 const stormcleaverChain=prior.receipts?.stormcleaverChain1061;
 if(prior.scope===store.scope&&stormcleaverChain)(store.receipts??={}).stormcleaverChain1061=stormcleaverChain;
 else if(store.receipts)delete store.receipts.stormcleaverChain1061;
 const stormcleaverCrash=prior.receipts?.stormcleaverCrash1061;
 if(prior.scope===store.scope&&stormcleaverCrash)(store.receipts??={}).stormcleaverCrash1061=clone3301(stormcleaverCrash);
 else if(store.receipts)delete store.receipts.stormcleaverCrash1061;
 const kindled=prior.receipts?.kindledFocus1061;
 if(prior.scope===store.scope&&kindled)(store.receipts??={}).kindledFocus1061=clone3301(kindled);
 else if(store.receipts)delete store.receipts.kindledFocus1061;
 const channel=prior.receipts?.channelAttack1061;
 if(prior.scope===store.scope&&channel)(store.receipts??={}).channelAttack1061=clone3301(channel);
 else if(store.receipts)delete store.receipts.channelAttack1061;
 const flamingLongsword=prior.receipts?.flamingLongsword1061;
 if(prior.scope===store.scope&&flamingLongsword)(store.receipts??={}).flamingLongsword1061=clone3301(flamingLongsword);
 else if(store.receipts)delete store.receipts.flamingLongsword1061;
 for(const key of ['damageCredits','choiceReceipts','heroActionSpends','grantPlayCycles','grantAttackUses','aldricDefeatCredits1061','etchedRapidShots1061','runicWandCasts1061','runicApprenticeCasts1061','apprenticeWandCasts1061','runicSpellweaver1061','runicVaelisSpells1061'])store[key]=clone3301(prior[key]||{});recordEnemyCardRecovery1074(next,heroCardZones3310(before,'Aldric'),heroCardZones3310(next,'Aldric'));return null;
}
function pendingEnemyActivation1074(g){return (enemyStore1074(g)?.pending||[]).find(e=>e.type==='immediateActivation'&&enemyWorld1074.find(g,e.targetUid||e.sourceUid)?.en?.hp>0)||null}
function wolfRiderResolver1070(r){
 const active=r.turnAuthority3300?.turnHero;
 return [...r.clients].find(peer=>peer.readyState===1&&peer.joinReady&&peer.role===active)||liveResolver3300(r);
}
function finalObjectiveResolver1074(r,effect){
 return [...r.clients].find(peer=>peer.readyState===1&&peer.joinReady&&peer.role===effect.actor)||liveResolver3300(r);
}
function aldricGrantPending1061(g){return coordinatedStrike1061.current(g)||heroicCharge1061.current(g)}
function aldricGrantBlocksActivation1061(g){return aldricGrantPending1061(g)&&!heroicCharge1061.deferred(g)}
function heroicChargeEquipmentContinuation1061(g,role,command){
 if(!heroicCharge1061.deferred(g)||pendingEnemyActivation1074(g))return false;
 if(command.op==='MAUL_PUSH_1061')return maulOfTheMountain1061.pending(g,role).some(offer=>offer.id===command.offerId);
 if(command.op===tridentOfTheTides1061.op)return tridentOfTheTides1061.pending(g,role).some(offer=>offer.id===command.offerId);
 if(command.op===enemyWorld1074.arcLightningChoiceOp)return enemyWorld1074.pendingArcLightning(g,role).some(offer=>offer.id===command.offerId);
 const forced=automaticCountermeasure1061.pendingForced(g);
 return command.op===automaticCountermeasure1061.forcedChoice&&role===automaticCountermeasure1061.hero&&
  !!forced&&forced.entryId===command.entryId;
}
function announceEnemyActivation1074(r,rn,ws){const g=gameFromRoom3300(r),e=g&&pendingEnemyActivation1074(g);if(!e||r.enemyActivation1074||automaticCountermeasure1061.pendingForced(g)||namedDamageChoicePending1061(g)||aldricGrantBlocksActivation1061(g))return;
 if(e.sourceId==='EN023'){ws=wolfRiderResolver1070(r);if(!ws)return;}
 if(enemyWorld1074.isFinalObjectiveAttack(e)){ws=finalObjectiveResolver1074(r,e);if(!ws)return;}
 const packet={type:'ENEMY_ACTIVATION_PENDING1074',room:rn,from:'SERVER',data:{enemyId:e.targetUid||e.sourceUid,sourceId:e.sourceId,ability:e.ability,sourceHash1074:enemyWorld1074.C.source.sha256}};if(ws?.readyState===1)send(ws,packet);else for(const peer of r.clients)send(peer,packet)}
function enemyActivationDigest1074(g){
 const value=clone3301(g);if(value?.campaignAuthority3321)delete value.campaignAuthority3321.updatedAt;
 // REQUEST_CAMPAIGN_AUTH refreshes only this observation timestamp. Every
 // gameplay field, source effect, command receipt and owner still participates.
 const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;return crypto.createHash('sha256').update(JSON.stringify(stable(value))).digest('hex');
}
function enemyChangedPaths1074(before,after,prefix='',out=[]){if(isDeepStrictEqual(before,after)||out.length>=40)return out;if(!before||!after||typeof before!=='object'||typeof after!=='object'){out.push(prefix);return out}for(const key of new Set([...Object.keys(before),...Object.keys(after)])){enemyChangedPaths1074(before[key],after[key],prefix?prefix+'.'+key:key,out);if(out.length>=40)break}return out}
function startEnemyActivation1074(r,rn,ws,requestedEnemy){
 const g=gameFromRoom3300(r),e=g&&pendingEnemyActivation1074(g),t=ensureTurnAuthority3300(r);if(!e||!r.adventureStarted||t?.resolving||g.phase!=='Hero Phase'||r.enemyActivation1074)return {error:'No immediate Enemy activation is currently available.'};
 if(namedDamageChoicePending1061(g))return {error:'Resolve the pending damage Reaction before the immediate Enemy activation.'};
 if(aldricGrantBlocksActivation1061(g))return {error:'Resolve Aldric’s granted Attack choice before the immediate Enemy activation.'};
 if(enemyWorld1074.isFinalObjectiveAttack(e)){
  if(requestedEnemy!==e.targetUid||ws!==finalObjectiveResolver1074(r,e))return {error:`The assigned Hero resolves the paid ${enemyWorld1074.finalObjectiveAttackSpec(g).attacker} Attack.`};
 }else if(e.sourceId==='EN023'?ws!==wolfRiderResolver1070(r):t.turnHero&&ws.role!==t.turnHero)
  return {error:'The active Hero resolves this immediate Enemy activation.'};
 if(Object.values(enemyStore1074(g).damageCredits||{}).some(c=>Object.keys(c.deltas||{}).some(h=>!c.consumed?.[h])))return {error:'Commit the Enemy retaliation Hero receipts before resolving this activation.'};
 // Read projections lazily initialize legacy stores. Normalize and persist all
 // of them before freezing the job, so later read/rejoin requests are inert.
 ensureHeroStore3303(r);ensureExploreStore3305(r);ensureResourceStore3310(r);combatPublic3301(r);heroPublic3303(r);explorationPublic3305(r);resourcePublic3310(r);phasePublic3311(r);syncCampaignAuthority3321(r,rn,r.latestState);saveRoomState(rn,r.latestState);
 const job={token:crypto.randomBytes(20).toString('hex'),seed:crypto.randomInt(1,0x100000000),beforeDigest:enemyActivationDigest1074(g),enemyId:e.targetUid||e.sourceUid,sourceHash1074:enemyWorld1074.C.source.sha256,resolverRole:ws.role,round:g.round,scope:enemyWorld1074.scope(g),effect:clone3301(e)};r.enemyActivation1074={...job,baselineGame:clone3301(g)};
 send(ws,{type:'ENEMY_ACTIVATION_RESOLVE1074',room:rn,from:'SERVER',data:{...job,state:clone3301(r.latestState)}});return job;
}
function enemyChoiceJob1074(r){const t=r.turnAuthority3300;return r.enemyActivation1074?{token:r.enemyActivation1074.token,resolverRole:r.enemyActivation1074.resolverRole}:t?.resolving?{token:t.resolveToken,resolverRole:t.resolverRole}:null}
function enemyChoicePending1074(r,token){return [...(r.enemyChoices1074?.values()||[])].some(c=>c.jobToken===token&&!c.result&&!c.cancelled)}
function rememberEnemyChoice1074(r,choice){
 r.enemyChoices1074.set(choice.id,choice);
 if(r.enemyChoices1074.size<=200)return;
 for(const [id,prior] of r.enemyChoices1074){
  if(prior.result||prior.cancelled)r.enemyChoices1074.delete(id);
  if(r.enemyChoices1074.size<=200)return;
 }
}
function offerEnemyChoice1074(r,rn,c){
 const live=[...r.clients].filter(p=>p.readyState===1&&p.joinReady),owner=live.find(p=>p.role===c.hero),resolver=live.find(p=>p.role===c.resolverRole),peer=owner||resolver||live.find(p=>p===r.host)||live[0];
 const ownerOnly=['EQ005',temporalStasis1061.cardId,coordinatedStrike1061.cardId,heroicCharge1061.cardId].includes(c.questSource);
 if(ownerOnly&&!owner)return true;
 if(c.finalObjectiveHoldTheLine1061&&!owner&&c.responderRole===c.hero)return true;
 if((c.phaseWandCurse1061||c.phaseMaulCounter1061||c.phaseTidalPull1061||c.phaseArcLightning1061||c.phasePathfinder1061)&&!owner)return true;
 if(c.dodgeRoll1061&&!owner){
  if(c.responderRole===c.hero)return true;
  c.result={id:c.id,hero:c.hero,optionId:'decline'};
  if(resolver)send(resolver,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:c.result});
  return true;
 }
 if((c.braceStage||c.shieldBash1061||c.lyraStage||c.arrowsReaction||c.maleficEcho1061||c.wandReaction1061||c.tooAngryToFall1061||c.rageBeyondDeath1061||c.holdTheLine1061||c.legendaryBastion1061||c.lastCitadel1061||c.dragonfireOverwatch1061||c.postDamageCounter1061||c.duelistRapierRiposte1061||c.elaraDefense1061||c.arcaneBarrier1061||c.spellReflection1061||c.blink1061||c.phaseShift1061||c.temporalStasis1061||c.automaticCountermeasure1061)&&!owner){
  c.result={id:c.id,hero:c.hero,optionId:'decline',...(c.shieldBash1061?{reward:c.shieldBash1061.reward}:{}),
   ...(c.legendaryBastion1061?{legendaryBastion1061:c.legendaryBastion1061.declined}:{}),
   ...(c.lastCitadel1061?{lastCitadel1061:c.lastCitadel1061.declined}:{})};
  if(resolver)send(resolver,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:c.result});
  return true;
 }
 if(!peer)return false;c.responderRole=peer.role;c.fallback=peer.role!==c.hero;
 const privateFallback=c.fallback&&c.questSource==='Q054';
 const options=privateFallback?c.options.filter(option=>option.id==='damage'):c.options;
 const hand=privateFallback?[]:c.hand;
 const id=ownerOnly?(c.forwardId||c.id):c.id;
 send(peer,{type:'ENEMY_CHOICE_OFFER1074',room:rn,from:'SERVER',data:{id,hero:c.hero,ability:c.ability,prompt:c.prompt,options,hand,resolverRole:c.resolverRole,responderRole:c.responderRole,fallback:c.fallback,canonical:!!c.canonical,jobToken:c.jobToken,...(c.braceStage?{braceStage:c.braceStage}:{}),...(c.lyraStage?{lyraStage:c.lyraStage}:{}),...(c.phaseWandCurse1061?{phaseWandCurse1061:true}:{}),...(c.phaseMaulCounter1061?{phaseMaulCounter1061:true}:{}),...(c.maleficEcho1061?{maleficEcho1061:true}:{}),...(c.tooAngryToFall1061?{tooAngryToFall1061:true}:{}),...(c.postDamageCounter1061?{postDamageCounter1061:true}:{}),...(privateFallback?{requireConfirmation:true}:{})}});return true;
}
function phaseEquipmentReactions1061(job){
 return [...(job?.shieldBashes1061?.values()||[]),...(job?.stormwovenReprisals1061?.values()||[]),
  ...[...(job?.phaseArcLightning1061?.values()||[])].map(play=>play.result).filter(Boolean)];
}
function q004ChiefPhaseDefeat1061(g,job,{immediate=false}={}){
 if(!q004Journal1061.active(g)||!g[q004Journal1061.chiefField]||g[q004Journal1061.chiefField].defeat||!job)return null;
 const entry=[...enemyMap3301(g).values()].find(({enemy})=>q004Journal1061.boundChief(g,enemy));
 const enemy=entry?.enemy;
 if(!(Number(enemy?.hp)>0))return null;
 const enemyId=enemy.roomEnemyId3301;
 const verifiedCounters=[...(job.postDamageCounterPlays1061?.values()||[]),...(job.lyraPlays1061?.values()||[])];
 const lethalCounter=verifiedCounters.some(({settled})=>
  settled?.enemyId===enemyId&&settled.afterHp===0||settled?.strike?.targetId===enemyId&&settled.strike.afterHp===0||
  settled?.dragonfire?.targetId===enemyId&&settled.dragonfire.afterHp===0);
 const lethalBrace=[...(job.bracePlays?.values()||[])].some(({settled})=>settled?.q004ChiefDefeat?.enemyId===enemyId);
 const lethalEquipment=phaseEquipmentReactions1061(job).some(play=>play.enemyId===enemyId&&play.defeated)||
  job.steelLongswordRiposte1061?.receipt?.enemyId===enemyId&&job.steelLongswordRiposte1061.defeated||
  duelistRapierRipostes1061(job).some(play=>play.defeated&&play.receipt.enemyId===enemyId);
 const verified={uid:g[q004Journal1061.chiefField].uid,hpBefore:Number(enemy.hp)};
 if(lethalCounter||lethalBrace||lethalEquipment)return verified;
 if(immediate&&enemyWorld1074.find(g,job.enemyId,false)?.en!==enemy)return null;
 // Replay the damage from Conditions already present on the canonical Enemy.
 const copy=clone3301(enemy),token=`q004-status:${job.token}`;
 statusRules33627.start(copy,{token,maxHp:enemy.max||enemy.maxHp,random:()=>0.5});
 statusRules33627.end(copy,{token});
 return copy.hp===0?verified:null;
}
function verifiedFinalePhaseDefeat1061(g,next,job,{immediate=false}={}){
 const quest=g.campaign?.currentQuest;
 if(!job||!['Q024','Q072'].includes(quest))return null;
 const uid=quest==='Q024'?next.campaign?.genericQuest?.flags?.q024SovereignDefeat1061?.uid:
  next.campaign?.c56Quest?.flags?.q072Defeat?.uid;
 if(!uid)return null;
 const row=enemyWorld1074.find(g,uid,false),enemy=row?.en,expected=quest==='Q024'?'E050':'E125';
 if(enemyWorld1074.enemyId(enemy)!==expected||!(Number(enemy.hp)>0))return null;
 const enemyId=enemy.roomEnemyId3301;
 const counters=[...(job.postDamageCounterPlays1061?.values()||[]),...(job.lyraPlays1061?.values()||[])];
 const witnessed=counters.some(({settled})=>
  settled?.enemyId===enemyId&&settled.afterHp===0||settled?.strike?.targetId===enemyId&&settled.strike.afterHp===0)||
  phaseDragonfireReceipts1061(job).some(receipt=>receipt.targetId===enemyId&&receipt.afterHp===0)||
  [...(job.bracePlays?.values()||[])].some(({settled})=>settled?.q024SovereignDefeat?.enemyId===enemyId||settled?.q072FallenSunDefeat?.enemyId===enemyId)||
  phaseEquipmentReactions1061(job).some(play=>play.enemyId===enemyId&&play.defeated)||
  job.steelLongswordRiposte1061?.receipt?.enemyId===enemyId&&job.steelLongswordRiposte1061.defeated||
  duelistRapierRipostes1061(job).some(play=>play.defeated&&play.receipt.enemyId===enemyId);
 const proof={uid,hpBefore:Number(enemy.hp)};
 if(witnessed)return proof;
 if(immediate&&enemyWorld1074.find(g,job.enemyId,false)?.en!==enemy)return null;
 const copy=clone3301(enemy),token=quest+'-status:'+job.token;
 statusRules33627.start(copy,{token,round:g.round,maxHp:enemy.max||enemy.maxHp,random:()=>0.5});
 statusRules33627.end(copy,{token,round:g.round});
 return copy.hp===0?proof:null;
}
function preparedAmbushPhaseDefeats1061(before,next,job,{immediate=false}={}){
 if(!preparedAmbush1061.blocked(before)||!job)return [];
 const counters=[job.bracePlays,job.postDamageCounterPlays1061,job.lyraPlays1061]
  .flatMap(plays=>[...(plays?.values()||[])]);
 const recorded=[
  ...counters.flatMap(play=>[play.settled,play.settled?.strike]),
  ...phaseDragonfireReceipts1061(job),
  ...phaseEquipmentReactions1061(job),
  job.steelLongswordRiposte1061,
  ...duelistRapierRipostes1061(job),
  ...(job.automaticCountermeasurePlays1061?.values()||[]),
  ...Array.from(job.spellReflectionPlays1061?.values()||[],play=>play.retaliation),
  ...Array.from(job.arcaneBarrierPlays1061?.values()||[],play=>play.settled?.receipt?.retaliation),
 ].filter(hit=>hit&&(hit.defeated||hit.hpAfter===0||hit.afterHp===0||hit.damage?.hpAfter===0));
 const defeatedIds=new Set(recorded.map(hit=>hit.enemyId||hit.targetId||hit.receipt?.enemyId));
 const remaining=enemyMap3301(next),activated=immediate&&enemyWorld1074.find(before,job.enemyId,false)?.en;
 const candidates=[...enemyMap3301(before)].filter(([id,{enemy}])=>Number(enemy.hp)>0&&
  !(Number(remaining.get(id)?.enemy.hp)>0));
 const periodic=candidates.filter(([id,{enemy}])=>!defeatedIds.has(id)&&(!immediate||enemy===activated)&&
  ['Bleeding','Poisoned','Burning'].some(status=>statusRules33627.has(enemy,status)));
 if(periodic.length){
  const fixture=clone3301(before),entities=enemyMap3301(fixture),token='prepared-ambush-status:'+job.token;
  for(const [id] of periodic){
   const target=entities.get(id).enemy;
   withEnemyRules1074(fixture,()=>{
    statusRules33627.start(target,{token,round:before.round,maxHp:target.max||target.maxHp,random:()=>0.5});
    statusRules33627.end(target,{token,round:before.round});
   });
   if(target.hp===0)defeatedIds.add(id);
  }
 }
 return candidates.filter(([id])=>defeatedIds.has(id))
  .map(([enemyId,{enemy}])=>({enemyId,hpBefore:Number(enemy.hp),hpAfter:0}));
}
function phaseCounterDivineResolve1061(job){
 return [job?.postDamageCounterPlays1061,job?.lyraPlays1061].flatMap(plays=>[...(plays?.values()||[])])
  .map(play=>play.settled?.divineResolve).filter(Boolean);
}
function stagePhaseDivineResolve1061(game,job,trial,hero,enemy){
 const enemyId=enemy.roomEnemyId3301,source=enemyMap3301(game).get(enemyId)?.enemy;
 if(!(Number(source?.hp)>0)||source._killOwner32521||Number(enemy.hp)!==0||!healingSummons33627.morningstarTarget(source)||
    !mechanics33621.equipped(trial,hero,'EQ024'))return null;
 const encounter=divineResolveCombatEncounter1061(game,source);
 const used=[...(Array.isArray(game.divineResolve1061)?game.divineResolve1061:[]),...phaseDivineResolveUses1061(job)];
 if(!encounter||used.includes(encounter))return null;
 trial.divineResolve1061=used;
 const heal=withEnemyRules1074(trial,()=>healingSummons33627.divineResolve(trial,hero,enemy,{encounter,actor:hero}));
 return trial.divineResolve1061.includes(encounter)?{hero,enemyId,used:true,heal,encounter}:null;
}
function phaseDivineResolveDefeats1061(job){
 return [
  ...phaseCounterDivineResolve1061(job).map(reward=>({hero:reward.hero,enemyId:reward.enemyId,reward,
   reaction:dragonfireCounter1061.rule(reward.hero)?.name||'Uncanny Reflexes'})),
  ...(job?.snareDivineResolvePlays1061?.values()||[]),
 ];
}
function phaseDivineResolveUses1061(job){
 return [
  ...[...(job?.bracePlays?.values()||[])].filter(play=>play.settled?.used).map(play=>play.settled.encounter),
  ...phaseEquipmentReactions1061(job).filter(play=>play.reward.used).map(play=>play.reward.encounter),
  ...phaseCounterDivineResolve1061(job).map(reward=>reward.encounter),
  ...[...(job?.snareDivineResolvePlays1061?.values()||[])].map(play=>play.reward.encounter),
  ...(job?.arcaneWardEntry1061?.reward?[job.arcaneWardEntry1061.reward.encounter]:[]),
 ];
}
function phaseFlamingLongswordUses1061(job){
 return [job.bracePlays,job.lyraPlays1061,job.postDamageCounterPlays1061].flatMap(plays=>[...(plays?.values()||[])])
  .map(play=>play.settled?.flamingLongsword).filter(Boolean);
}
function equipmentReactionJob1061(r,ws,cmd,g){
 const immediate=r.enemyActivation1074,job=immediate||r.phaseTxn3320,turn=r.turnAuthority3300;
 if(!job||job.resolverRole!==ws.role||cmd.phaseTxnId!==(immediate?job.token:job.id)||
    !immediate&&(!turn?.resolving||job.token!==turn.resolveToken)||
    cmd.sourceHash1074!==enemyWorld1074.C.source.sha256||!party3300(g).includes(cmd.targetId))return null;
 return job;
}
function holdTheLinePaid1061(job,hero){
 return [...(job?.holdTheLine1061?.values()||[])].filter(receipt=>receipt.hero===hero).length;
}
function q010BallistaHoldTheLineChoice1061(r,rn,ws,id,cmd,g,reject){
 const W=enemyWorld1074,S=statusRules33627,R=knightsLongsword1061;
 const job=equipmentReactionJob1061(r,ws,cmd,g),hero=cmd.targetId,proof=cmd.q010BallistaHoldTheLine1061;
 if(!job||job!==r.phaseTxn3320||!proof||g.campaign?.currentQuest!=='Q010'){
  reject('A Fortress Gate Ballista requires the current Q010 phase worker.');return;
 }
 const decline=()=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,hero,optionId:'decline'}});
 const shot=W.q010BallistaShot(g,proof.index);
 const available=getHeroActions3300(g,hero)-holdTheLinePaid1061(job,hero)-Number(hero==='Aldric'&&job.braceActionsSpent||0);
 if(!shot||cmd.sourceUid!==shot.sourceId||!Number.isSafeInteger(proof.actions)||proof.actions<1||proof.actions>available){decline();return;}
 const trial=clone3301(g),unit=S.body(trial,hero);
 if(!unit){decline();return;}
 unit.actions=proof.actions;
 for(const use of job.holdTheLine1061?.values()||[])R.append(trial,use);
 const receipt=R.ballistaOffer(trial,hero,proof),offers=job.holdTheLineOffers1061??=new Set(),key=JSON.stringify([hero,shot.hitId]);
 if(!receipt||offers.has(key)){decline();return;}
 offers.add(key);
 const choice={id,hero,ability:R.ability,jobToken:job.token,resolverRole:job.resolverRole,hand:[],holdTheLine1061:receipt,
  prompt:`Hold the Line — spend 1 saved Action to take Fortress Gate Ballista ${receipt.ballista}’s Attack instead of ${receipt.victim}?`,
  options:[{id:'redirect',label:'Redirect Attack · 1 Action'},{id:'decline',label:'Decline Reaction'}]};
 rememberEnemyChoice1074(r,choice);offerEnemyChoice1074(r,rn,choice);
}
function holdTheLineChoice1061(r,rn,ws,id,cmd,g,reject){
 const W=enemyWorld1074,S=statusRules33627,R=knightsLongsword1061,hero=cmd.targetId,proof=cmd.holdTheLine1061;
 const job=equipmentReactionJob1061(r,ws,cmd,g),source=W.find(g,cmd.sourceUid,false);
 const printed=source&&W.C.byId[W.enemyId(source.en)],immediate=job===r.enemyActivation1074,direct=proof?.directEffect;
 const finalObjective=W.isFinalObjectiveAttack(job?.effect);
 const namedRule=direct&&R.directRule(direct);
 const namedSource=namedRule&&!namedRule.location&&!namedRule.defeat&&!namedRule.undertow&&W.find(g,proof.sourceId,false)?.en===source?.en;
 const legacy=proof?.legacy===true&&R.legacyEnemy(source?.en)&&job===r.phaseTxn3320;
 const decline=()=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,hero,optionId:'decline'}});
 const attackMatches=legacy?proof.hitId===R.legacyHitId(g,source.en):printed&&typeof proof?.hitId==='string'&&
  dragonfireCounter1061.hitFromActivation(g,{enemy:source.en,printed},proof.hitId,immediate);
 if(!job||!source||!proof||typeof proof.hitId!=='string'||
    (direct?!namedSource:proof.sourceId!==cmd.sourceUid||!attackMatches)||
    immediate&&W.find(g,job.enemyId,false)?.en!==source.en){
  reject('Hold the Line requires the assigned worker and its current Enemy effect.');return;
 }
 if(finalObjective){
  const hitId=W.phaseToken(g)+':'+W.uid(g,source.en)+':'+(Number(source.en.enemyState1074?.activationSerial||0)+1)+'/1';
  const spec=W.finalObjectiveAttackSpec(g);
  if(direct||proof.route!==undefined||proof.hitId!==hitId){reject(`The final ${spec.label} gives the ${spec.attacker} one Attack at its current Location.`);return;}
 }
 const route=proof.route===undefined?null:legacy?R.legacyRoute(g,source,proof.route):dragonfireOverwatch1061.enemyEntryRoute(g,cmd.sourceUid,proof.route);
 if((source.key!==proof.sourceKey||proof.route!==undefined)&&route?.at(-1)!==proof.sourceKey){
  reject('Hold the Line requires the attacker’s legal Location.');return;
 }
 const maximum=getHeroActions3300(g,hero)-holdTheLinePaid1061(job,hero)-Number(hero==='Aldric'&&job.braceActionsSpent||0);
 if(!Number.isSafeInteger(proof.actions)||proof.actions<1||proof.actions>maximum||
    !Number.isSafeInteger(proof.damage)||proof.damage<1||proof.damage>100){decline();return;}
 const trial=clone3301(g),unit=S.body(trial,hero),row=W.find(trial,cmd.sourceUid,false);
 if(!unit){decline();return;}
 unit.actions=proof.actions;
 for(const use of job.holdTheLine1061?.values()||[])R.append(trial,use);
 if(row.key!==proof.sourceKey){
  row.t.enemies=row.t.enemies.filter(enemy=>enemy!==row.en);
  (trial.tiles[proof.sourceKey].enemies??=[]).push(row.en);
 }
 let receipt;
 if(direct){
  const effects=W.activationStart(trial,row.en,{choices:{[direct.ability]:direct.targetId},activationPlan:plan=>plan}).effects;
  const declared=effects.find(effect=>effect.ability===direct.ability);
  let expected=declared;
  if(namedRule.sourceId==='E096'){
   const choice=r.enemyChoices1074?.get(proof.resonantTollChoiceId);
   if(choice?.jobToken!==job.token||choice.ability!==direct.ability||choice.sourceUid!==direct.sourceUid||
      choice.hero!==direct.targetId||choice.result?.optionId!=='damage'||choice.result.answeredBy!==choice.hero){decline();return;}
   expected=declared?.options?.find(option=>option.id==='damage')?.effects[0];
  }
  if(!isDeepStrictEqual(expected,direct)||proof.damage!==expected.amount){decline();return;}
  receipt=R.directOffer(trial,hero,expected);
 }else receipt=R.offer(trial,hero,{...proof,range:undefined});
 const offers=job.holdTheLineOffers1061??=new Set(),key=JSON.stringify([hero,proof.hitId]);
 if(!receipt||receipt.hitId!==proof.hitId||offers.has(key)){decline();return;}
 offers.add(key);
 const effectName=direct?R.directRule(direct).name:`${source.en.name}’s Attack`;
 const choice={id,hero,ability:R.ability,prompt:`Hold the Line — spend 1 saved Action to take ${effectName} instead of ${receipt.victim}?`,
  options:[{id:'redirect',label:`Redirect ${direct?'effect':'Attack'} · 1 Action`},{id:'decline',label:'Decline Reaction'}],hand:[],
  jobToken:job.token,resolverRole:job.resolverRole,holdTheLine1061:receipt,finalObjectiveHoldTheLine1061:finalObjective};
 rememberEnemyChoice1074(r,choice);offerEnemyChoice1074(r,rn,choice);
}
function namedDamageChoicePending1061(g){
 return (g?.enemyRules1074?.pending||[]).some(e=>knightsLongsword1061.isDamageChoice(e)||temporalStasisRoom1061.isRotCloudChoice(e));
}
const finalObjectivePaymentOp1074=op=>['Q051_FINAL_BELL_LOCK_1074','Q063_FINAL_SOLAR_SEAL_1074','Q066_FINAL_MIRROR_WARD_1074'].includes(op);
function replayFinalObjectivePayment1074(r,rn,ws,cmd){
 const g=gameFromRoom3300(r),spec=enemyWorld1074.finalObjectiveAttackSpec(g),receipt=enemyWorld1074.finalObjectiveAttackReceipt(g);
 if(!receipt||receipt.commandId!==cmd.id)return false;
 const {hero,round,result}=receipt,sourceError=enemyProofSource1074(cmd);
 if(sourceError||spec.op!==cmd.op||hero!==ws.role||hero!==cmd.hero||Number(cmd.round)!==round||
    cmd.tileKey!==result.tileKey||cmd[spec.objectiveField]!==result[spec.objectiveField]){
  send(ws,{type:'MECHANICS_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id:cmd.id,reason:sourceError||`That command belongs to the original final ${spec.label} payment.`}});
 }else send(ws,{type:'MECHANICS_COMMAND_ACK',room:rn,from:'SERVER',data:{id:cmd.id,duplicate:true,result:clone3301(result),turn:turnPublic3300(r)}});
 return true;
}
const roomHoldTheLineOwner1061=r=>hero=>[...r.clients].some(peer=>peer.role===hero&&peer.joinReady&&peer.readyState===1);
function roomHoldTheLineDamage1061(r,g){
 const connected=roomHoldTheLineOwner1061(r);
 return (effect,damageOptions)=>knightsLongsword1061.queueDamage(g,effect,connected,damageOptions)?{pending:true}:null;
}
function connectedEnemyChoice1061(r,hero){
 return [...r.clients].some(peer=>peer.role===hero&&peer.joinReady&&peer.readyState===1);
}
function roomRotCloudDamage1061(r,game,effect,damage){
 const {rotCloudDefeat,minimumHealth}=damage;
 if(effect.ability!==temporalStasis1061.rotCloud||!rotCloudDefeat)return null;
 const {en,eventId}=rotCloudDefeat;
 const options={eventId,triggerEncounter:temporalStasis1061.rotCloudEncounter(game,en),minimumHealth};
 const sword=roomHoldTheLineDamage1061(r,game)(effect,damage);
 if(sword){
  const queued=enemyStore1074(game).pending.find(e=>knightsLongsword1061.isDamageChoice(e)&&e.holdTheLineDamage1061.sourceUid===effect.sourceUid);
  if(queued)queued.rotCloudStasisContext1061=options;
  return sword;
 }
 if(connectedEnemyChoice1061(r,temporalStasis1061.hero)&&temporalStasisRoom1061.queueRotCloud(game,effect,options))return {pending:true};
 return null;
}
function settleRoomDamageAfterRedirect1061(r,game,effect,context,log){
 if(context&&connectedEnemyChoice1061(r,temporalStasis1061.hero)&&temporalStasisRoom1061.queueRotCloud(game,effect,context))return;
 withEnemyRules1074(game,()=>enemyWorld1074.apply(game,effect,{log}));
}
function validateHoldTheLine1061(job,before,next,{immediate=false}={}){
 const R=knightsLongsword1061,expected={...next};
 R.preserve(before,expected);
 for(const use of job?.holdTheLine1061?.values()||[]){
  R.append(expected,use);
  if(immediate&&getHeroActions3300(next,use.hero)>getHeroActions3300(before,use.hero)-holdTheLinePaid1061(job,use.hero)-
     Number(use.hero==='Aldric'&&job.braceActionsSpent||0))return 'Hold the Line must pay the saved general Action.';
 }
 if(!isDeepStrictEqual(next[R.field],expected[R.field]))return 'The Enemy job must retain the exact approved Hold the Line use.';
 return null;
}
function phasePathfinderChoice1061(r,rn,ws,id,cmd,g,reject){
 const rules=scoutCompass1061,job=equipmentReactionJob1061(r,ws,cmd,g),request=cmd.phasePathfinder1061,hero=cmd.targetId;
 if(!job||job!==r.phaseTxn3320||!['offer','order'].includes(request?.stage)){
  reject('Pathfinder needs the current Enemy Phase and its exact Reel In entry.');return;
 }
 const plays=job.scoutCompassPlays1061??=new Map();
 let play,options,prompt;
 if(request.stage==='offer'){
  const source=scoutCompassPhase1061.witness(g,cmd.sourceUid,hero,request);
  const unavailable=!source||[...plays.values()].some(prior=>prior.stage!=='finished'||
   prior.source.hero===hero&&(prior.receipt||prior.source.activation===source.activation));
  if(unavailable){send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,hero,optionId:'decline'}});return;}
  job.scoutCompassDeck1061??=clone3301(g.encDeck);
  play={id,source,stage:'offered'};plays.set(id,play);
  prompt=`${hero} entered ${g.tiles[source.to].name} through Reel In. Look at the top Encounter card with Pathfinder?`;
  options=[{id:'look',label:'Look at top Encounter card'},{id:'decline',label:'Skip Pathfinder'}];
 }else{
  play=plays.get(request.lookId);
  if(play?.stage!=='looked'||play.source.hero!==hero||play.source.sourceUid!==cmd.sourceUid){
   reject('Finish the exact Scout’s Compass look approved for this Hero.');return;
  }
  play.stage='ordering';
  prompt=rules.describe(job.scoutCompassDeck1061[0]);
  options=[{id:'bottom',label:'Put on bottom'},{id:'decline',label:'Leave on top'}];
 }
 const choice={id,hero,ability:rules.phaseAbility,prompt,options,hand:[],jobToken:job.token,resolverRole:job.resolverRole,
  phasePathfinder1061:{playId:play.id,stage:request.stage}};
 rememberEnemyChoice1074(r,choice);offerEnemyChoice1074(r,rn,choice);
}
function automaticCountermeasureChoice1061(r,rn,ws,id,cmd,g,reject){
 const rule=automaticCountermeasure1061,hero=rule.hero,job=equipmentReactionJob1061(r,ws,cmd,g),request=cmd.automaticCountermeasure1061;
 if(!job||cmd.targetId!==hero||!request||typeof request.enemyId!=='string'||typeof request.turn!=='string'||request.turn.length>300||
    typeof request.cardUid!=='string'||!Array.isArray(request.route)){
  reject('Automatic Countermeasure needs Mira’s choice during the current Enemy entry.');return;
 }
 const decline=()=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,hero,optionId:'decline'}});
 const source=enemyMap3301(g).get(request.enemyId),printed=source&&enemyWorld1074.C.get(enemyWorld1074.enemyId(source.enemy));
 const immediate=job===r.enemyActivation1074,actor=statusRules33627.body(g,hero);
 if(!printed||immediate&&enemyWorld1074.find(g,job.enemyId,false)?.en!==source.enemy||
    !dragonfireCounter1061.hitFromActivation(g,{enemy:source.enemy,printed},request.turn+'/1',immediate)||
    !Number.isSafeInteger(request.enemyHp)||request.enemyHp<=0||request.enemyHp>Number(source.enemy.hp)||
    !Number.isSafeInteger(request.heroHp)||request.heroHp<=0||request.heroHp>Math.max(Number(actor?.hp||0),statusRules33627.maxHp(g,hero))){
  decline();return;
 }
 const route=dragonfireOverwatch1061.enemyEntryRoute(g,request.enemyId,request.route);
 if(!route||route.slice(1,-1).includes(route.at(-1))){decline();return;}
 const plays=job.automaticCountermeasurePlays1061??=new Map(),prior=[...plays.values()];
 if(prior.some(play=>play.cardUid===request.cardUid||play.key===request.key)||
    [...r.enemyChoices1074.values()].some(choice=>choice.jobToken===job.token&&choice.automaticCountermeasure1061?.key===request.key&&!choice.result)){
  decline();return;
 }
 const trial=clone3301(g),entry=enemyMap3301(trial).get(request.enemyId),enemy=entry.enemy,caster=statusRules33627.body(trial,hero);
 if(!immediate)trial.phase='World Phase';
 trial.tiles[entry.tileKey].enemies=trial.tiles[entry.tileKey].enemies.filter(other=>other!==enemy);
 (trial.tiles[route.at(-1)].enemies??=[]).push(enemy);
 enemy.hp=request.enemyHp;caster.hp=request.heroHp;
 for(const proof of prior){
  const index=caster.hand.findIndex(card=>card.uid===proof.cardUid);
  if(index<0){decline();return;}
  caster.hand.splice(index,1);
  if(proof.vampiric)enemyWorld1074.rememberVampiricBrace(trial,{hero,effects:proof.vampiric.effects});
  enemyWorld1074.rememberSteelDamage(trial,proof);
 }
 for(const wound of phaseCounterWounds1061(job)){
  if(wound.enemyId!==request.enemyId)continue;
  if(wound.wardSpent)statusRules33627.remove(enemy,'Ward');
  if(wound.zeal)((enemy.enemyState1074??={}).receipts??={}).Zeal=wound.zeal;
  if(wound.applied&&!statusRules33627.has(enemy,'Bleeding'))(enemy.conditions??=[]).push('Bleeding');
 }
 const proof=withEnemyRules1074(trial,()=>rule.play(trial,enemy,route,request.turn,request.cardUid,
  {concussiveStrike:true,sunderingBlow:true,deepWounds:true,random:()=>crypto.randomInt(6)/6}));
 if(!proof||proof.from!==request.from||proof.to!==request.to||proof.key!==request.key){decline();return;}
 const tidalOffer=!immediate&&phaseTidalPullOffer1061(job,trial,hero,enemy,
  {source:id,hpBefore:proof.hpBefore,turn:proof.turn,movedBefore:route.length-1});
 const choice={id,hero,ability:'H010-018.AutomaticCountermeasure',prompt:`${enemy.name} enters Mira’s Location. Play Automatic Countermeasure?`,
  options:[{id:'countermeasure',label:'Play Automatic Countermeasure (0 Actions)'},{id:'decline',label:'Decline Reaction'}],hand:[],
  jobToken:job.token,resolverRole:job.resolverRole,automaticCountermeasure1061:proof,
  ...(tidalOffer?{countermeasureTidalOffer:tidalOffer}:{})};
 rememberEnemyChoice1074(r,choice);offerEnemyChoice1074(r,rn,choice);
}
function phaseTidalPullOffer1061(job,game,hero,enemy,{source,hpBefore,turn,movedBefore}){
 const rules=tridentOfTheTides1061;
 if([...(job.phaseTidalPulls1061?.values()||[])].some(play=>play.offer.hero===hero&&play.result?.turn===turn&&
    play.result.destination!==rules.decline))return null;
 const offer=rules.record(game,hero,enemy,{eventId:`${source}:tidal`,hpBefore,enemyTurn:turn});
 return offer&&{offer,enemyId:enemy.roomEnemyId3301,activation:Number(turn.split(':').at(-1)),movedBefore};
}
function phaseTidalPullChoice1061(r,rn,ws,id,cmd,g,reject){
 const rules=tridentOfTheTides1061,job=equipmentReactionJob1061(r,ws,cmd,g),request=cmd.phaseTidalPull1061;
 const source=request?.sourceId??request?.countermeasureId,play=job?.phaseTidalPulls1061?.get(source),hero=play?.offer.hero;
 if(!job||job!==r.phaseTxn3320||cmd.targetId!==hero||!play||play.choiceId||play.enemyId!==cmd.sourceUid){
  reject('Tidal Pull needs the surviving Enemy from the wielder’s approved damage.');return;
 }
 const enemy=enemyMap3301(g).get(play.enemyId)?.enemy,offer=play.offer;
 const choice={id,hero,ability:'EQ034.TidalPull',jobToken:job.token,resolverRole:job.resolverRole,
  prompt:`Tidal Pull — move ${enemy?.name||'the Enemy'}?`,hand:[],
  options:[{id:rules.decline,label:'Decline Tidal Pull'},...offer.moves.map(move=>({id:move.tileKey,label:`${move.direction} to ${move.name}`}))],
  phaseTidalPull1061:{source,enemyId:play.enemyId}};
 play.choiceId=id;rememberEnemyChoice1074(r,choice);offerEnemyChoice1074(r,rn,choice);
}
function validateAutomaticCountermeasurePhase1061(job,before,next){
 const rule=automaticCountermeasure1061,plays=job?.automaticCountermeasurePlays1061||new Map();
 if(!isDeepStrictEqual(next[rule.proofField]||{},Object.fromEntries(plays)))
  return 'The Enemy job must include the exact approved Automatic Countermeasure.';
 const tidalProofs={},tidalField=tridentOfTheTides1061.phaseProofField;
 const finalEnemies=enemyMap3301(next);
 for(const [source,play] of job?.phaseTidalPulls1061||[]){
  if(!play.result)return 'Wait for the Trident wielder’s approved Tidal Pull choice.';
  const {destination,enemyId}=play.result;
  tidalProofs[source]=play.result;
  const target=finalEnemies.get(enemyId),state=target?.enemy.enemyState1074||{};
  if(destination!==tridentOfTheTides1061.decline&&target&&target.tileKey!==destination&&
     Number(state.activationSerial||0)<=play.activation&&Number(state.movedThisActivation||0)<=play.movedBefore+1)
   return 'The Enemy job must apply the chosen Tidal Pull movement.';
 }
 if(!isDeepStrictEqual(next[tidalField]||{},tidalProofs))return 'The Enemy job must commit the approved Tidal Pull choice.';
 delete next[tidalField];
 if(!plays.size)return null;
 const prior=heroCardZones3310(before,rule.hero),zones=heroCardZones3310(next,rule.hero),enemies=finalEnemies;
 const keepsScope=enemyWorld1074.scope(before)===enemyWorld1074.scope(next),receipts=enemyWorld1074.state(next).receipts;
 const defeats=[],latestByEnemy=new Map();let blood,drain;
 for(const proof of plays.values()){
  const card=prior.hand.find(row=>row.uid===proof.cardUid),copies=zones.discard.filter(row=>row.uid===proof.cardUid);
  if(!card||copies.length!==1||!isDeepStrictEqual(copies[0],card)||[...zones.hand,...zones.deck].some(row=>row.uid===proof.cardUid))
   return 'Mira must discard the exact approved Automatic Countermeasure.';
  if(Number(enemies.get(proof.enemyId)?.enemy.hp||0)>proof.hpAfter)
   return 'The Enemy job must include the approved Automatic Countermeasure damage.';
  if(proof.credited)defeats.push({hero:rule.hero,enemyId:proof.enemyId,reaction:'Automatic Countermeasure',reward:{}});
  latestByEnemy.set(proof.enemyId,proof.key);
  blood=proof.vampiric?.effects?.blood||blood;
  drain=proof.vampiric?.effects?.lifeDrain||drain;
 }
 if(keepsScope){
  const steelFields=[enemyWorld1074.steelWarhammerField,enemyWorld1074.steelBattleAxeField];
  const expected={...before};
  for(const field of steelFields)delete expected[field];
  for(const proof of plays.values()){
   enemyWorld1074.rememberSteelDamage(expected,proof);
   const entrant=enemies.get(proof.enemyId)?.enemy;
   if(proof.concussiveStrike?.applied&&entrant?.enemyState1074?.activationToken===proof.turn&&
      !entrant.enemyState1074.attackCount&&!statusRules33627.has(entrant,'Staggered'))
    return 'The entering Enemy must keep Staggered until its next Attack.';
  }
  for(const field of steelFields){
   const approved=expected[field],actual=next[field];
   if(approved&&(actual?.scope!==approved.scope||Object.entries(approved.uses).some(
    ([encounter,receipt])=>!isDeepStrictEqual(actual.uses?.[encounter],receipt))))
    return 'The Enemy job must retain the approved Countermeasure’s Steel weapon effects.';
  }
  const effects=blood&&enemyWorld1074.state(next).effects.filter(effect=>enemyWorld1074.effectKey(effect)===enemyWorld1074.effectKey(blood));
  if([...latestByEnemy].some(([id,key])=>receipts.miraCounterEntries1061?.[id]!==key)||
     blood&&(effects.length!==1||!isDeepStrictEqual(effects[0],blood))||drain&&receipts.lifeDrain1061?.[rule.hero]!==drain.turn)
   return 'The Enemy job must retain Mira’s approved Countermeasure and Vampiric Longsword effects.';
 }
 const error=equipmentReactionResultError1061(before,next,defeats);
 if(error)return error;
 delete next[rule.proofField];
 return null;
}
function phaseBlinkPlays1061(job){return [...(job?.blinkPlays1061?.values()||[])];}
function phaseShiftPlays1061(job){return [...(job?.phaseShiftPlays1061?.values()||[])];}
function priorArcaneCard1061(job,zones,uid){
 return zones.hand.find(card=>card.uid===uid)||
  (phaseBlinkPlays1061(job).some(play=>play.drawUid===uid)?zones.deck.find(card=>card.uid===uid):null);
}
function phaseArcaneReactions1061(job){
 return [...(job.arcaneBarrierPlays1061?.values()||[])].map(entry=>entry.proof)
  .concat([...(job.spellReflectionPlays1061?.values()||[])],phaseBlinkPlays1061(job),phaseShiftPlays1061(job),phaseTemporalStasisPlays1061(job));
}
const phaseTemporalStasisPlays1061=job=>[...(job?.temporalStasisPlays1061?.values()||[])];
function temporalStasisChoice1061(r,rn,ws,id,cmd,g,reject){
 const job=equipmentReactionJob1061(r,ws,cmd,g),rule=temporalStasis1061,request=cmd.temporalStasis1061;
 if(!job||cmd.targetId!==rule.hero||!request||typeof request.cardUid!=='string'||request.enemyId!==cmd.sourceUid){
  reject('Temporal Stasis requires Vaelis’s choice during the current Enemy damage.');return;
 }
 const decline=()=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,hero:rule.hero,optionId:'decline'}});
 const plays=job.temporalStasisPlays1061??=new Map();
 const immediate=job===r.enemyActivation1074,immediateEnemy=immediate?enemyWorld1074.find(g,job.enemyId,false)?.en.roomEnemyId3301:null;
 if(immediate&&!immediateEnemy){decline();return;}
 const plan=temporalStasisRoom1061.offer(g,request,{immediateEnemy,prior:phaseArcaneReactions1061(job),priorPosition:job.vaelisReactionPosition1061});
 if(!plan||[...plays.values()].some(play=>play.cardUid===plan.cardUid||play.target===plan.target||play.hitId===plan.hitId)||
    [...r.enemyChoices1074.values()].some(choice=>choice.jobToken===job.token&&!choice.result&&choice.temporalStasis1061?.hitId===plan.hitId)){
  decline();return;
 }
 const source=enemyWorld1074.find(g,plan.enemyId).en;
 const choice={id,hero:rule.hero,ability:rule.ability,prompt:`${source.name} would reduce ${plan.target} to 0 Health. Leave the battlefield at 1 Health?`,
  options:[{id:'stasis',label:`Play Temporal Stasis (${plan.cost} Action${plan.cost===1?'':'s'})`},{id:'decline',label:'Decline Reaction'}],
  hand:[],jobToken:job.token,resolverRole:job.resolverRole,temporalStasis1061:{id,...plan}};
 rememberEnemyChoice1074(r,choice);offerEnemyChoice1074(r,rn,choice);
}
function validateTemporalStasisPhase1061(job,before,next,{immediate=false}={}){
 const rule=temporalStasis1061,plays=job?.temporalStasisPlays1061||new Map(),uses=phaseTemporalStasisPlays1061(job);
 if(!isDeepStrictEqual(next[rule.proofField]||{},Object.fromEntries(plays)))
  return 'The Enemy job must settle each approved Temporal Stasis card and target.';
 for(const hero of party3300(before)){
  const previous=statusRules33627.body(before,hero)?.[rule.field],use=uses.find(play=>play.target===hero),unit=statusRules33627.body(next,hero);
  const offBoard=use?.stasis||previous;
  if(!isDeepStrictEqual(unit?.[rule.field],offBoard))return 'Temporal Stasis requires an owner-approved defeat or a registered return.';
  if(offBoard){
   const location=statusRules33627.position(next,hero);
   if(unit?.hp!==1||location?.x!==rule.offBoardCoordinate||location?.y!==rule.offBoardCoordinate)
    return 'A Hero in Temporal Stasis stays off the battlefield at 1 Health.';
   unit.actions=0;
  }
 }
 if(!uses.length)return null;
 const prior=heroCardZones3310(before,rule.hero),zones=heroCardZones3310(next,rule.hero);
 for(const {cardUid,staffEncounter} of uses){
  const card=priorArcaneCard1061(job,prior,cardUid);
  const mayReshuffle=!immediate&&next.round>before.round&&prior.deck.length<=5;
  const cards=mayReshuffle?[...zones.hand,...zones.deck,...zones.discard]:zones.discard;
  const found=cards.filter(row=>row.uid===cardUid);
  if(!card||found.length!==1||!isDeepStrictEqual(found[0],card)||
     !mayReshuffle&&[...zones.hand,...zones.deck].some(row=>row.uid===cardUid))return 'Temporal Stasis must spend the exact physical Reaction card.';
  if(staffEncounter&&enemyWorld1074.scope(before)===enemyWorld1074.scope(next))
   statusRules33627.body(next,rule.hero).apprenticeStaffUsedEncounter32611=staffEncounter;
 }
 const cost=phaseArcaneReactions1061(job).reduce((sum,play)=>sum+(play.cost??1)+(play.moveCost||0),0);
 if(immediate&&getHeroActions3300(next,rule.hero)>getHeroActions3300(before,rule.hero)-cost)
  return 'Vaelis must pay the approved Temporal Stasis Actions.';
 delete next[rule.proofField];
 return null;
}
function phaseBlinkOffer1061(r,g,job,request){
 const immediate=job===r.enemyActivation1074,immediateEnemy=immediate?enemyWorld1074.find(g,job.enemyId,false)?.en.roomEnemyId3301:null;
 if(immediate&&!immediateEnemy)return null;
 return blinkRoom1061.offer(g,request,{immediateEnemy,prior:phaseArcaneReactions1061(job),priorPosition:job.vaelisReactionPosition1061});
}
function blinkChoice1061(r,rn,ws,id,cmd,g,reject){
 const rule=blink1061,hero=rule.hero,job=equipmentReactionJob1061(r,ws,cmd,g),request=cmd.blink1061;
 if(!job||cmd.targetId!==hero||!request||request.enemyId!==cmd.sourceUid){
  reject('Blink requires Vaelis’s choice during the current Enemy Attack.');return;
 }
 const decline=()=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,hero,optionId:'decline'}});
 const plays=job.blinkPlays1061??=new Map();
 if([...plays.values()].some(play=>play.hitId===request.hitId)||
    [...r.enemyChoices1074.values()].some(choice=>choice.jobToken===job.token&&!choice.result&&choice.blink1061?.hitId===request.hitId)){
  decline();return;
 }
 const plan=phaseBlinkOffer1061(r,g,job,request);
 if(!plan){decline();return;}
 const {options:destinations,...proof}=plan;
 const options=destinations.map(move=>{
  const actions=plan.cost+move.moveCost,name=g.tiles[move.tileKey].name||move.tileKey;
  return {id:move.tileKey,label:`Blink to ${name} (${actions} Action${actions===1?'':'s'})`,blink:move};
 });
 const enemy=enemyWorld1074.find(g,proof.enemyId,false).en;
 const choice={id,hero,ability:rule.ability,prompt:`${enemy.name} targets Vaelis. Move to a connected Location before the Attack?`,
  options:[...options,{id:'decline',label:'Decline Reaction'}],hand:[],jobToken:job.token,resolverRole:job.resolverRole,
  blink1061:proof,blinkRequest1061:request};
 rememberEnemyChoice1074(r,choice);offerEnemyChoice1074(r,rn,choice);
}
function validateBlinkPhase1061(job,before,next,{immediate=false}={}){
 const rule=blink1061,plays=job?.blinkPlays1061||new Map();
 if(!isDeepStrictEqual(next[rule.proofField]||{},Object.fromEntries(plays)))
  return 'The Enemy job must apply the exact approved Blink cards and destinations.';
 if(!plays.size)return null;
 const prior=heroCardZones3310(before,rule.hero),zones=heroCardZones3310(next,rule.hero);
 for(const {cardUid,drawUid,staffEncounter} of plays.values()){
  const card=priorArcaneCard1061(job,prior,cardUid);
  const mayReshuffle=!immediate&&next.round>before.round&&prior.deck.length<=5;
  const finalCards=mayReshuffle?[...zones.hand,...zones.deck,...zones.discard]:zones.discard;
  const found=finalCards.filter(row=>row.uid===cardUid);
  if(!card||found.length!==1||!isDeepStrictEqual(found[0],card)||
     !mayReshuffle&&[...zones.hand,...zones.deck].some(row=>row.uid===cardUid))
   return 'Blink must use the approved physical Reaction card.';
  if(immediate&&drawUid&&!zones.hand.concat(zones.discard).some(row=>row.uid===drawUid))
   return 'Blink must draw the approved card on entering an Arcane Location.';
  if(staffEncounter&&enemyWorld1074.scope(before)===enemyWorld1074.scope(next))
   statusRules33627.body(next,rule.hero).apprenticeStaffUsedEncounter32611=staffEncounter;
 }
 const cost=phaseArcaneReactions1061(job).reduce((sum,play)=>sum+(play.cost??1)+(play.moveCost||0),0);
 if(immediate&&getHeroActions3300(next,rule.hero)>getHeroActions3300(before,rule.hero)-cost)
  return 'Vaelis must pay the approved Blink and Arcane Reaction Actions.';
 const [lastId,last]=[...plays].at(-1);
 if(immediate&&last.endsAttack){
  const shadow=[...(job.wandReactionMoves1061?.values()||[])].find(move=>move.castId===lastId);
  if(enemyWorld1074.key(statusRules33627.position(next,rule.hero))!==(shadow?.tileKey||last.tileKey))
   return 'The ended Attack must retain Vaelis’s approved Blink destination.';
 }
 delete next[rule.proofField];
 return null;
}
function arcaneBarrierChoice1061(r,rn,ws,id,cmd,g,reject){
 const job=equipmentReactionJob1061(r,ws,cmd,g),request=cmd.arcaneBarrier1061,hero=arcaneBarrier1061.hero;
 if(!job||cmd.targetId!==hero||!request||!['offer','settle'].includes(request.stage)){
  reject('Arcane Barrier requires Vaelis’s choice during the current Enemy Attack.');return;
 }
 const answer=data=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,hero,...data}});
 const plays=job.arcaneBarrierPlays1061??=new Map(),immediate=job===r.enemyActivation1074;
 if(request.stage==='settle'){
  const entry=plays.get(request.choiceId);
  if(!entry){reject('This Arcane Barrier was not approved for the current Enemy Attack.');return;}
  if(entry.settled){
   if(!isDeepStrictEqual(entry.request,request)){reject('This Arcane Barrier has already resolved.');return;}
   answer({arcaneBarrier1061:entry.settled.receipt,...(job.phaseTidalPulls1061?.has(request.choiceId)?{tidalPullOffered:true}:{})});return;
  }
  const prior=[...plays.values()].map(({settled})=>settled?.receipt.retaliation).filter(Boolean)
   .concat(phaseEquipmentReactions1061(job).filter(play=>play.deepWounds));
  // Brace can consume a protection on the original attacker before Barrier's retaliation.
  const ignitions=[...(job.bracePlays?.values()||[])].map(play=>play.igniteProtection1061).filter(Boolean);
  let tidalOffer;
  const movedBefore=entry.proof.phaseTidalMoves;
  const onRetaliation=immediate||movedBefore==null?undefined:(trial,enemy,damage,turn)=>{
   tidalOffer=phaseTidalPullOffer1061(job,trial,hero,enemy,{source:request.choiceId,hpBefore:damage.hpBefore,turn,movedBefore});
  };
  const result=arcaneBarrierRoom1061.settle(g,entry.proof,request,{immediate,prior,ignitions,withRules:withEnemyRules1074,onRetaliation});
  if(!result){reject('Arcane Barrier must resolve against its original attacking Enemy.');return;}
  entry.request=clone3301(request);entry.settled=result;
  if(tidalOffer)(job.phaseTidalPulls1061??=new Map()).set(request.choiceId,tidalOffer);
  answer({arcaneBarrier1061:result.receipt,...(tidalOffer?{tidalPullOffered:true}:{})});return;
 }
 const previous=[...plays.values()].map(entry=>entry.proof);
 if(previous.some(proof=>proof.hitId===request.hitId)||
    [...r.enemyChoices1074.values()].some(choice=>choice.jobToken===job.token&&choice.arcaneBarrier1061?.hitId===request.hitId&&!choice.result)){
  answer({optionId:'decline'});return;
 }
 const immediateEnemy=immediate?enemyWorld1074.find(g,job.enemyId,false)?.en.roomEnemyId3301:null;
 if(immediate&&!immediateEnemy){answer({optionId:'decline'});return;}
 const proof=arcaneBarrierRoom1061.offer(g,request,{immediateEnemy,plays:previous,
  otherReactions:[...(job.spellReflectionPlays1061?.values()||[]),...phaseBlinkPlays1061(job),...phaseShiftPlays1061(job)],priorPosition:job.vaelisReactionPosition1061});
 if(!proof){answer({optionId:'decline'});return;}
 const enemy=enemyWorld1074.find(g,proof.enemyId,false).en;
 const choice={id,hero,ability:'H004-007.ArcaneBarrier',prompt:`${enemy.name} attacks ${proof.defender} in Vaelis’s Location. Play Arcane Barrier?`,
  options:[{id:'barrier',label:`Play Arcane Barrier (${proof.cost===0?'0 Actions':'1 Action'})`},{id:'decline',label:'Decline Reaction'}],hand:[],
  jobToken:job.token,resolverRole:job.resolverRole,arcaneBarrier1061:{...proof,choiceId:id,
   ...(request.command===undefined?{phaseTidalMoves:Math.max(0,(request.route?.length||1)-1)}:{})}};
 rememberEnemyChoice1074(r,choice);offerEnemyChoice1074(r,rn,choice);
}
function validateArcaneBarrierPhase1061(job,before,next,{immediate=false}={}){
 const rule=arcaneBarrier1061,plays=job?.arcaneBarrierPlays1061||new Map();
 const expected=Object.fromEntries([...plays].map(([id,entry])=>[id,entry.settled?.receipt]));
 if([...plays.values()].some(entry=>!entry.settled)||!isDeepStrictEqual(next[rule.proofField]||{},expected))
  return 'The Enemy job must apply the exact approved Arcane Barrier reactions.';
 if(!plays.size)return null;
 const zones=heroCardZones3310(next,rule.hero),prior=heroCardZones3310(before,rule.hero);
 const enemies=enemyMap3301(next),defeats=[];
 let blood,drain,staffEncounter,totalCost=0;
 for(const {settled:{receipt,requiresAbsent}} of plays.values()){
  totalCost+=receipt.cost??rule.cost;
  if(receipt.staffEncounter)staffEncounter=receipt.staffEncounter;
  const {cardUid,retaliation}=receipt,card=priorArcaneCard1061(job,prior,cardUid),copies=zones.discard.filter(row=>row.uid===cardUid);
  if(!card||copies.length!==1||!isDeepStrictEqual(copies[0],card)||[...zones.hand,...zones.deck].some(row=>row.uid===cardUid))
   return 'Vaelis must discard the approved physical Arcane Barrier.';
  const after=Number(enemies.get(receipt.enemyId)?.enemy.hp||0);
  if(requiresAbsent&&after>0||retaliation&&after>retaliation.hpAfter)return 'The Enemy job must include the approved Arcane Barrier damage.';
  if(retaliation?.credited)defeats.push({hero:rule.hero,enemyId:retaliation.enemyId,reaction:'Arcane Barrier',reward:{}});
  blood=retaliation?.vampiric?.effects?.blood||blood;
  drain=retaliation?.vampiric?.effects?.lifeDrain||drain;
 }
 if(immediate&&getHeroActions3300(next,rule.hero)>getHeroActions3300(before,rule.hero)-totalCost)
  return 'Vaelis must pay the approved Arcane Barrier Actions.';
 if(enemyWorld1074.scope(before)===enemyWorld1074.scope(next)){
  const store=enemyWorld1074.state(next);
  if(staffEncounter)statusRules33627.body(next,rule.hero).apprenticeStaffUsedEncounter32611=staffEncounter;
  const effects=blood&&store.effects.filter(effect=>enemyWorld1074.effectKey(effect)===enemyWorld1074.effectKey(blood));
  if(blood&&(effects.length!==1||!isDeepStrictEqual(effects[0],blood))||drain&&store.receipts.lifeDrain1061?.[rule.hero]!==drain.turn)
   return 'The Enemy job must retain Arcane Barrier’s approved Vampiric Longsword effects.';
 }
 const error=equipmentReactionResultError1061(before,next,defeats);
 if(error)return error;
 delete next[rule.proofField];
 return null;
}
function arcaneWardEntryChoice1061(r,rn,ws,id,cmd,g,reject){
 const job=equipmentReactionJob1061(r,ws,cmd,g),hit=cmd.arcaneWardEntry1061,hero=arcaneWard1061.hero;
 if(!job||cmd.targetId!==hero||!hit||typeof hit.enemyId!=='string'||!Array.isArray(hit.route)){
  reject('Arcane Ward requires the current room rules worker and an actual Enemy entry.');return;
 }
 const answer=play=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,
  wardEntry:play?.result??null,divineResolve:play?.reward??null}});
 const previous=job.arcaneWardEntry1061;
 if(previous){answer(isDeepStrictEqual(previous.hit,hit)?previous:null);return;}
 const ward=arcaneWard1061.active(g),source=enemyMap3301(g).get(hit.enemyId);
 const immediateEnemy=job===r.enemyActivation1074&&enemyWorld1074.find(g,job.enemyId,false)?.en.roomEnemyId3301;
 if(!ward||!source||ward.id!==hit.wardId||ward.locationKey!==hit.tileKey||
    job===r.enemyActivation1074&&immediateEnemy!==hit.enemyId||
    !Number.isSafeInteger(hit.beforeHp)||hit.beforeHp<=0||hit.beforeHp>Number(source.enemy.hp)||
    phaseDivineResolveDefeats1061(job).some(play=>play.enemyId===hit.enemyId)||
    equipmentReactionRepeatDefeat1061(job,{defeated:true,enemyId:hit.enemyId})){
  answer(null);return;
 }
 const route=dragonfireOverwatch1061.enemyEntryRoute(g,hit.enemyId,hit.route);
 if(!route||route.at(-1)!==hit.tileKey||route.slice(1,-1).includes(hit.tileKey)){
  answer(null);return;
 }
 const from=route.at(-2),trial=clone3301(g),enemy=enemyMap3301(trial).get(hit.enemyId).enemy;
 trial.tiles[source.tileKey].enemies=trial.tiles[source.tileKey].enemies.filter(other=>other!==enemy);
 (trial.tiles[hit.tileKey].enemies??=[]).push(enemy);
 const snare=trial.tiles[hit.tileKey].snare32526;
 if(snare)snares33622.enter(trial,hit.tileKey,enemy,{fromKey:from});
 if(enemy.hp>0&&trial.tiles[hit.tileKey].caltrops>0)
  withEnemyRules1074(trial,()=>enemyWorld1074.entryLoot1061(trial,enemy));
 if(Number(enemy.hp)!==hit.beforeHp){answer(null);return;}
 const result=withEnemyRules1074(trial,()=>arcaneWard1061.enter(trial,enemy,from,hit.tileKey));
 if(!result){answer(null);return;}
 const reward=result.credited&&stagePhaseDivineResolve1061(g,job,trial,hero,enemy);
 const play={hit:clone3301(hit),result,reward:reward||null};
 job.arcaneWardEntry1061=play;answer(play);
}
function validateArcaneWardPhase1061(job,before,next){
 const play=job?.arcaneWardEntry1061,expected=play?play.result.ward:arcaneWard1061.active(before);
 if(!isDeepStrictEqual(next[arcaneWard1061.field]??null,expected))return 'The phase must apply exactly the approved Arcane Ward entry.';
 if(!play)return null;
 const {result,reward}=play;
 if(Number(enemyMap3301(next).get(result.enemyId)?.enemy.hp||0)>result.afterHp)
  return 'The phase must include the approved Arcane Ward damage.';
 if(result.credited){
  const error=equipmentReactionResultError1061(before,next,[{...result,reward:reward||{},reaction:'Arcane Ward'}]);
  if(error)return error;
 }
 if(result.vampiricDefeat1061&&enemyWorld1074.scope(before)===enemyWorld1074.scope(next)){
  const {blood}=result.vampiricDefeat1061;
  const effects=enemyWorld1074.state(next).effects.filter(effect=>enemyWorld1074.effectKey(effect)===enemyWorld1074.effectKey(blood));
  if(effects.length!==1||!isDeepStrictEqual(effects[0],blood))
   return 'The phase must retain the approved Blood Hunger from the Arcane Ward defeat.';
 }
 return null;
}
function resolveQ058CrisisWard1061(job,before,next){
 if(job?.arcaneWardEntry1061)return null;
 const arrival=arcaneWard1061.q058CrisisArrivals(next);
 if(!arrival||arrival.round!==before.round||!arcaneWard1061.ready(before,null,arrival.tileKey))return null;
 const priorTrap=before.tiles[arrival.tileKey]?.snare32526;
 const trapSpent=priorTrap&&!next.tiles[arrival.tileKey].snare32526;
 const existing=new Set(Object.values(before.tiles||{}).flatMap(tile=>(tile.enemies||[]).map(enemy=>enemy.enemyUid1074)));
 // The wave arrives after the Enemy Phase. Only fresh figures or a placement already affected by Set Snare are eligible.
 for(const [index,enemy] of arrival.enemies.entries()){
  const printed=enemyWorld1074.C.get(enemyWorld1074.enemyId(enemy));
  const conditions=statusRules33627.conditions(enemy);
  const snared=index===0&&trapSpent&&conditions.length===1&&statusRules33627.has(enemy,'Rooted');
  const uid=enemy.enemyUid1074;
  if(typeof uid!=='string'||!uid||existing.has(uid)||enemy.roomEnemyId3301||!printed||
     Number(enemy.max??enemy.maxHp)!==printed.hp||conditions.length&&!snared||Number(enemy.hp)!==printed.hp-(snared?2:0))
   return {error:'The Arcane Ward requires the exact fresh Q058 Crisis arrivals.'};
  existing.add(uid);
 }
 return withEnemyRules1074(next,()=>arcaneWard1061.enterQ058CrisisWave(next));
}
function snareDivineResolveChoice1061(r,rn,ws,id,cmd,g,reject){
 const job=equipmentReactionJob1061(r,ws,cmd,g),hit=cmd.snareDivineResolve1061,hero=cmd.targetId;
 if(!job||!hit||typeof hit.enemyId!=='string'||typeof hit.tileKey!=='string'||!Array.isArray(hit.route)){
  reject('Set Snare recovery requires the current room rules worker and the actual Enemy entry.');return;
 }
 const answer=reward=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,divineResolve:reward}});
 const plays=job.snareDivineResolvePlays1061??=new Map(),previous=plays.get(hit.tileKey);
 if(previous){
  if(previous.hero===hero&&isDeepStrictEqual(previous.hit,hit))answer(previous.reward);
  else answer(null);
  return;
 }
 const source=enemyMap3301(g).get(hit.enemyId),trap=g.tiles?.[hit.tileKey]?.snare32526;
 const immediateEnemy=job===r.enemyActivation1074&&enemyWorld1074.find(g,job.enemyId,false)?.en.roomEnemyId3301;
 if(!source||!trap||(trap.owner||'Rowan')!==hero||(trap.id||null)!==hit.snareId||
    job===r.enemyActivation1074&&immediateEnemy!==hit.enemyId||
    !Number.isSafeInteger(hit.beforeHp)||hit.beforeHp<1||hit.beforeHp>2||source.enemy.hp!==hit.beforeHp||
    !healingSummons33627.morningstarTarget(source.enemy)||
    phaseDivineResolveDefeats1061(job).some(play=>play.enemyId===hit.enemyId)||
    equipmentReactionRepeatDefeat1061(job,{defeated:true,enemyId:hit.enemyId})){
  answer(null);return;
 }
 const route=dragonfireOverwatch1061.enemyEntryRoute(g,hit.enemyId,hit.route);
 if(!route||route.at(-1)!==hit.tileKey||route.slice(1,-1).some(key=>g.tiles[key]?.snare32526)){
  answer(null);return;
 }
 const trial=clone3301(g),enemy=enemyMap3301(trial).get(hit.enemyId).enemy;
 trial.tiles[source.tileKey].enemies=trial.tiles[source.tileKey].enemies.filter(other=>other!==enemy);
 (trial.tiles[hit.tileKey].enemies??=[]).push(enemy);
 const triggered=snares33622.enter(trial,hit.tileKey,enemy,{fromKey:route.at(-2)});
 const reward=triggered.killed&&stagePhaseDivineResolve1061(g,job,trial,hero,enemy);
 if(reward)plays.set(hit.tileKey,{hero,enemyId:hit.enemyId,tileKey:hit.tileKey,reward,reaction:'Set Snare',hit:clone3301(hit)});
 answer(reward||null);
}
function equipmentReactionRepeatDefeat1061(job,play){
 return play.defeated&&phaseEquipmentReactions1061(job).some(prior=>prior.defeated&&prior.enemyId===play.enemyId);
}
function steelLongswordRiposteChoice1061(r,rn,ws,id,cmd,g,reject){
 const job=equipmentReactionJob1061(r,ws,cmd,g),hit=cmd.steelLongswordRiposte1061;
 if(!job){reject('Riposte requires the current Enemy phase or immediate activation worker.');return}
 const immediate=job===r.enemyActivation1074;
 const immediateEnemyId=immediate?enemyWorld1074.find(g,job.enemyId,false)?.en.roomEnemyId3301:null;
 if(immediate&&!immediateEnemyId){reject('The original immediate Enemy attacker is no longer in play.');return}
 const answer=riposte=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,riposte}});
 const previous=job.steelLongswordRiposte1061;
 if(previous){
  if(previous.receipt.hero===cmd.targetId&&isDeepStrictEqual(hit,previous.hit)){answer(previous.receipt);return}
  reject('Steel Longsword’s Riposte has already settled this round.');return;
 }
 const result=steelLongswordRiposte1061.verify(g,cmd.targetId,hit,{withRules:withEnemyRules1074,immediateEnemyId});
 if(result.error){reject(result.error);return}
 job.steelLongswordRiposte1061={...result,hit:clone3301(hit)};
 if(result.credited)rememberPhaseTrophyHunterDefeat1061(g,job,result.receipt);
 answer(result.receipt);
}
function duelistRapierRipostes1061(job){
 return [...(job?.duelistRapierRipostes1061?.values()||[])];
}
function duelistRapierRiposteChoice1061(r,rn,ws,id,cmd,g,reject){
 const job=equipmentReactionJob1061(r,ws,cmd,g),hero=cmd.targetId,hit=cmd.duelistRapierRiposte1061;
 if(!job||!hit||hit.enemyId!==cmd.sourceUid){reject('Riposte Master needs the current Enemy Attack and its original attacker.');return}
 const immediate=job===r.enemyActivation1074;
 const immediateEnemyId=immediate?enemyWorld1074.find(g,job.enemyId,false)?.en.roomEnemyId3301:null;
 if(immediate&&!immediateEnemyId){reject('The original immediate Enemy attacker is no longer in play.');return}
 const decline=reason=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,optionId:'decline',reason}});
 const plays=job.duelistRapierRipostes1061??=new Map(),attempted=job.duelistRapierHits1061??=new Set();
 const hitKey=JSON.stringify([hero,hit.hitId]);
 if(plays.has(hero)||attempted.has(hitKey)){decline();return}
 const result=steelLongswordRiposte1061.verify(g,hero,hit,{withRules:withEnemyRules1074,immediateEnemyId,duelist:true});
 if(result.error){decline(result.error);return}
 attempted.add(hitKey);
 const name=enemyWorld1074.C.byId[enemyWorld1074.enemyId(enemyWorld1074.find(g,hit.enemyId,false).en)].name;
 const choice={id,hero,ability:'EQ010.RiposteMaster',prompt:`${name} finished a melee Attack. Spend 1 Action on a Basic Attack against it?`,
  options:[{id:'riposte',label:'Riposte Master (1 Action)'},{id:'decline',label:'Decline Reaction'}],hand:[],
  jobToken:job.token,resolverRole:job.resolverRole,duelistRapierRiposte1061:result};
 rememberEnemyChoice1074(r,choice);offerEnemyChoice1074(r,rn,choice);
}
function validatePhaseDuelistRapierRiposte1061(job,before,next,braceRewards,{immediate=false}={}){
 const field=enemyWorld1074.duelistRapierRiposteField,plays=duelistRapierRipostes1061(job);
 const expected=clone3301(before[field]||{});
 for(const play of plays)expected[play.receipt.hero]=play.receipt;
 if(!isDeepStrictEqual(next[field]||{},expected))return 'The Enemy phase must include exactly the approved Riposte Master receipt.';
 for(const {receipt,defeated} of plays){
  const victim=enemyMap3301(next).get(receipt.enemyId)?.enemy;
  if(Number(victim?.hp||0)>receipt.hpAfter||defeated&&Number(victim?.hp||0)>0)
   return 'The Enemy phase did not apply the approved Basic Attack against the original attacker.';
  if(immediate&&getHeroActions3300(next,receipt.hero)>receipt.heroActionsAfter)
   return 'Riposte Master must spend its approved saved Action.';
 }
 return equipmentReactionResultError1061(before,next,plays.filter(play=>play.credited).map(({receipt})=>({
  hero:receipt.hero,enemyId:receipt.enemyId,reaction:'Riposte Master',reward:{used:false},
 })),braceRewards);
}
function validatePhaseSteelLongswordRiposte1061(job,before,next,braceRewards){
 const field=enemyWorld1074.steelLongswordRiposteField,play=job?.steelLongswordRiposte1061;
 const expected=play?.receipt??before[field]??null;
 if(!isDeepStrictEqual(next[field]??null,expected))return 'The Enemy phase must include exactly the approved Steel Longsword Riposte.';
 if(!play?.defeated)return null;
 if(Number(enemyMap3301(next).get(expected.enemyId)?.enemy?.hp||0)>0)
  return 'The Enemy phase must include the attacker defeated by Steel Longsword Riposte.';
 if(play.credited)return equipmentReactionResultError1061(before,next,[{
  hero:expected.hero,enemyId:expected.enemyId,reaction:'Steel Longsword Riposte',reward:{used:false},
 }],braceRewards);
 return null;
}
function shieldBashChoice1061(r,rn,ws,id,cmd,g,reject){
 const immediate=r.enemyActivation1074,job=equipmentReactionJob1061(r,ws,cmd,g);
 const hero=cmd.targetId;
 if(!job){reject('Shield Bash requires the current room rules worker and the affected Hero.');return}
 const answer=(reward={used:false,heal:0,encounter:null})=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,hero,optionId:'decline',reward}});
 const plays=job.shieldBashes1061??=new Map();
 const activeEnemyId=immediate&&(enemyWorld1074.find(g,immediate.enemyId)?.en.roomEnemyId3301||immediate.enemyId);
 const play=spikedShield1061.verify(g,hero,cmd.shieldBash,{
  withRules:withEnemyRules1074,encounter:divineResolveCombatEncounter1061,priorUses:phaseDivineResolveUses1061(job),
  phaseToken:enemyWorld1074.phaseToken(g),immediate:!!immediate,activeEnemyId,
 });
 if(play.error){
  if(enemyWorld1074.bloodletterAxe(g,hero)||cmd.shieldBash?.deepWoundsRolls1061!==undefined)reject(play.error);
  else answer();
  return;
 }
 const key=JSON.stringify([hero,play.turnId]);
 if(plays.has(key)||equipmentReactionRepeatDefeat1061(job,play)){answer();return}
 play.reaction='Shield Bash';
 plays.set(key,play);
 if(play.credited)rememberPhaseTrophyHunterDefeat1061(g,job,{
  hero:play.hero,enemyId:play.enemyId,hpBefore:cmd.shieldBash.enemyHpBefore,hpAfter:cmd.shieldBash.enemyHpAfter,
 });
 const choice={id,hero,ability:'EQ080.BrutalCounter',prompt:'Brutal Counter: you may Push the attacker to a connected Location.',
  options:[{id:'decline',label:'Decline Push'},...play.options],hand:[],jobToken:job.token,resolverRole:job.resolverRole,shieldBash1061:play};
 rememberEnemyChoice1074(r,choice);
 if(!play.options.length){choice.result={id,hero,optionId:'decline',reward:play.reward};answer(play.reward);return}
 offerEnemyChoice1074(r,rn,choice);
}
function phaseArcLightningOffer1061(g,trial,source,job,hero,id,damage,data,cardUid){
 const W=enemyWorld1074,tileKey=data.enemyKey;
 const attack={attackerId:hero,attackerKind:'hero',isAttack:false,weaponAttack:false,damageType:'Lightning',eventId:id,
  arcLightningCardUid1061:cardUid};
 const ability=W.secondaryLightningAbility(trial,attack);
 if(!ability||!heroHpRead3303(trial,hero)||ability==='Static Focus'&&
    [...(job.phaseArcLightning1061?.values()||[])].some(play=>play.hero===hero&&play.ability===ability&&play.result))return null;
 const routes=data.arcLightningRoutes1061??{};
 if(!routes||typeof routes!=='object'||Array.isArray(routes)||Object.keys(routes).length>200)
  return {error:'Arc Lightning requires the current Enemy locations.'};
 const primary=W.find(g,data.enemyId,false);
 if(primary?.key!==tileKey&&dragonfireOverwatch1061.enemyEntryRoute(g,data.enemyId,routes[data.enemyId])?.at(-1)!==tileKey)
  return {error:'Arc Lightning requires the attacker’s verified Location.'};
 const approved=phaseEquipmentReactions1061(job);
 for(const [enemyId,{enemy,tileKey:from}] of enemyMap3301(trial)){
  if(enemy===source)continue;
  if(approved.some(play=>play.enemyId===enemyId&&play.defeated)){
   enemy.hp=0;continue;
  }
  const earlier=[...approved].reverse().find(play=>play.enemyId===enemyId&&Number.isSafeInteger(play.hpAfter));
  if(earlier)enemy.hp=earlier.hpAfter;
  const route=routes[enemyId],to=Array.isArray(route)&&route.at(-1);
  if(!to||to===from||from!==tileKey&&to!==tileKey)continue;
  if(dragonfireOverwatch1061.enemyEntryRoute(g,enemyId,route)?.at(-1)!==to)
   return {error:'Arc Lightning needs a legal route for an Enemy that changed Locations.'};
  trial.tiles[from].enemies=trial.tiles[from].enemies.filter(unit=>unit!==enemy);
  trial.tiles[to].enemies.push(enemy);
 }
 const options=W.arcLightningTargets(trial,tileKey,source,attack,damage).map(enemy=>{
  const targetId=W.arcLightningTargetId(trial,enemy),preview=clone3301(trial);
  const hit=withEnemyRules1074(preview,()=>W.resolveArcLightning(preview,tileKey,W.find(preview,data.enemyId,true)?.en,
   attack,damage,targetId));
  return {id:targetId,label:enemy.name+' — '+enemy.hp+' HP',receipt:hit,
   credited:!!hit?.defeated&&!enemy.noXp1074&&!enemy.noLoot1074};
 });
 return options.length?{options,ability}:null;
}
function phaseArcLightningResult1061(play,option){
 play.result={...option.receipt,hero:play.hero,credited:option.credited,reaction:play.ability,reward:{used:false}};
 return option.receipt;
}
function offerPhaseArcLightningChoice1061(r,rn,job,id,play){
 (job.phaseArcLightning1061??=new Map()).set(id,play);
 const choice={id,hero:play.hero,ability:play.ability==='Static Focus'?'EQ122.StaticFocus':'EQ070.ArcLightning',
  prompt:'Choose another Enemy in the same Location to suffer 1 Lightning Damage.',
  options:play.options.map(({id,label})=>({id,label})),hand:[],jobToken:job.token,resolverRole:job.resolverRole,
  phaseArcLightning1061:true};
 rememberEnemyChoice1074(r,choice);
 return choice;
}
function validatePhaseArcLightning1061(job,next){
 const field=enemyWorld1074.arcLightningPhaseField,receipts={},finalEnemies=enemyMap3301(next);
 for(const [id,{result}] of job?.phaseArcLightning1061||[]){
  if(!result)return 'Wait for the Wand of Sparks wielder’s Arc Lightning choice.';
  const {hero,credited,reaction,reward,...receipt}=result;
  receipts[id]=receipt;
  if(Number(finalEnemies.get(receipt.enemyId)?.enemy?.hp||0)>receipt.hpAfter)
   return 'The Enemy job must apply the approved Arc Lightning damage.';
 }
 if(!isDeepStrictEqual(next[field]||{},receipts))return 'The Enemy job must include exactly the approved Arc Lightning damage.';
 delete next[field];
 return null;
}
function stormwovenReprisalChoice1061(r,rn,ws,id,cmd,g,reject){
 const job=equipmentReactionJob1061(r,ws,cmd,g),hero=cmd.targetId;
 if(!job){reject('Static Reprisal requires the current room rules worker and the affected Hero.');return}
 const answer=(play,tidalPullOffered=false,arcLightning=null)=>{
  const result={id,hero,optionId:'decline',used:!!play,reward:play?.reward??{used:false,heal:0,encounter:null},
   ...(tidalPullOffered?{tidalPullOffered:true}:{}),...(arcLightning?{phaseArcLightning1061:arcLightning}:{})};
  if(play)rememberEnemyChoice1074(r,{id,hero,jobToken:job.token,resolverRole:job.resolverRole,result});
  send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:result});
 };
 const plays=job.stormwovenReprisals1061??=new Map();
 if(plays.has(hero)||enemyWorld1074.stormwovenUsed(g,hero)){answer();return}
 const immediate=job===r.enemyActivation1074;
 let tidalOffer,arcOffer;
 const sameSource=cmd.stormwovenReprisal?.enemyId===cmd.sourceUid;
 const wand=statusRules33627.wearWeapon(g,hero,'EQ070');
 if(wand&&!sameSource){reject('Arc Lightning requires the original Enemy’s approved Stormwoven damage.');return}
 const onLightning=wand?
  (trial,enemy,{damage})=>{arcOffer=phaseArcLightningOffer1061(g,trial,enemy,job,hero,id,damage,cmd.stormwovenReprisal);}:undefined;
 const onRetaliation=!immediate&&tridentOfTheTides1061.weapon(g,hero)&&sameSource
  ?(trial,enemy,damage)=>{tidalOffer=phaseTidalPullOffer1061(job,trial,hero,enemy,{source:id,...damage});}:undefined;
 const play=spikedShield1061.verifyReprisal(g,hero,cmd.stormwovenReprisal,{
  withRules:withEnemyRules1074,encounter:divineResolveCombatEncounter1061,
  priorUses:phaseDivineResolveUses1061(job),immediate,onRetaliation,onLightning,
 });
 if(arcOffer?.error){reject(arcOffer.error);return}
 if(play.error){
  if(enemyWorld1074.bloodletterAxe(g,hero)||cmd.stormwovenReprisal?.deepWoundsRolls1061!==undefined)reject(play.error);
  else answer();
  return;
 }
 if(equipmentReactionRepeatDefeat1061(job,play)){answer();return}
 plays.set(hero,{...play,reaction:'Static Reprisal',round:job.round});
 if(tidalOffer)(job.phaseTidalPulls1061??=new Map()).set(id,tidalOffer);
 if(!arcOffer){answer(play,!!tidalOffer);return}
 const arcPlay={hero,reward:play.reward,options:arcOffer.options,ability:arcOffer.ability,tidalPullOffered:!!tidalOffer};
 const choice=offerPhaseArcLightningChoice1061(r,rn,job,id,arcPlay);
 if(arcPlay.options.length===1){answer(play,!!tidalOffer,phaseArcLightningResult1061(arcPlay,arcPlay.options[0]));return}
 offerEnemyChoice1074(r,rn,choice);
}
function equipmentReactionResultError1061(before,next,defeats,braceRewards=[]){
 if(!defeats.length)return null;
 const enemies=enemyMap3301(next),kills=new Map();
 for(const play of defeats){
  if(Number(enemies.get(play.enemyId)?.enemy?.hp||0)>0)return 'The result did not include the resolved '+play.reaction+' defeat.';
  if(play.reaction==='Set Snare'&&next.tiles?.[play.tileKey]?.snare32526)return 'The result did not consume the resolved Set Snare token.';
  if(play.reward.used&&(!Array.isArray(next.divineResolve1061)||!next.divineResolve1061.includes(play.reward.encounter)))
   return 'The result did not include Divine Resolve from '+play.reaction+'.';
  kills.set(play.hero,(kills.get(play.hero)||0)+1);
 }
 if(kills.has('Aldric'))kills.set('Aldric',kills.get('Aldric')+braceRewards.length);
 for(const [hero,count] of kills){
  if(Number(next.heroKills3259?.[hero]||0)-Number(before.heroKills3259?.[hero]||0)<count)
   return 'The result did not include the '+defeats.find(play=>play.hero===hero).reaction+' kill credit.';
 }
 return null;
}
function phaseBloodletterCounters1061(job){
 return [job?.bracePlays,job?.lyraPlays1061,job?.postDamageCounterPlays1061].flatMap(plays=>[...(plays?.values()||[])]);
}
function phaseCounterWounds1061(job){
 return [
  ...phaseBloodletterCounters1061(job).map(play=>play.settled),
  ...phaseEquipmentReactions1061(job),
  ...(job?.automaticCountermeasurePlays1061?.values()||[]),
  ...Array.from(job?.spellReflectionPlays1061?.values()||[],play=>play.retaliation),
 ].map(play=>play?.deepWounds).filter(Boolean);
}
function validatePhaseBloodletter1061(job,before,next){
 if(phaseBloodletterCounters1061(job).some(play=>play.bloodletterCounterRejected1061||
    play.counter&&enemyWorld1074.bloodletterAxe(before,'Aldric')&&!play.settled||
    play.bloodletterCounterRequired1061&&!play.settled))
  return 'The Enemy job must settle the approved Bloodletter Axe counterattack.';
 const barriers=[...(job?.arcaneBarrierPlays1061?.values()||[])].flatMap(({settled})=>{
  const retaliation=settled?.receipt.retaliation;
  return retaliation?.deepWounds?[{enemyId:retaliation.enemyId,...retaliation.deepWounds}]:[];
 });
 return bloodletter1061.phaseError(before,next,phaseCounterWounds1061(job).concat(barriers));
}
function phaseDragonfireReceipts1061(job){
 return [job?.bracePlays,job?.dragonfireOverwatchPlays,job?.postDamageCounterPlays1061,job?.lyraPlays1061].flatMap(plays=>[...(plays?.values()||[])])
  .map(play=>play.settled?.dragonfire).filter(Boolean);
}
function phaseHeavyCrossbowPlays1061(job){
 return [job?.bracePlays,job?.dragonfireOverwatchPlays,job?.postDamageCounterPlays1061,job?.lyraPlays1061]
  .flatMap(plays=>[...(plays?.values()||[])]);
}
function phaseChannelAttacks1061(job){
 return phaseHeavyCrossbowPlays1061(job).filter(play=>play.settled?.channelAttack1061).map(({enemyId,settled})=>({
  ...settled.channelAttack1061,targetId:settled.strike?.targetId??enemyId,
  afterHp:settled.dragonfire?.afterHp??settled.afterHp??settled.channelBraceAfterHp??settled.strike?.afterHp,
 }));
}
function phaseStarterAttacks1061(job){
 return phaseHeavyCrossbowPlays1061(job).flatMap(({enemyId,settled})=>{
  const use=settled?.starterRiposte1061||settled?.openChannelOverwatch1061;
  return use?[{...use,targetId:settled.strike?.targetId??enemyId,afterHp:settled.afterHp??settled.strike?.afterHp}]:[];
 });
}
function phaseStarterSaveLabel1061(job){
 const use=phaseStarterAttacks1061(job)[0];
 if(!use)return null;
 if(use.weapon==='EQ136')return 'Open Channel';
 if(use.hero==='Aldric')return 'Brace';
 if(use.hero==='Lyra')return 'Uncanny Reflexes';
 return dragonfireCounter1061.rule(use.hero).name;
}
function phaseChannelHealthLimit1061(job,next,settled,targetId,afterHp){
 const use=settled.channelAttack1061||settled.starterRiposte1061||settled.openChannelOverwatch1061;
 const receipt=use?.receipt||(settled.arcaneBallistaCopy?settled.strike:null);
 if(!receipt)return afterHp;
 const healing=[...(job.dragonfireRecoveries1061?.values()||[])].map(entry=>entry.receipt);
 return dragonfireRecovery1061.healthLimit(next,{receipt,targetId,afterHp:settled.dragonfire?.afterHp??afterHp},healing);
}
function commitPhaseChannelAttacks1061(game,job){
 const scope=enemyWorld1074.scope(game);
 for(const {hero,scope:from,receipt} of phaseChannelAttacks1061(job))
  if(from===scope)enemyWorld1074.takeChannelAttack(game,hero,receipt,receipt.eventId);
}
function commitPhaseStarterAttacks1061(game,job){
 for(const {hero,scope,weapon,receipt} of phaseStarterAttacks1061(job))
  if(scope===enemyWorld1074.scope(game))enemyWorld1074.recordStarterAttackBonuses(game,hero,[weapon],receipt.eventId,receipt.round);
}
function phaseHeavyCrossbowLoads1061(job){
 const copies=phaseHeavyCrossbowPlays1061(job).map(play=>play.settled?.heavyCrossbowCopy);
 copies.push(job?.perfectRiposte1061?.heavyCrossbowCopy,job?.rageBeyondDeath1061?.attack?.copy);
 for(const hit of job?.legendaryBastionHits1061?.values()||[])copies.push(hit.attack?.copy);
 for(const hit of job?.lastCitadelHits1061?.values()||[])copies.push(hit.attack?.copy);
 return Object.fromEntries(copies.filter(Boolean).map(copy=>[copy,true]));
}
function projectPhaseHeavyCrossbow1061(g,job){
 const loads=phaseHeavyCrossbowLoads1061(job),field=heroAttackValue1074.explosiveCrossbowField;
 return Object.keys(loads).length?{...g,[field]:{...g[field],...loads}}:g;
}
function phaseArcaneBallistaPlays1061(job){
 const plays=[...(job?.dragonfireOverwatchPlays?.values()||[]),...(job?.lyraPlays1061?.values()||[]),
  ...(job?.postDamageCounterPlays1061?.values()||[])];
 for(const play of job?.bracePlays?.values()||[]){
  if(play.counter?.arcaneBallistaCopy)plays.push({hero:'Aldric',cardId:'H001-010',
   arcaneBallistaCopy:play.counter.arcaneBallistaCopy,settled:play.settled});
 }
 const riposte=job?.perfectRiposte1061?.receipt,copy=riposte?.arcaneBallistaCopy;
 if(copy){
  const hero=perfectRiposte1061.hero;
  plays.push({hero,arcaneBallistaCopy:copy,perfectRiposte:true,
   settled:{arcaneBallistaCopy:copy,strike:{hero,targetId:riposte.enemyId,eventId:riposte.eventId,afterHp:riposte.afterHp}}});
 }
 return plays.filter(play=>play.arcaneBallistaCopy);
}
function phaseArcaneBallistaSaveLabel1061(job){
 const play=phaseArcaneBallistaPlays1061(job)[0];
 if(!play)return null;
 if(play.cardId==='H001-010')return 'Arcane Ballista Brace';
 if(play.cardId==='H015-005')return 'Arcane Ballista Riposte';
 return play.hero==='Rowan'?'Arcane Ballista Overwatch':'Arcane Ballista Uncanny Reflexes';
}
function projectPhaseArcaneBallista1061(game,job){
 const field=heroAttackValue1074.arcaneBallistaField;
 for(const play of phaseArcaneBallistaPlays1061(job)){
  const copy=play.settled?.arcaneBallistaCopy;
  if(copy)(game[field]??={})[copy]=true;
 }
}
function validatePhaseArcaneBallista1061(job,before,next){
 const field=heroAttackValue1074.arcaneBallistaField,plays=phaseArcaneBallistaPlays1061(job);
 const projected={[field]:before[field]&&{...before[field]}};
 projectPhaseArcaneBallista1061(projected,job);
 if(!isDeepStrictEqual(next[field]||{},projected[field]||{})||plays.some(play=>play.settled?.arcaneBallistaCopy!==play.arcaneBallistaCopy))
  return 'The Enemy job must apply the authorized Arcane Ballista exhaustion.';
 const overwatches=plays.filter(play=>play.hero==='Rowan').length;
 if(overwatches&&getHeroActions3300(next,'Rowan')>getHeroActions3300(before,'Rowan')-overwatches)
  return 'Rowan must spend the saved general Action to fire Overwatch.';
 const riposte=plays.find(play=>play.perfectRiposte)?.settled;
 if(riposte){
  const {targetId,afterHp}=riposte.strike,enemy=enemyMap3301(next).get(targetId)?.enemy;
  if(enemy&&Number(enemy.hp)>phaseChannelHealthLimit1061(job,next,riposte,targetId,afterHp))
   return 'The result must include the approved Perfect Riposte damage.';
 }
 return null;
}
function phaseEncounterPiercingUses1061(job){
 const uses=[];
 const hits=[...(job?.legendaryBastionHits1061||[]),...(job?.lastCitadelHits1061||[])];
 if(job?.rageBeyondDeath1061)hits.push([garrukRageBeyondDeath1061.hero,job.rageBeyondDeath1061]);
 for(const [hero,hit] of hits){
  const pierce=hit.attack?.encounterPiercing1061;
  if(pierce)uses.push({hero,pierce,eventId:hit.hitId||hit.lossId});
 }
 return uses;
}
function projectPhaseReactionEquipment1061(g,job){
 const trial=clone3301(projectPhaseHeavyCrossbow1061(g,job));
 projectPhaseArcaneBallista1061(trial,job);
 for(const use of phaseEncounterPiercingUses1061(job))enemyWorld1074.rememberEncounterPiercing(trial,use.hero,use.pierce,use.eventId);
 commitPhaseChannelAttacks1061(trial,job);
 commitPhaseSunhammerReprisals1061(trial,job);
 commitPhaseStarterAttacks1061(trial,job);
 return trial;
}
function projectLegendaryBastion1061(game,job){
 const state=legendaryBastion1061.receipt(game);
 return state&&job?.legendaryBastionHits1061?.size
  ?{...state,hits:{...state.hits,...Object.fromEntries(job.legendaryBastionHits1061)}}:state??undefined;
}
function validatePhaseHeavyCrossbow1061(job,before,next,{immediate=false}={}){
 const field=heroAttackValue1074.explosiveCrossbowField;
 const heavyLoads=g=>Object.fromEntries(Object.entries(g[field]||{}).filter(([copy])=>copy==='EQ054'||copy.startsWith('EQ054:copy:')));
 if(!isDeepStrictEqual(heavyLoads(next),heavyLoads(projectPhaseHeavyCrossbow1061(before,job))))
  return 'The Enemy job must apply the authorized Heavy Crossbow load state.';
 const riposte=job?.perfectRiposte1061?.receipt;
 const expectedRiposte=riposte??before[perfectRiposte1061.field];
 if(!isDeepStrictEqual(next[perfectRiposte1061.field],expectedRiposte))return 'The Enemy job must preserve the approved Perfect Riposte.';
 const bastion=projectLegendaryBastion1061(before,job);
 if(!isDeepStrictEqual(next[legendaryBastion1061.field],bastion))
  return 'The Enemy job must settle the approved Legendary Bastion Reactions.';
 for(const hit of job?.legendaryBastionHits1061?.values()||[]){
  const attack=hit.attack,target=attack&&enemyWorld1074.find(next,attack.enemyId,true);
  if(target&&Number(target.en.hp)>attack.after)return 'The Enemy job must settle the approved Legendary Bastion damage.';
 }
 const C=legendaryBastion1061.lastCitadel,state=C.receipt(before),citadelHits=job?.lastCitadelHits1061;
 const expectedCitadel=state&&citadelHits?.size?{...state,hits:{...state.hits,...Object.fromEntries(citadelHits)}}:state??undefined;
 if(!isDeepStrictEqual(next[C.field],expectedCitadel))return 'The Enemy job must settle the approved Last Citadel Reactions.';
 for(const [hero,hit] of citadelHits||[]){
  const attack=hit.attack,target=attack&&enemyWorld1074.find(next,attack.enemyId,true);
  if(target&&Number(target.en.hp)>attack.after)return 'The Enemy job must settle the approved Last Citadel damage.';
  if(hit.cost&&immediate&&getHeroActions3300(next,hero)>hit.actionsAfter)return 'Last Citadel must spend its approved general Action.';
 }
 const rage=job?.rageBeyondDeath1061,expectedRage=rage??before[garrukRageBeyondDeath1061.field];
 if(!isDeepStrictEqual(next[garrukRageBeyondDeath1061.field],expectedRage))
  return 'The Enemy job must settle the approved Rage Beyond Death.';
 if(rage?.attack){
  const hit=rage.attack,target=enemyWorld1074.find(next,hit.enemyId,true);
  if(target&&Number(target.en.hp)>hit.after)
   return 'The Enemy job must settle the approved Rage Beyond Death damage.';
 }
 for(const play of phaseHeavyCrossbowPlays1061(job)){
  const approved=play.counter?.heavyCrossbowCopy??play.heavyCrossbowCopy;
  const disarmed=play.settled?.heavyCrossbowDisarmed===true&&statusRules33627.has(statusRules33627.body(next,play.hero),'Disarmed');
  if(approved&&!disarmed&&play.settled?.heavyCrossbowCopy!==approved)
   return 'The Enemy job must settle the approved Heavy Crossbow Attack.';
 }
 for(const {hero,pierce,eventId} of phaseEncounterPiercingUses1061(job)){
  if(pierce.scope!==enemyWorld1074.scope(next))continue;
  const confirmed=next.enemyRules1074?.receipts?.encounterPiercing1061?.[hero]?.[pierce.weapon]?.[pierce.encounter];
  if(confirmed?.eventId!==eventId)return 'The Enemy job must retain the approved first Armor bypass of the Encounter.';
 }
 return null;
}
function perfectRiposteChoice1061(r,rn,ws,id,cmd,g,reject){
 const job=equipmentReactionJob1061(r,ws,cmd,g),hero=perfectRiposte1061.hero,proof=cmd.perfectRiposte1061;
 const source=enemyWorld1074.find(g,cmd.sourceUid,false),unit=statusRules33627.body(g,hero),immediate=r.enemyActivation1074===job;
 if(!job||cmd.targetId!==hero||!source||!unit||!perfectRiposte1061.active(g)||!proof||
    immediate&&enemyWorld1074.find(g,job.enemyId)?.en!==source.en){reject('Perfect Riposte requires Lucien and the current resolved Enemy Attack.');return;}
 const answer=receipt=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,perfectRiposte:receipt}});
 const prior=job.perfectRiposte1061;
 if(prior){
  if(isDeepStrictEqual(prior.proof,proof))answer(prior.receipt);
  else reject('Perfect Riposte has already resolved this round.');
  return;
 }
 const W=enemyWorld1074,print=W.C.byId[W.enemyId(source.en)];
 const {hitId,heroHpBefore,heroHpAfter,heroKey,enemyKey,route,enemyHp,heroConditions,enemyConditions}=proof;
 const count=value=>Number.isSafeInteger(value)&&value>=0;
 if(proof.attackResolved!==true||!print||!dragonfireCounter1061.hitFromActivation(g,{enemy:source.en,printed:print},hitId,immediate)||
    !count(heroHpBefore)||!count(heroHpAfter)||heroHpBefore>Math.max(Number(unit.hp),statusRules33627.maxHp(g,hero))||
    !count(enemyHp)||enemyHp<=0||enemyHp>Math.max(Number(source.en.hp),Number(source.en.max||0),Number(print.hp||0))||
    heroKey!==W.key(statusRules33627.position(g,hero))||!g.tiles?.[enemyKey]||!Array.isArray(heroConditions)||!Array.isArray(enemyConditions)){
  reject('Perfect Riposte requires the original attacker, territory and resolved Health.');return;
 }
 const path=route===undefined?null:dragonfireOverwatch1061.enemyEntryRoute(g,cmd.sourceUid,route);
 if((route!==undefined||enemyKey!==source.key)&&path?.at(-1)!==enemyKey){reject('Perfect Riposte requires the original attacker’s legal entry.');return}
 const trial=clone3301(projectPhaseHeavyCrossbow1061(g,job)),target=W.find(trial,cmd.sourceUid,false);
 projectPhaseArcaneBallista1061(trial,job);
 Object.assign(statusRules33627.body(trial,hero),{hp:heroHpAfter,conditions:clone3301(heroConditions)});
 Object.assign(target.en,{hp:enemyHp,conditions:clone3301(enemyConditions)});
 if(enemyKey!==target.key){
  target.t.enemies=target.t.enemies.filter(enemy=>enemy!==target.en);
  (trial.tiles[enemyKey].enemies??=[]).push(target.en);
 }
 const heavy=heroAttackValue1074.reloadableCrossbow(trial,hero,'EQ054');
 const receipt=withEnemyRules1074(trial,()=>perfectRiposte1061.resolve(trial,cmd.sourceUid,proof,{eventId:hitId}));
 if(!receipt){answer(null);return}
 const heavyCrossbowCopy=heavy&&heroAttackValue1074.crossbowUnloaded(trial,hero)?heavy.copy:null;
 job.perfectRiposte1061={proof:clone3301(proof),receipt,heavyCrossbowCopy};
 answer(receipt);
}
function legendaryBastionChoice1061(r,rn,ws,id,cmd,g,reject){
 const W=enemyWorld1074,S=statusRules33627,R=legendaryBastion1061;
 const job=equipmentReactionJob1061(r,ws,cmd,g),hero=cmd.targetId,proof=cmd.legendaryBastion1061;
 const source=W.find(g,cmd.sourceUid,true),unit=S.body(g,hero),printed=source&&W.C.byId[W.enemyId(source.en)];
 const immediate=job===r.enemyActivation1074;
 if(!job||!proof||!unit||!printed||!R.eligible(g,hero,proof)||
    immediate&&W.find(g,job.enemyId,false)?.en!==source.en||
    !dragonfireCounter1061.hitFromActivation(g,{enemy:source.en,printed},proof.hitId,immediate)){
  reject('Legendary Bastion requires the current resolved Enemy Attack and its living target.');return;
 }
 if(job.legendaryBastionHits1061?.has(hero)){
  reject('This Hero has already had a Legendary Bastion window.');return;
 }
 const conditions=values=>Array.isArray(values)&&values.length<=32;
 const validRoute=proof.route===undefined&&proof.enemyKey===source.key||
  proof.route!==undefined&&dragonfireOverwatch1061.enemyEntryRoute(g,cmd.sourceUid,proof.route)?.at(-1)===proof.enemyKey;
 if(proof.heroKey!==W.key(S.position(g,hero))||!g.tiles?.[proof.enemyKey]||!validRoute||
    proof.heroHpBefore>Math.max(Number(unit.hp),S.maxHp(g,hero))||
    !Number.isSafeInteger(proof.enemyHp)||proof.enemyHp<0||
    proof.enemyHp>Math.max(Number(source.en.hp),Number(source.en.max||0),Number(printed.hp||0))||
    !conditions(proof.heroConditions)||!conditions(proof.enemyConditions)){
  reject('Legendary Bastion requires the original attacker, legal Location and resolved Health.');return;
 }
 const trial=projectPhaseReactionEquipment1061(g,job),target=W.find(trial,cmd.sourceUid,true);
 Object.assign(S.body(trial,hero),{hp:proof.heroHpAfter,conditions:clone3301(proof.heroConditions)});
 Object.assign(target.en,{hp:proof.enemyHp,conditions:clone3301(proof.enemyConditions)});
 if(proof.enemyKey!==target.key){
  target.t.enemies=target.t.enemies.filter(enemy=>enemy!==target.en);
  (trial.tiles[proof.enemyKey].enemies??=[]).push(target.en);
 }
 const declined=R.resolve(clone3301(trial),hero,cmd.sourceUid,proof,false);
 const accepted=R.plan(trial,hero,cmd.sourceUid,proof)&&withEnemyRules1074(trial,()=>R.resolve(trial,hero,cmd.sourceUid,proof,true));
 (job.legendaryBastionHits1061??=new Map()).set(hero,declined);
 if(!accepted?.attack){
  const result={id,hero,optionId:'decline',legendaryBastion1061:declined};
  rememberEnemyChoice1074(r,{id,hero,jobToken:job.token,resolverRole:job.resolverRole,result});
  send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:result});return;
 }
 const choice={id,hero,jobToken:job.token,resolverRole:job.resolverRole,ability:'Legendary Bastion',
  prompt:`${source.en.name} damaged ${hero}. Make a free Basic Attack against this Enemy?`,
  options:[{id:'retaliate',label:'Retaliate · Free Basic Attack'},{id:'decline',label:'Decline Reaction'}],
  hand:[],legendaryBastion1061:{accepted,declined}};
 rememberEnemyChoice1074(r,choice);offerEnemyChoice1074(r,rn,choice);
}
function lastCitadelChoice1061(r,rn,ws,id,cmd,g,reject){
 const W=enemyWorld1074,S=statusRules33627,R=legendaryBastion1061.lastCitadel;
 const job=equipmentReactionJob1061(r,ws,cmd,g),hero=cmd.targetId,proof=cmd.lastCitadel1061;
 const source=W.find(g,cmd.sourceUid,true),unit=S.body(g,hero),printed=source&&W.C.byId[W.enemyId(source.en)];
 const immediate=job===r.enemyActivation1074,direct=proof?.directEffect,redirection=job?.holdTheLine1061?.get(proof?.hitId);
 if(!job||!proof||!unit||!printed||!R.eligible(g,hero,proof)||job.lastCitadelHits1061?.has(hero)||
    immediate&&W.find(g,job.enemyId,false)?.en!==source.en||
    redirection&&redirection.hero!==hero||
    !direct&&!dragonfireCounter1061.hitFromActivation(g,{enemy:source.en,printed},proof.hitId,immediate)){
  reject('Last Citadel requires the first resolved damage to an ally in Aldric’s Location.');return;
 }
 if(direct){
  const sword=knightsLongsword1061,sourceId=source.en.roomEnemyId3301||source.uid;
  const ritual=R.ritualPulse(direct),drowning=direct.ability==='E097.DrowningToll'&&sword.directRule(direct);
  const route=proof.sourceRoute===undefined?null:dragonfireOverwatch1061.enemyEntryRoute(g,sourceId,proof.sourceRoute);
  const validSource=proof.sourceRoute===undefined?source.key===proof.sourceKey:route?.at(-1)===proof.sourceKey;
  if(!ritual&&!drowning||ritual&&redirection||W.find(g,direct.sourceUid,false)?.en!==source.en||
     proof.hitId!==sword.directHitId(direct)||!validSource||!g.tiles[proof.sourceKey]||
     (redirection?.hero??direct.targetId)!==hero||proof.heroHpBefore-proof.heroHpAfter!==direct.amount){
   reject('Last Citadel needs the Enemy effect’s real damaged Hero and activation.');return;
  }
  const preview=clone3301(g),row=W.find(preview,sourceId,false);
  if(row.key!==proof.sourceKey){
   row.t.enemies=row.t.enemies.filter(enemy=>enemy!==row.en);
   (preview.tiles[proof.sourceKey].enemies??=[]).push(row.en);
  }
  const expected=W.activationStart(preview,row.en,{choices:{[direct.ability]:direct.targetId},activationPlan:plan=>plan}).effects
   .find(effect=>effect.ability===direct.ability&&effect.type==='damage'&&effect.targetId===direct.targetId);
  if(!isDeepStrictEqual(expected,direct)){reject('Last Citadel needs the printed Enemy damage effect.');return;}
 }
 const count=value=>Number.isSafeInteger(value)&&value>=0;
 const available=getHeroActions3300(g,hero)-holdTheLinePaid1061(job,hero);
 if(proof.heroKey!==W.key(S.position(g,hero))||proof.heroHpBefore>Math.max(Number(unit.hp),S.maxHp(g,hero))||
    !Array.isArray(proof.heroConditions)||proof.heroConditions.length>32||!count(proof.actions)||proof.actions>available||
    !Array.isArray(proof.targets)||proof.targets.length>40){reject('Last Citadel needs the damaged ally’s legal Location and available Actions.');return;}
 const trial=projectPhaseReactionEquipment1061(g,job),witnessed=new Set();
 Object.assign(S.body(trial,hero),{hp:proof.heroHpAfter,actions:proof.actions,conditions:clone3301(proof.heroConditions)});
 for(const target of proof.targets){
  const row=target&&W.find(trial,target.id,false),enemy=row?.en;
  const allowed=enemy&&!witnessed.has(target.id)&&trial.tiles[target.key]&&count(target.hp)&&target.hp>0&&
   target.hp<=Math.max(Number(enemy.hp),Number(enemy.max||0),Number(W.C.byId[W.enemyId(enemy)]?.hp||0))&&
   Array.isArray(target.conditions)&&target.conditions.length<=32&&
   (target.route===undefined?row.key===target.key:dragonfireOverwatch1061.enemyEntryRoute(g,target.id,target.route)?.at(-1)===target.key);
  if(!allowed){reject('Last Citadel needs the legal position and Health of each offered Enemy.');return;}
  witnessed.add(target.id);
  Object.assign(enemy,{hp:target.hp,conditions:clone3301(target.conditions)});
  if(row.key!==target.key){
   row.t.enemies=row.t.enemies.filter(candidate=>candidate!==enemy);
   (trial.tiles[target.key].enemies??=[]).push(enemy);
  }
 }
 const choices=R.options(trial,hero,proof).filter(option=>witnessed.has(option.id));
 const proposed=new Map();
 for(const option of choices){
  const branch=clone3301(trial),hit=withEnemyRules1074(branch,()=>R.resolve(branch,hero,cmd.sourceUid,proof,option.id));
  if(hit?.attack)proposed.set(option.id,hit);
 }
 const declined=R.resolve(trial,hero,cmd.sourceUid,proof,null);
 (job.lastCitadelHits1061??=new Map()).set(hero,declined);
 const choice={id,hero,jobToken:job.token,resolverRole:job.resolverRole,ability:R.name,
  prompt:`${hero} took damage. Spend one saved Action on a Basic Attack?`,hand:[],
  options:[...choices.filter(option=>proposed.has(option.id)).map(option=>({...option,label:`Attack ${option.label} · 1 Action`})),
   {id:'decline',label:'Decline Reaction'}],lastCitadel1061:{proposed,declined}};
 if(!proposed.size){
  choice.result={id,hero,optionId:'decline',lastCitadel1061:declined};
  rememberEnemyChoice1074(r,choice);
  send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:choice.result});return;
 }
 rememberEnemyChoice1074(r,choice);offerEnemyChoice1074(r,rn,choice);
}
function offerPhaseMaulCounter1061(r,rn,job,id,g,play,reject){
 if(play.maulPending){
  const pending=r.enemyChoices1074.get(play.maulPending);
  if(pending?.forwardId===id)offerEnemyChoice1074(r,rn,pending);
  else reject('The Maul wielder is choosing whether to Push.');
  return true;
 }
 const offer=play.settled?.maulOffer;
 if(!offer)return false;
 const name=enemyWorld1074.find(g,offer.target)?.en.name||play.enemyName||'the Enemy';
 const choice={id:crypto.randomUUID(),forwardId:id,hero:offer.hero,ability:'EQ023.Earthbreaker',jobToken:job.token,resolverRole:job.resolverRole,
  prompt:`Earthbreaker — Push ${name}?`,hand:[],
  options:[{id:maulOfTheMountain1061.decline,label:'Decline Push'},...offer.moves.map(move=>({id:move.tileKey,label:`Push to ${move.name}`}))],
  phaseMaulCounter1061:{play,offer}};
 play.maulPending=choice.id;
 rememberEnemyChoice1074(r,choice);offerEnemyChoice1074(r,rn,choice);
 return true;
}
function phaseWandReprisals1061(job){
 return [...(job?.postDamageCounterPlays1061?.values()||[])].filter(play=>play.arcLightning1061);
}
function phaseSunhammerReprisals1061(job){
 return [...(job?.postDamageCounterPlays1061?.values()||[])].filter(play=>play.sunhammerReprisal1061);
}
function commitPhaseSunhammerReprisals1061(game,job){
 const scope=enemyWorld1074.scope(game);
 for(const {hero,settled} of phaseSunhammerReprisals1061(job)){
  const impact=settled?.radiantImpact1061;
  if(impact?.scope!==scope)continue;
  const uses=enemyWorld1074.state(game).receipts.radiantImpact1061??={};
  if(!(uses[hero]?.round>impact.round))uses[hero]={round:impact.round,eventId:impact.eventId};
 }
}
function validatePhaseSunhammerReprisal1061(play,before,next,enemy){
 const impact=play.settled?.radiantImpact1061;
 if(!impact||!enemy||!statusRules33627.has(enemy,'Guarded'))return null;
 const currentEffects=next.enemyRules1074?.effects||[],priorEffects=before.enemyRules1074?.effects||[];
 const reapplied=currentEffects.some(effect=>effect.type==='status'&&effect.status==='Guarded'&&effect.targetUid===enemy.enemyUid1074&&
  effect.activationToken&&effect.activationToken!==play.strike.beforeState.activationToken&&
  !priorEffects.some(prior=>isDeepStrictEqual(prior,effect))&&enemy.statusDurations33628?.Guarded?.sources?.some(source=>
   source.source==='enemy1074:'+enemyWorld1074.effectKey(effect)));
 return reapplied?null:'Radiant Impact must remove the original Enemy’s Guarded condition.';
}
function validateLegacyBrace1061(job,before,next){
 for(const play of job?.bracePlays?.values()||[]){
  if(!play.legacyBrace1061)continue;
  const zones=heroCardZones3310(next,'Aldric');
  if(zones.discard.filter(card=>card.uid===play.cardUid&&card.id==='H001-010').length!==1||
     [...zones.hand,...zones.deck].some(card=>card.uid===play.cardUid))return 'Aldric’s played Brace must enter his discard pile.';
  if(getHeroActions3300(next,'Aldric')>getHeroActions3300(before,'Aldric')-job.braceActionsSpent)
   return 'Aldric must pay the two saved general Actions for Brace.';
  if(play.counter){
   const hit=play.settled?.legacyBrace1061,enemy=hit&&enemyMap3301(next).get(hit.targetId)?.enemy;
   if(!hit||enemy&&Number(enemy.hp)>hit.afterHp)return 'The result must include the approved Brace damage.';
  }
 }
 return null;
}
function validatePhaseDragonfire1061(job,before,next){
 const field=enemyWorld1074.dragonfireField,prior=before[field]||{},expected={...prior};
 for(const play of job?.bracePlays?.values()||[]){
  const ballista=play.counter?.arcaneBallistaCopy;
  if(!play.counter?.channelBrace1061&&!play.counter?.starterCounterWeapon1061&&!ballista)continue;
  if(!play.settled)return 'The Enemy job must settle the approved Brace Basic Attack.';
  if(ballista&&getHeroActions3300(next,'Aldric')>getHeroActions3300(before,'Aldric')-job.braceActionsSpent)
   return 'Aldric must pay the two saved general Actions for Brace.';
  const targetId=ballista?play.settled.targetId:play.enemyId;
  const enemy=enemyMap3301(next).get(targetId)?.enemy;
  const afterHp=play.settled.afterHp??play.settled.channelBraceAfterHp;
  if(enemy&&Number(enemy.hp)>phaseChannelHealthLimit1061(job,next,play.settled,targetId,afterHp))
   return 'The result must include the approved Brace damage.';
 }
 for(const play of job?.dragonfireOverwatchPlays?.values()||[]){
  const old=heroCardZones3310(before,'Rowan').hand.find(card=>card.uid===play.cardUid),zones=heroCardZones3310(next,'Rowan');
  if(!old||zones.discard.filter(card=>card.uid===play.cardUid&&card.id===old.id).length!==1||
     [...zones.hand,...zones.deck].some(card=>card.uid===play.cardUid))return 'Rowan must spend the approved Overwatch card.';
  if(play.channelOverwatch1061||play.robeOverwatch1061||play.arcaneBallistaCopy){
   if(!play.settled||!Number.isFinite(play.settled.afterHp))return 'The Enemy job must settle the approved equipment Overwatch.';
   const targetId=play.settled.targetId??play.enemyId,enemy=enemyMap3301(next).get(targetId)?.enemy;
   if(enemy&&Number(enemy.hp)>phaseChannelHealthLimit1061(job,next,play.settled,targetId,play.settled.afterHp))
    return 'The result must include the approved Overwatch damage.';
  }
 }
 const wandReprisals=phaseWandReprisals1061(job);
 const directReprisals=wandReprisals.concat(phaseSunhammerReprisals1061(job));
 if(directReprisals.some(play=>!play.settled?.enemyId))return 'The Enemy job must settle the approved Static Reprisal.';
 const immediateCost=directReprisals.filter(play=>play.immediate).length;
 if(immediateCost&&getHeroActions3300(next,'Malachar')>getHeroActions3300(before,'Malachar')-immediateCost)
  return 'Static Reprisal must spend the saved Action.';
 for(const play of job?.postDamageCounterPlays1061?.values()||[]){
  const old=heroCardZones3310(before,play.hero).hand.find(card=>card.uid===play.cardUid&&card.id===play.cardId);
  const zones=heroCardZones3310(next,play.hero);
  if(!old||zones.discard.filter(card=>card.uid===play.cardUid&&card.id===play.cardId).length!==1||
     [...zones.hand,...zones.deck].some(card=>card.uid===play.cardUid))return play.hero+' must discard the approved counterattack Reaction.';
  if(play.channelCounter1061&&!play.settled?.enemyId)return 'The Enemy job must settle the approved Arcane Channeling Staff counterattack.';
  if(play.starterCounterWeapon1061&&!play.settled?.enemyId)return 'The Enemy job must settle the approved counterattack with its starter weapon.';
  if(play.arcaneBallistaCopy&&play.immediate&&getHeroActions3300(next,play.hero)>getHeroActions3300(before,play.hero)-1)
   return 'Riposte must spend the saved general Action.';
  const targetId=play.arcaneBallistaCopy?play.settled?.enemyId:play.enemyId;
  const enemy=enemyMap3301(next).get(targetId)?.enemy;
  if(play.sunhammerReprisal1061){
   const error=validatePhaseSunhammerReprisal1061(play,before,next,enemy);
   if(error)return error;
  }
  if(enemy&&play.settled?.afterHp!=null&&Number(enemy.hp)>phaseChannelHealthLimit1061(job,next,play.settled,targetId,play.settled.afterHp))
   return play.arcLightning1061||play.sunhammerReprisal1061?'The result must include the approved Static Reprisal damage.':'The result must include the approved Basic Attack.';
 }
 const maulReceipts={};
 const maulPlays=[...(job?.postDamageCounterPlays1061?.values()||[]),...(job?.lyraPlays1061?.values()||[]),...(job?.bracePlays?.values()||[])];
 for(const play of maulPlays){
  if(play.maulProofRejected)return 'The Enemy job must replay the rejected Maul counterattack with its exact Weapon proof.';
  if(play.maulPending)return 'Wait for the Maul wielder’s Earthbreaker choice.';
  if(play.counter?.maulWeapon&&!play.settled)return 'The Enemy job must settle the approved Maul Brace counterattack.';
  const settled=play.settled?.maulCounter;
  if(!settled)continue;
  const {offer,destination}=settled;
  const enemyId=play.settled.maulBefore.enemyId||play.enemyId;
  maulReceipts[offer.id]={hero:offer.hero,enemyId,destination};
  const enemy=enemyMap3301(next).get(enemyId);
  const state=enemy?.enemy.enemyState1074||{};
  if(destination!==maulOfTheMountain1061.decline&&enemy&&enemy.tileKey!==destination&&
     Number(state.activationSerial||0)<=play.settled.maulBefore.activation&&
     Number(state.movedThisActivation||0)<=play.settled.maulBefore.moves+1){
   return 'The Enemy job must apply the chosen Earthbreaker Push.';
  }
 }
 if(!isDeepStrictEqual(next[maulOfTheMountain1061.phaseReceipts]||{},maulReceipts)){
  return 'The Enemy job must commit the approved Earthbreaker choice.';
 }
 delete next[maulOfTheMountain1061.phaseReceipts];
 for(const proof of phaseDragonfireReceipts1061(job)){
  const enemy=enemyMap3301(next).get(proof.targetId)?.enemy;
  const healing=[...(job.dragonfireRecoveries1061?.values()||[])].map(entry=>entry.receipt);
  if(enemy&&Number(enemy.hp)>dragonfireRecovery1061.healthLimit(next,proof,healing))return 'The Dragonfire Ember target still has the unadjusted Health.';
  expected[proof.hero]=proof.receipt;
 }
 return isDeepStrictEqual(next[field]||{},expected)?null:'The Enemy job must commit the approved Dragonfire Ember receipt.';
}
function dragonfireRecoveryChoice1061(r,rn,ws,id,cmd,g,reject){
 const job=equipmentReactionJob1061(r,ws,cmd,g),witness=cmd.dragonfireRecovery1061;
 if(!job||job!==r.phaseTxn3320||!witness||typeof witness!=='object'||witness.sourceId!==cmd.sourceUid||
    typeof witness.activationToken!=='string'||witness.activationToken.length>300){reject('Ember recovery requires the current phase worker and the acting Enemy.');return}
 const ballistaCounters=phaseArcaneBallistaPlays1061(job).flatMap(play=>{
  const strike=play.settled?.strike;
  return strike?[{hero:strike.hero,targetId:strike.targetId,afterHp:strike.afterHp,receipt:strike}]:[];
 });
 const proof=[...phaseDragonfireReceipts1061(job),...phaseChannelAttacks1061(job),...phaseStarterAttacks1061(job),...ballistaCounters]
  .find(entry=>entry.hero===cmd.targetId&&entry.receipt.eventId===witness.eventId);
 if(!proof){reject('Ember recovery requires the already approved strike.');return}
 const answer=receipt=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,recovery:receipt}});
 const claims=job.dragonfireRecoveries1061??=new Map(),key=JSON.stringify([witness.eventId,witness.activationToken]);
 const previous=claims.get(key);
 if(previous){
  if(!isDeepStrictEqual(previous.witness,witness)){reject('This Ember recovery already settled.');return}
  answer(previous.receipt);return;
 }
 const prior=[...claims.values()].filter(entry=>entry.receipt.eventId===witness.eventId).map(entry=>entry.receipt);
 const receipt=dragonfireRecovery1061.settle(g,proof,witness,prior);
 if(receipt.error){reject(receipt.error);return}
 claims.set(key,{witness:clone3301(witness),receipt});answer(receipt);
}
function dragonfireOverwatchChoice1061(r,rn,ws,id,cmd,g,reject){
 const job=equipmentReactionJob1061(r,ws,cmd,g),stage=cmd.dragonfireOverwatchStage;
 if(!job||cmd.targetId!=='Rowan'||!['offer','settle'].includes(stage)){reject('Overwatch requires the current Enemy job and Rowan’s choice.');return}
 const answer=data=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,...data}});
 const plays=job.dragonfireOverwatchPlays??=new Map();
 if(stage==='offer'){
  const unit=statusRules33627.body(g,'Rowan');
  if(r.enemyActivation1074===job&&job.enemyId!==cmd.sourceUid||Number(unit?.actions||0)-Number(unit?.attackOnlyActions||0)<=plays.size){
   answer({unavailable:true});return;
  }
  const projected=projectPhaseReactionEquipment1061(g,job);
  if(phaseDragonfireReceipts1061(job).length&&!heroAttackValue1074.reloadableCrossbow(projected,'Rowan','EQ054')&&
     !heroAttackValue1074.arcaneBallistaCopy(projected,'Rowan')&&!statusRules33627.wearWeapon(projected,'Rowan','EQ116')&&
     projected.equipped?.Rowan?.Armor!=='EQ136'||plays.has(cmd.cardUid)||
     [...r.enemyChoices1074.values()].some(choice=>choice.jobToken===job.token&&choice.dragonfireOverwatch1061?.cardUid===cmd.cardUid&&!choice.result)){
   answer({optionId:'decline'});return;
  }
  const proof=dragonfireOverwatch1061.offer(projected,{enemyId:cmd.sourceUid,cardUid:cmd.cardUid,route:cmd.route});
  if(proof.error){answer({unavailable:true});return;}
  const choice={id,hero:'Rowan',ability:'H005-017.Overwatch',prompt:`${proof.enemyName} moved into Rowan’s range. Play Overwatch for 1 saved Action?`,
   options:[{id:'overwatch',label:'Play Overwatch (1 Action)'},{id:'decline',label:'Decline Reaction'}],hand:[],
   jobToken:job.token,resolverRole:job.resolverRole,dragonfireOverwatch1061:proof};
  rememberEnemyChoice1074(r,choice);offerEnemyChoice1074(r,rn,choice);return;
 }
 const play=plays.get(cmd.cardUid);
 if(!play||play.enemyId!==cmd.sourceUid||!isDeepStrictEqual(play.route,cmd.route)){reject('That Overwatch Attack was not approved by Rowan.');return;}
 const scopedEquipment=play.channelOverwatch1061||play.robeOverwatch1061||play.arcaneBallistaCopy;
 if(play.settled){
  if(scopedEquipment&&!isDeepStrictEqual(play.strike,cmd.strike)){reject('This Overwatch Attack was already settled.');return;}
  answer(play.settled);return;
 }
 const proof=dragonfireOverwatch1061.settle(projectPhaseReactionEquipment1061(g,job),play,cmd.strike,
  {withRules:withEnemyRules1074,allowDragonfire:phaseDragonfireReceipts1061(job).length===0});
 if(proof?.error||scopedEquipment&&!proof){if(play.heavyCrossbowCopy||scopedEquipment)reject(proof?.error||'The approved Overwatch needs its usable Weapon.');else answer({});return;}
 const {heavyCrossbowCopy,arcaneBallistaCopy,channelAttack1061,openChannelOverwatch1061,...ember}=proof||{};
 if(scopedEquipment)play.strike=clone3301(cmd.strike);
 play.settled={...(heavyCrossbowCopy?{heavyCrossbowCopy}:{}),...(arcaneBallistaCopy?{arcaneBallistaCopy,targetId:proof.targetId}:{}),
  ...(heavyCrossbowCopy||scopedEquipment?{afterHp:proof.afterHp}:{}),
  ...(channelAttack1061?{channelAttack1061}:{}),...(openChannelOverwatch1061?{openChannelOverwatch1061}:{}),...(ember.receipt?{dragonfire:ember}:{})};
 answer(play.settled);
}
function postDamageCounterChoice1061(r,rn,ws,id,cmd,g,reject){
 const job=equipmentReactionJob1061(r,ws,cmd,g),request=cmd.postDamageCounter1061,hero=cmd.targetId;
 const {stage,cardUid,hitId}=request,rule=dragonfireCounter1061.rule(hero);
 if(!job||!rule||!['offer','settle'].includes(stage)||
    typeof hitId!=='string'||!hitId||hitId.length>300){
  reject('This counterattack requires the current Enemy Attack and its Hero owner.');return;
 }
 const answer=data=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,...data}});
 const plays=job.postDamageCounterPlays1061??=new Map();
 if(stage==='settle'){
  const play=plays.get(cardUid);
  if(!play||play.hero!==hero||play.enemyId!==cmd.sourceUid||play.hitId!==hitId){
   reject('The affected Hero must choose that counterattack first.');return;
  }
  if(play.settled){
   if(!isDeepStrictEqual(play.strike,request.strike??null)){reject('This counterattack was already settled.');return}
   if(play.arcLightningSource1061){
    const arc=job.phaseArcLightning1061.get(play.arcLightningSource1061);
    if(!arc.result){reject('Wait for the Wand of Sparks wielder’s Arc Lightning choice.');return}
    const {hero,credited,reaction,reward,...phaseArcLightning1061}=arc.result;
    answer({...play.settled,phaseArcLightning1061,arcLightningSource1061:play.arcLightningSource1061});return;
   }
   if(!offerPhaseMaulCounter1061(r,rn,job,id,g,play,reject))answer(play.settled);
   return;
  }
  if((play.apprentice||play.arcLightning1061||play.sunhammerReprisal1061)&&!request.strike){reject('The approved Static Reprisal needs its direct Lightning damage receipt.');return;}
  if((play.bloodletterCounterRequired1061||play.heavyCrossbowCopy||play.arcaneBallistaCopy)&&!request.strike){
   reject('The approved counterattack needs its Basic Attack receipt.');return;
  }
  if(play.channelCounter1061&&!request.strike){reject('The approved Channel counterattack needs its Basic Attack receipt.');return}
  if(play.starterCounterWeapon1061&&!request.strike){reject('The approved counterattack needs its starter weapon Attack receipt.');return}
  if(play.vampiricCounterRequired&&!request.strike){reject('The approved Vampiric Longsword counterattack needs its Basic Attack receipt.');return}
  let arcOffer;
  const onLightning=play.arcLightning1061?(trial,enemy,damage)=>{
   const routes={...request.arcLightningRoutes1061};
   if(play.hit.enemyRoute)routes[play.enemyId]=play.hit.enemyRoute;
   arcOffer=phaseArcLightningOffer1061(g,trial,enemy,job,hero,id,damage,
    {enemyId:play.enemyId,enemyKey:play.hit.enemyKey,arcLightningRoutes1061:routes},play.cardUid);
  }:undefined;
  const trial=request.strike==null?null:projectPhaseReactionEquipment1061(g,job);
  if(trial&&play.sunhammerReprisal1061)projectPhaseElaraTerrain1061(trial,job);
  const result=trial==null?{}:dragonfireCounter1061.settle(trial,play,request.strike,{
   onLightning,withRules:withEnemyRules1074,allowDragonfire:phaseDragonfireReceipts1061(job).length===0,
   flamingLongswordUses:phaseFlamingLongswordUses1061(job),vampiricUses:phaseVampiricCounterUses1061(job),
   divineResolve:(trial,hero,enemy)=>stagePhaseDivineResolve1061(g,job,trial,hero,enemy),
  });
  if(arcOffer?.error){reject(arcOffer.error);return}
  if(result?.error){
   if(request.strike?.maulWeapon1061!==undefined||
      maulOfTheMountain1061.weapon(g,hero)&&request.strike?.attack?.weaponAttack===true){
    play.maulProofRejected=true;reject(result.error);return;
   }
   if(play.heavyCrossbowCopy||play.arcaneBallistaCopy||play.apprentice||play.arcLightning1061||play.sunhammerReprisal1061){reject(result.error);return;}
   if(play.channelCounter1061||request.strike?.attack?.channelAttack1061!==undefined){reject(result.error);return}
   if(play.starterCounterWeapon1061||request.strike?.attack?.starterRiposte1061!==undefined){reject(result.error);return}
   if(play.bloodletterCounterRequired1061){
    play.bloodletterCounterRejected1061=true;reject(result.error);return;
   }
   if(play.vampiricCounterRequired||request.strike?.vampiricWeapon1061!==undefined){reject(result.error);return}
   answer({reason:result.error});return;
  }
  if(play.maulProofRejected){
   if(!result?.enemyId){reject('Replay the verified Maul counterattack before closing its Reaction.');return}
   delete play.maulProofRejected;
  }
  delete play.bloodletterCounterRejected1061;
  if(result?.flamingLongsword)job.flamingLongswordScope1061=enemyWorld1074.scope(g);
  play.strike=clone3301(request.strike??null);play.settled=result||{};
  if(arcOffer){
   play.arcLightningSource1061=id;
   const arc={hero,options:arcOffer.options,ability:arcOffer.ability,counter:result},choice=offerPhaseArcLightningChoice1061(r,rn,job,id,arc);
   if(arc.options.length===1){
    const phaseArcLightning1061=phaseArcLightningResult1061(arc,arc.options[0]);
    choice.result={id,...result,phaseArcLightning1061};
    answer({...result,phaseArcLightning1061});return;
   }
   offerEnemyChoice1074(r,rn,choice);return;
  }
  if(!offerPhaseMaulCounter1061(r,rn,job,id,g,play,reject))answer(play.settled);
  return;
 }
 const immediate=r.enemyActivation1074===job;
 const immediateSource=immediate?(enemyWorld1074.find(g,job.enemyId)?.en.roomEnemyId3301||job.enemyId):null;
 const hits=job.postDamageCounterHits1061??=new Set(),key=JSON.stringify([cmd.sourceUid,hitId]);
 const unit=statusRules33627.body(g,hero),alreadyPaid=[...plays.values()].filter(play=>play.hero===hero)
  .reduce((sum,play)=>sum+(play.apprentice?.cost??rule.cost),0)+holdTheLinePaid1061(job,hero)+
  Number(hero==='Garruk'&&!!job.tooAngryToFall1061)+
  (hero==='Lucien'?[...(job.sidestepPlays1061?.values()||[])].reduce((total,play)=>total+play.arrowsReaction.option.cost,0):0);
 if(hits.has(key)||plays.has(cardUid)||immediate&&immediateSource!==cmd.sourceUid){
  answer({optionId:'decline'});return;
 }
 const spentEncounter=apprenticeReactionEncounter1061(job,hero);
 const projected=hero==='Lucien'&&g.equipped?.[hero]?.Weapon==='EQ058'?projectPhaseReactionEquipment1061(g,job):projectPhaseHeavyCrossbow1061(g,job);
 const proof=dragonfireCounter1061.offer(projected,{hero,enemyId:cmd.sourceUid,cardUid,hitId,hit:request.hit,immediate,spentEncounter});
 if(proof.error){answer({optionId:'decline',reason:proof.error});return}
 const cost=proof.apprentice?.cost??rule.cost;
 if(Number(unit?.actions||0)-Number(unit?.attackOnlyActions||0)<alreadyPaid+cost){answer({optionId:'decline'});return}
 if(enemyWorld1074.bloodletterAxe(g,hero))proof.bloodletterCounterRequired1061=true;
 if(!rule.direct&&statusRules33627.wearWeapon(g,hero,'EQ116'))proof.channelCounter1061=true;
 if(enemyWorld1074.starterCounterWeapon(g,hero))proof.starterCounterWeapon1061=true;
 if(rule.direct&&enemyWorld1074.secondaryLightningWeapon(g,hero))proof.arcLightning1061=true;
 const damage=proof.hit.heroHpBefore-proof.hit.heroHpAfter;
 const prompt=rule.direct?`${proof.enemyName} damaged ${hero}. Deal 2 Lightning damage to it?`:
  `${proof.enemyName} dealt ${damage} damage. Make a Basic Attack against it?`;
 const choice={id,hero,ability:proof.cardId+'.Counter',prompt,
  options:[{id:'counter',label:`Use ${rule.name} (${cost} Action${cost===1?'':'s'})`},{id:'decline',label:'Decline Reaction'}],hand:[],
  jobToken:job.token,resolverRole:job.resolverRole,postDamageCounter1061:proof};
 hits.add(key);
 rememberEnemyChoice1074(r,choice);offerEnemyChoice1074(r,rn,choice);
}
function rememberPhaseTrophyHunterDefeat1061(game,job,{hero,enemyId,hpBefore,hpAfter}){
 if(!(hpBefore>0)||hpAfter!==0||!enemyWorld1074.goblinFangTalisman(game,hero))return;
 const enemy=enemyMap3301(game).get(enemyId)?.enemy;
 if(enemy?.hp!==hpBefore||enemyWorld1074.C.byId[enemyWorld1074.enemyId(enemy)]?.type!=='Goblin')return;
 (job.trophyHunterDefeats1061??=[]).push({hero,enemyId});
}
function settlePhaseTrophyHunter1061(r,before,game,job){
 if(!job.trophyHunterDefeats1061?.length||enemyWorld1074.scope(before)!==enemyWorld1074.scope(game))return;
 const enemies=enemyMap3301(before);
 const log=message=>{const history=game.adventureLog??=[];history.unshift(message);history.length=Math.min(history.length,250)};
 for(const {hero,enemyId} of job.trophyHunterDefeats1061){
  const original=enemies.get(enemyId)?.enemy;
  if(original&&enemyWorld1074.trophyHunter(game,hero,{...original,hp:0},{log,trophyHunter:true}))
   r.goldContext1067??={source:'Equipment',hero,cardId:'EQ101',detail:'Goblin Fang Talisman — Trophy Hunter'};
 }
}
function commitPhaseReactions1061(game,job){
 for(const use of phaseEncounterPiercingUses1061(job))enemyWorld1074.rememberEncounterPiercing(game,use.hero,use.pierce,use.eventId);
 commitPhaseChannelAttacks1061(game,job);
 commitPhaseSunhammerReprisals1061(game,job);
 commitPhaseStarterAttacks1061(game,job);
 const scope=enemyWorld1074.scope(game);
 for(const [hero,quickCast] of job.apprenticeWandCasts1061||[])
  if(quickCast.scope===scope)apprenticeWand1061.record(game,hero,quickCast.receipt);
 for(const {hero,scope:from,payment} of job.apprenticeReactionPlays1061?.values()||[])
  if(from===scope&&payment.staffEncounter)statusRules33627.body(game,hero)[apprenticeStaff1061.field]=payment.staffEncounter;
 for(const proof of phaseArrowsMoves1061(job))if(proof.confirmed)
  encounterEffects1070.recordArrowsMove(game,proof.hero,proof.option.from,proof.option.arrows,proof.round);
 if(job.arcaneWardEntry1061)arcaneWard1061.sync(game,job.arcaneWardEntry1061.result.ward);
 const steelRiposte=job.steelLongswordRiposte1061,rapierRipostes=duelistRapierRipostes1061(job);
 if(steelRiposte)game[enemyWorld1074.steelLongswordRiposteField]=clone3301(steelRiposte.receipt);
 for(const {receipt} of rapierRipostes)
  (game[enemyWorld1074.duelistRapierRiposteField]??={})[receipt.hero]=clone3301(receipt);
 for(const play of [steelRiposte,...rapierRipostes]){
  const tempo=play?.tempo;
  if(tempo?.scope===scope)enemyWorld1074.recordStarterAttackBonuses(game,play.receipt.hero,['EQ143'],tempo.receipt.eventId,tempo.receipt.round);
 }
 if(job.tooAngryToFall1061)game[tooAngryToFall1061.field]={...job.tooAngryToFall1061};
 if(job.rageBeyondDeath1061)game[garrukRageBeyondDeath1061.field]=clone3301(job.rageBeyondDeath1061);
 if(job.legendaryBastionHits1061?.size){
  const state=legendaryBastion1061.receipt(game);
  if(state)for(const [hero,hit] of job.legendaryBastionHits1061)state.hits[hero]=clone3301(hit);
 }
 if(job.lastCitadelHits1061?.size){
  const state=legendaryBastion1061.lastCitadel.receipt(game);
  if(state)for(const [hero,hit] of job.lastCitadelHits1061)state.hits[hero]=clone3301(hit);
 }
 for(const receipt of job.holdTheLine1061?.values()||[])knightsLongsword1061.append(game,receipt);
 projectPhaseElaraTerrain1061(game,job);
 const uses=phaseDivineResolveUses1061(job);
 if(uses.length)(game.divineResolve1061??=[]).push(...uses);
 for(const play of job.stormwovenReprisals1061?.values()||[])enemyWorld1074.markStormwoven(game,play.hero,play.round);
 for(const play of job.phaseArcLightning1061?.values()||[])
  if(play.ability==='Static Focus'&&play.result)enemyWorld1074.markStaticFocus(game,play.hero,job.round);
 for(const use of phaseDragonfireReceipts1061(job))(game[enemyWorld1074.dragonfireField]??={})[use.hero]=clone3301(use.receipt);
 const crossbowField=heroAttackValue1074.explosiveCrossbowField,crossbowLoads=phaseHeavyCrossbowLoads1061(job);
 if(Object.keys(crossbowLoads).length)Object.assign(game[crossbowField]??={},crossbowLoads);
 projectPhaseArcaneBallista1061(game,job);
 if(job.perfectRiposte1061)game[perfectRiposte1061.field]=clone3301(job.perfectRiposte1061.receipt);
 if(job.automaticCountermeasureScope1061===enemyWorld1074.scope(game))
  for(const proof of job.automaticCountermeasurePlays1061.values())enemyWorld1074.rememberSteelDamage(game,proof);
 if(job.flamingLongswordScope1061===enemyWorld1074.scope(game))
  for(const proof of phaseFlamingLongswordUses1061(job))enemyWorld1074.rememberFlamingLongsword(game,proof);
}
function projectPhaseElaraTerrain1061(game,job){
 for(const proof of job.elaraDefensePlays1061?.values()||[]){
  const tile=game.tiles?.[proof.tileKey],actor=statusRules33627.body(game,'Elara');
  if(!tile||tile.id!==proof.locationId||!actor)continue;
  Object.assign(tile,proof.terrain);
  if(proof.result.rosary)actor.prayerOfShelter1061=clone3301(proof.result.rosary);
  game.healingConsecrationSequence33627=proof.sequence;
 }
}
function offerPhaseWandCurse1061(r,rn,job,id,g,result,answer,reject){
 const proof=result.wandCurseProof1061;
 if(!proof)return answer(result);
 const entries=job.wandCurseChoices1061??=new Map(),prior=entries.get(proof.hero);
 if(prior){
  if(prior.proof.eventId!==proof.eventId)return answer(result);
  if(!prior.receipt){if(prior.requestId!==id)reject('The Wand wielder is choosing this Hex.');return}
  return answer({...result,wandCurseHex1061:prior.receipt});
 }
 const entry={proof,receipt:null,requestId:id};
 entries.set(proof.hero,entry);
 if(proof.afterHp===0){
  entry.receipt={...proof,stat:null};
  answer({...result,wandCurseHex1061:entry.receipt});return;
 }
 const enemy=enemyWorld1074.find(g,proof.targetId)?.en;
 const choice={id:crypto.randomUUID(),forwardId:id,hero:proof.hero,ability:'EQ073.Hex',jobToken:job.token,resolverRole:job.resolverRole,
  prompt:`Wand of Curses — choose one penalty for ${enemy.name} until the end of its next activation.`,
  options:enemyWorld1074.wandCurseStats.map(stat=>({id:stat,label:'−2 '+stat})),hand:[],
  phaseWandCurse1061:{entry,result}};
 rememberEnemyChoice1074(r,choice);offerEnemyChoice1074(r,rn,choice);
}
function validatePhaseWandCurse1061(job,before,next){
 const W=enemyWorld1074;
 if(W.scope(before)!==W.scope(next))return null;
 const projected={...next,enemyRules1074:clone3301(before.enemyRules1074||{})};
 for(const {receipt} of job?.wandCurseChoices1061?.values()||[]){
  if(!receipt)return 'Wait for the Wand wielder’s Hex choice.';
  W.settleWandCurseHex(projected,receipt);
 }
 const activeHex=(game,e)=>{
  if(e.sourceId!=='EQ073')return false;
  const target=W.find(game,e.targetUid,false);
  return !!target&&W.enemyActivationSerial(target.en)<e.endActivation;
 };
 const hexes=game=>W.state(game).effects.filter(e=>activeHex(game,e)).sort((a,b)=>
  `${a.targetUid}|${a.sourceHero}|${a.stat}`.localeCompare(`${b.targetUid}|${b.sourceHero}|${b.stat}`));
 const expected=hexes(projected),actual=hexes(next);
 if(!isDeepStrictEqual(expected,actual)||!isDeepStrictEqual(W.state(projected).receipts.wandCurseHex1061||{},
    W.state(next).receipts.wandCurseHex1061||{}))return 'The Enemy phase must settle the Wand wielder’s exact Hex.';
 const store=W.state(next);
 store.effects=[...store.effects.filter(e=>e.sourceId!=='EQ073'),...expected];
 return null;
}
function braceChoice1074(r,rn,ws,id,cmd,g,reject){
 const job=equipmentReactionJob1061(r,ws,{...cmd,targetId:'Aldric'},g),stage=cmd.braceStage;
 const immediate=job&&job===r.enemyActivation1074;
 const immediateEnemyId=immediate?enemyWorld1074.find(g,job.enemyId,false)?.en.roomEnemyId3301:null;
 if(!job||immediate&&(!immediateEnemyId||immediateEnemyId!==cmd.sourceUid&&
    (stage!=='play'||cmd.attack?.command?.sourceId!==immediateEnemyId))){
  reject('Aldric’s defensive Reaction requires the current Enemy job and its original attacker.');return;
 }
 const answer=data=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,...data}});
 const plays=job.bracePlays??=new Map();
 const declines={id:'decline',label:'Decline Reaction'};
 const offer=(proof,options,prompt,ability)=>{
  const choice={id,hero:'Aldric',ability,prompt,options:[...options,declines],hand:[],jobToken:job.token,resolverRole:job.resolverRole,braceStage:stage,braceProof:proof};
  rememberEnemyChoice1074(r,choice);offerEnemyChoice1074(r,rn,choice);
 };
 if(stage==='play'){
  const legacy=cmd.legacyBrace1061;
  if(legacy!==undefined&&immediate){answer({optionId:'decline'});return}
  const heldActions=Number(r.turnAuthority3300.actions.Aldric||0)-Number(job.braceActionsSpent||0)-holdTheLinePaid1061(job,'Aldric')-Number(g.attackOnlyActions||0);
  const generalActions=Number.isSafeInteger(cmd.generalActions)?Math.min(heldActions,cmd.generalActions):0;
  if(generalActions<1||[...r.enemyChoices1074.values()].some(c=>c.jobToken===job.token&&c.braceStage==='play'&&!c.result)){answer({optionId:'decline'});return}
  // Enemy range checks initialize runtime fields. Keep them off the frozen immediate-job state.
  const defenseGame=immediate?clone3301(g):g;
  const held=generalActions>=2&&cmd.cardUid&&!plays.has(cmd.cardUid)&&(!immediate||immediateEnemyId===cmd.sourceUid)?roomBrace1061.play(defenseGame,cmd.sourceUid,cmd.cardUid,legacy):null;
  const brace=held&&!held.error&&(immediate?roomBrace1061.immediatePlay(defenseGame,held,cmd.immediate):held);
  const canBrace=brace&&!brace.error;
  const shield=cmd.shieldUid&&!job.braceShieldCards?.has(cmd.shieldUid)&&roomBrace1061.raiseShield(defenseGame,cmd.sourceUid,cmd.shieldUid,cmd.attack,{immediateEnemyId,legacy});
  if(!canBrace&&!shield){answer({optionId:'decline'});return}
  const hitId=shield?.hitId??brace?.immediate?.hitId??brace?.legacyBrace1061?.hitId;
  const hits=job.aldricDefenseHits1061??=new Set();
  if(hitId&&hits.has(hitId)){answer({optionId:'decline'});return}
  if(hitId)hits.add(hitId);
  const options=[];
  if(shield)options.push({id:'raise-shield',label:'Use Raise Shield — 1 Action'});
  if(canBrace)options.push({id:'brace',label:'Use Brace — 2 Actions'});
  const play={...(canBrace?brace:shield),...(shield?{shieldUid:shield.shieldUid}:{})};
  const damage=Number.isSafeInteger(cmd.damage)&&cmd.damage>=0&&cmd.damage<=100?` It would deal ${cmd.damage} damage before Reactions.`:'';
  const protection=[...(shield?['Raise Shield adds 2 Armor']:[]),...(canBrace?['Brace adds 3 Armor']:[])].join(' and ');
  offer(play,options,`${play.enemyName} targets Aldric.${damage} ${protection} against this Attack.`,canBrace?'H001-010.Brace':'H001-007.RaiseShield');
  return;
 }
 const play=plays.get(cmd.cardUid);
 if(!play||play.enemyId!==cmd.sourceUid){reject('This Brace was not played against the attacker.');return}
 if(stage==='counter'){
  if(play.counterRequested){answer({optionId:'decline'});return}
  play.counterRequested=true;
  const counter=roomBrace1061.counter(projectPhaseReactionEquipment1061(g,job),play,cmd.hit);
  if(counter.error){answer({optionId:'decline'});return}
  const options=[{id:'counter',label:'Make basic Attack'}];
  if(!immediate&&roomBrace1061.canReckless(g,{...counter,recklessHitId:cmd.hit?.recklessHitId})){
   counter.recklessHitId=cmd.hit.recklessHitId;
   options.push({id:'reckless-counter',label:'Reckless Assault — suffer 1 Health for +2 Damage on this basic Attack'});
  }
  offer(counter,options,`Brace: ${play.enemyName} dealt ${counter.heroHpBefore-counter.heroHpAfter} damage. Make an immediate basic Attack against the attacker?`, 'H001-010.Counter');
  return;
 }
 if(stage!=='settle'||!play.counter){reject('The affected Hero must accept the Brace counterattack first.');return}
 if(play.settled){
  if((play.counter.legacyBrace1061||play.counter.maulWeapon||play.counter.vampiricWeapon||play.counter.recklessAssault1061||play.counter.channelBrace1061||play.counter.starterCounterWeapon1061||play.counter.arcaneBallistaCopy||play.settled.wandCurseProof1061)&&!isDeepStrictEqual(play.strike,cmd.strike)){reject('This Brace counterattack was already settled.');return}
  if(!offerPhaseMaulCounter1061(r,rn,job,id,g,play,reject))offerPhaseWandCurse1061(r,rn,job,id,g,play.settled,answer,reject);
  return;
 }
 const priorUses=phaseDivineResolveUses1061(job);
 const allowDragonfire=phaseDragonfireReceipts1061(job).length===0;
 let igniteProtection;
 const result=roomBrace1061.settle(projectPhaseReactionEquipment1061(g,job),play.counter,cmd.strike,priorUses,{withRules:withEnemyRules1074,encounter:divineResolveCombatEncounter1061,allowDragonfire,
  onIgniteProtection:protection=>{igniteProtection=protection},
  flamingLongswordUses:phaseFlamingLongswordUses1061(job),vampiricUses:phaseVampiricCounterUses1061(job)});
 if(result.error){
  if(play.counter.maulWeapon||cmd.strike?.maulWeapon1061!==undefined){play.maulProofRejected=true;reject(result.error);}
  else if(enemyWorld1074.bloodletterAxe(g,'Aldric')){
   play.bloodletterCounterRejected1061=true;reject(result.error);
  }
  else if(play.counter.legacyBrace1061||play.counter.heavyCrossbowCopy||play.counter.arcaneBallistaCopy||play.counter.vampiricWeapon||cmd.strike?.vampiricWeapon1061!==undefined||play.counter.recklessAssault1061||
          cmd.strike?.recklessAssault1061!==undefined)reject(result.error);
  else if(statusRules33627.wearWeapon(g,'Aldric','EQ073')||enemyWorld1074.flamingLongswordCopy(g,'Aldric'))reject(result.error);
  else if(play.counter.channelBrace1061||play.counter.starterCounterWeapon1061||cmd.strike?.attack?.starterRiposte1061!==undefined)reject(result.error);
  else answer({used:false});
  return;
 }
 delete play.maulProofRejected;
 delete play.bloodletterCounterRejected1061;
 if(result.flamingLongsword)job.flamingLongswordScope1061=enemyWorld1074.scope(g);
 if(igniteProtection)play.igniteProtection1061=igniteProtection;
 play.strike=clone3301(cmd.strike);play.settled=result;
 if(!offerPhaseMaulCounter1061(r,rn,job,id,g,play,reject))offerPhaseWandCurse1061(r,rn,job,id,g,result,answer,reject);
}
function phaseVampiricCounterUses1061(job){
 return [job?.bracePlays,job?.postDamageCounterPlays1061,job?.lyraPlays1061].flatMap(plays=>[...(plays?.values()||[])])
  .map(play=>play.settled?.vampiricBrace||play.settled?.vampiricCounter||play.settled?.vampiricUncanny).filter(Boolean);
}
function validatePhaseVampiricCounter1061(job,before,next){
 const plays=[...(job?.bracePlays?.values()||[]),...(job?.postDamageCounterPlays1061?.values()||[])];
 if(plays.some(play=>(play.counter?.vampiricWeapon||play.vampiricCounterRequired)&&!play.settled))
  return 'The Enemy job must settle the approved Vampiric Longsword counterattack.';
 if([...(job?.lyraPlays1061?.values()||[])].some(play=>play.vampiricProofRejected))
  return 'The Enemy job must replay Lyra’s counterattack with the approved Vampiric Longsword proof.';
 const proofs=phaseVampiricCounterUses1061(job),field=enemyWorld1074.vampiricBraceField;
 const expected=Object.fromEntries(proofs.map(proof=>[proof.eventId,proof]));
 if(!isDeepStrictEqual(next[field]||{},expected))return 'The Enemy job must record the approved Vampiric Longsword effects.';
 if(enemyWorld1074.scope(before)===enemyWorld1074.scope(next)){
  const blood=new Map(proofs.filter(proof=>proof.effects?.blood).map(proof=>[proof.hero,proof.effects.blood]));
  for(const effect of blood.values())if(!enemyWorld1074.state(next).effects.some(candidate=>isDeepStrictEqual(candidate,effect)))
   return 'The Enemy job must retain the approved Blood Hunger bonus.';
  const enemies=enemyMap3301(next);
  if(proofs.some(proof=>proof.enemyHpAfter===0&&Number(enemies.get(proof.enemyId)?.enemy?.hp||0)>0))
   return 'The Enemy job must include the attacker defeated by the Vampiric Longsword.';
 }
 delete next[field];
 return null;
}
function validatePhaseRecklessBrace1061(job,before,next){
 const selected=[...(job?.bracePlays?.values()||[])].filter(play=>play.counter?.recklessAssault1061);
 if(selected.some(play=>!play.settled?.recklessBrace1061))
  return 'The Enemy job must settle Aldric’s approved Reckless Assault.';
 const proofs=selected.map(play=>play.settled.recklessBrace1061);
 const expected=Object.fromEntries(proofs.map(proof=>[proof.eventId,proof]));
 if(!isDeepStrictEqual(next.recklessBrace1061||{},expected))
  return 'The Enemy job must retain Aldric’s approved Reckless Assault damage and Health payment.';
 if(enemyWorld1074.scope(before)===enemyWorld1074.scope(next)){
  const enemies=enemyMap3301(next);
  if(proofs.some(proof=>proof.enemyHpAfter===0&&Number(enemies.get(proof.enemyId)?.enemy?.hp||0)>0))
   return 'The Enemy job must include the attacker defeated by Reckless Assault.';
 }
 delete next.recklessBrace1061;
 return null;
}
function validateImmediateBrace1061(job,before,next){
 if(!job.braceActionsSpent)return null;
 const paid=[...Array.from(job.bracePlays?.keys()||[],uid=>({uid,id:'H001-010'})),
  ...Array.from(job.braceShieldCards||[],uid=>({uid,id:'H001-007'}))];
 const zones=heroCardZones3310(next,'Aldric');
 if(getHeroActions3300(next,'Aldric')>getHeroActions3300(before,'Aldric')-job.braceActionsSpent||
    paid.some(({uid,id})=>zones.discard.filter(card=>card.uid===uid&&card.id===id).length!==1||
     [...zones.hand,...zones.deck].some(card=>card.uid===uid)))return 'Aldric must pay and discard the approved defensive Reaction.';
 const enemies=enemyMap3301(next);
 for(const play of job.bracePlays?.values()||[]){
  const enemy=enemies.get(play.enemyId)?.enemy,health=play.settled?.maulAfterHp;
  if(health!=null&&Number(enemy?.hp||0)>health)return 'The Enemy job must apply the approved Maul Brace damage.';
  if(play.settled?.used&&(!next.divineResolve1061?.includes(play.settled.encounter)||Number(enemy?.hp||0)>0))
   return 'The Enemy job must include Aldric’s resolved Brace counterattack.';
 }
 return null;
}
function cancelEnemyChoices1074(r,rn,token,reason){for(const c of r.enemyChoices1074?.values()||[]){if(c.jobToken!==token||c.result||c.cancelled)continue;c.cancelled=true;for(const peer of r.clients)if(peer.role===c.resolverRole||peer.role===c.responderRole)send(peer,{type:'ENEMY_CHOICE_CANCELLED1074',room:rn,from:'SERVER',data:{id:c.id,reason}})}}
function phaseArrowsMoves1061(job){
 return [...(job?.lyraPlays1061?.values()||[]),...(job?.sidestepPlays1061?.values()||[])]
  .map(play=>play.arrowsReaction).filter(proof=>proof?.option.arrows);
}
function arrowsReactionChoice1061(r,rn,ws,id,cmd,g,job,reject){
 const hero=cmd.targetId,isLyra=hero==='Lyra',stage=cmd.lyraStage;
 const smoke=stage==='smoke'||stage==='settle-smoke';
 const rule=encounterEffects1070.arrowsReactions[isLyra?(smoke?'H002-008':'H002-007'):'H015-014'];
 const plays=isLyra?(job.lyraPlays1061??=new Map()):(job.sidestepPlays1061??=new Map());
 const answer=data=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,hero,...data}});
 if(job===r.enemyActivation1074){answer({optionId:'decline'});return}
 if(stage==='settle-evasive'||stage==='settle-smoke'||cmd.sidestepStage==='settle'){
  const play=plays.get(cmd.cardUid),proof=play?.arrowsReaction,expected=proof&&{beforeActions:play.actionsBefore,
   afterActions:play.actionsBefore-proof.option.cost,to:proof.option.to||null};
  if(!proof||proof.card.id!==rule.id||play.id!==cmd.priorId||play.enemyId!==cmd.sourceUid||!isDeepStrictEqual(expected,smoke?cmd.smokeResult:isLyra?cmd.evasiveResult:cmd.sidestepResult)){
   reject(`${rule.name} requires the approved Move and its full saved Action cost.`);return;
  }
  proof.confirmed=true;
  answer(smoke?{smokeSettled:true}:isLyra?{evasiveSettled:true}:{sidestepSettled:true});return;
 }
 const witness=smoke?cmd.smokeProof:isLyra?cmd.evasiveProof:cmd.sidestepProof,trial=clone3301(g),source=enemyWorld1074.find(trial,cmd.sourceUid,false);
 const body=statusRules33627.body(trial,hero),card=heroCardZones3310(trial,hero).hand.find(row=>row.uid===cmd.cardUid&&row.id===rule.id);
 const alreadyCountered=!isLyra&&[...(job.postDamageCounterPlays1061?.values()||[])].filter(play=>play.hero===hero).length;
 const actionsSpent=[...plays.values()].reduce((n,play)=>n+(play.arrowsReaction?.option.cost||1),Number(alreadyCountered));
 const actions=Number(body?.actions||0)-actionsSpent;
 const decline=()=>answer({optionId:'decline'});
 if(!witness||!source||!card||witness.actions!==actions||witness.from!==enemyWorld1074.key(statusRules33627.position(trial,hero))||
    plays.has(cmd.cardUid)||statusRules33627.has(source.en,'Stunned')||statusRules33627.has(source.en,'Knocked Down')||
    phaseArrowsMoves1061(job).length){decline();return}
 const activation=`${enemyWorld1074.phaseToken(trial)}:${source.uid}:${Number(source.en.enemyState1074?.activationSerial||0)+1}`;
 if(witness.activation!==activation||typeof witness.hitId!=='string'||!witness.hitId.startsWith(activation+'/')||
    !/^[1-9]\d*$/.test(witness.hitId.slice(activation.length+1))){decline();return}
 if(source.key!==witness.enemyKey){
  const path=dragonfireOverwatch1061.enemyEntryRoute(trial,cmd.sourceUid,witness.route);
  if(!path||path.at(-1)!==witness.enemyKey){decline();return}
  source.t.enemies=source.t.enemies.filter(enemy=>enemy!==source.en);
  (trial.tiles[witness.enemyKey].enemies??=[]).push(source.en);
 }
 const W=enemyWorld1074,context=W.context(trial,source.en),target=W.B.chooseTarget(context);
 const distance=W.B.distance(context,witness.enemyKey,witness.from);
 if(target?.id!==hero||!Number.isFinite(distance)||distance>W.B.attackRange(context,context.enemy,witness.enemyKey,witness.from,distance)){
  decline();return;
 }
 const options=encounterEffects1070.arrowsReactionChoices(trial,hero,cmd.cardUid,actionsSpent);
 const offered=[...r.enemyChoices1074.values()].some(choice=>choice.jobToken===job.token&&choice.arrowsReaction?.hitId===witness.hitId&&
  (choice.arrowsReaction.card.id===rule.id||!choice.result||choice.result.optionId!=='decline'));
 if(!options.length||offered){
  decline();return;
 }
 const choice={id,hero,ability:smoke?'H002-008.SmokeBomb':isLyra?'H002-007.Evasive':'H015-014.Sidestep',prompt:`${source.en.name} declares an Attack against ${hero}. ${rule.name} — choose one.`,
  options:[...options.map(({id,label})=>({id,label})),{id:'decline',label:'Decline Reaction'}],hand:[],jobToken:job.token,
  resolverRole:job.resolverRole,...(isLyra?{lyraStage:stage}:{}),
  arrowsReaction:{hero,card,options,round:g.round,hitId:witness.hitId,enemyId:cmd.sourceUid,actions}};
 rememberEnemyChoice1074(r,choice);offerEnemyChoice1074(r,rn,choice);
}

function lyraTimingChoice1061(r,rn,ws,id,cmd,g,reject){
 const job=equipmentReactionJob1061(r,ws,cmd,g),stage=cmd.lyraStage,hero='Lyra';
 const immediate=job===r.enemyActivation1074;
 if(!job||cmd.targetId!==hero||!['declare','feint','feint-discard','settle-counter','evasive','settle-evasive','smoke','settle-smoke'].includes(stage)){reject('Lyra’s Reaction requires the active rules worker and Attack window.');return}
 if(['evasive','settle-evasive','smoke','settle-smoke'].includes(stage)){arrowsReactionChoice1061(r,rn,ws,id,cmd,g,job,reject);return}
 const answer=(result={optionId:'decline'})=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,hero,...result}});
 const source=enemyWorld1074.find(g,cmd.sourceUid)?.en;
 const zones=heroCardZones3310(g,hero),body=statusRules33627.body(g,hero),plays=job.lyraPlays1061??=new Map();
 if((stage==='declare'||stage==='settle-counter')&&immediate&&source!==enemyWorld1074.find(g,job.enemyId)?.en){
  reject('Uncanny Reflexes requires the declared Enemy Attack in this activation.');return;
 }
 if(stage==='settle-counter'){
  const play=plays.get(cmd.cardUid);
  if(!play||play.id!==cmd.priorId||play.enemyId!==cmd.sourceUid){reject('Lyra must accept this exact counterattack first.');return}
  if(play.settled){
   if(!isDeepStrictEqual(play.strike,cmd.strike)){reject('This Uncanny Reflexes counterattack was already settled.');return}
   if(!offerPhaseMaulCounter1061(r,rn,job,id,g,play,reject))offerPhaseWandCurse1061(r,rn,job,id,g,play.settled,answer,reject);
   return;
  }
  const allowDragonfire=phaseDragonfireReceipts1061(job).length===0;
  const result=uncannyReflexes1061.settle(projectPhaseReactionEquipment1061(g,job),play,cmd.strike,{withRules:withEnemyRules1074,immediate,allowDragonfire,
   flamingLongswordUses:phaseFlamingLongswordUses1061(job),vampiricUses:phaseVampiricCounterUses1061(job),
   divineResolve:(trial,hero,enemy)=>stagePhaseDivineResolve1061(g,job,trial,hero,enemy)});
  if(result.error){
   if(cmd.strike?.maulWeapon1061!==undefined||maulOfTheMountain1061.weapon(g,hero))play.maulProofRejected=true;
   if(play.vampiricTurn||cmd.strike?.vampiricWeapon1061!==undefined)play.vampiricProofRejected=true;
   if(enemyWorld1074.bloodletterAxe(g,hero))play.bloodletterCounterRejected1061=true;
   reject(result.error);return;
  }
  delete play.maulProofRejected;
  delete play.vampiricProofRejected;
  delete play.bloodletterCounterRejected1061;
  if(result.flamingLongsword)job.flamingLongswordScope1061=enemyWorld1074.scope(g);
  if(result.arcaneBallistaCopy)play.arcaneBallistaCopy=result.arcaneBallistaCopy;
  play.strike=clone3301(cmd.strike);play.settled=result;
  if(!offerPhaseMaulCounter1061(r,rn,job,id,g,play,reject))offerPhaseWandCurse1061(r,rn,job,id,g,result,answer,reject);
  return;
 }
 const cardId=stage==='declare'?'H002-010':'H002-009';
 const card=zones.hand.find(entry=>entry.uid===cmd.cardUid&&entry.id===cardId&&entry.cost===1&&entry.speed==='Reaction');
 const actionsSpent=[...plays.values()].reduce((n,play)=>n+(play.arrowsReaction?.option.cost||1),0);
 const available=Number(body?.actions||0)-Number(body?.attackOnlyActions||0)-actionsSpent;
 if(!source||!card||available<1||Number(body?.hp||0)<=0||plays.has(card.uid)||statusRules33627.actionError(body,{duringTurn:false})){answer();return}
 const vampiricTurn=stage==='declare'?cmd.vampiricTurn1061:undefined;
 if(vampiricTurn!==undefined&&!uncannyReflexes1061.activeVampiricTurn(g,source,vampiricTurn,immediate)){
  reject('The Vampiric Longsword requires Lyra’s original declaring Enemy activation.');return;
 }
 let options=[],hand=[],prompt;
 if(stage==='declare'){
  options=[{id:'stealth',label:'Gain Stealth'},{id:'counter',label:'After this Attack, make a basic Attack against the attacker if legal'}];
  const projected=projectPhaseHeavyCrossbow1061(g,job),crossbow=heroAttackValue1074.reloadableCrossbow(projected,hero,'EQ054');
  const ballistaCopy=heroAttackValue1074.arcaneBallistaCopy(g,hero);
  const exhausted=ballistaCopy&&(heroAttackValue1074.arcaneBallistaExhausted(g,hero)||
   phaseArcaneBallistaPlays1061(job).some(play=>play.settled?.arcaneBallistaCopy===ballistaCopy));
  if(exhausted||crossbow&&heroAttackValue1074.crossbowUnloaded(projected,hero))options.pop();
  prompt=`${source.name} declares an Attack against Lyra. Uncanny Reflexes — choose one:`;
 }else if(stage==='feint'){
  if(cmd.damage!==0||!Number.isSafeInteger(cmd.before)||cmd.before<1||cmd.after!==cmd.before){answer();return}
  if(cmd.canDraw===true)options.push({id:'draw',label:'Draw 2 cards, then discard 1'});
  if(cmd.canExpose===true)options.push({id:'expose',label:'The attacking Enemy gains Exposed'});
  prompt='Feint — choose one:';
 }else{
  const prior=r.enemyChoices1074.get(cmd.priorId);
  if(prior?.jobToken!==job.token||prior.lyraStage!=='feint'||prior.lyraCardUid!==card.uid||prior.lyraEnemy!==cmd.sourceUid||prior.result?.optionId!=='draw'||prior.lyraDiscardOffered){answer();return}
  const legal=new Map([...zones.hand,...zones.deck,...zones.discard].filter(entry=>entry.uid!==card.uid).map(entry=>[entry.uid,entry]));
  if(!Array.isArray(cmd.hand)||!cmd.hand.length||cmd.hand.length>100||new Set(cmd.hand.map(entry=>entry?.uid)).size!==cmd.hand.length||cmd.hand.some(entry=>!legal.has(entry?.uid))){answer();return}
  prior.lyraDiscardOffered=true;
  hand=cmd.hand.map(({uid})=>({uid,id:legal.get(uid).id,name:legal.get(uid).name}));
  options=[{id:'discard',label:'Choose a card to discard',requiresCard:true}];prompt='Feint: choose a card to discard';
 }
 if(!options.length){answer();return}
 options.push({id:'decline',label:'Decline Reaction'});
 const choice={id,hero,ability:cardId,prompt,options,hand,jobToken:job.token,resolverRole:job.resolverRole,
  lyraStage:stage,lyraCardUid:card.uid,lyraEnemy:cmd.sourceUid,lyraActionsBefore:Number(body.actions||0)-actionsSpent,
  ...(stage==='declare'?{lyraUncannyCard:clone3301(card),vampiricTurn}:{})};
 rememberEnemyChoice1074(r,choice);offerEnemyChoice1074(r,rn,choice);
}
function validateArrowsReaction1061(next,proof){
 const {confirmed,hero,card,round,option}=proof,zones=heroCardZones3310(next,hero);
 const discarded=zones.discard.find(held=>held.uid===card.uid),projected=encounterEffects1070.arrowsMoveState(next);
 if(!confirmed||!isDeepStrictEqual(discarded,card)||[...zones.hand,...zones.deck].some(held=>held.uid===card.uid)||
    option.arrows?.ids.some(id=>!isDeepStrictEqual(projected[id],{hero,round})))
  return `${encounterEffects1070.arrowsReactions[card.id].name} must pay, discard and settle the approved Reaction.`;
 return null;
}
function validateSidestep1061(job,next){
 const plays=[...(job?.sidestepPlays1061?.values()||[])];
 const expected=Object.fromEntries(plays.map(play=>[play.id,play.receipt]));
 if(!isDeepStrictEqual(next.sidestepReceipts1061||{},expected))return 'The Enemy Phase must include Lucien’s selected Sidestep.';
 for(const play of plays){const error=validateArrowsReaction1061(next,play.arrowsReaction);if(error)return error}
 delete next.sidestepReceipts1061;
 return null;
}
function validateLyraTiming1061(job,next,{immediate=false}={}){
 for(const play of job?.lyraPlays1061?.values()||[]){
  const expected=play.settled?{...play.receipt,strike:play.settled.strike}:play.receipt;
  if(!isDeepStrictEqual(next.lyraTimingReceipts1061?.[play.id],expected))return 'The result did not settle Lyra’s selected Reaction.';
  if(play.settled?.channelAttack1061||play.settled?.starterRiposte1061||play.settled?.arcaneBallistaCopy){
   const strike=play.settled.strike,enemy=enemyMap3301(next).get(strike.targetId)?.enemy;
   if(enemy&&Number(enemy.hp)>phaseChannelHealthLimit1061(job,next,play.settled,strike.targetId,strike.afterHp))
    return 'The result must include the approved Uncanny Reflexes damage.';
  }
  if(play.arrowsReaction){const error=validateArrowsReaction1061(next,play.arrowsReaction);if(error)return error}
  if(play.uncannyCard){
   const zones=heroCardZones3310(next,'Lyra');
   const matches=[...zones.hand,...zones.discard,...zones.deck].filter(card=>card.uid===play.uncannyCard.uid);
   if(matches.length!==1||!isDeepStrictEqual(matches[0],play.uncannyCard)||
      (immediate||play.settled?.arcaneBallistaCopy)&&Number(statusRules33627.body(next,'Lyra')?.actions||0)>play.actionsBefore-1){
    return 'Uncanny Reflexes must pay one saved Action and settle the approved physical card.';
   }
  }
 }
 delete next.lyraTimingReceipts1061;
 return null;
}
function maleficEchoChoice1061(r,rn,ws,id,cmd,g,reject){
 const job=equipmentReactionJob1061(r,ws,cmd,g),hero='Veyra';
 if(!job||cmd.targetId!==hero){reject('Malefic Echo requires the current Enemy activation and Veyra.');return}
 const decline=()=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,hero,optionId:'decline'}});
 const proof=cmd.maleficEcho1061,source=enemyWorld1074.find(g,cmd.sourceUid,false),body=statusRules33627.body(g,hero);
 const plays=job.maleficEchoPlays1061??=new Map();
 const card=heroCardZones3310(g,hero).hand.find(entry=>entry.uid===proof?.cardUid&&entry.id==='H013-017'&&entry.speed==='Reaction'&&entry.cost===1);
 const payment=card&&apprenticeStaff1061.apprenticeWeapon(g,hero)?
  apprenticeStaff1061.reactionPayment(g,hero,card,apprenticeReactionEncounter1061(job,hero)):null;
 const cost=payment?.cost??1,paid=[...plays.values()].reduce((sum,play)=>sum+(play.payment?.cost??1),0);
 if(!source||!card||!(Number(body?.hp)>0)||statusRules33627.actionError(body,{duringTurn:false})||
    Number(body.actions||0)-Number(body.attackOnlyActions||0)<paid+holdTheLinePaid1061(job,hero)+cost||plays.has(card.uid)||
    !['Knocked Down','Staggered'].includes(proof?.status)||!statusRules33627.isHarmful(proof.status)||
    typeof proof.token!=='string'||!proof.token||proof.token.length>200||
    typeof proof.from!=='string'||typeof proof.to!=='string'||
    enemyWorld1074.B.distance(enemyWorld1074.context(g,source.en),proof.from,proof.to)>2){decline();return}
 if(payment&&!currentMaleficRemoval1061(g,job,source,hero,proof,r.enemyActivation1074===job)){decline();return}
 const choice={id,hero,ability:'H013-017',
  prompt:`${source.en.name} removed ${proof.status}. Play Malefic Echo for ${cost} Action${cost===1?'':'s'} to reapply it for the current activation?`,
  options:[{id:'echo',label:'Reapply '+proof.status},{id:'decline',label:'Decline Reaction'}],
  hand:[],jobToken:job.token,resolverRole:job.resolverRole,
  maleficEcho1061:{cardUid:card.uid,enemyId:source.en.roomEnemyId3301,status:proof.status,token:proof.token},
  apprenticePayment1061:payment};
 rememberEnemyChoice1074(r,choice);
 offerEnemyChoice1074(r,rn,choice);
}
function currentMaleficRemoval1061(g,job,source,hero,proof,immediate){
 const W=enemyWorld1074,S=statusRules33627,c=g.campaign||{};
 if(immediate&&W.find(g,job.enemyId,false)?.en!==source.en||!S.has(source.en,proof.status)||
    proof.from!==W.key(S.position(g,hero))||!g.tiles?.[proof.from]||!g.tiles?.[proof.to])return false;
 const prefix=`${c.instanceId32537||''}:${c.currentQuest||''}:${c.day||0}:${g.round||1}:enemy:`;
 const prior=Number(source.en.statusEnemySerial33627||0);
 if(proof.token!==`${prefix}${prior+1}`&&(immediate||W.enemyId(source.en)!=='E032'||proof.token!==`${prefix}${prior+2}`))return false;
 if(proof.status==='Knocked Down')return proof.route===undefined&&source.key===proof.to&&!S.has(source.en,'Stunned');
 return proof.route===undefined?source.key===proof.to:
  dragonfireOverwatch1061.enemyEntryRoute(g,source.en.roomEnemyId3301,proof.route)?.at(-1)===proof.to;
}
function validateMaleficEcho1061(job,next){
 const receipts=next.maleficEchoReceipts1061||{},plays=job?.maleficEchoPlays1061;
 if(Object.keys(receipts).length!==(plays?.size||0))return 'The result did not settle Veyra’s selected Malefic Echo.';
 for(const play of plays?.values()||[])if(!isDeepStrictEqual(receipts[play.id],play.receipt))return 'Malefic Echo must reapply the exact removed Status.';
 delete next.maleficEchoReceipts1061;
 return null;
}
function wandReactionChoice1061(r,rn,ws,id,cmd,g,reject){
 const job=equipmentReactionJob1061(r,ws,cmd,g),hero=String(cmd.targetId||''),proof=cmd.wandReaction1061;
 if(!job||!party3300(g).includes(hero)||typeof proof?.cardUid!=='string'||!proof.cardUid){reject('Shadow Step requires the current Enemy job and the caster.');return}
 const decline=()=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,hero,optionId:'decline'}});
 const card=priorArcaneCard1061(job,heroCardZones3310(g,hero),proof?.cardUid);
 const source=enemyWorld1074.find(g,cmd.sourceUid,false),unit=statusRules33627.body(g,hero);
 if(!source||!card||card.id!==proof.cardId||!wandShadows1061.ownsReactionSpell(hero,card)||!(Number(unit?.hp)>0)||
    !statusRules33627.wearWeapon(g,hero,'EQ072')){decline();return}
 const prior=[...(job.wandReactionMoves1061?.values()||[])].findLast(move=>move.hero===hero);
 const origin=(hero===blink1061.hero?job.vaelisReactionPosition1061:prior?.tileKey)||enemyWorld1074.key(statusRules33627.position(g,hero));
 const play=job.maleficEchoPlays1061?.get(card.uid);
 const {paid,from}=proof;
 let castId;
 if(card.id==='H013-017'){
  if(play?.id!==proof.castId||play.receipt.enemyId!==cmd.sourceUid||origin!==from){decline();return}
  castId=play.id;
 }else if(card.id===blink1061.cardId){
  const blink=job.blinkPlays1061?.get(proof.castId);
  if(!blink||blink.cardUid!==card.uid||blink.enemyId!==cmd.sourceUid||blink.tileKey!==from){decline();return;}
  castId=proof.castId;
 }else if(card.id===phaseShift1061.cardId&&proof.castId){
  const shift=job.phaseShiftPlays1061?.get(proof.castId);
  if(!shift||shift.cardUid!==card.uid||shift.enemyId!==cmd.sourceUid||(shift.tileKey||shift.from)!==from||origin!==from){decline();return;}
  castId=proof.castId;
 }else if(card.id===temporalStasis1061.cardId){
  const stasis=job.temporalStasisPlays1061?.get(proof.castId);
  if(!stasis||stasis.target===hero||stasis.cardUid!==card.uid||stasis.enemyId!==cmd.sourceUid||stasis.origin!==from){decline();return;}
  castId=proof.castId;
 }else{
  // The active phase worker observed the same physical card move to discard and its Action cost.
  const approvedCosts=hero===blink1061.hero?phaseBlinkPlays1061(job).concat(phaseTemporalStasisPlays1061(job))
   .reduce((sum,play)=>sum+play.cost+(play.moveCost||0),0):0;
  const earlier=(job.wandReactionSpends1061?.[hero]||0)+approvedCosts,limit=Number(unit.actions)-Number(unit.attackOnlyActions||0);
  if(!paid||!Number.isSafeInteger(paid.before)||!Number.isSafeInteger(paid.after)||paid.after<0||
     paid.before-paid.after!==card.cost||Math.max(paid.before,earlier+card.cost)>limit||paid.from!==origin){decline();return}
  if(from!==origin){decline();return;}
  castId=id;
 }
 const used=job.wandReactionOffers1061??=new Set(),key=JSON.stringify([hero,card.uid]);
 if(used.has(key)){decline();return}
 used.add(key);
 if(paid)(job.wandReactionSpends1061??={})[hero]=(job.wandReactionSpends1061[hero]||0)+card.cost;
 const trial=clone3301(g);
 if(!trial.tiles?.[from]){decline();return}
 const [x,y]=from.split(',').map(Number);
 Object.assign(statusRules33627.position(trial,hero),{x,y});
 const moves=withEnemyRules1074(trial,()=>wandShadows1061.reactionOptions(trial,hero)).slice(0,16);
 if(!moves.length){decline();return}
 const options=[{id:'decline',label:'Decline Shadow Step'},...moves];
 const c={id,hero,ability:'EQ072',prompt:'Wand of Shadows — Shadow Step: move to one connected Location without reactions?',
  options,hand:[],jobToken:job.token,resolverRole:job.resolverRole,
  wandReaction1061:{castId,cardUid:card.uid,cardId:card.id,hero,from,sourceUid:cmd.sourceUid}};
 rememberEnemyChoice1074(r,c);offerEnemyChoice1074(r,rn,c);
}
function validateWandReaction1061(job,next){
 const received=next.wandReactionReceipts1061||{},accepted=job?.wandReactionMoves1061;
 if(Object.keys(received).length!==(accepted?.size||0))return 'The result did not settle the selected Shadow Step.';
 for(const [id,receipt] of accepted||[]){
  const zones=heroCardZones3310(next,receipt.hero);
  if(!isDeepStrictEqual(received[id],receipt)||!zones.discard.some(c=>c.id===receipt.cardId&&c.uid===receipt.cardUid)||
     zones.hand.some(c=>c.uid===receipt.cardUid))return 'Shadow Step must use the exact resolved Spell and selected connection.';
 }
 delete next.wandReactionReceipts1061;
 return null;
}
function validGarrukDamageWitness1061(unit,proof){
 const witness=proof?.witness;
 return !!witness&&Number.isInteger(proof.before)&&proof.before>0&&proof.before<=Number(unit?.maxHp||unit?.max||unit?.hp)&&
  Number.isInteger(witness.amount)&&witness.amount>0&&witness.amount<=100&&
  ['','physical','arcane','fire','cold','lightning','poison','radiant','shadow'].includes(witness.type)&&
  Array.isArray(witness.conditions)&&witness.conditions.length<=32&&witness.conditions.every(condition=>
   typeof condition==='string'&&condition.length<100||condition?.name==='Barrier'&&[1,2].includes(condition.remaining));
}
function rageBeyondDeathChoice1061(r,rn,ws,id,cmd,g,reject){
 const W=enemyWorld1074,S=statusRules33627,R=garrukRageBeyondDeath1061;
 const job=equipmentReactionJob1061(r,ws,cmd,g),proof=cmd.rageBeyondDeath1061,hero=R.hero;
 const source=W.find(g,cmd.sourceUid,false),printed=source&&W.C.byId[W.enemyId(source.en)],immediate=job===r.enemyActivation1074;
 if(!job||!R.available(g)||cmd.targetId!==hero||job.rageBeyondDeath1061||!printed||
    !validGarrukDamageWitness1061(S.body(g,hero),proof)||typeof proof.lossId!=='string'||proof.sourceId!==cmd.sourceUid||
    !dragonfireCounter1061.hitFromActivation(g,{enemy:source.en,printed},proof.lossId,immediate)||
    immediate&&W.find(g,job.enemyId,false)?.en!==source.en||
    proof.heroKey!==W.key(S.position(g,hero))||!Array.isArray(proof.enemies)||proof.enemies.length>100){
  reject('Rage Beyond Death requires Garruk’s current lethal Enemy Attack.');return;
 }
 const trial=projectPhaseReactionEquipment1061(g,job),unit=S.body(trial,hero);
 unit.hp=proof.before;unit.conditions=clone3301(proof.witness.conditions);
 let observed;
 S.damage(unit,proof.witness.amount,{damageType:proof.witness.type,beforeDefeat:loss=>{observed=loss.damage;return true}});
 if(observed!==proof.damage){
  reject('Rage Beyond Death can only replace lethal damage after mitigation.');return;
 }
 unit.hp=proof.before;
 const observedEnemies=new Set();
 for(const snapshot of proof.enemies){
  const row=snapshot&&W.find(trial,snapshot.id,false);
  const max=Math.max(Number(row?.en.hp||0),Number(row?.en.max||0),Number(W.C.byId[W.enemyId(row?.en)]?.hp||0));
  const route=snapshot?.route===undefined?null:dragonfireOverwatch1061.enemyEntryRoute(g,snapshot.id,snapshot.route);
  if(!row||observedEnemies.has(snapshot.id)||!Number.isSafeInteger(snapshot.hp)||snapshot.hp<1||snapshot.hp>max||
     !Array.isArray(snapshot.conditions)||snapshot.conditions.length>32||
     (row.key!==snapshot.tileKey||snapshot.route!==undefined)&&route?.at(-1)!==snapshot.tileKey){
   reject('Rage Beyond Death requires each Enemy’s legal Location and Health.');return;
  }
  observedEnemies.add(snapshot.id);
  row.en.hp=snapshot.hp;row.en.conditions=clone3301(snapshot.conditions);
  if(row.key!==snapshot.tileKey){
   row.t.enemies=row.t.enemies.filter(enemy=>enemy!==row.en);
   (trial.tiles[snapshot.tileKey].enemies??=[]).push(row.en);
  }
 }
 const resolve=targetId=>{const copy=clone3301(trial);return withEnemyRules1074(copy,()=>R.resolve(copy,{...proof,targetId}))};
 const survival=resolve(null),options=R.targets(trial).filter(target=>observedEnemies.has(target.id));
 const approved=new Map();
 for(const target of options){const result=resolve(target.id);if(result)approved.set(target.id,result)}
 job.rageBeyondDeath1061=survival;
 if(approved.size<2){
  const receipt=[...approved.values()][0]??survival;
  const result={id,hero,optionId:receipt.attack?.targetId||'decline',rageBeyondDeath:receipt};
  job.rageBeyondDeath1061=receipt;
  rememberEnemyChoice1074(r,{id,hero,jobToken:job.token,resolverRole:job.resolverRole,result});
  send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:result});return;
 }
 const choice={id,hero,jobToken:job.token,resolverRole:job.resolverRole,ability:'Rage Beyond Death',
  prompt:'Rage Beyond Death — choose an Enemy for a free Basic Attack.',
  options:[...options.filter(target=>approved.has(target.id)).map(target=>({id:target.id,label:`${target.name} (${target.hp} Health)`})),
   {id:'decline',label:'Skip the free Basic Attack'}],hand:[],rageBeyondDeath1061:approved};
 rememberEnemyChoice1074(r,choice);offerEnemyChoice1074(r,rn,choice);
}
function tooAngryToFallChoice1061(r,rn,ws,id,cmd,g,reject){
 const job=equipmentReactionJob1061(r,ws,cmd,g),hero='Garruk';
 if(!job||cmd.targetId!==hero){reject('Too Angry to Fall requires the current Enemy job and Garruk.');return}
 const decline=()=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,hero,optionId:'decline'}});
 const proof=cmd.tooAngryToFall1061,source=enemyWorld1074.find(g,cmd.sourceUid,false),card=tooAngryToFall1061.option(g);
 if(!source||!card||card.uid!==proof?.cardUid||job.tooAngryToFall1061||
    r.enemyActivation1074&&enemyWorld1074.find(g,job.enemyId,false)?.en!==source.en){decline();return}
 const trial=clone3301(g),unit=statusRules33627.body(trial,hero);
 const witness=proof.witness;
 if(!validGarrukDamageWitness1061(unit,proof)){decline();return}
 unit.hp=proof.before;unit.conditions=clone3301(witness.conditions);
 const attempted=tooAngryToFall1061.decideAtLethalDamage(trial,{sourceId:cmd.sourceUid,lossId:id,choose:({cardUid})=>cardUid});
 statusRules33627.damage(unit,witness.amount,{damageType:witness.type,beforeDefeat:attempted});
 const receipt=trial[tooAngryToFall1061.field];
 if(receipt?.lossId!==id||receipt.damage!==proof.damage){decline();return}
 const c={id,hero,ability:'H012-014',prompt:source.en.name+' would reduce Garruk to 0 Health. Play Too Angry to Fall for 1 Action and remain at 1 Health?',
  options:[{id:'survive',label:'Remain at 1 Health'},{id:'decline',label:'Decline Reaction'}],hand:[],
  jobToken:job.token,resolverRole:job.resolverRole,tooAngryToFall1061:receipt};
 rememberEnemyChoice1074(r,c);offerEnemyChoice1074(r,rn,c);
}
function validateTooAngryToFall1061(job,before,next,{immediate=false}={}){
 const field=tooAngryToFall1061.field,receipt=job?.tooAngryToFall1061,prior=tooAngryToFall1061.priorUse(before);
 if(!receipt)return next[field]&&!isDeepStrictEqual(next[field],before[field])?'Too Angry to Fall requires an accepted Garruk choice.':null;
 if(prior||!isDeepStrictEqual(next[field],receipt))return 'The Enemy job did not settle its exact Too Angry to Fall receipt.';
 const body=statusRules33627.body(next,'Garruk'),zones=heroCardZones3310(next,'Garruk');
 const original=heroCardZones3310(before,'Garruk').hand.find(card=>card.uid===receipt.cardUid);
 const discarded=zones.discard.filter(card=>card.uid===receipt.cardUid);
 if(!original||discarded.length!==1||!isDeepStrictEqual(discarded[0],original)||
    [...zones.hand,...zones.deck].some(card=>card.uid===receipt.cardUid)||
    immediate&&Number(body?.actions||0)>getHeroActions3300(before,'Garruk')-receipt.cost)
  return 'Too Angry to Fall must discard the approved physical card and pay its general Action.';
 return null;
}
function arcaneFocusReactionUsed1061(job,encounter){
 return !!encounter&&phaseArcaneReactions1061(job).some(play=>play.staffEncounter===encounter);
}
function dodgeRollChoice1061(r,rn,ws,id,cmd,g,reject){
 const rule=dodgeRoll1061,job=equipmentReactionJob1061(r,ws,cmd,g),request=cmd.dodgeRoll1061;
 if(!job||cmd.targetId!==rule.hero||!request||request.enemyId!==cmd.sourceUid){
  reject('Dodge Roll requires Rowan’s declared Attack in the current Enemy job.');return;
 }
 const plays=job.dodgeRollPlays1061??=new Map();
 const immediateEnemy=job===r.enemyActivation1074?enemyWorld1074.find(g,job.enemyId,false)?.en.roomEnemyId3301:null;
 const ballista=Object.hasOwn(request,'ballistaIndex');
 const shot=ballista&&job===r.phaseTxn3320&&enemyWorld1074.q010BallistaShot(g,request.ballistaIndex);
 const redirect=job.holdTheLine1061?.get(request.hitId);
 const ballistaProof=shot&&(shot.victim===rule.hero||redirect?.hero===rule.hero)&&request.enemyId===shot.sourceId&&
  request.hitId===shot.hitId&&rule.offer(g,request.cardUid)?{enemyId:shot.sourceId,hitId:shot.hitId,cardUid:request.cardUid}:null;
 const proof=ballista?ballistaProof:(job!==r.enemyActivation1074||immediateEnemy)&&dodgeRollRoom1061.offer(g,request,immediateEnemy,redirect);
 if(!proof||[...plays.values()].some(play=>play.cardUid===proof.cardUid)||
    [...r.enemyChoices1074.values()].some(choice=>choice.jobToken===job.token&&choice.dodgeRoll1061?.hitId===proof.hitId)){
  send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,hero:rule.hero,optionId:'decline'}});return;
 }
 const attacker=ballista?`Fortress Gate Ballista ${shot.index+1}`:enemyWorld1074.find(g,proof.enemyId,false).en.name;
 const choice={id,hero:rule.hero,ability:rule.cardId,prompt:`${attacker} targets Rowan. Play Dodge Roll to gain Guarded for this Attack?`,
  options:[{id:'dodge',label:'Play Dodge Roll (0 Actions)'},{id:'decline',label:'Decline Reaction'}],hand:[],
  jobToken:job.token,resolverRole:job.resolverRole,dodgeRoll1061:proof};
 rememberEnemyChoice1074(r,choice);offerEnemyChoice1074(r,rn,choice);
}
function validateDodgeRoll1061(job,before,next,{immediate=false}={}){
 const rule=dodgeRoll1061,plays=job?.dodgeRollPlays1061||new Map();
 if(!isDeepStrictEqual(next[rule.proofField]||{},Object.fromEntries(plays))||rule.active(statusRules33627.body(next,rule.hero)))
  return 'The Enemy job must finish exactly the approved Dodge Roll reactions.';
 if(!plays.size)return null;
 const prior=heroCardZones3310(before,rule.hero),zones=heroCardZones3310(next,rule.hero);
 const mayReshuffle=!immediate&&next.round>before.round&&prior.deck.length<=5;
 for(const {cardUid} of plays.values()){
  const card=prior.hand.find(held=>held.uid===cardUid&&held.id===rule.cardId);
  const copies=(mayReshuffle?[...zones.hand,...zones.deck,...zones.discard]:zones.discard).filter(held=>held.uid===cardUid);
  if(!card||copies.length!==1||!isDeepStrictEqual(copies[0],card)||!mayReshuffle&&[...zones.hand,...zones.deck].some(held=>held.uid===cardUid))
   return 'Rowan must discard the approved physical Dodge Roll.';
 }
 delete next[rule.proofField];
 return null;
}
function phaseShiftChoice1061(r,rn,ws,id,cmd,g,reject){
 const rule=phaseShift1061,job=equipmentReactionJob1061(r,ws,cmd,g),request=cmd.phaseShift1061;
 if(!job||cmd.targetId!==rule.hero||!request||request.enemyId!==cmd.sourceUid){
  reject('Phase Shift requires Vaelis’s choice during the current Enemy damage.');return;
 }
 const decline=()=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,hero:rule.hero,optionId:'decline'}});
 const plays=job.phaseShiftPlays1061??=new Map();
 if([...plays.values()].some(play=>play.cardUid===request.cardUid||play.hitId===request.hitId)||
    [...r.enemyChoices1074.values()].some(choice=>choice.jobToken===job.token&&choice.phaseShift1061?.hitId===request.hitId&&!choice.result)){
  decline();return;
 }
 const immediate=job===r.enemyActivation1074,immediateEnemy=immediate?enemyWorld1074.find(g,job.enemyId,false)?.en.roomEnemyId3301:null;
 if(immediate&&!immediateEnemy){decline();return;}
 const context={immediateEnemy,prior:phaseArcaneReactions1061(job),position:job.vaelisReactionPosition1061,
  redirect:job.holdTheLine1061?.get(request.hitId),withRules:withEnemyRules1074};
 let proof;
 if(Object.hasOwn(request,'directEffect')){
  if(enemyWorld1074.isFinalObjectiveAttack(job.effect)){decline();return;}
  const original=r.enemyChoices1074.get(request.resonantTollChoiceId),direct=request.directEffect;
  const fingerprint=JSON.stringify(['H003-011',request.enemyId,direct?.activationToken,direct?.ability]);
  const aegis=[...(job.elaraDefensePlays1061?.values()||[])].some(accepted=>accepted.fingerprint===fingerprint);
  proof=phaseShiftRoom1061.offerDirect(g,request,{...context,aegis,redirectCost:holdTheLinePaid1061(job,rule.hero),
   originalChoice:original?.jobToken===job.token?original:null});
 }else{
  const blink=phaseBlinkPlays1061(job).find(play=>play.hitId===request.hitId&&play.enemyId===request.enemyId);
  proof=phaseShiftRoom1061.offer(g,request,{...context,blink});
 }
 if(!proof){decline();return;}
 const {phase}=proof,enemy=enemyWorld1074.find(g,request.enemyId,false).en;
 const price=(amount)=>`${amount} Action${amount===1?'':'s'}`;
 const options=[{id:'stay',label:`Play and stay (${price(phase.cost)})`}];
 for(const move of phase.moves)options.push({id:move.tileKey,label:`Move to ${g.tiles[move.tileKey].name} (${price(phase.cost+move.moveCost)})`});
 options.push({id:'decline',label:'Decline Reaction'});
 const choice={id,hero:rule.hero,ability:rule.ability,
  prompt:`${enemy.name} would damage Vaelis. Phase Shift prevents up to 2 damage. Vaelis may move and recover 1 Health if he enters an Arcane Location.`,
  options,hand:[],jobToken:job.token,resolverRole:job.resolverRole,phaseShift1061:{...proof,hitId:request.hitId}};
 rememberEnemyChoice1074(r,choice);offerEnemyChoice1074(r,rn,choice);
}
function validatePhaseShift1061(job,before,next,{immediate=false}={}){
 const rule=phaseShift1061,plays=job?.phaseShiftPlays1061||new Map();
 if(!isDeepStrictEqual(next[rule.proofField]||{},Object.fromEntries(plays)))
  return 'The Enemy job must apply the exact approved Phase Shift reactions.';
 if(!plays.size)return null;
 const zones=heroCardZones3310(next,rule.hero),prior=heroCardZones3310(before,rule.hero);
 const caster=statusRules33627.body(next,rule.hero);
 const mayReshuffle=!immediate&&next.round>before.round&&prior.deck.length<=5;
 const finalCards=mayReshuffle?[...zones.hand,...zones.deck,...zones.discard]:zones.discard;
 for(const {cardUid,staffEncounter} of plays.values()){
  const card=priorArcaneCard1061(job,prior,cardUid),copies=finalCards.filter(row=>row.uid===cardUid);
  if(!card||copies.length!==1||!isDeepStrictEqual(copies[0],card)||
     !mayReshuffle&&[...zones.hand,...zones.deck].some(row=>row.uid===cardUid))return 'Vaelis must discard the approved physical Phase Shift.';
  if(staffEncounter&&enemyWorld1074.scope(before)===enemyWorld1074.scope(next))caster.apprenticeStaffUsedEncounter32611=staffEncounter;
 }
 const totalCost=phaseArcaneReactions1061(job).reduce((sum,play)=>sum+(play.cost??1)+(play.moveCost||0),holdTheLinePaid1061(job,rule.hero));
 if(immediate&&getHeroActions3300(next,rule.hero)>getHeroActions3300(before,rule.hero)-totalCost)
  return 'Vaelis must pay the approved Phase Shift actions.';
 const [lastId,last]=[...plays].at(-1);
 if(immediate&&last.endsAttack){
  const shadow=[...(job.wandReactionMoves1061?.values()||[])].find(move=>move.castId===lastId);
  if(enemyWorld1074.key(statusRules33627.position(next,rule.hero))!==(shadow?.tileKey||last.tileKey))
   return 'The ended Attack must retain Vaelis’s approved Phase Shift destination.';
 }
 delete next[rule.proofField];
 return null;
}
function spellReflectionChoice1061(r,rn,ws,id,cmd,g,reject){
 const rule=spellReflection1061,job=equipmentReactionJob1061(r,ws,cmd,g),witness=cmd.spellReflection1061;
 if(!job||cmd.targetId!==rule.hero||!witness){
  reject('Spell Reflection requires Vaelis’s choice during the current Enemy ability.');return;
 }
 const decline=()=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,hero:rule.hero,optionId:'decline'}});
 const plays=job.spellReflectionPlays1061??=new Map(),prior=[...plays.values()];
 const same=proof=>proof?.enemyId===cmd.sourceUid&&proof.activationToken===witness.activationToken&&proof.ability===witness.ability;
 if(prior.some(same)||[...r.enemyChoices1074.values()].some(choice=>choice.jobToken===job.token&&!choice.result&&same(choice.spellReflection1061))){
  decline();return;
 }
 const immediateEnemy=job===r.enemyActivation1074?enemyWorld1074.find(g,job.enemyId,false)?.en.roomEnemyId3301:null;
 if(job===r.enemyActivation1074&&!immediateEnemy){decline();return;}
 const proof=spellReflectionRoom1061.offer(g,cmd.sourceUid,witness,{immediateEnemy,prior,withRules:withEnemyRules1074,
  otherReactions:[...(job.arcaneBarrierPlays1061?.values()||[])].map(entry=>entry.proof).concat(phaseBlinkPlays1061(job),phaseShiftPlays1061(job)),
  priorPosition:job.vaelisReactionPosition1061});
 if(!proof){decline();return;}
 const enemy=enemyWorld1074.find(g,proof.enemyId,false).en;
 const ability=proof.ability.replace(/^E\d+\./,'').replace(/([a-z])([A-Z])/g,'$1 $2');
 const choice={id,hero:rule.hero,ability:'H004-009.SpellReflection',
  prompt:`${enemy.name} uses ${ability} on ${proof.targets.join(', ')}. Play Spell Reflection?`,
  options:[{id:'reflect',label:`Play Spell Reflection (${proof.cost===0?'0 Actions':'1 Action'})`},{id:'decline',label:'Decline Reaction'}],hand:[],
  jobToken:job.token,resolverRole:job.resolverRole,spellReflection1061:proof};
 rememberEnemyChoice1074(r,choice);offerEnemyChoice1074(r,rn,choice);
}
function validateSpellReflectionPhase1061(job,before,next,{immediate=false}={}){
 const rule=spellReflection1061,plays=job?.spellReflectionPlays1061||new Map();
 if(!isDeepStrictEqual(next[rule.proofField]||{},Object.fromEntries(plays)))
  return 'The Enemy job must apply the exact approved Spell Reflection reactions.';
 if(!plays.size)return null;
 const zones=heroCardZones3310(next,rule.hero),prior=heroCardZones3310(before,rule.hero);
 const defeats=[],store=enemyWorld1074.state(next);
 let staffEncounter,totalCost=0;
 for(const {cardUid,enemyId,sourceUid,ability,activationToken,retaliation,cost=rule.cost,staffEncounter:encounter} of plays.values()){
  totalCost+=cost;
  if(encounter)staffEncounter=encounter;
  const card=priorArcaneCard1061(job,prior,cardUid),copies=zones.discard.filter(row=>row.uid===cardUid);
  if(!card||copies.length!==1||!isDeepStrictEqual(copies[0],card)||[...zones.hand,...zones.deck].some(row=>row.uid===cardUid))
   return 'Vaelis must discard the approved physical Spell Reflection.';
  if(store.effects.concat(store.pending).some(effect=>effect.sourceUid===sourceUid&&effect.ability===ability&&effect.activationToken===activationToken))
   return 'The canceled Enemy ability cannot settle alongside Spell Reflection.';
  const after=enemyWorld1074.find(next,enemyId,false)?.en.hp||0;
  if(retaliation&&after>retaliation.hpAfter)return 'The Enemy job must include the approved Spell Reflection damage.';
  if(retaliation?.credited)defeats.push({hero:rule.hero,enemyId,reaction:'Spell Reflection',reward:{}});
 }
 const barrierCost=[...(job.arcaneBarrierPlays1061?.values()||[])].reduce((sum,{proof})=>sum+(proof.cost??1),0);
 if(immediate&&getHeroActions3300(next,rule.hero)>getHeroActions3300(before,rule.hero)-totalCost-barrierCost)
  return 'Vaelis must pay the approved Spell Reflection Actions.';
 const vampiric=[...plays.values()].map(play=>play.retaliation?.vampiric?.effects).filter(Boolean);
 if(vampiric.length&&enemyWorld1074.scope(before)===enemyWorld1074.scope(next)){
  const blood=vampiric.findLast(effects=>effects.blood)?.blood,drain=vampiric.findLast(effects=>effects.lifeDrain)?.lifeDrain;
  const effects=blood&&store.effects.filter(effect=>enemyWorld1074.effectKey(effect)===enemyWorld1074.effectKey(blood));
  if(blood&&(effects.length!==1||!isDeepStrictEqual(effects[0],blood))||drain&&store.receipts.lifeDrain1061?.[rule.hero]!==drain.turn)
   return 'The Enemy job must retain Spell Reflection’s approved Vampiric Longsword effects.';
 }
 const error=equipmentReactionResultError1061(before,next,defeats);
 if(error)return error;
 if(staffEncounter&&enemyWorld1074.scope(before)===enemyWorld1074.scope(next))
  statusRules33627.body(next,rule.hero).apprenticeStaffUsedEncounter32611=staffEncounter;
 delete next[rule.proofField];
 return null;
}
function elaraDefenseChoice1061(r,rn,ws,id,cmd,g,reject,cardId){
 const H=healingSummons33627,rule=H.elaraDefenses[cardId],aegis=cardId==='H003-011';
 const job=equipmentReactionJob1061(r,ws,cmd,g),witness=aegis?cmd.aegisOfDawn1061:cmd.sanctuary1061;
 if(!job||cmd.targetId!=='Elara'||!witness||!['actionPlan','activationStart'].includes(witness.hook)||
    typeof witness.activationToken!=='string'||witness.activationToken.length>300){
  reject(`${rule.name} requires Elara’s choice during the current Enemy job.`);return;
 }
 const decline=()=>send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{id,hero:'Elara',optionId:'decline'}});
 const trial=clone3301(g),source=enemyWorld1074.find(trial,cmd.sourceUid,false);
 if(!source||statusRules33627.has(source.en,'Stunned')||statusRules33627.has(source.en,'Knocked Down')||
    r.enemyActivation1074===job&&job.enemyId!==cmd.sourceUid||
    witness.activationToken!==`${enemyWorld1074.phaseToken(trial)}:${source.uid}:${Number(source.en.enemyState1074?.activationSerial||0)+1}`){decline();return;}
 if(source.key!==witness.enemyKey){
  const route=witness.hook==='actionPlan'&&dragonfireOverwatch1061.enemyEntryRoute(trial,cmd.sourceUid,witness.route);
  if(!route||route.at(-1)!==witness.enemyKey){decline();return;}
  source.t.enemies=source.t.enemies.filter(enemy=>enemy!==source.en);
  (trial.tiles[witness.enemyKey].enemies??=[]).push(source.en);
 }
 (source.en.enemyState1074??={}).activationToken=witness.activationToken;
 const plays=job.elaraDefensePlays1061??=new Map();
 const fingerprint=JSON.stringify([cardId,cmd.sourceUid,witness.activationToken,witness.ability]);
 if([...plays.values()].some(proof=>proof.fingerprint===fingerprint)||
    [...r.enemyChoices1074.values()].some(choice=>choice.jobToken===job.token&&choice.elaraDefense1061?.fingerprint===fingerprint&&!choice.result)){
  decline();return;
 }
 for(const accepted of plays.values())H.elaraDefensePlay(trial,accepted.cardId,{tileKey:accepted.tileKey,cardUid:accepted.result.cardUid},{commandId:accepted.id});
 const context=enemyWorld1074.context(trial,source.en);
 const plan=witness.hook==='actionPlan'?
  enemyWorld1074.A.actionPlan(context,enemyWorld1074.B.chooseTarget(context)):
  enemyWorld1074.A.activationStart(context);
 const group=H.elaraDefenseGroups(trial,plan,cardId).find(group=>group.ability===witness.ability);
 if(!group||group.tileKey!==witness.tileKey||!isDeepStrictEqual(group.targets,witness.targets)||
    (aegis&&!isDeepStrictEqual(group.allies,witness.allies))||
    !H.elaraDefensePlay(trial,cardId,{tileKey:group.tileKey,cardUid:witness.cardUid},{commandId:id})){decline();return;}
 const tile=trial.tiles[group.tileKey],actor=statusRules33627.body(trial,'Elara');
 const terrain={consecratedAuthority33627:tile.consecratedAuthority33627,consecratedUntilRound:tile.consecratedUntilRound,consecratedBy:tile.consecratedBy};
 const proof={id,cardId,cost:rule.cost,option:rule.option,fingerprint,tileKey:group.tileKey,locationId:tile.id,terrain,sequence:trial.healingConsecrationSequence33627,
  result:{cardUid:witness.cardUid,ground:tile.consecratedAuthority33627,rosary:actor.prayerOfShelter1061||null}};
 const targets=aegis?'an ally':'at least two allies',actions=rule.cost===1?'Action':'Actions';
 const choice={id,hero:'Elara',ability:aegis?'H003-011.Aegis':'H003-009.Sanctuary',
  prompt:`${source.en.name} would affect ${targets} at Elara’s Location. Play ${rule.name}?`,
  options:[{id:rule.option,label:`Play ${rule.name} (${rule.cost} ${actions})`},{id:'decline',label:'Decline Reaction'}],hand:[],
  jobToken:job.token,resolverRole:job.resolverRole,elaraDefense1061:proof};
 rememberEnemyChoice1074(r,choice);offerEnemyChoice1074(r,rn,choice);
}
function validateElaraDefense1061(job,before,next,{immediate=false}={}){
 const plays=job?.elaraDefensePlays1061||new Map();
 for(const [cardId,field] of [['H003-009','sanctuaryProof1061'],['H003-011','aegisOfDawnProof1061']]){
  const expected=Object.fromEntries([...plays].filter(([,proof])=>proof.cardId===cardId).map(([id,proof])=>[id,proof.result]));
  if(!isDeepStrictEqual(next[field]||{},expected))return `The Enemy job must settle exactly the approved ${healingSummons33627.elaraDefenses[cardId].name} reactions.`;
 }
 if(!plays.size)return null;
 const prior=heroCardZones3310(before,'Elara'),zones=heroCardZones3310(next,'Elara');
 for(const proof of plays.values()){
  const {cardUid}=proof.result,card=prior.hand.find(card=>card.uid===cardUid),used=zones.discard.filter(card=>card.uid===cardUid);
  if(!card||used.length!==1||!isDeepStrictEqual(card,used[0])||[...zones.hand,...zones.deck].some(card=>card.uid===cardUid))
   return 'Elara must discard the exact approved protection card.';
 }
 const actor=statusRules33627.body(next,'Elara');
 const cost=[...plays.values()].reduce((total,proof)=>total+proof.cost,0);
 if(immediate&&Number(actor?.actions||0)>getHeroActions3300(before,'Elara')-cost)
  return 'Elara must pay the printed general Actions for the approved protection cards.';
 return null;
}
function enemyChoiceKey1074(e){return JSON.stringify([e.sourceUid,e.ability,e.targetId,e.round,e.phaseToken,e.activationToken])}
function rememberPhaseQuickCast1061(job,game,hero,cardUid){
 const casts=job.apprenticeWandCasts1061??=new Map();
 if(casts.has(hero))return;
 const card=heroCardZones3310(game,hero).hand.find(held=>held.uid===cardUid);
 const receipt=apprenticeWand1061.firstCast(game,hero,card);
 if(receipt)casts.set(hero,{scope:enemyWorld1074.scope(game),receipt});
}
function apprenticeReactionEncounter1061(job,hero){
 return [...(job.apprenticeReactionPlays1061?.values()||[])].find(play=>play.hero===hero&&play.payment.staffEncounter)?.payment.staffEncounter;
}
function rememberApprenticeReaction1061(job,g,hero,cardUid,payment){
 const card=heroCardZones3310(g,hero).hand.find(held=>held.uid===cardUid);
 if(!card||!isDeepStrictEqual(payment,apprenticeStaff1061.reactionPayment(g,hero,card,apprenticeReactionEncounter1061(job,hero))))return false;
 const plays=job.apprenticeReactionPlays1061??=new Map();
 if(plays.has(cardUid)||getHeroActions3300(g,hero)-Number(statusRules33627.body(g,hero)?.attackOnlyActions||0)-
    [...plays.values()].filter(play=>play.hero===hero).reduce((sum,play)=>sum+play.payment.cost,0)-holdTheLinePaid1061(job,hero)<payment.cost)return false;
 plays.set(cardUid,{hero,card,payment,scope:enemyWorld1074.scope(g)});
 rememberPhaseQuickCast1061(job,g,hero,cardUid);
 return true;
}
function validatePhaseApprenticeReactions1061(job,before,next,{immediate=false}={}){
 const total={};
 for(const {hero,card,payment} of job?.apprenticeReactionPlays1061?.values()||[]){
  const counter=job.postDamageCounterPlays1061?.get(card.uid);
  if(counter&&!counter.settled?.enemyId)return 'Static Reprisal must settle its approved direct Lightning damage.';
  const zones=heroCardZones3310(next,hero),used=zones.discard.filter(held=>held.uid===card.uid);
  if(used.length!==1||!isDeepStrictEqual(used[0],card)||[...zones.hand,...zones.deck].some(held=>held.uid===card.uid))
   return `${card.name} must discard the exact approved physical card.`;
  total[hero]=(total[hero]||0)+payment.cost;
 }
 if(immediate&&Object.entries(total).some(([hero,cost])=>getHeroActions3300(next,hero)>getHeroActions3300(before,hero)-cost-holdTheLinePaid1061(job,hero)))
  return 'The Apprentice Reaction must spend its approved saved Actions.';
 return null;
}
const questEnemyChoice1074=source=>['Q030','Q039','Q054'].includes(source);
function canonicalChoicePending1074(r){const g=gameFromRoom3300(r);return !!aldricGrantPending1061(g)||[...(r.enemyChoices1074?.values()||[])].some(c=>c.canonical&&!c.result&&!c.cancelled)||namedDamageChoicePending1061(g)||(g?.enemyRules1074?.pending||[]).some(e=>questEnemyChoice1074(e.sourceId)&&e.type==='choice')}
function questEnemyChoiceResolver1074(store,e){
 if(e?.sourceId==='Q030')return store.q030?.choiceResolver||store.q030?.swings?.[e.ordinal]?.actor;
 if(e?.sourceId==='Q039')return store.q039?.choiceResolver;
 if(e?.sourceId==='Q054')return store.q054?.choiceResolver;
 return null;
}
function transferQuestChoiceResolver1074(r,rn){
 const store=gameFromRoom3300(r)?.enemyRules1074;
 const pending=(store?.pending||[]).filter(e=>questEnemyChoice1074(e.sourceId)&&e.type==='choice');
 if(!pending.length)return;
 const live=[...r.clients].filter(c=>c.readyState===1&&c.joinReady),current=questEnemyChoiceResolver1074(store,pending[0]);
 if(live.some(c=>c.role===current))return;
 const resolver=liveResolver3300(r);if(!resolver)return;
 const key=pending[0].sourceId.toLowerCase();(store[key]??={}).choiceResolver=resolver.role;
 for(const c of new Set(r.enemyChoices1074?.values()||[]))if(c.canonical&&!c.result&&!c.cancelled&&pending.some(e=>enemyChoiceKey1074(e)===c.sourceKey)){c.resolverRole=resolver.role;c.handoff=true}
 r.revision++;saveRoomState(rn,r.latestState);
 for(const peer of live)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
}
function enemyChoiceCommand1074(r,rn,ws,type,cmd){
 const id=String(cmd.id||''),reject=reason=>send(ws,{type:'ENEMY_CHOICE_REJECTED1074',room:rn,from:'SERVER',data:{id,reason}}),job=enemyChoiceJob1074(r),g=gameFromRoom3300(r);
 if(!id||id.length>200||!g){reject('Enemy choices require an active room and an identifier.');return}
 r.enemyChoices1074??=new Map();
 if(type==='ENEMY_CHOICE_REQUEST1074'){
  const receipt=g.enemyRules1074?.choiceReceipts?.[id];if(receipt&&receipt.resolverRole===ws.role){send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:receipt.result});return}
  const prior=r.enemyChoices1074.get(id);if(prior){if(prior.resolverRole!==ws.role||!prior.canonical&&prior.jobToken!==job?.token){reject('This Enemy choice belongs to another rules job.');return}if(prior.result)send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:prior.result});else offerEnemyChoice1074(r,rn,prior);return}
  if(Object.hasOwn(cmd,'stormwovenReprisal')||cmd.ability==='EQ090.StaticReprisal'){stormwovenReprisalChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(Object.hasOwn(cmd,'snareDivineResolve1061')){snareDivineResolveChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(Object.hasOwn(cmd,'arcaneWardEntry1061')){arcaneWardEntryChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(Object.hasOwn(cmd,'arcaneBarrier1061')){arcaneBarrierChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(Object.hasOwn(cmd,'blink1061')){blinkChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(Object.hasOwn(cmd,'phaseShift1061')){phaseShiftChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(Object.hasOwn(cmd,'dodgeRoll1061')){dodgeRollChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(Object.hasOwn(cmd,'temporalStasis1061')){temporalStasisChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(Object.hasOwn(cmd,'automaticCountermeasure1061')){automaticCountermeasureChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(Object.hasOwn(cmd,'phaseTidalPull1061')){phaseTidalPullChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(Object.hasOwn(cmd,'phasePathfinder1061')||cmd.ability===scoutCompass1061.phaseAbility){phasePathfinderChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(Object.hasOwn(cmd,'duelistRapierRiposte1061')){duelistRapierRiposteChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(Object.hasOwn(cmd,'steelLongswordRiposte1061')){steelLongswordRiposteChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(Object.hasOwn(cmd,'shieldBash')||cmd.ability==='EQ080.BrutalCounter'){shieldBashChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(cmd.braceStage){braceChoice1074(r,rn,ws,id,cmd,g,reject);return}
  if(cmd.dragonfireOverwatchStage){dragonfireOverwatchChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(cmd.perfectRiposte1061){perfectRiposteChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(cmd.legendaryBastion1061){legendaryBastionChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(cmd.lastCitadel1061){lastCitadelChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(cmd.postDamageCounter1061){postDamageCounterChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(cmd.lyraStage){lyraTimingChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(cmd.sidestepStage){
   const stageJob=equipmentReactionJob1061(r,ws,cmd,g);
   if(!stageJob||cmd.targetId!=='Lucien'||!['offer','settle'].includes(cmd.sidestepStage)){reject('Sidestep requires Lucien and the current declaring Enemy.');return}
   arrowsReactionChoice1061(r,rn,ws,id,cmd,g,stageJob,reject);return;
  }
  if(Object.hasOwn(cmd,'dragonfireRecovery1061')){dragonfireRecoveryChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(Object.hasOwn(cmd,'maleficEcho1061')){maleficEchoChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(Object.hasOwn(cmd,'wandReaction1061')){wandReactionChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(Object.hasOwn(cmd,'tooAngryToFall1061')){tooAngryToFallChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(Object.hasOwn(cmd,'rageBeyondDeath1061')){rageBeyondDeathChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(Object.hasOwn(cmd,'q010BallistaHoldTheLine1061')){q010BallistaHoldTheLineChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(Object.hasOwn(cmd,'holdTheLine1061')){holdTheLineChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(Object.hasOwn(cmd,'spellReflection1061')){spellReflectionChoice1061(r,rn,ws,id,cmd,g,reject);return}
  if(Object.hasOwn(cmd,'sanctuary1061')){elaraDefenseChoice1061(r,rn,ws,id,cmd,g,reject,'H003-009');return}
  if(Object.hasOwn(cmd,'aegisOfDawn1061')){elaraDefenseChoice1061(r,rn,ws,id,cmd,g,reject,'H003-011');return}
  let hero=String(cmd.targetId||cmd.hero||''),options=cmd.options,hand=cmd.hand||[],canonical=false,sourceKey=null,ability=cmd.ability,prompt=cmd.prompt,questSource=null;
  if(job){if(ws.role!==job.resolverRole){reject('Only the current rules worker may request this Enemy choice.');return}}
  else {
   const t=ensureTurnAuthority3300(r),effect=(enemyStore1074(g).pending||[]).find(e=>e.type==='choice'&&e.sourceUid===cmd.sourceUid&&e.ability===cmd.ability&&e.targetId===hero);
   // During a resolver handoff, the owner can finish an already offered choice
   // just before the replacement resolver's request arrives. Return that exact
   // canonical source receipt; a late request must not replay or falsely reject
   // the choice that the room has already committed.
   const quest=g.campaign?.currentQuest;
   if(!effect&&questEnemyChoice1074(quest)&&String(cmd.ability||'').startsWith(quest+'.')){const prefix=JSON.stringify([cmd.sourceUid,cmd.ability,hero]).slice(0,-1)+',',receipt=Object.values(g.enemyRules1074?.choiceReceipts||{}).find(x=>x.resolverRole===ws.role&&String(x.sourceKey||'').startsWith(prefix));if(receipt){send(ws,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:{...receipt.result,id,duplicate:true,canonical:true}});return}}
   const questResolver=questEnemyChoiceResolver1074(g.enemyRules1074,effect)===ws.role;
   const holdDamage=knightsLongsword1061.isDamageChoice(effect),stasisDamage=temporalStasisRoom1061.isRotCloudChoice(effect);
   const paidGrant=coordinatedStrike1061.isChoice(effect)||heroicCharge1061.isChoice(effect);
   const validResolver=holdDamage||stasisDamage||paidGrant?hero===ws.role:effect?.sourceId==='Q054'?questResolver:t?.turnHero===ws.role||questResolver;
   if(!r.adventureStarted||g.phase!=='Hero Phase'||!validResolver||!effect||paidGrant&&enemyProofSource1074(cmd)){reject('This Hero-phase Enemy choice must match an unresolved canonical effect.');return}
   if(stasisDamage&&(enemyProofSource1074(cmd)||effect!==enemyStore1074(g).pending.find(temporalStasisRoom1061.isRotCloudChoice))){
    reject('Only the current Rot Cloud can prompt Temporal Stasis.');return;
   }
   canonical=true;sourceKey=enemyChoiceKey1074(effect);ability=effect.ability;prompt=effect.prompt;hand=heroCardZones3310(g,hero).hand;questSource=effect.sourceId;
   options=(effect.options||[]).filter(o=>(o.effects||[]).every(e=>e.type!=='discard'||hand.length>=Number(e.count||1))).filter(o=>(o.effects||[]).every(e=>e.type!=='actionLoss'||Number(statusRules33627.body(g,hero)?.actions||0)>=Number(e.amount||1))).map(o=>({id:o.id,label:o.label,requiresCard:o.effects?.some(e=>e.type==='discard')}));
   const existing=[...r.enemyChoices1074.values()].find(c=>c.canonical&&c.sourceKey===sourceKey&&!c.result&&!c.cancelled);if(existing){if((existing.handoff||effect.sourceId==='Q054'||holdDamage||stasisDamage||paidGrant)&&existing.resolverRole===ws.role){existing.handoff=false;existing.forwardId=id;r.enemyChoices1074.set(id,existing);offerEnemyChoice1074(r,rn,existing);return}reject('This canonical Enemy choice is already being answered.');return}
  }
  if(!party3300(g).includes(hero)||!Array.isArray(options)||options.length<1||(![coordinatedStrike1061.cardId,heroicCharge1061.cardId].includes(questSource)&&options.length>8)||!Array.isArray(hand)||hand.length>100){reject('Invalid Enemy choice Hero, options, or hand.');return}
  if(options.some(o=>!o||typeof o.id!=='string'||!o.id||o.id.length>100||typeof o.label!=='string'||o.label.length>500)||new Set(options.map(o=>o.id)).size!==options.length||hand.some(c=>!c||typeof c.uid!=='string'||!c.uid||c.uid.length>200)||new Set(hand.map(c=>c.uid)).size!==hand.length){reject('Enemy choice options and cards need distinct identifiers.');return}
  const c={id,hero,ability:String(ability||'Enemy Ability').slice(0,200),prompt:String(prompt||'Choose how to resolve this Enemy Ability.').slice(0,2000),options:options.map(o=>({id:o.id,label:o.label,...(o.requiresCard?{requiresCard:true}:{})})),hand:hand.map(c=>({uid:c.uid,id:String(c.id||''),name:String(c.name||c.id||'Card').slice(0,200)})),jobToken:job?.token||sourceKey,resolverRole:job?.resolverRole||ws.role,canonical,sourceKey,questSource};
  if(job&&c.ability==='E096.ResonantToll')c.sourceUid=cmd.sourceUid;
  rememberEnemyChoice1074(r,c);
  if(!offerEnemyChoice1074(r,rn,c)){r.enemyChoices1074.delete(id);reject('No connected Hero can answer this Enemy choice.')}return;
 }
 const c=r.enemyChoices1074.get(id);if(!c||c.cancelled||!c.canonical&&c.jobToken!==job?.token||ws.role!==c.responderRole){reject('Only the assigned Hero owner may answer this current Enemy choice.');return}
 const option=c.options.find(o=>o.id===cmd.optionId),cardUid=cmd.cardUid==null?null:String(cmd.cardUid);
 if(['Q039','Q054'].includes(c.questSource)&&c.fallback&&(option?.id!=='damage'||cardUid!==null)){reject('Only the affected Hero’s owner may choose a card to discard.');return}
 if(!option||cardUid&&!c.hand.some(x=>x.uid===cardUid)||(option?.requiresCard||/^discard$/i.test(option?.id||''))&&c.hand.length&&!cardUid){reject('Choose an offered option and one of the offered cards when required.');return}
 if(c.result){if(c.result.optionId!==cmd.optionId||c.result.cardUid!==cardUid){reject('This Enemy choice was already answered.');return}send(ws,{type:'ENEMY_CHOICE_RESPONSE_ACK1074',room:rn,from:'SERVER',data:{id,duplicate:true}});return}
 const result={id:c.forwardId||id,hero:c.hero,ability:c.ability,optionId:option.id,cardUid,fallback:c.fallback,answeredBy:ws.role,canonical:!!c.canonical};
 if(c.dodgeRoll1061&&option.id==='dodge'){
  const job=r.enemyActivation1074||r.phaseTxn3320,proof=c.dodgeRoll1061,plays=job?.dodgeRollPlays1061;
  if(ws.role!==c.hero||job?.token!==c.jobToken||!plays||[...plays.values()].some(play=>play.cardUid===proof.cardUid)){
   reject('Only Rowan may settle the current physical Dodge Roll Reaction.');return;
  }
  plays.set(id,proof);result.dodgeRoll1061=proof;
 }
 if(c.arrowsReaction&&option.id!=='decline'){
  const phase=r.phaseTxn3320,proof=c.arrowsReaction,isLyra=proof.hero==='Lyra',plays=isLyra?phase?.lyraPlays1061:phase?.sidestepPlays1061;
  const selected=proof.options.find(entry=>entry.id===option.id);
  if(!selected||phase?.token!==c.jobToken||!plays||plays.has(proof.card.uid)||selected.arrows&&phaseArrowsMoves1061(phase).length){
   reject('This Arrows of the Dead Reaction is no longer available.');return;
  }
  plays.set(proof.card.uid,{id,enemyId:proof.enemyId,actionsBefore:proof.actions,
   arrowsReaction:{hero:proof.hero,card:proof.card,round:proof.round,option:selected},receipt:{cardUid:proof.card.uid,optionId:option.id,discardUid:null}});
  if(c.lyraStage==='smoke')result.smokeOption=selected;else if(isLyra)result.evasiveOption=selected;else result.sidestepOption=selected;
 }
 if(c.lyraStage&&['stealth','counter','expose','discard'].includes(option.id)){
  const stageJob=r.enemyActivation1074||r.phaseTxn3320,plays=stageJob?.lyraPlays1061;
  if(!plays||stageJob.token!==c.jobToken||plays.has(c.lyraCardUid)){reject('This Lyra Reaction has already been settled.');return}
  plays.set(c.lyraCardUid,{id,enemyId:c.lyraEnemy,actionsBefore:c.lyraActionsBefore,uncannyCard:c.lyraUncannyCard,
   ...(option.id==='counter'&&c.vampiricTurn?{vampiricTurn:c.vampiricTurn}:{}),
   receipt:{cardUid:c.lyraCardUid,optionId:option.id,discardUid:cardUid}});
 }
 if(c.maleficEcho1061&&option.id==='echo'){
  const stageJob=r.enemyActivation1074||r.phaseTxn3320,plays=stageJob?.maleficEchoPlays1061,receipt=c.maleficEcho1061;
  if(!plays||stageJob.token!==c.jobToken||plays.has(receipt.cardUid)){reject('This Malefic Echo was already settled.');return}
  const payment=c.apprenticePayment1061;
  if(payment&&!rememberApprenticeReaction1061(stageJob,g,c.hero,receipt.cardUid,payment)){
   reject('The Apprentice equipment payment for this Malefic Echo is no longer available.');return;
  }
  plays.set(receipt.cardUid,{id,receipt,payment});
  if(payment)result.apprenticePayment1061=payment;
 }
 if(c.wandReaction1061&&option.id!=='decline'){
  const stageJob=r.enemyActivation1074||r.phaseTxn3320;
  if(stageJob?.token!==c.jobToken||!option.tileKey){reject('That Shadow Step choice is no longer available.');return}
  const receipt={...c.wandReaction1061,tileKey:option.tileKey,optionId:option.id};
  (stageJob.wandReactionMoves1061??=new Map()).set(id,receipt);
  if(receipt.hero===blink1061.hero)stageJob.vaelisReactionPosition1061=receipt.tileKey;
  result.wandReaction1061=receipt;
 }
 if(c.tooAngryToFall1061&&option.id==='survive'){
  const stageJob=r.enemyActivation1074||r.phaseTxn3320;
  if(stageJob?.token!==c.jobToken||stageJob.tooAngryToFall1061){reject('Too Angry to Fall was already settled.');return}
  stageJob.tooAngryToFall1061=c.tooAngryToFall1061;
 }
 if(c.rageBeyondDeath1061){
  const stageJob=r.enemyActivation1074||r.phaseTxn3320,receipt=c.rageBeyondDeath1061.get(option.id)??stageJob?.rageBeyondDeath1061;
  if(stageJob?.token!==c.jobToken||!receipt){reject('Rage Beyond Death is no longer pending.');return}
  stageJob.rageBeyondDeath1061=receipt;
  result.rageBeyondDeath=receipt;
 }
 if(c.legendaryBastion1061){
  const stageJob=r.enemyActivation1074||r.phaseTxn3320;
  if(stageJob?.token!==c.jobToken||!stageJob.legendaryBastionHits1061?.has(c.hero)){
   reject('Legendary Bastion is no longer pending.');return;
  }
  const receipt=option.id==='retaliate'?c.legendaryBastion1061.accepted:c.legendaryBastion1061.declined;
  stageJob.legendaryBastionHits1061.set(c.hero,receipt);
  result.legendaryBastion1061=receipt;
 }
 if(c.lastCitadel1061){
  const stageJob=r.enemyActivation1074||r.phaseTxn3320;
  const receipt=option.id==='decline'?c.lastCitadel1061.declined:c.lastCitadel1061.proposed.get(option.id);
  if(stageJob?.token!==c.jobToken||!stageJob.lastCitadelHits1061?.has(c.hero)||!receipt){
   reject('Last Citadel is no longer pending.');return;
  }
  stageJob.lastCitadelHits1061.set(c.hero,receipt);
  result.lastCitadel1061=receipt;
 }
 if(c.holdTheLine1061&&option.id==='redirect'){
  const stageJob=r.enemyActivation1074||r.phaseTxn3320,receipt=c.holdTheLine1061;
  if(stageJob?.token!==c.jobToken||[...(stageJob.holdTheLine1061?.values()||[])].some(use=>use.encounter===receipt.encounter||use.hitId===receipt.hitId)){
   reject('Hold the Line was already used for this Enemy Attack or Encounter.');return;
  }
  (stageJob.holdTheLine1061??=new Map()).set(receipt.hitId,receipt);
  result.holdTheLine=receipt;
 }
 if(c.spellReflection1061&&option.id==='reflect'){
  const stageJob=r.enemyActivation1074||r.phaseTxn3320,proof=c.spellReflection1061,plays=stageJob?.spellReflectionPlays1061;
  if(stageJob?.token!==c.jobToken||!plays||[...plays.values()].some(play=>play.cardUid===proof.cardUid)){
   reject('This Spell Reflection was already settled.');return;
  }
  if(arcaneFocusReactionUsed1061(stageJob,proof.staffEncounter)){
   reject('Arcane Focus was already used in this Encounter.');return;
  }
  plays.set(id,proof);
  rememberPhaseQuickCast1061(stageJob,g,spellReflection1061.hero,proof.cardUid);
  result.spellReflection1061=proof;
 }
 if(c.phaseShift1061&&option.id!=='decline'){
  const job=r.enemyActivation1074||r.phaseTxn3320,proof=c.phaseShift1061,plays=job?.phaseShiftPlays1061;
  if(ws.role!==c.hero||job?.token!==c.jobToken||!plays||
     [...plays.values()].some(play=>play.cardUid===proof.phase.cardUid||play.hitId===proof.hitId)||
     arcaneFocusReactionUsed1061(job,proof.phase.staffEncounter)){
   reject('Only Vaelis may settle the current physical Phase Shift Reaction.');return;
  }
  const receipt=proof.settle(option.id==='stay'?null:option.id);
  if(!receipt){reject('Phase Shift requires the approved connected Location.');return;}
  plays.set(id,receipt);
  if(receipt.tileKey)job.vaelisReactionPosition1061=receipt.tileKey;
  rememberPhaseQuickCast1061(job,g,phaseShift1061.hero,receipt.cardUid);
  result.phaseShift1061=receipt;
 }
 if(c.elaraDefense1061&&option.id===c.elaraDefense1061.option){
  const stageJob=r.enemyActivation1074||r.phaseTxn3320,proof=c.elaraDefense1061;
  if(stageJob?.token!==c.jobToken||!stageJob.elaraDefensePlays1061||
     [...stageJob.elaraDefensePlays1061.values()].some(play=>play.result.cardUid===proof.result.cardUid)){
   reject('This Elara Reaction card was already settled.');return;
  }
  stageJob.elaraDefensePlays1061.set(id,proof);
 }
 if(c.arcaneBarrier1061&&option.id==='barrier'){
  const stageJob=r.enemyActivation1074||r.phaseTxn3320,proof=c.arcaneBarrier1061;
  if(stageJob?.token!==c.jobToken||!stageJob.arcaneBarrierPlays1061||
     [...stageJob.arcaneBarrierPlays1061.values()].some(entry=>entry.proof.cardUid===proof.cardUid||entry.proof.hitId===proof.hitId)){
   reject('This Arcane Barrier was already settled.');return;
  }
  if(arcaneFocusReactionUsed1061(stageJob,proof.staffEncounter)){
   reject('Arcane Focus was already used in this Encounter.');return;
  }
  stageJob.arcaneBarrierPlays1061.set(id,{proof});
  rememberPhaseQuickCast1061(stageJob,g,arcaneBarrier1061.hero,proof.cardUid);
  result.arcaneBarrier1061={choiceId:id};
 }
 if(c.blink1061&&option.id!=='decline'){
  const stageJob=r.enemyActivation1074||r.phaseTxn3320,proof=c.blink1061,plays=stageJob?.blinkPlays1061;
  if(stageJob?.token!==c.jobToken||!plays||!option.blink||phaseBlinkPlays1061(stageJob)
     .some(play=>play.cardUid===proof.cardUid||play.hitId===proof.hitId)||arcaneFocusReactionUsed1061(stageJob,proof.staffEncounter)){
   reject('This Blink has already resolved or its Arcane Focus was used.');return;
  }
  const cast={...proof,...option.blink};
  const plan=phaseBlinkOffer1061(r,g,stageJob,c.blinkRequest1061);
  const destination=plan?.options.find(move=>move.tileKey===cast.tileKey);
  if(!destination||plan.cost!==cast.cost||plan.staffEncounter!==cast.staffEncounter||!isDeepStrictEqual(destination,option.blink)){
   reject('That Blink destination or cost changed before the choice was accepted.');return;
  }
  plays.set(id,cast);
  stageJob.vaelisReactionPosition1061=cast.tileKey;
  rememberPhaseQuickCast1061(stageJob,g,blink1061.hero,cast.cardUid);
  result.blink1061=cast;
 }
 if(c.temporalStasis1061&&option.id==='stasis'){
  const stageJob=r.enemyActivation1074||r.phaseTxn3320,cast=c.temporalStasis1061,plays=stageJob?.temporalStasisPlays1061;
  if(stageJob?.token!==c.jobToken||!plays||phaseTemporalStasisPlays1061(stageJob)
     .some(play=>play.cardUid===cast.cardUid||play.target===cast.target)||arcaneFocusReactionUsed1061(stageJob,cast.staffEncounter)){
   reject('This Temporal Stasis or Arcane Focus has already resolved.');return;
  }
  plays.set(id,cast);
  rememberPhaseQuickCast1061(stageJob,g,temporalStasis1061.hero,cast.cardUid);
  result.temporalStasis1061=cast;
 }
 if(c.automaticCountermeasure1061&&option.id==='countermeasure'){
  const job=r.enemyActivation1074||r.phaseTxn3320,proof=c.automaticCountermeasure1061;
  if(job?.token!==c.jobToken||!job.automaticCountermeasurePlays1061||
     [...job.automaticCountermeasurePlays1061.values()].some(entry=>entry.cardUid===proof.cardUid||entry.key===proof.key)){
   reject('This Automatic Countermeasure was already resolved.');return;
  }
  job.automaticCountermeasurePlays1061.set(id,proof);
  job.automaticCountermeasureScope1061=enemyWorld1074.scope(g);
  result.automaticCountermeasure1061=proof;
  if(c.countermeasureTidalOffer){
   (job.phaseTidalPulls1061??=new Map()).set(id,c.countermeasureTidalOffer);
   result.tidalPullOffered=true;
  }
 }
 if(c.phaseArcLightning1061){
  const stageJob=r.enemyActivation1074||r.phaseTxn3320,play=stageJob?.phaseArcLightning1061?.get(id);
  const approved=play?.options.find(target=>target.id===option.id);
  if(stageJob?.token!==c.jobToken||ws.role!==c.hero||!approved||play.result){
   reject('Only the Wand of Sparks wielder may answer the current Arc Lightning choice.');return;
  }
  if(play.counter)Object.assign(result,play.counter);
  else{
   result.used=true;result.reward=play.reward;
   if(play.tidalPullOffered)result.tidalPullOffered=true;
  }
  result.phaseArcLightning1061=phaseArcLightningResult1061(play,approved);
 }
 if(c.phaseTidalPull1061){
  const job=r.phaseTxn3320,{source,enemyId}=c.phaseTidalPull1061,play=job?.phaseTidalPulls1061?.get(source);
  if(job?.token!==c.jobToken||ws.role!==c.hero||!play||play.choiceId!==id||play.result){
   reject('Only the Trident wielder may answer the current Tidal Pull choice.');return;
  }
  play.result={enemyId,destination:option.id,turn:play.offer.turn};result.phaseTidalPull1061=play.result;
 }
 if(c.phasePathfinder1061){
  const job=r.phaseTxn3320,{playId,stage}=c.phasePathfinder1061,play=job?.scoutCompassPlays1061?.get(playId);
  if(job?.token!==c.jobToken||ws.role!==c.hero||!play||play.stage!==(stage==='offer'?'offered':'ordering')){
   reject('Only the wearer may answer this Scout’s Compass choice.');return;
  }
  if(stage==='offer')play.stage=option.id==='look'?'looked':'finished';
  else{
   const choice=option.id==='bottom'?'bottom':'leave',deck=job.scoutCompassDeck1061;
   if(choice==='bottom'&&deck.length>1)deck.push(deck.shift());
   play.stage='finished';play.receipt={...play.source,id:play.id,choice};
   result.phasePathfinder1061=play.receipt;
  }
 }
 if(c.phaseWandCurse1061){
  const {entry,result:counter}=c.phaseWandCurse1061;
  entry.receipt={...entry.proof,stat:option.id};
  Object.assign(result,counter,{wandCurseHex1061:entry.receipt});
 }
 if(c.phaseMaulCounter1061){
  const {play,offer}=c.phaseMaulCounter1061;
  if(play.maulPending!==id){reject('That Earthbreaker choice is no longer current.');return}
  delete play.maulPending;
  const {maulOffer,...settled}=play.settled;
  play.settled={...settled,maulCounter:{offer,destination:option.id}};
  Object.assign(result,play.settled);
 }
 if(c.dragonfireOverwatch1061&&option.id==='overwatch'){
  const stageJob=r.enemyActivation1074||r.phaseTxn3320,proof=c.dragonfireOverwatch1061,plays=stageJob?.dragonfireOverwatchPlays;
  if(stageJob?.token!==c.jobToken||!plays||plays.has(proof.cardUid)){reject('That Overwatch Reaction is no longer current.');return;}
  plays.set(proof.cardUid,proof);
 }
 if(c.duelistRapierRiposte1061&&option.id==='riposte'){
  const stageJob=r.enemyActivation1074||r.phaseTxn3320,play=c.duelistRapierRiposte1061,plays=stageJob?.duelistRapierRipostes1061;
  if(c.fallback||ws.role!==c.hero||stageJob?.token!==c.jobToken||!plays||plays.has(c.hero)){
   reject('Only the Rapier wielder’s owner can approve this unused Riposte Master.');return;
  }
  plays.set(c.hero,play);
  result.riposte=play.receipt;
 }
 if(c.postDamageCounter1061&&option.id==='counter'){
  const stageJob=r.enemyActivation1074||r.phaseTxn3320,proof=c.postDamageCounter1061,plays=stageJob?.postDamageCounterPlays1061;
  if(stageJob?.token!==c.jobToken||!plays||plays.has(proof.cardUid)){reject('That counterattack is no longer current.');return}
  if(proof.apprentice&&!rememberApprenticeReaction1061(stageJob,g,proof.hero,proof.cardUid,proof.apprentice)){
   reject('The Apprentice equipment payment for this Static Reprisal is no longer available.');return;
  }
  plays.set(proof.cardUid,proof);
  if(proof.apprentice)result.apprenticePayment1061=proof.apprentice;
 }
 if(c.shieldBash1061)result.reward=c.shieldBash1061.reward;
 const braceJob=r.enemyActivation1074||r.phaseTxn3320;
 if(c.braceStage&&braceJob?.token===c.jobToken){
  const phase=braceJob,plays=phase.bracePlays;
  if(option.id==='brace')plays.set(c.braceProof.cardUid,c.braceProof);
  if(option.id==='raise-shield')(phase.braceShieldCards??=new Set()).add(c.braceProof.shieldUid);
  if(option.id==='counter'||option.id==='reckless-counter'){
   if(ws.role!=='Aldric'){reject('Only Aldric may choose his Brace counterattack.');return}
   plays.get(c.braceProof.cardUid).counter={...c.braceProof,...(option.id==='reckless-counter'?{recklessAssault1061:true}:{})};
  }
  if(option.id==='brace'||option.id==='raise-shield'){
   phase.braceActionsSpent=Number(phase.braceActionsSpent||0)+(option.id==='brace'?2:1);
  }
 }
 if(c.canonical){
  const trial=clone3301(g),store=enemyStore1074(trial),effect=store.pending.find(e=>e.type==='choice'&&enemyChoiceKey1074(e)===c.sourceKey),selection=effect?.options?.find(o=>o.id===option.id),hand=heroCardZones3310(trial,c.hero).hand,discardIndex=cardUid?hand.findIndex(x=>x.uid===cardUid):0;
  if(!selection||cardUid&&discardIndex<0||(selection.effects||[]).some(e=>e.type==='actionLoss'&&Number(statusRules33627.body(trial,c.hero)?.actions||0)<Number(e.amount||1))){reject('The canonical Enemy choice changed before it was answered.');return}
  const sword=knightsLongsword1061,holdDamage=sword.isDamageChoice(effect),stasisDamage=temporalStasisRoom1061.isRotCloudChoice(effect);
  const grantRules=coordinatedStrike1061.isChoice(effect)?coordinatedStrike1061:heroicCharge1061.isChoice(effect)?heroicCharge1061:null;
  const grantName=grantRules===heroicCharge1061?'Heroic Charge':'Coordinated Strike';
  const baseline=holdDamage||stasisDamage||grantRules?scoutRoomBaseline1061(r):null;
  const log=message=>{const history=trial.adventureLog??=[];history.unshift(String(message));history.length=Math.min(history.length,250)};
  const resolvedRotClouds=[];
  if(grantRules){
   if(cardUid||!grantRules.answer(trial,effect,option.id)){reject(`This ${grantName} choice is no longer available.`);return;}
  }else if(holdDamage){
   const original=effect.holdTheLineDamage1061;
   const redirect=option.id==='redirect'?sword.acceptQueuedDamage(trial,c.hero,effect):null;
   if(option.id==='redirect'&&!redirect){reject('Hold the Line is no longer available.');return}
   if(redirect){result.holdTheLine=redirect.receipt;log(`${c.hero} spent 1 saved Action on Hold the Line to take ${sword.directRule(original).name} instead of ${original.targetId}.`);}
   const damage=redirect?.effect||original;
   if(sword.directRule(original).undertow)encounterEffects1070.applyUndertowDamage(trial,damage,{log});
   else settleRoomDamageAfterRedirect1061(r,trial,damage,effect.rotCloudStasisContext1061,log);
   if(redirect?.receipt.directAbility==='E069.RotCloud'){
    for(const pending of store.pending){
     const prior=pending.holdTheLineReceipt1061;
     if(pending===effect||!sword.isDamageChoice(pending)||prior?.directAbility!=='E069.RotCloud'||prior.encounter!==redirect.receipt.encounter)continue;
     settleRoomDamageAfterRedirect1061(r,trial,pending.holdTheLineDamage1061,pending.rotCloudStasisContext1061,log);
     resolvedRotClouds.push(pending);
    }
   }
   store.pending=store.pending.filter(e=>e!==effect&&!resolvedRotClouds.includes(e));
  }else if(stasisDamage){
   const {effect:original,cardUid:spellUid,triggerEncounter,minimumHealth}=effect.rotCloudStasis1061;
   const accepted=option.id==='stasis',rule=temporalStasis1061;
   if(accepted&&!temporalStasisRoom1061.rotCloudOffer(trial,original,triggerEncounter,spellUid,minimumHealth)){
    reject('Temporal Stasis is no longer available for this Rot Cloud.');return;
   }
   let play;
   const damageHero=accepted?(target,amount,_label,options)=>statusRules33627.heroDamage(trial,target,amount,
    {...options,minimumHealth,log,beforeDefeat:loss=>!!(play=rule.play(trial,target,spellUid,loss,triggerEncounter))}):undefined;
   withEnemyRules1074(trial,()=>enemyWorld1074.apply(trial,original,{log,damageHero,healthFloor:()=>minimumHealth}));
   if(accepted){
    if(!play){reject('Temporal Stasis could not settle the pending lethal Rot Cloud.');return}
    result.temporalStasis1061=play;
    log(`Temporal Stasis: Vaelis spends ${play.cost} Action${play.cost===1?'':'s'}. ${play.target} remains at 1 Health and leaves the battlefield.`);
   }
   store.pending=store.pending.filter(e=>e!==effect);
   for(const pending of store.pending){
    if(!temporalStasisRoom1061.isRotCloudChoice(pending))continue;
    const queued=pending.rotCloudStasis1061;
    if(temporalStasisRoom1061.rotCloudOffer(trial,queued.effect,queued.triggerEncounter,queued.cardUid,queued.minimumHealth))break;
    withEnemyRules1074(trial,()=>enemyWorld1074.apply(trial,queued.effect,{log,healthFloor:()=>queued.minimumHealth}));
    resolvedRotClouds.push(pending);
   }
   store.pending=store.pending.filter(e=>!resolvedRotClouds.includes(e));
  }else if(effect.sourceId==='Q030'){
   const resolved=withEnemyRules1074(trial,()=>enemyWorld1074.q030ResolveChoice(trial,effect,option.id,{discardIndex}));if(resolved.error){reject(resolved.error);return}
   for(const move of resolved.enemyEntries1074||[]){const [fx,fy]=move.fromKey.split(',').map(Number),[x,y]=move.toKey.split(',').map(Number);partyResourceSources1058.migrate(trial);partyResourceSources1058.witnessStart(trial,move.hero,{x:fx,y:fy},{x,y},resourceDie1058);C1058.entry(trial,move.hero,{x:fx,y:fy},{x,y},resourceDie1058,{forced:true,commandId:id});C1058.escortArrival(trial,move.hero)}
  }else if(effect.sourceId==='Q039'){
   const resolved=withEnemyRules1074(trial,()=>enemyWorld1074.q039ResolveChoice(trial,effect,option.id,{discardIndex,cardUid}));
   if(resolved.error){reject(resolved.error);return}
  }else if(effect.sourceId==='Q054'){
   const resolved=withEnemyRules1074(trial,()=>enemyWorld1074.q054ResolveChoice(trial,effect,option.id,{discardIndex,cardUid}));
   if(resolved.error){reject(resolved.error);return}
  }else{for(const e of selection.effects||[])withEnemyRules1074(trial,()=>enemyWorld1074.apply(trial,e,{discardIndex}));store.pending=store.pending.filter(e=>e!==effect)}for(const receiptId of new Set([id,result.id]))(store.choiceReceipts??={})[receiptId]={sourceKey:c.sourceKey,resolverRole:c.resolverRole,result};
  r.latestState.game=trial;ensureEnemyIds3301(trial,r);const t=ensureTurnAuthority3300(r);for(const h of party3300(trial)){t.actions[h]=heroHpRead3303(trial,h)<=0?0:Math.min(Number(t.actions[h]||0),getHeroActions3300(trial,h));if(heroHpRead3303(trial,h)<=0)statusRules33627.markHeroDefeated(trial,h)}t.seq++;normalizeTurnHero3300(r);applyTurnAuthorityToGame3300(r);r.heroSeq3303++;r.resourceSeq3310++;r.combatSeq3301++;r.revision++;
  if(!saveRoomState(rn,r.latestState)&&baseline){Object.assign(r,baseline);reject(`${grantRules?grantName:stasisDamage?'Temporal Stasis':'Hold the Line'} could not be saved. Retry the same choice.`);return}
  c.result=result;
  for(const pending of resolvedRotClouds)for(const choice of r.enemyChoices1074.values()){
   if(choice.canonical&&!choice.result&&choice.sourceKey===enemyChoiceKey1074(pending))choice.cancelled=true;
  }
  for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});broadcastHero3303(r,rn,{reason:'enemy-choice'});broadcastResources3310(r,rn,{reason:'enemy-choice'});broadcastCombat3301(r,rn,{reason:'enemy-choice'});broadcastTurn3300(r,rn,{reason:'enemy-choice'});
 }
 c.result=result;send(ws,{type:'ENEMY_CHOICE_RESPONSE_ACK1074',room:rn,from:'SERVER',data:{id}});
 const resolver=[...r.clients].find(p=>p.readyState===1&&p.role===c.resolverRole);if(resolver)send(resolver,{type:'ENEMY_CHOICE_RESULT1074',room:rn,from:'SERVER',data:c.result});
 if(c.canonical){
  const activationRole=['EQ005',temporalStasis1061.cardId,coordinatedStrike1061.cardId,heroicCharge1061.cardId].includes(c.questSource)?r.turnAuthority3300?.turnHero:c.resolverRole;
  announceEnemyActivation1074(r,rn,[...r.clients].find(p=>p.role===activationRole));
  maybeRequestRoundResolution3300(r,rn,'enemy-choice',[coordinatedStrike1061.cardId,heroicCharge1061.cardId].includes(c.questSource)?'Aldric':null);
 }
}
function nextEnemyId3301(r){
 r.enemySeq3301=Number(r.enemySeq3301||0)+1;
 return `room-enemy-${r.enemySeq3301}-${crypto.randomBytes(3).toString('hex')}`;
}
function ensureCombatStore3301(r){
 if(!r.processedCombat3301)r.processedCombat3301=new Map();
 if(!r.enemyTombstones3301)r.enemyTombstones3301=new Set();
 if(!Number.isInteger(r.combatSeq3301))r.combatSeq3301=0;
 if(!Number.isInteger(r.enemySeq3301))r.enemySeq3301=0;
 for(const saved of [r.latestState?.combatAuthority3301?.seq,r.latestState?.game?.combatAuthority3301?.seq])if(Number.isSafeInteger(saved)&&saved>=0&&saved>r.combatSeq3301)r.combatSeq3301=saved;
 for(const id of r.latestState?.game?.enemyRules1074?.combatCommands||[])r.processedCombat3301.set(id,true);
}
function freshFallenSunRoom1061(game){
 questRewards33622.preserveFallenSun(null,game);
 if(game.campaign?.currentQuest!=='Q072')return;
 const opening=game.tiles?.['0,0'];
 if(opening?.id!=='L235'||opening.name!=='Zenith Throne'||opening.terrain!=='Solar')return;
 const setup=questTransition33626.fallenSunSetup(game);
 game.campaign.c56Quest=setup.quest;
 opening.enemies=setup.enemyIds.map(id=>encounterEnemy1070(id));
 opening.enc=false;
}
function ensureEnemyIds3301(g,r){
 if(!g?.tiles)return 0;ensureCombatStore3301(r);let added=0;
 partyResourceSources1058.recoverLegacyCaravanAmbush(g);
 enemyWorld1074.q056NormalizeSegments(g);
 enemyWorld1074.q058NormalizeSites(g);
 for(const t of Object.values(g.tiles||{}))for(const e of (t?.enemies||[])){
   if(!e||typeof e!=='object')continue;
   if(!e.roomEnemyId3301){e.roomEnemyId3301=nextEnemyId3301(r);enemyWorld1074.caveEnemyRevealed(g,t,e);added++}
 }
 enemyWorld1074.q072RecoverOpening(g);
 if(g===gameFromRoom3300(r)){
  const previous=r.snareLocations33622;
  const strongboxBefore1061=previous&&r.adventureStarted?q002Strongbox1061.capture(g):null;
  let snareRecovered=false;
  const events=previous?snares33622.resolveEntries(g,previous,{onKilled:(en,hero,tileKey,hit)=>{
   r.enemyTombstones3301.add(en.roomEnemyId3301);enemyWorld1074.q055RecordGuardDefeat(g,en);
   preparedAmbush1061.recordDefeats(g,[{enemyId:en.roomEnemyId3301,hpBefore:hit.beforeHp,hpAfter:0}]);
   if(hit.credited&&mechanics33621.equipped(g,hero,'EQ024')){
    const encounter=divineResolveCombatEncounter1061(g,en);
    const amount=withEnemyRules1074(g,()=>healingSummons33627.divineResolve(g,hero,en,{encounter,actor:hero}));
    if(amount)snareRecovered=true;
   }
   if(enemyWorld1074.enemyId(en)==='E010'){
    q004Journal1061.recordChiefDefeat(g,en,{hpBefore:hit.beforeHp});
    q005Supply1061.recordWarChiefDefeat(g,en,en.roomEnemyId3301);
   }
   const journal=q004Journal1061.award(g,en,en.roomEnemyId3301,hero,{beforeHp:1,log:line=>(g.adventureLog??=[]).unshift(line)});
   const huntAward=owlbearHunt1061.recordDefeat(g,en,hero)&&owlbearHunt1061.settle(g);
   if(huntAward)enemyWorld1074.recordCraftingDefeat(g,en);
   const award=locationQuest33627.awardRaiderKey(g,hero,en,{beforeHp:1,removed:true});
   const strongboxAward=strongboxBefore1061&&q002Strongbox1061.award(g,strongboxBefore1061,hero,[{enemyId:en.roomEnemyId3301,hpBefore:strongboxBefore1061.hp,hpAfter:0}]);
   if(award.awarded||strongboxAward||huntAward||journal){ensureResourceStore3310(r);r.resourceSeq3310++;r.latestState.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};g.resourceAuthority3310={...r.latestState.resourceAuthority3310}}
  }}):[];
  r.snareLocations33622=snares33622.capture(g);
  if(snareRecovered){
   ensureHeroStore3303(r);r.heroSeq3303++;
   r.latestState.heroAuthority3303={version:ROOM_HERO_VERSION_3303,seq:r.heroSeq3303};
   g.heroAuthority3303={...r.latestState.heroAuthority3303};
   r.snareRecoveryPublish1061=true;
  }
  const merchantOpened=merchantTerrain33627.completeGuardedOffer(g);if(merchantOpened){ensureResourceStore3310(r);r.resourceSeq3310++;r.latestState.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};g.resourceAuthority3310={...r.latestState.resourceAuthority3310}}
  if(events.length||merchantOpened){
   r.combatSeq3301++;r.revision=(r.revision||0)+1;
   r.latestState.combatAuthority3301={version:ROOM_COMBAT_VERSION_3301,seq:r.combatSeq3301};
   g.combatAuthority3301={...r.latestState.combatAuthority3301};
   if(!r.snarePublishQueued33622){r.snarePublishQueued33622=true;setImmediate(()=>{
    r.snarePublishQueued33622=false;const roomName=[...rooms].find(([,value])=>value===r)?.[0];if(!roomName)return;
    for(const peer of r.clients)send(peer,{type:'STATE',room:roomName,from:'SERVER',revision:r.revision,data:r.latestState});
    saveRoomState(roomName,r.latestState);broadcastCombat3301(r,roomName,{reason:'snare-entry',locationQuest33627:locationQuest33627.metadata(g)});broadcastResources3310(r,roomName,{reason:merchantOpened?'guarded-merchant-complete':'snare-entry'});
    if(r.snareRecoveryPublish1061){delete r.snareRecoveryPublish1061;broadcastHero3303(r,roomName);}
   })}
  }
 }
 return added;
}
function preserveSnares33622(r,incoming,phaseResult=false,freshAttempt=false){
 const old=gameFromRoom3300(r),next=incoming?.game;if(!old||!next)return incoming;
 const sameQuest=String(old.campaign?.currentQuest||'')===String(next.campaign?.currentQuest||'');
 // Kill totals are cumulative within a campaign. A stale compatibility snapshot
 // must not erase a kill committed by an entry effect in the room.
 if(String(old.campaign?.instanceId32537||'')===String(next.campaign?.instanceId32537||'')){
  next.heroKills3259=next.heroKills3259||{};
  for(const [hero,total]of Object.entries(old.heroKills3259||{}))next.heroKills3259[hero]=Math.max(Number(total||0),Number(next.heroKills3259[hero]||0));
 }
 for(const [key,t]of Object.entries(next.tiles||{})){
  const trap=sameQuest&&old.tiles?.[key]?.snare32526;
  if(trap&&(!phaseResult||t.snare32526))t.snare32526=clone3301(trap);else delete t.snare32526;
 }
 mechanics33621.preserveBoneCommand?.(old,next,freshAttempt);encounterEffects1070.preserve(old,next,{freshAttempt});
 if(!phaseResult)scoutPatrol1061.preserve(old,next,freshAttempt);
 preparedAmbush1061.preserve(old,next,freshAttempt);
 enemyWorld1074.preserveMilitiaSpearBrace(old,next,{phaseResult,freshAttempt});
 enemyWorld1074.preserveArcLightningChoices(old,next,{freshAttempt});
 C1058.preserveVillageScout(old,next,freshAttempt);
 snares33622.reconcilePieces(next);locationQuest33627.preserve(old,next,{phaseResult,freshAttempt});encounterCompletion33627.preserve(old,next,{freshAttempt});if(!phaseResult)encounterGold1065.preserve(old,next,freshAttempt);return preserveBlightPatches33624(r,incoming,phaseResult);
}
function preserveBlightPatches33624(r,incoming,phaseResult=false){
 const old=gameFromRoom3300(r),next=incoming?.game;if(!old||!next||old.campaign?.currentQuest!==next.campaign?.currentQuest)return incoming;
 // Encounter receipts and the once-per-Quest pressure/cure flags belong to the
 // committed outcome, not to a later compatibility snapshot from another client.
 if(old.blightEncounters33624)next.blightEncounters33624=clone3301(old.blightEncounters33624);else delete next.blightEncounters33624;
 if(old.campaign?.c34Quest?.id===next.campaign?.currentQuest){
  if(next.campaign.c34Quest?.id!==old.campaign.c34Quest.id)next.campaign.c34Quest=clone3301(old.campaign.c34Quest);
  next.campaign.c34Quest.flags??={};
  for(const flag of ['firstSporeHazard33624','firstCureHazard33624','sampleInspection33624','riteProtection33624']){
   if(Object.prototype.hasOwnProperty.call(old.campaign.c34Quest.flags||{},flag))next.campaign.c34Quest.flags[flag]=clone3301(old.campaign.c34Quest.flags[flag]);else delete next.campaign.c34Quest.flags[flag];
  }
 }
 for(const [key,t]of Object.entries(next.tiles||{})){
  const prior=old.tiles?.[key];if(!prior||prior.id!==t.id)continue;
  for(const field of ['blightPatches33624','blightPatchSources33624']){
   if(Object.hasOwn(prior,field))t[field]=clone3301(prior[field]);else delete t[field];
  }
  const candidate=String(t.blightHealingSuppressedRound33624??''),n=Number(candidate),p=Number(prior.blightHealingSuppressedRound33624??-1);
  if(phaseResult&&candidate!==''&&Number.isInteger(n)&&n>=Number(old.round||0)&&n<=Number(next.round||0)&&n>=p)t.blightHealingSuppressedRound33624=candidate;
  else if(Object.prototype.hasOwnProperty.call(prior,'blightHealingSuppressedRound33624'))t.blightHealingSuppressedRound33624=clone3301(prior.blightHealingSuppressedRound33624);else delete t.blightHealingSuppressedRound33624;
 }
 if(old.blightRites33624)next.blightRites33624=clone3301(old.blightRites33624);else delete next.blightRites33624;
 if(phaseResult&&Number(next.round)>Number(old.round))blightRules33624.finishRites(next,Number(old.round));
 return incoming;
}
function enemyMap3301(g){
 const out=new Map();
 for(const [tileKey,t] of Object.entries(g?.tiles||{})){
   (t?.enemies||[]).forEach((enemy,index)=>{if(enemy?.roomEnemyId3301)out.set(enemy.roomEnemyId3301,{tileKey,tile:t,enemy,index})});
 }
 return out;
}
function combatPublic3301(r){
 const g=gameFromRoom3300(r);if(!g)return null;ensureEnemyIds3301(g,r);
 const tiles={};for(const [k,t] of Object.entries(g.tiles||{}))tiles[k]=(t?.enemies||[]).map(clone3301);
 const heroes=party3300(g);
 const quickStrike=Object.fromEntries(heroes.map(h=>[h,statusRules33627.body(g,h)?.statusActivation33627?.[quickStrike1061.field]||null]));
 return {[preparedAmbush1061.field]:clone3301(g[preparedAmbush1061.field]||null),dragonsteelLongsword1061:clone3301(g[enemyWorld1074.dragonsteelField]||null),duelistRapier1061:clone3301(g[enemyWorld1074.preciseStrikeField]||null),quickStrike1061:clone3301(quickStrike),maulOfTheMountain1061:clone3301(g[maulOfTheMountain1061.field]||null),[tridentOfTheTides1061.field]:clone3301(g[tridentOfTheTides1061.field]||null),version:ROOM_COMBAT_VERSION_3301,seq:Number(r.combatSeq3301||0),round:Number(g.round||1),tiles,heroKills3259:{Aldric:Number(g.heroKills3259?.Aldric||0)},verifiedAttackTurns1061:Object.fromEntries(heroes.map(h=>[h,verifiedAttackTurn1061(g,h)])),staggerTurns1061:Object.fromEntries(heroes.map(h=>[h,g.mechanics33621?.heroes?.[h]?.staggerTurn||null])),[whetstone1061.field]:clone3301(g[whetstone1061.field]||null),[heroAttackValue1074.deepQuiverField]:clone3301(g[heroAttackValue1074.deepQuiverField]||null),[heroAttackValue1074.explosiveCrossbowField]:clone3301(g[heroAttackValue1074.explosiveCrossbowField]||null),[heroAttackValue1074.arcaneBallistaField]:clone3301(g[heroAttackValue1074.arcaneBallistaField]||null),[enemyWorld1074.dragonfireField]:clone3301(g[enemyWorld1074.dragonfireField]||null),[enemyWorld1074.steelBattleAxeField]:clone3301(g[enemyWorld1074.steelBattleAxeField]||null),...enemyMetadata1074(g)};
}
function broadcastCombat3301(r,rn,extra={}){
 const combat=combatPublic3301(r);if(!combat)return;
 const data={...combat,...extra};for(const peer of r.clients)send(peer,{type:'COMBAT_STATE',room:rn,from:'SERVER',data});
}
function pruneCombatCommands3301(r){
 ensureCombatStore3301(r);
 while(r.processedCombat3301.size>2000){const first=r.processedCombat3301.keys().next().value;r.processedCombat3301.delete(first)}
 while(r.enemyTombstones3301.size>2000){const first=r.enemyTombstones3301.values().next().value;r.enemyTombstones3301.delete(first)}
}
function rememberCombatCommand3301(r,id){if(!id)return;ensureCombatStore3301(r);r.processedCombat3301.set(id,true);pruneCombatCommands3301(r);const g=gameFromRoom3300(r);if(g)enemyStore1074(g).combatCommands=[...r.processedCombat3301.keys()]}
function mergeCanonicalEnemies3301(r,incoming){
 if(!incoming?.game?.tiles||!r?.latestState?.game?.tiles)return incoming;
 ensureCombatStore3301(r);
 const canonical=r.latestState.game;ensureEnemyIds3301(canonical,r);
 const canon=enemyMap3301(canonical),tombs=r.enemyTombstones3301,canonicalUids=new Set([...canon.values()].map(q=>q.enemy.enemyUid1074).filter(Boolean)),incomingUids=new Set();
 for(const t of Object.values(incoming.game.tiles||{})){
   const kept=[];
   for(const raw of (Array.isArray(t?.enemies)?t.enemies:[])){
     if(!raw||typeof raw!=='object')continue;
     const id=raw.roomEnemyId3301;
     // Source-owned summons may appear optimistically before the server gives
     // them a room ID. Their durable UID is already identical to the verified
     // reducer result, so the compatibility snapshot must not spawn them twice.
     if(raw.enemyUid1074&&(canonicalUids.has(raw.enemyUid1074)||incomingUids.has(raw.enemyUid1074)))continue;
     if(id&&tombs.has(id))continue;
     if(id&&canon.has(id))continue;
     if(id&&!canon.has(id))continue;
     if(canonical.campaign?.currentQuest==='Q060'&&['E105','E106'].includes(enemyWorld1074.enemyId(raw))||
        canonical.campaign?.currentQuest==='Q072'&&['E124','E125'].includes(enemyWorld1074.enemyId(raw)))continue;
     const e=clone3301(raw);e.roomEnemyId3301=nextEnemyId3301(r);
     kept.push(e);if(e.enemyUid1074)incomingUids.add(e.enemyUid1074);
     if(enemyWorld1074.scope(canonical)===enemyWorld1074.scope(incoming.game))enemyWorld1074.caveEnemyRevealed(canonical,t,e);
   }
   t.enemies=kept;
 }
 for(const {tileKey,enemy} of canon.values()){
   const target=incoming.game.tiles?.[tileKey];
   if(!target)continue;
   target.enemies=Array.isArray(target.enemies)?target.enemies:[];
   target.enemies.push(clone3301(enemy));
 }
 ensureEnemyIds3301(incoming.game,r);
 return incoming;
}
function applyCombatChanges3301(r,changes,hero,proof={}){
 const g=gameFromRoom3300(r);if(!g)return {changed:false,applied:[]};
 ensureEnemyIds3301(g,r);ensureCombatStore3301(r);
 let map=enemyMap3301(g),changed=false,applied=[],keyAward=null;
 for(const c of (Array.isArray(changes)?changes:[]).slice(0,40)){
   const id=String(c?.enemyId||'');if(!id)continue;
   let q=map.get(id);if(!q){applied.push({enemyId:id,ignored:'NOT_FOUND'});continue}
   const e=q.enemy,beforeHp=Number(proof.beforeHp?.[id]??e.hp??0),beforeTile=proof.beforeTiles?.[id]||q.tileKey;
   const delta=Number(c.hpDelta||0);
   if(Number.isFinite(delta)&&delta!==0){
     const max=Number(e.max||e.maxHp||9999);e.hp=Math.max(0,Math.min(max,beforeHp+Math.trunc(delta)));changed=true;
   }
   e.conditions=Array.isArray(e.conditions)?e.conditions:[];
   const k=v=>typeof v==='string'?v:JSON.stringify(v);
   for(const add of (Array.isArray(c.addConditions)?c.addConditions:[])){
     const status=statusReceiptUpdate33628(e,c,add)?{allowed:true}:statusRules33627.application(e,add);if(!status.allowed){if(status.consumed)changed=true;continue}
     if(!e.conditions.some(x=>k(x)===k(add))){e.conditions.push(clone3301(add));changed=true}if(statusRules33627.recordApplication(e,add,{round:g.round}))changed=true;
   }
   if(Array.isArray(c.removeConditions)&&c.removeConditions.length){
     const rm=new Set(c.removeConditions.map(k)),before=e.conditions.length;
     e.conditions=e.conditions.filter(x=>!rm.has(k(x)));if(e.conditions.length!==before)changed=true;
   }
   const to=String(c.toTileKey||'');
   if(to&&to!==q.tileKey&&g.tiles?.[to]){
     q.tile.enemies=(q.tile.enemies||[]).filter(x=>x!==e);
     g.tiles[to].enemies=Array.isArray(g.tiles[to].enemies)?g.tiles[to].enemies:[];
     g.tiles[to].enemies.push(e);changed=true;
   }
   const removed=c.remove===true||Number(e.hp||0)<=0;
   if(removed){
     e.hp=0; // Removal from a resolved Attack is a lethal ledger result, including remove-only diffs.
     partyResourceSources1058.recordCaravanAmbushDefeat(g,e,beforeHp);
     for(const t of Object.values(g.tiles||{}))if(Array.isArray(t.enemies))t.enemies=t.enemies.filter(x=>x?.roomEnemyId3301!==id);
     r.enemyTombstones3301.add(id);changed=true;
     const award=locationQuest33627.awardRaiderKey(g,proof.reprisalDefeats?.get(id)||hero,e,{beforeHp,removed:true});if(award.awarded)keyAward=award;
   }
   applied.push({enemyId:id,hpBefore:beforeHp,hpAfter:Number(e.hp||0),tileBefore:beforeTile,tileAfter:to||q.tileKey,removed});
   map=enemyMap3301(g);
 }
 preparedAmbush1061.recordDefeats(g,applied);
 return {changed,applied,keyAward};
}


// ===== 3.30.3 ROOM-AUTHORITATIVE HERO STATE LEDGER =====
// Hero Health, position, core Conditions, and movement-preparation/status flags are no
// longer accepted from whole-game client snapshots. Clients submit additive/targeted
// HERO_COMMAND changes; stale snapshots are merged behind the canonical room ledger.
const ROOM_HERO_VERSION_3303='3.30.3';
const HERO_FLAG_KEYS_3303=['difficultPrepared','inspired','stealth','vanishUntargetable','travelersCharmRound'];
function ensureHeroStore3303(r){
 if(!r.processedHero3303)r.processedHero3303=new Map();
 if(!Number.isInteger(r.heroSeq3303))r.heroSeq3303=0;
 // HERO_STATE explicitly publishes false to clear stale legacy concealment.
 // Keep that default in the canonical game too: a browser-projected snapshot
 // must not invent a field that strict Encounter outcomes cannot commit.
 // saveRoomState also runs this after Quest/phase replacements, before sending.
 const g=gameFromRoom3300(r);
 for(const id of g?.enemyRules1074?.heroCommands||[])r.processedHero3303.set(id,true);
 if(g)for(const h of party3300(g)){
  const st=heroObj3303(g,h);
  if(st&&!Object.prototype.hasOwnProperty.call(st,'stealth'))st.stealth=false;
 }
 // A browser keeps its monotonic Hero ledger across socket reconnects. Restore
 // the persisted sequence so a process restart cannot make every subsequent
 // encounter CAS stale while the browser rejects the room's lower packets.
 for(const saved of [r.latestState?.heroAuthority3303?.seq,r.latestState?.game?.heroAuthority3303?.seq]){
  if(Number.isSafeInteger(saved)&&saved>=0&&saved>r.heroSeq3303)r.heroSeq3303=saved;
 }
}
function heroObj3303(g,h){
 if(!g)return null;
 if(h==='Aldric')return g;
 if(h==='Lyra')return g.lyra||null;
 if(h==='Seraphine')return g.seraphine||null;
 return g.heroRuntimeStates?.[h]||g.extraHeroes?.[h]||null;
}
function heroPosRead3303(g,h){
 if(h==='Aldric')return {x:Number(g?.hero?.x||0),y:Number(g?.hero?.y||0)};
 const st=heroObj3303(g,h);return {x:Number(st?.x||0),y:Number(st?.y||0)};
}
function heroPosWrite3303(g,h,x,y){
 x=Math.trunc(Number(x)||0);y=Math.trunc(Number(y)||0);
 if(h==='Aldric'){g.hero=g.hero||{};g.hero.x=x;g.hero.y=y;return true}
 const st=heroObj3303(g,h);if(!st)return false;st.x=x;st.y=y;return true;
}
function heroConditionsRead3303(g,h){
 const a=h==='Aldric'?(g.conditions||(g.conditions=[])):(heroObj3303(g,h)?.conditions||[]);
 return clone3301(Array.isArray(a)?a:[]);
}
function heroConditionsWrite3303(g,h,a){
 const v=clone3301(Array.isArray(a)?a:[]);
 if(h==='Aldric'){g.conditions=v;return true}
 const st=heroObj3303(g,h);if(!st)return false;st.conditions=v;return true;
}
function heroHpRead3303(g,h){return Math.max(0,Number(h==='Aldric'?g?.hp:heroObj3303(g,h)?.hp)||0)}
function heroHpWrite3303(g,h,v){
 v=Math.max(0,Math.min(statusRules33627.woundActive(g,h)?statusRules33627.maxHp(g,h):99,Math.trunc(Number(v)||0)));
 if(h==='Aldric'){g.hp=v;return true}
 const st=heroObj3303(g,h);if(!st)return false;st.hp=v;return true;
}
function heroFlagsRead3303(g,h){
 // Old saves may omit the flag. A canonical false must still overwrite a
 // stale compatibility snapshot or a peer's previously concealed Hero.
 const st=heroObj3303(g,h),out={stealth:!!st?.stealth};
 for(const k of HERO_FLAG_KEYS_3303){
   if(k==='travelersCharmRound'){if(Number.isSafeInteger(st?.[k]))out[k]=st[k];else if(st?.travelersCharmUsed)out[k]=Number(g.round);continue}
   if(h==='Aldric'&&Object.prototype.hasOwnProperty.call(g||{},k))out[k]=!!g[k];
   else if(st&&Object.prototype.hasOwnProperty.call(st,k))out[k]=!!st[k];
 }
 return out;
}
function heroFlagsWrite3303(g,h,flags){
 if(!flags||typeof flags!=='object')return;
 const st=heroObj3303(g,h);
 for(const k of HERO_FLAG_KEYS_3303){
   if(!Object.prototype.hasOwnProperty.call(flags,k))continue;
   const value=k==='travelersCharmRound'?Number(flags[k]):!!flags[k];if(h==='Aldric')g[k]=value;else if(st)st[k]=value;
 }
}
function heroSnapshot3303(g,h){
 if(!g||!HERO_ROSTER_3300.includes(h))return null;
 const p=heroPosRead3303(g,h);
 return {hero:h,hp:heroHpRead3303(g,h),x:p.x,y:p.y,conditions:heroConditionsRead3303(g,h),flags:heroFlagsRead3303(g,h)};
}
function heroPublic3303(r){
 const g=gameFromRoom3300(r);if(!g)return null;ensureHeroStore3303(r);
 const heroes={};for(const h of party3300(g)){const s=heroSnapshot3303(g,h);if(s)heroes[h]=s}
 return {version:ROOM_HERO_VERSION_3303,seq:Number(r.heroSeq3303||0),round:Number(g.round||1),heroes,towerShieldMoves1061:clone3301(g[towerShield1061.field]||null),arrowsMoveState1070:encounterEffects1070.arrowsMoveState(g),searchShortcut1061:clone3301(g[searchShortcut1061.field]||null),[searchShortcut1061.pathfinderField]:clone3301(g[searchShortcut1061.pathfinderField]||null),torchLight1061:clone3301(g[lightingLoot1061.field]||null),[whetstone1061.field]:clone3301(g[whetstone1061.field]||null),pathfinder1061:roomPathfinderOffers1061(r),...enemyMetadata1074(g)};
}
function broadcastHero3303(r,rn,extra={}){
 const heroState=heroPublic3303(r);if(!heroState)return;
 const data={...heroState,...extra};for(const peer of r.clients)send(peer,{type:'HERO_STATE',room:rn,from:'SERVER',data});
}
function pruneHeroCommands3303(r){ensureHeroStore3303(r);while(r.processedHero3303.size>2000){const first=r.processedHero3303.keys().next().value;r.processedHero3303.delete(first)}}
function rememberHeroCommand3303(r,id){if(!id)return;ensureHeroStore3303(r);r.processedHero3303.set(id,true);pruneHeroCommands3303(r);const g=gameFromRoom3300(r);if(g)enemyStore1074(g).heroCommands=[...r.processedHero3303.keys()]}
function condKey3303(v){try{return typeof v==='string'?v:JSON.stringify(v)}catch(_){return String(v)}}
function mergeCanonicalHeroes3303(r,incoming){
 if(!incoming?.game||!r?.latestState?.game)return incoming;
 const canonical=r.latestState.game;
 for(const h of party3300(canonical)){
   const s=heroSnapshot3303(canonical,h);if(!s)continue;
   heroHpWrite3303(incoming.game,h,s.hp);heroPosWrite3303(incoming.game,h,s.x,s.y);
   heroConditionsWrite3303(incoming.game,h,s.conditions);heroFlagsWrite3303(incoming.game,h,s.flags);
   const from=heroObj3303(canonical,h),to=heroObj3303(incoming.game,h);
   if(to)for(const field of ['statusActivation33627','wildGrowthRegenerating33627','natureRenewalRound33627','statusDurations33628','firstVisitTerrainIgnore1063','firstVisitWhetstone1063']){if(Object.prototype.hasOwnProperty.call(from||{},field))to[field]=clone3301(from[field]);else delete to[field]}
   const fate=canonical.campaign?.heroFates?.[h];if(fate){incoming.game.campaign??={};incoming.game.campaign.heroFates??={};incoming.game.campaign.heroFates[h]=clone3301(fate)}
 }
 return incoming;
}
function applyHeroChanges3303(r,changes,actor){
 const g=gameFromRoom3300(r);if(!g)return {changed:false,applied:[]};ensureHeroStore3303(r);
 const party=new Set(party3300(g));let changed=false,applied=[],explorationChanged=false,fateChanged=false,resultStatusChanged33628=false,pressureApplied=false;
 for(const c of (Array.isArray(changes)?changes:[]).slice(0,40)){
   const h=String(c?.hero||'');if(!party.has(h)){applied.push({hero:h,ignored:'NOT_PARTY'});continue}
   const before=heroSnapshot3303(g,h);if(!before){applied.push({hero:h,ignored:'NO_STATE'});continue}
   const pressureBefore=statusRules33627.hollowPressureAvailable(g)?statusRules33627.beneficialStatuses(statusRules33627.body(g,h)):null;
   const delta=Number(c.hpDelta||0);
   if(Number.isFinite(delta)&&delta!==0&&Math.abs(delta)<=99){
    let amount=Math.trunc(delta);
    const healingPosition=blightRules33624.position(g,h),healingTile=healingPosition&&g.tiles?.[healingPosition.x+','+healingPosition.y];
    if(amount>0&&g.campaign?.activeEvent==='WE014'&&Number(healingTile?.blightPatches33624)>0){
     const b=mechanics33621.body(g,h),max=Number(b?.maxHp||({Aldric:12,Lyra:8,Seraphine:11}[h])||99)+(mechanics33621.equipped(g,h,'EQ097')?2:0),actual=Math.max(0,Math.min(amount,max-before.hp));
     amount=blightRules33624.reduceHealing(g,h,actual);if(amount!==actual){explorationChanged=true;changed=true}
    }
    const after=Math.max(0,Math.min(99,before.hp+amount));if(after!==before.hp){heroHpWrite3303(g,h,after);changed=true}
   }
   if(c.to&&Number.isFinite(Number(c.to.x))&&Number.isFinite(Number(c.to.y))){const x=Math.trunc(Number(c.to.x)),y=Math.trunc(Number(c.to.y));if(x!==before.x||y!==before.y){
     r.wildGrowthMoves33628??=new Map();r.wildGrowthMoves33628.delete(h);
     if(h===actor&&healingSummons33627.neighbors(g,h).some(q=>q.key===x+','+y))r.wildGrowthMoves33628.set(h,{round:g.round,token:statusRules33627.body(g,h)?.statusActivation33627?.start||null,x,y});
     heroPosWrite3303(g,h,x,y);changed=true}}
   let conditions=heroConditionsRead3303(g,h);const key=v=>condKey3303(v);
   for(const add of (Array.isArray(c.addConditions)?c.addConditions:[]).filter(v=>c.wildGrowth!==true||statusRules33627.name(v)!=='Regenerating')){
    if(statusRules33627.equipmentImmunity(g,h,add))continue;
    const unit={conditions},status=statusReceiptUpdate33628(unit,c,add)?{allowed:true}:statusRules33627.application(unit,add);
    conditions=unit.conditions;if(!status.allowed){if(status.consumed)changed=true;continue}
    if(!conditions.some(x=>key(x)===key(add))){conditions.push(clone3301(add));changed=true}
    if(statusRules33627.recordApplication(statusRules33627.body(g,h),add,{round:g.round})){changed=true;resultStatusChanged33628=true}
   }
   if(Array.isArray(c.removeConditions)&&c.removeConditions.length){const rm=new Set(c.removeConditions.map(key)),n=conditions.filter(x=>!rm.has(key(x)));if(n.length!==conditions.length){conditions=n;changed=true}}
   heroConditionsWrite3303(g,h,conditions);
   // Attacks arrive as the Hero ledger's explicit removals. Retire their
   // duration receipts too; later card grants remain separate valid commands.
   const concealmentRemoved=new Set((Array.isArray(c.removeConditions)?c.removeConditions:[]).map(statusRules33627.name).filter(n=>n==='Hidden'||n==='Stealth'));
   if(c.flags?.stealth===false)concealmentRemoved.add('Stealth');
   const statusUnit=statusRules33627.body(g,h);
   for(const n of concealmentRemoved)if(!statusRules33627.has(statusUnit,n)){
    // A card can remove its old Conditions and explicitly regain the legacy
    // flag in the same resolution (true -> true has no flag delta). Only the
    // explicit flag ledger may change that value; retire duration metadata here.
    for(const key of Object.keys(statusUnit?.statusDurations33628||{}))if(statusRules33627.name(key)===n){delete statusUnit.statusDurations33628[key];changed=true;resultStatusChanged33628=true}
   }
   for(const add of c.addConditions||[])if(!before.conditions.some(old=>statusRules33627.name(old)===statusRules33627.name(add))&&!statusRules33627.eclipseCheck(g,h,add)){changed=true;resultStatusChanged33628=true}
   if(c.wildGrowth===true&&h===actor){
    const b=statusRules33627.body(g,h),p=statusRules33627.position(g,h),entry=r.wildGrowthMoves33628?.get(h),thorne=statusRules33627.position(g,'Thorne');
    const stamps=(g.heroAbilityRuntime3362??={}).round??={};
    if(entry&&entry.round===g.round&&entry.token===(b.statusActivation33627?.start||null)&&entry.x===p.x&&entry.y===p.y&&healingSummons33627.alive(g,'Thorne')&&thorne.x===p.x&&thorne.y===p.y&&stamps['Thorne::Wild Growth']!==g.round){
     const had=statusRules33627.has(b,'Regenerating'),refresh=!!b.wildGrowthRegenerating33627;
     if(!had)b.conditions.push('Regenerating');
     if(!had||refresh)b.wildGrowthRegenerating33627={appliedToken:b.statusActivation33627?.start||null,owner:'Thorne'};
     stamps['Thorne::Wild Growth']=g.round;r.wildGrowthMoves33628.delete(h);changed=true;resultStatusChanged33628=true;
    }
   }
   if(!statusRules33627.has(statusRules33627.body(g,h),'Regenerating'))delete statusRules33627.body(g,h)?.wildGrowthRegenerating33627;
   if(c.flags&&typeof c.flags==='object'){
     const current=heroFlagsRead3303(g,h),next={...current};let flagChanged=false;
     for(const k of HERO_FLAG_KEYS_3303)if(Object.prototype.hasOwnProperty.call(c.flags,k)){if(k==='travelersCharmRound'){const stamp=Number(c.flags[k]);if(Number.isSafeInteger(stamp)&&stamp===Number(g.round)&&stamp>Number(current[k]??-1)&&merchantTerrain33627.equipped(g,h,'EQ098')&&(g.tiles?.[before.x+','+before.y]?.traits||[]).includes('Difficult Terrain')){next[k]=stamp;flagChanged=true}}else if(!!c.flags[k]!==!!current[k]){next[k]=!!c.flags[k];flagChanged=true}}
     if(flagChanged){heroFlagsWrite3303(g,h,next);changed=true}
   }
   if(pressureBefore)for(const status of statusRules33627.beneficialStatuses(statusUnit)){
    if(pressureBefore.includes(status))continue;
    const pressure=statusRules33627.hollowPressure(g,h,status,{log:line=>(g.adventureLog??=[]).unshift(line)});
    if(pressure){changed=true;resultStatusChanged33628=true;pressureApplied=true;break}
   }
   const after=heroSnapshot3303(g,h);
   if(before.hp>0&&after.hp<=0){const prior=JSON.stringify(g.campaign?.heroFates?.[h]||null);statusRules33627.markHeroDefeated(g,h);fateChanged=fateChanged||prior!==JSON.stringify(g.campaign?.heroFates?.[h]||null)}
   if(before.hp<=0&&after.hp>0&&['Downed','Lost'].includes(g.campaign?.heroFates?.[h]?.status)){g.campaign.heroFates[h]={status:'Active',quest:g.campaign.currentQuest,day:g.campaign.day};fateChanged=true}
   applied.push({hero:h,hpBefore:before.hp,hpAfter:after.hp,from:{x:before.x,y:before.y},to:{x:after.x,y:after.y},conditions:after.conditions,flags:after.flags});
 }
 return {changed,applied,explorationChanged,fateChanged,statusChanged:resultStatusChanged33628,pressureApplied};
}



// ===== 3.31.0 ROOM-AUTHORITATIVE CARDS / INVENTORY / LOOT =====
const ROOM_RESOURCE_VERSION_3310='3.31.0';
function ensureResourceStore3310(r){
 if(!r.processedResource3310)r.processedResource3310=new Map();
 if(!Number.isInteger(r.resourceSeq3310))r.resourceSeq3310=0;
 // A process restart creates a fresh in-memory room before the persisted snapshot is
 // loaded. Re-hydrate the monotonic resource sequence from disk so a reconnect can
 // never fall back to seq 0 and accept a pre-restart stale resource command.
 const saved=Number(r.latestState?.resourceAuthority3310?.seq??r.latestState?.game?.resourceAuthority3310?.seq??0);
 if(Number.isInteger(saved)&&saved>Number(r.resourceSeq3310||0))r.resourceSeq3310=saved;
}
function heroCardZones3310(g,h){
 if(h==='Aldric')return {deck:g.heroDeck||[],hand:g.heroHand||[],discard:g.heroDiscard||[]};
 if(h==='Lyra')return {deck:g.lyraDeck||[],hand:g.lyraHand||[],discard:g.lyraDiscard||[]};
 if(h==='Seraphine')return {deck:g.seraphineDeck||[],hand:g.seraphineHand||[],discard:g.seraphineDiscard||[]};
 const st=g.heroRuntimeStates?.[h]||g.extraHeroes?.[h]||{};return {deck:st.deck||[],hand:st.hand||[],discard:st.discard||[]};
}
function writeHeroCardZones3310(g,h,z){
 const deck=clone3301(z?.deck||[]),hand=clone3301(z?.hand||[]),discard=clone3301(z?.discard||[]);
 if(h==='Aldric'){g.heroDeck=deck;g.heroHand=hand;g.heroDiscard=discard;return}
 if(h==='Lyra'){g.lyraDeck=deck;g.lyraHand=hand;g.lyraDiscard=discard;return}
 if(h==='Seraphine'){g.seraphineDeck=deck;g.seraphineHand=hand;g.seraphineDiscard=discard;return}
 const st=g.heroRuntimeStates?.[h]||g.extraHeroes?.[h];if(st){st.deck=deck;st.hand=hand;st.discard=discard}
}
function resourceSnapshot3310(g){
 if(!g)return null;
 const cards={};for(const h of party3300(g))cards[h]=clone3301(heroCardZones3310(g,h));
 const equippedInstances1061=equipmentInstances1061.snapshot(g);
 return {...(equippedInstances1061===undefined?{}:{equippedInstances1061}),...(g.firstKingCrown1061?{firstKingCrown1061:clone3301(g.firstKingCrown1061)}:{}),abilityCooldowns33621:mechanics33621.cooldownSnapshot(g),mechanics33621:clone3301(g.mechanics33621||{heroes:{}}),extraTurns33621:clone3301(g.extraTurns33621||{used:{},active:{}}),cards,inventory:clone3301(g.inventory||{}),equipped:clone3301(g.equipped||{}),activeMerchant:clone3301(g.activeMerchant||null),partyQuestItems:clone3301(g.partyQuestItems||[]),lootDeck:clone3301(g.lootDeck||[]),lootDiscard:clone3301(g.lootDiscard||[]),equipmentDecks:clone3301(g.equipmentDecks||{}),gold:Number(g.gold||0),goldLedger1067:clone3301(g.goldLedger1067||null),...partyResources1058.snapshot(g),reputation:Number(g.reputation||0),factionReputation:clone3301(g.campaign?.factionReputation3342||{}),xp:clone3301(g.xp||{}),levels:clone3301(g.levels||{}),professions:clone3301(g.professions||g.professionState3250||null),crafting:clone3301(g.crafting||g.craftingState3250||null)};
}
function resourcePublic3310(r){ensureResourceStore3310(r);const x=resourceSnapshot3310(gameFromRoom3300(r));return x?{version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310,round:Number(gameFromRoom3300(r)?.round||1),resources:x,locationQuest33627:locationQuest33627.metadata(gameFromRoom3300(r))}:null}
function validateResources3310(g,res){
 if(!res||typeof res!=='object')return 'Missing resource state.';
 const cooldownError33623=mechanics33621.validateCooldownSnapshot(g,res.abilityCooldowns33621);
 if(cooldownError33623)return cooldownError33623;

 if(!Number.isFinite(Number(res.gold))||Number(res.gold)<0||Number(res.gold)>1e9)return 'Invalid Party Gold.';
 if(!Number.isSafeInteger(Number(res.supplies??0))||Number(res.supplies??0)<0||Number(res.supplies??0)>9999)return 'Invalid Party Supply.';
 // Keep legacy saved balances above 9, but block further increases above the new playtest cap.
 if(Number(res.supplies??0)>partyResources1058.limit(g,'supply')&&Number(res.supplies??0)>Number(g.partySupplies33615||0))return 'Party Supply exceeds its limit.';
 // Generic client totals cannot spend or award Supply during the authority-owned setup window.
 if(res.supplies!==undefined&&Number(res.supplies)!==partyResources1058.balances(g).supply)return 'Party Supply changes require an authorized printed effect.';
 // Generic inventory synchronization may not mint or consume room-owned Lore or Quest Evidence.
 const current1058=partyResources1058.balances(g);
 if(Number(res.lore??current1058.lore)!==current1058.lore)return 'Lore changes require an authorized game effect.';
 if(Number(res.evidence??current1058.evidence)!==current1058.evidence)return 'Evidence changes require an authorized Quest effect.';
 if(!Number.isFinite(Number(res.reputation))||Math.abs(Number(res.reputation))>10000)return 'Invalid Reputation.';
 if(res.factionReputation!==undefined){if(!res.factionReputation||typeof res.factionReputation!=='object'||Array.isArray(res.factionReputation))return 'Invalid Faction Reputation.';const ks=Object.keys(res.factionReputation);if(ks.length>32)return 'Too many Faction Reputation tracks.';for(const [k,v] of Object.entries(res.factionReputation)){if(!/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(k))return 'Invalid Faction Reputation key.';if(!Number.isFinite(Number(v))||Number(v)<-5||Number(v)>6)return 'Faction Reputation out of range.'}}
 for(const [h,z] of Object.entries(res.cards||{})){if(!party3300(g).includes(h))continue;const seen=new Set();for(const c of [...(z.deck||[]),...(z.hand||[]),...(z.discard||[])]){const uid=String(c?.uid||'');if(uid){if(seen.has(uid))return `Duplicate Hero card UID for ${h}.`;seen.add(uid)}}}
 for(const arr of Object.values(res.inventory||{}))for(const row of (Array.isArray(arr)?arr:[])){const q=Number(row?.qty||0);if(!Number.isInteger(q)||q<1||q>99)return 'Invalid inventory quantity.'}
 if((res.lootDeck||[]).length>5000||(res.lootDiscard||[]).length>5000)return 'Loot state is too large.';
 return null;
}
function applyResources3310(g,res,actor){
 if(actor)firstVisit1061.preservePortalStabilizer(g,res);
 if(actor)locationQuest33627.constrainKeyResources(g,res);
 if(actor)locationQuest33627.constrainBeaconCrystal(g,res);
 if(actor)q002Strongbox1061.constrainResources(g,res);
 if(actor)q004Journal1061.constrain(g,res);
 if(actor)partyResourceSources1058.preserveCaravanSeal(g,res);
 if(actor)partyResourceSources1058.preserveTestimony(g,res);
 if(actor)partyResourceSources1058.preserveQuestLedger(g,res);
 if(actor){questRewards33622.protectWardensStock(g,res);questRewards33622.preserveDawnbearerResources(g,res);}
 if(actor)captainsOrders1061.constrain(g,res);
 if(actor)locationQuest33627.constrainQ002ManifestResources(g,res);
 if(actor)q012Banner1061.constrain(g,res);
 if(actor)q012Banner1061.constrainTrophyResources(g,res,{allowCarriedChanges:true});
 if(actor)questRewards33622.constrainCrownFragment(g,res,{allowCarriedChanges:true});
 if(actor)preserveSabotageCharges1061(g,res);
 if(actor){owlbearFletching1061.preserveStock(g,res,actor);goblinbaneOil1061.preserveStock(g,res,actor);wargHunterSalve1061.preserveStock(g,res,actor)}
 if(actor&&res.abilityCooldowns33621)mechanics33621.applyCooldowns(g,res.abilityCooldowns33621,actor);
 if(actor&&res.cards?.Aldric)recordEnemyCardRecovery1074(g,heroCardZones3310(g,'Aldric'),res.cards.Aldric);
 for(const h of party3300(g))if(res.cards?.[h])writeHeroCardZones3310(g,h,res.cards[h]);
 g.inventory=clone3301(res.inventory||{});g.equipped=clone3301(res.equipped||{});equipmentInstances1061.apply(g,res);g.partyQuestItems=clone3301(res.partyQuestItems||[]);g.lootDeck=clone3301(res.lootDeck||[]);g.lootDiscard=clone3301(res.lootDiscard||[]);g.equipmentDecks=clone3301(res.equipmentDecks||{});g.gold=Math.max(0,Number(res.gold||0));if(res.supplies!==undefined)g.partySupplies33615=Math.max(0,Number(res.supplies||0));g.reputation=Number(res.reputation||0);g.campaign=g.campaign||{};if(res.factionReputation!==undefined)g.campaign.factionReputation3342=clone3301(res.factionReputation||{});g.xp=clone3301(res.xp||{});g.levels=clone3301(res.levels||{});if(res.professions!==undefined){if(g.professions!==undefined)g.professions=clone3301(res.professions);else if(g.professionState3250!==undefined)g.professionState3250=clone3301(res.professions)}if(res.crafting!==undefined){if(g.crafting!==undefined)g.crafting=clone3301(res.crafting);else if(g.craftingState3250!==undefined)g.craftingState3250=clone3301(res.crafting)}
}
function preservePartyResources1058(prior,next){
 if(!prior||!next)return;
 partyResourceSources1058.migrate(prior);
 partyResources1058.preserve(prior,next);
 partyResourceSources1058.preserve(prior,next);
}
function mergeCanonicalResources3310(r,incoming){if(!incoming?.game||!r?.latestState?.game)return incoming;const res=resourceSnapshot3310(r.latestState.game);if(res)applyResources3310(incoming.game,res);preservePartyResources1058(r.latestState.game,incoming.game);merchantTerrain33627.preserveOffers(r.latestState.game,incoming.game);return incoming}
function broadcastResources3310(r,rn,extra={}){const data=resourcePublic3310(r);if(!data)return;for(const peer of r.clients)send(peer,{type:'RESOURCE_STATE',room:rn,from:'SERVER',data:{...data,...extra}})}
function rememberResource3310(r,id){ensureResourceStore3310(r);if(id)r.processedResource3310.set(id,true);while(r.processedResource3310.size>2000){const k=r.processedResource3310.keys().next().value;r.processedResource3310.delete(k)}}

// Downtime choices and their rewards form one durable transaction. Normal Hero turn
// ownership does not apply between Quests; the connected Hero still owns the choice.
function downtimePublic33622(r){
 const game=gameFromRoom3300(r),downtime=downtime33622.state(game);
 if(masterworksDowntimeCapability1061.enabled(game)){
  downtime.preparation=masterworksPreparation1061.state(game);
  downtime.knownBlueprints=Array.isArray(game.campaign.knownBlueprints)?clone3301(game.campaign.knownBlueprints):[];
  downtime.reconnaissance=masterworksRecon1061.publicState(game);
 }
 if(game?.campaign?.[masterworksForge1061.field]||masterworksDowntimeCapability1061.enabled(game))
  downtime.forge=clone3301(game.campaign[masterworksForge1061.field]||null);
 return {downtime,resource:resourcePublic3310(r)};
}
const preparationFields1061=[masterworksPreparation1061.preparationKey,masterworksPreparation1061.runeChapelAccessKey,
 masterworksRecon1061.key,'serviceAccess','knownBlueprints'];
function clearFreshDowntime1061(game){
 for(const field of preparationFields1061)delete game.campaign[field];
 masterworksForge1061.preserve(null,game);
 masterworksRemembrance1061.preserve(null,game);
 delete game.downtimeAuthority33622;
}
function typedDowntime1061(op,type,cmd,token){
 switch(op+'/'+type){
  case 'PREPARATION/DT04':
   return {apply:masterworksResearch1061.research,choice:{token,blueprintId:cmd.blueprintId}};
  case 'PREPARATION/DT05':
   return {apply:masterworksPreparation1061.gather,choice:{token,sourceId:cmd.sourceId,materialId:cmd.materialId,quantity:cmd.quantity}};
  case 'PREPARATION/DT09':
   return {apply:masterworksSalvage1061.salvage,choice:{token,itemRef:cmd.itemRef}};
  case 'EPITAPH/DT12':
   return {apply:masterworksRemembrance1061.editEpitaph,choice:{token,receiptKey:cmd.receiptKey,text:cmd.text}};
  case 'STASH_ALLOCATE/STASH':
   return {apply:partyStashAllocation1061.allocate,choice:{token,stashId:cmd.stashId,quantity:cmd.quantity}};
  case 'VILLAGE_SERVICES/StonebrookRecovery':
   if(!['recover','cleanse'].includes(cmd.service))return null;
   return {apply:masterworksPreparation1061.useVillageService,choice:{token,service:cmd.service}};
  case 'MASTERWORKS_INSTALL/MasterworksInstall':
   if(typeof cmd.reference!=='string'||cmd.reference.length>32000||typeof cmd.targetReference!=='string'||cmd.targetReference.length>2500)return null;
   return {apply:masterworksForge1061.playerCraftAndInstall,choice:{token,commandId:cmd.id,recipeId:cmd.recipeId,
    reference:cmd.reference,targetReference:cmd.targetReference,useCrystal:cmd.useCrystal??false}};
  case 'MASTERWORKS_STRIP/MasterworksStrip':
   if(typeof cmd.targetId!=='string'||cmd.targetId.length>120)return null;
   return {apply:masterworksForge1061.playerStrip,choice:{token,commandId:cmd.id,targetId:cmd.targetId}};
  default:
   return null;
 }
}
function preserveNamedCraftRecords1061(current,next){
 const isNamedCraft=row=>['CR113','CR122','CR174','CR175','CR177','CR187','CR190','CR194','CR195','CR200'].includes(row?.recipeId);
 const old=Array.isArray(current.craftedSpecials)?current.craftedSpecials:[];
 const proposed=Array.isArray(next.craftedSpecials)?next.craftedSpecials:[];
 const canonical=old.filter(isNamedCraft);
 if(isDeepStrictEqual(canonical,proposed.filter(isNamedCraft)))return;
 const other=proposed.filter(row=>!isNamedCraft(row));
 if(canonical.length||other.length)next.craftedSpecials=[...other,...clone3301(canonical)];
 else if(Object.hasOwn(current,'craftedSpecials'))next.craftedSpecials=clone3301(current.craftedSpecials);
 else delete next.craftedSpecials;
}
function preserveLootStockVersions1061(current,next){
 const campaign=next?.campaign,previous=current?.campaign;
 if(!campaign)return;
 for(const field of downtime33622.expandedStockMarkers){
  if(Object.hasOwn(previous||{},field))campaign[field]=clone3301(previous[field]);
  else delete campaign[field];
 }
}
function preserveCraftingDefeats1061(current,next){
 const campaign=next?.campaign,previous=current?.campaign;
 if(!campaign)return;
 const sameCampaign=previous&&previous.instanceId32537===campaign.instanceId32537;
 for(const field of ['defeatedEnemyNames','goblinDefeatCount']){
  if(sameCampaign&&Object.hasOwn(previous,field))campaign[field]=clone3301(previous[field]);
  else delete campaign[field];
 }
}
function mergeCanonicalDowntime33622(r,incoming,{phaseResult=false,freshAttempt=false,startingQ005=false,questOpening=false,roundEnd=false,q004ChiefDefeat,spiritWolf}={}){
 const current=gameFromRoom3300(r),next=incoming?.game;if(!current||!next)return incoming;
 delete next[arcaneBarrier1061.proofField];
 delete next[spellReflection1061.proofField];
 delete next[phaseShift1061.proofField];
 delete next[dodgeRoll1061.proofField];
 delete next[temporalStasis1061.proofField];
 delete next[automaticCountermeasure1061.proofField];
 delete next[enemyWorld1074.spiritWolfHitsField];
 delete next[tridentOfTheTides1061.phaseProofField];
 automaticCountermeasure1061.preserveForced(freshAttempt?null:current,next);
 if(!freshAttempt&&tooAngryToFall1061.scope(current)===tooAngryToFall1061.scope(next)&&r.latestState[blightGarrukOfferField1061])incoming[blightGarrukOfferField1061]=clone3301(r.latestState[blightGarrukOfferField1061]);
 else delete incoming[blightGarrukOfferField1061];
 next.campaign=next.campaign||{};
 hotfix1067.preserveHiddenTrail(current,next);
 firstVisit1061.preserveRitualCircle(current,next,{freshAttempt});
 locationQuest33627.preserveQ047Gate(current,next,{freshAttempt,phaseResult});
 arcaneWard1061.preserve(current,next,{freshAttempt});
 if(!phaseResult||freshAttempt)temporalStasis1061.preserve(current,next,{freshAttempt});
 preserveLootStockVersions1061(current,next);
 preserveRunicTimeStop1061(current,next,{phaseResult,freshAttempt});
 preserveRunicReality1061(current,next,{phaseResult,freshAttempt});
 preserveCraftingDefeats1061(current,next);
 q004Journal1061.preserve(current,next,{phaseResult:phaseResult&&!freshAttempt,freshAttempt,chiefDefeat:q004ChiefDefeat});
 const witnessCompleted=phaseResult&&next.campaign.lastQuestOutcome?.quest==='Q015'&&
  next.campaign.lastQuestOutcome.outcome==='Completed'&&partyResourceSources1058.witnessVictory(current);
 if(!freshAttempt)partyResourceSources1058.preserveCaravanProgress(current,next,{phaseResult});
 partyResourceSources1058.preserveCaravanSeal(current,next);
 partyResourceSources1058.preserveTestimony(current,next,{award:!!witnessCompleted});
 partyResourceSources1058.preserveQuestLedger(current,next,{freshAttempt,roundEnd:roundEnd||phaseResult&&current.campaign?.currentQuest==='Q017'&&next.round>current.round});
 statusRules33627.preserveDefensiveSlash1061(freshAttempt?null:current,next);
 firstVisit1061.preservePortalStabilizer(current,next);
 downtime33622.preservePortalCraft(current,next,{freshAttempt});
 preserveSabotageCharges1061(current,next);
 mechanics33621.preserveWorldrootSeed(current,next,{freshAttempt});
 preserveQ005Progress1061(current,next,freshAttempt||startingQ005);
 enemyWorld1074.preserveQ010Fortress(current,next,{freshAttempt,phaseResult});
 q005Supply1061.preserveWarChiefDefeat(current,next,{freshAttempt:freshAttempt||startingQ005,phaseResult});
 q010MineCharge1061.preserve(current,next,{roundEnd,freshAttempt});
 if(!freshAttempt&&current.campaign?.currentQuest===next.campaign.currentQuest&&current.sabotageActionReceipts1061){
  next.sabotageActionReceipts1061=clone3301(current.sabotageActionReceipts1061);
 }else delete next.sabotageActionReceipts1061;
 preserveForgeAccess1061(next,current);
 if(Object.hasOwn(current.campaign||{},'facilityChanges'))next.campaign.facilityChanges=clone3301(current.campaign.facilityChanges);
 else delete next.campaign.facilityChanges;
 for(const [key,tile] of Object.entries(next.tiles||{})){
  const canonical=current.tiles?.[key];
  if(!tile||!canonical||canonical.id!==tile.id)continue;
  if(Object.hasOwn(canonical,'facilities'))tile.facilities=clone3301(canonical.facilities);
  else delete tile.facilities;
 }
 preserveHeavySwing1061(current,next,freshAttempt);
 towerShield1061.preserve(current,next,freshAttempt||enemyWorld1074.scope(current)!==enemyWorld1074.scope(next));
 preserveScoutKit1061(current,next,freshAttempt);
 scoutCompass1061.preserve(freshAttempt?null:current,next);
 if(!freshAttempt){locationQuest33627.preserveQ059Gates(current,next);locationQuest33627.preserveQ071Gate(current,next)}
 questRewards33622.preserveMountainHeart(current,next,{phaseResult});
 questRewards33622.preserveHollowBloom(current,next,{phaseResult});
 questTransition33626.preserveGoblinUprisingDefeat(current,next,{phaseResult});
 questRewards33622.preserveDrownedTide(current,next,{phaseResult});
 questRewards33622.preserveFallenSun(current,next,{phaseResult});
 masterworksDowntimeCapability1061.preserve(current,next);
 masterworksForge1061.preserve(current,next);
 if(masterworksDowntimeCapability1061.enabled(current)){
  for(const field of ['partyStash1061',...preparationFields1061]){
   if(Object.hasOwn(current.campaign,field))next.campaign[field]=clone3301(current.campaign[field]);
   else delete next.campaign[field];
  }
  masterworksRemembrance1061.preserve(current,next);
 }else{
  delete next.campaign[masterworksRecon1061.key];
  delete next.campaign[masterworksPreparation1061.runeChapelAccessKey];
 }
 questTransition33626.sealStartingItems(next,current);
 preservePartyResources1058(current,next);
 firstVisit1061.preserve(current,next);
 C1058.preserveLostChild(current,next);
 encounterEffects1070.preserveForestShrine(current,next);
 statusRules33627.woundPreserve(current,next);
 statusRules33627.preserveHollowPressure(current,next,{phaseResult,freshAttempt});
 statusRules33627.preservePerfectForm(current,next);
 worldTreeBow1061.preserve(current,next);
 healingSummons33627.preserveCanonical(current,next,{phaseResult,spiritWolf});
 healingSummons33627.preservePerfectFinale(current,next,{freshAttempt});
 healingSummons33627.preserveRallyingPresence(current,next,{freshAttempt});
 healingSummons33627.preserveDivineResolve(current,next,{freshAttempt});
 preserveDivineResolveEnemyScopes1061(current,next,freshAttempt);
 battlefield1071.preserveStand(current,next);battlefield1071.preserveTotems(current,next);if(phaseResult)battlefield1071.adoptPhaseBones(current,next);else battlefield1071.preserveBones(current,next);
 battlefield1071.preserveHoldLine(current,next,{freshAttempt});
 if(!phaseResult&&!freshAttempt)enemyWorld1074.preserve(current,next);
 const sameApprenticeScope=!freshAttempt&&enemyWorld1074.scope(current)===enemyWorld1074.scope(next);
 for(const hero of ['Malachar','Veyra']){
  const before=statusRules33627.body(current,hero),after=statusRules33627.body(next,hero),field=apprenticeStaff1061.field;
  if(!after)continue;
  if(sameApprenticeScope&&before?.[field])after[field]=before[field];
  else delete after[field];
 }
 // Quest receipts/epochs are server-owned even when an ordinary rules worker
 // returns a snapshot that predates this metadata. Never disable replay guards.
 if(current.questTransitionAuthority33626)next.questTransitionAuthority33626=clone3301(current.questTransitionAuthority33626);else delete next.questTransitionAuthority33626;
 enemyWorld1074.q024Preserve(current,next,{phaseResult,freshAttempt});
 enemyWorld1074.q072Preserve(current,next,{phaseResult,freshAttempt});
 tooAngryToFall1061.preserve(current,next,{freshAttempt});
 garrukStatusReaction1061.preserve(current,next,{freshAttempt});
 garrukRageBeyondDeath1061.preserve(freshAttempt?null:current,next);
 knightsLongsword1061.preserve(freshAttempt?null:current,next);
 // Only an authenticated board reset can refresh the Scenario’s one use.
 mechanics33621.preserveSaintIcon(current,next,{freshAttempt});
 heroAttackValue1074.preserveDeepQuiver(current,next,{freshAttempt,phaseResult});
 heroAttackValue1074.preserveExplosiveCrossbow(current,next);
 heroAttackValue1074.preserveArcaneBallista(current,next);
 perfectRiposte1061.preserve(current,next);
 legendaryBastion1061.preserve(current,next,{freshAttempt});
 nightSovereign1061.preserve(current,next,{freshAttempt});
 maulOfTheMountain1061.preserve(current,next);
 tridentOfTheTides1061.preserve(freshAttempt?null:current,next);
 healingSummons33627.preserveRowanQuarry(current,next,{freshAttempt});
 garrukTitan1061.preserve(current,next,{freshAttempt});
 garrukFury1061.preserve(current,next,{freshAttempt});
 garrukRampage1061.preserve(current,next,{freshAttempt});
 drivingAssault1061.preserve(current,next,{freshAttempt});
 rowanOneShot1061.preserve(current,next,{freshAttempt});
 lucienStorm1061.preserve(current,next,{freshAttempt});
 kaelBeyond1061.preserve(current,next,{freshAttempt});
 noWitnesses1061.preserve(current,next,{freshAttempt});
 kaelSequence1061.preserve(current,next,{freshAttempt});
 mechanics33621.preserveWorldTreeHeart(current,next,{freshAttempt});
 enemyWorld1074.preserveStormwoven(current,next,{freshAttempt});
 enemyWorld1074.preserveTrailwise(current,next,{phaseResult,freshAttempt});
 enemyWorld1074.preserveTrophyHunter(current,next,{freshAttempt});
 enemyWorld1074.preserveDragonfire(current,next,{freshAttempt});
 enemyWorld1074.preserveSteelWarhammer(current,next,{freshAttempt});
 enemyWorld1074.preserveSteelBattleAxe(current,next,{freshAttempt});
 enemyWorld1074.preserveDragonsteel(current,next,{freshAttempt});
 enemyWorld1074.preservePreciseStrike(current,next,{freshAttempt});
 enemyWorld1074.preserveSteelLongswordRiposte(current,next,{freshAttempt});
 enemyWorld1074.preserveDuelistRapierRiposte(current,next,{freshAttempt});
 statusRules33627.preserveArmorDefense1061(current,next,{phaseResult,freshAttempt});
 if(!freshAttempt&&current.reinforcedVolatile1061?.activation===enemyGrantActivation1074(next,'Malachar'))
  next.reinforcedVolatile1061=clone3301(current.reinforcedVolatile1061);
 else delete next.reinforcedVolatile1061;
 if(!freshAttempt&&current.reinforcedOverloadAttack1061?.activation===enemyGrantActivation1074(next,'Malachar'))
  next.reinforcedOverloadAttack1061=clone3301(current.reinforcedOverloadAttack1061);
 else delete next.reinforcedOverloadAttack1061;
 goblinSignal1061.preserve(current,next,freshAttempt);
 firstVisitCache1061.preserve(current,next,freshAttempt);
 q002Strongbox1061.preserve(current,next,freshAttempt);
 captainsOrders1061.preserve(current,next,{freshAttempt,phaseResult});
 owlbearHunt1061.preserve(current,next,{freshAttempt,phaseResult});
 owlbearFletching1061.preserve(current,next,{freshAttempt});
 goblinbaneOil1061.preserve(current,next,{freshAttempt});
 wargHunterSalve1061.preserve(current,next,{freshAttempt,phaseResult});
 bearHidePadding1061.preserve(current,next,{freshAttempt,phaseResult});
 wargHunterSalve1061.preserveStock(current,next);
 locationQuest33627.preserveQ002Manifest(current,next,{freshAttempt});
 q012Banner1061.preserve(current,next,{freshAttempt,phaseResult});
 statusRules33627.preserveSmoke(freshAttempt?null:current,next);
 lightingLoot1061.preserve(freshAttempt?null:current,next);
 whetstone1061.preserve(freshAttempt?null:current,next);
 if(current.worldEventAuthority33627)next.worldEventAuthority33627=clone3301(current.worldEventAuthority33627);else delete next.worldEventAuthority33627;
 if(!questOpening){
  questTransition33626.preserveAscendanceTokens(current,next);
  if(current.relicShardQuest33612)next.relicShardQuest33612=clone3301(current.relicShardQuest33612);else delete next.relicShardQuest33612;
 }
 for(const field of ['downtimeActivityToken3252','downtimeActivities3252','researchPrep3252']){
  if(Object.prototype.hasOwnProperty.call(current.campaign||{},field))next.campaign[field]=clone3301(current.campaign[field]);else delete next.campaign[field];
 }
 if(current.campaign?.downtime===true){
  // Closing Downtime awards each used Profession one Mastery, exactly as the
  // authored start-Quest wrapper does. Recompute from the canonical craft flags.
  const leaving=next.campaign.downtime!==true;
  next.campaign.professionMastery3280=clone3301(current.campaign.professionMastery3280||{});
  next.campaign.professionCraftedThisDowntime3280=leaving?{}:clone3301(current.campaign.professionCraftedThisDowntime3280||{});
  if(leaving)for(const [profession,used]of Object.entries(current.campaign.professionCraftedThisDowntime3280||{}))if(used)next.campaign.professionMastery3280[profession]=Number(next.campaign.professionMastery3280[profession]||0)+1;
  if(current.campaign.repPerks3360)next.campaign.repPerks3360=clone3301(current.campaign.repPerks3360);
  if(current.craftedSpecials)next.craftedSpecials=clone3301(current.craftedSpecials);
 }
 preserveNamedCraftRecords1061(current,next);
 // Command receipts survive process restarts and cannot be erased by an old client.
 if(current.downtimeAuthority33622)next.downtimeAuthority33622=clone3301(current.downtimeAuthority33622);else delete next.downtimeAuthority33622;
 // Other Reputation counters can be consumed by authored worker effects, but
 // an opening-blessing receipt cannot be cleared by a later compatibility patch.
 for(const [quest,perks]of Object.entries(current.campaign?.repPerks3360?.quest||{}))if(perks?.startPerks3360){
  if(!next.campaign.repPerks3360||typeof next.campaign.repPerks3360!=='object'||Array.isArray(next.campaign.repPerks3360))next.campaign.repPerks3360={quest:{},event:{},downtime:{}};
  if(!next.campaign.repPerks3360.quest||typeof next.campaign.repPerks3360.quest!=='object'||Array.isArray(next.campaign.repPerks3360.quest))next.campaign.repPerks3360.quest={};
  next.campaign.repPerks3360.quest[quest]={...(next.campaign.repPerks3360.quest[quest]||{}),startPerks3360:true};
 }
 return incoming;
}
function rememberDowntime33622(g,id,receipt){
 const store=g.downtimeAuthority33622||(g.downtimeAuthority33622={version:'3.36.22',commands:{}});
 store.commands=store.commands||{};store.commands[id]=receipt;
 const ids=Object.keys(store.commands);for(const expired of ids.slice(0,Math.max(0,ids.length-200)))delete store.commands[expired];
}

// ===== 3.31.1 ROOM-AUTHORITATIVE ENEMY/WORLD PHASE TRANSACTIONS =====
const ROOM_PHASE_VERSION_3311='3.31.1';
function ensurePhaseStore3311(r){if(!Number.isInteger(r.phaseSeq3311))r.phaseSeq3311=0;const saved=Number(r.latestState?.phaseAuthority3311?.seq??r.latestState?.game?.phaseAuthority3311?.seq??0);if(Number.isInteger(saved)&&saved>Number(r.phaseSeq3311||0))r.phaseSeq3311=saved}
function phasePublic3311(r){ensurePhaseStore3311(r);return {version:ROOM_PHASE_VERSION_3311,seq:Number(r.phaseSeq3311||0),round:Number(r.turnAuthority3300?.round||gameFromRoom3300(r)?.round||1),phase:String(r.turnAuthority3300?.phase||gameFromRoom3300(r)?.phase||'Hero Phase'),resolving:!!r.turnAuthority3300?.resolving,resolverRole:r.turnAuthority3300?.resolverRole||null}}
function broadcastPhase3311(r,rn,extra={}){for(const peer of r.clients)send(peer,{type:'PHASE_STATE',room:rn,from:'SERVER',data:{...phasePublic3311(r),...extra}})}
function validateRoundResult3311(r,state,t,failedReset){const g=state?.game,old=gameFromRoom3300(r);if(!g||!old)return 'Missing round result.';const before=party3300(old).slice().sort().join('|'),after=party3300(g).slice().sort().join('|');if(before!==after)return 'Round resolution cannot change the party roster.';if(!failedReset&&Number(g.round||0)>Number(t.round||0)+1)return 'Round resolution skipped more than one round.';if(!failedReset&&Number(g.round||0)<Number(t.round||0))return 'Round resolution regressed the round.';return null}


// ===== 3.32.0 SERVER-OWNED PHASE JOB =====
// The room now owns the phase transaction identity and all random entropy used during
// Enemy / World / End resolution. The designated browser is a rules worker for authored
// reaction/UI code only; it cannot start a phase, choose a seed, or commit outside this job.
const ROOM_PHASE_JOB_VERSION_3320='3.32.0';
function phaseSummary3320(g){
 if(!g)return null;
 const heroes={};for(const h of party3300(g)){const st=heroState3300(g,h);heroes[h]={hp:Number(st?.hp||0),actions:Number(st?.actions||0),x:Number(st?.x??((h==='Aldric'?g.hero?.x:0)||0)),y:Number(st?.y??((h==='Aldric'?g.hero?.y:0)||0))}}
 const enemies=[];for(const [pos,t] of Object.entries(g.tiles||{}))for(const e of (t.enemies||[]))if(Number(e?.hp||0)>0)enemies.push({id:String(e.roomEnemyId3301||e.uid||e.id||e.name||''),card:String(e.id||e.type||''),pos,hp:Number(e.hp||0),conditions:[...(e.conditions||[])].sort()});
 enemies.sort((a,b)=>String(a.id).localeCompare(String(b.id)));
 return {round:Number(g.round||1),phase:String(g.phase||'Hero Phase'),party:party3300(g),heroes,enemies,quest:String(g.campaign?.currentQuest||''),questStatus:clone3301(g.campaign?.questStatus||{}),downtime:!!g.campaign?.downtime};
}
function phaseDigest3320(g){return crypto.createHash('sha256').update(JSON.stringify(phaseSummary3320(g)||{})).digest('hex')}
function beginPhaseJob3320(r,rn,resolver,reason){
 const t=ensureTurnAuthority3300(r),g=gameFromRoom3300(r);if(!t||!g||!resolver)return null;
 const seed=crypto.randomBytes(4).readUInt32BE(0),id=crypto.randomBytes(16).toString('hex');
 const job={version:ROOM_PHASE_JOB_VERSION_3320,id,token:t.resolveToken,seed,round:Number(t.round||g.round||1),resolverRole:String(resolver.role||''),beforeDigest:phaseDigest3320(g),before:phaseSummary3320(g),reason:String(reason||'round-complete'),createdAt:Date.now()};
 r.phaseTxn3320=job;return job;
}
function phaseJobPublic3320(r){const j=r.phaseTxn3320;if(!j)return null;return {version:j.version,id:j.id,round:j.round,resolverRole:j.resolverRole,beforeDigest:j.beforeDigest,createdAt:j.createdAt}}
function validatePhaseJobResult3320(r,m,state){
 const j=r.phaseTxn3320;if(!j)return 'No server phase job is active.';
 if(String(m.data?.phaseTxnId||'')!==String(j.id))return 'Phase job identity does not match the room.';
 if(String(m.data?.beforeDigest||'')!==String(j.beforeDigest))return 'Resolver did not execute from the authoritative pre-phase state.';
 const after=phaseSummary3320(state?.game);if(!after)return 'Missing phase result summary.';
 if(after.party.slice().sort().join('|')!==j.before.party.slice().sort().join('|'))return 'Phase job cannot change the party roster.';
 return null;
}

// ===== 3.32.1 CAMPAIGN SAVE / REJOIN AUTHORITY =====
const CAMPAIGN_AUTH_VERSION_3321='3.32.1';
function hashRejoin3321(token){return crypto.createHash('sha256').update(String(token||'')).digest('hex')}
function restoreClaims3321(r){
 const saved=r.latestState?.campaignAuthority3321?.claims||r.latestState?.game?.campaignAuthority3321?.claims||{};
 if(!r.rejoinClaims3321||!Object.keys(r.rejoinClaims3321).length)r.rejoinClaims3321={...saved};
 return r.rejoinClaims3321;
}
function syncCampaignAuthority3321(r,rn,state=r.latestState){
 if(!state||typeof state!=='object')return null;restoreClaims3321(r);const g=state.game||{};
 const meta={version:CAMPAIGN_AUTH_VERSION_3321,room:safeRoomName(rn),roster:party3300(g),quest:String(g.campaign?.currentQuest||''),campaignDay:Number(g.campaign?.day||g.campaign?.campaignDay||0),downtime:!!g.campaign?.downtime,claims:{...(r.rejoinClaims3321||{})},updatedAt:new Date().toISOString()};
 state.campaignAuthority3321=meta;if(state.game)state.game.campaignAuthority3321={...meta};return meta;
}
function authorizeHeroRejoin3321(r,rn,hero,token,{fresh=false}={}){
 if(fresh)r.rejoinClaims3321={};else restoreClaims3321(r);
 const claims=r.rejoinClaims3321||(r.rejoinClaims3321={}),existing=claims[hero];
 if(existing&&!fresh&&token&&hashRejoin3321(token)===String(existing.hash||''))return {ok:true,token,existing:true};
 // A disconnected Hero can always be reclaimed with the room code. If browser storage was
 // cleared or the player changed devices, rotate the credential instead of permanently
 // locking that campaign Hero out. Live duplicate control is rejected separately above.
 const issued=crypto.randomBytes(32).toString('hex');claims[hero]={hash:hashRejoin3321(issued),claimedAt:existing?.claimedAt||new Date().toISOString(),rotatedAt:existing&&!fresh?new Date().toISOString():null};return {ok:true,token:issued,existing:!!existing,recovered:!!existing&&!fresh};
}
function sendRejoinCredential3321(ws,r,rn,token){if(!token)return;send(ws,{type:'REJOIN_CREDENTIAL',room:rn,from:'SERVER',data:{version:CAMPAIGN_AUTH_VERSION_3321,hero:ws.role,token}});syncCampaignAuthority3321(r,rn,r.latestState)}

// ===== 3.32.2 LEGACY WRITE-PATH RETIREMENT =====
const LEGACY_PATCH_VERSION_3322='3.32.2';
// Finish the last paid Q002 Wagon movement before auto-pass can release
// ownership. Reuse the established quest reward transaction and history.
function settleQ002WagonVictory1080(trial,hero){
 const c=trial.campaign;
 if(!locationQuest33627.q002Active(trial)||!locationQuest33627.q002Victory(trial))return {changed:false};
 const outcome=clone3301(trial),nc=outcome.campaign,day=Number(c.day||1),finalDay=c.activeEvent==='WE001'&&day>=5;
 nc.q002.resolved=true;nc.q002RewardClaimed=true;nc.questStatus??={};nc.questStatus.Q002='Completed';
 nc.lastQuestOutcome={quest:'Q002',outcome:'Completed',day};
 nc.history??=[];nc.history.push({event:c.activeEvent,quest:'Q002',outcome:'Completed',day,at:new Date().toISOString(),heroes32548:party3300(trial),kills32548:Object.fromEntries(party3300(trial).map(h=>[h,Number(trial.heroKills3259?.[h]||0)]))});
 nc.day=finalDay?day:day+1;nc.downtime=finalDay;
 nc.afterQuestExplore32920={active:!finalDay,quest:'Q002',startedRound:Number(trial.round||1),legacy:false};
 nc.afterQuestExploreDismissed32920={...(nc.afterQuestExploreDismissed32920||{}),Q002:finalDay};
 const reward=questRewards33622.awardTransition(trial,outcome,{actor:hero,turnHero:hero});
 if(reward.error||!reward.changed)return {error:reward.error||'Quest reward settlement requires a new receipt.'};
 questRewards33622.preserve(trial,outcome);
 if(trial.campaign.factionReputation3342)nc.factionReputation3342=clone3301(trial.campaign.factionReputation3342);
 nc.effects??=[];if(!nc.effects.includes('Q002: gain 1 Supply for the next quest.'))nc.effects.push('Q002: gain 1 Supply for the next quest.');
 trial.campaign=nc;
 const supply=partyResources1058.award(trial,'supply',1,'quest-reward','Q002');
 (trial.adventureLog??=[]).unshift('Q002 COMPLETE — both Wagons rescued with at least 4 total Supply. Quest rewards recorded by the room.'+(finalDay?' Campaign Day limit reached.':' Continue exploring or proceed to Downtime.'));
 return {changed:true,receipt:reward.receipt,supply:supply.granted||0};
}
function commitCompatibilityPatch3322(r,rn,ws,base,proposed){
 if(r.turnAuthority3300?.resolving)return {ok:false,reason:'Room is resolving a server phase job.'};
 if(r.latestState&&(!Number.isInteger(base)||base!==r.revision))return {ok:false,reason:'stale',state:r.latestState};
 if(!proposed?.game||typeof proposed.game!=='object')return {ok:false,reason:'Missing game patch.'};
 const priorCampaign=gameFromRoom3300(r)?.campaign,proposedCampaign=proposed.game.campaign;
 if(priorCampaign?.currentQuest==='Q024'&&priorCampaign.questStatus?.Q024!=='Completed'&&
    (proposedCampaign?.questStatus?.Q024==='Completed'||proposedCampaign?.lastQuestOutcome?.quest==='Q024'&&proposedCampaign.lastQuestOutcome.outcome==='Completed'))
  return {ok:false,reason:'The room records the Crown choice and Warden’s Signet after confirming the Crown Wards and Veiled Sovereign defeat.'};

 if(priorCampaign?.afterQuestExplore32920?.active===true&&proposedCampaign?.downtime===true&&
    (firstVisitCache1061.waiting(gameFromRoom3300(r))||Object.values(r.explorePending3305||{}).some(p=>firstVisitCache1061.identify(gameFromRoom3300(r),p)))){
  return {ok:false,reason:'Finish the pending First Visit Encounter before proceeding to Downtime.'};
 }
 if(priorCampaign?.currentQuest==='Q013'&&priorCampaign.questStatus?.Q013!=='Completed'&&
    (proposedCampaign?.questStatus?.Q013==='Completed'||proposedCampaign?.lastQuestOutcome?.quest==='Q013'&&proposedCampaign.lastQuestOutcome.outcome==='Completed')){
  return {ok:false,reason:'The room confirms the paid Caravan rescues and its Veiled Agent defeat.'};
 }
 if(priorCampaign?.currentQuest==='Q005'&&priorCampaign.questStatus?.Q005!=='Completed'&&
    (proposedCampaign?.questStatus?.Q005==='Completed'||proposedCampaign?.lastQuestOutcome?.quest==='Q005'&&proposedCampaign.lastQuestOutcome.outcome==='Completed')){
  return {ok:false,reason:'Destroy the Supply Crates and defeat the War Chief through room actions.'};
 }
 if((String(proposed.game.campaign?.currentQuest||'')!==String(gameFromRoom3300(r)?.campaign?.currentQuest||'')||String(proposed.game.campaign?.activeEvent||'')!==String(gameFromRoom3300(r)?.campaign?.activeEvent||''))&&!questRewards33622.completion(gameFromRoom3300(r),proposed.game,{actor:ws.role,turnHero:r.turnAuthority3300?.turnHero}).quest)return {ok:false,reason:'Starting another Quest requires an atomic Quest transition; World Event advancement requires its own atomic campaign transaction. Refresh this client.'};
 const beforeParty=party3300(gameFromRoom3300(r)).slice().sort().join('|'),incomingParty=party3300(proposed.game).slice().sort().join('|');
 if(beforeParty&&incomingParty&&beforeParty!==incomingParty)return {ok:false,reason:'Compatibility patches cannot change the party roster.'};
 const finaleOutcomeError=questTransition33626.validateGoblinUprisingDefeat(gameFromRoom3300(r),proposed.game)||
  questTransition33626.validateDrownedTideOutcome(gameFromRoom3300(r),proposed.game)||
  questTransition33626.validateFallenSunOutcome(gameFromRoom3300(r),proposed.game);
 if(finaleOutcomeError)return {ok:false,reason:finaleOutcomeError};
 masterwork1066.preserve(gameFromRoom3300(r),proposed.game);
 locationQuest33627.preserveQ001Objectives(gameFromRoom3300(r),proposed.game);
 hotfix1067.preserveCaravan(gameFromRoom3300(r),proposed.game);
 locationQuest33627.preserveQ002Wagons(gameFromRoom3300(r),proposed.game);
 const currentQ002=gameFromRoom3300(r);
 const previousCampaign=currentQ002?.campaign;
 if(masterworksDowntimeCapability1061.enabled(currentQ002)&&previousCampaign.downtime===true){
  const incoming=proposed.game.campaign;
  if(incoming?.downtime!==true||incoming.day!==previousCampaign.day||
     !isDeepStrictEqual(incoming.lastQuestOutcome,previousCampaign.lastQuestOutcome)||
     !isDeepStrictEqual(incoming.history,previousCampaign.history))return {ok:false,reason:'Downtime changes cannot alter the previous Quest attempt.'};
 }
 if(locationQuest33627.q002Active(currentQ002)&&proposed.game.campaign?.lastQuestOutcome?.quest==='Q002'&&proposed.game.campaign.lastQuestOutcome.outcome==='Completed'&&!locationQuest33627.q002Victory(currentQ002))return {ok:false,reason:'Rescue both Wagons through paid Hero Actions before completing Q002.'};
 locationQuest33627.preserveQ001WorldPhase(gameFromRoom3300(r),proposed.game);
 q001Victory1079.preserve(gameFromRoom3300(r),proposed.game);
 const q012Error=q012Banner1061.completionError(gameFromRoom3300(r),proposed.game);
 if(q012Error)return {ok:false,reason:q012Error};
 const bannerCompletion=priorCampaign?.currentQuest==='Q012'&&proposedCampaign?.lastQuestOutcome?.quest==='Q012'&&
  proposedCampaign.lastQuestOutcome.outcome==='Completed';
 const sampleCompletion=priorCampaign?.currentQuest==='Q039'&&proposedCampaign?.lastQuestOutcome?.quest==='Q039'&&
  proposedCampaign.lastQuestOutcome.outcome==='Completed';
 const bellbreakerCompletion=priorCampaign?.currentQuest==='Q051'&&proposedCampaign?.lastQuestOutcome?.quest==='Q051'&&
  proposedCampaign.lastQuestOutcome.outcome==='Completed';
 const crownshardCompletion=priorCampaign?.currentQuest==='Q063'&&proposedCampaign?.lastQuestOutcome?.quest==='Q063'&&
  proposedCampaign.lastQuestOutcome.outcome==='Completed';
 const witnessCompletion=priorCampaign?.currentQuest==='Q015'&&proposedCampaign?.lastQuestOutcome?.quest==='Q015'&&
  proposedCampaign.lastQuestOutcome.outcome==='Completed';
 if(priorCampaign?.questStatus?.Q015!=='Completed'&&proposedCampaign?.questStatus?.Q015==='Completed'&&!witnessCompletion)
  return {ok:false,reason:'Witness Testimony requires the completed Q015 escort.'};
 const ghostFleetCompletion=priorCampaign?.currentQuest==='Q053'&&proposedCampaign?.lastQuestOutcome?.quest==='Q053'&&
  proposedCampaign.lastQuestOutcome.outcome==='Completed';
 const covenantCompletion=priorCampaign?.currentQuest==='Q065'&&proposedCampaign?.lastQuestOutcome?.quest==='Q065'&&
  proposedCampaign.lastQuestOutcome.outcome==='Completed';
 const dawnCompletion=priorCampaign?.currentQuest==='Q068'&&proposedCampaign?.lastQuestOutcome?.quest==='Q068'&&
  proposedCampaign.lastQuestOutcome.outcome==='Completed';
 const questRewardBaseline=dawnCompletion||bannerCompletion||sampleCompletion||witnessCompletion||crownshardCompletion||bellbreakerCompletion||ghostFleetCompletion||covenantCompletion?{...scoutRoomBaseline1061(r),legacyPatchSeq3322:r.legacyPatchSeq3322}:null;
 const reward=questRewards33622.awardTransition(gameFromRoom3300(r),proposed.game,{actor:ws.role,turnHero:r.turnAuthority3300?.turnHero});
 if(reward.error)return {ok:false,reason:reward.error};
 questRewards33622.preserve(gameFromRoom3300(r),proposed.game);
 if(reward.changed){ensureResourceStore3310(r);r.resourceSeq3310++;r.latestState.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};r.latestState.game.resourceAuthority3310={...r.latestState.resourceAuthority3310};debugEvent('ROOM_QUEST_REWARD_33622',{room:rn,receipt:reward.receipt})}
 const merged=preserveSnares33622(r,mergeCanonicalDowntime33622(r,mergeCanonicalEnemies3301(r,mergeCanonicalHeroes3303(r,mergeCanonicalExploration3305(r,mergeCanonicalResources3310(r,preserveServerTurnFields3300(r,proposed)))))));
 const nextCampaign=merged.game.campaign;
 if(masterworksDowntimeCapability1061.enabled(currentQ002)&&!previousCampaign.downtime&&nextCampaign?.downtime===true){
  const closedVictory=previousCampaign.afterQuestExplore32920?.active===true&&nextCampaign.afterQuestExplore32920?.active!==true&&
   previousCampaign.lastQuestOutcome?.outcome==='Completed'&&isDeepStrictEqual(previousCampaign.lastQuestOutcome,nextCampaign.lastQuestOutcome)&&
   isDeepStrictEqual(previousCampaign.history,nextCampaign.history)&&!terminalPromptPending1061(r);
  if(!closedVictory&&!reward.changed)return {ok:false,reason:'Finish your current Quest and outstanding prompts before proceeding to Downtime.'};
  const deaths=questTransition33626.settlePermanentDeaths(merged.game);
  if(deaths.error)return {ok:false,reason:deaths.error};
  if(deaths.changed){
   ensureResourceStore3310(r);r.resourceSeq3310++;
   merged.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};
   merged.game.resourceAuthority3310={...merged.resourceAuthority3310};
  }
 }
 r.latestState=merged;
 r.latestState.adventureStarted32723=!!r.adventureStarted;
 r.latestState.heroOwners32724={...(r.heroOwners32724||{})};if(r.latestState.game)r.latestState.game.heroOwners32724={...(r.heroOwners32724||{})};
 r.legacyPatchSeq3322=Number(r.legacyPatchSeq3322||0)+1;r.latestState.legacyPatchAuthority3322={version:LEGACY_PATCH_VERSION_3322,seq:r.legacyPatchSeq3322};if(r.latestState.game)r.latestState.game.legacyPatchAuthority3322={version:LEGACY_PATCH_VERSION_3322,seq:r.legacyPatchSeq3322};
 r.revision=(r.revision||0)+1;
 if(!saveRoomState(rn,r.latestState)&&questRewardBaseline){Object.assign(r,questRewardBaseline);return {ok:false,reason:(dawnCompletion?'Q068':covenantCompletion?'Q065':ghostFleetCompletion?'Q053':bellbreakerCompletion?'Q051':crownshardCompletion?'Q063':witnessCompletion?'Q015':sampleCompletion?'Q039':'Q012')+' victory could not be saved. Retry with the current room state.'};}
 return {ok:true,state:r.latestState};
}

// A next-Quest setup replaces every room ledger together. Ordinary compatibility
// patches intentionally keep their old domain-preserving behavior within a Quest.
function questTransitionSnapshots33626(r){
 return {state:r.latestState,turn:turnPublic3300(r),heroState:heroPublic3303(r),combat:combatPublic3301(r),exploration:explorationPublic3305(r),resource:resourcePublic3310(r),phase:phasePublic3311(r)};
}
function questEpoch33626(r){return Number(gameFromRoom3300(r)?.questTransitionAuthority33626?.epoch||0)}
function applyReconnaissance1061(before,next){
 const reserved=masterworksRecon1061.publicState(before);
 if(!reserved||reserved.quest!==next.campaign.currentQuest){
  delete next.campaign[masterworksRecon1061.key];
  return {consumed:false};
 }
 const {privateSetup}=before.campaign[masterworksRecon1061.key];
 if(!privateSetup)return {error:'The room has no verified Reconnaissance setup.'};
 const authority=masterworksReconSetup1061.build(before,reserved.quest,privateSetup);
 if(authority.error)return authority;
 if(!masterworksReconSetup1061.samePool(reserved.quest,next.pool.map(tile=>tile.id)))return {error:'The submitted Quest does not use its authored Location Pool.'};
 if(reserved.quest!=='Q001')next.tiles=authority.setup.tiles;
 if(reserved.quest==='Q001'||reserved.quest==='Q005')next.explorationDiscard3304=[];
 if(reserved.quest==='Q005')next.campaign.genericQuest=authority.setup.campaign.genericQuest;
 next.pool=authority.setup.pool;
 return masterworksRecon1061.consume(before,next,authority);
}
function commitReconnaissance1061(r,rn,ws,cmd){
 const current=gameFromRoom3300(r),hero=String(ws.role||'');
 if(!current||!r.clients.has(ws)||!r.adventureStarted||!masterworksDowntimeCapability1061.enabled(current)||!party3300(current).includes(hero)||
    current.campaign.downtime!==true||r.phaseTxn3320||ensureTurnAuthority3300(r)?.resolving)return {error:'Reconnaissance requires an eligible Hero during Campaign Downtime.'};
 if(typeof cmd.id!=='string'||!cmd.id||cmd.id.length>200||cmd.questEpoch33626!==questEpoch33626(r))return {error:'The Quest changed. Refresh the current Downtime.'};
 if(!['INSPECT','CHOOSE'].includes(cmd.op))return {error:'Choose an authorized Reconnaissance operation.'};
 if(cmd.op==='INSPECT'&&typeof cmd.quest!=='string')return {error:'Choose the next Quest to inspect.'};

 const prior=masterworksRecon1061.publicState(current),next=clone3301(current);
 const priorRecord=prior&&current.campaign[masterworksRecon1061.key];
 if(priorRecord&&(priorRecord.hero!==hero||priorRecord.ownerClaim!==hashRejoin3321(ws.rejoinToken3321)))return {error:'No current Reconnaissance offer belongs to this Hero.'};
 let result;
 if(cmd.op==='INSPECT'){
  if(prior&&prior.quest!==cmd.quest)return {error:'Reconnaissance is already reserved for a different Quest.'};
  const saved=prior?current.campaign[masterworksRecon1061.key].privateSetup:undefined;
  if(prior&&!saved)return {error:'The room has no verified Reconnaissance setup.'};
  const authority=masterworksReconSetup1061.build(current,cmd.quest,saved);
  if(authority.error)return authority;
  result=masterworksRecon1061.inspect(next,hero,{token:cmd.token,quest:cmd.quest},authority);
  if(!result.error&&!prior)Object.assign(next.campaign[masterworksRecon1061.key],{
   privateSetup:authority.privateSetup,ownerClaim:hashRejoin3321(ws.rejoinToken3321),
  });
 }else result=masterworksRecon1061.choose(next,hero,{token:cmd.token,order:cmd.order});
 if(result.error)return result;
 const changed=cmd.op==='INSPECT'?!prior:!result.duplicate;
 if(changed){
  const previousState=r.latestState,revision=r.revision;
  r.latestState={...previousState,game:next};r.revision++;
  saveRoomState(rn,r.latestState);
  if(persistenceEnabled){
   let stored;
   try{stored=JSON.parse(fs.readFileSync(roomFile(rn),'utf8')).state?.game?.campaign?.[masterworksRecon1061.key]}catch(_){}
   if(!isDeepStrictEqual(stored,next.campaign[masterworksRecon1061.key])){
    r.latestState=previousState;r.revision=revision;
    return {error:'Reconnaissance could not be saved. Try again.'};
   }
  }
 }
 return {result,changed};
}
function terminalPromptPending1061(r,state=r.latestState){
 const g=state?.game,p=state?.pending;
 return !!(p?.pLoc||p?.pSearch||p?.pEnc||resourceRollPending1058(g)||C1058.pending(g)||
  automaticCountermeasure1061.pendingForced(g)||
  scoutCompass1061.deckPending(g)||
  Object.values(r.explorePending3305||{}).some(Boolean)||party3300(g).some(h=>explorationRelics1061.offer(g,h)||firstVisit1061.blocking(g,h)||healingSummons33627.hasPending(g,h)||
   g.mechanics33621?.heroes?.[h]?.rapidPendingId||g.mechanics33621?.heroes?.[h]?.combatPending));
}
function closedDefeatedAftermath1061(r,before,state,round){
 const a=before?.campaign,g=state?.game,b=g?.campaign,quest=a?.currentQuest;
 const roster=party3300(g),result=a?.lastQuestOutcome;
 return masterworksDowntimeCapability1061.enabled(before)&&a.downtime!==true&&a.afterQuestExplore32920?.active===true&&
  a.afterQuestExplore32920.quest===quest&&a.questStatus?.[quest]==='Completed'&&result?.outcome==='Completed'&&result.quest===quest&&
  b?.downtime===true&&b.currentQuest===quest&&b.activeEvent===a.activeEvent&&b.instanceId32537===a.instanceId32537&&b.day===a.day&&
  b.afterQuestExplore32920?.active===false&&b.afterQuestExplore32920.quest===quest&&b.afterQuestExploreDismissed32920?.[quest]===true&&
  isDeepStrictEqual(a.lastQuestOutcome,b.lastQuestOutcome)&&isDeepStrictEqual(a.questStatus,b.questStatus)&&isDeepStrictEqual(a.history,b.history)&&
  g.phase==='End Phase'&&g.round===round&&roster.length>0&&roster.every(h=>heroState3300(g,h)?.hp===0&&
   ['Downed','Lost'].includes(b.heroFates?.[h]?.status))&&!terminalPromptPending1061(r,state);
}
function commitQuestRetreat1061(r,rn,ws,cmd){
 const g=gameFromRoom3300(r),c=g?.campaign,actor=String(ws.role||'');
 const keys=['id','baseRevision','campaignId','event','quest','day','questEpoch33626'];
 if(!cmd||typeof cmd.id!=='string'||!cmd.id||cmd.id.length>200||Object.keys(cmd).some(key=>!keys.includes(key)))return {error:'Send only the current Quest identity to request Retreat.'};
 if(!r.adventureStarted||!masterworksDowntimeCapability1061.enabled(g)||!party3300(g).includes(actor)||heroHpRead3303(g,actor)<=0)return {error:'A living Hero in a Masterworks room must request Retreat.'};
 const event=worldEventChain33627.event(c.activeEvent),quest=c.currentQuest,day=c.day;
 const spec=event?.quests.find(row=>row.id===quest);
 if(!spec||!Number.isSafeInteger(day)||day<1||!c.instanceId32537||cmd.campaignId!==c.instanceId32537||
  cmd.event!==event.id||cmd.quest!==quest||cmd.day!==day||cmd.questEpoch33626!==questEpoch33626(r)||cmd.baseRevision!==r.revision)return {error:'The Quest changed. Refresh the room before retreating.'};
 const t=ensureTurnAuthority3300(r);
 if(c.downtime===true||c.afterQuestExplore32920?.active===true||!questTransition33626.available(g,quest))return {error:'Retreat requires a current active Quest attempt.'};
 if(event.id==='WE004'||/final/i.test(spec.type))return {error:'Retreat is unavailable in this Quest.'};
 if(preparedAmbush1061.blocked(g))return {error:preparedAmbush1061.error};
 ensureExploreStore3305(r);
 if(!t||t.phase!=='Hero Phase'||t.resolving||r.phaseTxn3320||r.enemyActivation1074||canonicalChoicePending1074(r)||
  pendingEnemyActivation1074(g)||terminalPromptPending1061(r))return {error:'Finish the current phase and outstanding prompts before retreating.'};

 const state=clone3301(r.latestState),next=state.game,nc=next.campaign;
 const outcome={quest,outcome:'Retreated',day};
 const historyRow={event:event.id,...outcome,at:new Date().toISOString(),heroes32548:party3300(g),
  kills32548:Object.fromEntries(party3300(g).map(h=>[h,Number(g.heroKills3259?.[h]||0)]))};
 nc.history??=[];nc.history.push(historyRow);nc.lastQuestOutcome=outcome;nc.downtime=true;
 nc.questStatus??={};nc.questStatus[quest]='Available';nc.day=event.dayLimit&&day===event.dayLimit?day:day+1;
 if(quest==='Q001')nc.q001={villagers:4,rescued:0,lost:0,fires:0,lookoutRevealed:false,captainSpawned:false,captainDefeated:false,resolved:false};
 if(quest==='Q002'){
  locationQuest33627.returnQ002Manifest(next,g);
  nc.q002={caravanRevealed:false,wagons:[],reinforcementCount:0,captainSpawned:false,captainDefeated:false,manifestClaimed:false,strongboxKeyClaimed:false,strongboxOpened:false,resolved:false};
  next.partyQuestItems=(next.partyQuestItems||[]).filter(id=>id!=='LT119');
 }
 if(quest==='Q003')nc.q003={watchtowerRevealed:false,spawned:false,beaconLit:false,emptyRounds:0,resolved:false};
 const deaths=questTransition33626.settlePermanentDeaths(next);if(deaths.error)return deaths;
 (next.adventureLog??=[]).unshift(`CAMPAIGN DAY ${day}: ${quest} attempt ended — Retreated.`);
 const baseline={latestState:r.latestState,revision:r.revision,resourceSeq3310:r.resourceSeq3310,heroSeq3303:r.heroSeq3303,goldLedger1067:r.goldLedger1067};
 ensureResourceStore3310(r);r.resourceSeq3310++;
 state.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};next.resourceAuthority3310={...state.resourceAuthority3310};
 r.latestState=state;r.revision++;saveRoomState(rn,state);
 if(persistenceEnabled){
  let saved=false;try{saved=isDeepStrictEqual(parseSavedRoom3364(roomFile(rn)).state.game.campaign.history.at(-1),historyRow)}catch(_){}
  if(!saved){Object.assign(r,baseline);return {error:'The Retreat could not be saved. The current Quest remains active.'}}
 }
 return {outcome};
}
const finaleChoiceCommands={
 Q024_VEILED_CROWN_CHOICE:{name:'Veiled Crown',reason:'veiled-crown-choice',
  receipt:questRewards33622.veiledCrownChoiceReceipt,finish:questRewards33622.finishVeiledCrown},
 Q036_MOUNTAIN_HEART_CHOICE:{name:'Mountain Heart',reason:'mountain-heart-choice',
  receipt:questRewards33622.mountainHeartChoiceReceipt,finish:questRewards33622.finishMountainHeart},
 Q048_HOLLOW_BLOOM_CHOICE:{name:'Hollow Bloom',reason:'hollow-bloom-choice',
  receipt:questRewards33622.hollowBloomChoiceReceipt,finish:questRewards33622.finishHollowBloom},
 Q060_DROWNED_TIDE_CHOICE:{name:'Leviathan Heart',reason:'drowned-tide-choice',
  receipt:questRewards33622.drownedTideChoiceReceipt,finish:questRewards33622.finishDrownedTide},
 Q072_FALLEN_CROWN_CHOICE:{name:'Fallen Crown',reason:'fallen-sun-choice',
  receipt:questRewards33622.fallenSunChoiceReceipt,finish:questRewards33622.finishFallenSun},
};
function commitFinaleChoice(r,rn,ws,cmd,finale){
 const g=gameFromRoom3300(r),c=g?.campaign,actor=String(ws.role||'');
 if(!c||!r.adventureStarted||!ws.joinReady||ws!==r.host||!party3300(g).includes(actor))return {error:`Only the room host may record the party’s ${finale.name} choice.`};
 const keys=['id','choice','baseRevision','campaignId','questEpoch33626'];
 if(!cmd||Object.keys(cmd).some(key=>!keys.includes(key))||cmd.campaignId!==String(c.instanceId32537||'')||cmd.questEpoch33626!==questEpoch33626(r))return {error:`The campaign changed. Load the current ${finale.name} decision.`};
 const choiceOptions={id:cmd.id,actor};
 if(finale.receipt(g))return finale.finish(g,cmd.choice,choiceOptions);
 if(cmd.baseRevision!==r.revision)return {error:'The room changed. Review the latest state before choosing.'};
 const turn=ensureTurnAuthority3300(r);
 if(!turn||turn.resolving||r.phaseTxn3320||r.enemyActivation1074||pendingEnemyActivation1074(g)||canonicalChoicePending1074(r)||
    Object.values(turn.pendingByHero||{}).some(Boolean)||terminalPromptPending1061(r))return {error:'Finish the current action and outstanding prompts before choosing.'};
 const result=finale.finish(g,cmd.choice,choiceOptions);
 if(result.error)return result;
 const deaths=questTransition33626.settlePermanentDeaths(result.game);if(deaths.error)return deaths;
 ensureResourceStore3310(r);
 const old={latestState:r.latestState,revision:r.revision,resourceSeq3310:r.resourceSeq3310,heroSeq3303:r.heroSeq3303,
  combatSeq3301:r.combatSeq3301,enemySeq3301:r.enemySeq3301,goldLedger1067:r.goldLedger1067,goldContext1067:r.goldContext1067};
 const state={...r.latestState,game:result.game};
 state.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:++r.resourceSeq3310};
 state.game.resourceAuthority3310={...state.resourceAuthority3310};
 r.latestState=state;r.revision++;
 if(!saveRoomState(rn,state)){
  Object.assign(r,old);
  return {error:`The ${finale.name} decision could not be saved. Choose again to complete the Quest.`};
 }
 return result;
}
function commitQuestTransition33626(r,rn,ws,cmd){
 const g=gameFromRoom3300(r),id=cmd?.id;
 if(!g||!r.adventureStarted)return {error:'Adventure is not active.'};
 if(typeof id!=='string'||!id||id.length>200||['__proto__','prototype','constructor'].includes(id))return {error:'A valid Quest transition command id is required.'};
 const prior=g.questTransitionAuthority33626?.commands?.[id];
 if(prior){if(prior.actor!==ws.role||prior.quest!==cmd.quest||prior.fromQuest!==cmd.fromQuest)return {error:'Quest transition command id belongs to another request.'};return {duplicate:true,receipt:prior}}
 if(ws!==r.host)return {error:'Only the room host may begin the next Quest.'};
 if(!party3300(g).includes(String(ws.role||'')))return {error:'Only a participating Hero may begin the next Quest.'};
 if(!Number.isSafeInteger(cmd.baseRevision)||cmd.baseRevision!==r.revision)return {error:'The room changed before Quest setup. Review the current campaign and try again.'};
 const t=ensureTurnAuthority3300(r),status=g.campaign?.questStatus?.[g.campaign?.currentQuest];
 if(t?.resolving||r.phaseTxn3320)return {error:'Wait until the current server phase job finishes before beginning a Quest.'};
 if(automaticCountermeasure1061.pendingForced(g))return {error:'Mira must answer Automatic Countermeasure before beginning a Quest.'};
 if(g.campaign?.downtime!==true&&!['Completed','Failed'].includes(status))return {error:'Finish the current Quest before beginning another Quest.'};
 if(JSON.stringify(cmd.state||{}).length>8*1024*1024)return {error:'Quest setup state is too large.'};
 if(questTransition33626.chapterContinuation(g,cmd.quest)){
  ensureExploreStore3305(r);
  if(Object.keys(r.explorePending3305||{}).length)return {error:'Resolve the current prompt before continuing.'};
 }
 const prepared=questTransition33626.validate(g,cmd.state,cmd);if(prepared.error)return prepared;
 ensureCombatStore3301(r);ensureHeroStore3303(r);ensureResourceStore3310(r);ensureExploreStore3305(r);ensurePhaseStore3311(r);
 const old={latestState:r.latestState,turnAuthority3300:r.turnAuthority3300,phaseTxn3320:r.phaseTxn3320,explorePending3305:r.explorePending3305,explorePendingHydrated3307:r.explorePendingHydrated3307,snareLocations33622:r.snareLocations33622,heroSeq3303:r.heroSeq3303,combatSeq3301:r.combatSeq3301,resourceSeq3310:r.resourceSeq3310,exploreSeq3305:r.exploreSeq3305,phaseSeq3311:r.phaseSeq3311,legacyPatchSeq3322:r.legacyPatchSeq3322,revision:r.revision};
 const setupPerks=clone3301(prepared.state.game.campaign.repPerks3360),setupWounds=clone3301(prepared.state.game.campaign.wound1062);
 const setupStash=clone3301(prepared.state.game.campaign.partyStash1061);
 const state=mergeCanonicalDowntime33622(r,prepared.state,{startingQ005:prepared.quest==='Q005',questOpening:true}),next=state.game;
 healingSummons33627.preserveRallyingPresence(null,next,{freshAttempt:true});
 healingSummons33627.preserveDivineResolve(null,next,{freshAttempt:true});
 mechanics33621.preserveSaintIcon(null,next,{freshAttempt:true});
 heroAttackValue1074.preserveDeepQuiver(null,next,{freshAttempt:true});
 heroAttackValue1074.preserveExplosiveCrossbow(g,next);
 heroAttackValue1074.preserveArcaneBallista(g,next);
 perfectRiposte1061.preserve(g,next);
 enemyWorld1074.preserveDragonfire(null,next,{freshAttempt:true});
 enemyWorld1074.preserveSteelWarhammer(null,next,{freshAttempt:true});
 enemyWorld1074.preserveSteelBattleAxe(null,next,{freshAttempt:true});
 enemyWorld1074.preserveDragonsteel(null,next,{freshAttempt:true});
 enemyWorld1074.preservePreciseStrike(null,next,{freshAttempt:true});
 enemyWorld1074.preserveSteelLongswordRiposte(null,next,{freshAttempt:true});
 enemyWorld1074.preserveDuelistRapierRiposte(null,next,{freshAttempt:true});
 nightSovereign1061.preserve(null,next,{freshAttempt:true});
 maulOfTheMountain1061.preserve(g,next);
 tridentOfTheTides1061.preserve(null,next);
 healingSummons33627.preserveRowanQuarry(null,next,{freshAttempt:true});
 garrukTitan1061.preserve(null,next,{freshAttempt:true});
 garrukRageBeyondDeath1061.preserve(null,next);
 knightsLongsword1061.preserve(null,next);
 garrukFury1061.preserve(null,next,{freshAttempt:true});
 garrukRampage1061.preserve(null,next,{freshAttempt:true});
 drivingAssault1061.preserve(null,next,{freshAttempt:true});
 rowanOneShot1061.preserve(null,next,{freshAttempt:true});
 lucienStorm1061.preserve(null,next,{freshAttempt:true});
 kaelBeyond1061.preserve(null,next,{freshAttempt:true});
 noWitnesses1061.preserve(null,next,{freshAttempt:true});
 kaelSequence1061.preserve(null,next,{freshAttempt:true});
 mechanics33621.preserveWorldTreeHeart(null,next,{freshAttempt:true});
 delete next[q012Banner1061.ledger];delete next[q012Banner1061.defeat];q012Banner1061.init(next);
 firstVisitCache1061.preserve(null,next,true);
 if(prepared.quest==='Q005'||prepared.quest==='Q010')clearFreshSabotage1061(next,g);
 const reconnaissance=applyReconnaissance1061(g,next);if(reconnaissance.error)return reconnaissance;
 if(masterworksDowntimeCapability1061.enabled(g)&&setupStash)next.campaign.partyStash1061=setupStash;
 next.campaign.repPerks3360=setupPerks;
 if(setupWounds)next.campaign.wound1062=setupWounds;else delete next.campaign.wound1062;
 statusRules33627.woundReconcile(next);
 encounterEffects1070.setupForestShrine(g,next,prepared.replacements);
 for(const field of ['campaignOwner32729','campaignOwnerName32729']){if(Object.prototype.hasOwnProperty.call(old.latestState,field))state[field]=clone3301(old.latestState[field]);else delete state[field];if(Object.prototype.hasOwnProperty.call(g,field))next[field]=clone3301(g[field]);else delete next[field]}
 next.heroOwners32724={...(r.heroOwners32724||{})};state.heroOwners32724={...(r.heroOwners32724||{})};state.adventureStarted32723=true;next.adventureStarted32723=true;
 next.mechanicsProcessed33621=clone3301(g.mechanicsProcessed33621||[]);next.extraTurns33621={used:mechanics33621.carryExtraTurnUses(g),active:{}};
 const commands=clone3301(g.questTransitionAuthority33626?.commands||{}),epoch=questEpoch33626(r)+1;
 const receipt={id,actor:String(ws.role),fromQuest:prepared.fromQuest,quest:prepared.quest,epoch,revision:r.revision+1,replacements:prepared.replacements};commands[id]=receipt;
 for(const expired of Object.keys(commands).slice(0,Math.max(0,Object.keys(commands).length-100)))delete commands[expired];
 next.questTransitionAuthority33626={version:'3.36.26',epoch,commands};
 masterwork1066.preserve(g,next,true);
 partyResources1058.beginQuest(next,epoch);C1058.setupLostChild(g,next);
 delete next.partyResourceSources1058;partyResourceSources1058.resetQuestLedger(next);partyResourceSources1058.migrate(next);C1058.setup(next);firstVisit1061.setupDeferred(g,next);firstVisit1061.seed(next);
 enemyWorld1074.q030Setup(next,{fresh:true,finalize:true});
 r.latestState=state;r.phaseTxn3320=null;r.explorePending3305={};r.explorePendingHydrated3307=true;r.snareLocations33622=null;
 // Keep replay caches and enemy ids monotonic; old command ids can never execute
 // against the fresh board, including a Round1 -> Round1 transition.
 r.heroSeq3303++;r.combatSeq3301++;r.resourceSeq3310++;r.exploreSeq3305++;r.phaseSeq3311++;r.legacyPatchSeq3322++;
 r.turnAuthority3300=buildTurnAuthority3300(r,Number(t?.seq||0)+1);r.turnAuthority3300.activationSeq=Number(t?.activationSeq||0)+1;
 for(const hero of party3300(next)){r.turnAuthority3300.actions[hero]=0;r.turnAuthority3300.started[hero]=false;r.turnAuthority3300.startSeqByHero[hero]=0;r.turnAuthority3300.passed[hero]=false;r.turnAuthority3300.pendingByHero[hero]=false;setHeroActions3300(next,hero,0)}
 r.turnAuthority3300.turnHero=null;applyTurnAuthorityToGame3300(r);
 state.combatAuthority3301={version:ROOM_COMBAT_VERSION_3301,seq:r.combatSeq3301};next.combatAuthority3301={...state.combatAuthority3301};
 state.heroAuthority3303={version:ROOM_HERO_VERSION_3303,seq:r.heroSeq3303};next.heroAuthority3303={...state.heroAuthority3303};
 state.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};next.resourceAuthority3310={...state.resourceAuthority3310};
 state.phaseAuthority3311={version:ROOM_PHASE_VERSION_3311,seq:r.phaseSeq3311,fromRound:Number(t?.round||1),toRound:1,resolverRole:String(ws.role)};next.phaseAuthority3311={...state.phaseAuthority3311};
 state.legacyPatchAuthority3322={version:LEGACY_PATCH_VERSION_3322,seq:r.legacyPatchSeq3322};next.legacyPatchAuthority3322={...state.legacyPatchAuthority3322};
 syncExploreMeta3305(r);ensureEnemyIds3301(next,r);r.revision++;saveRoomState(rn,state);
 if(persistenceEnabled){
  let persisted=false;try{const saved=JSON.parse(fs.readFileSync(roomFile(rn),'utf8'));persisted=saved.state?.game?.questTransitionAuthority33626?.commands?.[id]?.epoch===epoch}catch(_){}
  if(!persisted){Object.assign(r,old);return {error:'The next Quest could not be saved. The previous Quest remains active.'}}
 }
 return {receipt,duplicate:false};
}

// This transaction advances campaign metadata/resources while retaining the
// finished Quest's board. Begin remains a separate atomic Quest setup command.
function commitWorldEventAdvance33627(r,rn,ws,cmd){
 const g=gameFromRoom3300(r);if(!g||!r.adventureStarted)return {error:'Adventure is not active.'};
 const turn=ensureTurnAuthority3300(r);
 const result=worldEventChain33627.advance(g,cmd,{actor:String(ws.role||''),isHost:ws===r.host,revision:r.revision,resolving:!!(turn?.resolving||r.phaseTxn3320)});
 if(result.error||result.duplicate)return result;
 if(automaticCountermeasure1061.pendingForced(g))return {error:'Mira must answer Automatic Countermeasure before advancing the World Event.'};
 ensureCombatStore3301(r);ensureHeroStore3303(r);ensureResourceStore3310(r);ensureExploreStore3305(r);ensurePhaseStore3311(r);
 if(Object.keys(r.explorePending3305||{}).length)return {error:'Resolve the current Exploration or Encounter prompt before advancing the World Event.'};
 const old={latestState:r.latestState,turnAuthority3300:r.turnAuthority3300,heroSeq3303:r.heroSeq3303,combatSeq3301:r.combatSeq3301,resourceSeq3310:r.resourceSeq3310,exploreSeq3305:r.exploreSeq3305,phaseSeq3311:r.phaseSeq3311,legacyPatchSeq3322:r.legacyPatchSeq3322,revision:r.revision};
 const state=clone3301(r.latestState);state.game=result.game;r.latestState=state;
 r.heroSeq3303++;r.combatSeq3301++;r.resourceSeq3310++;r.exploreSeq3305++;r.phaseSeq3311++;r.legacyPatchSeq3322++;
 r.turnAuthority3300=clone3301(turn);r.turnAuthority3300.seq++;applyTurnAuthorityToGame3300(r);
 for(const [field,version,seq]of [['combatAuthority3301',ROOM_COMBAT_VERSION_3301,r.combatSeq3301],['heroAuthority3303',ROOM_HERO_VERSION_3303,r.heroSeq3303],['resourceAuthority3310',ROOM_RESOURCE_VERSION_3310,r.resourceSeq3310],['phaseAuthority3311',ROOM_PHASE_VERSION_3311,r.phaseSeq3311],['legacyPatchAuthority3322',LEGACY_PATCH_VERSION_3322,r.legacyPatchSeq3322]]){state[field]={...(state[field]||{}),version,seq};state.game[field]={...state[field]}}
 syncExploreMeta3305(r);r.revision++;saveRoomState(rn,state);
 if(persistenceEnabled){let saved=false;try{saved=JSON.parse(fs.readFileSync(roomFile(rn),'utf8')).state?.game?.worldEventAuthority33627?.commands?.[cmd.id]?.epoch===result.receipt.epoch}catch(_){}if(!saved){Object.assign(r,old);return {error:'The World Event could not be saved. The previous campaign remains active.'}}}
 return result;
}

// ===== 3.30.7 EXPLORATION TERMINAL-COMMIT / SEARCH DUPLICATION FIX =====
// The room owns shared map/deck progression. Clients still execute authored reveal/search
// effects locally during this migration stage, but they cannot choose a different shared
// draw, restore a consumed Search, resurrect an unrevealed tile, or disagree about First Visit.
const ROOM_EXPLORATION_VERSION_3305='3.30.7';
function ensureExploreStore3305(r){
 if(!r.processedExplore3305)r.processedExplore3305=new Map();
 if(!Number.isInteger(r.exploreSeq3305))r.exploreSeq3305=0;
 const saved=r.latestState?.explorationAuthority3305;
 if(!Array.isArray(r.exploreScoutReceipts1061))r.exploreScoutReceipts1061=clone3301(saved?.[scoutKit1061.receiptsKey]||[]);
 if(saved&&Number(saved.seq||0)>Number(r.exploreSeq3305||0))r.exploreSeq3305=Number(saved.seq||0);
 // 3.30.7: hydrate persisted pending prompts exactly once when the room is loaded.
 // Never repopulate a live empty pending map after SEARCH_RESOLVE / SEARCH_CANCEL /
 // ENCOUNTER_RESOLVE / EXPLORE_PLACE clears the final prompt. 3.30.6 used emptiness
 // as the hydration signal, which resurrected the just-resolved prompt and allowed
 // the same Search to resolve repeatedly (Search 1/1 -> 2/1, duplicated deck cards).
 if(!r.explorePendingHydrated3307){
   if(!r.explorePending3305||typeof r.explorePending3305!=='object')r.explorePending3305=clone3301(saved?.pendingByHero||{})||{};
   else if(Object.keys(r.explorePending3305).length===0&&saved?.pendingByHero)r.explorePending3305=clone3301(saved.pendingByHero)||{};
   r.explorePendingHydrated3307=true;
  }else if(!r.explorePending3305||typeof r.explorePending3305!=='object')r.explorePending3305={};
  for(const p of Object.values(r.explorePending3305)){
    if(p?.kind==='search'&&exploreCardKey3305(p.card)===goblinSignal1061.searchCardId)p[goblinSignal1061.tokenKey]??=crypto.randomUUID();
    if(p?.kind!=='search'||exploreCardKey3305(p.card)!=='SD004')continue;
    p.oldSupplyCrateToken??=crypto.randomUUID();
    const g=gameFromRoom3300(r);
    p.oldSupplyCrateManifest=isOldSupplyCrateManifest3305(g,g?.tiles?.[p.tileKey]);
  }
  const game=gameFromRoom3300(r),context={pendingByHero:r.explorePending3305,legacyPending:r.latestState?.pending,saveVersion:r.latestState?.version};
  const deckRepair=encounterDeck33624.repair(game,{pendingByHero:context.pendingByHero,localPending:context.legacyPending?.pEnc});
  const locationRepair=locationQuest33627.repairLocationPool(game,context);
  const q004TrailRepair=q004Journal1061.prepare(game,{...context,recoveryTile:q004WarCampCard1061});
  const routeRepair=locationQuest33627.releaseQ055Chainworks(game,context);
  const beaconRepair=locationQuest33627.releaseQ056BeaconVault(game,context);
  const guardRepair=!!game&&enemyWorld1074.q055RecoverChainworksGuards(game);
  const denRepair=!!game&&enemyWorld1074.q039RecoverDen(game);
  const trenchRepair=!!game&&enemyWorld1074.q057RecoverTrench(game);
  const deepheartGuardRepair=!!game&&enemyWorld1074.q059RecoverDeepheart?.(game);
  const crushedRepair=!!game&&enemyWorld1074.q059RecoverCrushed?.(game);
  const descentRepair=locationQuest33627.reconcileQ059Gates(game,context);
  const zenithRepair=locationQuest33627.releaseQ071CrownChamber(game,context);
  const finaleRepair=!!game&&(enemyWorld1074.q060RecoverOpening(game)||enemyWorld1074.q072RecoverOpening(game));
  if(deckRepair.changed||locationRepair.changed||q004TrailRepair||routeRepair.changed||beaconRepair.changed||guardRepair||denRepair||trenchRepair||deepheartGuardRepair||crushedRepair||descentRepair.changed||zenithRepair||finaleRepair){
    r.exploreSeq3305=Number(r.exploreSeq3305||0)+1;
    r.latestState.explorationAuthority3305=explorationAuthorityState1061(r);
    r.latestState.game.explorationAuthority3305={version:ROOM_EXPLORATION_VERSION_3305,seq:r.exploreSeq3305};
  }
}
function exploreCardKey3305(x){return String(x?.id||x?.uid||x?.name||'')}
function explorationTile3305(t){if(!t)return null;const x=clone3301(t);delete x.enemies;return x}
function explorationAuthorityState1061(r){
 const state={version:ROOM_EXPLORATION_VERSION_3305,seq:Number(r.exploreSeq3305||0),pendingByHero:clone3301(r.explorePending3305)};
 if(r.exploreScoutReceipts1061?.length)state[scoutKit1061.receiptsKey]=clone3301(r.exploreScoutReceipts1061);
 return state;
}
function syncExploreMeta3305(r){
 ensureExploreStore3305(r);if(!r.latestState)return;
 r.latestState.explorationAuthority3305=explorationAuthorityState1061(r);
 if(r.latestState.game)r.latestState.game.explorationAuthority3305={version:ROOM_EXPLORATION_VERSION_3305,seq:Number(r.exploreSeq3305||0)};
}
function pathfinderBlocked1061(r,g,h){
 return Object.values(r.explorePending3305||{}).some(Boolean)||resourceRollPending1058(g)||
  q001Victory1079.ready(g)||placedObjectiveVictoryReady1061(g)||
  r.enemyActivation1074||pendingEnemyActivation1074(g)||
  firstVisit1061.blocking(g,h)||healingSummons33627.hasPending(g,h)||healingSummons33627.passiveChoices(g,h).length||
  g.mechanics33621?.heroes?.[h]?.combatPending||g.mechanics33621?.heroes?.[h]?.rapidPendingId||
  drivingAssault1061.current(g,h)||garrukRampage1061.current(g,h)||kaelBeyond1061.pending(g,h)||lucienStorm1061.pending(g,h);
}
function roomPathfinderOffers1061(r){
 const g=gameFromRoom3300(r),offers={};
 for(const h of party3300(g)){
  if(!scoutCompass1061.candidate(g,h))continue;
  const offer=scoutCompass1061.ready(g,h,pathfinderBlocked1061(r,g,h));
  if(offer)offers[h]=scoutCompass1061.view(offer);
 }
 return offers;
}
function explorationPublic3305(r){
 const g=gameFromRoom3300(r);if(!g)return null;ensureExploreStore3305(r);
 const tiles={};for(const [k,t] of Object.entries(g.tiles||{}))tiles[k]=explorationTile3305(t);
 return {version:ROOM_EXPLORATION_VERSION_3305,seq:Number(r.exploreSeq3305||0),round:Number(g.round||1),pool:clone3301(g.pool||[]),explorationDiscard3304:clone3301(g.explorationDiscard3304||[]),compassUsed1061:clone3301(g.relicQuest3304?.compassUsed||{}),explorationRelics1061:clone3301(g[explorationRelics1061.field]||null),searchShortcut1061:clone3301(g[searchShortcut1061.field]||null),searchDeck:clone3301(g.searchDeck||[]),partySearchDiscard1058:clone3301(g.partySearchDiscard1058||[]),encDeck:clone3301(g.encDeck||[]),encDiscard:clone3301(g.encDiscard||[]),tiles,pendingByHero:clone3301(r.explorePending3305),encounterDeckRepair33624:clone3301(g.encounterDeckRepair33624||null),firstVisit1061:clone3301(g.firstVisit1061||null),pathfinder1061:roomPathfinderOffers1061(r)};
}
function broadcastExploration3305(r,rn,extra={}){const data=explorationPublic3305(r);if(!data)return;for(const peer of r.clients)send(peer,{type:'EXPLORATION_STATE',room:rn,from:'SERVER',data:{...data,...extra}})}
function pruneExploreCommands3305(r){ensureExploreStore3305(r);while(r.processedExplore3305.size>2000){const k=r.processedExplore3305.keys().next().value;r.processedExplore3305.delete(k)}}
function rememberExploreCommand3305(r,id){if(!id)return;ensureExploreStore3305(r);r.processedExplore3305.set(id,true);pruneExploreCommands3305(r)}
function bumpExplore3305(r){ensureExploreStore3305(r);r.exploreSeq3305=Number(r.exploreSeq3305||0)+1;syncExploreMeta3305(r)}
function shuffle3305(a){return shuffleCopy(a)}
function preserveScoutKit1061(before,next,freshAttempt=false){
 const prior=before.campaign,current=next.campaign;
 const sameAttempt=!freshAttempt&&prior?.instanceId32537===current?.instanceId32537&&prior?.currentQuest===current?.currentQuest&&prior?.questAttempt===current?.questAttempt;
 if(sameAttempt&&before.relicQuest3304?.compassUsed)(next.relicQuest3304??={}).compassUsed=clone3301(before.relicQuest3304.compassUsed);
 else if(next.relicQuest3304)delete next.relicQuest3304.compassUsed;
 if(!sameAttempt){delete next.scoutKitPrepared;return;}
 if(before.scoutKitPrepared&&Number(next.round)===Number(before.scoutKitPrepared.round))next.scoutKitPrepared=clone3301(before.scoutKitPrepared);else delete next.scoutKitPrepared;
 if(!before.explorationDiscard3304?.length)return;
 const discarded=new Set(before.explorationDiscard3304.map(exploreCardKey3305));
 next.explorationDiscard3304=clone3301(before.explorationDiscard3304);
 if(Array.isArray(next.pool))next.pool=next.pool.filter(tile=>!discarded.has(exploreCardKey3305(tile)));
}
function releaseScoutKit1061(r,hero){
 ensureExploreStore3305(r);const pending=r.explorePending3305?.[hero],g=gameFromRoom3300(r);
 if(!ownsPaidExplore1061(pending)||!g)return;
 if(pending.kind==='explore')g.pool=shuffle3305([...(g.pool||[]),pending.tile,...(pending.skipped||[])]);
 delete r.explorePending3305[hero];bumpExplore3305(r);
}
function scoutRoomBaseline1061(r){
 return {latestState:clone3301(r.latestState),turnAuthority3300:clone3301(r.turnAuthority3300),
  explorePending3305:clone3301(r.explorePending3305),exploreSeq3305:r.exploreSeq3305,
  exploreScoutReceipts1061:clone3301(r.exploreScoutReceipts1061),processedExplore3305:new Map(r.processedExplore3305),
  rejoinClaims3321:clone3301(r.rejoinClaims3321),
  resourceSeq3310:r.resourceSeq3310,heroSeq3303:r.heroSeq3303,combatSeq3301:r.combatSeq3301,enemySeq3301:r.enemySeq3301,
  revision:r.revision,goldLedger1067:r.goldLedger1067,goldContext1067:r.goldContext1067};
}
function recoverScoutClaim1061(r,hero,oldClaim,newClaim){
 const p=r.explorePending3305?.[hero];
 if(!ownsPaidExplore1061(p)||oldClaim===newClaim)return false;
 if(p.kind===scoutKit1061.kind)delete r.explorePending3305[hero];
 else if(p.kind===trackingMap1061.kind){
  if(p[trackingMap1061.privateKey])p[trackingMap1061.privateKey].claim=newClaim;
  else delete r.explorePending3305[hero];
 }
 else p[scoutKit1061.claimKey]=newClaim;
 for(const receipt of r.exploreScoutReceipts1061||[])if(receipt.hero===hero&&receipt[scoutKit1061.claimKey]===oldClaim)receipt[scoutKit1061.claimKey]=newClaim;
 const t=ensureTurnAuthority3300(r),g=gameFromRoom3300(r);
 if(t){
  t.pendingByHero[hero]=!!r.explorePending3305[hero]||healingSummons33627.hasPending(g,hero)||!!g.mechanics33621?.heroes?.[hero]?.rapidPendingId||!!g.mechanics33621?.heroes?.[hero]?.combatPending;
  t.seq++;applyTurnAuthorityToGame3300(r);
 }
 bumpExplore3305(r);return true;
}
function clearFreshScoutSeed1061(state){
 preparedAmbush1061.preserve(null,state.game,true);
 C1058.preserveVillageScout(null,state.game,true);
 enemyWorld1074.preserveMilitiaSpearBrace(null,state.game,{freshAttempt:true});
 enemyWorld1074.preserveArcLightningChoices(null,state.game,{freshAttempt:true});
 delete state.game.scoutKitPrepared;
 delete state.game[scoutCompass1061.field];
 delete state.game[explorationRelics1061.field];
 if(state.game.relicQuest3304)delete state.game.relicQuest3304.compassUsed;
 preserveHeavySwing1061(null,state.game,true);
 lightingLoot1061.preserve(null,state.game);
 whetstone1061.preserve(null,state.game);
 const exploration=state.explorationAuthority3305;
 if(!exploration)return;
 delete exploration[scoutKit1061.receiptsKey];
 for(const [hero,pending] of Object.entries(exploration.pendingByHero||{}))if(ownsPaidExplore1061(pending))delete exploration.pendingByHero[hero];
}
function mergeCanonicalExploration3305(r,incoming){
 if(!incoming?.game||!r?.latestState?.game)return incoming;ensureExploreStore3305(r);
 const c=r.latestState.game,ig=incoming.game;
 if(pendingGoblinTrapQuestDefeat1061(c))ig.goblinTrapQuestDefeat1061=clone3301(c.goblinTrapQuestDefeat1061);
 else delete ig.goblinTrapQuestDefeat1061;
  ig.pool=clone3301(c.pool||[]);ig.searchDeck=clone3301(c.searchDeck||[]);ig.partySearchDiscard1058=clone3301(c.partySearchDiscard1058||[]);ig.encDeck=clone3301(c.encDeck||[]);ig.encDiscard=clone3301(c.encDiscard||[]);
  ig.encounterDeckRepair33624=clone3301(c.encounterDeckRepair33624||null);
 if(c.explorationDiscard3304)ig.explorationDiscard3304=clone3301(c.explorationDiscard3304);else delete ig.explorationDiscard3304;
 ig.tiles=ig.tiles&&typeof ig.tiles==='object'?ig.tiles:{};
 const structural=['id','name','terrain','can','traits','type','edges','required','searchLimit','searchCount','visited','enc','encounterLevel','reveal','ongoing','special','revealResolved','firstReveal33627','revealingHero33627','revealedRound33627','rubble1058','passageCleared1063','passageCleared','gatewayActivated1063','gatewayActivated','royalHighwayRound1063','eclipseStatusRound1063'];
 const q063=c.campaign?.currentQuest==='Q063'&&c.campaign.activeEvent==='WE021';
 const safeguardedRoute=['Q035','Q038','Q039','Q045','Q047'].includes(c.campaign?.currentQuest);
 for(const k of Object.keys(ig.tiles))if(!Object.prototype.hasOwnProperty.call(c.tiles||{},k))delete ig.tiles[k];
 for(const [k,ct] of Object.entries(c.tiles||{})){
   if(!ig.tiles[k])ig.tiles[k]=clone3301(ct);else for(const f of structural)if(Object.prototype.hasOwnProperty.call(ct,f))ig.tiles[k][f]=clone3301(ct[f]);
   if(ct.id==='L036'){
     if(ct.wellStockedCabinUsed)ig.tiles[k].wellStockedCabinUsed=true;
     else delete ig.tiles[k].wellStockedCabinUsed;
   }
   if(ct.gatewayStabilized1063===true)ig.tiles[k].gatewayStabilized1063=true;
   else delete ig.tiles[k].gatewayStabilized1063;
   if(firstVisitCache1061.isCache(ct))for(const f of ['visited','revealed','unrevealed','faceDown']){
     if(Object.hasOwn(ct,f))ig.tiles[k][f]=clone3301(ct[f]);else delete ig.tiles[k][f];
   }
   if(safeguardedRoute||q063&&['L208','L211'].includes(ct.id))for(const f of ['revealed','unrevealed','faceDown']){
     if(Object.hasOwn(ct,f))ig.tiles[k][f]=clone3301(ct[f]);else delete ig.tiles[k][f];
   }
   for(const f of ['blightPatches33624','blightPatchSources33624','blightHealingSuppressedRound33624',...entryLootFields1061])if(Object.prototype.hasOwnProperty.call(ct,f))ig.tiles[k][f]=clone3301(ct[f]);else delete ig.tiles[k][f];
 }
 locationQuest33627.preserveQ055Route(c,ig);
 locationQuest33627.preserveQ056BeaconVault(c,ig);
 scoutCompass1061.preserve(c,ig);
 explorationRelics1061.preserve(c,ig);
 incoming.explorationAuthority3305=clone3301(r.latestState.explorationAuthority3305||{version:ROOM_EXPLORATION_VERSION_3305,seq:r.exploreSeq3305,pendingByHero:r.explorePending3305});
 ig.explorationAuthority3305={version:ROOM_EXPLORATION_VERSION_3305,seq:Number(r.exploreSeq3305||0)};
 return incoming;
}
function firstNValidPool3305(g,valid,n=2){const out=[];for(const t of (g.pool||[])){if(valid.has(exploreCardKey3305(t))){out.push(t);if(out.length>=n)break}}return out}
function checksAuthoredExploreRoute3305(g,id){return g.campaign?.currentQuest==='Q068'&&locationQuest33627.q068RouteLocations.includes(id)||g.campaign?.currentQuest==='Q071'&&id==='L233'||q004Journal1061.active(g)||id==='L012'||id==='L006'&&captainsOrders1061.active(g)||g.campaign?.currentQuest==='Q003'&&id==='L049'||g.campaign?.currentQuest==='Q009'&&['L009','L023'].includes(id)||g.campaign?.currentQuest==='Q027'&&id==='L100'||g.campaign?.currentQuest==='Q035'&&['L122','L123'].includes(id)||g.campaign?.currentQuest==='Q038'&&['L132','L138'].includes(id)||g.campaign?.currentQuest==='Q039'&&id==='L139'||g.campaign?.currentQuest==='Q045'&&id==='L155'||g.campaign?.currentQuest==='Q047'&&locationQuest33627.q047RouteLocations.includes(id)||g.campaign?.currentQuest==='Q051'&&['L175','L176','L177'].includes(id)||id==='L216'&&['Q063','Q064'].includes(g.campaign?.currentQuest);}
function drawLocation3305(r,hero,cmd){
 const g=gameFromRoom3300(r);ensureExploreStore3305(r);if(r.explorePending3305[hero])return {error:'This Hero already has a room-owned prompt pending.'};
 const valid=new Set((Array.isArray(cmd.validTileIds)?cmd.validTileIds:[]).map(String).filter(id=>q004Journal1061.available(g,id)&&locationQuest33627.q056BeaconVaultAvailable(g,id)&&locationQuest33627.q059LocationAvailable(g,id)&&locationQuest33627.q071LocationAvailable(g,id)&&locationQuest33627.q063LocationAvailable(g,id)&&locationQuest33627.q034PerchAvailable(g,id)&&locationQuest33627.q035LocationAvailable(g,id)&&locationQuest33627.q038LocationAvailable(g,id)&&locationQuest33627.q047LocationAvailable(g,id)));
 const reserveNear=locationQuest33627.caveEntranceReservationNear(g,statusRules33627.position(g,hero));
 for(const id of valid){
  const tile=(g.pool||[]).find(t=>exploreCardKey3305(t)===id);
  if(!partyResourceSources1058.questLedgerLocationAvailable(g,tile)){valid.delete(id);continue;}
  if(!reserveNear&&!checksAuthoredExploreRoute3305(g,id))continue;
  if(!scoutKit1061.legalPlacements(g,hero,tile).length)valid.delete(id);
 }
 if(!valid.size)return {error:'No legal Location IDs were supplied.'};
 const preferred=String(cmd.preferredTileId||''),firstTwo=firstNValidPool3305(g,valid,2),preferredOkay=preferred&&firstTwo.some(t=>exploreCardKey3305(t)===preferred);
 let chosen=null,skipped=[];
 if(preferredOkay){const i=g.pool.findIndex(t=>exploreCardKey3305(t)===preferred);chosen=g.pool.splice(i,1)[0]}
 else{
   while(g.pool.length){const t=g.pool.shift();if(valid.has(exploreCardKey3305(t))){chosen=t;break}skipped.push(t)}
 }
 if(!chosen){g.pool=shuffle3305([...skipped,...g.pool]);return {changed:true,noLegal:true}}
 const {x,y}=statusRules33627.position(g,hero)||{};
 const pending={kind:'explore',hero,round:Number(g.round||1),tile:clone3301(chosen),skipped:clone3301(skipped),origin:{x,y},label:String(cmd.label||'EXPLORE')};
 r.explorePending3305[hero]=pending;return {changed:true,pending:clone3301(pending)};
}
function replaceLocation3305(r,hero,cmd){
 const g=gameFromRoom3300(r),p=r.explorePending3305?.[hero];
 if(!p||p.kind!=='explore')return {error:'No room-owned Explore draw is pending.'};
 const replacement=scoutKit1061.replacement(g,hero,p,cmd);
 if(replacement.error)return replacement;
 const {tile,skipped,discard}=replacement;
 if(!partyResourceSources1058.questLedgerLocationAvailable(g,tile))return {error:'Open and reveal the chosen Guildhall cellar entrance first.'};
 const removed=new Set([tile,...skipped]);
 g.pool=g.pool.filter(card=>!removed.has(card));
 (p.skipped??=[]).push(...skipped);
 if(discard){
  ((g.relicQuest3304??={}).compassUsed??={})[hero]=g.round;
  (g.explorationDiscard3304??=[]).push(clone3301(p.tile));
 }else g.pool.unshift(clone3301(p.tile));
 p.tile=clone3301(tile);p.replaced=true;
 return {changed:true,pending:clone3301(p)};
}
function placeLocation3305(r,hero,cmd,direct=false){
 const g=gameFromRoom3300(r);let p=r.explorePending3305?.[hero],tile=null,skipped=[],poolIndex=-1;
 const x=Math.trunc(Number(cmd.x)),y=Math.trunc(Number(cmd.y));if(!Number.isFinite(x)||!Number.isFinite(y))return {error:'Invalid placement coordinates.'};
 const k=`${x},${y}`;
 if(!direct){if(!p||p.kind!=='explore')return {error:'No room-owned Explore draw is pending.'};if(String(cmd.tileId||'')!==exploreCardKey3305(p.tile))return {error:'Placement tile does not match the room draw.'};tile=clone3301(p.tile);skipped=clone3301(p.skipped||[])}
 else{
   const id=String(cmd.tileId||'');poolIndex=(g.pool||[]).findIndex(t=>exploreCardKey3305(t)===id);if(poolIndex<0)return {error:'That Location is not available in the room pool.'};tile=clone3301(g.pool[poolIndex]);
 }
 // Validate identity and destination BEFORE removing any cards. Rejected
 // direct placements cannot consume the deck or overwrite a revealed Location.
 let placedEdges=cmd.edges||tile.edges||{};
 if(!q004Journal1061.available(g,tile,{legacyAccepted:!direct&&p?.kind==='explore'}))return {error:'Reveal three Forest Locations before placing Goblin War Camp.'};
 const caveExit=locationQuest33627.caveEntranceReservedExit(g,x,y);
 if(!locationQuest33627.q035LocationAvailable(g,tile))return {error:'The Heartshaft route has not reached this gate yet.'};
 if(!locationQuest33627.q038LocationAvailable(g,tile))return {error:'Reveal three Q038 wilderness Locations before placing Moonherb Glade.'};
 if(!locationQuest33627.q047LocationAvailable(g,tile))return {error:tile.id==='L159'?
  'Reveal Briar Descent, Choking Rootway, and Spore Cavern before placing Bloom Gate.':
  'Reach Bloom Gate before placing Hollow Rootheart.'};
 const paidDirection=p?.[trackingMap1061.directionKey]||(p?.scoutKit1061===true?p.direction:null);
 if(paidDirection){
  const origin=statusRules33627.position(g,hero);
  if(!origin||origin.x!==p.origin.x||origin.y!==p.origin.y)return {error:'Place from the original Explore Location.'};
  const placement=scoutKit1061.findPlacement(g,hero,tile,cmd,paidDirection);
  if(!placement)return {error:'Choose an authored rotation on the edge selected for this Explore.'};
  placedEdges=placement.edges;
 }
 if((caveExit||checksAuthoredExploreRoute3305(g,tile.id))&&!paidDirection){
  const placement=scoutKit1061.findPlacement(g,hero,tile,{...cmd,edges:placedEdges});
  if(!placement)return {error:tile.id==='L012'?'Place Cave Entrance through an open connection and connect or reserve an open edge for a Cave, Mine, or Underground Location.':`Place ${tile.name} through an authored open connection from your Hero’s revealed Location.`};
  placedEdges=placement.edges;
 }
 if(tile.id==='L107'&&!paidDirection){
  const place={...cmd,edges:placedEdges};
  const valid=['N','E','S','W'].some(direction=>scoutKit1061.findPlacement(g,hero,tile,place,direction));
  if(!valid)return {error:'Place Forge-Shrine on a connected edge of your Hero’s revealed Location.'};
 }
 const issue=partyResourceSources1058.questLedgerPlacementIssue(g,tile,x,y,placedEdges)||locationQuest33627.placementIssue(g,tile,k)||locationQuest33627.caveEntranceReservedIssue(g,tile,x,y,placedEdges)||
  locationQuest33627.q055RoutePlacementIssue(g,hero,tile,x,y,placedEdges)||
  locationQuest33627.q059RoutePlacementIssue(g,hero,tile,x,y,placedEdges)||locationQuest33627.q071RoutePlacementIssue(g,hero,tile,x,y,placedEdges)||locationQuest33627.q060RoutePlacementIssue(g,hero,tile,x,y,placedEdges)||
  locationQuest33627.q063RoutePlacementIssue(g,tile,x,y,placedEdges)||locationQuest33627.q034PerchPlacementIssue(g,tile,x,y,placedEdges);
 if(issue)return {error:issue};
 if(!locationQuest33627.q056BeaconVaultAvailable(g,tile))return {error:'Search or clear the Broken Lighthouse before placing Beacon Vault.'};
 if(direct){
   g.pool.splice(poolIndex,1);
   const skipIds=new Set((Array.isArray(cmd.skippedIds)?cmd.skippedIds:[]).map(String));if(skipIds.size){const keep=[];for(const t of g.pool){if(skipIds.has(exploreCardKey3305(t)))skipped.push(t);else keep.push(t)}g.pool=keep}
 }
 tile.edges=clone3301(placedEdges);tile.enemies=Array.isArray(tile.enemies)?tile.enemies:[];tile.revealingHero33627=hero;tile.revealedRound33627=Number(g.round||1);tile.revealResolved=false;delete tile.firstReveal33627;g.tiles=g.tiles||{};g.tiles[k]=tile;
 const ancientOakReveal=tile.id==='L045'&&firstVisit1061.oakReveal(g,k,hero);
 const ritualReveal=tile.id==='L024'&&firstVisit1061.ritualReveal(g,k,hero);
 const sacredForge=tile.id==='L107'&&firstVisit1061.rememberSacredForge(g,k);
 const quest=g.campaign?.currentQuest;
 if(quest==='Q017'||quest==='Q021'&&tile.id==='L086'){
  tile.revealed=true;
  delete tile.unrevealed;delete tile.faceDown;
 }
 const caravanCoachHouse=partyResourceSources1058.revealCaravanCoachHouse(g,k,encounterEnemy1070);
 const supplyCache=partyResourceSources1058.questLedgerReveal(g,k);
 const quietCathedral=partyResourceSources1058.quietCathedralReveal(g,k,encounterEnemy1070);
 if(tile.id==='L021')q012Banner1061.init(g);
 if((tile.id==='L188'&&g.campaign?.currentQuest==='Q056')||locationQuest33627.suppressesFinaleEncounter(g,tile))tile.enc=false;
 // Placement commits the mandatory Reveal grants in the revealing activation.
 const inspiredReveal=locationQuest33627.grantRevealInspired(g,hero,tile.id);
 const lavaReveal=enemyWorld1074.lavaVentReveal(g,k,hero,{log:line=>(g.adventureLog??=[]).unshift(line)});
 if(lavaReveal)(g.adventureLog??=[]).unshift(`Blast of Heat: ${hero} suffers ${lavaReveal.damage} Fire damage.`);
 const heroChanged=inspiredReveal||locationQuest33627.grantRevealArmor(g,hero,tile.id)||!!lavaReveal;
 const recon=g.campaign?.[masterworksRecon1061.key];
 const reservedOrder=masterworksDowntimeCapability1061.enabled(g)&&recon?.consumed===true&&recon.quest===g.campaign.currentQuest;
 if(skipped.length||!reservedOrder&&!q004Journal1061.active(g))g.pool=shuffle3305([...(g.pool||[]),...skipped]);
 delete r.explorePending3305[hero];
 const placementContext={pendingByHero:r.explorePending3305};
 locationQuest33627.repairLocationPool(g,placementContext);
 const q004Trail=q004Journal1061.reveal(g,k,{...placementContext,makeEnemy:encounterEnemy1070,identifyEnemy:enemy=>enemyWorld1074.uid(g,enemy),
  random:()=>crypto.randomInt(0,0x100000000)/0x100000000,log:line=>(g.adventureLog??=[]).unshift(line)});
 const route=locationQuest33627.releaseQ055Chainworks(g,placementContext);
 const descentGate=locationQuest33627.releaseQ059Deepheart(g,placementContext);
 const zenithGate=locationQuest33627.releaseQ071CrownChamber(g,placementContext);
 if(zenithGate)(g.adventureLog??=[]).unshift('Q071: Crown Chamber is now available to Explore.');
 const relics=explorationRelics1061.record(g,hero,k,{ordinaryExplore:!direct});
 if(relics.gold)r.goldContext1067={source:'Location reveal',hero,cardId:'LT138',detail:'Cartographer’s Journal'};
 const chainworks=tile.id==='L189'&&enemyWorld1074.q055RevealChainworks?.(g,k);
 const vault=tile.id==='L188'&&enemyWorld1074.q056RevealBeaconVault?.(g,k);
 const blightheart=tile.id==='L139'&&enemyWorld1074.q039RevealDen(g,k);
 const trench=tile.id==='L190'&&enemyWorld1074.q057RevealTrench?.(g,k);
 const deepheart=tile.id==='L197'&&enemyWorld1074.q059RevealDeepheart?.(g,k);
 const warCamp=tile.id==='L019'&&q005Supply1061.revealQ005Camp(g,k,{makeEnemy:encounterEnemy1070});
 if(warCamp?.changed)(g.adventureLog??=[]).unshift('Q005: 4 Supply Crates and their defenders are placed in Goblin War Camp.');
 const lookout=tile.id==='L006'&&captainsOrders1061.reveal(g,k,{makeEnemy:encounterEnemy1070,enemyUid:`lookout-${crypto.randomUUID()}`});
 if(lookout)(g.adventureLog??=[]).unshift('Q001: Goblin Lookout revealed — Goblin Captain + 1 Goblin Scout spawn there. Stonebrook pre-Captain reinforcements stop.');
 const caravan=hotfix1067.caravan(g,k,party3300(g).length),combatChanged=!!(caravanCoachHouse||quietCathedral||lookout||caravan.changed||chainworks?.changed||vault?.changed||trench?.changed||deepheart?.changed||warCamp?.changed||blightheart?.changed||q004Trail.combatChanged);
 if(combatChanged)ensureEnemyIds3301(g,r);
 return {changed:true,placed:{tileKey:k,tile:explorationTile3305(tile)},...(heroChanged?{heroChanged}:{}),...(inspiredReveal?{inspiredReveal}:{}),
  ...(lookout?{lookoutCaptainSpawn1061:true}:{}),
  ...(relics.gold||relics.tome?{explorationRelics1061:relics,resourceChanged:!!relics.gold}:{}),
  ...(supplyCache||combatChanged||q004Trail.changed||inspiredReveal||lavaReveal||route.changed||descentGate.changed||zenithGate||sacredForge||ancientOakReveal||ritualReveal||relics.gold||relics.tome?{fullStateChanged:true}:{}),...(combatChanged?{combatChanged:true}:{})};
}
function reorderPool3305(r,cmd){
 const g=gameFromRoom3300(r),ids=(Array.isArray(cmd.order)?cmd.order:[]).map(String),pool=g.pool||[];if(ids.length!==pool.length)return {error:'Pool reorder length mismatch.'};
 const m=new Map(pool.map(t=>[exploreCardKey3305(t),t]));if(new Set(ids).size!==ids.length||ids.some(id=>!m.has(id)))return {error:'Pool reorder does not match the room pool.'};g.pool=ids.map(id=>m.get(id));return {changed:true};
}
function woundedHunterInspectionPending1061(r){
 return Object.values(r.explorePending3305||{}).some(woundedHunter1061.holds);
}
function reorderEncounter3305(r,cmd){
 const g=gameFromRoom3300(r),ids=(Array.isArray(cmd.order)?cmd.order:[]).map(String),deck=g.encDeck||[];if(ids.length!==deck.length)return {error:'Encounter reorder length mismatch.'};
 // Encounter decks can contain multiple physical copies with the same Card ID. Match
 // against per-ID queues rather than requiring globally unique IDs.
 const buckets=new Map();for(const c of deck){const k=exploreCardKey3305(c);if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(c)}
 const next=[];for(const id of ids){const q=buckets.get(id);if(!q?.length)return {error:'Encounter reorder does not match the room Encounter Deck.'};next.push(q.shift())}
 if([...buckets.values()].some(q=>q.length))return {error:'Encounter reorder did not consume the full room Encounter Deck.'};g.encDeck=next;return {changed:true};
}
const authoredSearchEncounterTerrain3305=new Map([
 ['SD050',['Goblin Camp','Goblin Structure','Road']],
 ['SD062',['Forest','Road']],
 ['SD068',['Cave','Forest','Beast Lair']],
 ['SD072',['Goblin Camp','Fortress','Mine']],
 ['SD073',['Forest','Cave','Hills']],
]);
function drawSearch3305(r,hero,cmd){
 const g=gameFromRoom3300(r);if(r.explorePending3305?.[hero])return {error:'This Hero already has a room-owned prompt pending.'};
 const tileKey=String(cmd.tileKey||''),tile=g.tiles?.[tileKey];if(!tile)return {error:'Search Location is not revealed in the room.'};
 if(mechanics33621.restriction(tile))return {error:'Unlock this Location before Searching.'};
 if(firstVisit1061.ritualSearchBlocked(tile))return {error:'Remove all Ritual Tokens before Searching the Ritual Circle.'};
 const consumeSearch=cmd.consumeSearch!==false,searchCount=Math.max(0,Number(tile.searchCount||0)),searchLimit=Math.max(0,Number(tile.searchLimit||0));
 if(consumeSearch&&searchCount>=searchLimit)return {error:`${tile.name||'This Location'} has already reached its Search limit (${searchCount}/${searchLimit}).`};
 const position=statusRules33627.position(g,hero);
 const revealed=tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;
 const local=position&&tileKey===enemyWorld1074.key(position)&&revealed&&(cmd.free===true||!(tile.enemies||[]).some(enemy=>Number(enemy.hp)>0));
 const pending={kind:'search',hero,round:Number(g.round||1),tileKey,free:!!cmd.free,consumeSearch,source:String(cmd.source||'Search')};
 if(scatteredDebris1061.applies(tile,consumeSearch)){
  if(!local)return {error:'Search Old Battlefield at the searching Hero’s current Location.'};
  const site=scatteredDebris1061.site(tile);
  const drawn=scatteredDebris1061.reserve(g,site,shuffle3305,card=>
   (!searchGoldRewards1061.handles(card.id)||searchGoldRewards1061.eligible(card.id,site))&&
   (!searchTravelGold1061.handles(card.id)||searchTravelGold1061.eligible(card.id,site))&&
   (!searchPackCache1061.handles(card.id)||searchPackCache1061.eligible(card.id,site))&&
   (card.id!==searchShortcut1061.cardId||searchShortcut1061.eligible(site))&&
   (card.id!==goblinSignal1061.searchCardId||goblinSignalSearchTile1061(g,hero,tileKey)));
  if(!drawn.cards.length)return {changed:true,noEligible:true};
  scatteredDebris1061.open(pending,drawn.cards,crypto.randomUUID());
  pending.skipped=drawn.skipped;
  r.explorePending3305[hero]=pending;
  return {changed:true,pending:clone3301(pending)};
 }
 if(!(g.searchDeck||[]).length&&g.partySearchDiscard1058?.length){g.searchDeck=shuffle3305(g.partySearchDiscard1058);g.partySearchDiscard1058=[];}
 const eligible=new Set((Array.isArray(cmd.eligibleCardIds)?cmd.eligibleCardIds:[]).map(String)),skipped=[];let card=null;
 if(!goblinSignalSearchTile1061(g,hero,tileKey))eligible.delete(goblinSignal1061.searchCardId);
 while((g.searchDeck||[]).length){
  const c=g.searchDeck.shift(),id=exploreCardKey3305(c);
  const authoredTerrain=authoredSearchEncounterTerrain3305.get(id);
  if(eligible.has(id)&&(!searchGoldRewards1061.handles(id)||local&&searchGoldRewards1061.eligible(id,tile))&&
     (!searchTravelGold1061.handles(id)||local&&searchTravelGold1061.eligible(id,tile))&&
     (!authoredTerrain||local&&C1058.eligible({elig:authoredTerrain},tile))&&
     (!searchPackCache1061.handles(id)||local&&searchPackCache1061.eligible(id,tile))&&
     (id!==searchShortcut1061.cardId||revealed&&(cmd.free===true||local)&&searchShortcut1061.eligible(tile))&&
     (id!==woundedHunter1061.cardId||local&&C1058.eligible({elig:woundedHunter1061.terrain},tile))&&
     (id!=='SD081'||local&&C1058.eligible({elig:['Any Outdoor']},tile))){card=c;break}
  skipped.push(c);
 }
 if(!card){g.searchDeck=shuffle3305([...skipped,...(g.searchDeck||[])]);return {changed:true,noEligible:true}}
 pending.card=clone3301(card);pending.skipped=clone3301(skipped);
 if(exploreCardKey3305(card)===goblinSignal1061.searchCardId)pending[goblinSignal1061.tokenKey]=crypto.randomUUID();
 r.explorePending3305[hero]=pending;return {changed:true,pending:clone3301(pending)};
}
// Quest Evidence is awarded by completed Search, never by a client-supplied resource total.
function awardSearchEvidence1058(g,p,cancel){
 if(cancel||!p?.consumeSearch)return null;
 partyResourceSources1058.migrate(g);
 return partyResourceSources1058.search(g,g.tiles?.[p.tileKey]);
}
function isOldSupplyCrateManifest3305(g,tile){return locationQuest33627.q002ManifestAvailable(g,tile)}
const directTravelSearchModifier={SD014:0,SD050:0,SD060:1,SD061:0,SD063:1,SD064:0,SD065:0,SD066:-1,SD067:0,SD068:0,SD070:0,SD071:1,SD073:0,SD074:0,SD075:1,SD090:0};
const oneDamageSearch1061=new Set(['SD047','SD049','SD050','SD051','SD059']);
const roomSearchStats1061=new Set(['SD044','SD047','SD049','SD051']);
function goblinSignalSearchTile1061(g,hero,tileKey){
 const actor=locationQuest33627.pos(g,hero);
 return !!actor&&`${actor.x},${actor.y}`===tileKey&&goblinSignal1061.eligible(g.tiles?.[tileKey]);
}
function settleOldSupplyCrate3305(g,hero,tile,choice){
 if(choice==='gold'){
  g.gold=Number(g.gold||0)+20;
  return {kind:'gold',amount:20};
 }
 return drawSearchLoot3305(g,hero,tile);
}
function drawSearchLoot3305(g,hero,tile,{cache=false,physical=false,itemOnly=false,sourceTag}={}){
 const definitions=encounterEffects1070.LOOT;
 const tags=new Set(encounterEffects1070.lootLocationTags(tile,[sourceTag]).map(tag=>String(tag).toLowerCase()));
 const matches=id=>Object.hasOwn(definitions,id)&&!definitions[id].quest&&!definitions[id].rewardOnly&&statusRules33627.canGainArmorRelic(g,hero,id)&&
  (itemOnly?definitions[id].category==='Consumable':
   id==='LT151'?encounterEffects1070.availableFirstKingCrown(g,hero,tile):
   definitions[id].tags.some(tag=>tags.has(tag.toLowerCase()))||id==='LT139'&&encounterEffects1070.forgottenKingCrownSource(tile));
 const deck=g.lootDeck||[];
 const crownResult=()=>{
  const reward=encounterEffects1070.takeFirstKingCrown(g,hero,tile);
  return reward?{kind:'loot',itemId:'LT151',firstKingCrown1061:reward}:{kind:'loot',itemId:null};
 };
 const lootResult=itemId=>{
  const hoard=itemId==='LT153'&&encounterEffects1070.settleDragonHoard(g,hero);
  return {kind:'loot',itemId,...(hoard?{dragonlordsHoard1061:hoard}:{})};
 };
 if(cache||physical){
  const stock=cache?masterworksPreparation1061.lootStock(g):deck,eligible=[];
  let total=0;
  for(const row of stock){
   const id=typeof row==='string'?row:row?.id;
   if(!matches(id)||cache&&!firstVisit1061.cacheLootFits(g,hero,id,definitions[id].stack))continue;
   const count=masterworksPreparation1061.lootCopyCount(row,id);
   if(count){eligible.push({id,count});total+=count;}
  }
  if(!Number.isSafeInteger(total)||total<1||total>=2**48)return {kind:'loot',itemId:null};
  let index=crypto.randomInt(total);
  const picked=eligible.find(choice=>(index-=choice.count)<0);
  const itemId=picked.id,limit=Number(definitions[itemId].stack||1);
  if(itemId==='LT151')return crownResult();
  g.lootDeck=masterworksPreparation1061.takeLootCopies(stock,itemId,1);
  const inventory=g.inventory??={},rows=inventory[hero]??=[];
  const row=rows.find(x=>x.key==='loot:'+itemId&&!x.instanceId&&Number(x.qty)<limit);
  if(row)row.qty=Number(row.qty)+1;
  else rows.push({key:'loot:'+itemId,kind:'loot',id:itemId,qty:1});
  return lootResult(itemId);
 }
 const eligible=deck.filter(matches);
 if(!eligible.length)return {kind:'loot',itemId:null};
 const itemId=eligible[crypto.randomInt(eligible.length)],limit=Number(definitions[itemId].stack||1);
 if(itemId==='LT151')return crownResult();
 deck.splice(deck.indexOf(itemId),1);
 const inventory=g.inventory??={},rows=inventory[hero]??=[];
 const row=rows.find(x=>x.key==='loot:'+itemId&&!x.instanceId&&Number(x.qty)<limit);
 if(row)row.qty++;
 else rows.push({key:'loot:'+itemId,kind:'loot',id:itemId,qty:1});
 return lootResult(itemId);
}
const firstVisitCacheOptions1061={
 drawLoot:(g,hero,tile)=>drawSearchLoot3305(g,hero,tile,{cache:true}).itemId,
 random:()=>crypto.randomInt(0,6)/6,
 lootRandom:()=>crypto.randomInt(0,0x100000000)/0x100000000,
};
function cacheRewardContext1061(r,entries){
 const paid=entries.find(entry=>entry.reward?.gold>0);
 if(paid)r.goldContext1067={source:'First Visit reward',hero:paid.hero,cardId:paid.locationId,detail:paid.reward.name};
}
function settleFirstVisitCaches1061(r,game=gameFromRoom3300(r)){
 const entries=firstVisitCache1061.settle(game,firstVisitCacheOptions1061);
 cacheRewardContext1061(r,entries);
 return entries;
}
const beastRewardRandom1061=()=>crypto.randomInt(0,0x100000000)/0x100000000;
function settleBeastRewards1061(r,game,completedRound){
 const hazards=encounterEffects1070.settleHazardCombat(game,{completedRound,random:beastRewardRandom1061,
  drawLoot:(g,hero,tile)=>drawSearchLoot3305(g,hero,tile).itemId});
 if(hazards.length){
  ensureHeroStore3303(r);r.heroSeq3303++;
  bumpExplore3305(r);
  r.revision=Number(r.revision||0)+1;
 }
 const awards=[...hazards,...scoutPatrol1061.settle(game),...encounterEffects1070.settleBeastRewards(game,{random:beastRewardRandom1061})];
 const paid=awards.find(award=>award.gold>0);
 if(paid)r.goldContext1067={source:'Encounter reward',hero:paid.hero,cardId:paid.cardId,detail:paid.name||'Beastmaster Hunt'};
 const searchAwards=searchTravelGold1061.settle(game);
 const searchGoldContext=searchTravelGold1061.goldContext(searchAwards);
 if(searchGoldContext)r.goldContext1067=searchGoldContext;
 return [...awards,...searchAwards];
}
function bindFirstVisitCache1061(r,pending,result){
 const game=gameFromRoom3300(r),tile=firstVisitCache1061.identify(game,pending);
 if(!tile)return result;
 // Keep cards out of the redraw deck until their linked combat/follow-up ends.
 const patrolCombat=scoutPatrol1061.handles(pending.card.id)&&result.spawned?.length>0;
 const last=game.encDiscard?.at(-1),heldCard=!patrolCombat&&
  !merchantTerrain33627.guardedMerchant(game,pending.encounterSerial33621)&&last?.id===pending.card.id?game.encDiscard.pop():null;
 let followUpSerial;
 if(pending.card.id==='EN027'&&Number(pending.severity)>=7){
  const followUp=drawEncounter3305(r,pending.hero,{source:'First Visit Follow-up',origin:pending.origin},null,3);
  if(followUp.error)return followUp;
  if(followUp.pending){
   const next=r.explorePending3305[pending.hero];
   next.firstVisitCacheLocation1061=tile.id;
   followUpSerial=next.encounterSerial33621;
   result.pending=clone3301(next);
  }
 }
 const entry=firstVisitCache1061.bind(game,pending,result.spawned,firstVisitCacheOptions1061,{followUpSerial,heldCard});
 if(entry){
  result.firstVisitCache1061=entry;
  result.fullStateChanged=true;
  if(entry.reward?.gold||entry.reward?.lootId||entry.reward?.itemIds?.length)result.resourceChanged=true;
  cacheRewardContext1061(r,[entry]);
 }
 return result;
}
function finishSearch3305(r,hero,cancel=false,cmd={}){
 const g=gameFromRoom3300(r),p=r.explorePending3305?.[hero];if(!p||p.kind!=='search')return {error:'No room-owned Search is pending.'};
 if(cancel&&p.packChoice1061)return {error:'Choose a hand card to discard or lose 5 Gold to finish Abandoned Pack.'};
 if(cancel&&woundedHunter1061.holds(p))return {error:'Finish the paid Wounded Hunter inspection.'};
 if(cancel&&p.source==='Weathered Headstone')return {error:'Resolve the Search chosen at the Weathered Headstone.'};
 const tile=g.tiles?.[p.tileKey],oldSupplyCrate=!cancel&&exploreCardKey3305(p.card)==='SD004';
 const debris=p.scatteredDebris1061,searchSite=debris?scatteredDebris1061.site(tile):tile;
 if(debris?.cards&&!cancel){
  const position=statusRules33627.position(g,hero);
  if(p.hero!==hero||p.round!==Number(g.round||1)||!position||p.tileKey!==enemyWorld1074.key(position)||
     !scatteredDebris1061.applies(tile,p.consumeSearch)||tile.revealed===false||tile.unrevealed||tile.faceDown||
     !p.free&&(tile.enemies||[]).some(enemy=>Number(enemy.hp)>0)||
     !scatteredDebris1061.choose(p,cmd.scatteredDebrisPick1061))return {error:'Choose one card from the current Old Battlefield Search.'};
  return {changed:true,pending:clone3301(p)};
 }
 if(cmd.scatteredDebrisPick1061)return {error:'This Old Battlefield choice has already been made.'};
 const poisonousSporesSearch=!cancel&&exploreCardKey3305(p.card)==='SD048'&&
  (g.campaign?.currentQuest==='Q039'||getHeroActions3300(g,hero)===0);
 if(poisonousSporesSearch&&(p.hero!==hero||p.round!==Number(g.round)||p.tileKey!==enemyWorld1074.key(statusRules33627.position(g,hero)))){
  return {error:'Resolve Poisonous Spores at the current Search Location.'};
 }
 const manifest=!cancel&&!p.packChoice1061&&locationQuest33627.q002ManifestAvailable(g,tile);
 if(manifest){
  const position=statusRules33627.position(g,hero);
  if(p.hero!==hero||p.round!==Number(g.round||1)||!position||p.tileKey!==`${position.x},${position.y}`){
   return {error:'Resolve the current Merchant Caravan Search at its Location.'};
  }
 }
 const searchId=exploreCardKey3305(p.card),paysSearchGold=!cancel&&!manifest&&searchGoldRewards1061.handles(searchId);
 const grantsShortcut=!cancel&&!manifest&&searchId===searchShortcut1061.cardId;
 if(grantsShortcut&&(p.hero!==hero||p.round!==Number(g.round||1)||!searchShortcut1061.eligible(searchSite)||
    tile.revealed===false||tile.unrevealed||tile.faceDown||!p.free&&
    (p.tileKey!==enemyWorld1074.key(statusRules33627.position(g,hero))||(tile.enemies||[]).some(enemy=>Number(enemy.hp)>0)))){
  return {error:'Resolve Useful Shortcut at its eligible Search Location.'};
 }
 const beaconInstructions=!cancel&&searchId==='SD098'&&g.campaign?.currentQuest==='Q003';
 if(beaconInstructions&&(p.hero!==hero||p.round!==Number(g.round)||p.tileKey!==enemyWorld1074.key(statusRules33627.position(g,hero)))){
  return {error:'Resolve the current Beacon Instructions at the Search Location.'};
 }
 const packCache=!cancel&&!manifest&&searchPackCache1061.handles(searchId);
 const abandonedPack=packCache&&searchId===searchPackCache1061.packId;
 let packCards,packPayment;
 if(packCache){
  const position=statusRules33627.position(g,hero);
  if(p.hero!==hero||p.round!==Number(g.round||1)||!position||p.tileKey!==enemyWorld1074.key(position)||
     !tile||tile.revealed===false||tile.unrevealed||tile.faceDown||!p.free&&(tile.enemies||[]).some(enemy=>Number(enemy.hp)>0)||
     !searchPackCache1061.eligible(searchId,tile))return {error:'Resolve the current Search at its eligible Location.'};
  if(abandonedPack){
   packCards=heroCardZones3310(g,hero);
   if(!p.packChoice1061){
    if(cmd.packChoice1061)return {error:'Open the current Abandoned Pack before choosing its cost.'};
    const loot=searchPackCache1061.drawLoot(g,hero,tile,count=>crypto.randomInt(count));
    searchPackCache1061.prepareHand(packCards,()=>crypto.randomUUID());
    writeHeroCardZones3310(g,hero,packCards);
    p.packChoice1061={token:crypto.randomUUID(),loot};
    if(loot.dragonlordsHoard1061)r.goldContext1067={source:'Loot acquisition',hero,cardId:'LT153',detail:'Dragonlord’s Hoard'};
    return {changed:true,fullStateChanged:true,resourceChanged:true,pending:clone3301(p),packCacheReward1061:{loot}};
   }
   packPayment=searchPackCache1061.payment(p.packChoice1061,cmd.packChoice1061,packCards);
   if(!packPayment)return {error:'Choose a current hand card or lose 5 Gold for this Abandoned Pack.'};
  }
 }
 const woundedHunter=!cancel&&!manifest&&searchId===woundedHunter1061.cardId;
 let hunterResult;
 if(woundedHunter){
  const position=statusRules33627.position(g,hero);
  if(p.hero!==hero||p.round!==Number(g.round||1)||!position||p.tileKey!==enemyWorld1074.key(position)||
     !C1058.eligible({elig:woundedHunter1061.terrain},searchSite)||tile.revealed===false||tile.unrevealed||tile.faceDown||
     !p.free&&(tile.enemies||[]).some(enemy=>Number(enemy.hp)>0)){
   return {error:'Resolve Wounded Hunter at its eligible Forest, Hills or Road Location.'};
  }
  const choice=cmd.woundedHunterChoice1061;
  const canHelp=ensureTurnAuthority3300(r)?.turnHero===hero&&woundedHunter1061.canHelp(g,hero,getHeroActions3300(g,hero));
  hunterResult=woundedHunter1061.resolve(g,p,choice,{canHelp,token:choice?.kind==='help'?crypto.randomUUID():null});
  if(hunterResult.error)return hunterResult;
  if(hunterResult.paid)r.goldContext1067={source:'Search reward',hero,cardId:searchId,detail:'Wounded Hunter'};
  if(hunterResult.stage!=='done')return {changed:!!hunterResult.paid,pending:clone3301(p),woundedHunter1061:hunterResult,
   ...(hunterResult.paid?{resourceChanged:true,fullStateChanged:true}:{})};
 }
 const quietDiscovery=!cancel&&!manifest&&searchId==='SD045';
 if(quietDiscovery&&(
  p.hero!==hero||p.round!==Number(g.round||1)||!tile||tile.revealed===false||tile.unrevealed||tile.faceDown||
  !p.free&&(p.tileKey!==enemyWorld1074.key(statusRules33627.position(g,hero))||(tile.enemies||[]).some(enemy=>Number(enemy.hp)>0))
 ))return {error:'Resolve Quiet Discovery at the current Search Location.'};
 const settlesStats=!cancel&&!manifest&&cmd.canonicalSearchStats1061===true&&roomSearchStats1061.has(searchId)&&getHeroActions3300(g,hero)===0;
 if(settlesStats&&(p.hero!==hero||p.round!==Number(g.round)||!tile||!p.free&&
    p.tileKey!==enemyWorld1074.key(statusRules33627.position(g,hero))))return {error:'Resolve the current Search at its Location.'};
 if(paysSearchGold){
  const position=statusRules33627.position(g,hero);
  if(p.hero!==hero||p.round!==Number(g.round||1)||!position||p.tileKey!==enemyWorld1074.key(position)||
     !tile||tile.revealed===false||tile.unrevealed||tile.faceDown||!p.free&&(tile.enemies||[]).some(enemy=>Number(enemy.hp)>0)||
     !searchGoldRewards1061.eligible(searchId,searchSite))return {error:'Resolve the current Search at its eligible Location.'};
 }
 const signal=!manifest&&searchId===goblinSignal1061.searchCardId;
 const ambushSearch=!cancel&&!manifest&&searchId==='SD062';
 const warPartySearch=!cancel&&!manifest&&searchId==='SD072';
 const directTravelSearch=!cancel&&!manifest&&Object.hasOwn(directTravelSearchModifier,searchId);
 const suppressedTravelSearch=!cancel&&!manifest?encounterDeck33624.suppressedSearchTravel(g,searchId):null;
 const goblinTrap=!cancel&&!manifest&&searchId==='SD050';
 const paysBeforeTravel=paysSearchGold&&searchGoldRewards1061.beforeTravel(searchId);
 const villageScout=!cancel&&!manifest&&searchId==='SD081';
 if(villageScout){
  const position=statusRules33627.position(g,hero);
  if(p.hero!==hero||p.round!==Number(g.round||1)||!position||p.tileKey!==enemyWorld1074.key(position)||
     !C1058.eligible({elig:['Any Outdoor']},searchSite)||tile.revealed===false||tile.unrevealed||tile.faceDown||
     !p.free&&(tile.enemies||[]).some(enemy=>Number(enemy.hp)>0)){
   return {error:'Resolve Village Scout at its eligible Outdoor Location.'};
  }
 }
 const inscription=!cancel&&!manifest&&searchId==='SD095';
 if(inscription){
  const position=statusRules33627.position(g,hero);
  if(p.hero!==hero||p.round!==Number(g.round||1)||!position||p.tileKey!==enemyWorld1074.key(position)||
     !C1058.eligible({elig:C1058.oldKingdomInscriptionTerrain},searchSite)||tile.revealed===false||tile.unrevealed||tile.faceDown||
     !p.free&&(tile.enemies||[]).some(enemy=>Number(enemy.hp)>0)){
   return {error:'Resolve Old Kingdom Inscription at its eligible Ruins, Crypt, or Ancient Location.'};
  }
 }
 const enemyScouts=directTravelSearch&&searchId==='SD074';
 if(enemyScouts){
  const position=statusRules33627.position(g,hero);
  if(p.hero!==hero||p.round!==Number(g.round||1)||!position||p.tileKey!==enemyWorld1074.key(position)||
     !C1058.eligible({elig:['Any Outdoor']},searchSite)||tile.revealed===false||tile.unrevealed||tile.faceDown||
     !p.free&&(tile.enemies||[]).some(enemy=>Number(enemy.hp)>0)){
   return {error:'Resolve Enemy Scouts at its eligible Outdoor Location.'};
  }
 }
 const unnaturalSilence=directTravelSearch&&searchId==='SD071';
 if(unnaturalSilence&&(!C1058.eligible({elig:['Forest','Ruins','Cave']},searchSite)||
  tile.revealed===false||tile.unrevealed||tile.faceDown||!p.free&&(tile.enemies||[]).some(enemy=>Number(enemy.hp)>0))){
  return {error:'Resolve Unnatural Silence at an eligible Forest, Ruins, or Cave Location.'};
 }
 const preparedAmbush=directTravelSearch&&searchId==='SD075';
 if(preparedAmbush){
  const position=statusRules33627.position(g,hero);
  if(p.hero!==hero||p.round!==Number(g.round||1)||!position||p.tileKey!==enemyWorld1074.key(position)||
     !C1058.eligible({elig:preparedAmbush1061.eligible},searchSite)||tile.revealed===false||tile.unrevealed||tile.faceDown||
     !p.free&&(tile.enemies||[]).some(enemy=>Number(enemy.hp)>0)){
   return {error:'Resolve Prepared Ambush at its eligible Forest, Road, or Ruins Location.'};
  }
 }
 if(directTravelSearch&&searchTravelGold1061.handles(searchId)&&
    (!searchTravelGold1061.eligible(searchId,searchSite)||tile.revealed===false||tile.unrevealed||tile.faceDown||
     !p.free&&(tile.enemies||[]).some(enemy=>Number(enemy.hp)>0)))return {error:'Resolve the current Search at its eligible Location.'};
 if(signal&&!cancel&&(p.hero!==hero||p.round!==Number(g.round||1)||!p[goblinSignal1061.tokenKey]||cmd[goblinSignal1061.tokenKey]!==p[goblinSignal1061.tokenKey]||!goblinSignalSearchTile1061(g,hero,p.tileKey)))return {error:'Resolve the current Goblin Signal Flags Search at its Location.'};
 let crateChoice=null;
 if(oldSupplyCrate){
  if(!p.oldSupplyCrateToken||cmd.oldSupplyCrateToken!==p.oldSupplyCrateToken)return {error:'Use the current Old Supply Crate Search prompt.'};
  crateChoice=manifest?'manifest':cmd.oldSupplyCrateChoice;
  if(!manifest&&!['gold','loot'].includes(crateChoice))return {error:'Choose 20 Gold or one Loot card from the Old Supply Crate.'};
 }
 const special=manifest?null:(C1058.settleSearch(g,p,cancel,shuffle3305)||C1058.settleDirect(g,p,cancel,shuffle3305));if(special?.error)return special;if(special?.pending){r.explorePending3305[hero]=special.pending;return {...special,resourceChanged:true};}
 let signalEncounter;
 if(signal&&!cancel&&!suppressedTravelSearch){
  const [x,y]=p.tileKey.split(',').map(Number);
  signalEncounter=drawEncounter3305(r,hero,{source:'Search Card',origin:{x,y,hero,searchSeverityMod:1},worldModifier:goblinSignal1061.rolledModifier(g,tile)},p);
  if(signalEncounter.error)return signalEncounter;
  if(signalEncounter.pending.severityMode==='rolled'&&Object.hasOwn(g,'searchNextEncounterMod'))g.searchNextEncounterMod=0;
 }
 let searchEncounter,beforeTravelReward,searchStats,travelUnavailable,trapQuestDefeat;
 if(suppressedTravelSearch||ambushSearch||warPartySearch||directTravelSearch){
  const position=statusRules33627.position(g,hero);
  if(p.hero!==hero||p.round!==Number(g.round||1)||!position||p.tileKey!==`${position.x},${position.y}`){
   return {error:'Resolve the current Search at its Location.'};
  }
  const authoredTerrain=authoredSearchEncounterTerrain3305.get(searchId);
  if(authoredTerrain&&!C1058.eligible({elig:authoredTerrain},searchSite))return {error:'Resolve the current Search at its eligible Location.'};
  if(goblinTrap){
   if(!tile||tile.revealed===false||tile.unrevealed||tile.faceDown||!p.free&&(tile.enemies||[]).some(enemy=>Number(enemy.hp)>0))
    return {error:'Resolve Goblin Trap at its eligible Location.'};
   const amount=statusRules33627.heroDamage(g,hero,1,{damageSource1061:p.card.name});
   if(heroDefeated3300(g,hero))statusRules33627.markHeroDefeated(g,hero);
   searchStats={name:p.card.name,damage:[{hero,amount}],actions:0};
   if(goblinTrapQuestDefeat1061(g)){
    trapQuestDefeat=g.goblinTrapQuestDefeat1061={quest:g.campaign.currentQuest,round:g.round};
   }
  }
  if(paysBeforeTravel)beforeTravelReward=searchGoldRewards1061.award(g,searchId,tile,
   ()=>drawSearchLoot3305(g,hero,tile,{physical:true}));
  if(!trapQuestDefeat&&suppressedTravelSearch){
   if(!tile||tile.revealed===false||tile.unrevealed||tile.faceDown||!p.free&&(tile.enemies||[]).some(enemy=>Number(enemy.hp)>0))
    return {error:'Resolve the current Search at its eligible Location.'};
   if(suppressedTravelSearch.gold){
    g.gold=Number(g.gold||0)+suppressedTravelSearch.gold;
    r.goldContext1067={source:'Search reward',hero,cardId:searchId,detail:p.card.name};
   }
  }else if(!trapQuestDefeat){
   const prior=Number(g.searchNextEncounterMod||0),world=Number((g.campaign?.activeEvent||'WE001')==='WE001');
   const printed=warPartySearch?2:directTravelSearch?directTravelSearchModifier[searchId]:0;
   const worldModifier=ambushSearch?world+(Number.isSafeInteger(prior)?prior:0):goblinSignal1061.rolledSearchContextModifier(g,tile)+printed;
   const origin={x:position.x,y:position.y,hero,...(!ambushSearch?{searchSeverityMod:printed}:{})};
   searchEncounter=drawEncounter3305(r,hero,{source:'Search Card',origin,worldModifier},p);
   if(searchEncounter.error){
    if(!(goblinTrap||paysBeforeTravel||searchId==='SD073')||!['Encounter Deck is empty.','No eligible Travel Encounter is available at this Location.'].includes(searchEncounter.error))return searchEncounter;
    travelUnavailable=true;searchEncounter=undefined;
   }
   if(searchEncounter?.pending?.severityMode==='rolled'&&Object.hasOwn(g,'searchNextEncounterMod'))g.searchNextEncounterMod=0;
  }
 }
 if(manifest)locationQuest33627.claimQ002Manifest(g,tile);
 const crateReward=crateChoice==='manifest'?{kind:'manifest'}:crateChoice?settleOldSupplyCrate3305(g,hero,tile,crateChoice):null;
 const hiddenCacheReward=!cancel&&!manifest&&cmd.canonicalHiddenCache1061===true&&exploreCardKey3305(p.card)==='SD001'?
  drawSearchLoot3305(g,hero,tile,{cache:true,sourceTag:'Hidden Cache'}):null;
 const searchGoldReward=beforeTravelReward||(paysSearchGold?searchGoldRewards1061.award(g,searchId,tile,
  ()=>drawSearchLoot3305(g,hero,tile,{physical:true})):null);
 if(searchGoldReward){
  if(tile.id==='L036'&&!tile.wellStockedCabinUsed){
   tile.wellStockedCabinUsed=true;
   searchGoldReward.cabinLoot=drawSearchLoot3305(g,hero,tile,{physical:true,itemOnly:true}).itemId;
  }
  r.goldContext1067={source:'Search reward',hero,cardId:searchId,detail:searchGoldReward.name};
 }
 if(crateReward?.kind==='gold')r.goldContext1067={source:'Search reward',hero,cardId:'SD004',detail:'Old Supply Crate'};
 if(crateReward?.dragonlordsHoard1061||hiddenCacheReward?.dragonlordsHoard1061)r.goldContext1067={source:'Loot acquisition',hero,cardId:'LT153',detail:'Dragonlord’s Hoard'};
 let packCacheReward;
 if(packCache){
  const roll=count=>crypto.randomInt(count);
  if(abandonedPack){
   const payment=searchPackCache1061.pay(g,packCards,packPayment);
   writeHeroCardZones3310(g,hero,packCards);
   packCacheReward={payment};
   if(payment.kind==='gold')r.goldContext1067={source:'Search cost',hero,cardId:searchId,detail:p.card.name};
  }else{
   const recovered=withEnemyRules1074(g,()=>searchPackCache1061.recover(g,hero));
   packCacheReward={recovered,loot:searchPackCache1061.drawLoot(g,hero,tile,roll)};
  }
  const cabinLoot=searchPackCache1061.cabinLoot(g,hero,tile,p.consumeSearch,roll);
  if(cabinLoot)packCacheReward.cabinLoot=cabinLoot;
  if(packCacheReward.loot?.dragonlordsHoard1061||cabinLoot?.dragonlordsHoard1061)r.goldContext1067={source:'Loot acquisition',hero,cardId:'LT153',detail:'Dragonlord’s Hoard'};
 }
 if(!cancel&&p.consumeSearch!==false&&tile)tile.searchCount=Math.min(Number(tile.searchLimit??999),Number(tile.searchCount||0)+1);
 const hiddenCellar=!cancel&&tile?.id==='L075'&&p.hero===hero&&p.round===Number(g.round||1)&&
  partyResourceSources1058.questLedgerSearch(g,hero,p.tileKey);
 const merchant=!cancel&&!manifest&&merchantTerrain33627.searchOffer(g,p);
 if(debris)scatteredDebris1061.settle(g,p,{cancel,shuffle:shuffle3305,skipped:p.skipped});
 else if(!special&&!cancel&&searchId==='SD045')C1058.bottomQuietDiscovery(g,p.card,p.skipped||[],shuffle3305);
 else if(!special&&!cancel&&searchId===woundedHunter1061.cardId)woundedHunter1061.discard(g,p,p.skipped||[],shuffle3305);
 else if(!special)g.searchDeck=shuffle3305([...(g.searchDeck||[]),...(p.skipped||[]),p.card]);
 const beforeEvidence1058=partyResources1058.balances(g).evidence,evidence1058=awardSearchEvidence1058(g,p,cancel),suspicion1058=C1058.evidenceGain(g,beforeEvidence1058,'search');
 const killer1058=partyResourceSources1058.exposeKiller(g);if(killer1058)ensureEnemyIds3301(g,r);
 if(!signalEncounter&&!searchEncounter)delete r.explorePending3305[hero];
 const beacon=!cancel&&tile?.id==='L187'&&locationQuest33627.releaseQ056BeaconVault(g,{pendingByHero:r.explorePending3305});
 const moveCard=!cancel&&!manifest&&exploreCardKey3305(p.card);
 const protectsSearch=!goblinTrap&&!settlesStats&&oneDamageSearch1061.has(moveCard)&&p.hero===hero&&p.round===Number(g.round)&&
  p.tileKey===enemyWorld1074.key(statusRules33627.position(g,hero));
 const protectedByReinforced=[];
 if(protectsSearch){
  const targets=moveCard==='SD051'?party3300(g).filter(h=>p.tileKey===enemyWorld1074.key(statusRules33627.position(g,h))):[hero];
  for(const h of targets)if(statusRules33627.damageArmor1061(g,h,1)===0)protectedByReinforced.push(h);
 }
 if(settlesStats){
  const targets=searchId==='SD044'?[]:searchId==='SD051'?
   party3300(g).filter(h=>!heroDefeated3300(g,h)&&p.tileKey===enemyWorld1074.key(statusRules33627.position(g,h))):[hero];
  const damage=targets.map(h=>({hero:h,amount:statusRules33627.heroDamage(g,h,1)}));
  for(const h of targets)if(heroDefeated3300(g,h))statusRules33627.markHeroDefeated(g,h);
  const actions=searchId==='SD044'?statusRules33627.additionalActions(statusRules33627.body(g,hero),1):searchId==='SD049'?-1:0;
  searchStats={name:p.card.name,damage,actions};
 }
 let poisonousSpores;
 if(poisonousSporesSearch){
  const ignored=g.campaign?.currentQuest==='Q039'&&blightRules33624.spendBloomward(g,'SD048');
  const poisoned=!ignored&&withEnemyRules1074(g,()=>enemyWorld1074.apply(g,{type:'status',targetId:hero,status:'Poisoned',
   sourceId:'SD048',ability:'Poisonous Spores',duration:'untilRemoved'}));
  poisonousSpores={ignored,poisoned};
 }
 if(grantsShortcut)searchShortcut1061.grant(g,hero);
 if(moveCard==='SD022'&&(!mechanics33621.equipped(g,hero,'EQ025')||verifiedAttackTurn1061(g,hero)))holdSearchMove1061(g,hero,moveCard);
 let quietDiscoveryReward;
 if(quietDiscovery){
  const drawn=healingSummons33627.draw(g,hero,1,{random:()=>crypto.randomInt(0,0x100000000)/0x100000000});
  const cabinLoot=searchPackCache1061.cabinLoot(g,hero,tile,p.consumeSearch,count=>crypto.randomInt(count));
  if(cabinLoot?.dragonlordsHoard1061)r.goldContext1067={source:'Loot acquisition',hero,cardId:'LT153',detail:'Dragonlord’s Hoard'};
  quietDiscoveryReward={drawn,...(cabinLoot?{cabinLoot}:{})};
 }
 const inscriptionReward=inscription?withEnemyRules1074(g,()=>
  C1058.oldKingdomInscription(g,hero,tile,()=>crypto.randomInt(0,0x100000000)/0x100000000)):null;
 const silenceDraws=unnaturalSilence&&searchEncounter?.pending?C1058.unnaturalSilence(g,()=>crypto.randomInt(0,0x100000000)/0x100000000):null;
 const bonesGuard=searchId==='SD068'&&searchEncounter?.pending?C1058.scatteredBones(g,searchEncounter.pending.card,
  {actor:hero,random:()=>crypto.randomInt(0,0x100000000)/0x100000000}):[];
 const travelSearch=searchEncounter?{pending:searchEncounter.pending,...(directTravelSearch?{directTravelSearch:searchId}:
  {[warPartySearch?'goblinWarPartySearch1061':'ambushSearch1061']:true})}:{};
 const beaconDiscount=beaconInstructions&&locationQuest33627.grantBeaconInstructions(g);
 return {
  changed:true,cancelled:cancel,...travelSearch,
  ...(trapQuestDefeat?{goblinTrapQuestDefeat1061:trapQuestDefeat}:{}),
  ...(travelUnavailable?{directTravelSearch:searchId,travelUnavailable:true}:{}),
  ...(!trapQuestDefeat&&suppressedTravelSearch?{suppressedTravelSearch,fullStateChanged:true,resourceChanged:!!suppressedTravelSearch.gold}:{}),
  ...(beaconDiscount?{beaconInstructions1061:true,fullStateChanged:true}:{}),
  ...(hunterResult?{woundedHunter1061:hunterResult,fullStateChanged:true,...(hunterResult.paid?{resourceChanged:true}:{})}:{}),
  ...(villageScout?{villageScout1061:C1058.grantVillageScout(g),fullStateChanged:true}:{}),
  ...(silenceDraws?{unnaturalSilenceDraws1061:silenceDraws,heroChanged:true,fullStateChanged:true}:{}),
  ...(bonesGuard.length?{scatteredBones1061:bonesGuard,heroChanged:true,fullStateChanged:true}:{}),
  ...(inscriptionReward?{oldKingdomInscription1061:inscriptionReward,heroChanged:true,fullStateChanged:true}:{}),
  ...(quietDiscoveryReward?{quietDiscovery1061:quietDiscoveryReward,heroChanged:true,resourceChanged:true,fullStateChanged:true}:{}),
  ...(preparedAmbush&&(suppressedTravelSearch||searchEncounter?.pending)&&preparedAmbush1061.begin(g)?{preparedAmbush1061:true,fullStateChanged:true}:{}),
  ...(packCacheReward?{packCacheReward1061:packCacheReward,fullStateChanged:true,resourceChanged:true,heroChanged:!abandonedPack}:{}),
  ...(searchStats?{searchStats1061:searchStats,fullStateChanged:true,heroChanged:true}:{}),
  ...(poisonousSpores?{poisonousSpores,fullStateChanged:true,heroChanged:true}:{}),
  ...(protectedByReinforced.length?{reinforcedSearch1061:protectedByReinforced}:{}),
  ...(signalEncounter?{[goblinSignal1061.pendingKey]:true,pending:signalEncounter.pending}:{}),
  ...(crateReward?{oldSupplyCrateReward:crateReward,resourceChanged:true}:{}),
  ...(hiddenCacheReward?{hiddenCacheReward,resourceChanged:true}:{}),
  ...(searchGoldReward?{searchGoldReward,resourceChanged:true}:{}),
  ...(manifest?{q002ManifestAward1061:true}:{}),
  ...(manifest||special||suspicion1058.changed?{resourceChanged:true,fullStateChanged:true}:{}),
  ...(merchant?{lostMerchant1061:merchant,resourceChanged:true,fullStateChanged:true}:{}),
  ...(evidence1058?.granted?{resourceChanged:true,evidenceGranted1058:evidence1058.granted}:{}),
  ...(killer1058?{combatChanged:true,fullStateChanged:true}:{}),
  ...(beacon?.changed||hiddenCellar?{fullStateChanged:true}:{}),
 };
}
function parseFixedSeverity3305(v){if(v===null||v===undefined||v==='')return null;const m=String(v).match(/\d+/);return m?Math.max(1,Number(m[0])):null}
function quietRoadRollBonus3305(g){
 const modifier=Number(g.searchNextEncounterMod||0);
 return Number.isSafeInteger(modifier)&&modifier>0?modifier:0;
}
function encounterDrawTileKey3305(source,origin,actor,searchTileKey){
 if(source==='First Visit')return String(origin?.firstVisitTileKey||`${Math.trunc(Number(origin?.x)||0)},${Math.trunc(Number(origin?.y)||0)}`);
 return searchTileKey||`${origin?.x??actor?.x??0},${origin?.y??actor?.y??0}`;
}
function drawEncounter3305(r,hero,cmd,searchPending=null,followUpSeverity=null){
 if(woundedHunterInspectionPending1061(r))return {error:'Finish the Wounded Hunter inspection before drawing an Encounter.'};
 const g=gameFromRoom3300(r),prior=r.explorePending3305?.[hero];if(prior&&prior!==searchPending)return {error:'This Hero already has a room-owned prompt pending.'};
 if(scoutPatrol1061.watchtowerPending(g))return {error:'Finish the Watchtower Patrol Encounter Deck choice before drawing.'};
 const source=String(cmd.source||'Encounter'),origin=clone3301(cmd.origin||{});
 const actor=locationQuest33627.pos(g,hero),encounterTileKey=encounterDrawTileKey3305(source,origin,actor,searchPending?.tileKey);
 const firstVisitTileKey=source==='First Visit'?encounterTileKey:'';
 if(encounterDeck33624.suppressesOrdinaryTravel(g,source)){
  if(!firstVisitTileKey)return {changed:false,skipped:true};
  return firstVisit3305(r,{hero,tileKey:firstVisitTileKey});
 }
 if(g.campaign?.currentQuest==='Q035'&&g.tiles?.[firstVisitTileKey]?.id==='L122'){
  return {error:'The Worldforge Core has no random First Visit Encounter.'};
 }
 if(locationQuest33627.suppressesFinaleEncounter(g,g.tiles?.[firstVisitTileKey])||
    (actor&&locationQuest33627.suppressesFinaleEncounter(g,g.tiles?.[`${actor.x},${actor.y}`])))return {error:'This finale Location has no random Travel Encounter.'};
 const skip=hotfix1067.hiddenTrailTravelSource(source)&&hotfix1067.hiddenTrailPending(g);
 if(firstVisitTileKey){
   const t=g.tiles?.[firstVisitTileKey];if(!t)return {error:'First Visit Location is not revealed in the room.'};
   if(skip||firstVisitCache1061.isCache(t)){
    if(!actor||`${actor.x},${actor.y}`!==firstVisitTileKey||t.revealed===false||t.unrevealed||t.faceDown||t.enc!==true){
     return {error:'Enter this revealed Location to begin its First Visit Encounter.'};
    }
    if(firstVisitCache1061.entries(g)[t.id])return {error:'This Location has already begun its First Visit Encounter.'};
    Object.assign(origin,{x:actor.x,y:actor.y,hero});
   }
   const isHazard=card=>encounterEffects1070.protectedHazard(card?.id);
   const nextCard=g.encDeck?.[merchantTerrain33627.eligibleEncounterIndex(g.encDeck,t)];
   const regionalHazard=nextCard?isHazard(nextCard):g.encDiscard?.some(isHazard);
   if(regionalHazard&&(!actor||`${actor.x},${actor.y}`!==firstVisitTileKey||t.revealed===false||t.unrevealed||t.faceDown))return {error:'Enter the revealed Location before drawing its Hazard.'};
   if(regionalHazard)Object.assign(origin,{x:actor.x,y:actor.y,hero});
   if(t.visited||Object.values(r.explorePending3305||{}).some(p=>p?.firstVisitTileKey===firstVisitTileKey))return {error:'First Visit has already been resolved or is pending for this Location.'};
   if(t.id==='L014'&&!firstVisit1061.headstoneCanBegin(g,firstVisitTileKey,hero)){
    const receipt=g.healingEntries33627?.[hero];
    const entry=receipt?.actor===hero&&receipt.tileKey===firstVisitTileKey&&receipt.round===g.round&&
     firstVisit1061.headstoneEntry(g,firstVisitTileKey,hero,{makeEnemy:encounterEnemy1070});
    if(entry?.spawned){
     ensureEnemyIds3301(g,r);
     return {changed:true,blocked:true,combatChanged:true,fullStateChanged:true};
    }
    if(!firstVisit1061.headstoneCanBegin(g,firstVisitTileKey,hero))return {error:'Disturbed Graves — enter the cleared Cemetery again to begin its First Visit.'};
   }
   if((t.enemies||[]).some(e=>Number(e?.hp||0)>0))return {error:'First Visit cannot begin while an Enemy is already in the Location.'};
 }
 if(skip&&hotfix1067.consumeHiddenTrail(g,source)){
  if(firstVisitTileKey){
   firstVisit1061.entry(g,firstVisitTileKey,hero,{roomEntry:true});
   g.tiles[firstVisitTileKey].visited=true;
   delete g.forceNextEncounterSeverity320;
  }
  (g.adventureLog??=[]).unshift('Hidden Trail: Travel Encounter skipped.');
  return {changed:true,skipped:true,fullStateChanged:true};
 }
 const encounterLocation=g.tiles?.[encounterTileKey];
 const encounterDeck=g.encDeck||[];
 let index=merchantTerrain33627.eligibleEncounterIndex(encounterDeck,encounterLocation);
 if(index<0){
  const discard=g.encDiscard||[];
  if(!encounterDeck.length&&!discard.length)return {error:'Encounter Deck is empty.'};
  if(merchantTerrain33627.eligibleEncounterIndex(discard,encounterLocation)<0)return {error:'No eligible Travel Encounter is available at this Location.'};
  g.encDeck=[...encounterDeck,...shuffle3305(discard)];g.encDiscard=[];
  index=merchantTerrain33627.eligibleEncounterIndex(g.encDeck,encounterLocation);
 }
 const searchId=exploreCardKey3305(searchPending?.card);
 if(searchId==='SD073')index=encounterDeck33624.beastTerritoryDrawIndex(g.encDeck,index,
  deck=>merchantTerrain33627.eligibleEncounterIndex(deck,encounterLocation));
 const [card]=g.encDeck.splice(index,1),printedHazard=['EN007','EN010','EN021'].includes(card.id);
 if(merchantTerrain33627.regionalTerrainEncounter(card.id)){
  const [x,y]=encounterTileKey.split(',').map(Number);
  Object.assign(origin,{x,y,hero});
 }
 const forced=followUpSeverity??(firstVisitTileKey?g.forceNextEncounterSeverity320:printedHazard&&!searchPending?undefined:cmd.fixedSeverity);
 const fixed=parseFixedSeverity3305(forced??card.fixedSeverity??card.severity),base=fixed===null?crypto.randomInt(1,7):null;
 // Canonical Search continuations already include this saved roll modifier.
 const quietRoadBonus=fixed===null&&!searchPending?quietRoadRollBonus3305(g):0;
 const event=g.campaign?.activeEvent||'WE001';
 const worldModifier=printedHazard&&!searchPending?Number(event==='WE001'):Math.trunc(Number(cmd.worldModifier||0));
 const mod=fixed===null?worldModifier+quietRoadBonus+scoutPatrol1061.takeRollBonus(g):0;
 if(quietRoadBonus)g.searchNextEncounterMod=0;
 if(fixed===null)scoutPatrol1061.forgetQuietRoadIncreases(g);
 const ambush=lightingLoot1061.searchAmbush(g,searchId,card,hero,searchPending?.tileKey);
 const regionalPressure=encounterEffects1070.regionalPressure(g,card,fixed===null?'rolled':'fixed');
 if(encounterEffects1070.protectedHazard(card.id)&&actor&&!firstVisitTileKey)Object.assign(origin,{x:actor.x,y:actor.y,hero});
 const fixedSearchModifier=Number(searchId==='SD071'||searchId==='SD075')-Number(searchId==='SD066');
 const villageScoutReduction=C1058.takeVillageScout(g);
 const severity=C1058.reduceVillageScoutSeverity(
  (fixed===null?Math.max(1,base+mod):Math.max(1,fixed+fixedSearchModifier))+regionalPressure+(ambush?.modifier||0),
  villageScoutReduction);
 const text=severity<=2?card.a:severity<=4?card.b:severity<=6?card.c:card.d;
 const mechanics=mechanics33621.state(g);mechanics.encounterSerial=Number(mechanics.encounterSerial||0)+1;
 const pending={kind:'encounter',hero,effectSeed1070:crypto.randomBytes(12).toString('hex'),encounterSerial33621:mechanics.encounterSerial,round:Number(g.round||1),card:clone3301(card),source,origin,severity,baseRoll:base,worldModifier:mod,fixedSeverity:fixed,severityMode:fixed===null?'rolled':'fixed',text};
 if(villageScoutReduction)pending.villageScoutReduction1061=villageScoutReduction;
 if(searchId===goblinSignal1061.searchCardId)pending[goblinSignal1061.pendingKey]=goblinSignal1061.stamp(g,searchPending);
 if(searchId==='SD074')pending.enemyScouts1061={owner:hero,decision:null};
 searchTravelGold1061.link(g,pending,searchId);
 if(ambush)pending.ambush1061=ambush;
 if(regionalPressure)pending.regionalPressure1070=regionalPressure;
 if(firstVisitTileKey){pending.firstVisitTileKey=firstVisitTileKey;if(g.healingEntries33627?.[hero]?.firstVisit1063)pending.firstVisit1063=true;firstVisit1061.entry(g,firstVisitTileKey,hero,{waiting:true,roomEntry:true});if(forced!=null)delete g.forceNextEncounterSeverity320;}
 r.explorePending3305[hero]=pending;return {changed:true,pending:clone3301(pending),...(quietRoadBonus||villageScoutReduction?{fullStateChanged:true}:{})};
}
function truePaths33621(r,hero,cmd){
 const g=gameFromRoom3300(r),p=r.explorePending3305?.[hero];
 if(!mechanics33621.equipped(g,hero,'EQ103')||p?.kind!=='encounter'||p.severityMode!=='rolled'||p.ancientWisdom1061)return {error:'True Paths needs an equipped Lantern and an eligible rolled Travel Encounter.'};
 if(p.forewarned1058)return {error:'Forewarned has finalized this Encounter Severity.'};
 if(p.enemyScouts1061?.decision)return {error:'Enemy Scouts has finalized this Encounter Severity.'};
 if(cmd.op==='ENCOUNTER_REROLL'){if(p.truePaths33621)return {error:'True Paths was already used for this Encounter.'};p.truePaths33621={original:p.baseRoll,reroll:crypto.randomInt(1,7),chosen:null};return {changed:true,pending:clone3301(p)}}
 const offer=p.truePaths33621;if(!offer||offer.chosen!==null||!['original','reroll'].includes(cmd.keep))return {error:'Choose an offered True Paths roll once.'};
 offer.chosen=cmd.keep;p.baseRoll=offer[cmd.keep];p.severity=C1058.reduceVillageScoutSeverity(Math.max(1,p.baseRoll+p.worldModifier)+(p.ambush1061?.modifier||0)+encounterEffects1070.pressureModifier(p),p.villageScoutReduction1061);p.text=p.severity<=2?p.card.a:p.severity<=4?p.card.b:p.severity<=6?p.card.c:p.card.d;return {changed:true,pending:clone3301(p)};
}
function blightGarrukContext1061(r,actor,choice){
 const g=gameFromRoom3300(r),p=r.explorePending3305?.[actor],t=ensureTurnAuthority3300(r);
 if(!r.adventureStarted||p?.kind!=='encounter'||p.card?.id!=='EN061'||actor==='Garruk'||t?.resolving||
    t?.turnHero!==actor&&p.firstVisit1063!==true||t?.phase!=='Hero Phase'||heroDefeated3300(g,actor))return null;
 const preview=blightRules33624.preview(g,p,choice);
 if(!preview.ok||preview.plan.actor!==actor)return null;
 const expected=blightOutcome33624.canonicalTooAngry(g,preview.plan);
 if(expected.error)return null;
 return {p,receipt:expected.receipt,stamp:JSON.stringify([tooAngryToFall1061.scope(g),p.encounterSerial33621,expected.receipt])};
}
function offerBlightGarruk1061(rn,ws,offer){
 if(ws?.role!=='Garruk')return;
 send(ws,{type:'BLIGHT_GARRUK_CHOICE_OFFER1061',room:rn,from:'SERVER',data:{challenge:offer.challenge,actor:offer.actor}});
}
function replyBlightGarruk1061(rn,ws,id,offer,error){
 if(!ws)return;
 send(ws,{type:'BLIGHT_GARRUK_CHOICE_RESULT1061',room:rn,from:'SERVER',data:{id,...(error?{error}:{
  challenge:offer?.challenge||null,cardUid:offer?.accepted===true?offer.receipt.cardUid:null,
 })}});
}
function blightGarrukChoiceCommand1061(r,rn,ws,type,cmd){
 const id=typeof cmd.id==='string'&&cmd.id.length<=200?cmd.id:null;
 const existing=r.latestState?.[blightGarrukOfferField1061];
 if(type==='BLIGHT_GARRUK_CHOICE_RESPONSE1061'){
  if(ws.role!=='Garruk'||!existing||existing.challenge!==cmd.challenge||typeof cmd.accept!=='boolean')return;
  const requester=[...r.clients].find(peer=>peer.joinReady&&peer.readyState===1&&peer.role===existing.actor);
  const context=blightGarrukContext1061(r,existing.actor,existing.choice);
  if(!context||context.stamp!==existing.stamp){replyBlightGarruk1061(rn,requester,existing.requestId,null,'The Blight hit changed before Garruk’s choice. Resolve the Encounter again.');return}
  if(typeof existing.accepted==='boolean'){replyBlightGarruk1061(rn,requester,existing.requestId,existing);return}
  const offer={...existing,accepted:cmd.accept};
  r.latestState[blightGarrukOfferField1061]=offer;
  if(!saveRoomState(rn,r.latestState)){
   r.latestState[blightGarrukOfferField1061]=existing;
   replyBlightGarruk1061(rn,requester,existing.requestId,null,'Garruk’s Reaction decision could not be saved.');
   return;
  }
  replyBlightGarruk1061(rn,requester,offer.requestId,offer);
  return;
 }
 if(!id)return;
 ensureExploreStore3305(r);ensureResourceStore3310(r);ensureHeroStore3303(r);
 const context=blightGarrukContext1061(r,ws.role,cmd.blightChoice||{});
 if(!context||Number(cmd.encounterSerial33621)!==Number(context.p.encounterSerial33621)||
    Number(cmd.baseExploreSeq)!==Number(r.exploreSeq3305)||Number(cmd.baseResourceSeq)!==Number(r.resourceSeq3310)||
    Number(cmd.baseHeroSeq)!==Number(r.heroSeq3303)||cmd.proof?.cardUid!==context.receipt.cardUid||
    cmd.proof.lossId!==context.receipt.lossId||cmd.proof.before!==context.receipt.before||cmd.proof.damage!==context.receipt.damage){
  replyBlightGarruk1061(rn,ws,id,null,'Garruk’s pending lethal Blight hit changed. Resolve the Encounter again.');
  return;
 }
 const owner=[...r.clients].find(peer=>peer.joinReady&&peer.readyState===1&&peer.role==='Garruk');
 const previous=existing?.stamp===context.stamp&&existing.actor===ws.role?existing:null;
 if(!owner&&!previous){replyBlightGarruk1061(rn,ws,id,null);return}
 const offer=previous?{...previous,requestId:id}:{
  actor:ws.role,challenge:crypto.randomUUID(),requestId:id,stamp:context.stamp,
  receipt:context.receipt,choice:clone3301(cmd.blightChoice||{}),
 };
 if(!owner&&typeof offer.accepted!=='boolean')offer.accepted=false;
 r.latestState[blightGarrukOfferField1061]=offer;
 if(!saveRoomState(rn,r.latestState)){
  if(existing)r.latestState[blightGarrukOfferField1061]=existing;else delete r.latestState[blightGarrukOfferField1061];
  replyBlightGarruk1061(rn,ws,id,null,'The pending Blight Reaction could not be saved.');
  return;
 }
 if(typeof offer.accepted==='boolean')replyBlightGarruk1061(rn,ws,id,offer);
 else offerBlightGarruk1061(rn,owner,offer);
}
function finishEncounter3305(r,hero,cmd={}){
 let g=gameFromRoom3300(r);const p=r.explorePending3305?.[hero];if(!p||p.kind!=='encounter')return {error:'No room-owned Encounter is pending.'};
 if(p.truePaths33621&&p.truePaths33621.chosen===null)return {error:'Choose which True Paths roll to keep first.'};
 if(C1058.enemyScoutsOffer(g,p))return {error:'Choose or decline the Enemy Scouts draw before setting up this Encounter.'};
 const scouting=p.enemyScouts1061?.decision;
 if(scouting&&(scouting.severity!==p.severity||scouting.scouts!==encounterEffects1070.scoutCount(g,p))){
  return {error:'The Enemy Scouts result changed before setup.'};
 }
 if(p.card?.id==='EN028'){
  if(cmd.encounterSerial33621!==undefined&&cmd.encounterSerial33621!==p.encounterSerial33621)return {error:'Resolve the current Hidden Trail Encounter.'};
  const choice=hotfix1067.hiddenTrail(g,Number(p.severity),cmd.hiddenTrail1067);
  if(choice.error)return choice;
  (g.encDiscard??=[]).push(clone3301(p.card));
  if(p.firstVisitTileKey&&g.tiles?.[p.firstVisitTileKey])g.tiles[p.firstVisitTileKey].visited=true;
  delete r.explorePending3305[hero];
  return {changed:true,fullStateChanged:true,firstVisitTileKey:p.firstVisitTileKey||null,hiddenTrail1067:choice};
 }
 if(encounterEffects1070.supports(p)){
  if(p.card?.id==='EN056'&&cmd.encounterSerial33621!==p.encounterSerial33621)return {error:'Resolve the current Magma Vent Encounter.'};
  if(cmd.encounterSerial33621!==undefined&&Number(cmd.encounterSerial33621)!==Number(p.encounterSerial33621))return {error:'The pending Encounter changed. Review it again.'};
  const out=encounterEffects1070.resolve(g,p,cmd.encounterChoices1070||{},{
   room:true,makeEnemy:encounterEnemy1070,undertowOwner:roomHoldTheLineOwner1061(r),random:()=>crypto.randomInt(0,0x100000000)/0x100000000});
  if(out.error||out.choice)return {error:out.error||'Choose '+out.choice.label+' before resolving.'};
  const oldGold=Number(g.gold||0);g=out.game;r.latestState.game=g;
  if(Number(g.gold||0)!==oldGold)r.goldContext1067=out.result.dragonlordsHoard1061?
   {source:'Loot acquisition',hero,cardId:'LT153',detail:'Dragonlord’s Hoard'}:{source:'Encounter reward / cost',hero,cardId:p.card.id,detail:p.card.name};
  delete r.explorePending3305[hero];if(out.result.combatChanged)ensureEnemyIds3301(g,r);
  return out.result;
 }
 if(C1058.special(p)){
  const trial=clone3301(g),out=C1058.resolveSpecial(trial,p,cmd.resourceChoice1058,hero,{makeEnemy:resourceEnemy1058});if(out.error)return out;r.latestState.game=trial;delete r.explorePending3305[hero];if(out.combatChanged)ensureEnemyIds3301(trial,r);return {...out,firstVisitTileKey:p.firstVisitTileKey||null};
 }
 if(p.card?.id==='EN061'){
   // Damage prevention and Reaction choices run through the existing authored
   // browser pipeline on a detached game. Commit that bounded result together
   // with the discard/reward/patch and pending prompt, never as later snapshots.
   ensureResourceStore3310(r);ensureHeroStore3303(r);
   if(Number(cmd.encounterSerial33621)!==Number(p.encounterSerial33621)||Number(cmd.baseExploreSeq)!==Number(r.exploreSeq3305)||Number(cmd.baseResourceSeq)!==Number(r.resourceSeq3310)||Number(cmd.baseHeroSeq)!==Number(r.heroSeq3303))return {error:'The Encounter state changed. Review the current room state and resolve it again.'};
   const offer=r.latestState[blightGarrukOfferField1061],context=offer?.actor===hero&&blightGarrukContext1061(r,hero,cmd.blightChoice||{});
   const exactOffer=context&&offer.stamp===context.stamp?offer:null;
   if(exactOffer&&(typeof exactOffer.accepted!=='boolean'||cmd.blightGarrukApproval1061!==exactOffer.challenge))return {error:'Wait for Garruk’s exact Blight Reaction before committing the Encounter.'};
   const authorizedBystander=exactOffer?.accepted?exactOffer.receipt:undefined;
   if(authorizedBystander&&!isDeepStrictEqual(authorizedBystander,cmd.blightOutcome?.game?.[tooAngryToFall1061.field]))return {error:'Settle Garruk’s accepted Blight Reaction before committing the Encounter.'};
   const outcome=blightOutcome33624.validate(g,p,cmd.blightChoice,cmd.blightOutcome,{authorizedBystander});
   if(outcome.error)return {error:outcome.error};
   if(offer?.actor===hero)delete r.latestState[blightGarrukOfferField1061];
   g=outcome.trial;r.latestState.game=g;
   g.encDiscard=Array.isArray(g.encDiscard)?g.encDiscard:[];g.encDiscard.push(clone3301(p.card));
   if(p.firstVisitTileKey&&g.tiles?.[p.firstVisitTileKey])g.tiles[p.firstVisitTileKey].visited=true;
   delete r.explorePending3305[hero];
   return {changed:true,resourceChanged:true,heroChanged:true,fullStateChanged:true,blight:outcome.result,firstVisitTileKey:p.firstVisitTileKey||null};
 }
 // 3.35.0 First Visit safety: a pure enemy expression such as "1 E041" or
 // "2 E034 + 1 E033" must actually submit enemy spawns before the room may
 // consume the First Visit. This guards against a client resolver regression.
 const pureSpawn3350=/^\s*(?:(?:\d+\s*[xX×]?\s*)?E\d{3})(?:\s*\+\s*(?:(?:\d+\s*[xX×]?\s*)?E\d{3}))*\s*$/.test(String(p.text||''));
 if(pureSpawn3350&&(!Array.isArray(cmd.spawnedEnemies)||cmd.spawnedEnemies.length<1))return {error:'Encounter requires its Enemy spawns before resolution.'};
 const cacheTile=firstVisitCache1061.identify(g,p);
 if(cacheTile&&pureSpawn3350){
  const allowed=new Set(String(p.text).match(/E\d{3}/g)),key=`${p.origin.x},${p.origin.y}`;
  if(!cmd.spawnedEnemies.some(raw=>raw?.tileKey===key&&Number(raw.enemy?.hp)>0&&allowed.has(locationQuest33627.enemyPortraitId(raw.enemy))&&
     (raw.clientSpawnId||raw.enemy.roomSpawnNonce3306)))return {error:'Resolve the printed First Visit Encounter Enemies first.'};
 }
 const signal=p[goblinSignal1061.pendingKey];
 if(signal&&pureSpawn3350){
  const printedIds=new Set(String(p.text).match(/E\d{3}/g));
  if(!cmd.spawnedEnemies.some(raw=>raw?.tileKey===signal.tileKey&&Number(raw.enemy?.hp)>0&&printedIds.has(locationQuest33627.enemyPortraitId(raw.enemy))))return {error:'Resolve the printed Goblin Signal Flags Encounter Enemies first.'};
 }
 // 3.30.7: commit Encounter-created Enemies before clearing the prompt / consuming First Visit.
 // Each client spawn carries a one-shot nonce; the room returns the canonical Enemy ID so
 // the subsequent whole-state snapshot cannot duplicate the spawn.
 const merchantSpawns=(Array.isArray(cmd.spawnedEnemies)?cmd.spawnedEnemies:[]).filter(raw=>g.tiles?.[String(raw?.tileKey||'')]&&raw?.enemy&&typeof raw.enemy==='object');
 if(p.enemyScouts1061&&merchantSpawns.filter(({enemy})=>locationQuest33627.enemyPortraitId(enemy)==='E004').length!==
    encounterEffects1070.scoutCount(g,p))return {error:'Set up the current Encounter’s exact Scout roster.'};
 const merchantNonces=merchantSpawns.map(raw=>String(raw.enemy.roomSpawnNonce3306||raw.clientSpawnId||''));
 if(merchantNonces.filter(Boolean).length!==new Set(merchantNonces.filter(Boolean)).size)return {error:'Encounter Enemy spawns must have distinct identities. The pending Encounter was not consumed.'};
 const merchantPreview=merchantTerrain33627.encounterOffer(clone3301(g),p,merchantSpawns.map(raw=>({...raw.enemy,roomSpawnNonce3306:raw.enemy.roomSpawnNonce3306||raw.clientSpawnId||''})));if(merchantPreview?.error)return {error:merchantPreview.error};
 const spawned=[];let combatChanged=false;
 for(const raw of (Array.isArray(cmd.spawnedEnemies)?cmd.spawnedEnemies:[]).slice(0,20)){
   const tileKey=String(raw?.tileKey||''),target=g.tiles?.[tileKey],enemy=raw?.enemy;if(!target||!enemy||typeof enemy!=='object')continue;
   target.enemies=Array.isArray(target.enemies)?target.enemies:[];
   const nonce=String(enemy.roomSpawnNonce3306||raw.clientSpawnId||'');
   if(nonce&&target.enemies.some(e=>String(e?.roomSpawnNonce3306||'')===nonce)){const existing=target.enemies.find(e=>String(e?.roomSpawnNonce3306||'')===nonce);spawned.push({clientSpawnId:nonce,roomEnemyId:existing?.roomEnemyId3301||null,tileKey});continue}
   const copy=clone3301(enemy);delete copy.roomEnemyId3301;if(nonce)copy.roomSpawnNonce3306=nonce;
   copy[divineResolveEnemyScope1061]=`ROOM-ENCOUNTER-${p.encounterSerial33621}`;
   target.enemies.push(copy);combatChanged=true;
 }
 if(combatChanged)ensureEnemyIds3301(g,r);
 if(p.firstVisitTileKey&&pureSpawn3350&&!combatChanged&&spawned.length<1)return {error:'First Visit Encounter Enemy spawns were invalid; First Visit remains pending.'};
 if(combatChanged){
   for(const t of Object.entries(g.tiles||{}))for(const e of (t[1]?.enemies||[])){const nonce=String(e?.roomSpawnNonce3306||'');if(nonce&&Array.isArray(cmd.spawnedEnemies)&&cmd.spawnedEnemies.some(x=>String(x?.clientSpawnId||x?.enemy?.roomSpawnNonce3306||'')===nonce))spawned.push({clientSpawnId:nonce,roomEnemyId:e.roomEnemyId3301,tileKey:t[0]})}
 }
 g.encDiscard=Array.isArray(g.encDiscard)?g.encDiscard:[];g.encDiscard.push(clone3301(p.card));
 if(p.firstVisitTileKey&&g.tiles?.[p.firstVisitTileKey])g.tiles[p.firstVisitTileKey].visited=true;
 const merchantEnemies=merchantSpawns.map(raw=>{const nonce=String(raw.enemy.roomSpawnNonce3306||raw.clientSpawnId||''),assigned=spawned.find(q=>q.clientSpawnId===nonce);return {...raw.enemy,...(assigned?.roomEnemyId?{roomEnemyId3301:assigned.roomEnemyId}:{})}});
 const merchant=merchantTerrain33627.encounterOffer(g,p,merchantEnemies);if(merchant?.error)return {error:merchant.error};merchantTerrain33627.completeGuardedOffer(g);
 partyResourceSources1058.migrate(g);
 const beforeEvidence1058=partyResources1058.balances(g).evidence,lore1058=partyResourceSources1058.encounter(g,p,spawned);C1058.ensureBattle(g,p,spawned.map(e=>e.roomEnemyId).filter(Boolean));const suspicion1058=C1058.evidenceGain(g,beforeEvidence1058,'encounter');const reinforced1058=C1058.reinforcement(g,spawned.map(e=>g.tiles?.[e.tileKey]));if(reinforced1058){ensureEnemyIds3301(g,r);combatChanged=true;}
 const killer1058=partyResourceSources1058.exposeKiller(g);if(killer1058){ensureEnemyIds3301(g,r);combatChanged=true;}
 const gold1065=encounterGold1065.register(g,p,spawned);if(gold1065.granted)r.goldContext1067={source:'Encounter reward',hero,cardId:p.card.id,detail:p.card.name};
 delete r.explorePending3305[hero];
 return {changed:true,combatChanged,spawned,firstVisitTileKey:p.firstVisitTileKey||null,...(gold1065.registered?{fullStateChanged:true,resourceChanged:true,encounterGold1065:gold1065}:{}),...(merchant?{resourceChanged:true,fullStateChanged:true}:{}),...(lore1058?.granted?{resourceChanged:true,resourceGranted1058:lore1058.granted}:{}),...(killer1058||suspicion1058.changed||reinforced1058?{fullStateChanged:true,resourceChanged:true}:{})};
}
function firstVisit3305(r,cmd){
 const g=gameFromRoom3300(r),k=String(cmd.tileKey||''),t=g.tiles?.[k],hero=String(cmd.hero||'');
 if(!t)return {error:'First Visit tile is not revealed.'};
 const suppressed=encounterDeck33624.suppressesOrdinaryTravel(g,'First Visit');
 if(suppressed){
  const actor=locationQuest33627.pos(g,hero);
  if(!actor||`${actor.x},${actor.y}`!==k||t.revealed===false||t.unrevealed||t.faceDown)
   return {error:'Enter the revealed Location to finish its First Visit.'};
 }
 if(g.campaign?.currentQuest==='Q035'&&t.id==='L122'&&enemyWorld1074.key(statusRules33627.position(g,hero))!==k){
  return {error:'Enter the Worldforge Core before resolving its First Visit.'};
 }
 const runeChapel=masterworksDowntimeCapability1061.enabled(g)&&masterworksPreparation1061.rememberRuneChapelVisit(g,hero,k);
 if(t.visited){
  const changed=firstVisit1061.catalog[t.id]?.campaign&&firstVisit1061.entry(g,k,hero,{roomEntry:true});
  return {changed:!!changed||runeChapel,visited:true,fullStateChanged:runeChapel,...(suppressed?{skipped:true}:{})};
 }
 if((t.enemies||[]).some(e=>Number(e?.hp||0)>0))return {changed:false,visited:false,blocked:true};
 const waitsForEncounter=firstVisitCache1061.isCache(t)&&t.enc===true;
 if(waitsForEncounter&&!suppressed)return {error:'Resolve the Location’s First Visit Encounter before claiming its cache.'};
 if(!waitsForEncounter)firstVisit1061.entry(g,k,hero,{roomEntry:true});
 t.visited=true;
 return {changed:true,visited:true,fullStateChanged:runeChapel||suppressed,...(suppressed?{skipped:true}:{})};
}
function resetExplorationAfterRound3305(r){ensureExploreStore3305(r);r.explorePending3305={};r.exploreSeq3305=Number(r.exploreSeq3305||0)+1;syncExploreMeta3305(r)}

function shuffleCopy(arr){
 const a=arr.slice();
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a;
}
// 3.32.2: removed legacy custom-Hero deck builder; multiplayer is H001-H016 only.

// 3.27.20 — server-authoritative built-in Hero join.
// Presence in PARTY_ROSTER is not enough: the joining Hero must be committed to the
// canonical game snapshot before ROOM_STATE/STATE are broadcast.
function ensureBuiltInHeroInRoomState(r, role){
 const AUTHORED=new Set(['Aldric','Lyra','Elara','Vaelis','Rowan','Seraphine','Thorne','Cassian','Kael','Mira','Malachar','Garruk','Veyra','Mordren','Lucien','Asha']);
 if(!r?.latestState?.game||!AUTHORED.has(role))return false;
 const g=r.latestState.game;
 g.partyHeroes=Array.isArray(g.partyHeroes)?g.partyHeroes:[];
 const isNew=!g.partyHeroes.includes(role);
 if(!isNew)return false;
 g.partyHeroes.push(role);
 g.campaignRoster32534=Array.isArray(g.campaignRoster32534)?g.campaignRoster32534:[];
 if(!g.campaignRoster32534.includes(role))g.campaignRoster32534.push(role);
 if(g.campaign)g.campaign.roster=[...g.campaignRoster32534];
 // Built-in decks/states are created by init() even when that Hero is not initially in the party.
 // Match client addPartyHero(): deal an opening hand only when the Hero has none.
 if(['Aldric','Lyra','Seraphine'].includes(role)){
   const deckKey=role==='Aldric'?'heroDeck':role==='Lyra'?'lyraDeck':'seraphineDeck';
   const handKey=role==='Aldric'?'heroHand':role==='Lyra'?'lyraHand':'seraphineHand';
   g[deckKey]=Array.isArray(g[deckKey])?g[deckKey]:[];
   g[handKey]=Array.isArray(g[handKey])?g[handKey]:[];
   if(g[handKey].length===0&&g[deckKey].length)g[handKey].push(...g[deckKey].splice(0,Math.min(5,g[deckKey].length)));
 }else{
   // H003-H016 are runtime Heroes. The fresh host snapshot already carries their authored deck/state.
   g.heroRuntimeStates=g.heroRuntimeStates||{};
   const st=g.heroRuntimeStates[role];
   if(!st)return false;
   st.deck=Array.isArray(st.deck)?st.deck:[];st.hand=Array.isArray(st.hand)?st.hand:[];st.discard=Array.isArray(st.discard)?st.discard:[];
   if(st.hand.length===0&&st.deck.length)st.hand.push(...st.deck.splice(0,Math.min(5,st.deck.length)));
 }
 // Match the campaign-start potion behavior without inventing a second copy.
 g.inventory=g.inventory||{};g.inventory[role]=Array.isArray(g.inventory[role])?g.inventory[role]:[];
 if(g.startingHealingPotionsInitialized&&!g.inventory[role].some(x=>x&&x.id==='LT002')){
   // A genuinely new Hero receives exactly one Potion, never another Hero's stack.
   g.inventory[role].push({key:'loot:LT002',kind:'loot',id:'LT002',qty:1});
 }
 g.xp=g.xp||{};g.levels=g.levels||{};if(g.xp[role]==null)g.xp[role]=0;if(g.levels[role]==null)g.levels[role]=1;
 return true;
}
// 3.32.2: removed obsolete custom-Hero join state path.

// ===== 3.27.61 ROOM-BASED CAMPAIGN SAVES =====
// Campaigns are room-code saves. No account/sign-in is required.
function savedRoomMeta(full,f){
  try{
    const parsed=JSON.parse(fs.readFileSync(full,'utf8'));
    const state=parsed?.state||null, game=state?.game||null;
    return {room:path.basename(f,'.json'),savedAt:parsed?.savedAt||state?.savedAt||fs.statSync(full).mtime.toISOString(),campaignName:game?.campaign?.name32537||null,quest:game?.campaign?.currentQuest||null,roster:state?.campaignAuthority3321?.roster||game?.partyHeroes||[],saveAuthority:state?.campaignAuthority3321?.version||null};
  }catch(_){return null}
}
function listSavedRooms(){
  if(!fs.existsSync(DATA_DIR))return [];
  return fs.readdirSync(DATA_DIR).filter(f=>f.toLowerCase().endsWith('.json')&&!['auth-sessions.json'].includes(f.toLowerCase())).map(f=>savedRoomMeta(path.join(DATA_DIR,f),f)).filter(Boolean).sort((a,b)=>String(b.savedAt||'').localeCompare(String(a.savedAt||'')));
}
app.get('/api/saves',(req,res)=>{try{res.json({rooms:listSavedRooms()})}catch(e){res.status(500).json({error:'Could not list saved games.'})}});
app.delete('/api/saves/:room',(req,res)=>{
  try{
    const room=safeRoomName(req.params.room||'');if(!room)return res.status(400).json({error:'Invalid room.'});
    const file=roomFile(room),tmp=file+'.tmp',bak=roomBackupFile(room);if(!fs.existsSync(file)&&!fs.existsSync(bak))return res.status(404).json({error:'Saved game not found.'});
    const active=rooms.get(room);if(active&&active.clients.size)return res.status(409).json({error:'Cannot delete a campaign while players are connected.'});
    if(fs.existsSync(file))fs.unlinkSync(file);try{if(fs.existsSync(tmp))fs.unlinkSync(tmp);if(fs.existsSync(bak))fs.unlinkSync(bak)}catch(_){}if(active)rooms.delete(room);res.json({ok:true,room});
  }catch(e){console.error('[DELETE SAVE ERROR]',req.params.room,e);res.status(500).json({error:e?.message||'Could not delete saved game.'})}
});

app.get('/health',(req,res)=>res.json({ok:true,version:SERVER_BUILD_33621,releaseVersion:'10.78',partyChat:'room-session-v1078',authority:'room-command',turnEngine:'server-turn-owner',turnProtocol:'room-turn-owner-v2',combatEngine:'server-ledger',heroStateEngine:'server-ledger',explorationEngine:'server-ledger',resourceEngine:'server-ledger',resourceStateSchema:'typed-round-state-33623',encounterDeckEngine:'regional-encounter-decks-33624',blightEncounterEngine:'atomic-authored-effects-33624',phaseEngine:'server-owned-job+seeded-worker',campaignSaveEngine:'server-rejoin-authority',downtimeEngine:'server-transaction-33622',snareEngine:'shared-entry-33622',questRewardEngine:'server-transition-33622',questTransitionEngine:'atomic-setup-33626',worldEventEngine:'atomic-advance-33627',statusEngine:'activation-receipts-33627',cardEffectsEngine:'atomic-healing-summons-33627',merchantEngine:'atomic-purchase-33627',locationQuestEngine:'canonical-armory-reveal-33627',persistenceSchema:'3.36.4',persistenceBackup:'validated-previous-save',legacyClientSnapshots:'write-path-retired',persistence:persistenceEnabled}));

wss.on('connection',ws=>{
 ws.room=null;ws.joinReady=false;ws.ready32716=false;ws.account32716=null;
 ws.on('message',raw=>{
  let m;try{m=JSON.parse(raw)}catch{return}
  if(!m.room||!m.type)return;const rn=safeRoomName(m.room);if(!rn)return;
  if(m.type==='JOIN'||m.type==='HELLO'||m.type==='NEW_GAME_JOIN'){
   if(ws.room&&rooms.has(ws.room))rooms.get(ws.room).clients.delete(ws);
   ws.room=rn;ws.role=m.from||null;ws.heroDefinition=null;ws.ready32716=false;ws.account32716=null;ws.joinReady=false;const r=room(rn);
   // 3.27.61: only authored H001-H016 Heroes are legal; no account-owned custom Heroes exist.
   const AUTHORED_HEROES_32758=new Set(['Aldric','Lyra','Elara','Vaelis','Rowan','Seraphine','Thorne','Cassian','Kael','Mira','Malachar','Garruk','Veyra','Mordren','Lucien','Asha']);
   if(!AUTHORED_HEROES_32758.has(String(ws.role||''))){send(ws,{type:'JOIN_DENIED',room:rn,from:'SERVER',data:{reason:'Choose one of the sixteen authored Heroes.'}});try{ws.close(4003,'Invalid Hero')}catch{};return}
   if(m.type==='NEW_GAME_JOIN'&&m.data?.game){
    const optIn=m.data[masterworksDowntimeCapability1061.field]===true;
    const saved=r.latestState||loadRoomState(rn);
    const hasRoom=!!saved||r.clients.size>0||persistenceEnabled&&(fs.existsSync(roomFile(rn))||fs.existsSync(roomBackupFile(rn)));
    const deny=reason=>{send(ws,{type:'JOIN_DENIED',room:rn,from:'SERVER',data:{reason}});ws.close(4003,'Downtime campaign creation refused')};
    if(masterworksDowntimeCapability1061.enabled(saved?.game)||optIn&&hasRoom){deny('Choose a new room code for a Masterworks Downtime campaign.');return}
    delete m.data[masterworksDowntimeCapability1061.field];
    delete m.data.game[healingSummons33627.restorationField1061];
    delete m.data.game[healingSummons33627.restorationReceipts1061];
    masterworksDowntimeCapability1061.preserve(null,m.data.game);
    if(optIn&&!masterworksDowntimeCapability1061.activateFresh(m.data.game)){deny('Masterworks Downtime requires a fresh campaign.');return}
    if(optIn){
     delete m.data.game.campaign.partyStash1061;
     delete m.data.game.equippedInstances1061;
     clearFreshDowntime1061(m.data.game);
    }
   }
   // 3.27.61: Hero ownership is connection-based, not account-based.
   r.heroOwners32724={};
   const requestedHero=String(ws.role||'');
   if(!r.latestState&&m.type!=='NEW_GAME_JOIN')r.latestState=loadRoomState(rn);
   const scoutSaved=r.latestState||(m.type==='NEW_GAME_JOIN'?loadRoomState(rn):null);
   const savedScout=scoutSaved?.explorationAuthority3305?.pendingByHero||{};
   const scoutOwner=savedScout[requestedHero],ownerClaim=scoutOwner?.[scoutKit1061.privateKey]?.claim??
    scoutOwner?.[trackingMap1061.privateKey]?.claim??scoutOwner?.[scoutKit1061.claimKey];
   if(m.type==='NEW_GAME_JOIN'&&Object.values(savedScout).some(ownsPaidExplore1061)){
    const item=Object.values(savedScout).some(trackingMap1061.owned)?'Scout Tracking Map':'Scout’s Kit';
    send(ws,{type:'JOIN_DENIED',room:rn,from:'SERVER',data:{reason:`Rejoin the current adventure to finish its ${item} choice.`}});
    ws.close(4003,'Scout’s Kit reserved');return;
   }
   const joiningGame=gameFromRoom3300(r);
   if(masterworksRecon1061.publicState(joiningGame)){
    const reservation=joiningGame.campaign[masterworksRecon1061.key];
    let reason;
    if(!party3300(joiningGame).includes(requestedHero))reason='Rejoin the current party while its Reconnaissance setup is reserved.';
    else if(requestedHero===reservation.hero&&reservation.ownerClaim!==hashRejoin3321(m.data?.rejoinToken3321))reason='Reconnect from the device that inspected the private Reconnaissance offer.';
    if(reason){send(ws,{type:'JOIN_DENIED',room:rn,from:'SERVER',data:{reason}});ws.close(4003,'Reconnaissance reserved');return}
   }
   const sameHeroLive=[...r.clients].filter(c=>c.readyState===1&&c.role===requestedHero);
   if(sameHeroLive.length){send(ws,{type:'JOIN_DENIED',room:rn,from:'SERVER',data:{reason:`${requestedHero} is already controlled by another connected player.`}});try{ws.close(4003,'Hero already controlled')}catch{};return}
   r.clients.add(ws);
   if((m.type==='NEW_GAME_JOIN'&&!r.adventureStarted)||!r.host||r.host.readyState!==1)r.host=ws;
   if(m.type==='NEW_GAME_JOIN'&&m.data?.game){
     // 3.25.29: explicit New Game is authoritative. Never restore an older persisted snapshot into it.
     clearFreshScoutSeed1061(m.data);
     goblinSignal1061.clearSeed(m.data);searchTravelGold1061.clearSeed(m.data);delete m.data.game[scoutPatrol1061.field];
     delete m.data.game[encounterEffects1070.beastRewardKey];
     firstVisitCache1061.clearSeed(m.data);arcaneWard1061.sync(m.data.game,null);clearRunicTimeStopSeed1061(m.data.game);owlbearHunt1061.clearSeed(m.data.game);
     delete m.data.game[owlbearFletching1061.field];owlbearFletching1061.preserveStock({},m.data.game);
     delete m.data.game[goblinbaneOil1061.field];goblinbaneOil1061.preserveStock({},m.data.game);
     wargHunterSalve1061.preserve(null,m.data.game,{freshAttempt:true});wargHunterSalve1061.preserveStock({},m.data.game);
     bearHidePadding1061.preserve(null,m.data.game,{freshAttempt:true});
     q002Strongbox1061.clearSeed(m.data.game);q004Journal1061.clearSeed(m.data.game);
     captainsOrders1061.clearSeed(m.data.game);
     statusRules33627.preserveDefensiveSlash1061(null,m.data.game);
     mechanics33621.preserveSaintIcon(null,m.data.game,{freshAttempt:true});
     heroAttackValue1074.preserveDeepQuiver(null,m.data.game,{freshAttempt:true});
     heroAttackValue1074.preserveExplosiveCrossbow(null,m.data.game);
     heroAttackValue1074.preserveArcaneBallista(null,m.data.game);
     perfectRiposte1061.preserve(null,m.data.game);
     legendaryBastion1061.preserve(null,m.data.game,{freshAttempt:true});
     knightsLongsword1061.preserve(null,m.data.game);
     enemyWorld1074.preserveDragonfire(null,m.data.game,{freshAttempt:true});
     enemyWorld1074.preserveSteelWarhammer(null,m.data.game,{freshAttempt:true});
     enemyWorld1074.preserveSteelBattleAxe(null,m.data.game,{freshAttempt:true});
     enemyWorld1074.preserveDragonsteel(null,m.data.game,{freshAttempt:true});
     enemyWorld1074.preservePreciseStrike(null,m.data.game,{freshAttempt:true});
     enemyWorld1074.preserveSteelLongswordRiposte(null,m.data.game,{freshAttempt:true});
     enemyWorld1074.preserveDuelistRapierRiposte(null,m.data.game,{freshAttempt:true});
     nightSovereign1061.preserve(null,m.data.game,{freshAttempt:true});
     maulOfTheMountain1061.preserve(null,m.data.game);
     tridentOfTheTides1061.preserve(null,m.data.game);
     automaticCountermeasure1061.preserveForced(null,m.data.game);
     healingSummons33627.preserveRowanQuarry(null,m.data.game,{freshAttempt:true});
     garrukTitan1061.preserve(null,m.data.game,{freshAttempt:true});
     garrukFury1061.preserve(null,m.data.game,{freshAttempt:true});
     garrukRampage1061.preserve(null,m.data.game,{freshAttempt:true});
     drivingAssault1061.preserve(null,m.data.game,{freshAttempt:true});
      rowanOneShot1061.preserve(null,m.data.game,{freshAttempt:true});
     lucienStorm1061.preserve(null,m.data.game,{freshAttempt:true});
     kaelBeyond1061.preserve(null,m.data.game,{freshAttempt:true});
     noWitnesses1061.preserve(null,m.data.game,{freshAttempt:true});
     kaelSequence1061.preserve(null,m.data.game,{freshAttempt:true});
     mechanics33621.preserveWorldTreeHeart(null,m.data.game,{freshAttempt:true});
     q012Banner1061.clearSeed(m.data.game);q012Banner1061.init(m.data.game);
     partyResourceSources1058.preserveTestimony(null,m.data.game);
     partyResourceSources1058.preserveQuestLedger(null,m.data.game,{freshAttempt:true});
     partyResourceSources1058.resetQuestLedger(m.data.game);
     questRewards33622.preserveWardens(null,m.data.game);enemyWorld1074.q024ClearSeed(m.data.game);
     freshFallenSunRoom1061(m.data.game);
     healingSummons33627.preserveRallyingPresence(null,m.data.game,{freshAttempt:true});
     healingSummons33627.preserveDivineResolve(null,m.data.game,{freshAttempt:true});
     clearFreshSabotage1061(m.data.game);
     delete m.data.game[towerShield1061.field];
     preserveForgeAccess1061(m.data.game);
     for(const [hero,p] of Object.entries(r.explorePending3305||{}))if(p?.[goblinSignal1061.pendingKey]||p?.[goblinSignal1061.tokenKey])delete r.explorePending3305[hero];
     r.exploreScoutReceipts1061=[];
     r.latestState=m.data;
     r.adventureStarted=false;
     ensureEnemyIds3301(r.latestState?.game,r);
     r.latestState.heroOwners32724={...r.heroOwners32724};
     if(r.latestState.game)r.latestState.game.heroOwners32724={...r.heroOwners32724};
     if(r.latestState&&typeof r.latestState==='object')r.latestState.adventureStarted32723=false;
     r.turnAuthority3300=buildTurnAuthority3300(r,r.turnAuthority3300?.seq||0);applyTurnAuthorityToGame3300(r);
     r.revision=Math.max(1,(r.revision||0)+1);
     if(persistenceEnabled){try{const f=roomFile(rn),tmp=f+'.tmp';if(fs.existsSync(f))fs.unlinkSync(f);if(fs.existsSync(tmp))fs.unlinkSync(tmp)}catch(e){console.warn(`[PERSIST] RESET ${rn} -> ERROR: ${e.message}`)}}
     saveRoomState(rn,r.latestState);
     persistLog(`HANDSHAKE ${rn} NEW_GAME_JOIN -> fresh authoritative state`);
     send(ws,{type:'ROOM_STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
     for(const peer of r.clients)if(peer!==ws)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
     broadcastTurn3300(r,rn,{reason:'fresh-room'});
   }else{
     // A reconnect reads the live authoritative room. Rebuilding it from the
     // saved Hero-Phase projection discards an outstanding resolver token and
     // can incorrectly issue a second Enemy phase while the first is running.
     if(!r.latestState){const diskState=loadRoomState(rn);if(diskState)r.latestState=diskState}
     r.heroOwners32724={};
     if(r.latestState){
      // A rejoining reaction owner must not change the active Enemy job's frozen game.
      if(!r.enemyActivation1074){
       delete r.latestState.heroOwners32724;
       if(r.latestState.game)delete r.latestState.game.heroOwners32724;
      }
      ensureEnemyIds3301(r.latestState.game,r);ensureTurnAuthority3300(r);applyTurnAuthorityToGame3300(r);saveRoomState(rn,r.latestState);
     }
     if(r.latestState?.adventureStarted32723===true||(r.latestState?.adventureStarted32723==null&&r.latestState?.game?.adventureStarted32723===true))r.adventureStarted=true;
     if(r.latestState){
       if(!r.revision)r.revision=1;
       // 3.27.20: the ROOM creates every joining Hero in canonical state BEFORE ROOM_STATE.
       // Previously only custom Heroes used this path; built-ins (Lyra, etc.) were added locally
       // by the joining browser, leaving the host's canonical party unchanged.
       const added=ensureBuiltInHeroInRoomState(r,ws.role);
       if(added){
        const t=ensureTurnAuthority3300(r);if(t){t.actions[ws.role]=0;t.started[ws.role]=false;t.startSeqByHero[ws.role]=0;setHeroActions3300(r.latestState.game,ws.role,0);t.passed[ws.role]=false;t.pendingByHero[ws.role]=false;t.seq++;applyTurnAuthorityToGame3300(r)}
        r.revision++;saveRoomState(rn,r.latestState);persistLog(`CANONICAL JOIN ${rn} hero=${ws.role} -> party committed rev=${r.revision}`);
        // Broadcast the same authoritative revision to players already in the room.
        for(const peer of r.clients)if(peer!==ws)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
        debugEvent('JOIN_STATE_BROADCAST',{room:rn,hero:ws.role,revision:r.revision,peers:[...r.clients].filter(c=>c!==ws&&c.readyState===1).length});
       }
       persistLog(`HANDSHAKE ${rn} ${m.type} -> ROOM_STATE room-authoritative restore rev=${r.revision}`);send(ws,{type:'ROOM_STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});send(ws,{type:'TURN_STATE',room:rn,from:'SERVER',data:turnPublic3300(r)})}
     else{persistLog(`HANDSHAKE ${rn} ${m.type} -> ROOM_EMPTY new room`);send(ws,{type:'ROOM_EMPTY',room:rn,from:'SERVER',data:null})}
   }
   // 3.32.1: bind this Hero to a persistent campaign rejoin credential.
   const pathfinderRejoin=scoutCompass1061.deckPending(gameFromRoom3300(r))===requestedHero;
   const previousHeroClaim=pathfinderRejoin?restoreClaims3321(r)[requestedHero]?.hash:null;
   const scoutRejoinBaseline=(ownsPaidExplore1061(scoutOwner)||pathfinderRejoin)&&scoutRoomBaseline1061(r);
   const rejoin3321=authorizeHeroRejoin3321(r,rn,requestedHero,m.data?.rejoinToken3321,{fresh:m.type==='NEW_GAME_JOIN'});
   if(!rejoin3321.ok){r.clients.delete(ws);send(ws,{type:'JOIN_DENIED',room:rn,from:'SERVER',data:{reason:rejoin3321.reason}});try{ws.close(4003,'Hero reservation mismatch')}catch{};return}
   const newClaim=hashRejoin3321(rejoin3321.token);
   const scoutRecovered=ownsPaidExplore1061(scoutOwner)&&recoverScoutClaim1061(r,requestedHero,ownerClaim,newClaim);
   const pathfinderRecovered=pathfinderRejoin&&scoutCompass1061.rejoin(gameFromRoom3300(r),requestedHero,previousHeroClaim,newClaim);
   const routePaymentRecovered=m.type!=='NEW_GAME_JOIN'&&refundPendingRouteMove1061(r,requestedHero);
   syncCampaignAuthority3321(r,rn,r.latestState);
   const rejoinSaved=!r.latestState||saveRoomState(rn,r.latestState);
   if(!rejoinSaved&&routePaymentRecovered)r.pendingRouteMoveRefund1061=true;
   if(!rejoinSaved&&(scoutRecovered||pathfinderRecovered)){
    Object.assign(r,scoutRejoinBaseline);r.clients.delete(ws);
    const item=pathfinderRecovered?'Scout’s Compass':'Scout’s Kit';
    send(ws,{type:'JOIN_DENIED',room:rn,from:'SERVER',data:{reason:`The ${item} recovery could not be saved. Rejoin to retry.`}});
    ws.close(4003,item+' recovery');return;
   }
   ws.rejoinToken3321=rejoin3321.token;
   ws.joinReady=true;
   if(m.type==='NEW_GAME_JOIN'&&m.data?.game)partyChat1078.reset(r,rn,send);
   transferQuestChoiceResolver1074(r,rn);
   sendRejoinCredential3321(ws,r,rn,rejoin3321.token);
   if(scoutRecovered){broadcastExploration3305(r,rn,{reason:'scout-kit-recovered'});broadcastTurn3300(r,rn,{reason:'scout-kit-recovered'});}
   if(pathfinderRecovered)broadcastExploration3305(r,rn,{reason:'scout-compass-recovered'});
   if(routePaymentRecovered)broadcastTurn3300(r,rn,{reason:'paid-route-move-recovered'});
   const heroes=[...new Set([...r.clients].map(c=>c.role).filter(Boolean))];
   for(const peer of r.clients){send(peer,{type:'PARTY_ROSTER',room:rn,from:'SERVER',data:{heroes,customHeroDefinitions:Object.fromEntries([...r.clients].filter(c=>c.heroDefinition?.id).map(c=>[c.role,c.heroDefinition]))}});send(peer,{type:'HOST_STATUS',room:rn,from:'SERVER',data:{isHost:peer===r.host,hostRole:r.host?.role||null}})}
   {const players=[...r.clients].filter(c=>c.readyState===1).map(c=>{let displayName=c.account32716||c.role;try{if(c.account32716)displayName=readAccount(c.account32716).displayName||c.account32716}catch(_){}return {hero:c.role,username:c.account32716,displayName,ready:!!c.ready32716,isHost:c===r.host}});for(const peer of r.clients)send(peer,{type:'PARTY_LOBBY',room:rn,from:'SERVER',data:{players,hostRole:r.host?.role||null}})}
   // 3.27.23: a player returning to a room whose adventure already started resumes gameplay.
   // They do NOT need to Ready and cannot be blocked by the host-only Start Adventure button.
   if(r.adventureStarted===true&&m.type!=='NEW_GAME_JOIN'&&r.latestState){
    send(ws,{type:'ADVENTURE_RESUME',room:rn,from:'SERVER',revision:r.revision,data:{started:true,game:r.latestState}});
    send(ws,{type:'TURN_STATE',room:rn,from:'SERVER',data:turnPublic3300(r)});
    const resumedGame=gameFromRoom3300(r),turnHero=r.turnAuthority3300?.turnHero;
    const pendingActivation=pendingEnemyActivation1074(resumedGame);
    if(pendingActivation?.sourceId==='EN023'&&ws===wolfRiderResolver1070(r)||
       enemyWorld1074.isFinalObjectiveAttack(pendingActivation)&&ws===finalObjectiveResolver1074(r,pendingActivation)||
       ['Q039','Q060','Q069','Q072'].includes(resumedGame?.campaign?.currentQuest)&&(turnHero?turnHero===ws.role:ws===r.host)&&
       ['Q039','Q060','Q069','Q072'].includes(pendingActivation?.sourceId)||
       pendingActivation&&turnHero===ws.role&&heroicCharge1061.deferred(resumedGame))announceEnemyActivation1074(r,rn,ws);
    for(const c of new Set(r.enemyChoices1074?.values()||[]))if(!c.result&&!c.cancelled&&
     (c.questSource==='Q054'&&(c.hero===ws.role||c.resolverRole===ws.role)||(c.phaseWandCurse1061||c.phaseMaulCounter1061||c.arcaneBarrier1061||c.spellReflection1061||c.blink1061||c.phaseShift1061||c.dodgeRoll1061||c.temporalStasis1061||c.automaticCountermeasure1061||c.phaseTidalPull1061||c.phaseArcLightning1061||c.phasePathfinder1061||c.rageBeyondDeath1061||c.holdTheLine1061)&&c.hero===ws.role))offerEnemyChoice1074(r,rn,c);
    persistLog(`ADVENTURE RESUME ${rn} hero=${ws.role} rev=${r.revision}`);
    debugEvent('ADVENTURE_RESUME',{room:rn,hero:ws.role,revision:r.revision});
    if(pendingGoblinTrapQuestDefeat1061(resumedGame))maybeRequestRoundResolution3300(r,rn,'goblin-trap-quest-defeat');
   }
   return;
  }
  if(ws.room!==rn||!ws.joinReady){persistLog(`REJECT ${rn} ${m.type} -> join handshake incomplete`);return}
  const r=room(rn);
  // Chat is independent of turns, reactions, combat, downtime and phase jobs.
  if(partyChat1078.handle(r,rn,ws,m.type,m.data,send))return;
  if(m.type==='MECHANICS_COMMAND'&&restorationOps1061.has(m.data?.op)){
   restorationCommand1061(r,rn,ws,m.data);return;
  }
  if(healingSummons33627.currentRestoration1061(gameFromRoom3300(r))&&restorationMutations1061.has(m.type)){
   const type=m.type==='GAME_PATCH_3322'?'GAME_PATCH_REJECTED_3322':m.type+'_REJECTED';
   send(ws,{type,room:rn,from:'SERVER',data:{id:m.data?.id,reason:'Finish or cancel the pending Restoration choices first.'}});return;
  }
  if(m.type==='ENEMY_CHOICE_REQUEST1074'||m.type==='ENEMY_CHOICE_RESPONSE1074'){enemyChoiceCommand1074(r,rn,ws,m.type,m.data||{});return}
  if(m.type==='BLIGHT_GARRUK_CHOICE_REQUEST1061'||m.type==='BLIGHT_GARRUK_CHOICE_RESPONSE1061'){blightGarrukChoiceCommand1061(r,rn,ws,m.type,m.data||{});return}
  if(m.type==='ENEMY_ACTIVATION_REQUEST1074'){
   const err=enemyProofSource1074(m.data||{}),out=err?{error:err}:startEnemyActivation1074(r,rn,ws,m.data?.enemyId);if(out.error)send(ws,{type:'ENEMY_ACTIVATION_REJECTED1074',room:rn,from:'SERVER',data:{reason:out.error}});return;
  }
  if(m.type==='ENEMY_ACTIVATION_ERROR1074'){
   if(r.enemyActivation1074?.token===m.data?.token&&r.enemyActivation1074.resolverRole===ws.role){cancelEnemyChoices1074(r,rn,r.enemyActivation1074.token,'The immediate Enemy activation did not complete.');r.enemyActivation1074=null;debugEvent('ENEMY_ACTIVATION_ERROR1074',{room:rn,hero:ws.role,error:String(m.data?.error||'Rules worker failed')});send(ws,{type:'ENEMY_ACTIVATION_REJECTED1074',room:rn,from:'SERVER',data:{reason:'The immediate Enemy activation was not committed. Retry from the current room state.'}})}return;
  }
  if(m.type==='ENEMY_ACTIVATION_RESULT1074'){
   const cmd=m.data||{},job=r.enemyActivation1074,prior=gameFromRoom3300(r),state=cmd.state,next=state?.game;
   const reject=reason=>send(ws,{type:'ENEMY_ACTIVATION_REJECTED1074',room:rn,from:'SERVER',data:{token:cmd.token,reason}});
   if(!job){if(prior?.enemyRules1074?.activationJobs?.[cmd.token])send(ws,{type:'ENEMY_ACTIVATION_ACK1074',room:rn,from:'SERVER',data:{token:cmd.token,duplicate:true}});else reject('That immediate Enemy activation token is no longer active.');return}
   if(job.token!==cmd.token||job.resolverRole!==ws.role||job.beforeDigest!==cmd.beforeDigest||job.sourceHash1074!==cmd.sourceHash1074){reject('The immediate Enemy activation does not match its server job.');return}
   if(enemyChoicePending1074(r,job.token)){reject('Wait for the affected Hero to answer the pending Enemy choice.');return}
   if(enemyActivationDigest1074(prior)!==job.beforeDigest){const changedFields=enemyChangedPaths1074(job.baselineGame,prior);debugEvent('ENEMY_ACTIVATION_BASELINE_CHANGED1074',{room:rn,changedFields});r.enemyActivation1074=null;send(ws,{type:'ENEMY_ACTIVATION_REJECTED1074',room:rn,from:'SERVER',data:{token:cmd.token,reason:'The room changed while the immediate Enemy activation was resolving. Retry it.',changedFields}});return}
   if(!next||Number(next.round)!==Number(job.round)||next.phase!==prior.phase||enemyWorld1074.scope(next)!==job.scope||party3300(next).slice().sort().join('|')!==party3300(prior).slice().sort().join('|')){reject('An immediate Enemy activation cannot change the Round, phase, Quest, or party.');return}
   const spiritWolf=enemyWorld1074.spiritWolfPhase(prior,next,{immediateEnemy:job.enemyId});
   const sourceError=spiritWolf?.error||enemyPhaseSource1074(prior,next)||wargHunterSalve1061.phaseError(prior,next,{immediateEnemy:job.enemyId})||bearHidePadding1061.phaseError(prior,next,{immediateEnemy:job.enemyId})||enemyWorld1074.lavaVentRoundError(prior,next,{roundEnd:false,spiritWolf})||enemyWorld1074.q039ValidatePhase(prior,next)||enemyWorld1074.q057ValidatePhase(prior,next,{roundEnd:false})||enemyWorld1074.q047ValidatePhase(prior,next,{roundEnd:false})||enemyWorld1074.q059ValidatePhase(prior,next,{roundEnd:false})||enemyWorld1074.q060ValidatePhase(prior,next)||enemyWorld1074.covenantValidatePhase(prior,next)||equipmentInstances1061.validateTransition(prior,next);if(sourceError){reject(sourceError);return}
   if((next.enemyRules1074.pending||[]).some(e=>e.type==='immediateActivation'&&(e.targetUid||e.sourceUid)===job.enemyId&&e.ability===job.effect.ability)){reject('Resolve the pending immediate Enemy activation before returning its state.');return}
   const deferredCharge=heroicCharge1061.deferred(prior);
   if(deferredCharge&&(!isDeepStrictEqual(heroicCharge1061.deferred(next),deferredCharge)||
      next.enemyRules1074.pending.some(heroicCharge1061.isChoice))){
    reject('Keep the paid Heroic Charge continuation while resolving the immediate Enemy activation.');return;
   }
   const finalObjective=enemyWorld1074.isFinalObjectiveAttack(job.effect);
   const finalObjectiveError=enemyWorld1074.finalObjectiveAttackPhaseError(prior,next,job.effect);
   if(finalObjectiveError){reject(finalObjectiveError);return}
   const sweep=job.effect.sourceId==='EN023';
   if(sweep){
    const enemy=enemyWorld1074.find(prior,job.enemyId)?.en;
    const returned=enemyWorld1074.find(next,job.enemyId,true)?.en;
    const serial=Number(enemy?.statusEnemySerial33627||0)+1;
    const isSweep=effect=>effect.sourceId==='EN023'&&effect.type==='immediateActivation';
    const remaining=prior.enemyRules1074.pending.filter(effect=>isSweep(effect)&&effect.id!==job.effect.id&&
     enemyWorld1074.find(next,effect.targetUid)?.en?.hp>0);
    if(cmd.wolfRiderActivationSerial!==serial||returned&&Number(returned.statusEnemySerial33627)!==serial||
       !isDeepStrictEqual(next.enemyRules1074.pending.filter(isSweep),remaining)){
     reject('Finish exactly the current Wolf Rider Sweep Enemy activation before continuing.');return;
    }
   }
   const bonesError=battlefield1071.validatePhaseBones(prior,next);if(bonesError){reject(bonesError);return}
   const dodgeError=validateDodgeRoll1061(job,prior,next,{immediate:true});
   if(dodgeError){reject(dodgeError);return;}
   const reactionDefeats=phaseEquipmentReactions1061(job).filter(play=>play.credited).concat(phaseDivineResolveDefeats1061(job));
   const reactionError=validateHoldTheLine1061(job,prior,next,{immediate:true})||validatePhaseHeavyCrossbow1061(job,prior,next,{immediate:true})||
    validatePhaseArcaneBallista1061(job,prior,next)||validateArcaneWardPhase1061(job,prior,next)||validateArcaneBarrierPhase1061(job,prior,next,{immediate:true})||
     validateBlinkPhase1061(job,prior,next,{immediate:true})||
    validateTemporalStasisPhase1061(job,prior,next,{immediate:true})||
    validateSpellReflectionPhase1061(job,prior,next,{immediate:true})||
    validatePhaseShift1061(job,prior,next,{immediate:true})||
    validateAutomaticCountermeasurePhase1061(job,prior,next)||validatePhaseArcLightning1061(job,next)||
    equipmentReactionResultError1061(prior,next,reactionDefeats)||validatePhaseSteelLongswordRiposte1061(job,prior,next)||
    validatePhaseDuelistRapierRiposte1061(job,prior,next,null,{immediate:true})||
    validateImmediateBrace1061(job,prior,next)||validatePhaseVampiricCounter1061(job,prior,next)||validatePhaseBloodletter1061(job,prior,next);
   if(reactionError){reject(reactionError);return}
   const reactionChoiceError=validateLyraTiming1061(job,next,{immediate:true})||validateMaleficEcho1061(job,next)||validatePhaseApprenticeReactions1061(job,prior,next,{immediate:true})||validateWandReaction1061(job,next)||validateTooAngryToFall1061(job,prior,next,{immediate:true})||validatePhaseDragonfire1061(job,prior,next)||validatePhaseWandCurse1061(job,prior,next)||validateElaraDefense1061(job,prior,next,{immediate:true});
   if(reactionChoiceError){reject(reactionChoiceError);return}
   const reactionSource=(job.dodgeRollPlays1061?.size?'Dodge Roll':null)||
    (!isDeepStrictEqual(prior[enemyWorld1074.militiaSpearField],next[enemyWorld1074.militiaSpearField])?'Militia Spear Brace':null)||
    (phaseChannelAttacks1061(job).length?'Channel':null)||phaseStarterSaveLabel1061(job)||(job.holdTheLine1061?.size?'Hold the Line':null)||(job.apprenticeReactionPlays1061?.size?'The Apprentice Reaction':null)||(phaseWandReprisals1061(job).length||phaseSunhammerReprisals1061(job).length?'Static Reprisal':null)||(job.perfectRiposte1061?'Perfect Riposte':null)||(job.rageBeyondDeath1061?'Rage Beyond Death':null)||(job.lastCitadelHits1061?.size?'Last Citadel':null)||(Object.keys(phaseHeavyCrossbowLoads1061(job)).length?'Heavy Crossbow':null)||
    phaseArcaneBallistaSaveLabel1061(job)||(sweep?'Wolf Rider Sweep':null)||(statusRules33627.newEquipmentDefenseUse1061(prior,next,'EQ077')?'Wooden Buckler':
    statusRules33627.newEquipmentDefenseUse1061(prior,next,'EQ081')?'Padded Gambeson':null)||
    (phaseCounterWounds1061(job).length?'Bloodletter Axe':null)||(spiritWolf?'Spirit Wolf damage':null)||(next.campaign?.lastQuestOutcome?.q072Defeat||enemyWorld1074.q072VictoryEvidence(next)?'The Fallen Sun outcome':null)||(enemyWorld1074.q024SovereignVictory(next)?'The Veiled Sovereign defeat':null)||(job.arcaneWardEntry1061?'Arcane Ward':job.arcaneBarrierPlays1061?.size?'Arcane Barrier':job.spellReflectionPlays1061?.size?'Spell Reflection':job.blinkPlays1061?.size?'Blink':job.phaseShiftPlays1061?.size?'Phase Shift':job.temporalStasisPlays1061?.size?'Temporal Stasis':job.automaticCountermeasurePlays1061?.size?'Automatic Countermeasure':null)||enemyWorld1074.M.routeAidUsed(prior,next)||(!isDeepStrictEqual(prior[bearHidePadding1061.field],next[bearHidePadding1061.field])?'Bear-Hide Padding':prior[wargHunterSalve1061.field]?'Warg-Hunter Salve':job.stormwovenReprisals1061?.size?'Static Reprisal':
    phaseVampiricCounterUses1061(job).length?'Vampiric Longsword':phaseDragonfireReceipts1061(job).length?'Dragonfire Ember':reactionDefeats[0]?.reaction||
    (duelistRapierRipostes1061(job).length?'Riposte Master':null)||
    (job.steelLongswordRiposte1061?'Steel Longsword Riposte':null)||
    (job.lyraPlays1061?.size?'Lyra’s Reaction':null)||(job.maleficEchoPlays1061?.size?'Malefic Echo':null)||(job.tooAngryToFall1061?'Too Angry to Fall':null)||
    (job.elaraDefensePlays1061?.size?'Elara’s Reaction':null)||(job.braceActionsSpent?'Brace':null));
   const finaleDefeat=verifiedFinalePhaseDefeat1061(prior,next,job,{immediate:true});
   const q024Error=enemyWorld1074.q024ValidatePhase(prior,next,finaleDefeat)||enemyWorld1074.q072ValidatePhase(prior,next,finaleDefeat)||
    questTransition33626.validateFallenSunOutcome(prior,next,{phaseResult:true,allowPendingDefeat:true})||
    questTransition33626.validateGoblinUprisingDefeat(prior,next,{phaseResult:true,allowPendingDefeat:true});
   if(q024Error){reject(q024Error);return}
   const q004ChiefDefeat=q004ChiefPhaseDefeat1061(prior,job,{immediate:true});
   const chiefLoss=q004Journal1061.chiefPhaseError(prior,next,q004ChiefDefeat);
   if(chiefLoss){reject(chiefLoss);return;}
   const chiefWitness=q004Journal1061.chiefPhaseProof(prior,next,q004ChiefDefeat);
   const reactionBaseline=deferredCharge||finalObjective||reactionSource||chiefWitness||preparedAmbush1061.blocked(prior)||captainsOrders1061.phaseProof(prior,next)?{...scoutRoomBaseline1061(r),enemyActivation1074:job}:null;
   const t=ensureTurnAuthority3300(r);for(const h of party3300(prior)){t.actions[h]=heroHpRead3303(next,h)<=0?0:Math.min(Number(t.actions[h]||0),getHeroActions3300(next,h));if(heroHpRead3303(next,h)<=0)statusRules33627.markHeroDefeated(next,h)}
   next.enemyRules1074.activationJobs={...(prior.enemyRules1074?.activationJobs||{}),[job.token]:{enemyId:job.enemyId,round:job.round,beforeDigest:job.beforeDigest}};const keys=Object.keys(next.enemyRules1074.activationJobs);for(const key of keys.slice(0,-100))delete next.enemyRules1074.activationJobs[key];
   const entryLootChanged1061=Object.entries(prior.tiles||{}).some(([key,tile])=>entryLootFields1061.some(field=>Number(tile[field]||0)!==Number(next.tiles?.[key]?.[field]||0)));
   const strongboxBefore1061=q002Strongbox1061.capture(prior);
   r.latestState=preserveSnares33622(r,mergeCanonicalDowntime33622(r,state,{phaseResult:true,q004ChiefDefeat,spiritWolf}),true);r.enemyActivation1074=null;r.latestState.adventureStarted32723=true;ensureEnemyIds3301(r.latestState.game,r);r.heroSeq3303++;r.combatSeq3301++;r.resourceSeq3310++;t.seq++;normalizeTurnHero3300(r);applyTurnAuthorityToGame3300(r);r.revision++;
   commitPhaseReactions1061(r.latestState.game,job);
   settlePhaseTrophyHunter1061(r,prior,r.latestState.game,job);
   preparedAmbush1061.recordDefeats(r.latestState.game,
    preparedAmbushPhaseDefeats1061(prior,r.latestState.game,job,{immediate:true}));
   if(sweep)encounterEffects1070.recordWolfRiderActivation(r.latestState.game,job.effect);
   goblinSignal1061.settle(r.latestState.game,drawSearchLoot3305);
   settleBeastRewards1061(r,r.latestState.game);
   settleFirstVisitCaches1061(r);
   q002Strongbox1061.award(r.latestState.game,strongboxBefore1061,ws.role);
   captainsOrders1061.settle(r.latestState.game);
   if(deferredCharge)heroicCharge1061.resume(r.latestState.game);
   if(entryLootChanged1061)bumpExplore3305(r);
   if(!saveRoomState(rn,r.latestState)&&reactionBaseline){
    Object.assign(r,reactionBaseline);reject((reactionSource||(deferredCharge?'The immediate Enemy activation during Heroic Charge':finalObjective?`The final ${enemyWorld1074.finalObjectiveAttackSpec(prior).label} Attack`:chiefWitness?'The War Chief defeat':preparedAmbush1061.blocked(prior)?'The Prepared Ambush phase':'The Lookout Captain defeat'))+' could not be saved. Retry with the current room state.');return;
   }
   for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});broadcastTurn3300(r,rn,{reason:'immediate-enemy-activation'});broadcastHero3303(r,rn,{reason:'immediate-enemy-activation'});broadcastCombat3301(r,rn,{reason:'immediate-enemy-activation'});broadcastResources3310(r,rn,{reason:'immediate-enemy-activation'});
   if(entryLootChanged1061)broadcastExploration3305(r,rn,{reason:'immediate-enemy-activation'});
   send(ws,{type:'ENEMY_ACTIVATION_ACK1074',room:rn,from:'SERVER',data:{token:job.token,enemyId:job.enemyId}});announceEnemyActivation1074(r,rn,ws);maybeRequestRoundResolution3300(r,rn,'immediate-enemy-activation');return;
  }
  if(m.type==='MECHANICS_COMMAND'&&finalObjectivePaymentOp1074(m.data?.op)&&replayFinalObjectivePayment1074(r,rn,ws,m.data))return;
  const coordination=coordinatedStrike1061.current(gameFromRoom3300(r));
  const charge=heroicCharge1061.current(gameFromRoom3300(r));
  const coordinationEvents=m.data?.enemyEvents1074;
  const coordinationStatus=(coordination||charge)&&m.type==='TURN_COMMAND'&&m.data?.op==='STATUS';
  const coordinatedCombat=m.type==='COMBAT_COMMAND'&&!r.enemyActivation1074&&ws.role==='Aldric'&&coordination&&
   Array.isArray(coordinationEvents)&&coordinationEvents.length===1&&
   (coordination.stage==='attack'&&coordinationEvents[0]?.attack?.grant?.cardId===coordinatedStrike1061.cardId&&
    coordinationEvents[0].attack.grant.resolutionId===coordination.id||coordination.stage==='push'&&
    coordinationEvents[0]?.kind==='forcedMove'&&coordinationEvents[0].coordinatedStrike1061===coordination.id);
  const chargeCombat=m.type==='COMBAT_COMMAND'&&!r.enemyActivation1074&&ws.role==='Aldric'&&charge?.stage==='attack'&&
   Array.isArray(coordinationEvents)&&coordinationEvents.length===1&&
   coordinationEvents[0]?.attack?.grant?.cardId===heroicCharge1061.cardId&&coordinationEvents[0].attack.grant.resolutionId===charge.id;
  const aldricGrantCombat=coordinatedCombat||chargeCombat;
  const chargeEquipment=m.type==='MECHANICS_COMMAND'&&charge&&!r.enemyActivation1074&&
   heroicChargeEquipmentContinuation1061(gameFromRoom3300(r),ws.role,m.data||{});
  if(!aldricGrantCombat&&!coordinationStatus&&!chargeEquipment&&(r.enemyActivation1074||canonicalChoicePending1074(r)||(gameFromRoom3300(r)?.enemyRules1074?.pending||[]).some(e=>['Q030','Q039','Q051','Q063','Q066','Q072'].includes(e.sourceId)&&e.type==='immediateActivation')||
      encounterEffects1070.pendingWolfRiderSweep(gameFromRoom3300(r)))&&new Set(['TURN_COMMAND','HERO_COMMAND','COMBAT_COMMAND','RESOURCE_COMMAND','PARTY_LORE_COMMAND','EXPLORATION_COMMAND','DOWNTIME_COMMAND','RECONNAISSANCE_1061','MECHANICS_COMMAND','GAME_PATCH_3322','STATE','LEAVE_PARTY','SET_AWAY','KICK_PLAYER','WORLD_EVENT_ADVANCE_33627','QUEST_TRANSITION_33626','MASTERWORK_SELECT_1066','ROUND_RESOLVE_RESULT']).has(m.type)){
   send(ws,{type:m.type==='GAME_PATCH_3322'?'GAME_PATCH_REJECTED_3322':m.type+'_REJECTED',room:rn,from:'SERVER',data:{id:m.data?.id,reason:'Resolve the pending Enemy activation or choice before another game mutation.'}});return;
  }
  const broadcastLobby32716=()=>{const players=[...r.clients].filter(c=>c.readyState===1).map(c=>{let displayName=c.account32716||c.role;try{if(c.account32716)displayName=readAccount(c.account32716).displayName||c.account32716}catch(_){}return {hero:c.role,username:c.account32716,displayName,ready:!!c.ready32716,isHost:c===r.host}});for(const peer of r.clients)send(peer,{type:'PARTY_LOBBY',room:rn,from:'SERVER',data:{players,hostRole:r.host?.role||null}})};
  if(m.type==='QUEST_RETREAT_1061_ACK'||m.type==='QUEST_RETREAT_1061_REJECTED')return;
  if(m.type==='QUEST_RETREAT_1061'){
   const cmd=m.data||{},result=commitQuestRetreat1061(r,rn,ws,cmd);
   if(result.error){send(ws,{type:'QUEST_RETREAT_1061_REJECTED',room:rn,from:'SERVER',revision:r.revision,data:{id:cmd.id,reason:result.error}});return}
   send(ws,{type:'QUEST_RETREAT_1061_ACK',room:rn,from:'SERVER',revision:r.revision,data:{id:cmd.id,...result}});
   for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
   broadcastTurn3300(r,rn,{reason:'quest-retreated'});broadcastResources3310(r,rn,{reason:'quest-retreated'});return;
  }
  if(Object.hasOwn(finaleChoiceCommands,m.type)){
   const finale=finaleChoiceCommands[m.type],cmd=m.data||{},result=commitFinaleChoice(r,rn,ws,cmd,finale);
   if(result.error){send(ws,{type:`${m.type}_REJECTED`,room:rn,from:'SERVER',revision:r.revision,data:{id:cmd.id,reason:result.error}});return}
   send(ws,{type:`${m.type}_ACK`,room:rn,from:'SERVER',revision:r.revision,data:{id:cmd.id,receipt:result.receipt,duplicate:result.duplicate,...questTransitionSnapshots33626(r)}});
   if(!result.duplicate){
    debugEvent('ROOM_QUEST_REWARD_33622',{room:rn,receipt:result.receipt});
    for(const peer of r.clients)if(peer!==ws)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
    broadcastTurn3300(r,rn,{reason:finale.reason});broadcastResources3310(r,rn,{reason:finale.reason});
   }
   return;
  }
  if(m.type==='WORLD_EVENT_ADVANCE_33627'){
   const cmd=m.data||{},result=commitWorldEventAdvance33627(r,rn,ws,cmd),payload={id:cmd.id,...questTransitionSnapshots33626(r)};
   if(result.error){send(ws,{type:'WORLD_EVENT_ADVANCE_REJECTED_33627',room:rn,from:'SERVER',revision:r.revision,data:{...payload,reason:result.error}});return}
   const data={...payload,duplicate:!!result.duplicate,receipt:result.receipt};
   send(ws,{type:'WORLD_EVENT_ADVANCE_ACK_33627',room:rn,from:'SERVER',revision:r.revision,data});
   if(!result.duplicate){
    debugEvent('ROOM_WORLD_EVENT_ADVANCE_33627',{room:rn,hero:ws.role,fromEvent:result.receipt.fromEvent,event:result.receipt.event,quest:result.receipt.quest,epoch:result.receipt.epoch});
    for(const peer of r.clients)send(peer,{type:'WORLD_EVENT_ADVANCE_STATE_33627',room:rn,from:'SERVER',revision:r.revision,data});
    for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
    broadcastTurn3300(r,rn,{reason:'world-event-advance'});broadcastHero3303(r,rn,{reason:'world-event-advance'});broadcastCombat3301(r,rn,{reason:'world-event-advance'});broadcastExploration3305(r,rn,{reason:'world-event-advance'});broadcastResources3310(r,rn,{reason:'world-event-advance'});broadcastPhase3311(r,rn,{reason:'world-event-advance'});
   }
   return;
  }
  if(m.type==='QUEST_TRANSITION_33626'){
   const cmd=m.data||{},result=commitQuestTransition33626(r,rn,ws,cmd),payload={id:cmd.id,...questTransitionSnapshots33626(r)};
   if(result.error){send(ws,{type:'QUEST_TRANSITION_REJECTED_33626',room:rn,from:'SERVER',revision:r.revision,data:{...payload,reason:result.error}});return}
   const data={...payload,duplicate:!!result.duplicate,receipt:result.receipt};
   send(ws,{type:'QUEST_TRANSITION_ACK_33626',room:rn,from:'SERVER',revision:r.revision,data});
   if(!result.duplicate){
    debugEvent('ROOM_QUEST_TRANSITION_33626',{room:rn,hero:ws.role,quest:result.receipt.quest,fromQuest:result.receipt.fromQuest,epoch:result.receipt.epoch,revision:r.revision,replacements:result.receipt.replacements});
    for(const peer of r.clients)send(peer,{type:'QUEST_TRANSITION_STATE_33626',room:rn,from:'SERVER',revision:r.revision,data});
    for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
    broadcastTurn3300(r,rn,{reason:'quest-transition'});broadcastHero3303(r,rn,{reason:'quest-transition'});broadcastCombat3301(r,rn,{reason:'quest-transition'});broadcastExploration3305(r,rn,{reason:'quest-transition'});broadcastResources3310(r,rn,{reason:'quest-transition'});broadcastPhase3311(r,rn,{reason:'quest-transition'});
   }
   return;
  }
  const epochTypes33626=new Set(['TURN_COMMAND','HERO_COMMAND','COMBAT_COMMAND','RESOURCE_COMMAND','EXPLORATION_COMMAND','DOWNTIME_COMMAND','MECHANICS_COMMAND','GAME_PATCH_3322','LEAVE_PARTY','SET_AWAY']);
  if(questEpoch33626(r)>0&&epochTypes33626.has(m.type)&&m.data?.questEpoch33626!==questEpoch33626(r)){
   const type=m.type==='GAME_PATCH_3322'?'GAME_PATCH_REJECTED_3322':m.type+'_REJECTED';
   send(ws,{type,room:rn,from:'SERVER',revision:r.revision,data:{id:m.data?.id,reason:'The Quest changed. Refresh the current room state before taking another Action.',...questTransitionSnapshots33626(r)}});return;
  }
  const activeGame=gameFromRoom3300(r),entryReaction=automaticCountermeasure1061.pendingForced(activeGame);
  const citadelAnswer=m.type==='MECHANICS_COMMAND'&&m.data?.op===legendaryBastion1061.lastCitadel.damageOp;
  const citadelOwner=!entryReaction&&pendingLastCitadelOwner1061(r,activeGame);
  if(citadelOwner&&!citadelAnswer&&['TURN_COMMAND','HERO_COMMAND','COMBAT_COMMAND','EXPLORATION_COMMAND','DOWNTIME_COMMAND','MECHANICS_COMMAND'].includes(m.type)&&m.data?.op!=='STATUS'){
   send(ws,{type:m.type+'_REJECTED',room:rn,from:'SERVER',revision:r.revision,data:{id:m.data?.id,reason:`${citadelOwner} must answer Last Citadel first.`}});return;
  }
  const entrySourceRetry=entryReaction&&ws.role===entryReaction.sourceHero&&activeGame.mechanicsProcessed33621?.includes(m.data?.id)&&(
   m.data?.op==='MAUL_PUSH_1061'&&m.data.offerId===entryReaction.entryId||
   m.data?.op===tridentOfTheTides1061.op&&m.data.offerId===entryReaction.entryId||
   m.data?.op==='DRIVING_ASSAULT_CHOICE_1061'&&m.data.id===entryReaction.entryId);
  const entryReactionCommand=entryReaction&&m.type==='MECHANICS_COMMAND'&&(m.data?.op===automaticCountermeasure1061.forcedChoice||
   entrySourceRetry);
  if(epochTypes33626.has(m.type)&&entryReaction&&!entryReactionCommand){
   const type=m.type==='GAME_PATCH_3322'?'GAME_PATCH_REJECTED_3322':m.type+'_REJECTED';
   send(ws,{type,room:rn,from:'SERVER',revision:r.revision,data:{id:m.data?.id,reason:'Mira must answer Automatic Countermeasure first.',...questTransitionSnapshots33626(r)}});return;
  }
  const tidalOffers=tridentOfTheTides1061.pending(activeGame);
  const tidalCommand=m.type==='MECHANICS_COMMAND'&&m.data?.op===tridentOfTheTides1061.op;
  const tidalReclaim=m.type==='TURN_COMMAND'&&m.data?.op==='CLAIM_TURN'&&!activeGame?.roomAuthority3300?.turnHero&&
   tidalOffers.some(offer=>offer.turnHero===ws.role);
  if(epochTypes33626.has(m.type)&&!entryReaction&&tidalOffers.length&&!tidalCommand&&!tidalReclaim&&
     !(m.type==='COMBAT_COMMAND'&&r.processedCombat3301?.has(m.data?.id))){
   const type=m.type==='GAME_PATCH_3322'?'GAME_PATCH_REJECTED_3322':m.type+'_REJECTED';
   send(ws,{type,room:rn,from:'SERVER',revision:r.revision,data:{id:m.data?.id,reason:'Resolve the Tidal Pull choice first.',...questTransitionSnapshots33626(r)}});return;
  }
  const arcOffers=enemyWorld1074.pendingArcLightning(activeGame);
  const arcAnswer=m.type==='MECHANICS_COMMAND'&&m.data?.op===enemyWorld1074.arcLightningChoiceOp;
  const arcReclaim=m.type==='TURN_COMMAND'&&m.data?.op==='CLAIM_TURN'&&arcOffers.some(offer=>offer.hero===ws.role);
  const retaliationAck=m.type==='HERO_COMMAND'&&Array.isArray(m.data?.enemyDamageEvents1074)&&m.data.enemyDamageEvents1074.length&&
   Array.isArray(m.data.changes)&&m.data.changes.every(change=>change&&Object.keys(change).every(key=>key==='hero'||key==='hpDelta'));
  const maulAnswer=m.type==='MECHANICS_COMMAND'&&m.data?.op==='MAUL_PUSH_1061'&&maulOfTheMountain1061.pending(activeGame).length;
  if(arcOffers.length&&!entryReactionCommand&&!citadelAnswer&&!tidalCommand&&!maulAnswer&&!arcAnswer&&!arcReclaim&&!retaliationAck&&
     ['TURN_COMMAND','HERO_COMMAND','COMBAT_COMMAND','MECHANICS_COMMAND','EXPLORATION_COMMAND','DOWNTIME_COMMAND'].includes(m.type)&&
     !(m.type==='COMBAT_COMMAND'&&r.processedCombat3301?.has(m.data?.id))){
   send(ws,{type:m.type+'_REJECTED',room:rn,from:'SERVER',revision:r.revision,
    data:{id:m.data?.id,reason:'Choose the Enemy for Arc Lightning first.',...questTransitionSnapshots33626(r)}});return;
  }
  if((m.type==='COMBAT_COMMAND'||m.type==='HERO_COMMAND'||m.type==='MECHANICS_COMMAND'&&
      !['Q058_CHOOSE_SITES_1074','FIRST_VISIT_FEATURE_1061','CARD_ENTRY_COMPLETE'].includes(m.data?.op))&&
      enemyWorld1074.q058NeedsChoice(gameFromRoom3300(r))){
   send(ws,{type:m.type+'_REJECTED',room:rn,from:'SERVER',revision:r.revision,
    data:{id:m.data?.id,reason:'Choose three Ashenport Sites before taking another Action.'}});return;
  }
  if(m.type==='MASTERWORK_SELECT_1066'){
    const cmd=m.data||{},g=gameFromRoom3300(r),t=ensureTurnAuthority3300(r),id=String(cmd.id||'');
    const reject=reason=>send(ws,{type:'MASTERWORK_REJECTED_1066',room:rn,from:'SERVER',data:{id,reason}});
    if(!g||!id||id.length>200){reject('Masterwork requires an active room and a command ID.');return}
    const result=masterwork1066.apply(g,String(ws.role||''),cmd,{started:r.adventureStarted,resolving:!!t?.resolving});
    if(result.error){reject(result.error);return}
    if(result.selected){r.revision++;saveRoomState(rn,r.latestState);for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState})}
    send(ws,{type:'MASTERWORK_ACK_1066',room:rn,from:'SERVER',revision:r.revision,data:{id,...result}});return;
   }
   if(m.type==='REQUEST_DOWNTIME_STATE'){
   send(ws,{type:'DOWNTIME_STATE',room:rn,from:'SERVER',revision:r.revision,data:downtimePublic33622(r)});return;
  }
  if(m.type==='RECONNAISSANCE_1061_ACK'||m.type==='RECONNAISSANCE_1061_REJECTED')return;
  if(m.type==='RECONNAISSANCE_1061'){
   const cmd=m.data||{},result=commitReconnaissance1061(r,rn,ws,cmd);
   if(result.error){send(ws,{type:'RECONNAISSANCE_1061_REJECTED',room:rn,from:'SERVER',revision:r.revision,data:{id:cmd.id,reason:result.error}});return}
   send(ws,{type:'RECONNAISSANCE_1061_ACK',room:rn,from:'SERVER',revision:r.revision,data:{id:cmd.id,result:result.result}});
   if(result.changed)for(const peer of r.clients){
    send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
    send(peer,{type:'DOWNTIME_STATE',room:rn,from:'SERVER',revision:r.revision,data:downtimePublic33622(r)});
   }
   return;
  }
  if(m.type==='DOWNTIME_COMMAND'){
   const cmd=m.data||{},id=String(cmd.id||''),hero=String(cmd.hero||''),token=String(cmd.token||''),type=String(cmd.type||''),profession=String(cmd.profession||''),op=String(cmd.op||'ACTIVITY'),recipeId=String(cmd.recipeId||''),g=gameFromRoom3300(r);
   const {craftSite,useIronwood,targetReference,targetId}=cmd;
   const reject=reason=>send(ws,{type:'DOWNTIME_COMMAND_REJECTED',room:rn,from:'SERVER',revision:r.revision,data:{id,reason,...downtimePublic33622(r)}});
   if(!g||!r.adventureStarted){reject('Adventure is not active.');return}
   if(!id||id.length>200||['__proto__','constructor','prototype'].includes(id)){reject('A valid Downtime command id is required.');return}
   if(hero!==String(ws.role||'')||!party3300(g).includes(hero)){reject('A player may only choose their own connected Hero’s Downtime Activity.');return}
   if(craftSite!==undefined&&(op!=='CRAFT_RECIPE'||!['L088','L089','L107'].includes(craftSite)||
      craftSite==='L088'&&downtime33622.recipe(recipeId)?.tool!=='Master Workbench')){reject('Choose an authorized crafting site.');return}
   if(useIronwood!==undefined&&(op!=='CRAFT_RECIPE'||typeof useIronwood!=='boolean')){reject('Choose a valid crafting material option.');return}
   const runeCraft=op==='CRAFT_RECIPE'&&downtime33622.isRunicEquipmentUpgrade(recipeId),runeStrip=op==='STRIP_CRAFTED_UPGRADE';
   if(runeCraft?(typeof targetReference!=='string'||!targetReference||targetReference.length>2500):targetReference!==undefined){
    reject('Choose the exact Equipment to enhance.');return;
   }
   if(runeStrip&&(typeof targetId!=='string'||!targetId||targetId.length>120)){
    reject('Choose the exact Equipment to strip.');return;
   }
   const legacy=op==='ACTIVITY'||op==='CRAFT_RECIPE'||runeStrip,modern=masterworksDowntimeCapability1061.enabled(g);
   const typed=legacy||!modern?null:typedDowntime1061(op,type,cmd,token);
   if(!legacy&&!typed){
    reject(op==='PREPARATION'?'Choose an authorized preparation activity.':'Choose an authorized Downtime operation.');return;
   }
   const signature=JSON.stringify(typed?[hero,op,type,typed.choice]:[hero,token,op,type,profession,recipeId,...(craftSite?[craftSite]:[]),...(useIronwood?['ironwood']:[]),...(runeCraft?[targetReference]:[]),...(runeStrip?[targetId]:[])]);
   const receipts=g.downtimeAuthority33622?.commands||{},receipt=Object.hasOwn(receipts,id)?receipts[id]:null;
   if(receipt){
    if(receipt.signature!==signature){reject('That command id was already used for another Downtime choice.');return}
    send(ws,{type:'DOWNTIME_COMMAND_ACK',room:rn,from:'SERVER',revision:r.revision,data:{id,duplicate:true,result:clone3301(receipt.result),...downtimePublic33622(r)}});return;
   }
   if(ensureTurnAuthority3300(r)?.resolving){reject('Wait for room phase resolution before choosing a Downtime Activity.');return}
   const expectedToken=typed?masterworksPreparation1061.token(g):downtime33622.token(g);
   if(token!==expectedToken){reject('This Downtime has changed. Choose an Activity from the current Downtime.');return}
   // Commit crafting inputs, output, and its replay receipt only after the save succeeds.
   const staged=typed||op==='CRAFT_RECIPE'||runeStrip||(modern&&op==='ACTIVITY'&&['Gather','Research'].includes(type));
   ensureResourceStore3310(r);
   const next=staged?clone3301(r.latestState):r.latestState,game=next.game;
   const options={craftSite,useIronwood,targetReference,commandId:id,random:()=>crypto.randomInt(0,0x100000000)/0x100000000,now:()=>new Date().toISOString()};
   let result;
   const villageService=op==='VILLAGE_SERVICES';
   if(villageService)result=withEnemyRules1074(game,()=>typed.apply(game,hero,typed.choice));
   else if(typed)result=typed.apply(game,hero,typed.choice,{resourceSequence:r.resourceSeq3310});
   else if(runeStrip)result=masterworksForge1061.stripCrafted(game,hero,{commandId:id,targetId});
   else result=op==='CRAFT_RECIPE'?downtime33622.craft(game,hero,recipeId,options):downtime33622.act(game,hero,type,profession,options);
   if(result.error){reject(result.error);return}
   rememberDowntime33622(game,id,{signature,result:clone3301(result)});
   const baseline=staged?{latestState:r.latestState,revision:r.revision,resourceSeq3310:r.resourceSeq3310,
    heroSeq3303:r.heroSeq3303,combatSeq3301:r.combatSeq3301,enemySeq3301:r.enemySeq3301,
    goldLedger1067:r.goldLedger1067,goldContext1067:r.goldContext1067}:null;
   if(villageService){ensureHeroStore3303(r);r.heroSeq3303++}
   r.resourceSeq3310++;
   next.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};game.resourceAuthority3310={...next.resourceAuthority3310};
   r.latestState=next;r.revision=(r.revision||0)+1;
   if(!saveRoomState(rn,next)&&baseline){
    Object.assign(r,baseline);reject('The Downtime choice could not be saved. Try the same choice again.');return;
   }
   debugEvent('DOWNTIME_COMMAND_33622',{room:rn,hero,id,token,op,type,profession,recipeId,gold:g.gold,resourceSeq:r.resourceSeq3310});
   if(villageService)broadcastHero3303(r,rn,{reason:'village-services',by:hero});
   const packet=downtimePublic33622(r);
   send(ws,{type:'DOWNTIME_COMMAND_ACK',room:rn,from:'SERVER',revision:r.revision,data:{id,result,...packet}});
   for(const peer of r.clients){send(peer,{type:'DOWNTIME_STATE',room:rn,from:'SERVER',revision:r.revision,data:packet});send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState})}
   return;
  }
  if(m.type==='MECHANICS_COMMAND'){
   const cmd=m.data||{},id=String(cmd.id||''),hero=String(cmd.hero||''),g=gameFromRoom3300(r),t=ensureTurnAuthority3300(r),shop1067=cmd.op==='MERCHANT_BUY',fv=cmd.op==='FIRST_VISIT_FEATURE_1061',fvEntry=cmd.op==='CARD_ENTRY_COMPLETE'&&g?.healingEntries33627?.[hero]?.firstVisit1063===true;
   const lightBeacon=cmd.op===locationQuest33627.beaconOp;
   const declineLostMerchant=cmd.op==='DECLINE_LOST_MERCHANT',lostMerchantTransaction=(shop1067||declineLostMerchant)&&g?.activeMerchant?.sourceCard==='SD080';
   const merchantPurchaseCard=shop1067&&merchantTerrain33627.offer(g,hero)?.sourceCard;
   const guardedMerchantPurchase=merchantPurchaseCard==='EN011',travelingMerchantPurchase=merchantPurchaseCard==='EN029';
   const merchantGuardCombat=!!merchantTerrain33627.guardedMerchant(g)&&!g.pendingMerchant320.failed;
   const smokeBomb1061=cmd.op==='SMOKE_BOMB_1061',useLighting=cmd.op==='USE_LIGHTING_LOOT_1061',damageConsumable1089=cmd.op==='DAMAGE_CONSUMABLE_1089',heartseedRecovery=cmd.op==='Q048_HEARTSEED_RECOVER_1074';
   const useWhetstone1061=cmd.op==='USE_WHETSTONE_1061',prepareFletching=cmd.op==='USE_OWLBEAR_FLETCHING_1061';
   const chooseArrow=cmd.op==='CHOOSE_LIVING_ARROW_1061';
   const prepareOil=cmd.op==='USE_GOBLINBANE_OIL_1061',useWargSalve=cmd.op==='USE_WARG_HUNTER_SALVE_1061';
   const objectAttack=cmd.op==='ENEMY_INTERACT_1074'&&cmd.interaction?.kind==='attackPiece';
   const fletchingObjectAttack=objectAttack&&g&&owlbearFletching1061.selection(g,hero);
   const bowObjectAttack=objectAttack&&worldTreeBow1061.current(g,hero)?.mode;
   const ballistaObjectAttack=objectAttack&&heroAttackValue1074.arcaneBallistaCopy(g,hero);
   const worldrootSeed1061=cmd.op==='USE_WORLDROOT_SEED_1061';
   const saintIcon1061=cmd.op==='USE_SAINT_ICON_1061';
   const worldTreeHeart1061=cmd.op==='USE_WORLD_TREE_HEART_1061';
   const quickStrikeMove=cmd.op==='QUICK_STRIKE_1061';
   const earthbreakerChoice=cmd.op==='MAUL_PUSH_1061';
   const arcLightningChoice=cmd.op===enemyWorld1074.arcLightningChoiceOp;
   const tidalPullChoice=cmd.op===tridentOfTheTides1061.op,equipmentMovementChoice=earthbreakerChoice||tidalPullChoice||arcLightningChoice;
   const forcedCountermeasure=cmd.op===automaticCountermeasure1061.forcedChoice;
   const shadowStepMove=cmd.op==='SHADOW_STEP_1061';
   const beastLore1061=cmd.op==='BEAST_LORE_1061';
   const beastRewardClaim=cmd.op==='CLAIM_BEAST_ENCOUNTER_1061';
   const clearBeastWebs=cmd.op==='CLEAR_BEAST_WEBS_1061';
   const strongboxOpen1061=cmd.op==='OPEN_Q002_STRONGBOX';
   const startOwlbearHunt=cmd.op==='Q004_OWLBEAR_HUNT_1061';
   const q005Crates1061=cmd.op==='Q005_SUPPLY_CRATE_1061';
   const q010Mine1061=cmd.op==='Q010_MINE_CHARGE_1061';
   const q010FortressAttack=cmd.op===enemyWorld1074.q010FortressAttackOp;
   const playCoordinatedStrike=cmd.op===coordinatedStrike1061.op;
   const playHeroicCharge=cmd.op===heroicCharge1061.op;
   const playAldricHoldLine=cmd.op===battlefield1071.holdLineOp;
   const holdLineChoice=cmd.op===enemyWorld1074.holdLineChoiceOp;
   const q013Rescue=cmd.op==='Q013_RESCUE_CARAVAN_1061';
   const q017Supply=cmd.op==='Q017_SUPPLY_NETWORK_1061',q024Ward=cmd.op==='Q024_CROWN_WARD_1061',q072Ward=cmd.op==='Q072_DAMAGE_WARD_1074';
   const finalObjectivePayment=finalObjectivePaymentOp1074(cmd.op);
   const objectiveWithHoldTheLine=['Q048_BLOOM_ROOT_1074','Q060_DAMAGE_CHAIN_1074'].includes(cmd.op);
   const covenantObjective1074=cmd.op==='COVENANT_OBJECTIVE_1074';
   const q053MemoryAnchor=cmd.op==='Q053_MEMORY_ANCHOR_1074';
   const q033ForgeNode1074=cmd.op==='Q033_FORGE_NODE_1074';
   const q035Lift1074=cmd.op==='Q035_CORE_LIFT_1074';
   const q038Herbalist1074=cmd.op==='Q038_HERBALIST_ACTION_1074';
   const q039Vein1074=cmd.op==='Q039_ROOT_VEIN_1074';
   const sampleInspect33624=cmd.op==='INSPECT_BLIGHT_SAMPLE_33624';
   const sabotage1061=q005Crates1061||q010Mine1061;
   const placeEntryLoot1061=['PLACE_CALTROPS_1061','PLACE_HUNTING_TRAP_1061'].includes(cmd.op);
   const miraBallistaPlay=cmd.op==='PLAY_HEAL_SUMMON'&&heroAttackValue1074.arcaneBallistaMiraCard(cmd.cardId)&&
    heroAttackValue1074.arcaneBallistaCopy(g,hero);
   const cleansingSmoke=cmd.op==='PLAY_HEAL_SUMMON'&&cmd.cardId==='H016-012';
   const veteransResolve=cmd.op==='PLAY_HEAL_SUMMON'&&cmd.cardId==='H001-018';
   const predatorMark=cmd.op==='PLAY_HEAL_SUMMON'&&cmd.cardId==='H005-007';
   const perfectForm1061=cmd.op==='PLAY_HEAL_SUMMON'&&cmd.cardId==='H009-020';
   const startFinale1061=cmd.op==='PLAY_HEAL_SUMMON'&&cmd.cardId==='H015-020',continueFinale1061=cmd.op==='PERFECT_FINALE_CONTINUE_1061';
   const finishFinale1061=continueFinale1061&&cmd.tileKey===null;
   const rallyingPresence=cmd.op==='RALLYING_PRESENCE';
   const nightSovereign=cmd.op==='NIGHT_SOVEREIGN_1061';
   const startTimeStop=cmd.op==='RUNIC_TIME_STOP_START_1061',declineTimeStop=cmd.op==='RUNIC_TIME_STOP_DECLINE_1061';
   const placeArcaneWard=cmd.op===arcaneWard1061.op;
   const startReality=cmd.op==='RUNIC_MASTER_REALITY_1061';
   const titanStart=cmd.op==='TITAN_UNBOUND_START_1061',titanExtra=cmd.op==='TITAN_UNBOUND_EXTRA_1061';
   const aldricDefenseStart=[legendaryBastion1061,legendaryBastion1061.lastCitadel].find(rules=>rules.op===cmd.op);
   const rampageMove=cmd.op==='GARRUK_RAMPAGE_MOVE_1061',rampageStrike=cmd.op==='GARRUK_RAMPAGE_STRIKE_1061';
   const drivingMove=cmd.op==='DRIVING_ASSAULT_MOVE_1061',drivingChoice=cmd.op==='DRIVING_ASSAULT_CHOICE_1061',drivingAction=drivingMove||drivingChoice;
   const furyFollowUp=cmd.op==='GARRUK_RELENTLESS_FURY_1061';
   const garrukAttackAction=titanStart||titanExtra||rampageMove||rampageStrike||furyFollowUp;
   const rowanOneShot=cmd.op==='ROWAN_ONE_SHOT_1061';
   const lucienStorm=cmd.op==='LUCIEN_STORM_1061';
   const kaelBeyond=cmd.op==='KAEL_BEYOND_MOTION_1061',kaelSequence=cmd.op===kaelSequence1061.op;
   const noWitnesses=cmd.op===noWitnesses1061.op;
   const firstVisitSite1061=fv?firstVisit1061.afterEncounterReward(cmd.feature):null;
   const firstVisitReward1061=firstVisitSite1061?.action===cmd.action?firstVisitSite1061:null;
   const ritualCircleAction=fv&&cmd.feature==='L024'&&['disrupt-ritual','unstable-magic'].includes(cmd.action);
   const ancientOakChoice=fv&&cmd.feature==='L045'&&cmd.action==='oak-choice';
   const portalAction=fv&&cmd.feature==='L049'&&['portal-stabilizer','portal-craft','portal-teleport','portal-activate'].includes(cmd.action);
   const firstVisitMove=fv&&(['L052','L207','L219'].includes(cmd.feature)||portalAction);
   const q058SetupChoice=cmd.op==='Q058_CHOOSE_SITES_1074'&&!t?.passed?.[hero]&&
    (enemyWorld1074.q058NeedsChoice(g)||g?.mechanicsProcessed33621?.includes(id));
   const reject=(reason,details={})=>send(ws,{type:'MECHANICS_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason,...details}});
   if(!id||id.length>200||hero!==ws.role||!party3300(g).includes(hero)){reject('A command id and your own Hero are required.');return}
   const holdLineReceipt=holdLineChoice&&hero==='Aldric'&&battlefield1071.holdLineReceipt(g);
   const priorHoldLine=holdLineReceipt&&Number(cmd.round)===holdLineReceipt.round&&holdLineReceipt.answers?.find(answer=>answer.commandId===id);
   if(priorHoldLine){
    if(priorHoldLine.offerId!==cmd.offerId||priorHoldLine.accept!==cmd.accept){reject('That command id belongs to a different Hold the Line answer.');return}
    send(ws,{type:'MECHANICS_COMMAND_ACK',room:rn,from:'SERVER',data:{id,duplicate:true,result:clone3301(priorHoldLine.result),turn:turnPublic3300(r)}});return;
   }
   const beaconReceipt=lightBeacon&&locationQuest33627.beaconLightReceipt(g);
   if(beaconReceipt?.commandId===id){
    if(beaconReceipt.hero!==hero||Number(cmd.round)!==beaconReceipt.round){reject('That command id belongs to another Beacon Action.');return}
    send(ws,{type:'MECHANICS_COMMAND_ACK',room:rn,from:'SERVER',data:{id,duplicate:true,result:{cost:0,beacon:clone3301(beaconReceipt)},turn:turnPublic3300(r)}});return;
   }
   const priorSequence=kaelSequence&&hero==='Kael'&&kaelSequence1061.receipt(g);
   if(priorSequence?.commandId===id){
    if(priorSequence.targetId!==cmd.targetId||priorSequence.copy!==cmd.copy){reject('This Perfect Sequence command belongs to another Attack.');return}
    const result={cost:0,perfectSequence:priorSequence};
    send(ws,{type:'MECHANICS_COMMAND_ACK',room:rn,from:'SERVER',data:{id,duplicate:true,result,turn:turnPublic3300(r)}});return;
   }
   const timeStopUsed=startTimeStop&&hero==='Vaelis'&&g.campaign?.runicTimeStopUse1061;
   if(timeStopUsed?.commandId===id){
    if(timeStopUsed.cardUid!==cmd.cardUid){reject('That Time Stop command belongs to another card.');return}
    send(ws,{type:'MECHANICS_COMMAND_ACK',room:rn,from:'SERVER',data:{id,duplicate:true,turn:turnPublic3300(r)}});return;
   }
   const oneShotReceipt=rowanOneShot&&hero==='Rowan'&&rowanOneShot1061.receipt(g);
   if(oneShotReceipt?.commandId===id){
    if(oneShotReceipt.quarryId!==cmd.enemyId||!isDeepStrictEqual(oneShotReceipt.weapon,cmd.weapon)){
     reject('This command belongs to a different Quarry or Weapon.');return;
    }
    send(ws,{type:'MECHANICS_COMMAND_ACK',room:rn,from:'SERVER',data:{id,duplicate:true,result:{shot:clone3301(oneShotReceipt)},turn:turnPublic3300(r)}});return;
   }
   const savedHunt=startOwlbearHunt&&owlbearHunt1061.record(g);
   if(savedHunt?.commandId===id){
    if(savedHunt.hero!==hero||savedHunt.tileKey!==cmd.tileKey){reject('This Hunt choice belongs to another Hero or Location.');return}
    send(ws,{type:'MECHANICS_COMMAND_ACK',room:rn,from:'SERVER',data:{id,duplicate:true,turn:turnPublic3300(r)}});return;
   }
   const saintReceipt=saintIcon1061&&mechanics33621.saintIconReceipt(g);
   if(saintReceipt?.commandId===id){
    if(saintReceipt.actor!==hero||saintReceipt.target!==cmd.targetHero||cmd.itemKey!=='loot:LT144'){
     reject('That Saint’s Icon command id belongs to a different choice.');return;
    }
    send(ws,{type:'MECHANICS_COMMAND_ACK',room:rn,from:'SERVER',data:{id,duplicate:true,result:clone3301(saintReceipt.result),turn:turnPublic3300(r)}});return;
   }
   const heartReceipt=worldTreeHeart1061&&mechanics33621.worldTreeHeartReceipt(g);
   if(heartReceipt?.commandId===id){
    if(heartReceipt.actor!==hero||cmd.itemKey!=='loot:LT152'||!isDeepStrictEqual(heartReceipt.cleanses,cmd.cleanses)){
     reject('That Heart of the World Tree command id belongs to a different selection.');return;
    }
    send(ws,{type:'MECHANICS_COMMAND_ACK',room:rn,from:'SERVER',data:{id,duplicate:true,result:clone3301(heartReceipt.result),turn:turnPublic3300(r)}});return;
   }
   const rallyReceipt=rallyingPresence&&healingSummons33627.rallyingPresenceUses(g).find(receipt=>receipt.commandId===id);
   if(rallyReceipt?.commandId===id){
    if(rallyReceipt.hero!==hero){reject('That command id belongs to another Hero.');return}
    send(ws,{type:'MECHANICS_COMMAND_ACK',room:rn,from:'SERVER',data:{id,duplicate:true,result:clone3301(rallyReceipt.result),turn:turnPublic3300(r)}});return;
   }
   const sabotageQuest1061=q005Crates1061?'Q005':'Q010';
   const sabotageReceipt1061=sabotage1061&&Array.isArray(g?.sabotageActionReceipts1061)&&g.sabotageActionReceipts1061.find(receipt=>receipt.id===id);
   if(sabotageReceipt1061&&r.adventureStarted&&t&&!t.resolving&&t.phase==='Hero Phase'&&Number(cmd.round)===t.round&&g.campaign?.currentQuest===sabotageQuest1061){
    const requestedCharge=cmd.useCharge===undefined?false:cmd.useCharge;
    if(sabotageReceipt1061.hero!==hero||sabotageReceipt1061.op!==cmd.op||sabotageReceipt1061.tileKey!==cmd.tileKey||
       sabotageReceipt1061.round!==t.round||sabotageReceipt1061.epoch!==questEpoch33626(r)||q005Crates1061&&sabotageReceipt1061.result.usedCharge!==requestedCharge){
     reject('That command id belongs to a different sabotage action.');return;
    }
    send(ws,{type:'MECHANICS_COMMAND_ACK',room:rn,from:'SERVER',data:{id,duplicate:true,result:clone3301(sabotageReceipt1061.result),turn:turnPublic3300(r)}});return;
   }
   if(!r.adventureStarted||!t||t.resolving||(t.phase!=='Hero Phase'&&!(fv&&g.campaign?.downtime))||Number(cmd.round)!==t.round||(!citadelAnswer&&!equipmentMovementChoice&&!forcedCountermeasure&&!fv&&!fvEntry&&!shop1067&&!heartseedRecovery&&!q058SetupChoice&&!beastRewardClaim&&(t.turnHero!==hero||t.passed[hero]))||heroDefeated3300(g,hero)&&!citadelAnswer&&!equipmentMovementChoice&&!forcedCountermeasure){reject('Only the living eligible current Hero may use this action during their turn.');return}
   if(enemyWorld1074.pendingHoldLineDeparture(g,hero)&&!holdLineChoice){reject('Answer Hold the Line before taking another action.');return}
   if(noWitnesses1061.pending(g,hero)&&!noWitnesses&&!fv&&!['CARD_ENTRY_COMPLETE','RESOLVE_HEAL_PASSIVE'].includes(cmd.op)){
    reject('Finish the current No Witnesses choice first.');return;
   }
   const freeWard=placeArcaneWard&&cmd.runicTimeStop1061&&resolveRunicTimeStopCard1061(g,hero,cmd.runicTimeStop1061);
   if(placeArcaneWard&&cmd.runicTimeStop1061&&(!freeWard||freeWard.id!==arcaneWard1061.cardId||freeWard.uid!==cmd.cardUid)){
    reject('Use the exact Arcane Ward card offered by Time Stop.');return;
   }
   if(!citadelAnswer&&!arcLightningChoice&&!declineTimeStop&&!freeWard&&runicTimeStopOffer1061(g,hero)){reject('Choose or decline the additional Time Stop card first.');return}
   if((startTimeStop||startReality)&&(t.pendingByHero?.[hero]||resourceRollPending1058(g)||firstVisit1061.blocking(g,hero))){reject('Resolve the current effect before using this Spell ability.');return}
   if(!citadelAnswer&&lucienStorm1061.pending(g,hero)&&!lucienStorm&&!equipmentMovementChoice&&!fv&&!['CARD_ENTRY_COMPLETE','RESOLVE_HEAL_PASSIVE'].includes(cmd.op)){reject('Finish Storm of Blades before starting another action.');return}
   if(!citadelAnswer&&kaelBeyond1061.pending(g,hero)&&!kaelBeyond&&!equipmentMovementChoice&&!fv&&!['CARD_ENTRY_COMPLETE','RESOLVE_HEAL_PASSIVE'].includes(cmd.op)){reject('Finish Beyond Motion before starting another Action.');return}
   if(!citadelAnswer&&garrukRampage1061.current(g,hero)&&!rampageStrike&&!equipmentMovementChoice&&!['CARD_ENTRY_COMPLETE','RESOLVE_HEAL_PASSIVE'].includes(cmd.op)){reject('Resolve the current Rampage Attack first.');return}
   if(!citadelAnswer&&drivingAssault1061.current(g,hero)&&!drivingChoice&&!equipmentMovementChoice&&!fv&&!['CARD_ENTRY_COMPLETE','RESOLVE_HEAL_PASSIVE'].includes(cmd.op)){reject('Finish the current Driving Assault effect first.');return}
   if(!citadelAnswer&&garrukTitan1061.pending(g,hero)&&!titanExtra&&!furyFollowUp&&!equipmentMovementChoice&&!fv&&!['CARD_ENTRY_COMPLETE','RESOLVE_HEAL_PASSIVE'].includes(cmd.op)){reject('Resolve the current Titan Unbound follow-up first.');return}
   if(!citadelAnswer&&garrukFury1061.pending(g,hero)&&!furyFollowUp&&!equipmentMovementChoice&&!fv&&!['CARD_ENTRY_COMPLETE','RESOLVE_HEAL_PASSIVE'].includes(cmd.op)){reject('Resolve the Relentless Fury choice first.');return}
   if(fv&&scoutCompass1061.deckPending(g)){reject('Finish the current Scout’s Compass choice first.');return}
   if(fv&&resourceRollPending1058(g)){reject('Resolve the mandatory hazard or Quest roll first.');return}
   if(portalAction&&(t.pendingByHero?.[hero]||worldTreeBow1061.pending(g,hero))){reject('Resolve the current effect before working with the Ancient Portal.');return}
   if((beastRewardClaim||clearBeastWebs)&&(resourceRollPending1058(g)||t.pendingByHero?.[hero])){reject('Resolve the current effect before using the Encounter option.');return}
   if(ritualCircleAction&&(resourceRollPending1058(g)||t.pendingByHero?.[hero]||r.enemyActivation1074||pendingEnemyActivation1074(g)||
      cmd.action==='disrupt-ritual'&&firstVisit1061.blocking(g,hero))){reject('Resolve the current effect before using the Ritual Circle.');return}
   if(firstVisitReward1061&&(t.pendingByHero?.[hero]||t.phase!=='Hero Phase')){reject(`Resolve the current effect before choosing the ${firstVisitReward1061.label} reward.`);return}
   r.mechanicsCommands33621??=new Set(g.mechanicsProcessed33621||[]);
   if(r.mechanicsCommands33621.has(id)){
    if(sabotage1061)reject('That command id has already been used.');
    else send(ws,{type:'MECHANICS_COMMAND_ACK',room:rn,from:'SERVER',data:{id,duplicate:true}});
    return;
   }
   if(!citadelAnswer&&!earthbreakerChoice&&!forcedCountermeasure&&maulOfTheMountain1061.pending(g).length){reject('Resolve the Earthbreaker choice before taking another Action.');return;}
   const nightstalkerContinuation=cmd.op==='NIGHTSTALKER_EXTRA_TURN_1061';
   const extraTurnSource=nightstalkerContinuation?'EQ044':cmd.op==='EXTRA_TURN'?'LT150':null;
   const statusOffer=currentGarrukStatusOffer1061(r);
   const matchesExtraStatus=hero==='Garruk'&&statusOffer?.op===cmd.op&&statusOffer?.commandId===id;
   if(statusOffer?.extraTurnSource&&!matchesExtraStatus&&!arcLightningChoice){reject('Finish Garruk’s pending extra-turn damage Reaction.');return}
   const reloadCrossbow=['RELOAD_EXPLOSIVE_CROSSBOW_1061','RELOAD_HEAVY_CROSSBOW_1061'].includes(cmd.op);
   if(reloadCrossbow&&(resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero)||
      r.enemyActivation1074||pendingEnemyActivation1074(g))){
    reject('Resolve the current effect before reloading the Crossbow.');return;
   }
   if(!citadelAnswer&&!chooseArrow&&!fv&&!forcedCountermeasure&&!tidalPullChoice&&!arcLightningChoice&&worldTreeBow1061.pending(g,hero)){reject('Choose a Living Arrow mode before taking an Action.');return}
   if(firstVisitReward1061?.cost&&(t.turnHero!==hero||t.passed?.[hero])){reject('Activate the Ancient Portal during your Hero’s turn.');return}
   if(!citadelAnswer&&!arcLightningChoice&&(scoutKit1061.owned(r.explorePending3305?.[hero])||r.explorePending3305?.[hero]&&!ancientOakChoice&&!['STANCE','REFRESH'].includes(cmd.op))){reject('Resolve the current prompt before taking another Action.');return}
   const resolvingUndertowEntry=fv&&encounterEffects1070.undertow(g)?.entry?.hero===hero;
   const resolvingFinaleMaul=earthbreakerChoice&&healingSummons33627.perfectFinaleReceipt(g,hero);
   if(!citadelAnswer&&healingSummons33627.hasPending(g,hero)&&!tidalPullChoice&&!arcLightningChoice&&!resolvingUndertowEntry&&!resolvingFinaleMaul&&!['CARD_ENTRY_COMPLETE','RESOLVE_HEAL_PASSIVE','ROCKET_BOOTS_CONTINUE','PERFECT_FINALE_CONTINUE_1061'].includes(cmd.op)){reject('Resolve the card movement First Visit before another Action.');return}
   if(!citadelAnswer&&!equipmentMovementChoice&&!chooseArrow&&!(nightstalkerContinuation&&matchesExtraStatus)&&!fv&&!shop1067&&!heartseedRecovery&&!q058SetupChoice&&!finishFinale1061&&!beastRewardClaim&&statusRules33627.has(statusRules33627.body(g,hero),'Knocked Down')&&!['STAND','CARD_ENTRY_COMPLETE','RESOLVE_HEAL_PASSIVE'].includes(cmd.op)){reject('Stand before taking another Action.');return}
   if(!citadelAnswer&&!holdLineChoice&&!equipmentMovementChoice&&!fv&&!shop1067&&!heartseedRecovery&&!q058SetupChoice&&!finishFinale1061&&!beastRewardClaim&&statusRules33627.has(statusRules33627.body(g,hero),'Stunned')&&!['CARD_ENTRY_COMPLETE','RESOLVE_HEAL_PASSIVE'].includes(cmd.op)){reject('Stunned Heroes cannot perform Actions.');return}
   if(!citadelAnswer&&g.mechanics33621?.heroes?.[hero]?.rapidPendingId&&!tidalPullChoice&&!arcLightningChoice&&cmd.op!=='FINISH_RAPID'){reject('Finish the pending Rapid Fire action first.');return}
   if(cmd.op==='COMMAND_BONE_SERVANT'&&(resourceRollPending1058(g)||t.pendingByHero?.[hero])){reject('Resolve the current effect before commanding a Servant.');return}
   if((smokeBomb1061||useLighting||useWhetstone1061||prepareFletching||prepareOil||useWargSalve||placeEntryLoot1061||damageConsumable1089||cmd.op==='ROPE_GRAPNEL_1061')&&(resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero))){reject('Resolve the current effect before using this consumable.');return}
   if(veteransResolve&&(resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero)||r.enemyActivation1074||pendingEnemyActivation1074(g))){
    reject('Resolve the current effect before playing Veteran’s Resolve.');return;
   }
   if(cleansingSmoke&&(resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero)||r.enemyActivation1074||pendingEnemyActivation1074(g))){reject('Resolve the current effect before playing Cleansing Smoke.');return}
   if(perfectForm1061&&(resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero))){reject('Resolve the current effect before using Perfect Form.');return}
   if((startFinale1061||continueFinale1061)&&(resourceRollPending1058(g)||startFinale1061&&t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero)||r.enemyActivation1074||pendingEnemyActivation1074(g))){reject('Resolve the current effect before using Perfect Finale.');return}
   if(rallyingPresence&&(resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero))){reject('Resolve the current effect before using Rallying Presence.');return}
   if(strongboxOpen1061&&(resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero))){reject('Resolve the current effect before opening the Strongbox.');return}
   if((worldrootSeed1061||saintIcon1061||worldTreeHeart1061)&&(resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero)||r.enemyActivation1074||pendingEnemyActivation1074(g))){
    reject(worldTreeHeart1061?'Resolve the current effect before using the Heart of the World Tree.':saintIcon1061?'Resolve the current effect before using Saint’s Icon.':'Resolve the current effect before using Worldroot Seed.');return;
   }
   if(beastLore1061&&(resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero))){reject('Resolve the current effect before playing Beast Lore.');return}
   if(quickStrikeMove&&(t.pendingByHero?.[hero]||r.enemyActivation1074||pendingEnemyActivation1074(g))){reject('Resolve the current effect before using Quick Strike.');return}
   if(shadowStepMove&&(r.enemyActivation1074||pendingEnemyActivation1074(g))){
    reject('Resolve the current effect before using Shadow Step.');return;
   }
   const beastCombatActive=encounterEffects1070.beastCombatActive(g);
   const extraReaction=extraTurnSource?prepareGarrukExtraTurn1061(r,rn,ws,cmd,extraTurnSource):null;
   if(extraReaction?.waiting)return;
   if(extraReaction?.error){reject(extraReaction.error);return}
   const spiritCourtChoice=fv&&cmd.feature==='L129'&&cmd.action==='pick'?
    String(g.firstVisit1061?.entries?.L129?.pending?.choices?.[cmd.indices?.[0]]||''):'';
   const runicFirstVisit=spiritCourtChoice.startsWith('craft-rune:'),rosaryFirstVisit=spiritCourtChoice==='craft:CR061';
   const mechanicsBaseline1061=ballistaObjectAttack||miraBallistaPlay||lightBeacon||playAldricHoldLine||holdLineChoice||playHeroicCharge||playCoordinatedStrike||finalObjectivePayment||objectiveWithHoldTheLine||veteransResolve||aldricDefenseStart||citadelAnswer||guardedMerchantPurchase||travelingMerchantPurchase||merchantGuardCombat||scoutPatrol1061.active(g)||searchTravelGold1061.active(g)||lostMerchantTransaction||placeArcaneWard||statusRules33627.hollowPressureAvailable(g)||captainsOrders1061.record(g)?.stage==='alive'||equipmentMovementChoice||forcedCountermeasure||rowanOneShot||lucienStorm||noWitnesses||kaelBeyond||kaelSequence||nightSovereign||garrukAttackAction||drivingAction||reloadCrossbow||startReality||startTimeStop||declineTimeStop||runicFirstVisit||rosaryFirstVisit||predatorMark||extraReaction?.pending||chooseArrow||bowObjectAttack||prepareFletching||prepareOil||useWargSalve||fletchingObjectAttack||saintIcon1061||worldTreeHeart1061||quickStrikeMove||shadowStepMove||firstVisitMove||startOwlbearHunt||owlbearHunt1061.record(g)?.stage==='hunting'||strongboxOpen1061||sabotage1061||q010FortressAttack||q013Rescue||q017Supply||q024Ward||q072Ward||rallyingPresence||firstVisitReward1061||ritualCircleAction||startFinale1061||continueFinale1061||beastLore1061||ancientOakChoice||perfectForm1061||worldrootSeed1061||beastRewardClaim||clearBeastWebs||beastCombatActive||covenantObjective1074||q053MemoryAnchor||q033ForgeNode1074||q035Lift1074||q038Herbalist1074||q039Vein1074||sampleInspect33624?
    {...scoutRoomBaseline1061(r),mechanicsCommands33621:new Set(r.mechanicsCommands33621),snareLocations33622:r.snareLocations33622,
     ...(forcedCountermeasure||tidalPullChoice||arcLightningChoice||nightSovereign?{enemyTombstones3301:new Set(r.enemyTombstones3301||[])}:{})}:null;
   let result,titanStatusOffer=null;
   if(extraTurnSource){
    result=beginExtraTurn33621(r,hero,extraTurnSource,extraReaction?.sourceOptions);
    if(!result.error&&extraReaction?.pending)delete g[garrukStatusReaction1061.field];
   }
   else if(cmd.op==='FINISH_RAPID'){const ms=mechanics33621.hero(g,hero);if(!ms.rapidPendingId)result={error:'No Rapid Fire action is pending.'};else{delete ms.rapidPendingId;t.pendingByHero[hero]=false;result={finished:true}}}
   else{
    const trial=clone3301(g);setHeroActions3300(trial,hero,t.actions[hero]);
    const typedDivineResolve=[];
    if(arcLightningChoice){
     const before=encounterCompletion33627.capture(trial);
     const log=text=>(trial.adventureLog??=[]).unshift(text);
     const hit=withEnemyRules1074(trial,()=>enemyWorld1074.chooseArcLightning(trial,hero,cmd,{log}));
     if(hit.error)result=hit;
     else{
      const affected={enemyId:hit.enemyId,hpBefore:hit.hpBefore,hpAfter:hit.hpAfter,
       tileBefore:hit.tileKey,tileAfter:hit.tileKey,removed:hit.defeated};
      const enemy=enemyWorld1074.find(trial,hit.enemyId,true)?.en;
      if(hit.defeated&&enemy&&!enemy.noXp1074&&!enemy.noLoot1074&&!enemy._killOwner32521){
       enemy._killOwner32521=enemy._heroKillCredited32519=hero;
       const kills=trial.heroKills3259??={};
       kills[hero]=Number(kills[hero]||0)+1;
      }
      if(hit.defeated&&enemy){
       partyResourceSources1058.recordCaravanAmbushDefeat(trial,enemy,hit.hpBefore);
       trial.tiles[hit.tileKey].enemies=trial.tiles[hit.tileKey].enemies.filter(figure=>figure!==enemy);
      }
      result={arcLightning:hit,enemyDamage:[affected],enemyChanged1074:true};
      partyResourceSources1058.combat(trial,result.enemyDamage);
      encounterCompletion33627.closeDefeated(trial,before,{actor:hero,commandId:id,applied:result.enemyDamage});
      t.pendingByHero[hero]=roomMaulContinuation1061(r,trial,hero);
     }
    }else if(equipmentMovementChoice){
     const movement=tidalPullChoice?tridentOfTheTides1061:maulOfTheMountain1061;
     const target=movement.pending(trial,hero).find(offer=>offer.id===cmd.offerId)?.target;
     const enemy=target&&enemyWorld1074.find(trial,target,false),beforeHp=Number(enemy?.en.hp||0);
     const log=text=>(trial.adventureLog??=[]).unshift(text);
     const options={log,random:()=>crypto.randomInt(0,6)/6};
     result=withEnemyRules1074(trial,()=>tidalPullChoice?movement.decide(trial,hero,cmd,options):
      movement.decide(trial,hero,cmd.offerId,cmd.destination,options));
     if(!result.error){
      if(result.moved){
       const ward=enemy.en.hp>0&&enterRoomArcaneWard1061(trial,enemy.en,enemy.key,result.tileKey,{log});
       if(ward?.divineResolve)result.divineResolve=ward.divineResolve;
       if(ward?.vampiricDefeat1061)result.vampiricDefeat1061=ward.vampiricDefeat1061;
       const countermeasure=automaticCountermeasure1061.recordForced(trial,enemy.en,
        {entryId:cmd.offerId,sourceHero:hero,from:enemy.key,to:result.tileKey});
       if(countermeasure)result.countermeasurePending=true;
       log(`${tidalPullChoice?'Tidal Pull':'Earthbreaker'}: ${enemy.en.name} moves to ${trial.tiles[result.tileKey].name}.`);
       result.enemyChanged1074=true;
       if(Number(enemy.en.hp)<beforeHp)result.enemyDamage=[{enemyId:enemy.en.roomEnemyId3301,hpBefore:beforeHp,
        hpAfter:Number(enemy.en.hp),tileBefore:enemy.key,tileAfter:result.tileKey,removed:Number(enemy.en.hp)<=0}];
      }
      if(!result.countermeasurePending)lucienStorm1061.finishIfNoTarget(trial,hero);
      t.pendingByHero[hero]=roomMaulContinuation1061(r,trial,hero);
     }
    }else if(forcedCountermeasure){
     const log=text=>(trial.adventureLog??=[]).unshift(text);
     result=withEnemyRules1074(trial,()=>automaticCountermeasure1061.resolveForced(trial,hero,cmd,{log}));
     if(!result.error){
      const hit=result.countermeasure;
      if(hit){result.enemyChanged1074=true;result.enemyDamage=[{enemyId:hit.enemyId,hpBefore:hit.hpBefore,hpAfter:hit.hpAfter,
       tileBefore:hit.to,tileAfter:hit.to,removed:hit.hpAfter===0}];}
      lucienStorm1061.finishIfNoTarget(trial,result.sourceHero);
      t.pendingByHero[result.sourceHero]=roomMaulContinuation1061(r,trial,result.sourceHero);
     }
    }else if(placeArcaneWard){
     const pending=!!(resourceRollPending1058(g)||firstVisit1061.blocking(g,hero)||r.enemyActivation1074||pendingEnemyActivation1074(g)||
      !freeWard&&t.pendingByHero?.[hero]);
     const encounter=encounterCompletion33627.capture(g);
     result=arcaneWard1061.place(trial,hero,cmd,{pending,turnHero:t.turnHero,commandId:id,free:!!freeWard,
      encounterToken:encounter?.aliveCount?encounter.token:null});
     if(!result.error&&freeWard){
      delete trial.runicTimeStopOffer1061;
      runicTimeStopLog1061(trial,'Time Stop: Arcane Ward was played without spending an Action.');
      result.timeStop=true;
      result.pending=false;
     }
    }else if(startReality)result=startRunicReality1061(trial,hero,cmd);
    else if(startTimeStop)result=startRunicTimeStop1061(trial,hero,cmd);
    else if(declineTimeStop){
     const offer=runicTimeStopOffer1061(trial,hero);
     if(!offer||offer.id!==cmd.offerId)result={error:'There is no current Time Stop card choice.'};
     else {delete trial.runicTimeStopOffer1061;result={timeStop:true,declined:true}}
    }else if(playCoordinatedStrike){
     const pending=resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero)||pendingEnemyActivation1074(g);
     const connected=[...r.clients].some(peer=>peer.role===cmd.ally&&peer.joinReady&&peer.readyState===1);
     result=pending?{error:'Resolve the current effect before playing Coordinated Strike.'}:
      coordinatedStrike1061.start(trial,hero,cmd,{turnHero:t.turnHero,connected});
    }else if(playHeroicCharge){
     const participants=[hero,...(Array.isArray(cmd.allies)?cmd.allies:[])];
     const pending=resourceRollPending1058(g)||pendingEnemyActivation1074(g)||participants.some(h=>
      party3300(g).includes(h)&&(t.pendingByHero?.[h]||r.explorePending3305?.[h]||firstVisit1061.blocking(g,h)||healingSummons33627.hasPending(g,h)));
     const source=enemyProofSource1074(cmd);
     const log=message=>{const history=trial.adventureLog??=[];history.unshift(message);history.length=Math.min(history.length,250)};
     const connected=ally=>[...r.clients].some(peer=>peer.role===ally&&peer.joinReady&&peer.readyState===1);
     const entry=(movers,from,destination)=>{
      const [fx,fy]=from.split(',').map(Number),[x,y]=destination.split(',').map(Number);
      partyResourceSources1058.migrate(trial);
      for(const mover of movers){
       partyResourceSources1058.witnessStart(trial,mover,{x:fx,y:fy},{x,y},resourceDie1058);
       C1058.entry(trial,mover,{x:fx,y:fy},{x,y},resourceDie1058,{forced:false,commandId:id});
       C1058.escortArrival(trial,mover);
      }
      healingSummons33627.entryPassives(trial,movers,destination,{}, {log,random:Math.random},hero);
      for(const mover of movers){
       const tile=trial.tiles[destination];
       if(heroHpRead3303(g,mover)>0&&heroHpRead3303(trial,mover)<=0){statusRules33627.markHeroDefeated(trial,mover);continue}
       if(enemyWorld1074.key(statusRules33627.position(trial,mover))!==destination)continue;
       if(!healingSummons33627.makeEntryReceipt(trial,mover,destination,{commandId:`${id}-entry-${mover}`})&&
          tile.visited&&firstVisit1061.catalog[tile.id]?.campaign)firstVisit1061.entry(trial,destination,mover);
      }
     };
     result=source||pending?{error:source||'Resolve the current effect before playing Heroic Charge.'}:
      withEnemyRules1074(trial,()=>heroicCharge1061.start(trial,hero,cmd,{turnHero:t.turnHero,connected,entry,log}));
    }else if(aldricDefenseStart){
     const pending=!!(resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero)||
       r.enemyActivation1074||pendingEnemyActivation1074(g));
     result=aldricDefenseStart.start(trial,hero,{turnHero:t.turnHero,passed:t.passed?.[hero],pending,
      log:text=>(trial.adventureLog??=[]).unshift(text)});
    }else if(citadelAnswer||holdLineChoice||lucienStorm||noWitnesses||kaelBeyond||kaelSequence||garrukAttackAction||drivingAction){
     const pending=!!(resourceRollPending1058(g)||t.pendingByHero?.[hero]&&!lucienStorm1061.pending(g,hero)&&!noWitnesses1061.pending(g,hero)&&!kaelBeyond1061.pending(g,hero)&&
       !garrukTitan1061.pending(g,hero)&&!garrukRampage1061.current(g,hero)&&!garrukFury1061.pending(g,hero)&&!drivingAssault1061.current(g,hero)||
       firstVisit1061.blocking(g,hero)||r.enemyActivation1074||pendingEnemyActivation1074(g));
     const encounterBefore=encounterCompletion33627.capture(g);
     const battles=C1058.battleBefore(g),evidence=partyResources1058.balances(g).evidence;
     const log=message=>{const history=trial.adventureLog??=[];history.unshift(message);history.length=Math.min(history.length,250)};
     const random=()=>crypto.randomInt(0,0x100000000)/0x100000000,context={turnHero:t.turnHero,passed:t.passed?.[hero],pending,commandId:id,log,random};
     context.credit=typedDivineResolveCredit1061(g,trial,hero,typedDivineResolve,{log,random,commandId:id});
     result=withEnemyRules1074(trial,()=>{
      if(holdLineChoice)return enemyWorld1074.answerHoldLineDeparture(trial,hero,cmd,context);
      if(citadelAnswer){
       const rules=legendaryBastion1061.lastCitadel,receipt=rules.answer(trial,hero,cmd.hitId,cmd.targetId,{log,credit:context.credit});
       if(!receipt)return {error:'That Last Citadel Reaction or Attack target is no longer available.'};
       const attack=receipt.attack,target=attack&&enemyWorld1074.find(g,attack.enemyId,true);
       const enemyDamage=target?[{enemyId:attack.enemyId,hpBefore:attack.before,hpAfter:attack.after,
        tileBefore:target.key,tileAfter:target.key,removed:!!attack.defeated}]:[];
       return {cost:receipt.cost,lastCitadel:receipt,enemyDamage,patchChanged:true};
      }
      if(lucienStorm)return lucienStorm1061.resolve(trial,hero,cmd,{...context,prompts:pending});
      if(noWitnesses)return noWitnesses1061.resolve(trial,hero,cmd,{...context,pendingEffect:pending});
      if(kaelBeyond)return kaelBeyond1061.resolve(trial,hero,cmd,{...context,pendingEffect:pending});
      if(kaelSequence)return kaelSequence1061.resolve(trial,hero,cmd,{...context,room:true});
      if(titanStart)return garrukTitan1061.start(trial,hero,context);
      if(titanExtra)return garrukTitan1061.resolve(trial,hero,cmd,context);
      if(furyFollowUp)return garrukFury1061.resolve(trial,hero,cmd,context);
      if(drivingMove)return drivingAssault1061.move(trial,hero,cmd,context);
      if(drivingChoice)return drivingAssault1061.choose(trial,hero,cmd,context);
      if(rampageMove)return garrukRampage1061.move(trial,hero,cmd,context);
      return garrukRampage1061.strike(trial,hero,cmd,context);
     });
     if((drivingChoice||holdLineChoice)&&result.forcedEnemyEntry){
      const entry=result.forcedEnemyEntry,enemy=enemyWorld1074.find(trial,entry.enemyId,false)?.en;
      if(enemy&&automaticCountermeasure1061.recordForced(trial,enemy,{...entry,entryId:id,sourceHero:hero}))
       result.countermeasurePending=true;
     }
     if(!result.error&&(rampageMove||drivingMove||(kaelBeyond||noWitnesses)&&result.enemyEntries1074?.length)){
      const [move]=result.enemyEntries1074;
      const [x,y]=move.fromKey.split(',').map(Number),[tx,ty]=move.toKey.split(',').map(Number);
      const from={x,y},to={x:tx,y:ty};
      partyResourceSources1058.migrate(trial);partyResourceSources1058.witnessStart(trial,hero,from,to,resourceDie1058);
      C1058.entry(trial,hero,from,to,resourceDie1058,{forced:false,commandId:id});C1058.escortArrival(trial,hero);
     }
     if(!result.error&&result.enemyDamage?.length){
      if(lucienStorm||noWitnesses||kaelBeyond||kaelSequence||result.holdLineDeparture?.accepted)rememberVerifiedAttack1061(trial,hero,id);
      for(const hit of result.enemyDamage){
       const defeated=hit.removed&&enemyMap3301(g).get(hit.enemyId)?.enemy;
       if(defeated)locationQuest33627.awardRaiderKey(trial,hero,{...defeated,hp:0},{beforeHp:hit.hpBefore,removed:true});
      }
      partyResourceSources1058.combat(trial,result.enemyDamage);C1058.evidenceGain(trial,evidence,'combat');
      C1058.afterCombat(trial,battles);partyResourceSources1058.exposeKiller(trial);
      encounterCompletion33627.closeDefeated(trial,encounterBefore,{actor:hero,commandId:id,applied:result.enemyDamage});
     }
    }else if(rowanOneShot){
     const pending=!!(resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero)||
       r.enemyActivation1074||pendingEnemyActivation1074(g));
     const encounterBefore=encounterCompletion33627.capture(g);
     const battles=C1058.battleBefore(g),evidence=partyResources1058.balances(g).evidence;
     const log=message=>{const history=trial.adventureLog??=[];history.unshift(message);history.length=Math.min(history.length,250)};
     const random=()=>crypto.randomInt(0,0x100000000)/0x100000000;
     const credit=typedDivineResolveCredit1061(g,trial,hero,typedDivineResolve,{log,random,commandId:id});
     result=withEnemyRules1074(trial,()=>rowanOneShot1061.resolve(trial,hero,cmd,{turnHero:t.turnHero,
      passed:t.passed?.[hero],pending,commandId:id,log,random,credit}));
     if(!result.error){
      rememberVerifiedAttack1061(trial,hero,id);
      for(const hit of result.enemyDamage){
       const defeated=hit.removed&&enemyMap3301(g).get(hit.enemyId)?.enemy;
       if(defeated)locationQuest33627.awardRaiderKey(trial,hero,{...defeated,hp:0},{beforeHp:hit.hpBefore,removed:true});
      }
      partyResourceSources1058.combat(trial,result.enemyDamage);C1058.evidenceGain(trial,evidence,'combat');
      C1058.afterCombat(trial,battles);partyResourceSources1058.exposeKiller(trial);
      encounterCompletion33627.closeDefeated(trial,encounterBefore,{actor:hero,commandId:id,applied:result.enemyDamage});
     }
    }else if(beastRewardClaim)result=encounterEffects1070.claimBeastReward(trial,hero,cmd,{random:beastRewardRandom1061});
    else if(clearBeastWebs)result=encounterEffects1070.clearSpiderWebs(trial,hero,cmd.receipt);
    else if(ancientOakChoice)result=withEnemyRules1074(trial,()=>firstVisit1061.chooseOak(trial,hero,cmd.choice||{},{random:()=>crypto.randomInt(0,0x100000000)/0x100000000}));
    else if(firstVisitReward1061)result=withEnemyRules1074(trial,()=>firstVisitCache1061.chooseReward(trial,hero,cmd,{random:()=>crypto.randomInt(0,0x100000000)/0x100000000}));
    else if(fv){try{result=withEnemyRules1074(trial,()=>firstVisit1061.execute(trial,hero,cmd,{turnHero:t.turnHero,requireActive:true,commandId:id,random:Math.random}))}catch(_){result={error:'Invalid or expired First Visit choice.'}}if(!result.error){result.patchChanged=true;
      if(result.fvMove){const m=result.fvMove,[fx,fy]=m.from.split(',').map(Number),[x,y]=m.to.split(',').map(Number);partyResourceSources1058.migrate(trial);partyResourceSources1058.witnessStart(trial,m.hero,{x:fx,y:fy},{x,y},resourceDie1058);C1058.entry(trial,m.hero,{x:fx,y:fy},{x,y},resourceDie1058,{forced:false,commandId:id});C1058.escortArrival(trial,m.hero);healingSummons33627.entryPassives(trial,[m.hero],m.to,{}, {random:Math.random,actor:hero},hero);const entry=healingSummons33627.makeEntryReceipt(trial,m.hero,m.to,{commandId:id+'-entry'});if(entry)trial.healingEntries33627[m.hero].firstVisit1063=true;else if(trial.tiles[m.to]?.visited&&firstVisit1061.catalog[trial.tiles[m.to].id]?.campaign)firstVisit1061.entry(trial,m.to,m.hero);}
      if(result.fvDamage?.length){const encounterBefore=encounterCompletion33627.capture(g),beforeBattles=C1058.battleBefore(trial),beforeEvidence=partyResources1058.balances(trial).evidence;partyResourceSources1058.combat(trial,result.fvDamage);C1058.evidenceGain(trial,beforeEvidence,'combat');C1058.afterCombat(trial,beforeBattles);partyResourceSources1058.exposeKiller(trial);encounterCompletion33627.closeDefeated(trial,encounterBefore,{actor:hero,commandId:id,applied:result.fvDamage});}
     }
    }else if(cmd.op==='Q001_OBJECTIVE_1065'){
     result=(resourceRollPending1058(g)||t.pendingByHero?.[hero])?{error:'Resolve the current effect before using the Stonebrook objective.'}:locationQuest33627.spendQ001Objective(trial,hero,String(cmd.kind||''));
    }else if(startOwlbearHunt){
     const pending=!!(resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero));
     result=owlbearHunt1061.start(trial,hero,cmd.tileKey,{turnHero:t.turnHero,pending,makeEnemy:encounterEnemy1070,
      commandId:id,enemyUid:`owlbear-${crypto.randomUUID()}`});
    }else if(nightSovereign){
     const pending=!!(resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero)||
       r.enemyActivation1074||pendingEnemyActivation1074(g));
     const log=message=>{const history=trial.adventureLog??=[];history.unshift(message);history.length=Math.min(history.length,250)};
     const random=()=>crypto.randomInt(0,0x100000000)/0x100000000;
     const credit=typedDivineResolveCredit1061(g,trial,hero,typedDivineResolve,{log,random,commandId:id});
     result=withEnemyRules1074(trial,()=>nightSovereign1061.resolve(trial,hero,cmd,
       {room:true,turnHero:t.turnHero,passed:t.passed?.[hero],pending,log,random,credit}));
     if(!result.error&&result.enemyDamage.length){
      const encounterBefore=encounterCompletion33627.capture(g),battles=C1058.battleBefore(trial),evidence=partyResources1058.balances(trial).evidence;
      for(const hit of result.enemyDamage){
       if(!hit.removed)continue;
       const prior=enemyMap3301(g).get(hit.enemyId)?.enemy;
       if(!prior)continue;
       const defeated={...prior,hp:0};
       if(hit.hpBefore>0&&hit.hpAfter===0&&enemyWorld1074.trophyHunter(trial,hero,defeated,{log,trophyHunter:true}))
        r.goldContext1067={source:'Equipment',hero,cardId:'EQ101',detail:'Goblin Fang Talisman — Trophy Hunter'};
       locationQuest33627.awardRaiderKey(trial,hero,defeated,{beforeHp:hit.hpBefore,removed:true});
      }
      partyResourceSources1058.combat(trial,result.enemyDamage);
      C1058.evidenceGain(trial,evidence,'combat');C1058.afterCombat(trial,battles);partyResourceSources1058.exposeKiller(trial);
      encounterCompletion33627.closeDefeated(trial,encounterBefore,{actor:hero,commandId:id,applied:result.enemyDamage});
     }
    }else if(q005Crates1061){
     const pending=!!(resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero));
     result=q005Supply1061.resolveQ005Crates(trial,hero,{tileKey:cmd.tileKey,useCharge:cmd.useCharge},{turnHero:t.turnHero,pending,makeEnemy:encounterEnemy1070});
     if(!result.error){
      const log=trial.adventureLog??=[],names=result.spawned.map(enemyId=>encounterEnemy1070(enemyId)?.name||enemyId);
      log.unshift(`Q005: ${hero}${result.usedCharge?' uses Sabotage Charges and':''} destroys ${result.destroyed} Supply ${result.destroyed===1?'Crate':'Crates'}. ${result.cratesRemaining} remain.`);
      if(names.length)log.unshift(`Q005 War Camp defense: ${names.join(', ')}.`);
     }
    }else if(q013Rescue){
     const pending=!!(resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero));
     result=partyResourceSources1058.rescueCaravanSurvivor(trial,hero,cmd,{turnHero:t.turnHero,pending,makeEnemy:encounterEnemy1070});
    }else if(q024Ward){
     const pending=!!(resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero));
     const log=line=>(trial.adventureLog??=[]).unshift(line);
     result=withEnemyRules1074(trial,()=>enemyWorld1074.q024DamageWard(trial,hero,{tileKey:cmd.tileKey,turnHero:t.turnHero,pending,commandId:id,log}));
    }else if(q017Supply){
     const pending=!!(resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero));
     result=partyResourceSources1058.useQuestLedgerAction(trial,hero,cmd,{turnHero:t.turnHero,pending,makeEnemy:encounterEnemy1070});
     if(!result.error&&result.ledger)C1058.ledgerGain(trial,g.partyQuestItems);
    }else if(q010FortressAttack){
     const sourceError=enemyProofSource1074(cmd);
     const pending=!!(resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero)||
      r.enemyActivation1074||pendingEnemyActivation1074(g));
     const log=line=>{const history=trial.adventureLog??=[];history.unshift(line);history.length=Math.min(history.length,250);};
     result=sourceError?{error:sourceError}:withEnemyRules1074(trial,()=>enemyWorld1074.q010AttackFortress(trial,hero,cmd,
      {turnHero:t.turnHero,pending,commandId:id,spawn:encounterEnemy1070,log}));
    }else if(q010Mine1061){
     const pending=!!(resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero));
     result=q010MineCharge1061.use(trial,hero,{tileKey:cmd.tileKey},{turnHero:t.turnHero,pending});
     if(!result.error)(trial.adventureLog??=[]).unshift(`Q010: ${hero} arms the Mine Collapse Charge to block the next Goblin Raider reinforcement.`);
    }else if(useLighting){
     result=mechanics33621.action(trial,hero,cmd.op,{itemKey:cmd.itemKey,choiceId:cmd.choiceId,turnHero:t.turnHero});
    }else if(useWargSalve){
     result=wargHunterSalve1061.use(trial,hero,{itemKey:cmd.itemKey},{turnHero:t.turnHero,commandId:id});
    }else if(prepareOil){
     result=goblinbaneOil1061.prepare(trial,hero,{itemKey:cmd.itemKey,weaponId:cmd.weaponId},{turnHero:t.turnHero,commandId:id});
    }else if(prepareFletching){
     result=owlbearFletching1061.prepare(trial,hero,{itemKey:cmd.itemKey,weaponId:cmd.weaponId},{turnHero:t.turnHero,commandId:id});
    }else if(chooseArrow){
     result=worldTreeBow1061.choose(trial,hero,{mode:cmd.mode,token:cmd.token});
    }else if(useWhetstone1061){
     result=mechanics33621.action(trial,hero,cmd.op,{itemKey:cmd.itemKey,weaponId:cmd.weaponId,turnHero:t.turnHero});
    }else if(beastLore1061){
     result=mechanics33621.action(trial,hero,cmd.op,{cardUid:cmd.cardUid,enemyId:cmd.enemyId});
    }else if(quickStrikeMove||shadowStepMove||cmd.op==='ROPE_GRAPNEL_1061'){
     const context={actor:hero,commandId:id,random:()=>crypto.randomInt(0,6)/6,log:text=>(trial.adventureLog??=[]).unshift(text)};
     result=withEnemyRules1074(trial,()=>{
      if(shadowStepMove)return wandShadows1061.decide(trial,hero,cmd,context);
      if(quickStrikeMove)return quickStrike1061.decide(trial,hero,cmd,context);
      return mechanics33621.action(trial,hero,cmd.op,{itemKey:cmd.itemKey,tileKey:cmd.tileKey});
     });
     if(result.enemyEntries1074?.length){
      const [move]=result.enemyEntries1074,[x,y]=move.fromKey.split(',').map(Number),[tx,ty]=move.toKey.split(',').map(Number);
      const from={x,y},to={x:tx,y:ty};
      partyResourceSources1058.migrate(trial);partyResourceSources1058.witnessStart(trial,hero,from,to,resourceDie1058);
      C1058.entry(trial,hero,from,to,resourceDie1058,{forced:false,commandId:id});C1058.escortArrival(trial,hero);
      const dest=trial.tiles[move.toKey];
      if(dest.visited&&firstVisit1061.catalog[dest.id]?.campaign&&firstVisit1061.entry(trial,move.toKey,hero))result.patchChanged=true;
     }
    }else if(cmd.op==='HEALING_POTION_1082'){
     result=(resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero))?{error:'Resolve the current effect before using a Healing Potion.'}:withEnemyRules1074(trial,()=>mechanics33621.useHealingPotion1082(trial,hero,{itemKey:String(cmd.itemKey||''),targetHero:String(cmd.targetHero||''),random:Math.random}));
    }else if(rallyingPresence){
     result=withEnemyRules1074(trial,()=>healingSummons33627.rallyingPresence(trial,hero,{actor:hero,turnHero:t.turnHero,commandId:id,random:Math.random}));
    }else if(cmd.op==='RECOVERY_CONSUMABLE'||cmd.op==='STAMINA_DRAUGHT'){
     result=(resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero))?{error:'Resolve the current effect before using a consumable.'}:
      withEnemyRules1074(trial,()=>mechanics33621.action(trial,hero,cmd.op,{itemKey:cmd.itemKey,targetHero:cmd.targetHero,random:Math.random}));
    }else if(smokeBomb1061){
     result=mechanics33621.action(trial,hero,cmd.op,{itemKey:String(cmd.itemKey||'')});
    }else if(placeEntryLoot1061){
     result=mechanics33621.action(trial,hero,cmd.op,{itemKey:String(cmd.itemKey||''),turnHero:t.turnHero});
    }else if(cmd.op==='Q002_MOVE_WAGON_1080'){
     result=(resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero))?{error:'Resolve the current effect before escorting a Wagon.'}:locationQuest33627.moveQ002Wagon(trial,hero,cmd,{turnHero:t.turnHero});
     if(!result.error&&result.victory){
      const completion=settleQ002WagonVictory1080(trial,hero);
      if(completion.error)result={error:completion.error};
      else if(completion.changed)result.questCompletion1080=completion;
     }
    }else if(cmd.op==='LOST_CHILD_SEARCH_1064'){
     result=C1058.lostChildSearch(trial,hero,String(cmd.opportunity||''));
    }else if(cmd.op==='RAPID_FIRE'){
     const b=mechanics33621.body(trial,hero),st=mechanics33621.hero(trial,hero);
     result=!mechanics33621.equipped(trial,hero,'EQ055')?{error:'Equip Repeating Crossbow first.'}:b.actions<1?{error:'Rapid Fire needs 1 Action.'}:(st.rapidUses||0)>=3?{error:'Reload the magazine first.'}:null;
     if(!result){b.actions--;st.rapidUses=(st.rapidUses||0)+1;st.rapidPendingId=id;t.pendingByHero[hero]=true;result={shots:2,cost:1}}
    }else if(declineLostMerchant){
     result=merchantTerrain33627.declineLostMerchant(trial,hero);
    }else if(cmd.op==='MERCHANT_BUY'){
     ensureResourceStore3310(r);const kind=cmd.kind==='loot'?'loot':'equipment',quote=merchantTerrain33627.quote(trial,hero,String(cmd.itemId||''),kind);
     if(quote.error||Number(cmd.quotedPrice)!==Number(quote.price))result={error:quote.error||'The merchant price changed. Review the shop and try again.'};
      else if(Number(cmd.baseResourceSeq)!==Number(r.resourceSeq3310))result={error:'Party resources changed. Review the shop and try again.',code:'STALE_MERCHANT_RESOURCE'};
      else result=merchantTerrain33627.purchase(trial,hero,String(cmd.itemId||''),kind);
    }else if(cmd.op==='ENEMY_INTERACT_1074'){
     const sourceError=enemyProofSource1074(cmd);
     result=sourceError?{error:sourceError}:withEnemyRules1074(trial,()=>enemyWorld1074.interact(trial,hero,cmd.interaction||{},{
      turnHero:t.turnHero,commandId:id,log:text=>(trial.adventureLog??=[]).unshift(text),attackValue:(h,piece)=>{
      const attack=owlbearFletching1061.resolvePieceAttack(trial,h,piece);
      if(attack.spent)(trial.adventureLog??=[]).unshift('Owlbear Fletching: +1 Weapon Bonus. The bundle is discarded.');
      return attack.value;
     }}));
     if(!result.error)result.enemyChanged1074=true;
    }else if(cmd.op==='Q030_CHAIN_LOCK_1074'){
     const sourceError=enemyProofSource1074(cmd);result=sourceError?{error:sourceError}:(resourceRollPending1058(g)||t.pendingByHero?.[hero])?{error:'Resolve the current effect before damaging a Chain Lock.'}:withEnemyRules1074(trial,()=>enemyWorld1074.q030DamageLock(trial,hero,{lockId:cmd.lockId},{turnHero:t.turnHero}));
    }else if(q033ForgeNode1074){
     const sourceError=enemyProofSource1074(cmd);
     const pendingEffect=resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero);
     if(sourceError||pendingEffect)result={error:sourceError||'Resolve the current effect before destroying a Forge Node.'};
     else{
      const log=message=>{const history=trial.adventureLog??=[];history.unshift(String(message));history.length=Math.min(history.length,250)};
      result=withEnemyRules1074(trial,()=>enemyWorld1074.resolveQ033Node(trial,hero,{turnHero:t.turnHero,log}));
      if(!result.error)for(const target of party3300(trial)){
       if(heroHpRead3303(g,target)>0&&heroHpRead3303(trial,target)<=0)statusRules33627.markHeroDefeated(trial,target);
      }
     }
    }else if(q035Lift1074){
     const sourceError=enemyProofSource1074(cmd),ally=String(cmd.ally||''),toKey=String(cmd.toKey||'');
     const pendingEffect=resourceRollPending1058(g)||r.enemyActivation1074||pendingEnemyActivation1074(g)||
      [hero,ally].some(h=>t.pendingByHero?.[h]||firstVisit1061.blocking(g,h)||healingSummons33627.hasPending(g,h));
     if(sourceError||pendingEffect)result={error:sourceError||'Resolve the current effect before taking the Core Lift.'};
     else{
      const log=message=>{const history=trial.adventureLog??=[];history.unshift(String(message));history.length=Math.min(history.length,250)};
      result=withEnemyRules1074(trial,()=>enemyWorld1074.moveQ035Lift(trial,hero,{ally,toKey},{turnHero:t.turnHero,log}));
      if(!result.error){
       partyResourceSources1058.migrate(trial);
       C1058.pursuitEntry(trial,hero,toKey,resourceDie1058);
       for(const target of [hero,ally]){
        if(heroHpRead3303(g,target)>0&&heroHpRead3303(trial,target)<=0)statusRules33627.markHeroDefeated(trial,target);
       }
      }
     }
    }else if(q038Herbalist1074){
     const sourceError=enemyProofSource1074(cmd);
     const pendingEffect=resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero);
     if(sourceError||pendingEffect)result={error:sourceError||'Resolve the current effect before interacting with the Q038 objective.'};
     else{
      const log=message=>{const history=trial.adventureLog??=[];history.unshift(String(message));history.length=Math.min(history.length,250)};
      result=withEnemyRules1074(trial,()=>enemyWorld1074.resolveQ038Action(trial,hero,cmd.choice,{turnHero:t.turnHero,log}));
     }
    }else if(q039Vein1074){
     const sourceError=enemyProofSource1074(cmd);
     const pendingEffect=resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero);
     if(sourceError||pendingEffect)result={error:sourceError||'Resolve the current effect before damaging a Root Vein.'};
     else{
      const log=message=>{const history=trial.adventureLog??=[];history.unshift(String(message));history.length=Math.min(history.length,250)};
      result=withEnemyRules1074(trial,()=>enemyWorld1074.q039DamageVein(trial,hero,cmd.rootId,{turnHero:t.turnHero,log}));
     }
    }else if(cmd.op==='Q048_BLOOM_ROOT_1074'||heartseedRecovery){
     const sourceError=enemyProofSource1074(cmd);
     const pendingEffect=resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero);
     if(sourceError||pendingEffect)result={error:sourceError||'Resolve the current effect before using the Hollow Bloom objective.'};
     else if(!heartseedRecovery&&(typeof cmd.tileKey!=='string'||typeof cmd.rootId!=='string'||!cmd.rootId))result={error:'Choose a Bloom Root at your current Location.'};
     else{
      const opts={turnHero:t.turnHero,holdTheLineDamage:roomHoldTheLineDamage1061(r,trial),log:message=>{const history=trial.adventureLog??=[];history.unshift(String(message));history.length=Math.min(history.length,250)}};
      result=withEnemyRules1074(trial,()=>heartseedRecovery?enemyWorld1074.recoverQ048Trinket(trial,hero,opts):enemyWorld1074.resolveQ048Root(trial,hero,{tileKey:cmd.tileKey,rootId:cmd.rootId},opts));
      if(!result.error&&!heartseedRecovery){
       for(const target of party3300(trial))if(heroHpRead3303(g,target)>0&&heroHpRead3303(trial,target)<=0)statusRules33627.markHeroDefeated(trial,target);
       if(result.enemyDamage?.length){
        const encounterBefore=encounterCompletion33627.capture(g),battlesBefore=C1058.battleBefore(trial),evidenceBefore=partyResources1058.balances(trial).evidence;
        partyResourceSources1058.combat(trial,result.enemyDamage);C1058.evidenceGain(trial,evidenceBefore,'combat');C1058.afterCombat(trial,battlesBefore);partyResourceSources1058.exposeKiller(trial);
        encounterCompletion33627.closeDefeated(trial,encounterBefore,{actor:hero,commandId:id,applied:result.enemyDamage});
       }
      }
     }
    }else if(cmd.op==='Q052_BREAKWATER_REPAIR_1074'){
     const sourceError=enemyProofSource1074(cmd);
     const pendingEffect=resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero);
     if(sourceError||pendingEffect)result={error:sourceError||'Resolve the current effect before repairing a Breakwater Section.'};
     else if(typeof cmd.tileKey!=='string'||typeof cmd.sectionId!=='string'||!cmd.sectionId)result={error:'Choose a Breakwater Section at your current Location.'};
     else{
      const log=message=>{const history=trial.adventureLog??=[];history.unshift(String(message));history.length=Math.min(history.length,250)};
      result=withEnemyRules1074(trial,()=>enemyWorld1074.resolveQ052Repair(trial,hero,{tileKey:cmd.tileKey,sectionId:cmd.sectionId},{turnHero:t.turnHero,log}));
     }
    }else if(covenantObjective1074){
     const sourceError=enemyProofSource1074(cmd);
     const pendingEffect=resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero)||r.enemyActivation1074||pendingEnemyActivation1074(g);
     if(sourceError||pendingEffect)result={error:sourceError||'Resolve the current effect before using this Quest objective.'};
     else if(typeof cmd.tileKey!=='string'||typeof cmd.objectiveId!=='string')result={error:'Choose a Quest objective at your current Location.'};
     else{
      const log=message=>{const history=trial.adventureLog??=[];history.unshift(String(message));history.length=Math.min(history.length,250)};
      result=withEnemyRules1074(trial,()=>enemyWorld1074.resolveCovenantObjective(trial,hero,{tileKey:cmd.tileKey,objectiveId:cmd.objectiveId},{turnHero:t.turnHero,log}));
     }
    }else if(q053MemoryAnchor){
     const sourceError=enemyProofSource1074(cmd);
     const pendingEffect=resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero)||r.enemyActivation1074||pendingEnemyActivation1074(g);
     if(sourceError||pendingEffect)result={error:sourceError||'Resolve the current effect before resolving a Memory Anchor.'};
     else if(typeof cmd.tileKey!=='string'||typeof cmd.anchorId!=='string')result={error:'Choose a Memory Anchor at your current Location.'};
     else{
      const log=message=>{const history=trial.adventureLog??=[];history.unshift(String(message));history.length=Math.min(history.length,250)};
      result=withEnemyRules1074(trial,()=>enemyWorld1074.resolveQ053Anchor(trial,hero,{tileKey:cmd.tileKey,anchorId:cmd.anchorId},{turnHero:t.turnHero,log,random:Math.random}));
     }
    }else if(finalObjectivePayment){
     const sourceError=enemyProofSource1074(cmd);
     const pendingEffect=resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero)||pendingEnemyActivation1074(g);
     if(sourceError||pendingEffect)result={error:sourceError||'Resolve the current effect before damaging the final objective.'};
     else{
      const log=message=>{const history=trial.adventureLog??=[];history.unshift(String(message));history.length=Math.min(history.length,250)};
      result=withEnemyRules1074(trial,()=>enemyWorld1074.payFinalObjectiveAttack(trial,hero,cmd,{op:cmd.op,turnHero:t.turnHero,commandId:id,log}));
     }
    }else if(cmd.op==='Q054_CHOIR_BELL_1074'){
     const sourceError=enemyProofSource1074(cmd);
     const pendingEffect=resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero);
     if(sourceError||pendingEffect)result={error:sourceError||'Resolve the current effect before damaging a Choir Bell.'};
     else if(typeof cmd.tileKey!=='string'||typeof cmd.bellId!=='string'||!cmd.bellId)result={error:'Choose a Choir Bell at your current Location.'};
     else{
      const log=message=>{const history=trial.adventureLog??=[];history.unshift(String(message));history.length=Math.min(history.length,250)};
      result=withEnemyRules1074(trial,()=>enemyWorld1074.resolveQ054Bell(trial,hero,{tileKey:cmd.tileKey,bellId:cmd.bellId},{turnHero:t.turnHero,log}));
      if(!result.error)for(const target of result.affectedHeroes||[])if(heroHpRead3303(trial,target)<=0)setHeroActions3300(trial,target,0);
     }
    }else if(cmd.op==='Q056_RESTORE_LENS_1074'){
     const sourceError=enemyProofSource1074(cmd);
     const pendingEffect=resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero);
     if(sourceError||pendingEffect)result={error:sourceError||'Resolve the current effect before restoring a Lens Segment.'};
     else if(typeof cmd.tileKey!=='string'||typeof cmd.segmentId!=='string'||!cmd.segmentId)result={error:'Choose a Lens Segment at your current Location.'};
     else{
      const log=message=>{const history=trial.adventureLog??=[];history.unshift(String(message));history.length=Math.min(history.length,250)};
      result=withEnemyRules1074(trial,()=>enemyWorld1074.resolveQ056Segment(trial,hero,{tileKey:cmd.tileKey,segmentId:cmd.segmentId},{turnHero:t.turnHero,log}));
     }
    }else if(cmd.op==='Q057_DAMAGE_ANCHOR_1074'){
     const sourceError=enemyProofSource1074(cmd);
     const pendingEffect=resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero)||r.enemyActivation1074||pendingEnemyActivation1074(g);
     if(sourceError||pendingEffect)result={error:sourceError||'Resolve the current effect before damaging a Chain Anchor.'};
     else if(typeof cmd.tileKey!=='string'||typeof cmd.anchorId!=='string'||!cmd.anchorId)result={error:'Choose a Chain Anchor at your current Location.'};
     else{
      const log=message=>{const history=trial.adventureLog??=[];history.unshift(String(message));history.length=Math.min(history.length,250)};
      result=withEnemyRules1074(trial,()=>enemyWorld1074.resolveQ057Anchor(trial,hero,{tileKey:cmd.tileKey,anchorId:cmd.anchorId},{turnHero:t.turnHero,log}));
      if(!result.error)for(const target of result.affectedHeroes||[])if(heroHpRead3303(trial,target)<=0)setHeroActions3300(trial,target,0);
     }
    }else if(cmd.op==='Q058_CHOOSE_SITES_1074'||cmd.op==='Q058_SAVE_SITE_1074'){
     const choosing=cmd.op==='Q058_CHOOSE_SITES_1074',sourceError=enemyProofSource1074(cmd);
     const pendingEffect=resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero);
     if(sourceError||pendingEffect)result={error:sourceError||'Resolve the current effect before defending an Ashenport Site.'};
     else if(choosing?typeof cmd.omittedId!=='string':typeof cmd.tileKey!=='string'||typeof cmd.siteId!=='string')result={error:'Choose a city Site.'};
     else{
      const log=message=>{const history=trial.adventureLog??=[];history.unshift(String(message));history.length=Math.min(history.length,250)};
      const opts={turnHero:q058SetupChoice?hero:t.turnHero,log};
      result=choosing?enemyWorld1074.q058ChooseSites(trial,hero,cmd.omittedId,opts):
       enemyWorld1074.resolveQ058Site(trial,hero,{tileKey:cmd.tileKey,siteId:cmd.siteId},opts);
     }
    }else if(q072Ward){
     const blocked=enemyProofSource1074(cmd)||((resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero))?
      'Resolve the current effect before damaging a Solar Crown Ward.':null);
     if(blocked)result={error:blocked};
     else{
      const log=line=>(trial.adventureLog??=[]).unshift(line);
      const before=encounterCompletion33627.capture(trial);
      result=withEnemyRules1074(trial,()=>enemyWorld1074.q072DamageWard(trial,hero,{tileKey:cmd.tileKey,wardId:cmd.wardId},{turnHero:t.turnHero,log,holdTheLineDamage:roomHoldTheLineDamage1061(r,trial)}));
      if(!result.error){
       for(const target of result.affectedHeroes)if(heroHpRead3303(trial,target)<=0)setHeroActions3300(trial,target,0);
       if(result.enemyDamage.length)encounterCompletion33627.closeDefeated(trial,before,{actor:hero,commandId:id,applied:result.enemyDamage});
      }
     }
    }else if(cmd.op==='Q060_DAMAGE_CHAIN_1074'){
     const sourceError=enemyProofSource1074(cmd);
     const pendingEffect=resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero)||r.enemyActivation1074||pendingEnemyActivation1074(g);
     if(sourceError||pendingEffect)result={error:sourceError||'Resolve the current effect before damaging a Deep Chain.'};
     else if(typeof cmd.tileKey!=='string'||typeof cmd.chainId!=='string'||!cmd.chainId)result={error:'Choose a Deep Chain at your current Location.'};
     else{
      const log=message=>{const history=trial.adventureLog??=[];history.unshift(String(message));history.length=Math.min(history.length,250)};
      const encounterBefore=encounterCompletion33627.capture(trial);
      partyResourceSources1058.migrate(trial);
      const battlesBefore=C1058.battleBefore(trial),evidenceBefore=partyResources1058.balances(trial).evidence;
      result=withEnemyRules1074(trial,()=>enemyWorld1074.resolveQ060DeepChain(trial,hero,{tileKey:cmd.tileKey,chainId:cmd.chainId},{turnHero:t.turnHero,log,holdTheLineDamage:roomHoldTheLineDamage1061(r,trial)}));
      if(!result.error){
       for(const target of result.affectedHeroes||[])if(heroHpRead3303(trial,target)<=0)setHeroActions3300(trial,target,0);
       if(result.enemyDamage?.length){
        partyResourceSources1058.combat(trial,result.enemyDamage);C1058.evidenceGain(trial,evidenceBefore,'combat');C1058.afterCombat(trial,battlesBefore);partyResourceSources1058.exposeKiller(trial);
        encounterCompletion33627.closeDefeated(trial,encounterBefore,{actor:hero,commandId:id,applied:result.enemyDamage});
       }
      }
     }
    }else if(cmd.op==='PLAY_UNYIELDING_STAND_1071'){
     result=battlefield1071.playStand(trial,hero,{cardUid:cmd.cardUid,turnHero:t.turnHero,pending:!!t.pendingByHero[hero]||!!resourceRollPending1058(g)});
    }else if(playAldricHoldLine){
     const pending=!!(t.pendingByHero?.[hero]||resourceRollPending1058(g)||firstVisit1061.blocking(g,hero)||r.enemyActivation1074||pendingEnemyActivation1074(g));
     result=battlefield1071.playHoldLine(trial,hero,{cardUid:cmd.cardUid,turnHero:t.turnHero,pending});
    }else if(cmd.op==='PLAY_TOTEM_1071'){
     result=battlefield1071.playTotem(trial,hero,{cardUid:cmd.cardUid,pieceId:cmd.pieceId,turnHero:t.turnHero,pending:!!t.pendingByHero[hero]||!!resourceRollPending1058(g)},{actor:hero,commandId:id,random:()=>crypto.randomInt(0,0x100000000)/0x100000000});
    }else if(lightBeacon){
     result=t.pendingByHero?.[hero]||r.explorePending3305?.[hero]||resourceRollPending1058(g)||firstVisit1061.blocking(g,hero)?
      {error:'Resolve the current prompt before lighting the Beacon.'}:locationQuest33627.lightBeacon(trial,hero,id);
    }else if(cmd.op==='OPEN_Q003_ARMORY'){
     result=locationQuest33627.openArmory(trial,hero);
    }else if(strongboxOpen1061){
     result=locationQuest33627.openQ002Strongbox(trial,hero,{random:()=>crypto.randomInt(0,0x100000000)/0x100000000});
    }else if(['PLAY_HEAL_SUMMON','RESOLVE_HEAL_PASSIVE','CARD_ENTRY_COMPLETE','DEFEAT_SPIRIT_WOLF','FIRE_TURRET','ROCKET_BOOTS_CONTINUE','PERFECT_FINALE_CONTINUE_1061'].includes(cmd.op)){
     // These reducers mutate only the detached trial; malformed choices may not
     // crash the room process or commit a partly resolved card.
     result=withEnemyRules1074(trial,()=>resolveCardEffect33627(trial,hero,cmd,id));
     if((startFinale1061||continueFinale1061)&&!result.error)for(const move of result.enemyEntries1074||[]){
      const [fx,fy]=move.fromKey.split(',').map(Number),[x,y]=move.toKey.split(',').map(Number);
      partyResourceSources1058.migrate(trial);partyResourceSources1058.witnessStart(trial,hero,{x:fx,y:fy},{x,y},resourceDie1058);
      C1058.entry(trial,hero,{x:fx,y:fy},{x,y},resourceDie1058,{forced:false,commandId:id});C1058.escortArrival(trial,hero);
     }
    }else if(cmd.op==='CLEAR_ENCOUNTER_HAZARD'){
     result=encounterEffects1070.clearHazard(trial,hero,cmd);
     if(result.reward?.gold)r.goldContext1067={source:'Encounter reward',hero,cardId:'EN052',detail:'All Fractures cleared'};
    }else if(cmd.op==='MOVE_ENCOUNTER_HAZARD'){
     result=resourceRollPending1058(g)?{error:'Resolve the pending hazard first.'}:encounterEffects1070.moveHazard(trial,hero,cmd,{actor:hero,commandId:id,random:Math.random});
     if(!result.error&&result.moved){const [fx,fy]=result.from.split(',').map(Number),[x,y]=result.to.split(',').map(Number);partyResourceSources1058.migrate(trial);partyResourceSources1058.witnessStart(trial,hero,{x:fx,y:fy},{x,y},resourceDie1058);C1058.entry(trial,hero,{x:fx,y:fy},{x,y},resourceDie1058,{forced:false,commandId:id});C1058.escortArrival(trial,hero);if(trial.tiles[result.to]?.visited&&firstVisit1061.catalog[trial.tiles[result.to].id]?.campaign)firstVisit1061.entry(trial,result.to,hero);}
    }else if(cmd.op==='COMMAND_BONE_SERVANT'||damageConsumable1089){
     const encounterBefore=encounterCompletion33627.capture(g);
     partyResourceSources1058.migrate(trial);
     const beforeBattles=C1058.battleBefore(trial),beforeEvidence=partyResources1058.balances(trial).evidence;
     const args=damageConsumable1089?{itemKey:String(cmd.itemKey||''),enemyId:String(cmd.enemyId||''),turnHero:t.turnHero,commandId:id}:{from:cmd.from,to:cmd.to,mode:cmd.mode,enemyId:cmd.enemyId,turnHero:t.turnHero,requireRoomId:true};
     result=withEnemyRules1074(trial,()=>mechanics33621.action(trial,hero,cmd.op,args));
     if(!result.error&&result.killed){
      const applied=[{enemyId:result.enemyId,hpBefore:result.hpBefore,hpAfter:0,tileBefore:result.from,tileAfter:result.from,removed:true}];
      partyResourceSources1058.combat(trial,applied);
      C1058.evidenceGain(trial,beforeEvidence,'combat');C1058.afterCombat(trial,beforeBattles);
      partyResourceSources1058.exposeKiller(trial);
      encounterCompletion33627.closeDefeated(trial,encounterBefore,{actor:hero,commandId:id,applied});
      const defeated=g.tiles?.[result.from]?.enemies?.find(en=>en.roomEnemyId3301===result.enemyId);
      if(defeated){
       const dead={...defeated,hp:0};
       captainsOrders1061.recordDefeat(trial,dead,{hpBefore:result.hpBefore,actor:hero,eventId:id});
       q004Journal1061.recordChiefDefeat(trial,dead,{hpBefore:result.hpBefore});
      }
      const orders=captainsOrders1061.settle(trial);if(orders)result.captainsOrders1061=orders;
      if(damageConsumable1089&&q001Victory1079.active(trial)&&q001Victory1079.captain(defeated)){
       const victory=q001Victory1079.settle(trial,{actor:hero});
       if(victory.error)result={error:victory.error};
       else if(victory.receipt&&terminalPromptPending1061(r))result={error:'Resolve the party’s pending effects before completing the Quest.'};
       else if(victory.changed){
        Object.assign(trial,victory.game);
        if(victory.receipt){
         const deaths=masterworksDowntimeCapability1061.enabled(trial)&&trial.campaign.downtime?questTransition33626.settlePermanentDeaths(trial):null;
         if(deaths?.error)result={error:deaths.error};
         else{
           result.q001Victory1089=victory.receipt;
         }
        }
       }
      }
     }
    }else if(sampleInspect33624){
     const pending=resourceRollPending1058(g)||t.pendingByHero?.[hero]||firstVisit1061.blocking(g,hero);
     if(pending)result={error:'Resolve the current effect before inspecting a Blight Patch.'};
     else{
      const log=message=>{const history=trial.adventureLog??=[];history.unshift(String(message));history.length=Math.min(history.length,250)};
      result=blightRules33624.sampleInspect(trial,hero,{turnHero:t.turnHero,log});
     }
    }else if(cmd.op==='CLEANSE_BLIGHT'){
     result=trial.campaign?.downtime?{error:'Cleansing requires an active adventure.'}:blightRules33624.cleanse(trial,hero);
     if(!result.error)result.patchChanged=true;
    }else{
     const hpBefore=heroHpRead3303(trial,hero);result=withEnemyRules1074(trial,()=>mechanics33621.action(trial,hero,String(cmd.op||''),{stance:cmd.stance,key:cmd.key,kind:cmd.kind,tileKey:cmd.tileKey,cardUid:cmd.cardUid,trapId:id,...(worldrootSeed1061?{itemKey:cmd.itemKey,turnHero:t.turnHero}: {}),...(saintIcon1061?{itemKey:cmd.itemKey,targetHero:cmd.targetHero,turnHero:t.turnHero,commandId:id}: {}),...(worldTreeHeart1061?{itemKey:cmd.itemKey,cleanses:cmd.cleanses,turnHero:t.turnHero,commandId:id}:{})}));
     if(!result.error&&cmd.op==='REST'&&result.heal>0){const actual=heroHpRead3303(trial,hero)-hpBefore,heal=blightRules33624.reduceHealing(trial,hero,actual);if(heal!==actual){heroHpWrite3303(trial,hero,hpBefore+heal);result.heal=heal;result.patchChanged=true}}
    }
    if(!result.error)result=canonicalEnemyEntry1074(g,trial,hero,result);
    if(!result.error&&chargeEquipment)heroicCharge1061.resume(trial);
    if(!result.error&&typedDivineResolve.length)result.divineResolve=typedDivineResolve;
    const directDivineDefeat=damageConsumable1089||['COMMAND_BONE_SERVANT','FIRE_TURRET'].includes(cmd.op)||cmd.op==='PLAY_HEAL_SUMMON'&&cmd.cardId==='H007-006';
    if(directDivineDefeat&&!result.error&&result.killed&&mechanics33621.equipped(trial,hero,'EQ024')){
     const enemy=enemyMap3301(g).get(result.enemyId)?.enemy;
     const encounter=enemy&&Number(enemy.hp)>0&&divineResolveCombatEncounter1061(g,enemy);
     if(encounter&&!Number(enemyMap3301(trial).get(result.enemyId)?.enemy.hp||0)){
      const defeated={...enemy,hp:0};
      const amount=withEnemyRules1074(trial,()=>healingSummons33627.divineResolve(trial,hero,defeated,{encounter,actor:hero,commandId:id,random:Math.random}));
      if(amount)result.divineResolve={hero,enemyId:result.enemyId,amount};
     }
    }
    if(!result.error){
     const orders=captainsOrders1061.settle(trial);if(orders)result.captainsOrders1061=orders;
     if(result.purchased&&shop1067)r.goldContext1067={source:'Merchant purchase',hero,cardId:String(cmd.itemId||''),detail:result.name||''};
     if(result.q001Victory1089){r.combatResourceRebase1075=null;r.goldContext1067={source:'Quest reward',hero,cardId:'Q001',detail:'Room-confirmed Captain victory'};debugEvent('ROOM_QUEST_REWARD_33622',{room:rn,receipt:result.q001Victory1089})}
     if(result.questCompletion1080){r.goldContext1067={source:'Quest reward',hero,cardId:'Q002',detail:'Final paid Wagon rescue'};debugEvent('ROOM_QUEST_REWARD_33622',{room:rn,receipt:result.questCompletion1080.receipt})}
     locationQuest33627.reconcileDefeats(g,trial,hero);
     if(q002Strongbox1061.award(trial,q002Strongbox1061.capture(g),hero))result.strongboxKeyAward1061=true;
     merchantTerrain33627.recordGuardDefeats(trial,result.enemyDamage||result.fvDamage);
     merchantTerrain33627.completeGuardedOffer(trial);
     searchTravelGold1061.recordDefeats(trial,result.enemyDamage);
     scoutPatrol1061.recordDefeats(trial,result.enemyDamage);
     preparedAmbush1061.recordDefeats(trial,result.enemyDamage||result.fvDamage);
     const gold1065=encounterGold1065.settle(trial);
     if(gold1065.granted){result.encounterGold1065=gold1065.granted;r.goldContext1067=searchTravelGold1061.goldContext(gold1065.searchAwards)||{source:'Encounter reward',hero,detail:'Combat completion'};}
     const signalAwards=goblinSignal1061.settle(trial,drawSearchLoot3305);if(signalAwards.length)result.goblinSignalLoot1061=signalAwards;
     const huntAward=owlbearHunt1061.settle(trial);if(huntAward)result.owlbearHuntVictory1061=huntAward;
     settleBeastRewards1061(r,trial);
     const cacheAwards=settleFirstVisitCaches1061(r,trial);if(cacheAwards.length)result.firstVisitCaches1061=cacheAwards;
     if(result.beastReward?.gold)r.goldContext1067={source:'Encounter reward',hero,cardId:result.beastReward.cardId,detail:result.beastReward.name};
     if(firstVisitReward1061?.action==='deposit'&&result.reward.gold)cacheRewardContext1061(r,[{hero,locationId:'L033',reward:result.reward}]);
     if(firstVisitReward1061?.action==='forgotten-runes'&&result.reward.gold)cacheRewardContext1061(r,[{hero,locationId:'L049',reward:result.reward}]);
     const pressure=statusRules33627.settleHollowPressure(g,trial);
     if(pressure)result.hollowPressure=pressure;
     recordEnemyCardRecovery1074(trial,heroCardZones3310(g,'Aldric'),heroCardZones3310(trial,'Aldric'));r.latestState.game=trial;
     if(result.search){
      const p=mechanics33621.pos(trial,hero),tileKey=`${p.x},${p.y}`;
      const headstone=firstVisitReward1061?.action==='headstone';
      const draw=drawSearch3305(r,hero,{free:true,source:headstone?result.search.source:'Lockpick Set',tileKey,
       consumeSearch:!headstone,eligibleCardIds:headstone?firstVisit1061.headstoneSearchIds(trial,trial.tiles[tileKey],{includeDiscard:true}):cmd.eligibleCardIds});
      if(draw.error||!draw.pending){r.latestState.game=g;result={error:draw.error||'No eligible Search card.'};}
      else{
       result.pending=draw.pending;
       if(headstone||draw.pending.scatteredDebris1061){t.pendingByHero[hero]=true;syncExploreMeta3305(r);}
      }
     }
     if(!result.error){for(const h of party3300(trial))t.actions[h]=getHeroActions3300(trial,h);if(result.timeStop)t.pendingByHero[hero]=!!result.pending;if(result.fvMove){const mh=result.fvMove.hero;t.pendingByHero[mh]=healingSummons33627.hasPending(trial,mh)||!!r.explorePending3305?.[mh]}if(holdLineChoice||enemyWorld1074.pendingHoldLineDeparture(trial,hero)||rowanOneShot||lucienStorm||noWitnesses||kaelBeyond||garrukAttackAction||drivingAction||rallyingPresence||worldrootSeed1061||worldTreeHeart1061||result.livingArrow||result.divineResolve||result.reward?.recovery||['PLAY_HEAL_SUMMON','RESOLVE_HEAL_PASSIVE','CARD_ENTRY_COMPLETE','FOCUS_TONIC','HEALING_POTION_1082','RECOVERY_CONSUMABLE','ROCKET_BOOTS_CONTINUE','PERFECT_FINALE_CONTINUE_1061','MOVE_ENCOUNTER_HAZARD','PLAY_TOTEM_1071','ROPE_GRAPNEL_1061','QUICK_STRIKE_1061','SHADOW_STEP_1061'].includes(cmd.op))t.pendingByHero[hero]=!!enemyWorld1074.pendingHoldLineDeparture(trial,hero)||maulOfTheMountain1061.pending(trial,hero).length>0||!!lucienStorm1061.pending(trial,hero)||!!noWitnesses1061.pending(trial,hero)||kaelBeyond1061.pending(trial,hero)||!!garrukRampage1061.current(trial,hero)||!!drivingAssault1061.current(trial,hero)||!!garrukTitan1061.pending(trial,hero)||!!garrukFury1061.pending(trial,hero)||healingSummons33627.hasPending(trial,hero)||!!r.explorePending3305?.[hero];if(result.draw&&cmd.op!=='RESOLVE_HEAL_PASSIVE')drawHeroStartCards33621(trial,hero,result.draw);t.seq++;applyTurnAuthorityToGame3300(r)}
    }
   }
   if(result.error){
    if(shop1067&&result.code==='STALE_MERCHANT_RESOURCE'){
     // This purchase was never committed. Refresh the canonical resource envelope
     // before returning an explicit retryable rejection.
     const resource=resourcePublic3310(r);if(resource)send(ws,{type:'RESOURCE_STATE',room:rn,from:'SERVER',data:resource});
     reject(result.error,{code:result.code,resourceSeq:resource?.seq});
    }else reject(result.error);
    return
   }
   if(titanExtra||furyFollowUp){
    const deferral=furyFollowUp?garrukFury1061.pending(g,hero):garrukTitan1061.pending(g,hero);
    const key=deferral?.nightstalkerKey;
    const committed=gameFromRoom3300(r),nextFollowUp=garrukTitan1061.pending(committed,hero);
    if(key&&nextFollowUp)nextFollowUp.nightstalkerKey=key;
    else if(key&&!eligibleExtraTurn33621(committed,t,hero,'EQ044',key).error){
     titanStatusOffer=probeGarrukExtraTurn1061(committed,t,hero,'EQ044',key,crypto.randomUUID());
     if(titanStatusOffer)committed[garrukStatusReaction1061.field]={...titanStatusOffer,fingerprint:extraTurnStatusFingerprint1061(committed,t)};
     else beginExtraTurn33621(r,hero,'EQ044',{earnedKey:key});
    }
   }
   r.mechanicsCommands33621.add(id);while(r.mechanicsCommands33621.size>1000)r.mechanicsCommands33621.delete(r.mechanicsCommands33621.values().next().value);
   r.latestState.game.mechanicsProcessed33621=[...r.mechanicsCommands33621];
   if(sabotage1061){
    const game=r.latestState.game,receipts=game.sabotageActionReceipts1061??=[];
    receipts.push({id,hero,op:cmd.op,tileKey:cmd.tileKey,round:t.round,epoch:questEpoch33626(r),result:clone3301(result)});
    game.sabotageActionReceipts1061=receipts.slice(-100);
   }
   const enemyDamage=result.fvDamage||result.enemyDamage||[];
   const crateWave1061=q005Crates1061&&result.spawned?.length>0;
   if(cmd.op==='COMMAND_BONE_SERVANT'&&result.mode==='damage'||enemyDamage.length||result.enemyChanged1074||crateWave1061){
    ensureCombatStore3301(r);if(result.killed)r.enemyTombstones3301.add(result.enemyId);if(result.pacified)r.enemyTombstones3301.add(result.pacified);for(const change of enemyDamage)if(change.removed&&change.enemyId)r.enemyTombstones3301.add(change.enemyId);
    ensureEnemyIds3301(r.latestState.game,r);r.combatSeq3301=Number(r.combatSeq3301||0)+1;
    r.latestState.combatAuthority3301={version:ROOM_COMBAT_VERSION_3301,seq:r.combatSeq3301};
    r.latestState.game.combatAuthority3301={...r.latestState.combatAuthority3301};
   }
   r.resourceSeq3310=Number(r.resourceSeq3310||0)+1;r.latestState.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};r.latestState.game.resourceAuthority3310={...r.latestState.resourceAuthority3310};r.heroSeq3303=Number(r.heroSeq3303||0)+1;r.latestState.heroAuthority3303={version:ROOM_HERO_VERSION_3303,seq:r.heroSeq3303};r.latestState.game.heroAuthority3303={...r.latestState.heroAuthority3303};r.revision=(r.revision||0)+1;
   if(!saveRoomState(rn,r.latestState)&&mechanicsBaseline1061){
    Object.assign(r,mechanicsBaseline1061);
    if(lightBeacon){reject('The Beacon Action could not be saved. Retry the same action.');return}
    if(ballistaObjectAttack){reject('The Arcane Ballista object Attack could not be saved. Retry the same action.');return}
    if(playAldricHoldLine||holdLineChoice){reject('Hold the Line could not be saved. Retry the same action.');return}
    if(miraBallistaPlay){reject('The Arcane Ballista card payment could not be saved. Retry the same card.');return}
    if(arcLightningChoice){reject('The Arc Lightning choice could not be saved. Retry the same choice.');return;}
    if(lostMerchantTransaction){reject('The Lost Merchant transaction could not be saved. Retry the same choice.');return;}
    if(guardedMerchantPurchase||merchantGuardCombat){reject('The Merchant Under Guard transaction could not be saved. Retry the same action.');return;}
    if(travelingMerchantPurchase){reject('The Traveling Merchant transaction could not be saved. Retry the same purchase.');return;}
    if(rosaryFirstVisit){reject('The Consecrated Rosary craft could not be saved. Retry the same choice.');return;}
    if(finalObjectivePayment){reject(`The final ${enemyWorld1074.finalObjectiveAttackSpec(g).label} payment could not be saved. Retry the same action.`);return;}
    if(objectiveWithHoldTheLine){reject('The objective damage could not be saved. Retry the same action.');return;}
    const action=playHeroicCharge?'Heroic Charge':playCoordinatedStrike?'Coordinated Strike':veteransResolve?'Veteran’s Resolve':citadelAnswer?'Last Citadel Reaction':aldricDefenseStart?`${aldricDefenseStart.name} activation`:ritualCircleAction?'Ritual Circle choice':q072Ward?'Solar Crown Ward damage':q024Ward?'Crown Ward damage':q013Rescue?'Caravan rescue':q017Supply?'Guildhall objective':forcedCountermeasure?'Automatic Countermeasure':placeArcaneWard?'Arcane Ward placement':result.hollowPressure?'Hollow Pressure':result.captainsOrders1061?'Lookout Captain defeat':equipmentMovementChoice?(tidalPullChoice?'Tidal Pull choice':'Earthbreaker choice'):rowanOneShot?'One Shot, One Legend':nightSovereign?'Night Sovereign activation':lucienStorm?'Storm of Blades':noWitnesses?'No Witnesses':kaelBeyond?'Beyond Motion':drivingAction?'Driving Assault':rampageMove||rampageStrike?'Rampage':titanStart||titanExtra?'Titan Unbound':furyFollowUp?'Relentless Fury':reloadCrossbow?'Reload':startReality?'Master of Reality activation':startTimeStop||declineTimeStop?'Time Stop choice':runicFirstVisit?'Spirit Court Equipment etching':extraReaction?.pending?'extra-turn damage Reaction':chooseArrow?'Living Arrow choice':bowObjectAttack?'Living Arrow Attack':prepareOil?'Goblinbane Oil preparation':useWargSalve?'Warg-Hunter Salve use':prepareFletching?'Owlbear Fletching preparation':fletchingObjectAttack?'Owlbear Fletching Attack':saintIcon1061?'Saint’s Icon use':worldTreeHeart1061?'Heart of the World Tree use':quickStrikeMove?'Quick Strike decision':firstVisitMove?'First Visit Move':startOwlbearHunt?'Owlbear Hunt':result.owlbearHuntVictory1061?'Owlbear Hunt victory':q005Crates1061?'Supply Crate action':q010Mine1061?'Mine Collapse Charge action':q010FortressAttack?'Fortress Attack':rallyingPresence?'Rallying Presence use':startFinale1061||continueFinale1061?'Perfect Finale action':ancientOakChoice?'Ancient Oak choice':worldrootSeed1061?'Worldroot Seed use':firstVisitReward1061?`${firstVisitReward1061.label} reward`:beastRewardClaim?'Warg Hunt reward':clearBeastWebs?'Spider Webs action':beastCombatActive?'Encounter action':beastLore1061?'Beast Lore play':perfectForm1061?'Perfect Form play':q033ForgeNode1074?'Forge Node interaction':q035Lift1074?'Core Lift trip':q038Herbalist1074?'Q038 objective action':q039Vein1074?'Root Vein action':q053MemoryAnchor?'Memory Anchor action':covenantObjective1074?'Quest objective action':sampleInspect33624?'Blightheart Sample inspection':'Strongbox opening';
    reject(`The ${action} could not be saved. Retry the same action.`);return;
   }
   const acknowledge=()=>send(ws,{type:'MECHANICS_COMMAND_ACK',room:rn,from:'SERVER',data:{id,result,turn:turnPublic3300(r)}});
   // The terminal STATE can start forced World Event advancement, which filters older replies.
   const terminalDamageVictory=!!result.q001Victory1089&&r.latestState.game.campaign.downtime===true;
   if(terminalDamageVictory)acknowledge();
   for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
   broadcastTurn3300(r,rn,{reason:'mechanics-action'});broadcastResources3310(r,rn);broadcastHero3303(r,rn);if(cmd.op==='COMMAND_BONE_SERVANT'&&result.mode==='damage'||enemyDamage.length||result.enemyChanged1074)broadcastCombat3301(r,rn,{reason:'mechanics-enemy-effect',by:hero,locationQuest33627:locationQuest33627.metadata(r.latestState.game)});if(result.pending||result.patchChanged){bumpExplore3305(r);broadcastExploration3305(r,rn)}
   if(!terminalDamageVictory)acknowledge();
   if(titanStatusOffer)offerGarrukStatus1061(r,rn,ws,titanStatusOffer);
   if(crateWave1061)broadcastCombat3301(r,rn,{reason:'war-camp-alarm',by:hero});
   announceEnemyActivation1074(r,rn,ws);maybeRequestRoundResolution3300(r,rn,'mechanics-action',forcedCountermeasure?t.turnHero||result.sourceHero:equipmentMovementChoice?t.turnHero:playHeroicCharge||playCoordinatedStrike||damageConsumable1089||placeEntryLoot1061||useWhetstone1061||quickStrikeMove||shadowStepMove||result.timeStop||garrukAttackAction||drivingAction||rowanOneShot||lucienStorm||kaelBeyond?hero:null);return;
  }
  if(m.type==='LOBBY_READY'){ws.ready32716=!!m.data?.ready;send(ws,{type:'PARTY_DEBUG',room:rn,from:'SERVER',data:{stage:'LOBBY_READY_RECEIVED',role:ws.role,ready:ws.ready32716,isHost:ws===r.host}});broadcastLobby32716();return}
  if(m.type==='START_ADVENTURE'){
    const live=[...r.clients].filter(c=>c.readyState===1), roles=live.map(c=>c.role).filter(Boolean);
    send(ws,{type:'PARTY_DEBUG',room:rn,from:'SERVER',data:{stage:'START_RECEIVED',role:ws.role,isHost:ws===r.host,hostRole:r.host?.role||null,players:live.map(c=>({role:c.role,ready:!!c.ready32716,isHost:c===r.host})),revision:r.revision}});
    if(ws!==r.host){send(ws,{type:'PARTY_DEBUG',room:rn,from:'SERVER',data:{stage:'START_DENIED_NOT_HOST'}});send(ws,{type:'START_DENIED',room:rn,from:'SERVER',data:{reason:'Only the host can start the adventure.'}});return}
    if(!live.length||live.some(c=>!c.ready32716)){send(ws,{type:'PARTY_DEBUG',room:rn,from:'SERVER',data:{stage:'START_DENIED_NOT_READY',players:live.map(c=>({role:c.role,ready:!!c.ready32716}))}});send(ws,{type:'START_DENIED',room:rn,from:'SERVER',data:{reason:'Every connected player must be Ready.'}});return}
    // 3.29.18: host submits the board initialized from the final ready roster. Never broadcast a stale solo pre-lobby snapshot.
    const submitted=m.data?.authoritativeGame;
    const openingGame=gameFromRoom3300(r),q002=openingGame?.campaign?.q002;
    const strongboxProtected=openingGame?.campaign?.currentQuest==='Q002'||q002?.strongboxKeyClaimed||q002?.strongboxOpened;
    const cacheProtected=Object.keys(firstVisitCache1061.entries(openingGame)).length>0||Object.values(r.explorePending3305||{}).some(p=>firstVisitCache1061.identify(openingGame,p));
    if(submitted&&r.adventureStarted&&(captainsOrders1061.record(openingGame)||captainsOrders1061.receipt(openingGame)||openingGame?.campaign?.[q004Journal1061.recordField]||openingGame?.campaign?.runicMasterRealityUses1061||openingGame?.campaign?.runicTimeStopUse1061||strongboxProtected||cacheProtected||mechanics33621.saintIconUsed(openingGame)||arcaneWard1061.active(openingGame)||openingGame?.[encounterEffects1070.beastRewardKey]||owlbearHunt1061.record(openingGame)||owlbearHunt1061.victory(openingGame)||['Q005','Q010'].includes(openingGame?.campaign?.currentQuest)||r.exploreScoutReceipts1061?.length||Object.values(r.explorePending3305||{}).some(p=>scoutKit1061.owned(p)||p?.[goblinSignal1061.pendingKey]||p?.[goblinSignal1061.tokenKey])||openingGame?.[goblinSignal1061.rosterKey]||openingGame?.campaign?.[goblinSignal1061.discoveryKey])){
     send(ws,{type:'START_DENIED',room:rn,from:'SERVER',data:{reason:'This room’s adventure is already active.'}});return;
    }
    if(submitted&&typeof submitted==='object'&&submitted.game&&typeof submitted.game==='object'&&
       !(r.adventureStarted&&masterworksDowntimeCapability1061.enabled(gameFromRoom3300(r)))){
      const snap=JSON.parse(JSON.stringify(submitted));
      clearFreshScoutSeed1061(snap);
      goblinSignal1061.clearSeed(snap);searchTravelGold1061.clearSeed(snap);delete snap.game[scoutPatrol1061.field];
      delete snap.game[encounterEffects1070.beastRewardKey];
      firstVisitCache1061.clearSeed(snap);arcaneWard1061.preserve(r.adventureStarted?openingGame:null,snap.game);clearRunicTimeStopSeed1061(snap.game);owlbearHunt1061.clearSeed(snap.game);
      delete snap.game[owlbearFletching1061.field];owlbearFletching1061.preserveStock({},snap.game);
      delete snap.game[goblinbaneOil1061.field];goblinbaneOil1061.preserveStock({},snap.game);
      wargHunterSalve1061.preserve(null,snap.game,{freshAttempt:true});wargHunterSalve1061.preserveStock({},snap.game);
      bearHidePadding1061.preserve(null,snap.game,{freshAttempt:true});
      q002Strongbox1061.clearSeed(snap.game);if(!r.adventureStarted)q004Journal1061.clearSeed(snap.game);
      captainsOrders1061.clearSeed(snap.game);
      statusRules33627.preserveDefensiveSlash1061(r.adventureStarted?openingGame:null,snap.game);
      mechanics33621.preserveSaintIcon(r.adventureStarted?openingGame:null,snap.game,{freshAttempt:!r.adventureStarted});
      heroAttackValue1074.preserveDeepQuiver(r.adventureStarted?openingGame:null,snap.game,{freshAttempt:!r.adventureStarted});
      heroAttackValue1074.preserveExplosiveCrossbow(r.adventureStarted?openingGame:null,snap.game);
      heroAttackValue1074.preserveArcaneBallista(r.adventureStarted?openingGame:null,snap.game);
      perfectRiposte1061.preserve(r.adventureStarted?openingGame:null,snap.game);
      legendaryBastion1061.preserve(r.adventureStarted?openingGame:null,snap.game,{freshAttempt:!r.adventureStarted});
      knightsLongsword1061.preserve(r.adventureStarted?openingGame:null,snap.game);
      enemyWorld1074.preserveDragonfire(r.adventureStarted?openingGame:null,snap.game,{freshAttempt:!r.adventureStarted});
      enemyWorld1074.preserveSteelWarhammer(r.adventureStarted?openingGame:null,snap.game,{freshAttempt:!r.adventureStarted});
      enemyWorld1074.preserveSteelBattleAxe(r.adventureStarted?openingGame:null,snap.game,{freshAttempt:!r.adventureStarted});
      enemyWorld1074.preserveDragonsteel(r.adventureStarted?openingGame:null,snap.game,{freshAttempt:!r.adventureStarted});
      enemyWorld1074.preservePreciseStrike(r.adventureStarted?openingGame:null,snap.game,{freshAttempt:!r.adventureStarted});
      enemyWorld1074.preserveSteelLongswordRiposte(r.adventureStarted?openingGame:null,snap.game,{freshAttempt:!r.adventureStarted});
      enemyWorld1074.preserveDuelistRapierRiposte(r.adventureStarted?openingGame:null,snap.game,{freshAttempt:!r.adventureStarted});
      nightSovereign1061.preserve(r.adventureStarted?openingGame:null,snap.game,{freshAttempt:!r.adventureStarted});
      maulOfTheMountain1061.preserve(r.adventureStarted?openingGame:null,snap.game);
      tridentOfTheTides1061.preserve(r.adventureStarted?openingGame:null,snap.game);
      automaticCountermeasure1061.preserveForced(r.adventureStarted?openingGame:null,snap.game);
      healingSummons33627.preserveRowanQuarry(r.adventureStarted?openingGame:null,snap.game,{freshAttempt:!r.adventureStarted});
      garrukTitan1061.preserve(r.adventureStarted?openingGame:null,snap.game,{freshAttempt:!r.adventureStarted});
      garrukFury1061.preserve(r.adventureStarted?openingGame:null,snap.game,{freshAttempt:!r.adventureStarted});
      garrukRampage1061.preserve(r.adventureStarted?openingGame:null,snap.game,{freshAttempt:!r.adventureStarted});
      drivingAssault1061.preserve(r.adventureStarted?openingGame:null,snap.game,{freshAttempt:!r.adventureStarted});
      rowanOneShot1061.preserve(r.adventureStarted?openingGame:null,snap.game,{freshAttempt:!r.adventureStarted});
      lucienStorm1061.preserve(r.adventureStarted?openingGame:null,snap.game,{freshAttempt:!r.adventureStarted});
      kaelBeyond1061.preserve(r.adventureStarted?openingGame:null,snap.game,{freshAttempt:!r.adventureStarted});
      noWitnesses1061.preserve(r.adventureStarted?openingGame:null,snap.game,{freshAttempt:!r.adventureStarted});
      kaelSequence1061.preserve(r.adventureStarted?openingGame:null,snap.game,{freshAttempt:!r.adventureStarted});
      mechanics33621.preserveWorldTreeHeart(r.adventureStarted?openingGame:null,snap.game,{freshAttempt:!r.adventureStarted});
      q012Banner1061.clearSeed(snap.game);q012Banner1061.init(snap.game);
      partyResourceSources1058.preserveTestimony(openingGame,snap.game);
      partyResourceSources1058.preserveQuestLedger(openingGame,snap.game,{freshAttempt:true});
      partyResourceSources1058.resetQuestLedger(snap.game);
      questRewards33622.preserveWardens(openingGame,snap.game);enemyWorld1074.q024ClearSeed(snap.game);
      freshFallenSunRoom1061(snap.game);
      healingSummons33627.preserveRallyingPresence(openingGame,snap.game,{freshAttempt:!r.adventureStarted});
      healingSummons33627.preserveDivineResolve(openingGame,snap.game,{freshAttempt:!r.adventureStarted});
      clearFreshSabotage1061(snap.game,openingGame);
      towerShield1061.preserve(r.adventureStarted?openingGame:null,snap.game,!r.adventureStarted);
      preserveForgeAccess1061(snap.game,openingGame);
      preserveCraftingDefeats1061(r.adventureStarted?openingGame:null,snap.game);
      if(r.adventureStarted&&openingGame?.campaign&&openingGame.campaign.instanceId32537===snap.game.campaign?.instanceId32537)
       preserveLootStockVersions1061(openingGame,snap.game);
      masterworksDowntimeCapability1061.preserve(gameFromRoom3300(r),snap.game);
      if(masterworksDowntimeCapability1061.enabled(snap.game)){
       if(!masterworksDowntimeCapability1061.activateFresh(snap.game)){
        send(ws,{type:'START_DENIED',room:rn,from:'SERVER',data:{reason:'Masterworks Downtime requires a fresh starting board.'}});return;
       }
       delete snap.game.campaign.partyStash1061;
       delete snap.game.equippedInstances1061;
       clearFreshDowntime1061(snap.game);
      }
      snap.game.partyHeroes=[...roles];
      if(!roles.includes(snap.game.activeHero))snap.game.activeHero=roles[0]||snap.game.activeHero||'Aldric';
      if(!r.adventureStarted&&snap.game.enemyRules1074?.q030?.setup&&!snap.game.enemyRules1074.q030.setup.finalized)enemyWorld1074.q030Setup(snap.game,{fresh:true,finalize:true});
      // Only a pristine campaign start opens preparation; existing saves never reopen it.
      if(!r.adventureStarted&&!snap.game.partyResourceQuest1058&&snap.game.campaign?.currentQuest&&Number(snap.game.round)===1&&!snap.game.campaign?.history?.length&&!Object.values(snap.game.roomAuthority3300?.started||{}).some(Boolean)&&partyResources1058.balances(snap.game).evidence===0){partyResources1058.beginQuest(snap.game,0);C1058.setup(snap.game);firstVisit1061.seed(snap.game);}
      snap.adventureStarted32723=true;
      masterwork1066.preserve(r.latestState?.game,snap.game,!r.adventureStarted);
      r.latestState=snap;ensureEnemyIds3301(r.latestState.game,r);r.turnAuthority3300=buildTurnAuthority3300(r,r.turnAuthority3300?.seq||0);applyTurnAuthorityToGame3300(r);r.revision=(r.revision||0)+1;saveRoomState(rn,r.latestState);
      send(ws,{type:'PARTY_DEBUG',room:rn,from:'SERVER',data:{stage:'AUTHORITATIVE_START_STATE_ACCEPTED',players:roles,revision:r.revision,openingEnemies:snap.game?.tiles?.['0,0']?.enemies?.length??null}});
    }
    if(!r.adventureStarted&&r.latestState?.game?.enemyRules1074?.q030?.setup&&!r.latestState.game.enemyRules1074.q030.setup.finalized)enemyWorld1074.q030Setup(r.latestState.game,{fresh:true,finalize:true});
    const startingGame=gameFromRoom3300(r);
    if(!r.adventureStarted&&startingGame?.campaign?.currentQuest==='Q032'&&startingGame.campaign.activeEvent==='WE011'&&
       Number(startingGame.round)===1&&Object.keys(startingGame.tiles||{}).length===1)firstVisit1061.rememberSacredForge(startingGame,'0,0');
    r.adventureStarted=true;
    if(r.latestState&&typeof r.latestState==='object'){r.latestState.adventureStarted32723=true;ensureEnemyIds3301(r.latestState.game,r);if(!r.turnAuthority3300)r.turnAuthority3300=buildTurnAuthority3300(r);applyTurnAuthorityToGame3300(r);saveRoomState(rn,r.latestState)}
    for(const peer of live){send(peer,{type:'PARTY_DEBUG',room:rn,from:'SERVER',data:{stage:'ADVENTURE_START_SENDING',to:peer.role,revision:r.revision}});send(peer,{type:'ADVENTURE_START',room:rn,from:'SERVER',revision:r.revision,data:{started:true,game:r.latestState,heroes:[...roles]}})}
    broadcastTurn3300(r,rn,{reason:'adventure-start'});
    persistLog(`ADVENTURE START ${rn} host=${ws.role} players=${live.length}`);return
  }
  if(m.type==='REQUEST_PARTY_LOBBY'){send(ws,{type:'PARTY_DEBUG',room:rn,from:'SERVER',data:{stage:'LOBBY_REQUEST_RECEIVED',role:ws.role,isHost:ws===r.host}});broadcastLobby32716();return}
  if(m.type==='LEAVE_GAME'){
   const target=String(ws.role||'');
   releaseScoutKit1061(r,target);
   if(target&&(!r.heroOwners32724?.[target]||r.heroOwners32724[target]===ws.account32716))delete r.heroOwners32724[target];
   if(r.latestState?.game){
     r.latestState.game.partyHeroes=(r.latestState.game.partyHeroes||[]).filter(h=>h!==target);
     if(r.latestState.game.activeHero===target)r.latestState.game.activeHero=r.latestState.game.partyHeroes[0]||null;
     r.latestState.game.heroOwners32724={...(r.heroOwners32724||{})};
     r.latestState.heroOwners32724={...(r.heroOwners32724||{})};
     const t=ensureTurnAuthority3300(r);if(t){
       if(t.turnHero===target){t.turnHero=null;t.activationSeq=Number(t.activationSeq||0)+1;debugEvent('ROOM_TURN_RELEASE_33618',{room:rn,hero:target,reason:'player-left',activationSeq:t.activationSeq})}
       delete t.actions[target];delete t.passed[target];delete t.pendingByHero[target];t.seq++;applyTurnAuthorityToGame3300(r)
     }
     r.revision=(r.revision||0)+1;saveRoomState(rn,r.latestState);
   }
   send(ws,{type:'LEFT_GAME',room:rn,from:'SERVER',data:{hero:target,released:true}});
   for(const peer of r.clients)if(peer!==ws&&peer.readyState===1){send(peer,{type:'PLAYER_LEFT_GAME',room:rn,from:'SERVER',data:{hero:target}});if(r.latestState)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState})}
   broadcastTurn3300(r,rn,{reason:'player-left'});maybeRequestRoundResolution3300(r,rn,'player-left');
   persistLog(`LEAVE GAME ${rn} hero=${target} account=${ws.account32716||'?'} released=true`);
   try{ws.close(4005,'Left game')}catch{};return;
  }
  if(m.type==='LEAVE_PARTY'||m.type==='SET_AWAY'){
   const hostAction=m.type==='SET_AWAY';
   if(hostAction&&ws!==r.host){send(ws,{type:'KICK_DENIED',room:rn,from:'SERVER',data:{reason:'Only the room host can set another Hero Away.'}});return}
   const target=hostAction?String(m.data?.hero||''):String(ws.role||'');
   if(!target||(hostAction&&target===ws.role)){send(ws,{type:'KICK_DENIED',room:rn,from:'SERVER',data:{reason:'Invalid Away target.'}});return}
   // The sender supplies the already-updated authoritative game snapshot. Preserve it before closing sockets.
   if(m.data?.state?.game){
    const canonical=gameFromRoom3300(r),campaign=canonical?.campaign;
    const warCampActive=campaign?.currentQuest==='Q005'&&!campaign.downtime&&campaign.questStatus?.Q005!=='Completed';
    const q063Route=campaign?.currentQuest==='Q063'&&campaign.activeEvent==='WE021';
    const cachePending=firstVisitCache1061.waiting(canonical)||Object.values(r.explorePending3305||{}).some(p=>firstVisitCache1061.identify(canonical,p));
    const throneActive=q012Banner1061.active(canonical)&&!!canonical[q012Banner1061.ledger];
    const huntActive=owlbearHunt1061.record(canonical)?.stage==='hunting';
    const incoming=warCampActive||q063Route||cachePending||throneActive||huntActive||scoutKit1061.owned(r.explorePending3305?.[target])?mergeCanonicalExploration3305(r,m.data.state):m.data.state;
    // An Away update changes the party while the room retains the War Camp and its Enemies.
    if(warCampActive||cachePending||throneActive||huntActive)incoming.game.tiles=clone3301(canonical.tiles||{});
    r.latestState=mergeCanonicalDowntime33622(r,mergeCanonicalResources3310(r,incoming));
    releaseScoutKit1061(r,target);saveRoomState(rn,r.latestState);
   }
   else if(r.latestState?.game){
     releaseScoutKit1061(r,target);
     r.latestState.game.campaignRoster32534=Array.isArray(r.latestState.game.campaignRoster32534)?r.latestState.game.campaignRoster32534:[];
     if(!r.latestState.game.campaignRoster32534.includes(target))r.latestState.game.campaignRoster32534.push(target);
     r.latestState.game.awayHeroes32534=r.latestState.game.awayHeroes32534||{};
     r.latestState.game.awayHeroes32534[target]={away:true,questLeft:r.latestState.game.campaign?.currentQuest||null};
     r.latestState.game.partyHeroes=(r.latestState.game.partyHeroes||[]).filter(h=>h!==target);saveRoomState(rn,r.latestState);
   }
   // 3.30.0: removing a Hero from the active party must also remove that Hero from
   // the room-owned turn ledger. Otherwise an Away Hero can leave stale Actions/Pass/Pending
   // entries behind and block (or falsely trigger) round completion.
   if(r.latestState?.game){
     const t=ensureTurnAuthority3300(r);
     if(t){
       if(t.turnHero===target){t.turnHero=null;t.activationSeq=Number(t.activationSeq||0)+1;debugEvent('ROOM_TURN_RELEASE_33618',{room:rn,hero:target,reason:'player-away',activationSeq:t.activationSeq})}
       delete t.actions[target];delete t.passed[target];delete t.pendingByHero[target];t.seq++;applyTurnAuthorityToGame3300(r)
     }
     r.revision=(r.revision||0)+1;saveRoomState(rn,r.latestState);
   }
   const victims=[...r.clients].filter(c=>c.role===target);
   for(const peer of r.clients)if(!victims.includes(peer)){send(peer,{type:'SET_AWAY_NOTICE',room:rn,from:'SERVER',data:{hero:target}});if(r.latestState)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState})}
   for(const v of victims){send(v,{type:'LEFT_PARTY',room:rn,from:'SERVER',data:{hero:target,away:true}});try{v.close(4002,'Hero set Away')}catch{}}
   const heroes=[...new Set([...r.clients].filter(c=>!victims.includes(c)).map(c=>c.role).filter(Boolean))];
   for(const peer of r.clients)if(!victims.includes(peer))send(peer,{type:'PARTY_ROSTER',room:rn,from:'SERVER',data:{heroes,customHeroDefinitions:Object.fromEntries([...r.clients].filter(c=>c.heroDefinition?.id).map(c=>[c.role,c.heroDefinition]))}});
   broadcastTurn3300(r,rn,{reason:'player-away'});maybeRequestRoundResolution3300(r,rn,'player-away');
   persistLog(`AWAY ${rn} by=${ws.role} target=${target} sockets=${victims.length}`);return;
  }
  if(m.type==='KICK_PLAYER'){
   if(ws!==r.host){send(ws,{type:'KICK_DENIED',room:rn,from:'SERVER',data:{reason:'Only the room host can remove players.'}});return}
   const target=String(m.data?.hero||'');
   if(!target||target===ws.role){send(ws,{type:'KICK_DENIED',room:rn,from:'SERVER',data:{reason:'The host cannot remove their own Hero.'}});return}
   releaseScoutKit1061(r,target);
   const victims=[...r.clients].filter(c=>c.role===target);
   if(r.heroOwners32724)delete r.heroOwners32724[target];if(r.rejoinClaims3321)delete r.rejoinClaims3321[target];
   if(r.latestState?.game&&Array.isArray(r.latestState.game.partyHeroes)){
     r.latestState.game.partyHeroes=r.latestState.game.partyHeroes.filter(h=>h!==target);
     if(r.latestState.game.activeHero===target)r.latestState.game.activeHero=r.latestState.game.partyHeroes[0]||ws.role;
     r.latestState.game.heroOwners32724={...(r.heroOwners32724||{})};r.latestState.heroOwners32724={...(r.heroOwners32724||{})};
     const t=ensureTurnAuthority3300(r);if(t){
       if(t.turnHero===target){t.turnHero=null;t.activationSeq=Number(t.activationSeq||0)+1;debugEvent('ROOM_TURN_RELEASE_33618',{room:rn,hero:target,reason:'player-kicked',activationSeq:t.activationSeq})}
       delete t.actions[target];delete t.passed[target];delete t.pendingByHero[target];t.seq++;applyTurnAuthorityToGame3300(r)
     }
     r.revision=(r.revision||0)+1;saveRoomState(rn,r.latestState);
   }
   for(const v of victims){send(v,{type:'KICKED',room:rn,from:'SERVER',data:{hero:target,by:ws.role}});try{v.close(4001,'Removed by host')}catch{}}
   const heroes=[...new Set([...r.clients].filter(c=>!victims.includes(c)).map(c=>c.role).filter(Boolean))];
   for(const peer of r.clients)if(!victims.includes(peer)){send(peer,{type:'PARTY_ROSTER',room:rn,from:'SERVER',data:{heroes,customHeroDefinitions:Object.fromEntries([...r.clients].filter(c=>c.heroDefinition?.id).map(c=>[c.role,c.heroDefinition]))}});send(peer,{type:'HOST_STATUS',room:rn,from:'SERVER',data:{isHost:peer===r.host,hostRole:r.host?.role||null}});if(r.latestState)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState})}
   broadcastTurn3300(r,rn,{reason:'player-kicked'});maybeRequestRoundResolution3300(r,rn,'player-kicked');
   persistLog(`KICK ${rn} host=${ws.role} target=${target} sockets=${victims.length}`);return;
  }
  if(m.type==='REQUEST_TURN_STATE'){
   if(r.latestState&&!r.turnAuthority3300)r.turnAuthority3300=buildTurnAuthority3300(r);
   send(ws,{type:'TURN_STATE',room:rn,from:'SERVER',data:turnPublic3300(r)});return;
  }
  if(m.type==='TURN_COMMAND'){
   const cmd=m.data||{},id=String(cmd.id||''),op=String(cmd.op||''),hero=String(cmd.hero||ws.role||'');
   const t=ensureTurnAuthority3300(r),g=gameFromRoom3300(r);
   const bannerPayment=op==='ADJUST_ACTIONS'&&cmd.reason==='q012-banner-payment';
   if(!r.adventureStarted||!t||!g){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Adventure is not active.',turn:turnPublic3300(r)}});return}
   if(id&&commandSeen3300(r,id)){send(ws,{type:'TURN_COMMAND_ACK',room:rn,from:'SERVER',data:{id,duplicate:true,turn:turnPublic3300(r)}});return}
   if(!id){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Missing command id.',turn:turnPublic3300(r)}});return}
   if(hero!==String(ws.role||'')||!party3300(g).includes(hero)){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'A player may only command their own Hero.',turn:turnPublic3300(r)}});return}
   const priorBanner=bannerPayment&&g[q012Banner1061.ledger]?.payments.find(row=>row.id===id);
   if(priorBanner){
    if(priorBanner.hero!==hero){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'That Banner payment belongs to another Hero.',turn:turnPublic3300(r)}});return;}
    send(ws,{type:'TURN_COMMAND_ACK',room:rn,from:'SERVER',data:{id,duplicate:true,turn:turnPublic3300(r)}});return;
   }
   if(Number(cmd.round)!==Number(t.round)){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:`Round mismatch. Room is on Round ${t.round}.`,turn:turnPublic3300(r)}});return}
   if(t.resolving||t.phase!=='Hero Phase'){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'The room is already resolving the round.',turn:turnPublic3300(r)}});return}
   const pendingStatus=currentGarrukStatusOffer1061(r);
   if(pendingStatus&&(hero!==garrukStatusReaction1061.hero||op!==pendingStatus.op||id!==pendingStatus.commandId)){
    send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Wait for Garruk’s pending damage Reaction.',turn:turnPublic3300(r)}});return;
   }
   let changed=false,bannerBaseline=null,arrowsBaseline=null,oasisBaseline=null,temporalReturnBaseline=null,aldricDefeatCredited=false,statusReaction=null;
   if(heroDefeated3300(g,hero)&&op!=='STATUS'){
     send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Downed Heroes cannot take Hero Phase Actions.',turn:turnPublic3300(r)}});return
   }
   if(statusRules33627.offBoard(statusRules33627.body(g,hero))&&op!=='STATUS'&&
      !(op==='CLAIM_TURN'&&hero===temporalStasis1061.hero&&!t.started?.[hero])){
    send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'This Hero is off the battlefield in Temporal Stasis.',turn:turnPublic3300(r)}});return;
   }
   let lifecycleStarted33621=false,lifecycleEnded33627=false,lifecycleMetadataChanged33628=false;
   if(worldTreeBow1061.pending(g,hero)&&['PASS','PASS_HERO','END_TURN','ADJUST_ACTIONS'].includes(op)){
    send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Choose a Living Arrow mode before taking an Action or passing.',turn:turnPublic3300(r)}});return;
   }
   if(enemyWorld1074.q058NeedsChoice(g)&&['PASS','PASS_HERO','END_TURN','ADJUST_ACTIONS'].includes(op)){
    send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Choose three Ashenport Sites before taking an Action or passing.',turn:turnPublic3300(r)}});return;
   }
   // A newly opened Ancient Oak entry choice must not reject the paid Move
   // whose Action delta can arrive after the authoritative position packet.
   if(firstVisit1061.blocking(g,hero,{includeOak:op!=='ADJUST_ACTIONS'})&&['PASS','PASS_HERO','END_TURN','CLAIM_TURN','ADJUST_ACTIONS'].includes(op)){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Complete your pending First Visit selection.',turn:turnPublic3300(r)}});return}
   const pathfinder=scoutCompass1061.candidate(g,hero);
   if(pathfinder&&(['PASS','PASS_HERO','END_TURN'].includes(op)||pathfinder.stage==='peek'&&op==='ADJUST_ACTIONS')){
    send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Finish the current Scout’s Compass choice.',turn:turnPublic3300(r)}});return;
   }
   if(lucienStorm1061.pending(g,hero)&&['PASS','ADJUST_ACTIONS'].includes(op)){reject('Finish Storm of Blades before another Action or ending the turn.');return}
   if(op==='ADJUST_ACTIONS'&&maulOfTheMountain1061.pending(g,hero).length){reject('Resolve the Earthbreaker choice before another Action.');return}
   if(noWitnesses1061.pending(g,hero)&&['PASS','PASS_HERO','END_TURN','ADJUST_ACTIONS'].includes(op)){
    send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Finish No Witnesses before another Action or ending the turn.',turn:turnPublic3300(r)}});return;
   }
   if(kaelBeyond1061.pending(g,hero)&&['PASS','ADJUST_ACTIONS'].includes(op)){reject('Finish Beyond Motion before another Action or ending the turn.');return}
   if(garrukRampage1061.current(g,hero)&&['PASS','ADJUST_ACTIONS'].includes(op)){reject('Resolve the current Rampage Attack first.');return}
   if(drivingAssault1061.current(g,hero)&&['PASS','PASS_HERO','END_TURN','ADJUST_ACTIONS'].includes(op)){
    send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Finish the current Driving Assault effect first.',turn:turnPublic3300(r)}});return;
   }
   if(enemyWorld1074.pendingHoldLineDeparture(g,hero)&&['PASS','PASS_HERO','END_TURN','ADJUST_ACTIONS'].includes(op)){
    send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Answer Hold the Line before taking another action or ending the turn.',turn:turnPublic3300(r)}});return;
   }
   if(op==='CLAIM_TURN'&&hero!=='Aldric'&&enemyWorld1074.pendingHoldLineDeparture(g)){
    send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Wait for Aldric to answer Hold the Line.',turn:turnPublic3300(r)}});return;
   }
   if(garrukFury1061.pending(g,hero)&&['PASS','ADJUST_ACTIONS'].includes(op)){
    send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Finish Relentless Fury before acting or ending the turn.',turn:turnPublic3300(r)}});return;
   }
   if(garrukTitan1061.pending(g,hero)&&['PASS','ADJUST_ACTIONS'].includes(op)){
    send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Finish Titan Unbound’s extra Attack before another Action or ending the turn.',turn:turnPublic3300(r)}});return;
   }
   if(op==='CLAIM_TURN'){
     if(t.passed?.[hero]){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'That Hero already completed their turn this Round.',turn:turnPublic3300(r)}});return}
     if(t.turnHero&&t.turnHero!==hero){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:`It is ${t.turnHero}'s turn.`,turn:turnPublic3300(r)}});return}
     if(!t.turnHero){
      if(!t.started?.[hero]){
       statusReaction=prepareGarrukStatusReaction1061(r,rn,ws,cmd,'start');
       if(statusReaction.waiting)return;
       if(statusReaction.error){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:statusReaction.error,turn:turnPublic3300(r)}});return}
       if(hero===temporalStasis1061.hero){
        const startSeqByHero={...t.startSeqByHero,[hero]:Number(t.startSeqByHero?.[hero]||0)+1};
        const nextToken=lightingLoot1061.roomActivationToken(g,hero,{...t,startSeqByHero});
        if(temporalStasis1061.due(g,nextToken).length)
         temporalReturnBaseline={...scoutRoomBaseline1061(r),processedCommands3300:new Map(r.processedCommands3300)};
       }
      }
      const life=startHeroTurn33621(r,hero,statusReaction?.reaction);lifecycleStarted33621=!!life.started;t.turnHero=life.canActivate?hero:null;t.activationSeq=Number(t.activationSeq||0)+1;changed=true;debugEvent('ROOM_TURN_CLAIM_33621',{room:rn,hero,round:t.round,activationSeq:t.activationSeq,id,firstStart:lifecycleStarted33621,drawn:life.drawn})}
   }else if(op==='ADJUST_ACTIONS'){
     if(scoutKit1061.owned(r.explorePending3305?.[hero])){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Finish the current Scout’s Kit choice or placement first.',turn:turnPublic3300(r)}});return}
     if(C1058.pending(g)&&Number(cmd.delta)<0&&cmd.reaction!==true){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Keep or reroll the pending hazard before spending another Action.',turn:turnPublic3300(r)}});return}
     if(healingSummons33627.hasPending(g,hero)){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Resolve the card movement First Visit before spending another Action.',turn:turnPublic3300(r)}});return}
     if(Number(cmd.delta)<0&&t.turnHero===hero&&statusRules33627.has(statusRules33627.body(g,hero),'Knocked Down')){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Stand before spending Actions.',turn:turnPublic3300(r)}});return}
     if(statusRules33627.has(statusRules33627.body(g,hero),'Stunned')){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Stunned Heroes cannot perform Actions or Reactions.',turn:turnPublic3300(r)}});return}
     const delta=Number(cmd.delta);
     if(!Number.isInteger(delta)||delta===0||Math.abs(delta)>6){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Invalid Action adjustment.',turn:turnPublic3300(r)}});return}
     const reactionSpend=delta<0&&cmd.reaction===true&&t.pendingByHero?.[hero]===true;
     if(cmd.arrowsMovePayment1061&&(delta>0||!validateArrowsMovePayment1061(g,hero,cmd.arrowsMovePayment1061,-delta))){
      send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Review the first Move’s Arrows of the Dead cost.',turn:turnPublic3300(r)}});return;
     }
     if((cmd.oasisMovePayment1061||cmd.reason==='q071-oasis-move-payment')&&
        (delta>=0||reactionSpend||!validateOasisMovePayment1061(g,hero,cmd.oasisMovePayment1061,-delta))){
      send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Review the Mirage or Heat route and its general Action cost.',turn:turnPublic3300(r)}});return;
     }
     if(t.turnHero!==hero&&!reactionSpend){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:t.turnHero?`It is ${t.turnHero}'s turn.`:"Start this Hero's turn before spending Actions.",turn:turnPublic3300(r)}});return}
     if(t.passed[hero]&&delta<0&&!reactionSpend){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Passed Heroes may only spend held Actions during a Reaction window.',turn:turnPublic3300(r)}});return}
     if(delta>0&&t.turnHero!==hero){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Only the Hero taking the current turn may gain Hero Phase Actions.',turn:turnPublic3300(r)}});return}
     const tempoPayment=/^duelist-tempo-card:(.{1,140})$/.exec(String(cmd.reason||''));
     if(tempoPayment&&(delta!==-2||reactionSpend||!duelistTempoCard1061(g,hero,tempoPayment[1])||
        !enemyWorld1074.starterAttackBonuses(g,hero,null,{isAttack:true,melee:true}).includes('EQ143'))){
      send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:duelistTempoError1061,turn:turnPublic3300(r)}});return;
     }
     const twinBladesPayment=/^twin-blades-attack-payment:(.{1,140})$/.exec(String(cmd.reason||''));
     if(twinBladesPayment){
      const held=hero==='Lyra'&&heroCardZones3310(g,hero).hand.find(card=>card.id==='H002-004'&&card.uid===twinBladesPayment[1]&&
       card.cost===2&&card.speed==='Action');
      const reason=!held||delta!==-2||reactionSpend?twinBladesError1061:heroAttackValue1074.twinBladesWeaponError(g,hero);
      if(reason){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason,turn:turnPublic3300(r)}});return}
     }
     const actionUnit33628=statusRules33627.body(g,hero),beforeConditions33628=JSON.stringify(actionUnit33628.conditions||[]);
     const before=Number(t.actions[hero]||0),effectiveDelta=delta>0?statusRules33627.additionalActions(actionUnit33628,delta):delta,after=before+effectiveDelta;
     const chokedPayment=cmd.reason==='q047-choked-move-payment';
     if(chokedPayment&&(g.campaign?.currentQuest!=='Q047'||delta>=0||reactionSpend||before-Number(actionUnit33628.attackOnlyActions||0)<-delta)){
      send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Pay for the Choked route with general Actions on your turn.',turn:turnPublic3300(r)}});return;
     }
     lifecycleMetadataChanged33628=JSON.stringify(actionUnit33628.conditions||[])!==beforeConditions33628;
     if(after<0||after>6){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Action total would be out of range.',turn:turnPublic3300(r)}});return}
     if(cmd.arrowsMovePayment1061)arrowsBaseline={...scoutRoomBaseline1061(r),processedCommands3300:new Map(r.processedCommands3300)};
     if(cmd.oasisMovePayment1061)oasisBaseline={...scoutRoomBaseline1061(r),processedCommands3300:new Map(r.processedCommands3300)};
     if(cmd.reason==='ordinary-terrain-preparation'){
      const unit=statusRules33627.body(g,hero),tile=g.tiles[enemyWorld1074.key(statusRules33627.position(g,hero))];
      const difficult=tile?.id==='L038'||(tile?.traits||[]).includes('Difficult Terrain');
      const heavyError=statusRules33627.heavyMoveError(g,hero,2),bulky=towerShield1061.cost(g,hero);
      if(heavyError||delta!==-(1+bulky)||t.turnHero!==hero||!difficult||unit.difficultPrepared||
         before-Number(unit.attackOnlyActions||0)<2+bulky||merchantTerrain33627.terrainFree(g,hero,tile,false)||healingSummons33627.moveError(g,hero)){
       send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:heavyError||'This Hero cannot prepare to leave Difficult Terrain.',turn:turnPublic3300(r)}});return;
      }
      actionUnit33628.difficultPrepared=true;towerShield1061.record(g,hero);statusRules33627.recordMoveActions(g,hero);
     }
     if(bannerPayment){
      if(delta!==-1||effectiveDelta!==-1||t.turnHero!==hero){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Destroy a Banner with 1 general Action on your turn.',turn:turnPublic3300(r)}});return;}
      bannerBaseline={...scoutRoomBaseline1061(r),processedCommands3300:new Map(r.processedCommands3300)};
      const payment=q012Banner1061.payment(g,hero,id);
      if(payment.error){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:payment.error,turn:turnPublic3300(r)}});return;}
     }
     if(delta<0)quickStrike1061.forfeit(g,hero);
     if(delta<0&&cmd.reason==='quick-strike-combat-payment'&&statusRules33627.wearWeapon(g,hero,'EQ002')){
      mechanics33621.hero(g,hero).quickStrikeCombatPending=true;t.pendingByHero[hero]=true;
     }
     const fletching=owlbearFletching1061.selection(g,hero);
     const fletchingPayment=fletching&&cmd.reason===`owlbear-fletching-payment:${fletching.id}`;
     if(delta<0&&(fletchingPayment||cmd.combatPending33621===true||['skullcrusher-attack-payment','whetstone-attack-payment','equipment-basic-attack-payment','living-arrow-attack-payment','explosive-crossbow-attack-payment','arcane-ballista-attack-payment','dragonfire-attack-payment','flaming-longsword-combat-payment','consecrating-attack-payment','maul-attack-payment','relentless-fury-attack-payment'].includes(cmd.reason))){mechanics33621.hero(g,hero).combatPending=true;t.pendingByHero[hero]=true}
     if(delta<0&&cmd.reason==='skullcrusher-move-payment'&&mechanics33621.equipped(g,hero,'EQ025'))t.pendingByHero[hero]=true;
     if(delta<0&&cmd.reason==='tower-shield-move-payment'&&towerShield1061.equipped(g,hero))t.pendingByHero[hero]=true;
     if(chokedPayment)t.pendingByHero[hero]=true;
     if(cmd.arrowsMovePayment1061||cmd.oasisMovePayment1061)t.pendingByHero[hero]=true;
     t.actions[hero]=after;setHeroActions3300(g,hero,after);
     if(delta<0)aldricDefeatCredited=recordEnemyActionSpend1074(g,hero,-effectiveDelta,cmd);
     const shadowCard=/^shadow-step-spell:([a-zA-Z0-9:_-]{1,140})$/.exec(String(cmd.reason||''))?.[1];
     if(delta<0&&shadowCard&&wandShadows1061.available(g,hero)&&
        heroCardZones3310(g,hero).hand.some(card=>card.uid===shadowCard&&wandShadows1061.ownsCard(hero,card)))
      t.pendingByHero[hero]=true;
     changed=true;
     debugEvent('ROOM_ACTION_COMMAND_3300',{room:rn,hero,delta,before,after,id,round:t.round});
   }else if(op==='PASS'){
     if(runicTimeStopOffer1061(g,hero)){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Choose or decline the additional Time Stop card before ending the turn.',turn:turnPublic3300(r)}});return}
     if(maulOfTheMountain1061.pending(g).length){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Resolve the Earthbreaker choice before ending the turn.',turn:turnPublic3300(r)}});return}
     const maulPayment=enemyStore1074(g).heroActionSpends?.[hero];
     if(maulPayment?.activation===enemyGrantActivation1074(g,hero)&&maulPayment.maulAttackWaiting1061){
      if(cmd.reason!=='end-hero-turn'){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Finish the paid Maul Attack before ending the turn.',turn:turnPublic3300(r)}});return}
      delete maulPayment.maulAttackWaiting1061;delete maulPayment.maulAttackPaid1061;
     }
     if(C1058.pending(g)){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Keep or reroll the pending hazard before passing.',turn:turnPublic3300(r)}});return}
     const witness1058=g.partyResourceSources1058?.witness;if(witness1058?.actor===hero&&!witness1058.resolved&&witness1058.scope===partyResources1058.scope(g)){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Resolve the Witness Hunters roll before ending your turn.',turn:turnPublic3300(r)}});return}
     if(r.explorePending3305?.[hero]){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Resolve the current Exploration or Encounter before ending the turn.',turn:turnPublic3300(r)}});return}
     if(paidSkullcrusherMove1061(g,hero)||towerMovePayment1061(g,hero)||paidQ047Move(g,hero)||arrowsMovePayment1061(g,hero)||paidOasisMove1061(g,hero)){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Finish the current paid Move before ending the turn.',turn:turnPublic3300(r)}});return}
     if(healingSummons33627.hasPending(g,hero)){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Resolve the card movement First Visit before ending the turn.',turn:turnPublic3300(r)}});return}
     if(g.mechanics33621?.heroes?.[hero]?.rapidPendingId){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Finish Rapid Fire before ending the turn.',turn:turnPublic3300(r)}});return}
     if(!t.started?.[hero]){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:"Start this Hero's turn before ending it.",turn:turnPublic3300(r)}});return}
     if(t.turnHero&&t.turnHero!==hero){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:`It is ${t.turnHero}'s turn.`,turn:turnPublic3300(r)}});return}
     statusReaction=prepareGarrukStatusReaction1061(r,rn,ws,cmd,'end');
     if(statusReaction.waiting)return;
     if(statusReaction.error){send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:statusReaction.error,turn:turnPublic3300(r)}});return}
     if(runicRealityPending1061(g,hero)){
      const state=runicReality1061(g);
      for(const echo of Object.values(state.echoes))echo.used=true;
      writeHeroCardZones3310(g,hero,stripRunicRealityEchoes1061(heroCardZones3310(g,hero)));
      lifecycleMetadataChanged33628=true;
     }
     if(g.mechanics33621?.heroes?.[hero]?.combatPending){delete g.mechanics33621.heroes[hero].combatPending;t.pendingByHero[hero]=false}
     lifecycleEnded33627=!!finishHeroStatuses33627(r,hero,statusReaction.reaction);
     const wandPaid=enemyStore1074(g).heroActionSpends?.[hero]?.wandSpellPaid1061;
     if(wandShadows1061.offer(g,hero)||Object.keys(wandPaid||{}).length){
      wandShadows1061.forfeit(g,hero);
      for(const uid of Object.keys(wandPaid||{}))delete wandPaid[uid];
      t.pendingByHero[hero]=false;
     }
     if(g.extraTurns33621?.active)delete g.extraTurns33621.active[hero];
     if(!t.passed[hero]){t.passed[hero]=true;g.passedHeroes32521=g.passedHeroes32521||{};g.passedHeroes32521[hero]=true;changed=true}
     if(t.turnHero===hero){t.turnHero=null;t.activationSeq=Number(t.activationSeq||0)+1;changed=true}
     debugEvent('ROOM_PASS_COMMAND_3300',{room:rn,hero,actions:t.actions[hero],id,round:t.round,nextTurnHero:t.turnHero,activationSeq:t.activationSeq});
   }else if(op==='STATUS'){
     const pending=!!cmd.pending||!!arrowsMovePayment1061(g,hero)||!!paidOasisMove1061(g,hero)||maulOfTheMountain1061.pending(g,hero).length>0||!!lucienStorm1061.pending(g,hero)||!!noWitnesses1061.pending(g,hero)||!!kaelBeyond1061.pending(g,hero)||!!garrukRampage1061.current(g,hero)||!!drivingAssault1061.current(g,hero)||!!garrukTitan1061.pending(g,hero)||!!garrukFury1061.pending(g,hero)||!!runicTimeStopOffer1061(g,hero)||!!g.mechanics33621?.heroes?.[hero]?.rapidPendingId||!!g.mechanics33621?.heroes?.[hero]?.combatPending||!!g.mechanics33621?.heroes?.[hero]?.quickStrikeCombatPending||!!paidSkullcrusherMove1061(g,hero)||!!towerMovePayment1061(g,hero)||!!wandShadows1061.offer(g,hero)||healingSummons33627.hasPending(g,hero)||scoutKit1061.owned(r.explorePending3305?.[hero]);if(!!t.pendingByHero[hero]!==pending){t.pendingByHero[hero]=pending;changed=true}
   }else{
     send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Unknown room command.',turn:turnPublic3300(r)}});return
   }
   rememberCommand3300(r,id,{op,hero,round:t.round});
   if(statusReaction?.pending)delete g[garrukStatusReaction1061.field];
   if(changed||statusReaction?.pending){
    if(changed)t.seq++;
    applyTurnAuthorityToGame3300(r);
    const baseline=bannerBaseline||arrowsBaseline||oasisBaseline||temporalReturnBaseline||statusReaction?.baseline;
    if(!saveRoomState(rn,r.latestState)&&baseline){
     Object.assign(r,baseline);
     const source=bannerBaseline?'Banner destruction':arrowsBaseline?'Arrows of the Dead movement payment':oasisBaseline?'Mirage or Heat movement payment':
      temporalReturnBaseline?'Temporal Stasis return':'damage Reaction';
     send(ws,{type:'TURN_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'The '+source+' could not be saved. Retry from the current room state.',turn:turnPublic3300(r)}});return;
    }
   }
   if(lifecycleStarted33621||lifecycleEnded33627||lifecycleMetadataChanged33628){
    if(lifecycleMetadataChanged33628)r.heroSeq3303=Number(r.heroSeq3303||0)+1;
    r.revision=Number(r.revision||0)+1;saveRoomState(rn,r.latestState);
    broadcastResources3310(r,rn,{reason:'hero-activation-status',by:hero});broadcastHero3303(r,rn,{reason:'hero-activation-status',by:hero});
    for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,statusOnly33627:true,data:r.latestState});
   }
   send(ws,{type:'TURN_COMMAND_ACK',room:rn,from:'SERVER',data:{id,op,hero,turn:turnPublic3300(r),heroTurnStarted:lifecycleStarted33621}});
   if(changed)broadcastTurn3300(r,rn,{reason:op.toLowerCase()});
   if(aldricDefeatCredited)broadcastCombat3301(r,rn,{reason:'aldric-defeat-credit',by:hero});
   maybeRequestRoundResolution3300(r,rn,op.toLowerCase());return;
  }
  if(m.type==='REQUEST_HERO_STATE'){
   send(ws,{type:'HERO_STATE',room:rn,from:'SERVER',data:heroPublic3303(r)});return;
  }
  if(m.type==='HERO_COMMAND'){
   const cmd=m.data||{},id=String(cmd.id||''),hero=String(cmd.hero||ws.role||''),round=Number(cmd.round);
   ensureHeroStore3303(r);let g=gameFromRoom3300(r);const t=ensureTurnAuthority3300(r);
   if(!r.adventureStarted||!g){send(ws,{type:'HERO_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Adventure is not active.',heroState:heroPublic3303(r)}});return}
   if(!id){send(ws,{type:'HERO_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Missing Hero command id.',heroState:heroPublic3303(r)}});return}
   if(r.processedHero3303.has(id)){send(ws,{type:'HERO_COMMAND_ACK',room:rn,from:'SERVER',data:{id,duplicate:true,heroState:heroPublic3303(r)}});return}
   if(hero!==String(ws.role||'')||!party3300(g).includes(hero)){send(ws,{type:'HERO_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'A player may only originate Hero-state commands from their own connected Hero.',heroState:heroPublic3303(r)}});return}
   if(scoutKit1061.owned(r.explorePending3305?.[hero])){send(ws,{type:'HERO_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Finish the current Scout’s Kit choice or placement first.',heroState:heroPublic3303(r)}});return}
   if(heroDefeated3300(g,hero)){send(ws,{type:'HERO_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Downed Heroes cannot originate Hero-state Actions or Reactions.',heroState:heroPublic3303(r)}});return}
   if(Number.isFinite(round)&&t&&round!==Number(t.round)){send(ws,{type:'HERO_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:`Round mismatch. Room is on Round ${t.round}.`,heroState:heroPublic3303(r)}});return}
   if(statusRules33627.has(statusRules33627.body(g,hero),'Stunned')){send(ws,{type:'HERO_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Stunned Heroes cannot perform Actions or Reactions.',heroState:heroPublic3303(r)}});return}
   if(garrukRampage1061.current(g,hero)&&Array.isArray(cmd.changes)&&cmd.changes.some(change=>change?.to)){send(ws,{type:'HERO_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Resolve the current Rampage Attack before moving again.',heroState:heroPublic3303(r)}});return}
   if(drivingAssault1061.current(g,hero)&&Array.isArray(cmd.changes)&&cmd.changes.some(change=>change?.to)){send(ws,{type:'HERO_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Finish Driving Assault before moving again.',heroState:heroPublic3303(r)}});return}
   const heroReaction33621=t?.pendingByHero?.[hero]===true;
   if(t&&!t.resolving&&String(g.phase||'')==='Hero Phase'&&t.turnHero!==hero&&!heroReaction33621){send(ws,{type:'HERO_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:t.turnHero?`It is ${t.turnHero}'s turn.`:"Start this Hero's turn before changing Hero state.",heroState:heroPublic3303(r)}});return}
   if(t?.resolving||String(g.phase||'')!=='Hero Phase'){send(ws,{type:'HERO_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Hero-state commands are committed during Hero Phase; round resolution owns later phase effects.',heroState:heroPublic3303(r)}});return}
   if(Array.isArray(cmd.enemyMoves1074)&&cmd.enemyMoves1074.some(event=>event?.moveGrant1061==='LT140')&&
      (t?.turnHero!==hero||t.passed?.[hero]||t.pendingByHero?.[hero]||r.explorePending3305?.[hero])){
    send(ws,{type:'HERO_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Finish any pending effect and use the Ring of the Pathfinder during your Hero turn.',heroState:heroPublic3303(r)}});return;
   }
   if(healingSummons33627.hasPending(g,hero)&&(cmd.changes||[]).some(change=>change?.to)){send(ws,{type:'HERO_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Resolve the card movement First Visit before moving again.',heroState:heroPublic3303(r)}});return}
   if(firstVisit1061.oakOffers(g,hero).length&&(cmd.changes||[]).some(change=>change?.to)){send(ws,{type:'HERO_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Resolve the pending Ancient Oak effect before moving again.',heroState:heroPublic3303(r)}});return}
   if((cmd.changes||[]).some(change=>change?.to&&scoutCompass1061.ready(g,change.hero,pathfinderBlocked1061(r,g,change.hero)))){
    send(ws,{type:'HERO_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Finish the current Scout’s Compass choice before moving again.',heroState:heroPublic3303(r)}});return;
   }
   const witness1058=g.partyResourceSources1058?.witness;
   if(witness1058?.actor===hero&&!witness1058.resolved&&witness1058.scope===partyResources1058.scope(g)&&(cmd.changes||[]).some(c=>c?.to)){send(ws,{type:'HERO_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Resolve the Witness Hunters roll before moving again.',heroState:heroPublic3303(r)}});return}
   if((C1058.pending(g)||C1058.moveBlocked(g,hero))&&(cmd.changes||[]).some(c=>c?.hero===hero&&c.to)){send(ws,{type:'HERO_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Resolve the hazard or wait for the movement restriction to expire.',heroState:heroPublic3303(r)}});return}
   const paidMove=paidSkullcrusherMove1061(g,hero),paidTower=towerMovePayment1061(g,hero),paidArrows=arrowsMovePayment1061(g,hero),paidChoked=paidQ047Move(g,hero);
   const paidOasis=paidOasisMove1061(g,hero),tracksOasis=!!paidOasis||Array.isArray(cmd.enemyMoves1074)&&cmd.enemyMoves1074.some(event=>event?.q071OasisTax);
   const settlesVolatile=typeof cmd.reinforcedVolatile1061==='boolean'&&t?.turnHero===hero&&
    volatileReinforcedActive1061(g,hero)&&!!g.reinforcedVolatile1061.attackId;
   const tracksHollowPressure=statusRules33627.hollowPressureAvailable(g);
   const tracksArrows=Array.isArray(cmd.enemyMoves1074)&&cmd.enemyMoves1074.some(event=>event?.arrowsMove1061);
   const q047Movement=g.campaign?.currentQuest==='Q047'&&Array.isArray(cmd.changes)&&cmd.changes.some(change=>change?.to);
   const tracksPathfinder=Array.isArray(cmd.enemyMoves1074)&&cmd.enemyMoves1074.some(event=>scoutCompass1061.held(g,event?.hero));
   const tracksShortcut=searchShortcut1061.available(g,hero)&&Array.isArray(cmd.enemyMoves1074)&&
    cmd.enemyMoves1074.some(event=>event?.hero===hero&&(event.moveGrant1061==='SD033'||event.moveGrant1061==='LT140'));
   const heroCommandBaseline=(settlesVolatile||tracksHollowPressure||tracksArrows||tracksOasis||q047Movement||tracksPathfinder||tracksShortcut||g.campaign?.currentQuest==='Q017')&&
    {...scoutRoomBaseline1061(r),processedHero3303:new Map(r.processedHero3303)};
   const sequenceBefore=hero==='Kael'?kaelSequence1061.types(g,true).length:0;
   const enemyProof1074=prepareEnemyHero1074(g,cmd,hero);if(enemyProof1074.error){
    if(paidTower||(paidMove||paidArrows||paidChoked||paidOasis)&&Array.isArray(cmd.changes)&&cmd.changes.some(change=>change.hero===hero&&change.to)){
     const refund=paidArrows?.amount??paidOasis?.amount??paidTower?.towerShieldMovePaid1061??paidChoked?.q047ChokedMovePaid??0;
     if(refund)t.actions[hero]=Math.min(6,Number(t.actions[hero])+refund);
     if(paidTower)paidTower.towerShieldMovePaid1061=0;
     if(paidChoked)paidChoked.q047ChokedMovePaid=0;
     if(paidArrows)delete enemyStore1074(g).heroActionSpends[hero].arrowsMovePayment1061;
     if(paidOasis)delete enemyStore1074(g).heroActionSpends[hero].oasisMovePayment1061;
     if(paidMove)paidMove.heavySwingMovePaid1061=0;
     t.pendingByHero[hero]=false;t.seq++;
     applyTurnAuthorityToGame3300(r);saveRoomState(rn,r.latestState);broadcastTurn3300(r,rn,{reason:'paid-move-rejected'});
     setTimeout(()=>maybeRequestRoundResolution3300(r,rn,'paid-move-rejected'),0);
    }
    send(ws,{type:'HERO_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:enemyProof1074.error,heroState:heroPublic3303(r)}});return;
   }
   if(enemyProof1074.trial){g=enemyProof1074.trial;r.latestState.game=g}
   partyResourceSources1058.migrate(g);
   const result=applyHeroChanges3303(r,enemyProof1074.changes,hero);
   if(settlesVolatile){
    if(cmd.reinforcedVolatile1061)statusRules33627.damageArmor1061(g,hero,1);
    delete g.reinforcedVolatile1061;
    result.changed=true;
   }
   const heavyMoveFinished=!!paidMove&&!paidSkullcrusherMove1061(g,hero)||!!paidTower&&!towerMovePayment1061(g,hero)||
    !!paidChoked&&!paidQ047Move(g,hero)||!!paidArrows&&!arrowsMovePayment1061(g,hero)||!!paidOasis&&!paidOasisMove1061(g,hero);
   if(heavyMoveFinished){t.pendingByHero[hero]=false;t.seq++;applyTurnAuthorityToGame3300(r);}
   if(enemyProof1074.changed){result.changed=true;result.statusChanged=true;ensureCombatStore3301(r);r.combatSeq3301++;for(const h of party3300(g))if(heroHpRead3303(g,h)<=0)statusRules33627.markHeroDefeated(g,h)}
   if(enemyProof1074.tempestChanged){result.changed=true;result.statusChanged=true;}
   const enemyActionsChanged1074=!!enemyProof1074.actionChangedHeroes?.length;if(enemyActionsChanged1074&&t){for(const h of enemyProof1074.actionChangedHeroes)t.actions[h]=getHeroActions3300(g,h);t.seq++;applyTurnAuthorityToGame3300(r)}
   let witnessStarted1058=false,runeChapelUnlocked=false,graveEntry=false,graveSpawned=false;
   for(const change of result.applied||[]){
    if(!change.from||!change.to||change.from.x===change.to.x&&change.from.y===change.to.y)continue;
    const h=change.hero,destKey=change.to.x+','+change.to.y,dest=g.tiles?.[destKey];
    const grave=dest?.id==='L014'&&firstVisit1061.headstoneEntry(g,destKey,h,{makeEnemy:encounterEnemy1070});
    if(grave){graveEntry=true;graveSpawned||=grave.spawned;result.changed=true;result.explorationChanged=true;}
    if(h===hero&&partyResourceSources1058.witnessStart(g,h,change.from,change.to,resourceDie1058))witnessStarted1058=true;
    if(h===hero&&partyResourceSources1058.questLedgerEscape(g,h,change.from,change.to))result.q017Escape=true;
    if(C1058.entry(g,h,change.from,change.to,resourceDie1058,{forced:h!==hero,commandId:id+':'+h}).length)witnessStarted1058=true;
    if(dest?.visited&&firstVisit1061.catalog[dest.id]?.campaign&&firstVisit1061.entry(g,destKey,h)){result.explorationChanged=true;result.changed=true;}
    if(masterworksDowntimeCapability1061.enabled(g)&&masterworksPreparation1061.rememberRuneChapelVisit(g,h,destKey))runeChapelUnlocked=true;
    if(C1058.escortArrival(g,h).granted)witnessStarted1058=true;
   }
   if(graveSpawned){ensureCombatStore3301(r);ensureEnemyIds3301(g,r);r.combatSeq3301++;}
   const beastAwards=enemyProof1074.changed?settleBeastRewards1061(r,g):[];
   const cacheAwards=enemyProof1074.changed?settleFirstVisitCaches1061(r,g):[];
   if(witnessStarted1058||cacheAwards.length||beastAwards.length){ensureResourceStore3310(r);r.resourceSeq3310++;r.latestState.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};g.resourceAuthority3310={...r.latestState.resourceAuthority3310};}
   const statusTurnEnded33627=endActiveStunnedHero33627(r);if(statusTurnEnded33627)result.changed=true;rememberHeroCommand3303(r,id);
   if(result.changed){
    r.heroSeq3303=Number(r.heroSeq3303||0)+1;
    if(result.explorationChanged)bumpExplore3305(r);
    if(runeChapelUnlocked)r.revision=Number(r.revision||0)+1;
    if(!saveRoomState(rn,r.latestState)&&heroCommandBaseline&&(settlesVolatile||result.pressureApplied||tracksArrows||tracksOasis||q047Movement||tracksPathfinder||tracksShortcut||result.q017Escape)){
     Object.assign(r,heroCommandBaseline);
     if((tracksArrows||tracksOasis)&&refundPendingRouteMove1061(r,hero)){
      if(!saveRoomState(rn,r.latestState))r.pendingRouteMoveRefund1061=true;
      broadcastTurn3300(r,rn,{reason:'paid-route-move-rejected'});
      if(tracksOasis)for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
     }
     const effect=result.q017Escape?'The Guildhall escape':tracksArrows?'Arrows of the Dead movement':tracksOasis?'The Mirage or Heat Move':q047Movement?'The Briar Path Move':result.pressureApplied?'Hollow Pressure':tracksPathfinder?'The Scout’s Compass entry':tracksShortcut?'The Useful Shortcut Move':'The Volatile Magic protection';
     send(ws,{type:'HERO_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:effect+' could not be saved.',heroState:heroPublic3303(r)}});
     return;
    }
   }
   if(settlesVolatile)for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,statusOnly33627:true,data:r.latestState});
   debugEvent('ROOM_HERO_COMMAND_3303',{room:rn,hero,id,round,heroSeq:r.heroSeq3303,changes:Array.isArray(cmd.changes)?cmd.changes.length:0,applied:result.applied});
   send(ws,{type:'HERO_COMMAND_ACK',room:rn,from:'SERVER',data:{id,heroSeq:r.heroSeq3303,heroState:heroPublic3303(r),applied:result.applied}});
   if(result.changed){
     if(witnessStarted1058||cacheAwards.length)broadcastResources3310(r,rn,{reason:cacheAwards.length?'first-visit-cache':'witness-hunters-roll',by:hero});
     if(beastAwards.length)broadcastResources3310(r,rn,{reason:'beast-encounter',by:hero});
     if(beastAwards.length||runeChapelUnlocked)for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
     broadcastHero3303(r,rn,{reason:'hero-command',by:hero});if(enemyProof1074.changed||graveSpawned)broadcastCombat3301(r,rn,{reason:'enemy-entry',by:hero});if(result.explorationChanged)broadcastExploration3305(r,rn,{reason:graveEntry?'disturbed-graves':'blight-healing',by:hero});
     if(enemyActionsChanged1074)broadcastTurn3300(r,rn,{reason:'allied-enemy-movement-cost',by:hero});
     if(heavyMoveFinished)broadcastTurn3300(r,rn,{reason:'paid-move-completed',by:hero});
     if(hero==='Kael'&&kaelSequence1061.types(g,true).length>sequenceBefore)broadcastTurn3300(r,rn,{reason:'perfect-sequence-action',by:hero});
     if(statusTurnEnded33627||result.fateChanged||result.statusChanged){r.revision=Number(r.revision||0)+1;saveRoomState(rn,r.latestState);if(statusTurnEnded33627)broadcastTurn3300(r,rn,{reason:'stunned-activation-ended'});for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,statusOnly33627:true,data:r.latestState})}
     if(normalizeTurnHero3300(r)){r.turnAuthority3300.seq++;applyTurnAuthorityToGame3300(r);saveRoomState(rn,r.latestState);broadcastTurn3300(r,rn,{reason:'turn-owner-defeated'})}
     // HP 0 Heroes are excluded from Hero-phase completion. If this was the last living
     // Hero, resolve the round so the normal death/Defeat rules can run.
     setTimeout(()=>maybeRequestRoundResolution3300(r,rn,'hero-state-changed'),0);
   }
   return;
  }
  if(m.type==='REQUEST_COMBAT_STATE'){
   send(ws,{type:'COMBAT_STATE',room:rn,from:'SERVER',data:combatPublic3301(r)});return;
  }
  if(m.type==='COMBAT_COMMAND'){
   const cmd=m.data||{},id=String(cmd.id||''),hero=String(cmd.hero||ws.role||''),round=Number(cmd.round);
   ensureCombatStore3301(r);let g=gameFromRoom3300(r);const t=ensureTurnAuthority3300(r);
   if(!r.adventureStarted||!g){send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Adventure is not active.',combat:combatPublic3301(r)}});return}
   if(!id){send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Missing combat command id.',combat:combatPublic3301(r)}});return}
   if(r.processedCombat3301.has(id)){send(ws,{type:'COMBAT_COMMAND_ACK',room:rn,from:'SERVER',data:{id,duplicate:true,combat:combatPublic3301(r)}});return}
   if(g.campaign?.currentQuest==='Q060'&&pendingEnemyActivation1074(g)?.sourceId==='Q060'){send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Resolve the Leviathan Heart’s immediate activation before committing another Attack.',combat:combatPublic3301(r)}});return}
   if(hero!==String(ws.role||'')||!party3300(g).includes(hero)){send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'A player may only commit their own combat resolution.',combat:combatPublic3301(r)}});return}
   if(enemyWorld1074.pendingHoldLineDeparture(g,hero)){
    send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Answer Hold the Line before starting another Attack.',combat:combatPublic3301(r)}});return;
   }
   if(lucienStorm1061.pending(g,hero)){send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Finish Storm of Blades before starting another Attack.',combat:combatPublic3301(r)}});return}
   if(maulOfTheMountain1061.pending(g,hero).length){send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Resolve the Earthbreaker choice before starting another Attack.',combat:combatPublic3301(r)}});return;}
   if(noWitnesses1061.pending(g,hero)){send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Finish No Witnesses before starting another Attack.',combat:combatPublic3301(r)}});return}
   if(kaelBeyond1061.pending(g,hero)){send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Finish Beyond Motion before starting another Attack.',combat:combatPublic3301(r)}});return}
   if(garrukFury1061.pending(g,hero)){send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Finish Relentless Fury before starting another Attack.',combat:combatPublic3301(r)}});return}
   if(garrukRampage1061.current(g,hero)){send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Resolve the current Rampage Attack first.',combat:combatPublic3301(r)}});return}
   if(currentGarrukStatusOffer1061(r)?.extraTurnSource){send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Finish Garruk’s pending extra-turn damage Reaction.',combat:combatPublic3301(r)}});return}
   if(worldTreeBow1061.pending(g,hero)||healingSummons33627.passiveChoices(g,hero)[0]?.type==='livingArrowBloom'){
    send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Finish the current Living Arrow choice first.',combat:combatPublic3301(r)}});return;
   }
   if(scoutKit1061.owned(r.explorePending3305?.[hero])){send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Finish the current Scout’s Kit choice or placement first.',combat:combatPublic3301(r)}});return}
   if(heroDefeated3300(g,hero)){send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Downed Heroes cannot Attack or use combat Reactions.',combat:combatPublic3301(r)}});return}
   if(t?.turnHero===hero&&String(g.phase)==='Hero Phase'&&statusRules33627.has(statusRules33627.body(g,hero),'Knocked Down')){send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Stand before Attacking.',combat:combatPublic3301(r)}});return}
   if(statusRules33627.has(statusRules33627.body(g,hero),'Stunned')){send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Stunned Heroes cannot Attack or use combat Reactions.',combat:combatPublic3301(r)}});return}
   if(Number.isFinite(round)&&t&&round!==Number(t.round)){send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:`Round mismatch. Room is on Round ${t.round}.`,combat:combatPublic3301(r)}});return}
   const grand=healingSummons33627.grandReceipt(g,hero),grandId=cmd.weaponAttack33621?.grandInventionId;
   if(grandId||grand){if(!grand||grand.id!==grandId||t?.turnHero!==hero||grand.round!==g.round){send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Mira Attack requires its current unresolved card receipt.',combat:combatPublic3301(r)}});return}}
   const perfectFormClaim=cmd.weaponAttack33621?.perfectFormAttack1061;
   const perfectFormTagged=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event?.attack?.perfectFormCard1061);
   let perfectFormPlan=null;
   const rejectPerfectForm=reason=>send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason,combat:combatPublic3301(r)}});
   if(perfectFormClaim!==undefined||perfectFormTagged){
    if(!perfectFormClaim||!t||t.turnHero!==hero||t.phase!=='Hero Phase'||t.round!==round||t.resolving||
       t.passed?.[hero]||t.pendingByHero?.[hero]||r.explorePending3305?.[hero]||firstVisit1061.blocking(g,hero)||resourceRollPending1058(g)){
     rejectPerfectForm('Perfect Form needs Kael’s current Hero turn without another unresolved action.');return;
    }
    perfectFormPlan=withEnemyRules1074(g,()=>healingSummons33627.perfectFormAttackPlan(g,hero,perfectFormClaim,cmd.enemyEvents1074));
    if(perfectFormPlan.error){rejectPerfectForm(perfectFormPlan.error);return;}
    const witnessed=new Set(cmd.enemyEvents1074.map(event=>String(event?.enemyId||'')));
    if(!Array.isArray(cmd.changes)||cmd.changes.some(change=>(change?.remove||Number(change.hpDelta||0)<0||change.toTileKey)&&!witnessed.has(change.enemyId))){
     rejectPerfectForm('Perfect Form damage and movement need the accepted Enemy receipts.');return;
    }
   }
   const finale=healingSummons33627.perfectFinaleReceipt(g,hero),finaleClaim=cmd.weaponAttack33621?.perfectFinale1061;
   let finaleTarget=null,finaleSweep=null;
   if(finale||finaleClaim){
    const reject=reason=>send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason,combat:combatPublic3301(r)}});
    if(!finale||!finaleClaim||t?.turnHero!==hero||t.resolving||t.passed[hero]||g.phase!=='Hero Phase'||
       r.explorePending3305?.[hero]||resourceRollPending1058(g)||firstVisit1061.blocking(g,hero)||r.enemyActivation1074||pendingEnemyActivation1074(g)){
     reject('Finish the current Perfect Finale prompt before another Attack.');return;
    }
    finaleTarget=withEnemyRules1074(g,()=>healingSummons33627.perfectFinaleAttack(g,hero,finaleClaim));
    const events=Array.isArray(cmd.enemyEvents1074)?cmd.enemyEvents1074:[],[primary,secondary]=events;
    if(!finaleTarget||primary?.enemyId!==finaleTarget.actual.id||primary?.attack?.isAttack!==true||primary.attack.ranged||
       primary.attack.attackerId!==hero||primary.attack.equipmentCard1061!=='H015-020'||primary.attack.grant||primary.attack.finaleEquipment1061||
       events.length>2||events.length===2&&!healingSummons33627.permitPerfectFinaleSweep(g,hero,finaleTarget.actual,secondary)||
       (Array.isArray(cmd.changes)?cmd.changes:[]).some(change=>change?.enemyId!==finaleTarget.actual.id&&change?.enemyId!==secondary?.enemyId)){
     reject('Perfect Finale needs one actual Attack at the entered Location and an eligible equipment effect.');return;
    }
    finaleSweep=secondary||null;
   }
   const combatReaction33621=t?.pendingByHero?.[hero]===true;
   if(t&&!t.resolving&&String(g.phase||'')==='Hero Phase'&&t.turnHero!==hero&&!combatReaction33621){send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:t.turnHero?`It is ${t.turnHero}'s turn.`:"Start this Hero's turn before committing combat.",combat:combatPublic3301(r)}});return}
   ensureEnemyIds3301(g,r);const encounterBefore33627=encounterCompletion33627.capture(g),strongboxBefore1061=q002Strongbox1061.capture(g);
   const localStrike=planAldricLocalStrike1061(r,g,t,hero,cmd);
   if(localStrike?.error){rejectPerfectForm(localStrike.error);return}
   const drivingHits=Array.isArray(cmd.enemyEvents1074)?cmd.enemyEvents1074.filter(event=>
    event?.attack?.drivingAssault1061!==undefined||event?.attack?.equipmentCard1061==='H001-005'):[];
   let drivingAttack=null;
   if(drivingHits.length||drivingAssault1061.current(g,hero)){
    const [hit]=drivingHits,attack=hit?.attack,moveId=attack?.drivingAssault1061?.moveId;
    const pending=!!(resourceRollPending1058(g)||firstVisit1061.blocking(g,hero)||r.explorePending3305?.[hero]||r.enemyActivation1074);
    if(drivingHits.length!==1||!t||t.resolving||t.turnHero!==hero||attack?.equipmentCard1061!=='H001-005'||attack.isAttack!==true||
       attack.attackerId!==hero||attack.attackerKind!=='hero'||attack.grant||attack.equipmentRider1061||
       typeof moveId!=='string'||typeof attack.eventId!=='string'||!attack.eventId||hit.kind&&hit.kind!=='damage'||
       !drivingAssault1061.attack(g,hero,{id:moveId,enemyId:hit.enemyId},{turnHero:t.turnHero,pending,passed:t.passed?.[hero]})){
     rejectPerfectForm('Driving Assault requires its actual Attack against one visible Enemy in Aldric’s entered Location.');return;
    }
    drivingAttack={id:moveId,enemyId:String(hit.enemyId),eventId:attack.eventId};
   }
   const hadJournalProof=!!g.campaign?.[q004Journal1061.recordField];
   const q060Before=g.campaign?.currentQuest==='Q060'?g.campaign.c56Quest?.flags:null;
   const q072Before=g.campaign?.currentQuest==='Q072'?g.campaign.c56Quest?.flags:null;
   const matronWasDefeated=!!g.campaign?.c34Quest?.flags?.q039MatronDefeat;
   const kingWasDefeated=!!g[q012Banner1061.defeat];
   const activeHunt=owlbearHunt1061.record(g)?.stage==='hunting';
   const activeBeastEncounter=encounterEffects1070.beastCombatActive(g);
   const deepQuiverClaim=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event?.attack?.deepQuiver1061);
   const rowanAttackClaim=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event?.attack?.rowanQuarry1061);
   const mastersHuntClaim=cmd.weaponAttack33621?.mastersHunt1061!==undefined;
   const arcaneMissileClaim=cmd.weaponAttack33621?.arcaneMissile1061!==undefined;
   const corpseExplosionClaim=cmd.weaponAttack33621?.corpseExplosion1061!==undefined;
   if(corpseExplosionClaim&&(!t||t.turnHero!==hero||t.phase!=='Hero Phase'||t.resolving||t.passed?.[hero]||
      t.pendingByHero?.[hero]||r.explorePending3305?.[hero]||firstVisit1061.blocking(g,hero)||resourceRollPending1058(g))){
    rejectPerfectForm('Corpse Explosion needs Mordren’s current Hero turn without another unresolved action.');return;
   }
   if(arcaneMissileClaim&&(!t||t.turnHero!==hero||t.phase!=='Hero Phase'||t.resolving||t.passed?.[hero]||
      t.pendingByHero?.[hero]||r.explorePending3305?.[hero]||firstVisit1061.blocking(g,hero)||resourceRollPending1058(g))){
    rejectPerfectForm('Arcane Missile needs Vaelis’s current Hero turn without another unresolved action.');return;
   }
   if(mastersHuntClaim&&(!t||t.turnHero!==hero||t.phase!=='Hero Phase'||t.round!==round||t.resolving||
      t.passed?.[hero]||t.pendingByHero?.[hero]||r.explorePending3305?.[hero]||firstVisit1061.blocking(g,hero)||resourceRollPending1058(g))){
    rejectPerfectForm('Master’s Hunt needs Rowan’s current Hero turn without another unresolved action.');return;
   }
   const lavaCombat=party3300(g).some(h=>C1058.volcanicVent(g,h))&&
    (cmd.weaponAttack33621||Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event.attack?.isAttack===true));
   const livingArrowClaim=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event?.attack?.livingArrow1061!==undefined);
   const mayPauseNightstalker=hero==='Garruk'&&cmd.weaponAttack33621&&mechanics33621.equipped(g,hero,'EQ044');
   const dragonfireClaim=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event?.attack?.dragonfireEmber1061===true);
   const explosiveBoltClaim=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event?.attack?.explosiveBolt1061!==undefined);
   const arcLightningCombat=Array.isArray(cmd.enemyEvents1074)&&(
    cmd.enemyEvents1074.some(event=>event?.attack?.arcLightningTarget1061!==undefined||
     statusRules33627.wearWeapon(g,event?.attack?.attackerId,'EQ018')||
     event?.attack?.damageType==='Lightning'&&enemyWorld1074.secondaryLightningAbility(g,event.attack))||
    cmd.enemyEvents1074.length>0&&party3300(g).some(wearer=>g.equipped?.[wearer]?.Armor==='EQ090'&&
     statusRules33627.wearWeapon(g,wearer,'EQ070')));
   const heavyCrossbowCombat=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event?.attack?.isAttack===true&&
    heroAttackValue1074.reloadableCrossbow(g,event.attack.attackerId,'EQ054'));
   const arcaneBallistaCombat=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event?.attack?.arcaneBallista1061);
   const maulCombat=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event?.attack?.maulAttack1061!==undefined);
   const tidalCombat=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>
    event?.attack?.attackerId&&tridentOfTheTides1061.weapon(g,event.attack.attackerId));
   const consecratingAttack=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event?.attack?.consecrationClaim33627!==undefined);
   const etchingClaim=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event?.attack?.etchedWeapon1061);
   const titanClaim=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event?.attack?.titanBasic1061);
   const furyCombat=garrukFury1061.qualifies(g,hero);
   const recklessCombat=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event?.attack?.recklessAssault1061===true);
   const vampiricCombat=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>enemyWorld1074.vampiricLongsword(g,event?.attack?.attackerId));
   const bloodletterCombat=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>enemyWorld1074.bloodletterAxe(g,event?.attack?.attackerId));
   const dragonStrike=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event?.attack?.dragonStrike1061!==undefined);
   const preciseStrike=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event?.attack?.preciseStrike1061!==undefined);
   const skirmishShot=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event?.attack?.skirmishShot1061!==undefined);
   const kindledCombat=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event?.attack?.kindledFocus1061!==undefined);
   const meteorCombat=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event?.attack?.equipmentCard1061==='H004-006');
   const channelCombat=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event?.attack?.channelAttack1061!==undefined);
   const holdLineCombat=hero==='Aldric'&&battlefield1071.holdLineArmor(g,hero)>0&&!!cmd.enemyEvents1074?.length;
   const shieldChargeCombat=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>
    event?.attack?.shieldChargeCardUid1061!==undefined||event?.shieldChargeCardUid1061!==undefined);
   const sunhammerCombat=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>enemyWorld1074.sunhammerWielder(g,event?.attack));
   const hexFocus=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event?.attack?.hexFocus1061!==undefined);
   const firstDamageEquipment=!!cmd.enemyEvents1074?.length&&party3300(g).some(h=>
    enemyWorld1074.steelWarhammer(g,h)||enemyWorld1074.steelBattleAxe(g,h)||enemyWorld1074.defenderSwordGrip(g,h)==='two-handed');
   const journalAttack=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>q004Journal1061.isOpeningScout(g,enemyMap3301(g).get(event.enemyId)?.enemy));
   const militiaSpearCombat=!!g[enemyWorld1074.militiaSpearField]&&Array.isArray(cmd.enemyEvents1074)&&
    cmd.enemyEvents1074.some(event=>event?.attack?.isAttack===true&&statusRules33627.wearWeapon(g,event.attack.attackerId,'EQ111'));
   const encounterPiercingCombat=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event?.attack?.isAttack===true&&
    ['EQ128','EQ131'].includes(g.equipped?.[event.attack.attackerId]?.Weapon));
   const chiefBefore=g[q004Journal1061.chiefField];
   const chiefAttack=!!chiefBefore&&!chiefBefore.defeat&&Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>
    q004Journal1061.boundChief(g,enemyMap3301(g).get(event.enemyId)?.enemy));
   const ambushRetreatLocked=preparedAmbush1061.blocked(g);
   const searchEncounterCombat=ambushRetreatLocked||scoutPatrol1061.active(g)||searchTravelGold1061.active(g)||!!merchantTerrain33627.guardedMerchant(g)&&!g.pendingMerchant320.failed;
   const wargHunterCombat=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event?.attack?.isAttack===true&&
    statusRules33627.wearWeapon(g,event.attack.attackerId,'EQ114'));
   const rotCloudCombat=Array.isArray(cmd.enemyEvents1074)&&cmd.enemyEvents1074.some(event=>event?.attack?.isAttack===true&&
    event.attack.attackerId===hero&&event.attack.attackerKind==='hero'&&enemyWorld1074.enemyId(enemyMap3301(g).get(event.enemyId)?.enemy)==='E069');
   const reactorCombat=grand?.attack1069&&grand.card?.id==='H010-008';
   const noWitnessesSource=noWitnesses1061.eligible(g,hero,{turnHero:t?.turnHero})&&!noWitnesses1061.used(g)&&
    mechanics33621.hero(g,hero).combatPending&&Array.isArray(cmd.enemyEvents1074)&&
    cmd.enemyEvents1074.some(event=>event?.attack?.isAttack===true&&!event.attack.equipmentRider1061&&event.attack.attackerId===hero);
   const talismanCombat=!!cmd.enemyEvents1074?.length&&party3300(g).some(h=>enemyWorld1074.goblinFangTalisman(g,h));
   const finaleTempoCombat=finaleTarget&&enemyWorld1074.duelistTempoFinale(g,hero,finale);
   const perfectFormBaseline=corpseExplosionClaim||talismanCombat||finaleTempoCombat||cmd.weaponAttack33621?.duelistTempoAttack1061!==undefined||cmd.weaponAttack33621?.twinBlades1061!==undefined||noWitnessesSource||reactorCombat||aldricGrantCombat||hexFocus||skirmishShot||wargHunterCombat||arcLightningCombat||kindledCombat||meteorCombat||channelCombat||holdLineCombat||shieldChargeCombat||sunhammerCombat||rotCloudCombat||militiaSpearCombat||encounterPiercingCombat||searchEncounterCombat||drivingAttack||localStrike||journalAttack||chiefAttack||captainsOrders1061.record(g)?.stage==='alive'||firstDamageEquipment||preciseStrike||dragonStrike||recklessCombat||vampiricCombat||bloodletterCombat||furyCombat||maulCombat||tidalCombat||titanClaim||explosiveBoltClaim||heavyCrossbowCombat||arcaneBallistaCombat||dragonfireClaim||consecratingAttack||volatileReinforcedActive1061(g,hero)||cmd.weaponAttack33621?.runicRealityEcho1061!==undefined||cmd.weaponAttack33621?.runicTimeStop1061!==undefined||etchingClaim||mastersHuntClaim||rowanAttackClaim||lavaCombat||mayPauseNightstalker||livingArrowClaim||deepQuiverClaim||perfectFormPlan||activeHunt||activeBeastEncounter||encounterEffects1070.hazardCombatActive(g)||cmd.weaponAttack33621?.owlbearFletching1061||cmd.weaponAttack33621?.goblinbaneOil1061?{...scoutRoomBaseline1061(r),processedCombat3301:new Map(r.processedCombat3301),
    enemyTombstones3301:new Set(r.enemyTombstones3301),combatResourceRebase1075:r.combatResourceRebase1075}:null;
   ensureResourceStore3310(r);const combatResourceBefore1075={baseSeq:Number(r.resourceSeq3310||0),hero,scope:enemyWorld1074.scope(g),round:Number(g.round||1),resources:resourceSnapshot3310(g)};r.combatResourceRebase1075=null;
   const battleBefore1058=C1058.battleBefore(g),beforeEvidence1058=partyResources1058.balances(g).evidence;
   const oldEnemyMap1074=enemyMap3301(g),enemyBaseline1074={beforeHp:Object.fromEntries([...oldEnemyMap1074].map(([id,q])=>[id,Number(q.enemy.hp||0)])),beforeTiles:Object.fromEntries([...oldEnemyMap1074].map(([id,q])=>[id,q.tileKey]))},heroBefore1074=Object.fromEntries(party3300(g).map(h=>[h,heroSnapshot3303(g,h)]));
   const combatInput=localStrike||drivingAttack?clone3301(g):g;
   if(localStrike){
    setHeroActions3300(combatInput,hero,Number(t.actions[hero])-1);
    recordEnemyActionSpend1074(combatInput,hero,1,{combatPending33621:true});
    combatInput.difficultPrepared=false;
    combatInput.divineBlessing_Aldric=0;
   }else if(drivingAttack){
    recordEnemyActionSpend1074(combatInput,hero,2,{combatPending33621:true});
    combatInput.divineBlessing_Aldric=0;
   }
   const enemyProof1074=prepareEnemyCombat1074(combatInput,cmd,hero,{
    finale:finaleTarget?{id:finale.id,enemyId:finaleTarget.actual.id}:null,
    rotCloudChoice:rotCloudCombat?(trial,effect,damage)=>roomRotCloudDamage1061(r,trial,effect,damage):null});
   if(enemyProof1074.error){
    if(mechanics33621.hero(g,hero).quickStrikeCombatPending){
     delete mechanics33621.hero(g,hero).quickStrikeCombatPending;
     t.pendingByHero[hero]=!!mechanics33621.hero(g,hero).combatPending||healingSummons33627.hasPending(g,hero)||!!r.explorePending3305?.[hero];
     t.seq++;applyTurnAuthorityToGame3300(r);saveRoomState(rn,r.latestState);broadcastTurn3300(r,rn,{reason:'quick-strike-combat-rejected'});
     setTimeout(()=>maybeRequestRoundResolution3300(r,rn,'quick-strike-combat-rejected',hero),0);
    }
    send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:enemyProof1074.error,combat:combatPublic3301(r)}});
    return;
   }
   let perfectFormResult=null;
   if(perfectFormPlan){
    if(!enemyProof1074.trial){rejectPerfectForm('The paid Attack did not resolve.');return}
    perfectFormResult=healingSummons33627.settlePerfectFormAttack(enemyProof1074.trial,hero,perfectFormPlan,{random:()=>crypto.randomInt(0,0x100000000)/0x100000000});
    if(!perfectFormResult){rejectPerfectForm('The exact Attack card or its Action payment changed.');return}
    const history=enemyStore1074(enemyProof1074.trial).perfectFormAttacks1061??=[];
    history.push({commandId:id,hero,...perfectFormResult});
    while(history.length>100)history.shift();
    enemyProof1074.verifiedAttackers.add(hero);
   }
   const finaleHit=finaleTarget&&enemyProof1074.applied?.find(hit=>hit.enemyId===finaleTarget.actual.id);
   if(finaleSweep){
    if(!finaleHit||finaleHit.hpAfter>=finaleHit.hpBefore){
     send(ws,{type:'COMBAT_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason:'Sweeping Strike requires actual damage from the Perfect Finale Attack.',combat:combatPublic3301(r)}});return;
    }
    healingSummons33627.markPerfectFinaleSweep(enemyProof1074.trial,hero);
   }
   if(localStrike){
    const settled=enemyProof1074.trial,applied=enemyProof1074.applied?.find(hit=>hit.enemyId===localStrike.enemyId);
    const zones=settled&&heroCardZones3310(settled,hero);
    const index=zones?.hand.findIndex(card=>card.uid===localStrike.cardUid&&card.id===localStrike.cardId)??-1;
    if(!applied||index<0){
     rejectPerfectForm(`${localStrike.cardName} needs the confirmed Attack from the exact held card.`);return;
    }
    zones.discard.push(zones.hand.splice(index,1)[0]);writeHeroCardZones3310(settled,hero,zones);
    const enemy=enemyMap3301(settled).get(localStrike.enemyId)?.enemy;
    if(applied.hpBefore>0&&applied.hpAfter===0&&enemy&&!enemy._killOwner32521&&!enemy.noXp1074&&!enemy.noLoot1074){
     enemy._killOwner32521=enemy._heroKillCredited32519=hero;
     const kills=settled.heroKills3259??={};kills[hero]=Number(kills[hero]||0)+1;
    }
    if(localStrike.cardId==='H001-003'){
     if(!statusRules33627.recordDefensiveSlash1061(settled,localStrike.cardUid,localStrike.eventId)){
      rejectPerfectForm('Defensive Slash has already resolved.');return;
     }
     (settled.adventureLog??=[]).unshift('Defensive Slash: Aldric gains +1 Armor until the start of his next turn.');
    }else withEnemyRules1074(settled,()=>enemyWorld1074.pommelStrike1061(settled,enemy,applied.hpBefore-applied.hpAfter,
     {log:line=>(settled.adventureLog??=[]).unshift(line),random:()=>crypto.randomInt(0,6)/6}));
    enemyProof1074.verifiedAttackers.add(hero);
   }
   if(drivingAttack){
    const settled=enemyProof1074.trial,hit=enemyProof1074.applied?.find(row=>row.enemyId===drivingAttack.enemyId);
    if(!hit||!settled||!drivingAssault1061.finishAttack(settled,hero,{...drivingAttack,damage:hit.hpBefore-hit.hpAfter})){
     rejectPerfectForm('Driving Assault could not finish its entered-Location Attack.');return;
    }
    const enemy=enemyMap3301(settled).get(drivingAttack.enemyId)?.enemy;
    if(hit.hpBefore>0&&hit.hpAfter===0&&enemy&&!enemy._killOwner32521&&!enemy.noXp1074&&!enemy.noLoot1074){
     enemy._killOwner32521=enemy._heroKillCredited32519=hero;
     const kills=settled.heroKills3259??={};kills[hero]=Number(kills[hero]||0)+1;
    }
    enemyProof1074.verifiedAttackers.add(hero);
   }
   if(enemyProof1074.trial){g=enemyProof1074.trial;r.latestState.game=g}
   const divineResolve=enemyProof1074.divineResolve||[];
   const divineChoice=divineResolve.length>0&&healingSummons33627.hasPending(g,hero);
   const rowanArrow=enemyProof1074.rowanArrow1061;
   const rowanChoice=rowanArrow?.pendingChoices&&healingSummons33627.hasPending(g,hero);
   const bloomChoice=enemyProof1074.livingArrowUsed1061&&healingSummons33627.passiveChoices(g,hero).some(choice=>choice.type==='livingArrowBloom');
   let witnessOffer=null;
   if(noWitnessesSource){
    const lethal=(enemyProof1074.verifiedAttackDamage||[]).find(hit=>hit.hero===hero&&hit.hp===0&&
     Number(enemyBaseline1074.beforeHp[hit.enemyId])>0);
    const hit=lethal&&cmd.enemyEvents1074.find(event=>event.enemyId===lethal.enemyId&&event.attack?.attackerId===hero&&event.attack.isAttack===true);
    if(hit)witnessOffer=noWitnesses1061.offer(g,hero,{enemyId:lethal.enemyId,eventId:hit.attack.eventId},{turnHero:t.turnHero});
   }
   const mechanicsState=mechanics33621.hero(g,hero);if(mechanicsState.combatPending){delete mechanicsState.combatPending;t.pendingByHero[hero]=!!mechanicsState.rapidPendingId||divineChoice||bloomChoice||rowanChoice||!!witnessOffer}
   if(mechanicsState.quickStrikeCombatPending){
    delete mechanicsState.quickStrikeCombatPending;
    t.pendingByHero[hero]=!!mechanicsState.rapidPendingId||healingSummons33627.hasPending(g,hero)||!!r.explorePending3305?.[hero];
    t.seq++;applyTurnAuthorityToGame3300(r);
    broadcastTurn3300(r,rn,{reason:'quick-strike-combat-completed'});
   }
   if(drivingAttack){
    t.pendingByHero[hero]=!!drivingAssault1061.current(g,hero)||healingSummons33627.hasPending(g,hero)||
     maulOfTheMountain1061.pending(g,hero).length>0;
    t.seq++;applyTurnAuthorityToGame3300(r);r.revision=Number(r.revision||0)+1;
   }
   const holdLinePending=enemyWorld1074.pendingHoldLineDeparture(g,hero);
   if(witnessOffer||enemyProof1074.titanOffer||enemyProof1074.furyResult?.offer||divineChoice||bloomChoice||rowanChoice||holdLinePending){
    t.pendingByHero[hero]=true;t.seq++;applyTurnAuthorityToGame3300(r);
    if(holdLinePending)r.revision=Number(r.revision||0)+1;
   }
   const maulChoices=maulOfTheMountain1061.pending(g);
   const arcLightningChoices=enemyWorld1074.pendingArcLightning(g);
   const equipmentChoices=[...maulChoices,...tridentOfTheTides1061.pending(g),...arcLightningChoices];
   if(equipmentChoices.length){for(const choice of equipmentChoices)t.pendingByHero[choice.hero]=true;t.seq++;applyTurnAuthorityToGame3300(r)}
   partyResourceSources1058.migrate(g);
   const proof=enemyProof1074.changed?{...enemyBaseline1074,reprisalDefeats:enemyProof1074.reprisalDefeats}:{};
   const result=applyCombatChanges3301(r,enemyProof1074.changes,hero,proof);result.changed=result.changed||enemyProof1074.changed;
   if(enemyProof1074.corpseExplosion){
    const plan=enemyProof1074.corpseExplosion,body=statusRules33627.body(g,hero);
    const defeat=result.applied.find(hit=>hit.hpBefore>0&&hit.hpAfter===0&&hit.tileBefore===plan.locationKey);
    if(defeat&&plan.locationKey===plan.origin&&body.raiseRound!==g.round){
     body.raiseRound=g.round;
     if(battlefield1071.place(g,plan.locationKey))g.adventureLog.unshift('Raise Servant: Bone Servant placed.');
    }
    if(defeat&&body.deathPatience){
     body.deathPatience=false;
     if(battlefield1071.place(g,plan.locationKey))g.adventureLog.unshift('Death’s Patience: Bone Servant placed.');
    }
   }
   if(rowanArrow?.drawn){
    r.resourceSeq3310++;r.latestState.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};
    g.resourceAuthority3310={...r.latestState.resourceAuthority3310};r.revision=Number(r.revision||0)+1;
   }
   if(localStrike||perfectFormResult||enemyProof1074.mastersHuntResult||enemyProof1074.timeStopSpent||enemyProof1074.vaelisCardsPlayed||enemyProof1074.corpseExplosion){
    if(enemyProof1074.timeStopSpent)t.pendingByHero[hero]=divineChoice||bloomChoice||rowanChoice||!!r.explorePending3305?.[hero];
    result.changed=true;t.actions[hero]=getHeroActions3300(g,hero);t.seq++;applyTurnAuthorityToGame3300(r);
    r.resourceSeq3310++;r.latestState.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};
    g.resourceAuthority3310={...r.latestState.resourceAuthority3310};r.revision=Number(r.revision||0)+1;
   }
   if(finaleTarget&&healingSummons33627.recordPerfectFinaleAttack(g,hero,finale.id,
      [finaleTarget.chosen.id,finaleTarget.actual.id],{damage:finaleHit&&finaleHit.hpBefore-finaleHit.hpAfter})){
    enemyProof1074.verifiedAttackers.add(hero);result.changed=true;r.revision=Number(r.revision||0)+1;
   }
   for(const attacker of enemyProof1074.verifiedAttackers||[])if(rememberVerifiedAttack1061(g,attacker,id))result.changed=true;
   if(enemyProof1074.overloadAttackCardId1061){
    g.reinforcedOverloadAttack1061={activation:enemyGrantActivation1074(g,hero),cardId:enemyProof1074.overloadAttackCardId1061};
    result.changed=true;
   }
   if(enemyProof1074.resolvedVolatileAttack1061&&!g.reinforcedVolatile1061.attackId){
    g.reinforcedVolatile1061.attackId=id;
    result.changed=true;
   }
   const enemyHeroChanged1074=party3300(g).some(h=>!isDeepStrictEqual(heroBefore1074[h],heroSnapshot3303(g,h)));if(enemyHeroChanged1074){r.heroSeq3303=Number(r.heroSeq3303||0)+1;for(const h of party3300(g))if(heroHpRead3303(g,h)<=0)statusRules33627.markHeroDefeated(g,h)}
   if(enemyProof1074.fletchingSpent1061||enemyProof1074.goblinbaneOilSpent1061){
    result.changed=true;ensureResourceStore3310(r);r.resourceSeq3310++;
    r.latestState.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};
    g.resourceAuthority3310={...r.latestState.resourceAuthority3310};r.revision=Number(r.revision||0)+1;
   }
   if(enemyProof1074.whetstoneChanged1061){
    if(!enemyHeroChanged1074)r.heroSeq3303=Number(r.heroSeq3303||0)+1;
    r.latestState.heroAuthority3303={version:ROOM_HERO_VERSION_3303,seq:r.heroSeq3303};g.heroAuthority3303={...r.latestState.heroAuthority3303};
   }
   if(cmd.weaponAttack33621&&healingSummons33627.takeRocketBootsBonus(g,hero))result.changed=true;
   if(grand&&healingSummons33627.completeGrand(g,hero,grandId)){if(grand.discardUid){ensureResourceStore3310(r);r.resourceSeq3310++;r.latestState.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};g.resourceAuthority3310={...r.latestState.resourceAuthority3310};}t.pendingByHero[hero]=healingSummons33627.hasPending(g,hero)||!!r.explorePending3305?.[hero];t.seq++;applyTurnAuthorityToGame3300(r);result.changed=true;r.revision=Number(r.revision||0)+1;}
   const reward1058=partyResourceSources1058.combat(g,result.applied),killer1058=partyResourceSources1058.exposeKiller(g);C1058.evidenceGain(g,beforeEvidence1058,'combat');C1058.afterCombat(g,battleBefore1058);const completedBattle1058=battleBefore1058.length!==C1058.battleBefore(g).length;
   const attacked1058=!!cmd.weaponAttack33621&&result.applied.some(x=>x.hpBefore>x.hpAfter);
   const heavy1058=['EQ011','EQ016','EQ020','EQ023','EQ025','EQ054','EQ129','EQ130'].some(eq=>mechanics33621.equipped(g,hero,eq));
   const volcanic1058=(enemyProof1074.lavaAttacks||[]).map(attack=>C1058.volcanicAttack(g,attack.hero,attack.id,resourceDie1058));
   const hazard1058=volcanic1058.some(Boolean)||!C1058.volcanicVent(g,hero)&&attacked1058&&C1058.attack(g,hero,id,resourceDie1058,heavy1058);
   if(reward1058.granted||killer1058||completedBattle1058||hazard1058){result.changed=true;ensureResourceStore3310(r);r.resourceSeq3310++;r.latestState.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};g.resourceAuthority3310={...r.latestState.resourceAuthority3310};if(killer1058)ensureEnemyIds3301(g,r);}
   if(result.keyAward){ensureResourceStore3310(r);r.resourceSeq3310++;r.latestState.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};g.resourceAuthority3310={...r.latestState.resourceAuthority3310};if(!perfectFormResult)broadcastResources3310(r,rn,{reason:'quest-key-found',by:hero})}
   merchantTerrain33627.recordGuardDefeats(g,result.applied);
   const guardedMerchantOpened=merchantTerrain33627.completeGuardedOffer(g);
   if(guardedMerchantOpened){
    ensureResourceStore3310(r);r.resourceSeq3310++;
    r.latestState.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};
    g.resourceAuthority3310={...r.latestState.resourceAuthority3310};r.revision++;
   }
   if(cmd.weaponAttack33621&&(enemyMap3301(g).has(String(cmd.weaponAttack33621.enemyId||''))||result.applied.some(x=>x.hpBefore>x.hpAfter))){
    result.changed=true;
    const ms=mechanics33621.hero(g,hero);if(mechanics33621.equipped(g,hero,'EQ044'))ms.nightFirstEncounter=mechanics33621.encounter(g);
   }
   if(enemyProof1074.verifiedAttackers?.has(hero)&&mechanics33621.equipped(g,hero,'EQ025')){
    const damage=enemyProof1074.verifiedAttackDamage.find(hit=>hit.hero===hero&&hit.hp>0);
    const target=damage&&enemyMap3301(g).get(damage.enemyId)?.enemy;
    const outcome=mechanics33621.stunningBlow(g,hero,target,damage?.damage||0,{
     random:()=>crypto.randomInt(0,6)/6,
     apply(unit){
      const condition='Stunned',statusHarmful=statusRules33627.isHarmful(condition);
      let ctx=enemyWorld1074.context(g,unit,{statusHarmful});
      let permit=enemyWorld1074.A.statusApplication(ctx,ctx.enemy,condition);
      if(permit.needsRoll){
       ctx=enemyWorld1074.context(g,unit,{statusHarmful,randomRoll:crypto.randomInt(1,7)});
       permit=enemyWorld1074.A.statusApplication(ctx,ctx.enemy,condition);
      }
      enemyWorld1074.applyPlan(g,unit,permit);
      if(permit.allowed&&statusRules33627.application(unit,condition).allowed){
       if(!statusRules33627.has(unit,condition))(unit.conditions??=[]).push(condition);
       statusRules33627.recordApplication(unit,condition,{round:g.round});
      }
     }
    });
    if(outcome){
     const ledger=g.heavySwing1061??={};(ledger.stagger??={})[hero]={activation:enemyGrantActivation1074(g,hero),turn:mechanics33621.turn(g,hero)};
     (g.adventureLog??=[]).unshift(`Skullcrusher — Stunning Blow: ${target.name} rolls ${outcome.roll} on its Stagger Save.`);
     result.changed=true;
    }
   }
   let nightstalkerOffer=null;
   if(cmd.weaponAttack33621&&result.applied.some(x=>x.hpBefore>0&&x.hpAfter===0&&!proof.reprisalDefeats?.has(x.enemyId))&&mechanics33621.equipped(g,hero,'EQ044')){
    const eligible=eligibleExtraTurn33621(g,t,hero,'EQ044');
    if(!eligible.error&&enemyProof1074.furyResult?.offer)enemyProof1074.furyResult.offer.nightstalkerKey=eligible.key;
    else if(!eligible.error&&enemyProof1074.titanOffer)enemyProof1074.titanOffer.nightstalkerKey=eligible.key;
    else if(!eligible.error){
     nightstalkerOffer=probeGarrukExtraTurn1061(g,t,hero,'EQ044',eligible.key,crypto.randomUUID());
     if(!nightstalkerOffer){
      const extra=beginExtraTurn33621(r,hero,'EQ044');
      if(!extra.error){broadcastTurn3300(r,rn,{reason:'deaths-dance'});broadcastResources3310(r,rn)}
     }
    }
   }
   // Keep the attack's Encounter identity available to weapon/extra-turn triggers
   // until their resolution is complete, then close only its canonical metadata.
   const encounterClosed33627=encounterCompletion33627.closeDefeated(g,encounterBefore33627,{actor:hero,commandId:id,applied:result.applied});
   searchTravelGold1061.recordDefeats(g,result.applied);
   scoutPatrol1061.recordDefeats(g,result.applied);
   const gold1065=encounterGold1065.settle(g),signalAwards=goblinSignal1061.settle(g,drawSearchLoot3305);
   const strongboxKeyAward1061=q002Strongbox1061.award(g,strongboxBefore1061,hero,result.applied);
   const ordersAward1061=captainsOrders1061.settle(g);
   const journalAward=!hadJournalProof&&!!g.campaign?.[q004Journal1061.recordField];
   if(gold1065.granted){r.goldContext1067=searchTravelGold1061.goldContext(gold1065.searchAwards)||{source:'Encounter reward',hero,detail:'Combat completion'};debugEvent('ROOM_ENCOUNTER_GOLD_1065',{room:rn,hero,amount:gold1065.granted,gold:g.gold});}
   const beastAwards=settleBeastRewards1061(r,g);
   const cacheAwards=settleFirstVisitCaches1061(r,g),huntAward=owlbearHunt1061.settle(g);
   if(enemyProof1074.trophyHunterAwarded&&!gold1065.granted)r.goldContext1067={source:'Equipment',hero,detail:'Goblin Fang Talisman — Trophy Hunter'};
   if(enemyProof1074.trophyHunterAwarded||gold1065.granted||signalAwards.length||cacheAwards.length||beastAwards.length||strongboxKeyAward1061||huntAward||journalAward||ordersAward1061||rowanArrow?.cardPlayed||rowanArrow?.drawn||enemyProof1074.consecratingCardPlayed33627||enemyProof1074.shieldChargePlayed||enemyProof1074.twinBladesPlayed||enemyProof1074.duelistTempoPlayed){result.changed=true;ensureResourceStore3310(r);r.resourceSeq3310++;r.latestState.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};g.resourceAuthority3310={...r.latestState.resourceAuthority3310};r.revision=Number(r.revision||0)+1;}
   if(encounterClosed33627.closed){result.changed=true;r.revision=Number(r.revision||0)+1;debugEvent('ROOM_ENCOUNTER_CLOSED_33627',{room:rn,hero,token:encounterClosed33627.token,id:encounterClosed33627.id})}
   if(Number(r.resourceSeq3310||0)>combatResourceBefore1075.baseSeq&&enemyWorld1074.scope(g)===combatResourceBefore1075.scope)r.combatResourceRebase1075={...combatResourceBefore1075,afterSeq:Number(r.resourceSeq3310)};
   const beacon=result.changed&&locationQuest33627.releaseQ056BeaconVault(g,{pendingByHero:r.explorePending3305});
   const heart=result.changed&&locationQuest33627.releaseQ059LeviathanHeart(g,{pendingByHero:r.explorePending3305});
   if(beacon?.changed||heart?.changed){bumpExplore3305(r);r.revision=Number(r.revision||0)+1}
   const q060Changed=q060Before&&['q060Transformation','q060Surge','q060BossDefeated'].some(field=>!isDeepStrictEqual(q060Before[field],g.campaign.c56Quest?.flags?.[field]));
   const kingDefeated=!kingWasDefeated&&!!g[q012Banner1061.defeat];
   const chiefDefeated=chiefBefore&&!chiefBefore.defeat&&!!g[q004Journal1061.chiefField]?.defeat;
   const matronDefeated=!matronWasDefeated&&!!g.campaign?.c34Quest?.flags?.q039MatronDefeat;
   if(nightstalkerOffer)g[garrukStatusReaction1061.field]={...nightstalkerOffer,fingerprint:extraTurnStatusFingerprint1061(g,t)};
   const q072Changed=q072Before&&['q072Boss','q072Defeat','phase2Immediate'].some(field=>!isDeepStrictEqual(q072Before[field],g.campaign.c56Quest?.flags?.[field]));
   if(q060Changed||q072Changed||kingDefeated||matronDefeated||chiefDefeated){ensureEnemyIds3301(g,r);r.revision=Number(r.revision||0)+1}
   if(enemyProof1074.consecratedChanged33627||enemyProof1074.militiaSpearChanged||enemyProof1074.encounterPiercingChanged)r.revision=Number(r.revision||0)+1;
   rememberCombatCommand3301(r,id);
   if(enemyProof1074.entryLootChanged1061)bumpExplore3305(r);
   if(result.changed){
    r.combatSeq3301=Number(r.combatSeq3301||0)+1;
    if(!saveRoomState(rn,r.latestState)&&perfectFormBaseline){
     Object.assign(r,perfectFormBaseline);
     if(encounterPiercingCombat){rejectPerfectForm('The encounter Attack could not be saved. Try the same Attack.');return}
     if(enemyProof1074.militiaSpearChanged){rejectPerfectForm('Militia Spear Brace could not be saved. Try the same Attack.');return}
     if(kindledCombat){rejectPerfectForm('Kindled Focus could not be saved. Try the same Attack.');return}
     if(meteorCombat){rejectPerfectForm('Meteor Shard could not be saved. Try the same card.');return}
     if(channelCombat){rejectPerfectForm('Channel could not be saved. Try the same Attack.');return}
     if(holdLineCombat){rejectPerfectForm('Hold the Line departure could not be saved. Try the same move.');return}
     if(shieldChargeCombat){rejectPerfectForm('Shield Charge could not be saved. Try the same card.');return}
     if(enemyProof1074.twinBladesPlayed){rejectPerfectForm('Twin Blades could not be saved. Try the same card.');return}
     if(finaleTempoCombat){rejectPerfectForm('Perfect Finale could not be saved. Try the same Attack.');return}
     if(enemyProof1074.duelistTempoPlayed){rejectPerfectForm(`${enemyProof1074.duelistTempoPlayed} could not be saved. Try the same card.`);return}
     if(witnessOffer){rejectPerfectForm('The No Witnesses defeat could not be saved. Retry the same Attack.');return}
     if(reactorCombat){rejectPerfectForm('Overloaded Reactor could not be saved. Retry the same Attack.');return}
     if(sunhammerCombat){rejectPerfectForm('Sunhammer damage could not be saved. Retry the same action.');return}
     if(enemyProof1074.arcLightningChanged1061){
      const weapons=cmd.enemyEvents1074.map(event=>enemyWorld1074.secondaryLightningWeapon(g,event?.attack?.attackerId));
      const arcTarget=cmd.enemyEvents1074.some(event=>event?.attack?.arcLightningTarget1061!==undefined);
      const ability=weapons.includes('EQ018')?(arcTarget?'Chain Lightning':'Thunder Crash'):weapons.includes('EQ122')?'Static Focus':'Arc Lightning';
      rejectPerfectForm(`${ability} could not be saved. Try the same Attack.`);return;
     }
     if(ordersAward1061){rejectPerfectForm('The Lookout Captain defeat could not be saved. Try it again.');return}
     if(ambushRetreatLocked&&!preparedAmbush1061.blocked(g)){rejectPerfectForm('The Prepared Ambush defeat could not be saved. Try again.');return}
     if(localStrike){rejectPerfectForm(`${localStrike.cardName} could not be saved. Try it again.`);return}
     if(drivingAttack){rejectPerfectForm('Driving Assault could not be saved. Try it again.');return}
     if(consecratingAttack){rejectPerfectForm('The Consecrating Attack could not be saved. Try it again.');return}
     if(dragonStrike){rejectPerfectForm('The Dragon Strike could not be saved. Try it again.');return}
     if(skirmishShot){rejectPerfectForm('Skirmish Shot could not be saved. Try the same Attack.');return}
     if(hexFocus){rejectPerfectForm('Hex Focus could not be saved. Try the same Attack.');return}
     if(enemyProof1074.sunderingChanged){rejectPerfectForm('The Steel Battle Axe damage could not be saved. Try it again.');return}
     if(enemyProof1074.wargHunterChanged){rejectPerfectForm('The Warg-Hunter Crossbow Attack could not be saved. Try it again.');return}
     if(enemyProof1074.trophyHunterAwarded){rejectPerfectForm('The Trophy Hunter award could not be saved. Try it again.');return}
     if(enemyProof1074.arcaneMissile1061){rejectPerfectForm('Arcane Missile could not be saved. Try it again.');return}
     if(enemyProof1074.corpseExplosion){rejectPerfectForm('Corpse Explosion could not be saved. Try the same card.');return}
     if(recklessCombat){rejectPerfectForm('The Reckless Assault damage could not be saved. Try it again.');return}
     if(vampiricCombat){rejectPerfectForm('The Vampiric Longsword damage could not be saved. Try it again.');return}
     if(bloodletterCombat){rejectPerfectForm('The Bloodletter Axe damage could not be saved. Try it again.');return}
     if(heavyCrossbowCombat){rejectPerfectForm('The Heavy Crossbow Attack could not be saved. Try it again.');return}
     if(arcaneBallistaCombat){rejectPerfectForm('The Arcane Ballista Attack could not be saved. Try it again.');return}
     if(tidalCombat){rejectPerfectForm('The Trident damage could not be saved. Try it again.');return}
     if(journalAttack){rejectPerfectForm('The Goblin Scout’s defeat could not be saved. Try it again.');return}
     if(chiefAttack){rejectPerfectForm('The War Chief’s Attack result could not be saved. Try it again.');return}
     if(aldricGrantCombat){rejectPerfectForm(`${chargeCombat?'Heroic Charge':'Coordinated Strike'} could not be saved. Retry the same resolution.`);return;}
     if(rotCloudCombat){rejectPerfectForm('The Blightling’s defeat could not be saved. Try it again.');return;}
     rejectPerfectForm(explosiveBoltClaim?'The Explosive Bolt could not be saved. Try it again.':dragonfireClaim?'The Dragonfire Ember Attack could not be saved. Try it again.':mastersHuntClaim?'Master’s Hunt could not be saved. Try it again.':etchingClaim?'The etched Weapon Attack could not be saved. Try it again.':nightstalkerOffer?'The Nightstalker Attack could not be saved. Try it again.':livingArrowClaim?'The Living Arrow Attack could not be saved. Try it again.':rowanAttackClaim?'Rowan’s Quarry Attack could not be saved. Try it again.':deepQuiverClaim?'The Deep Quiver Attack could not be saved. Try it again.':enemyProof1074.goblinbaneOilSpent1061?'The Goblinbane Oil Attack could not be saved. Try it again.':enemyProof1074.fletchingSpent1061?'The Owlbear Fletching Attack could not be saved. Try it again.':activeHunt?'The Owlbear Hunt combat could not be saved. Try it again.':activeBeastEncounter||searchEncounterCombat?'The Encounter combat could not be saved. Try it again.':'The paid Perfect Form Attack could not be saved. Try it again.');return;
    }
   }
   if(hero==='Kael'&&result.changed&&kaelSequence1061.types(g,true).includes('Attack'))broadcastTurn3300(r,rn,{reason:'perfect-sequence-attack',by:hero});
   if(enemyProof1074.fletchingSpent1061||enemyProof1074.goblinbaneOilSpent1061)
    broadcastResources3310(r,rn,{reason:enemyProof1074.goblinbaneOilSpent1061?'goblinbane-oil-used':'owlbear-fletching-used',by:hero});
   if(enemyProof1074.corpseExplosion){
    broadcastTurn3300(r,rn,{reason:'corpse-explosion'});
    broadcastResources3310(r,rn,{reason:'corpse-explosion',by:hero});
    for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
   }
   if(localStrike||perfectFormResult||enemyProof1074.mastersHuntResult||enemyProof1074.timeStopSpent||enemyProof1074.vaelisCardsPlayed){
    const reason=localStrike?localStrike.cardId==='H001-003'?'defensive-slash':'pommel-strike':enemyProof1074.timeStopSpent?'time-stop-card':enemyProof1074.vaelisCardsPlayed?'vaelis-spell':enemyProof1074.mastersHuntResult?'masters-hunt-1061':'perfect-form-attack';
    broadcastTurn3300(r,rn,{reason});broadcastResources3310(r,rn,{reason,by:hero});
   }
   debugEvent('ROOM_COMBAT_COMMAND_3301',{room:rn,hero,id,round,combatSeq:r.combatSeq3301,changes:Array.isArray(cmd.changes)?cmd.changes.length:0,applied:result.applied});
   send(ws,{type:'COMBAT_COMMAND_ACK',room:rn,from:'SERVER',data:{id,combatSeq:r.combatSeq3301,combat:combatPublic3301(r),applied:result.applied,...(enemyProof1074.arcaneMissile1061?{arcaneMissile1061:enemyProof1074.arcaneMissile1061}:{}),...(perfectFormResult?{perfectFormAttack1061:perfectFormResult}:{}),...(cacheAwards.length?{firstVisitCaches1061:cacheAwards}:{}),...(divineResolve.length?{divineResolve}:{}),...(rowanArrow?{rowanArrow1061:rowanArrow}:{}),...(enemyProof1074.mastersHuntResult?{mastersHunt1061:enemyProof1074.mastersHuntResult}:{})}});
   if(result.changed)broadcastCombat3301(r,rn,{reason:'combat-command',by:hero,locationQuest33627:locationQuest33627.metadata(g)});
   if(guardedMerchantOpened){
    for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
    broadcastResources3310(r,rn,{reason:'merchant-guard-cleared',by:hero});
   }
   if(nightstalkerOffer)offerGarrukStatus1061(r,rn,ws,nightstalkerOffer);
   if(beacon?.changed||heart?.changed){
    for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
    broadcastExploration3305(r,rn,{reason:heart?.changed?'leviathan-heart-released':'beacon-vault-released',by:hero});
   }else if(enemyProof1074.entryLootChanged1061)broadcastExploration3305(r,rn,{reason:'placed-loot-entry',by:hero});
   if(drivingAttack)broadcastTurn3300(r,rn,{reason:'driving-assault-attack'});
   if(holdLinePending)broadcastTurn3300(r,rn,{reason:'hold-line-departure'});
   if(aldricGrantCombat||arcLightningChoices.length||holdLinePending||drivingAttack||localStrike||enemyProof1074.wargHunterChanged||enemyProof1074.militiaSpearChanged||enemyProof1074.concussiveChanged||enemyProof1074.titanOffer||enemyProof1074.furyResult||enemyProof1074.vaelisCardsPlayed&&runicReality1061(g)||enemyProof1074.arcaneMissile1061||enemyProof1074.timeStopSpent||q060Changed||q072Changed||kingDefeated||matronDefeated||chiefDefeated||divineResolve.length||rowanArrow||bloomChoice||enemyProof1074.stormwovenChanged1061||enemyProof1074.fletchingSpent1061||enemyProof1074.goblinbaneOilSpent1061||finaleTarget)for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
   else if(enemyProof1074.consecratedChanged33627)for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,statusOnly33627:true,data:r.latestState});
   if(aldricGrantCombat||enemyHeroChanged1074)broadcastHero3303(r,rn,{reason:chargeCombat?'heroic-charge':coordinatedCombat?'coordinated-strike':divineResolve.length?'divine-resolve':'enemy-retaliation',by:hero});
   else if(enemyProof1074.whetstoneChanged1061)broadcastHero3303(r,rn,{reason:'whetstone-used',by:hero});
   if(rowanArrow?.cardPlayed||rowanArrow?.drawn)broadcastResources3310(r,rn,{reason:'rowan-quarry-cards',by:hero});
   if(enemyProof1074.consecratingCardPlayed33627)broadcastResources3310(r,rn,{reason:'consecrating-attack',by:hero});
   if(enemyProof1074.shieldChargePlayed)broadcastResources3310(r,rn,{reason:'shield-charge-card',by:hero});
   if(enemyProof1074.twinBladesPlayed)broadcastResources3310(r,rn,{reason:'twin-blades-card',by:hero});
   if(enemyProof1074.duelistTempoPlayed)broadcastResources3310(r,rn,{reason:'duelist-tempo-card',by:hero});
   if(journalAward)broadcastResources3310(r,rn,{reason:'scout-journal',by:hero});
   if(witnessOffer){
    for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
    broadcastTurn3300(r,rn,{reason:'no-witnesses-after-defeat'});
   }
   if(enemyProof1074.titanOffer||enemyProof1074.furyResult?.offer)broadcastTurn3300(r,rn,{reason:enemyProof1074.furyResult?.offer?'relentless-fury-follow-up':'titan-unbound-follow-up'});
   if(divineChoice||bloomChoice||rowanChoice)broadcastTurn3300(r,rn,{reason:rowanChoice?'last-arrow-discard':bloomChoice?'living-arrow-bloom-choice':'divine-resolve-choice'});
   if(reward1058.granted||killer1058||completedBattle1058||hazard1058)broadcastResources3310(r,rn,{reason:'encounter-resource-victory',by:hero});
   if(killer1058){r.revision++;saveRoomState(rn,r.latestState);for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});}
   if(enemyProof1074.trophyHunterAwarded){
    for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
    broadcastResources3310(r,rn,{reason:'trophy-hunter',by:hero});
   }else if(gold1065.granted)broadcastResources3310(r,rn,{reason:'encounter-gold-1065',by:hero});
   if(ordersAward1061){
    broadcastResources3310(r,rn,{reason:'captains-orders-1061',by:hero});
    for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
   }
   if(signalAwards.length){
    for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
    broadcastResources3310(r,rn,{reason:'goblin-signal-flags',by:hero});
   }
   if(cacheAwards.length){
    for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
    broadcastResources3310(r,rn,{reason:'first-visit-cache',by:hero});
   }
   if(beastAwards.length){
    for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
    broadcastResources3310(r,rn,{reason:'beast-encounter',by:hero});
    if(beastAwards.some(award=>['EN007','EN021'].includes(award.cardId))){
     broadcastHero3303(r,rn,{reason:'hazard-encounter',by:hero});
     broadcastExploration3305(r,rn,{reason:'hazard-encounter',by:hero});
    }
   }
   if(huntAward){
    for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
    broadcastResources3310(r,rn,{reason:'owlbear-hunt',by:huntAward.hero});
   }
   if(strongboxKeyAward1061){
    for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
    broadcastResources3310(r,rn,{reason:'merchant-strongbox-key',by:hero});
   }
   if(grand){if(grand.discardUid)broadcastResources3310(r,rn,{reason:'mira-cycle'});broadcastTurn3300(r,rn,{reason:'mira-attack-complete'});for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState})}
   if(encounterClosed33627.closed||gold1065.granted)for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,encounterClosedOnly33627:true,data:r.latestState});
   announceEnemyActivation1074(r,rn,ws);maybeRequestRoundResolution3300(r,rn,'combat-command',hero);return;
  }

  if(m.type==='PARTY_LORE_COMMAND'){
   const cmd=m.data||{},id=String(cmd.id||''),hero=String(ws.role||''),t=ensureTurnAuthority3300(r);
   const reject=reason=>send(ws,{type:'PARTY_LORE_REJECTED',room:rn,from:'SERVER',data:{id,reason}});
   ensureResourceStore3310(r);ensureExploreStore3305(r);ensureHeroStore3303(r);
   if(cmd.use==='READ_AHEAD'&&woundedHunterInspectionPending1061(r)){
    reject('Finish the Wounded Hunter inspection before reordering the Encounter Deck.');return;
   }
   const result=partyResourceRoom1058.handle(r,cmd,{actor:hero,turn:t,downed:heroDefeated3300,stunned:(g,h)=>statusRules33627.has(statusRules33627.body(g,h),'Stunned'),otherPending:(g,h)=>healingSummons33627.hasPending(g,h),maxHealth:questTransition33626.maxHealth,shuffle:shuffleHeroCards33621,...resourceRollEnv1058()});
   if(result.error){reject(result.error);return}
   if(result.changed){
    const g=r.latestState.game;r.resourceSeq3310++;
    if(result.combatChanged){const signalAwards=goblinSignal1061.settle(g,drawSearchLoot3305);if(signalAwards.length)result.goblinSignalLoot1061=signalAwards;settleBeastRewards1061(r,g);const cacheAwards=settleFirstVisitCaches1061(r,g);if(cacheAwards.length)result.firstVisitCaches1061=cacheAwards;}
    r.latestState.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};g.resourceAuthority3310={...r.latestState.resourceAuthority3310};
    if(result.actionsSpent){t.actions[hero]=Math.max(0,Number(t.actions[hero]||0)-result.actionsSpent);setHeroActions3300(g,hero,t.actions[hero]);t.seq++;applyTurnAuthorityToGame3300(r);}
    if(result.combatChanged){ensureEnemyIds3301(g,r);r.combatSeq3301++;}
    if(result.exploration)bumpExplore3305(r);
    if(result.heroChanged){r.heroSeq3303++;r.latestState.heroAuthority3303={version:ROOM_HERO_VERSION_3303,seq:r.heroSeq3303};g.heroAuthority3303={...r.latestState.heroAuthority3303}}
    r.revision=(r.revision||0)+1;saveRoomState(rn,r.latestState);
    for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
    broadcastResources3310(r,rn,{reason:'party-resource',by:hero});
    if(result.exploration)broadcastExploration3305(r,rn,{reason:'party-resource',by:hero});
    if(result.heroChanged)broadcastHero3303(r,rn);
    if(result.actionsSpent)broadcastTurn3300(r,rn,{reason:'question-suspect'});
    if(result.combatChanged)broadcastCombat3301(r,rn,{reason:'party-resource-quest',by:hero});
   }
   send(ws,{type:'PARTY_LORE_ACK',room:rn,from:'SERVER',data:{id,...result}});if(result.changed)maybeRequestRoundResolution3300(r,rn,'resource-effect',hero);return;
  }
  if(m.type==='REQUEST_RESOURCE_STATE'){
   send(ws,{type:'RESOURCE_STATE',room:rn,from:'SERVER',data:resourcePublic3310(r)});return;
  }
  if(m.type==='RESOURCE_COMMAND'){
   const cmd=m.data||{},id=String(cmd.id||''),hero=String(cmd.hero||ws.role||''),round=Number(cmd.round),baseSeq=Number(cmd.baseSeq);
   ensureResourceStore3310(r);const g=gameFromRoom3300(r),t=ensureTurnAuthority3300(r);
   const reject=reason=>send(ws,{type:'RESOURCE_COMMAND_REJECTED',room:rn,from:'SERVER',data:{id,reason,resource:resourcePublic3310(r)}});
   if(!r.adventureStarted||!g){reject('Adventure is not active.');return}
   if(!id){reject('Missing resource command id.');return}
   if(r.processedResource3310.has(id)){send(ws,{type:'RESOURCE_COMMAND_ACK',room:rn,from:'SERVER',data:{id,duplicate:true,resource:resourcePublic3310(r)}});return}
   if(hero!==String(ws.role||'')||!party3300(g).includes(hero)){reject('A player may only originate resource changes from their own connected Hero.');return}
   const downtime33622Active=g.campaign?.downtime===true;
   if(heroDefeated3300(g,hero)&&!downtime33622Active){reject('Downed Heroes cannot use cards, Equipment, Consumables, or resource Actions.');return}
   if(t?.resolving){reject('Resource commands are locked while the room is resolving Enemy/World/End phases.');return}
   if(Number.isFinite(round)&&round!==Number(t?.round||g.round)){reject(`Round mismatch. Room is on Round ${t?.round||g.round}.`);return}
   if(!downtime33622Active&&statusRules33627.has(statusRules33627.body(g,hero),'Stunned')){reject('Stunned Heroes cannot perform Actions or Reactions.');return}
   const resourceReaction33621=t?.pendingByHero?.[hero]===true;
   if(t&&String(g.phase||'')==='Hero Phase'&&t.turnHero!==hero&&!resourceReaction33621&&!downtime33622Active){reject(t.turnHero?`It is ${t.turnHero}'s turn.`:"Start this Hero's turn before changing cards, inventory, or other Hero resources.");return}
   let proposedResources1075=cmd.resources,rebasedResources1075=null;
   if(!Number.isInteger(baseSeq)||baseSeq!==Number(r.resourceSeq3310||0)){
    const receipt=r.combatResourceRebase1075;
    if(!downtime33622Active&&combatResourceRebase1075.canRebase(receipt,{baseSeq,currentSeq:Number(r.resourceSeq3310||0),hero,scope:enemyWorld1074.scope(g),round:Number(g.round||1)}))rebasedResources1075=combatResourceRebase1075.reconcile(receipt.resources,resourceSnapshot3310(g),cmd.resources);
    if(!rebasedResources1075||rebasedResources1075.error){reject(`Resource state changed in the room. Expected sequence ${r.resourceSeq3310}.`);return}
    proposedResources1075=rebasedResources1075.resources;
   }
   const err=validateResources3310(g,proposedResources1075)||equipmentInstances1061.validateTransition(g,proposedResources1075,hero);if(err){reject(err);return}
   if(q002Strongbox1061.opensThroughResourceSync(g,proposedResources1075)){reject('Use the Merchant Strongbox action to spend its key.');return}
   if(rebasedResources1075?.noop){rememberResource3310(r,id);send(ws,{type:'RESOURCE_COMMAND_ACK',room:rn,from:'SERVER',data:{id,rebased:true,noop:true,resourceSeq:r.resourceSeq3310,resource:resourcePublic3310(r)}});return}
   let downtimePurchaseBaseline=null;
   if(downtime33622Active){
    const before=resourceSnapshot3310(g),plan=downtimeResources33622.inspect(g,cmd.resources,hero,before);
    if(plan.error){reject(plan.error);return}
    if(plan.stock){
     downtimePurchaseBaseline={...scoutRoomBaseline1061(r),processedResource3310:new Map(r.processedResource3310)};
     const equipmentDecks=clone3301(before.equipmentDecks);
     equipmentDecks[plan.stock.rarity].splice(plan.stock.index,1);
     proposedResources1075={...proposedResources1075,equipmentDecks};
    }
    downtimeResources33622.commit(g,cmd.resources,hero,before);
   }
   const wandClaim=cmd.wandSpell1061,spend=enemyStore1074(g).heroActionSpends?.[hero];
   const paid=spend?.activation===enemyGrantActivation1074(g,hero)?spend.wandSpellPaid1061?.[wandClaim?.cardUid]:undefined;
   const boundWandCast=wandClaim&&t?.turnHero===hero&&wandShadows1061.validTransition(g,hero,wandClaim,
    heroCardZones3310(g,hero),proposedResources1075.cards?.[hero],paid);
   const echoClaim=cmd.runicRealityEcho1061;
   const resourceEcho=echoClaim&&runicRealityEchoCard1061(g,hero,echoClaim);
   const requestedCards=proposedResources1075.cards?.Vaelis;
   if(echoClaim&&(!resourceEcho||resourceEcho.category==='Attack'||
      requestedCards?.hand?.some(card=>card.uid===resourceEcho.uid))){
    reject('Resolve the exact Master of Reality spell echo.');return;
   }
   if(requestedCards){
    const canonicalEchoes=heroCardZones3310(g,'Vaelis').hand.filter(card=>/^RUNICECHO-/.test(card.uid||''));
    proposedResources1075.cards.Vaelis=stripRunicRealityEchoes1061(requestedCards);
    proposedResources1075.cards.Vaelis.hand.push(...canonicalEchoes.filter(card=>card.uid!==resourceEcho?.uid));
   }
   const proposedCards=proposedResources1075.cards?.[hero];
   const timeStopClaim=cmd.runicTimeStop1061;
   const timeStopCard=timeStopClaim&&resolveRunicTimeStopCard1061(g,hero,timeStopClaim);
   if(timeStopClaim&&(!timeStopCard||timeStopCard.category==='Attack'||!runicResourceCastCard1061(g,hero,timeStopClaim,proposedCards))){
    reject('Resolve the exact additional Time Stop card before changing its card zones.');return;
   }
   const timeStopOffer=runicTimeStopOffer1061(g,hero);
   if(timeStopOffer&&!timeStopCard&&proposedCards?.hand&&
      heroCardZones3310(g,hero).hand.some(card=>runicTimeStopEligible1061(card)&&!proposedCards.hand.some(next=>next.uid===card.uid))){
    reject('Choose or decline the additional Time Stop card first.');return;
   }
   const runicEquipmentCasts=[
    recordRunicEquipmentCast1061(g,hero,cmd.runicWandCast1061,proposedCards,'EQ074'),
    recordRunicEquipmentCast1061(g,hero,cmd.runicApprenticeCast1061,proposedCards,'EQ061'),
   ].filter(Boolean);
   const apprenticeQuickCast=recordApprenticeQuickCast1061(g,hero,cmd.apprenticeQuickCast1061,proposedCards);
   const runicSpellweaver=recordRunicSpellweaver1061(g,hero,cmd.runicSpellweaver1061,proposedCards);
   const vaelisCast=runicVaelisResource1061(g,hero,cmd.runicVaelisSpell1061,proposedCards);
   const vaelisFree=hero==='Vaelis'&&timeStopCard;
   const zones=heroCardZones3310(g,hero),cards=proposedResources1075.cards?.[hero];
   const overload=g.reinforcedOverloadAttack1061;
   const overloadCard=cmd.reinforcedArcaneOverload1061===true&&hero==='Malachar'&&
    overload?.activation===enemyGrantActivation1074(g,hero)&&statusRules33627.arcaneOverloadCard1061(zones,cards);
   const shortDeckOvercharge=cmd.reinforcedOverchargedCasting1061===true&&hero==='Malachar'&&statusRules33627.shortDeckOverchargedCard1061(zones,cards);
   const reinforcedCard=cmd.reinforcedArcaneOverload1061===true?(overloadCard?.id===overload?.cardId?overloadCard:null):
    shortDeckOvercharge||statusRules33627.reinforcedDamageCard1061(hero,zones,cards);
   const boundReinforced=!!reinforcedCard&&reinforcedCard.uid===cmd.reinforcedDamageCardUid1061&&t?.turnHero===hero&&
    proposedResources1075.equipped?.[hero]?.Armor==='EQ083'&&statusRules33627.armorDefenseReady1061(g,hero,'EQ083');
   const armedVolatile=hero==='Malachar'&&t?.turnHero===hero&&
    statusRules33627.volatileMagicCard1061(heroCardZones3310(g,hero),proposedResources1075.cards?.[hero]);
   const equipmentBaseline=downtimePurchaseBaseline||(resourceEcho||vaelisCast||vaelisFree||timeStopCard||boundWandCast||boundReinforced||armedVolatile||runicEquipmentCasts.length||runicSpellweaver||apprenticeQuickCast)&&{...scoutRoomBaseline1061(r),processedResource3310:new Map(r.processedResource3310)};
   const priorVigor=party3300(g).filter(h=>mechanics33621.equipped(g,h,'EQ097'));
   const weaponIdentity=h=>JSON.stringify([g.equipped?.[h]?.Weapon,equipmentInstances1061.equippedAt(g,h,'Weapon')?.instanceId]);
   const sharpened=party3300(g).filter(h=>g[whetstone1061.field]?.[h]||statusRules33627.body(g,h)?.firstVisitWhetstone1063);
   const previousWeapons=new Map(sharpened.map(h=>[h,weaponIdentity(h)]));
   r.goldContext1067={hero,source:downtime33622Active?'Downtime resource transaction':'Hero resource transaction',detail:String(cmd.reason||'sync')};applyResources3310(g,proposedResources1075,hero);rememberResource3310(r,id);r.resourceSeq3310++;
   for(const cast of runicEquipmentCasts)(cast.store[cast.field]??={})[hero]=cast.claim;
   apprenticeWand1061.record(g,hero,apprenticeQuickCast);
   if(vaelisCast){
    if(vaelisCast.paid)delete vaelisCast.paid[vaelisCast.card.uid];
    recordRunicVaelisSpell1061(g,hero,vaelisCast.card,{parallel:vaelisCast.parallel});
    grantRunicEcho1061(g,hero,vaelisCast.card);
   }
   if(vaelisFree){recordRunicVaelisSpell1061(g,hero,vaelisFree);grantRunicEcho1061(g,hero,vaelisFree)}
   if(resourceEcho)useRunicRealityEcho1061(g,hero,resourceEcho);
   for(const cast of runicEquipmentCasts){
    const played=proposedCards?.discard?.find(card=>card.uid===cast.claim.cardUid);
    if(played?.uid!==vaelisCast?.card.uid){
     recordRunicVaelisSpell1061(g,hero,played);
     grantRunicEcho1061(g,hero,played);
    }
   }
   if(runicSpellweaver)runicSpellweaver.store.runicSpellweaver1061=runicSpellweaver.claim;
   const shadowStep=boundWandCast&&wandShadows1061.arm(g,hero,wandClaim,id);
   if(boundReinforced){
    statusRules33627.damageArmor1061(g,hero,1);
    if(overloadCard)delete g.reinforcedOverloadAttack1061;
   }
   if(armedVolatile)g.reinforcedVolatile1061={activation:enemyGrantActivation1074(g,hero),cardUid:armedVolatile.uid};
   const settledWandPayment=!!paid&&!!wandClaim?.cardUid;
   if(settledWandPayment)delete spend.wandSpellPaid1061[wandClaim.cardUid];
   if(timeStopCard){delete g.runicTimeStopOffer1061;runicTimeStopLog1061(g,`Time Stop: ${timeStopCard.name} was played without spending an Action.`);r.revision++}
   if(timeStopCard||shadowStep||settledWandPayment){
    const unit=mechanics33621.hero(g,hero);
    t.pendingByHero[hero]=!!shadowStep||!!unit.combatPending||!!unit.rapidPendingId||
     !!r.explorePending3305?.[hero]||healingSummons33627.hasPending(g,hero);
    t.seq++;applyTurnAuthorityToGame3300(r);
   }
   let whetstoneChanged1061=false;
   for(const [h,weapon] of previousWeapons)if(weapon!==weaponIdentity(h)&&whetstone1061.expire(g,h))whetstoneChanged1061=true;
   let vigorHealthChanged=false;
   for(const h of priorVigor){
    if(mechanics33621.equipped(g,h,'EQ097'))continue;
    const maximum=statusRules33627.maxHp(g,h);
    if(heroHpRead3303(g,h)>maximum){heroHpWrite3303(g,h,maximum);vigorHealthChanged=true;}
   }
   if(vigorHealthChanged||whetstoneChanged1061){
    ensureHeroStore3303(r);r.heroSeq3303++;
    r.latestState.heroAuthority3303={version:ROOM_HERO_VERSION_3303,seq:r.heroSeq3303};
    g.heroAuthority3303={...r.latestState.heroAuthority3303};
   }
   r.latestState.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};if(r.latestState.game)r.latestState.game.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};
   const echoChanged=!!resourceEcho||!!runicReality1061(g)&&(!!vaelisFree||!!vaelisCast||runicEquipmentCasts.length>0);
   if(echoChanged&&!timeStopCard)r.revision++;
   if(!saveRoomState(rn,r.latestState)&&equipmentBaseline){
    Object.assign(r,equipmentBaseline);
    reject(downtimePurchaseBaseline?'The Settlement Shop purchase could not be saved. Retry the same purchase.':
     'The card and its Equipment effect could not be saved.');return;
   }
   debugEvent('ROOM_RESOURCE_COMMAND_3310',{room:rn,hero,id,round,resourceSeq:r.resourceSeq3310,reason:String(cmd.reason||'sync')});
   send(ws,{type:'RESOURCE_COMMAND_ACK',room:rn,from:'SERVER',data:{id,resourceSeq:r.resourceSeq3310,resource:resourcePublic3310(r)}});broadcastResources3310(r,rn,{reason:'resource-command',by:hero});
   if(vigorHealthChanged||whetstoneChanged1061)broadcastHero3303(r,rn,{reason:vigorHealthChanged?'vigor-unequipped':'whetstone-weapon-removed',by:hero});
   if(shadowStep)broadcastHero3303(r,rn,{reason:'shadow-step',by:hero});
   if(boundReinforced)for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,statusOnly33627:true,data:r.latestState});
   if(vaelisCast||vaelisFree||runicEquipmentCasts.length||apprenticeQuickCast)
    broadcastCombat3301(r,rn,{reason:apprenticeQuickCast?'apprentice-quick-cast':'vaelis-spell',by:hero});
   if(echoChanged&&!timeStopCard)for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
   if(timeStopCard){
    for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
    broadcastTurn3300(r,rn,{reason:'time-stop-card'});
    maybeRequestRoundResolution3300(r,rn,'time-stop-card',hero);
   }else if(shadowStep||settledWandPayment)broadcastTurn3300(r,rn,{reason:'shadow-step'});
   if(settledWandPayment&&!shadowStep||resourceEcho)maybeRequestRoundResolution3300(r,rn,'spell-cast',hero);
   return;
  }
  if(m.type==='REQUEST_PHASE_STATE'){send(ws,{type:'PHASE_STATE',room:rn,from:'SERVER',data:phasePublic3311(r)});return}
  if(['EXPLORATION_STATE','EXPLORATION_COMMAND_ACK','EXPLORATION_COMMAND_REJECTED'].includes(m.type))return;
  if(m.type==='REQUEST_EXPLORATION_STATE'){
   send(ws,{type:'EXPLORATION_STATE',room:rn,from:'SERVER',data:explorationPublic3305(r)});return;
  }
  if(m.type==='EXPLORATION_COMMAND'){
   const cmd=m.data||{},id=String(cmd.id||''),op=String(cmd.op||''),hero=String(cmd.hero||ws.role||''),round=Number(cmd.round);
   ensureExploreStore3305(r);const g=gameFromRoom3300(r),t=ensureTurnAuthority3300(r);
   const scoutOffer=op==='EXPLORE_DRAW'&&(cmd.scoutKitKey1061!==undefined||cmd.scoutKitLegacy1061===true);
   const scoutPick=op==='EXPLORE_SCOUT_PICK_1061',scoutCancel=op==='EXPLORE_SCOUT_CANCEL_1061',scoutDraw=scoutOffer||scoutPick;
   const pending=r.explorePending3305?.[hero],scoutPending=scoutKit1061.owned(pending);
   const mapStart=op==='EXPLORE_MAP_START_1061',mapOrder=op==='EXPLORE_MAP_ORDER_1061',mapPending=trackingMap1061.owned(pending);
   const mapTransaction=mapStart||mapOrder||mapPending;
   const crossingFollowUp=cmd.source==='Flooded Crossing Follow-up'&&op==='ENCOUNTER_DRAW';
   const crossingFollowUpOwned=pending?.source==='Flooded Crossing Follow-up'&&['ENCOUNTER_RESOLVE','ENCOUNTER_KEEP','ENCOUNTER_REROLL'].includes(op);
   const fvEntry1063=(g?.healingEntries33627?.[hero]?.firstVisit1063===true&&['FIRST_VISIT','ENCOUNTER_DRAW'].includes(op))||(r.explorePending3305?.[hero]?.firstVisit1063===true&&['ENCOUNTER_RESOLVE','ENCOUNTER_KEEP','ENCOUNTER_REROLL'].includes(op));
   const tomeChoice=op==='TOME_CHOOSE_1061';
   const undertowContinue=op==='UNDERTOW_CONTINUE_1070',undertow=encounterEffects1070.undertow(g);
   const revealTile33627=g?.tiles?.[String(cmd.tileKey||'')],revealReceipt33627=op==='REVEAL_RESOLVE'&&revealTile33627?.revealingHero33627===hero&&Number(revealTile33627.revealedRound33627)===round;
   const reject=reason=>send(ws,{type:'EXPLORATION_COMMAND_REJECTED',room:rn,from:'SERVER',revision:r.revision,data:{id,op,reason,exploration:explorationPublic3305(r),...(cmd.blightOutcome?{state:r.latestState,resource:resourcePublic3310(r),heroState:heroPublic3303(r)}:{})}});
   if(!r.adventureStarted||!g){reject('Adventure is not active.');return}
   if(!id){reject('Missing exploration command id.');return}
   if(op===scoutCompass1061.op){
    if(!ws.rejoinToken3321||hero!==ws.role||!party3300(g).includes(hero)||t?.resolving||round!==Number(t?.round)||g.phase!=='Hero Phase'){
     reject('Only the wearer can resolve Pathfinder for this room and round.');return;
    }
    const before=scoutRoomBaseline1061(r);
    const result=scoutCompass1061.resolve(g,hero,cmd,{blocked:pathfinderBlocked1061(r,g,hero),claim:hashRejoin3321(ws.rejoinToken3321)});
    if(result.error){reject(result.error);return;}
    bumpExplore3305(r);
    if(!saveRoomState(rn,r.latestState)){Object.assign(r,before);reject('The Scout’s Compass choice could not be saved. Retry the choice.');return;}
    send(ws,{type:'EXPLORATION_COMMAND_ACK',room:rn,from:'SERVER',data:{id,op,result,exploration:explorationPublic3305(r),turn:turnPublic3300(r)}});
    broadcastExploration3305(r,rn,{reason:'scout-compass',by:hero});
    if(result.choice!=='peek')setTimeout(()=>maybeRequestRoundResolution3300(r,rn,'pathfinder-choice'),0);
    return;
   }
   const hiddenTrailOrder=op==='ENCOUNTER_RESOLVE'&&pending?.card?.id==='EN028'&&pending.severity>=3&&pending.severity<=6;
   if((hiddenTrailOrder||['EXPLORE_REORDER_ENCOUNTER','SCOUT_PATROL_TOP_CARD_1061',scoutCompass1061.op].includes(op))&&
      woundedHunterInspectionPending1061(r)){
    reject('Finish the Wounded Hunter inspection before changing the Encounter Deck.');return;
   }
   if(scoutCompass1061.deckPending(g)&&['ENCOUNTER_DRAW','EXPLORE_REORDER_ENCOUNTER','SCOUT_PATROL_TOP_CARD_1061'].includes(op)){
    reject('Finish the Scout’s Compass choice before changing the Encounter Deck.');return;
   }
   if(op==='EXPLORE_REORDER_ENCOUNTER'&&scoutPatrol1061.watchtowerPending(g)){
    reject('Finish the Watchtower Patrol Encounter Deck choice before reordering.');return;
   }
   if(garrukRampage1061.current(g,ws.role)&&!fvEntry1063&&!crossingFollowUp&&!crossingFollowUpOwned){reject('Resolve the current Rampage Attack before exploring or searching.');return}
   if(drivingAssault1061.current(g,hero)&&!fvEntry1063&&!crossingFollowUp&&!crossingFollowUpOwned&&['EXPLORE_DRAW','SEARCH_DRAW'].includes(op)){reject('Finish Driving Assault before exploring or searching.');return}
   if(undertow?.actor===hero&&!undertowContinue&&
      !['FIRST_VISIT','ENCOUNTER_DRAW','ENCOUNTER_RESOLVE','ENCOUNTER_KEEP','ENCOUNTER_REROLL'].includes(op)){reject('Finish the current Undertow first.');return}
   const scoutPrior=r.exploreScoutReceipts1061.find(receipt=>receipt.id===id);
   if(scoutPrior){
    if(hero!==ws.role||scoutPrior.hero!==hero||scoutPrior.op!==op||scoutPrior[scoutKit1061.claimKey]!==hashRejoin3321(ws.rejoinToken3321)){reject('That Scout’s Kit command belongs to a different choice.');return;}
    send(ws,{type:'EXPLORATION_COMMAND_ACK',room:rn,from:'SERVER',data:{id,op,duplicate:true,exploration:explorationPublic3305(r),turn:turnPublic3300(r)}});return;
   }
   if(op!==C1058.enemyScoutsOp&&r.processedExplore3305.has(id)){send(ws,{type:'EXPLORATION_COMMAND_ACK',room:rn,from:'SERVER',data:{id,op,duplicate:true,exploration:explorationPublic3305(r)}});return}
   if(enemyWorld1074.q058NeedsChoice(g)&&(mapStart||scoutPick||['EXPLORE_DRAW','EXPLORE_DIRECT_PLACE','SEARCH_DRAW'].includes(op))){
    reject('Choose three Ashenport Sites before exploring or searching.');return;
   }
   if(hero!==String(ws.role||'')||!party3300(g).includes(hero)){reject('A player may only resolve exploration prompts for their own Hero.');return}
   if(!revealReceipt33627&&Number.isFinite(round)&&t&&round!==Number(t.round)){reject(`Round mismatch. Room is on Round ${t.round}.`);return}
   if(!revealReceipt33627&&(t?.resolving||String(g.phase||'')!=='Hero Phase')){reject('Exploration/Search/Encounter commands are only accepted during Hero Phase.');return}
   if(runicTimeStopOffer1061(g,hero)&&['EXPLORE_DRAW','EXPLORE_DIRECT_PLACE','SEARCH_DRAW'].includes(op)){reject('Choose or decline the additional Time Stop card before Exploring or Searching.');return}
   if(op===C1058.enemyScoutsOp){
    if(!ws.rejoinToken3321||pending?.kind!=='encounter'||pending.hero!==hero||
       pending.round!==Number(g.round||1)||pending.encounterSerial33621!==cmd.encounterSerial33621||
       pending.truePaths33621?.chosen===null){
     reject('Choose the current Enemy Scouts reward as the searching Hero.');return;
    }
    const before=scoutRoomBaseline1061(r);
    const result=C1058.chooseEnemyScouts(g,pending,hero,cmd.recipient,id,()=>crypto.randomInt(0,0x100000000)/0x100000000);
    if(result.error){reject(result.error);return;}
    if(!result.duplicate){
     if(result.drawn){
      ensureResourceStore3310(r);ensureHeroStore3303(r);r.resourceSeq3310++;r.heroSeq3303++;
      r.latestState.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};
      g.resourceAuthority3310={...r.latestState.resourceAuthority3310};
     }
     bumpExplore3305(r);r.revision++;
     if(!saveRoomState(rn,r.latestState)){
      Object.assign(r,before);reject('The Enemy Scouts choice could not be saved. Try again.');return;
     }
    }
    send(ws,{type:'EXPLORATION_COMMAND_ACK',room:rn,from:'SERVER',revision:r.revision,data:{id,op,result,
     duplicate:!!result.duplicate,exploration:explorationPublic3305(r),turn:turnPublic3300(r),
     ...(result.drawn?{heroState:heroPublic3303(r),resource:resourcePublic3310(r)}:{})}});
    if(!result.duplicate){
     if(result.drawn){broadcastHero3303(r,rn,{reason:'enemy-scouts'});broadcastResources3310(r,rn,{reason:'enemy-scouts'});}
     broadcastExploration3305(r,rn,{reason:'enemy-scouts',by:hero});
    }
    return;
   }
   if(op==='SCOUT_PATROL_TOP_CARD_1061'){
    const before=scoutRoomBaseline1061(r);
    const result=scoutPatrol1061.choose(g,hero,cmd);
    if(result.error){reject(result.error);return;}
    const awards=searchTravelGold1061.settle(g);
    const searchGoldContext=searchTravelGold1061.goldContext(awards);
    if(searchGoldContext)r.goldContext1067=searchGoldContext;
    const cacheAwards=settleFirstVisitCaches1061(r,g);
    if(awards.length||cacheAwards.length){
     ensureResourceStore3310(r);r.resourceSeq3310++;
     r.latestState.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};
     g.resourceAuthority3310={...r.latestState.resourceAuthority3310};
    }
    rememberExploreCommand3305(r,id);bumpExplore3305(r);r.revision++;
    if(!saveRoomState(rn,r.latestState)){
     Object.assign(r,before);reject(result.watchtowerOrder?'The Watchtower Patrol choice could not be saved.':'The Scout Patrol choice could not be saved.');return;
    }
    send(ws,{type:'EXPLORATION_COMMAND_ACK',room:rn,from:'SERVER',revision:r.revision,data:{id,op,result,state:r.latestState,
     exploration:explorationPublic3305(r),resource:resourcePublic3310(r)}});
    for(const peer of r.clients)if(peer!==ws)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
    if(awards.length||cacheAwards.length)broadcastResources3310(r,rn,{reason:'scout-patrol-reward'});
    if(result.watchtowerOrder)maybeRequestRoundResolution3300(r,rn,'watchtower-patrol-choice');
    return;
   }
   if(op==='HAZARD_OWNER_CHOICE_1070'){
    const actor=String(cmd.encounterActor||''),asked=r.explorePending3305[actor];
    const before=scoutRoomBaseline1061(r);
    if(!ws.rejoinToken3321||asked?.round!==round||asked.encounterSerial33621!==cmd.encounterSerial33621||
       !encounterEffects1070.recordHazardOwnerChoice(g,asked,hero,cmd.choice)){
     reject('This Hero does not have that choice in the current Encounter.');return;
    }
    rememberExploreCommand3305(r,id);bumpExplore3305(r);
    if(!saveRoomState(rn,r.latestState)){Object.assign(r,before);reject('The Hazard choice could not be saved.');return;}
    send(ws,{type:'EXPLORATION_COMMAND_ACK',room:rn,from:'SERVER',data:{id,op,exploration:explorationPublic3305(r)}});
    broadcastExploration3305(r,rn,{reason:'hazard-owner-choice',by:hero});return;
   }
   const headstoneSearchResolution=op==='SEARCH_RESOLVE'&&pending?.kind==='search'&&pending.source==='Weathered Headstone';
   if(!revealReceipt33627&&!fvEntry1063&&!tomeChoice&&!crossingFollowUp&&!crossingFollowUpOwned&&!headstoneSearchResolution&&t?.turnHero!==hero){reject(t?.turnHero?`It is ${t.turnHero}'s turn.`:"Start this Hero's turn before Exploring, Searching, or resolving a Hero-phase exploration action.");return}
   if(!revealReceipt33627&&!(undertowContinue&&undertow?.actor===hero)&&heroDefeated3300(g,hero)){if(t){t.actions[hero]=0;setHeroActions3300(g,hero,0)}reject('Downed Heroes cannot Explore, Search, or resolve Hero-phase exploration actions.');return}
   if(scoutPending&&(pending.kind===scoutKit1061.kind?!scoutPick&&!scoutCancel:!['EXPLORE_PLACE','EXPLORE_REPLACE'].includes(op))){reject('Finish your Scout’s Kit choice and placement first.');return;}
   if(mapPending&&(pending.kind===trackingMap1061.kind?!mapOrder:!['EXPLORE_PLACE','EXPLORE_REPLACE'].includes(op))){reject('Finish your Scout Tracking Map choice and placement first.');return;}
   if(t?.passed?.[hero]&&(mapStart||scoutPick||['EXPLORE_DRAW','SEARCH_DRAW'].includes(op))){reject('A Hero who has Passed cannot take another Hero Phase Action this round.');return}
   if(C1058.pending(g)&&(mapStart||scoutPick||['EXPLORE_DRAW','EXPLORE_PLACE','EXPLORE_DIRECT_PLACE','SEARCH_DRAW','ENCOUNTER_RESOLVE'].includes(op))){reject('Resolve the hazard or Quest die first.');return}
   if(firstVisit1061.blocking(g,hero)&&(mapStart||scoutPick||['EXPLORE_DRAW','SEARCH_DRAW'].includes(op))){reject('Complete your pending First Visit selection.');return}
   if(firstVisit1061.oakOffers(g,hero).length&&op==='ENCOUNTER_RESOLVE'){reject('Resolve the pending Ancient Oak entry effect first.');return}
   if(!tomeChoice&&explorationRelics1061.offer(g,hero)&&(mapStart||['EXPLORE_DRAW','EXPLORE_DIRECT_PLACE','SEARCH_DRAW','EXPLORE_REORDER_POOL'].includes(op))){reject('Finish or skip the Tome of Forgotten Lore offer first.');return;}
   const costsAction33010=mapStart||scoutPick||op==='EXPLORE_DRAW'&&!scoutOffer||(op==='SEARCH_DRAW'&&cmd.free!==true);
   if(healingSummons33627.hasPending(g,hero)&&(mapStart||scoutPick||['EXPLORE_DRAW','EXPLORE_DIRECT_PLACE','SEARCH_DRAW'].includes(op))){reject('Resolve the card movement First Visit before another Exploration Action.');return}
   if(healingSummons33627.passiveChoices(g,hero).length&&['FIRST_VISIT','ENCOUNTER_DRAW'].includes(op)){reject('Resolve the card passive choices before this Location First Visit.');return}
   if(costsAction33010&&Number(t?.actions?.[hero]||0)<1){reject('No Actions remain for this Hero.');return}
   const pendingBefore33010=clone3301(r.explorePending3305?.[hero]||null);
   const scoutTransaction=mapTransaction||scoutDraw||scoutCancel||scoutPending;
   const signalSearch=pending?.kind==='search'&&exploreCardKey3305(pending.card)===goblinSignal1061.searchCardId;
   const signalEncounter=op==='ENCOUNTER_RESOLVE'&&!!pending?.[goblinSignal1061.pendingKey];
   if(signalEncounter&&(!goblinSignal1061.matches(g,pending,hero)||cmd.encounterSerial33621!==pending.encounterSerial33621)){
    reject('Resolve the current Goblin Signal Flags Encounter.');return;
   }
   const claim=scoutTransaction&&ws.rejoinToken3321?hashRejoin3321(ws.rejoinToken3321):null;
   if(scoutTransaction&&(id.length>200||!claim||pending?.[scoutKit1061.claimKey]&&pending[scoutKit1061.claimKey]!==claim)){reject(mapTransaction?'Reconnect as the owner of this Scout Tracking Map choice.':'Reconnect as the owner of this Scout’s Kit choice.');return;}
   if((mapStart||scoutDraw)&&(resourceRollPending1058(g)||g.mechanics33621?.heroes?.[hero]?.rapidPendingId||g.mechanics33621?.heroes?.[hero]?.combatPending)){reject(mapTransaction?'Resolve the current effect before using Scout Tracking Map.':'Resolve the current effect before using Scout’s Kit.');return;}
   const signalTransaction=signalSearch&&op==='SEARCH_RESOLVE'||signalEncounter;
   const ambushSearchTransaction=op==='SEARCH_RESOLVE'&&pending?.kind==='search'&&exploreCardKey3305(pending.card)==='SD062';
   const warPartySearchTransaction=op==='SEARCH_RESOLVE'&&pending?.kind==='search'&&exploreCardKey3305(pending.card)==='SD072';
   const poisonousSporesTransaction=op==='SEARCH_RESOLVE'&&pending?.kind==='search'&&
    exploreCardKey3305(pending.card)==='SD048'&&(g.campaign?.currentQuest==='Q039'||getHeroActions3300(g,hero)===0)||
    g.campaign?.currentQuest==='Q039'&&op==='ENCOUNTER_RESOLVE'&&pending?.kind==='encounter'&&exploreCardKey3305(pending.card)==='EN061';
   const travelRewardLink=op==='ENCOUNTER_RESOLVE'&&searchTravelGold1061.linked(g,pending);
   const wagonFollowUp=op==='ENCOUNTER_RESOLVE'&&searchTravelGold1061.wagonFollowUp(pending)&&
    !searchTravelGold1061.wagonFirstVisitCache(g,pending);
   const searchTravelGoldTransaction=travelRewardLink||wagonFollowUp;
   if(searchTravelGoldTransaction&&cmd.encounterSerial33621!==pending.encounterSerial33621){
    reject(wagonFollowUp||travelRewardLink.wagonWreck?'Resolve the current Supply Wagon Wreck Encounter.':'Resolve the current Search Encounter.');return;
   }
   const cacheResolve=op==='ENCOUNTER_RESOLVE'&&firstVisitCache1061.identify(g,pending);
   if(cacheResolve&&cmd.encounterSerial33621!==pending.encounterSerial33621){reject('Resolve the current First Visit Encounter.');return;}
   const cacheDraw=op==='ENCOUNTER_DRAW'&&cmd.source==='First Visit'&&firstVisitCache1061.isCache(g.tiles?.[cmd.origin?.firstVisitTileKey||`${cmd.origin?.x},${cmd.origin?.y}`]);
   const cacheTransaction=cacheResolve||cacheDraw;
   const ledgerQuest=g.campaign?.currentQuest;
   const ledgerTransaction=ledgerQuest==='Q017'&&op==='SEARCH_RESOLVE'&&g.tiles?.[pending?.tileKey]?.id==='L075'||
    ((ledgerQuest==='Q017'||ledgerQuest==='Q021'&&pending?.tile?.id==='L086')&&op==='EXPLORE_PLACE')||
    (['Q017','Q021'].includes(ledgerQuest)&&op==='EXPLORE_DIRECT_PLACE');
   const debrisTransaction=op==='SEARCH_DRAW'&&scatteredDebris1061.applies(g.tiles?.[cmd.tileKey],cmd.consumeSearch)||
    (op==='SEARCH_RESOLVE'||op==='SEARCH_CANCEL')&&!!pending?.scatteredDebris1061;
   const searchRewardTransaction=op==='SEARCH_RESOLVE'&&pending?.kind==='search'&&(
    encounterDeck33624.suppressedSearchTravel(g,exploreCardKey3305(pending.card))||
    ['SD004',searchShortcut1061.cardId,'SD045','SD076','SD080','SD081','SD095','SD098'].includes(exploreCardKey3305(pending.card))||cmd.canonicalHiddenCache1061===true&&exploreCardKey3305(pending.card)==='SD001'||
    searchPackCache1061.handles(exploreCardKey3305(pending.card))||searchGoldRewards1061.handles(exploreCardKey3305(pending.card))||Object.hasOwn(directTravelSearchModifier,exploreCardKey3305(pending.card))||
    cmd.canonicalSearchStats1061===true&&roomSearchStats1061.has(exploreCardKey3305(pending.card))&&getHeroActions3300(g,hero)===0||
    oneDamageSearch1061.has(exploreCardKey3305(pending.card))&&party3300(g).some(h=>statusRules33627.armorDefenseReady1061(g,h,'EQ083'))||
    locationQuest33627.q002ManifestAvailable(g,g.tiles?.[pending.tileKey]));
   const hoardTransaction=op==='ENCOUNTER_RESOLVE'&&encounterEffects1070.dragonHoardEncounterReady(g,pending);
   const beastTransaction=op==='ENCOUNTER_RESOLVE'&&encounterEffects1070.beastEncounter(pending?.card?.id);
   const compassTransaction=op==='EXPLORE_REPLACE'&&cmd.discardOld===true;
   const relicPlacement=['EXPLORE_PLACE','EXPLORE_DIRECT_PLACE'].includes(op)&&party3300(g).some(h=>explorationRelics1061.owns(g,h,'LT138')||explorationRelics1061.owns(g,h,'LT145'));
   const q004Placement=q004Journal1061.active(g)&&['EXPLORE_PLACE','EXPLORE_DIRECT_PLACE'].includes(op);
   const sacredForgePlacement=['EXPLORE_PLACE','EXPLORE_DIRECT_PLACE'].includes(op)&&cmd.tileId==='L107';
   const lookoutPlacement=['EXPLORE_PLACE','EXPLORE_DIRECT_PLACE'].includes(op)&&cmd.tileId==='L006'&&captainsOrders1061.active(g);
   const lavaPlacement=['EXPLORE_PLACE','EXPLORE_DIRECT_PLACE'].includes(op)&&cmd.tileId==='L033';
   const oakTransaction=op==='ANCIENT_WISDOM_1061'||(['EXPLORE_PLACE','EXPLORE_DIRECT_PLACE'].includes(op)&&cmd.tileId==='L045');
   const arrowsResolve=op==='ENCOUNTER_RESOLVE'&&encounterEffects1070.arrowsOfDead(pending?.card?.id);
   const explicitEncounterResolve=arrowsResolve||op==='ENCOUNTER_RESOLVE'&&
    (['EN020','EN023','EN027','EN056'].includes(pending?.card?.id)||pending?.card?.id==='EN019'&&encounterEffects1070.supports(pending)||
     encounterEffects1070.protectedHazard(pending?.card?.id)||merchantTerrain33627.regionalTerrainEncounter(pending?.card?.id));
   const tracksEncounter=card=>['EN015','EN019','EN020','EN022','EN023','EN027','EN056'].includes(card?.id)||encounterEffects1070.regionalHazardCard(card?.id)||
    encounterEffects1070.protectedHazard(card?.id)||encounterEffects1070.arrowsOfDead(card?.id)||merchantTerrain33627.regionalTerrainEncounter(card?.id);
   const drawLocation=op==='ENCOUNTER_DRAW'&&g.tiles?.[
    encounterDrawTileKey3305(cmd.source,cmd.origin,locationQuest33627.pos(g,hero))];
   const drawIndex=op==='ENCOUNTER_DRAW'?merchantTerrain33627.eligibleEncounterIndex(g.encDeck,drawLocation):-1;
   const nextEncounter=g.encDeck?.[drawIndex];
   const patrolSkipped=op==='ENCOUNTER_DRAW'&&g.encDeck?.slice(0,drawIndex<0?g.encDeck.length:drawIndex).some(card=>['EN015','EN019','EN022','EN023','EN027'].includes(card.id));
   const suppressedFirstVisit=(op==='FIRST_VISIT'||op==='ENCOUNTER_DRAW'&&cmd.source==='First Visit')&&encounterDeck33624.suppressesOrdinaryTravel(g,'First Visit');
   const explicitEncounterDraw=op==='ENCOUNTER_DRAW'&&(patrolSkipped||(nextEncounter?tracksEncounter(nextEncounter):g.encDiscard?.some(tracksEncounter)));
   if(explicitEncounterResolve&&cmd.encounterSerial33621!==pending.encounterSerial33621){reject('Resolve the current '+pending.card.name+' Encounter.');return;}
   if(arrowsResolve&&cmd.spawnedEnemies?.length){reject('Reload the latest rules to resolve the printed Arrows of the Dead Enemies.');return;}
   const riteTransaction=op==='ENCOUNTER_RESOLVE'&&pending?.card?.id==='EN068';
   const quietRoadTransaction=op==='ENCOUNTER_RESOLVE'&&pending?.card?.id==='EN030'||op==='ENCOUNTER_DRAW'&&quietRoadRollBonus3305(g)>0;
   const hiddenTrailTransaction=op==='ENCOUNTER_RESOLVE'&&pending?.card?.id==='EN028'||
    op==='ENCOUNTER_DRAW'&&hotfix1067.hiddenTrailTravelSource(cmd.source)&&hotfix1067.hiddenTrailPending(g);
   const blightReactionTransaction=op==='ENCOUNTER_RESOLVE'&&pending?.card?.id==='EN061'&&!!r.latestState[blightGarrukOfferField1061];
   const guardedMerchantTransaction=op==='ENCOUNTER_RESOLVE'&&pending?.card?.id==='EN011';
   if(guardedMerchantTransaction&&(cmd.encounterSerial33621!==pending.encounterSerial33621||cmd.spawnedEnemies?.length)){
    reject('Resolve the current Merchant Under Guard Encounter and its printed opponents.');return;
   }
   const enemyScoutsSetup=op==='ENCOUNTER_RESOLVE'&&!!pending?.enemyScouts1061;
   if(enemyScoutsSetup&&cmd.encounterSerial33621!==pending.encounterSerial33621){reject('Resolve the current Enemy Scouts Encounter.');return;}
   const scoutPatrolTransaction=op==='ENCOUNTER_RESOLVE'&&scoutPatrol1061.handles(pending?.card?.id);
   if(scoutPatrolTransaction&&cmd.encounterSerial33621!==pending.encounterSerial33621){reject('Resolve the current Scout Patrol.');return;}
   const scoutPatrolRoll=scoutPatrol1061.rollBonus(g)>0&&['ENCOUNTER_DRAW','SEARCH_RESOLVE'].includes(op);
   const villageScoutDraw=C1058.villageScoutCount(g)>0&&['ENCOUNTER_DRAW','SEARCH_RESOLVE','ENCOUNTER_RESOLVE'].includes(op);
   const explorationBaseline=(debrisTransaction||villageScoutDraw||enemyScoutsSetup||guardedMerchantTransaction||scoutPatrolRoll||scoutPatrolTransaction||searchTravelGoldTransaction||q004Placement||lookoutPlacement||crossingFollowUp||crossingFollowUpOwned||undertowContinue||suppressedFirstVisit||explicitEncounterDraw||explicitEncounterResolve||scoutTransaction||signalTransaction||ambushSearchTransaction||warPartySearchTransaction||poisonousSporesTransaction||cacheTransaction||ledgerTransaction||searchRewardTransaction||hoardTransaction||beastTransaction||compassTransaction||relicPlacement||tomeChoice||sacredForgePlacement||oakTransaction||lavaPlacement||blightReactionTransaction||riteTransaction||quietRoadTransaction||hiddenTrailTransaction)&&scoutRoomBaseline1061(r);
   let result;
   if(mapStart){
    if(pending)result={error:'This Hero already has a room-owned prompt pending.'};
    else{
     const offer=trackingMap1061.start(g,hero,t,cmd,claim);
     if(offer.error)result=offer;
     else{
      r.explorePending3305[hero]=offer.pending;
      result={changed:true,pending:{kind:trackingMap1061.kind,hero},resourceChanged:true,fullStateChanged:true};
     }
    }
   }else if(mapOrder){
    const ordered=trackingMap1061.order(g,hero,t,pending,cmd,claim);
    if(ordered.error)result=ordered;
    else{
     delete r.explorePending3305[hero];
     result=drawLocation3305(r,hero,{validTileIds:ordered.validTileIds,label:'EXPLORE'});
     if(result.pending){
      const draw=r.explorePending3305[hero];
      draw.direction=draw[trackingMap1061.directionKey]=ordered.direction;
      draw[scoutKit1061.claimKey]=claim;
      result.pending=clone3301(draw);
     }
    }
   }else if(scoutOffer){
    if(pending)result={error:'This Hero already has a room-owned prompt pending.'};
    else{
     const offer=scoutKit1061.start(g,hero,t,cmd,claim);
     if(offer.error)result=offer;
     else{r.explorePending3305[hero]=offer.pending;result={changed:true,pending:{kind:scoutKit1061.kind,hero}};}
    }
   }else if(scoutPick){
    const choice=scoutKit1061.choose(g,hero,t,pending,cmd,claim);
    if(choice.error)result=choice;
    else{r.explorePending3305[hero]=choice.pending;result={changed:true,pending:clone3301(choice.pending),resourceChanged:true,fullStateChanged:true};}
   }else if(scoutCancel){
    if(!scoutKit1061.matches(g,hero,t,pending,cmd.scoutToken1061,claim))result={error:'That Scout’s Kit offer does not belong to the current activation.'};
    else{delete r.explorePending3305[hero];result={changed:true,cancelled:true};}
   }else if(op==='EXPLORE_DRAW')result=drawLocation3305(r,hero,cmd);
   else if(op==='EXPLORE_REPLACE')result=replaceLocation3305(r,hero,cmd);
   else if(op==='EXPLORE_PLACE')result=placeLocation3305(r,hero,cmd,false);
   else if(op==='EXPLORE_DIRECT_PLACE')result=placeLocation3305(r,hero,cmd,true);
   else if(op==='EXPLORE_REORDER_POOL')result=reorderPool3305(r,cmd);
   else if(tomeChoice)result=explorationRelics1061.choose(g,hero,{id:cmd.offerId,choice:cmd.choice});
   else if(op==='EXPLORE_REORDER_ENCOUNTER')result=reorderEncounter3305(r,cmd);
   else if(op==='SEARCH_DRAW')result=cmd.source==='Weathered Headstone'?{error:'Choose the Search from its Weathered Headstone reward.'}:drawSearch3305(r,hero,cmd);
   else if(op==='LOST_HISTORY_DRAW1058'||op==='RESOURCE_SEARCH_REWARD1058'){if(r.explorePending3305?.[hero])result={error:'Resolve the current Exploration prompt first.'};else{result=op==='LOST_HISTORY_DRAW1058'?C1058.drawTwo(g,hero,String(cmd.tileKey||''),shuffle3305):C1058.directSearch(g,hero,cmd.rewardId,shuffle3305);if(result.pending)r.explorePending3305[hero]=result.pending;if(!result.error)result.resourceChanged=true;}}
   else if(op==='LOST_HISTORY_CHOOSE1058'){result=C1058.chooseSearch(g,r.explorePending3305?.[hero],hero,Number(cmd.index));if(result.pending)r.explorePending3305[hero]=result.pending;if(!result.error)result.resourceChanged=true;}
   else if(op==='SEARCH_RESOLVE')result=finishSearch3305(r,hero,false,cmd);
   else if(op==='SEARCH_CANCEL')result=finishSearch3305(r,hero,true);
   else if(crossingFollowUp){
    const offer=encounterEffects1070.hazardFollowUp(g),position=statusRules33627.position(g,hero);
    if(!offer||offer.id!==cmd.origin?.crossingFollowUp1070||pending||!position||
       encounterEffects1070.hazardFollowUpHero(g,offer)!==hero){reject('There is no current Flooded Crossing follow-up for this Hero.');return;}
    const event=g.campaign?.activeEvent||'WE001';
    result=event==='WE004'?{changed:true,skipped:true}:drawEncounter3305(r,hero,{
     source:cmd.source,origin:{x:position.x,y:position.y,hero},worldModifier:Number(event==='WE001'),
    });
    if(!result.error||result.error==='Encounter Deck is empty.'||result.error==='This finale Location has no random Travel Encounter.'){
     encounterEffects1070.completeHazardFollowUp(g,offer.id);
     const tile=g.tiles?.[offer.firstVisitTileKey],linked=firstVisitCache1061.entries(g)[tile?.id];
     if(result.pending&&searchTravelGold1061.continueWith(g,offer.serial,r.explorePending3305[hero])){
      result.pending=clone3301(r.explorePending3305[hero]);
     }
     if(linked?.stage==='waiting'&&linked.encounterSerial===offer.serial&&result.pending){
      const next=r.explorePending3305[hero];
      linked.followUpSerial=next.encounterSerial33621;
      linked.followUpHero=hero;
      next.firstVisitCacheLocation1061=linked.locationId;
      result.pending=clone3301(next);
     }
     const cacheAwards=result.pending?[]:settleFirstVisitCaches1061(r,g);
     result={...result,error:null,changed:true,fullStateChanged:true,...(cacheAwards.length?{resourceChanged:true,firstVisitCaches1061:cacheAwards}:{})};
    }
   }
   else if(op==='ENCOUNTER_DRAW')result=drawEncounter3305(r,hero,cmd);
   else if(undertowContinue){
    const entryHero=undertow?.entry?.hero,waiting=!!(entryHero&&
     (r.explorePending3305?.[entryHero]||firstVisit1061.blocking(g,entryHero)));
    const outcome=encounterEffects1070.continueUndertow(g,hero,{serial:cmd.encounterSerial33621,choices:cmd.encounterChoices1070},
     {waiting,room:true,undertowOwner:roomHoldTheLineOwner1061(r)});
    if(outcome.game){
     r.latestState.game=outcome.game;result=outcome.result;
     const searchAwards=searchTravelGold1061.settle(outcome.game);
     if(searchAwards.length){
      const searchGoldContext=searchTravelGold1061.goldContext(searchAwards);
      if(searchGoldContext)r.goldContext1067=searchGoldContext;
      result.resourceChanged=true;result.fullStateChanged=true;
     }
    }
    else result={error:outcome.error||'Choose '+outcome.choice?.label+' first.'};
   }
   else if(op==='ANCIENT_WISDOM_1061'){
    if(pending?.kind!=='encounter'||cmd.encounterSerial33621!==pending.encounterSerial33621)result={error:'Resolve the current Ancient Oak Encounter die.'};
    else{
     const roll=firstVisit1061.rerollOakWisdom(g,hero,pending,{random:()=>crypto.randomInt(0,0x100000000)/0x100000000});
     result=roll.error?roll:{...roll,changed:true,fullStateChanged:true,pending:clone3301(pending)};
    }
   }
   else if(op==='ENCOUNTER_REROLL'||op==='ENCOUNTER_KEEP')result=truePaths33621(r,hero,cmd);
   else if(op==='ENCOUNTER_RESOLVE'){
    result=finishEncounter3305(r,hero,cmd);
    if(!result?.error&&result?.firstVisitTileKey)firstVisit1061.finish(gameFromRoom3300(r),result.firstVisitTileKey);
    if(cacheResolve&&!result?.error)result=bindFirstVisitCache1061(r,pending,result);
   }
   else if(op==='FIRST_VISIT')result=firstVisit3305(r,{...cmd,hero});
   else if(op==='REVEAL_RESOLVE'){const tileKey=String(cmd.tileKey||''),tile=g.tiles?.[tileKey];if(!tile||tile.revealingHero33627!==hero)result={error:'Only the revealing Hero may commit this first-Reveal receipt.'};else if(tile.revealResolved)result={changed:false};else{partyResourceSources1058.migrate(g);locationQuest33627.markReveal(g,tileKey,hero);const before=partyResources1058.balances(g).evidence,gain=partyResourceSources1058.reveal(g,tile,cmd.resourceChoice1058),extra=C1058.revealExtra(g,tile,cmd.resourceChoice1058),suspicion=C1058.evidenceGain(g,before,'reveal');let spawn=partyResourceSources1058.onRevealQuest(g,tile)+partyResourceSources1058.exposeKiller(g);if(spawn)spawn+=C1058.reinforcement(g,[tile]);if(spawn)ensureEnemyIds3301(g,r);let pending=null;if(extra.searchChoice&&!r.explorePending3305?.[hero]){const offer=C1058.drawTwo(g,hero,tileKey,shuffle3305);if(offer.pending)r.explorePending3305[hero]=pending=offer.pending;}result={changed:true,resourceChanged:gain.granted>0||extra.granted>0||extra.searchChoice||suspicion.changed,combatChanged:spawn>0,fullStateChanged:gain.granted>0||extra.granted>0||extra.searchChoice||suspicion.changed||spawn>0||['Q015','Q016'].includes(g.campaign?.currentQuest),...(pending?{pending}:{})}}}
   else {reject('Unknown exploration command.');return}
   if(result?.error){if(debrisTransaction||villageScoutDraw||enemyScoutsSetup||guardedMerchantTransaction||scoutPatrolRoll||scoutPatrolTransaction||searchTravelGoldTransaction||poisonousSporesTransaction||mapTransaction||quietRoadTransaction||hiddenTrailTransaction||signalTransaction||ambushSearchTransaction||warPartySearchTransaction||cacheTransaction||ledgerTransaction||searchRewardTransaction||beastTransaction||compassTransaction)Object.assign(r,explorationBaseline);reject(result.error);return}
   const goblinSearchToll=result?.tollPaid&&travelRewardLink?.searchId==='SD065';
   if(searchTravelGoldTransaction&&result?.changed&&!r.explorePending3305[hero]){
    const encounterGame=gameFromRoom3300(r);
    if(goblinSearchToll)r.goldLedger1067=hotfix1067.ledger(encounterGame,r.goldLedger1067||encounterGame.goldLedger1067,
     {source:'Encounter payment',hero,cardId:'EN015',detail:'Goblin Toll Collectors'});
    const bonus=searchTravelGold1061.bind(encounterGame,pendingBefore33010,result.spawned,
     {standaloneWagon:result.standaloneWagon,tollPaid:result.tollPaid});
    if(bonus.registered)result.fullStateChanged=true;
    if(bonus.registered&&searchTravelGold1061.wagonFollowUp(pendingBefore33010)){
     const source=result.standaloneWagon?'Supply Wagon Wreck Follow-up':'Search Card Follow-up';
     const followUp=drawEncounter3305(r,hero,{source,origin:pendingBefore33010.origin},null,3);
     if(followUp.error){Object.assign(r,explorationBaseline);reject(followUp.error);return}
     const next=r.explorePending3305[hero];
     if(!searchTravelGold1061.continueWith(encounterGame,pendingBefore33010.encounterSerial33621,next)){
      Object.assign(r,explorationBaseline);reject('The required Supply Wagon Wreck Encounter could not be saved. Retry the current Encounter.');return;
     }
     result.pending=clone3301(next);
    }
    if(bonus.award){
     const searchGoldContext=searchTravelGold1061.goldContext([bonus.award]);
     if(searchGoldContext)r.goldContext1067=searchGoldContext;
     result.resourceChanged=true;
    }
   }
   if(signalEncounter&&result?.changed&&!r.explorePending3305[hero]){
    const awards=goblinSignal1061.bind(gameFromRoom3300(r),pendingBefore33010,result.spawned,drawSearchLoot3305);
    result.fullStateChanged=true;
    if(awards.length){result.resourceChanged=true;result.goblinSignalLoot1061=awards;}
   }
   if(result?.combatChanged){const gold1065=encounterGold1065.settle(gameFromRoom3300(r));if(gold1065.granted){r.goldContext1067={source:'Encounter reward',hero,detail:'Encounter combat completion'};result.resourceChanged=true;result.fullStateChanged=true;result.encounterGold1065=gold1065.granted}}
   if(result?.tollPaid&&!goblinSearchToll)r.goldContext1067={source:'Encounter payment',hero,cardId:'EN015',detail:'Goblin Toll Collectors'};
   if(op==='REVEAL_RESOLVE'&&result?.changed)r.goldContext1067={source:'Location reveal',hero,cardId:revealTile33627?.id||'',detail:revealTile33627?.name||''};
   if(['FIRST_VISIT','ENCOUNTER_DRAW'].includes(op)){
    const entryGame=gameFromRoom3300(r),entry=entryGame.healingEntries33627?.[hero],origin=cmd.origin||{},entryKey=op==='FIRST_VISIT'?String(cmd.tileKey||''):cmd.source==='First Visit'?String(origin.firstVisitTileKey||`${Math.trunc(Number(origin.x)||0)},${Math.trunc(Number(origin.y)||0)}`):'';
    if(entry&&entry.tileKey===entryKey){const completed=healingSummons33627.completeEntry(entryGame,hero,{tileKey:entryKey,entryId:entry.id},{authoritativeFirstVisit:true});if(completed.completed){result.entryPendingChanged=!!t.pendingByHero[hero]!==!!r.explorePending3305?.[hero];t.pendingByHero[hero]=!!r.explorePending3305?.[hero];result.changed=true}}
   }
   if(result?.changed&&!pendingBefore33010?.free&&r.explorePending3305?.[hero]!==pendingBefore33010){
    if(op==='SEARCH_RESOLVE'&&pendingBefore33010?.kind==='search'&&result?.woundedHunter1061?.stage!=='inspect')kaelSequence1061.record(gameFromRoom3300(r),hero,'Search');
    if(op==='EXPLORE_PLACE'&&pendingBefore33010?.kind==='explore')kaelSequence1061.record(gameFromRoom3300(r),hero,'Explore');
   }
   let turnChanged33010=!!result?.entryPendingChanged;
   if(debrisTransaction||undertowContinue||scoutTransaction||result?.inspiredReveal||result?.explorationRelics1061?.tome||tomeChoice||['FIRST_VISIT','ENCOUNTER_DRAW','ENCOUNTER_RESOLVE','LOST_HISTORY_DRAW1058','LOST_HISTORY_CHOOSE1058','RESOURCE_SEARCH_REWARD1058','REVEAL_RESOLVE','SEARCH_RESOLVE','SEARCH_CANCEL'].includes(op)){const pending=!!r.explorePending3305?.[hero]||!!explorationRelics1061.offer(gameFromRoom3300(r),hero)||healingSummons33627.hasPending(gameFromRoom3300(r),hero)||!!gameFromRoom3300(r).mechanics33621?.heroes?.[hero]?.rapidPendingId||!!gameFromRoom3300(r).mechanics33621?.heroes?.[hero]?.combatPending;if(!!t.pendingByHero[hero]!==pending){t.pendingByHero[hero]=pending;turnChanged33010=true}}
   // Action cost is committed atomically with the room draw, not inferred later from a client snapshot.
   if(costsAction33010&&result?.pending){t.actions[hero]=Math.max(0,Number(t.actions[hero]||0)-1);setHeroActions3300(g,hero,t.actions[hero]);turnChanged33010=true}
   // Cancelling a paid Search returns the Action exactly once.
   if(op==='SEARCH_CANCEL'&&pendingBefore33010?.kind==='search'&&!pendingBefore33010.free){t.actions[hero]=Math.min(6,Number(t.actions[hero]||0)+1);setHeroActions3300(g,hero,t.actions[hero]);turnChanged33010=true}
   if(result?.woundedHunter1061?.paid){
    t.actions[hero]--;setHeroActions3300(g,hero,t.actions[hero]);turnChanged33010=true;
   }
   if(result?.searchStats1061){
    const before=Number(t.actions[hero]||0),after=Math.max(0,Math.min(6,before+result.searchStats1061.actions));
    result.searchStats1061.actions=after-before;
    if(after!==before){t.actions[hero]=after;setHeroActions3300(g,hero,after);turnChanged33010=true}
   }
   rememberExploreCommand3305(r,id);
   if(scoutTransaction){r.exploreScoutReceipts1061.push({id,hero,op,[scoutKit1061.claimKey]:claim});r.exploreScoutReceipts1061=r.exploreScoutReceipts1061.slice(-96);}
   if(result?.resourceChanged){ensureResourceStore3310(r);r.resourceSeq3310++;r.latestState.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};r.latestState.game.resourceAuthority3310={...r.latestState.resourceAuthority3310}}
   if(result?.heroChanged){
    ensureHeroStore3303(r);r.heroSeq3303++;
    for(const hh of party3300(r.latestState.game)){
     const prior=Number(t?.actions?.[hh]||0),next=heroDefeated3300(r.latestState.game,hh)?0:Math.min(prior,getHeroActions3300(r.latestState.game,hh));
     if(next!==prior){t.actions[hh]=next;setHeroActions3300(r.latestState.game,hh,next);turnChanged33010=true}
    }
   }
   if(result?.fullStateChanged)r.revision=(r.revision||0)+1;
   if(result?.combatChanged){r.combatSeq3301=Number(r.combatSeq3301||0)+1}
   if(turnChanged33010){t.seq++;applyTurnAuthorityToGame3300(r)}
   if(result?.changed||turnChanged33010){
    if(result?.changed)bumpExplore3305(r);
    if(!saveRoomState(rn,r.latestState)&&explorationBaseline){
     const hazardName=pending?.card?.name||result?.pending?.card?.name||'Regional Hazard';
     Object.assign(r,explorationBaseline);reject(result?.woundedHunter1061?'The Wounded Hunter choice could not be saved. Try again.':villageScoutDraw||result?.villageScout1061?'The Village Scout step could not be saved. Try again.':debrisTransaction?'The Old Battlefield Search could not be saved. Retry the same step.':enemyScoutsSetup?'The Enemy Scouts Encounter could not be saved. Retry setup.':guardedMerchantTransaction?'The Merchant Under Guard Encounter could not be saved. Retry the same Encounter.':scoutPatrolRoll||scoutPatrolTransaction?'The Scout Patrol step could not be saved. Retry the same Encounter.':searchTravelGoldTransaction?'The Search Encounter could not be saved. Retry the same Encounter.':ledgerTransaction?'The Guildhall or Cathedral step could not be saved. Retry the same action.':undertowContinue?'Undertow could not be saved. Retry the same movement.':suppressedFirstVisit?'The First Visit could not be saved. Retry the same action.':explicitEncounterDraw||explicitEncounterResolve?hazardName+' could not be saved. Retry the same Encounter action.':blightReactionTransaction?'The Blight Reaction could not be saved. Retry the same Encounter.':quietRoadTransaction?'The Quiet Road Encounter could not be saved. Retry the same action.':hiddenTrailTransaction?'The Hidden Trail Encounter could not be saved. Retry the same action.':riteTransaction?'The Ash Druid Rite could not be saved. Retry the same Encounter.':poisonousSporesTransaction?'The Spore Hazard could not be saved. Retry the same action.':cacheTransaction?'The First Visit Encounter could not be saved. Retry the same action.':signalTransaction?'The Goblin Signal Flags step could not be saved. Retry the same action.':ambushSearchTransaction?'The Arrows in the Bark Search could not be saved. Retry the same action.':warPartySearchTransaction?'The Goblin War Party Search could not be saved. Retry the same action.':searchRewardTransaction?'The Search reward could not be saved. Retry the same action.':hoardTransaction?'The Dragonlord’s Hoard reward could not be saved. Retry the same action.':beastTransaction?'The Encounter could not be saved. Retry the same action.':compassTransaction?'The Explorer’s Compass draw could not be saved. Retry the same draw.':tomeChoice||relicPlacement?'The exploration relic action could not be saved. Retry the same action.':sacredForgePlacement?'Forge-Shrine discovery could not be saved. Retry the same placement.':lavaPlacement?'The Lava Vent reveal could not be saved. Retry the same placement.':oakTransaction?'The Ancient Oak effect could not be saved. Retry the same action.':lookoutPlacement?'The Goblin Lookout could not be saved. Retry the same placement.':q004Placement?'The Q004 Location placement could not be saved. Retry the same placement.':mapTransaction?'The Scout Tracking Map step could not be saved. Retry the same action.':'The Scout’s Kit step could not be saved. Retry the same action.');return;
    }
   }
   debugEvent('ROOM_EXPLORATION_COMMAND_3305',{room:rn,hero,id,op,round,exploreSeq:r.exploreSeq3305,result,actions:t?.actions?.[hero]});
   send(ws,{type:'EXPLORATION_COMMAND_ACK',room:rn,from:'SERVER',revision:r.revision,data:{id,op,exploreSeq:r.exploreSeq3305,result,exploration:explorationPublic3305(r),turn:turnPublic3300(r),...(result?.fullStateChanged?{state:r.latestState}:{}),...(result?.fullStateChanged||result?.oldSupplyCrateReward||result?.hiddenCacheReward||result?.searchGoldReward?{resource:resourcePublic3310(r)}:{}),...(result?.fullStateChanged||result?.heroChanged?{heroState:heroPublic3303(r)}:{})}});
   if(result?.fullStateChanged)for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
   else if(result?.reinforcedSearch1061)for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,statusOnly33627:true,data:r.latestState});
   if(result?.resourceChanged)broadcastResources3310(r,rn,{reason:'encounter-resolve',by:hero});
   if(result?.heroChanged)broadcastHero3303(r,rn,{reason:result.placed?'explore-place':'encounter-resolve',by:hero});
   if(result?.changed)broadcastExploration3305(r,rn,{reason:op.toLowerCase(),by:hero});
   if(turnChanged33010)broadcastTurn3300(r,rn,{reason:'exploration-action'});
   if(result?.combatChanged)broadcastCombat3301(r,rn,{reason:'encounter-resolve',by:hero});
   if(result?.combatChanged&&encounterEffects1070.pendingWolfRiderSweep(gameFromRoom3300(r)))announceEnemyActivation1074(r,rn,ws);
   // If resolving/cancelling/placing this prompt was the final blocker, immediately re-check the room.
   if(scoutCancel||mapOrder||tomeChoice||['EXPLORE_PLACE','EXPLORE_DIRECT_PLACE','SEARCH_RESOLVE','SEARCH_CANCEL','ENCOUNTER_RESOLVE','FIRST_VISIT'].includes(op))setTimeout(()=>maybeRequestRoundResolution3300(r,rn,'exploration-prompt-cleared'),0);
   return;
  }
  if(m.type==='REQUEST_CAMPAIGN_AUTH'){restoreClaims3321(r);send(ws,{type:'CAMPAIGN_AUTH_STATE',room:rn,from:'SERVER',data:syncCampaignAuthority3321(r,rn,r.latestState)||null});return}
  if(m.type==='REQUEST_PHASE_JOB'){send(ws,{type:'PHASE_JOB_STATE',room:rn,from:'SERVER',data:phaseJobPublic3320(r)});return}
  if(m.type==='ROUND_RESOLVE_ERROR'){
   const t=ensureTurnAuthority3300(r),token=String(m.data?.token||'');
   if(t?.resolving&&token&&token===t.resolveToken&&String(ws.role||'')===String(t.resolverRole||'')){
     cancelEnemyChoices1074(r,rn,token,'The rules worker did not complete the phase.');
     debugEvent('ROOM_ROUND_RESOLVE_ERROR_3300',{room:rn,round:t.round,resolverRole:t.resolverRole,error:String(m.data?.error||'unknown')});
     t.resolving=false;t.phase='Hero Phase';t.resolveToken=null;t.resolverRole=null;t.resolveRequestedAt=0;t.seq++;r.phaseTxn3320=null;applyTurnAuthorityToGame3300(r);broadcastTurn3300(r,rn,{reason:'resolver-error'});setTimeout(()=>maybeRequestRoundResolution3300(r,rn,'resolver-error'),100)
   }
   return;
  }
  if(m.type==='ROUND_RESOLVE_RESULT'){
   const t=ensureTurnAuthority3300(r),token=String(m.data?.token||''),state=m.data?.state;
   if(!t?.resolving||!token||token!==t.resolveToken||String(ws.role||'')!==String(t.resolverRole||'')){
     send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:'Resolution token is no longer valid.',turn:turnPublic3300(r)}});return
   }
   if(enemyChoicePending1074(r,token)){send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:'Wait for the affected Hero to answer the pending Enemy choice.',turn:turnPublic3300(r)}});return}
   if(!state?.game||typeof state.game!=='object'){
     send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:'Resolver did not return a valid game state.',turn:turnPublic3300(r)}});return
   }
   const resolvedGame=state.game,resolvedPhase=String(state.game.phase||'');
   const phaseJobErr3320=validatePhaseJobResult3320(r,m,state);if(phaseJobErr3320){send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:phaseJobErr3320,turn:turnPublic3300(r),phaseJob:phaseJobPublic3320(r)}});return}
   const failedQuestReset3302=failedQuestResetResolution3302(state,t,m.data?.fromRound);
   const priorGame=gameFromRoom3300(r);
   const trapDefeat=r.phaseTxn3320.reason==='goblin-trap-quest-defeat';
   if(trapDefeat){
    const c=resolvedGame.campaign,expected=priorGame.goblinTrapQuestDefeat1061,last=c?.lastQuestOutcome;
    if(!pendingGoblinTrapQuestDefeat1061(priorGame)||last?.quest!==expected.quest||last.outcome!=='Failed'||
       last.day!==Number(priorGame.campaign.day)||!c.downtime||
       c.history?.length!==(priorGame.campaign.history?.length||0)+1){
     send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:'Goblin Trap ended the attempt before any further Travel draw.',turn:turnPublic3300(r)}});return;
    }
    delete resolvedGame.goblinTrapQuestDefeat1061;
   }
   if(priorGame.campaign?.questStatus?.Q017!=='Completed'&&resolvedGame.campaign?.questStatus?.Q017==='Completed'&&
      !partyResourceSources1058.questLedgerVictory(priorGame)){
    send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:'Q017 requires all Supply Caches, the Quiet Crown Ledger, and a confirmed return to Urban ground.',turn:turnPublic3300(r)}});return;
   }
   if(priorGame.campaign?.questStatus?.Q015!=='Completed'&&resolvedGame.campaign?.questStatus?.Q015==='Completed'&&
      (resolvedGame.campaign.lastQuestOutcome?.quest!=='Q015'||resolvedGame.campaign.lastQuestOutcome.outcome!=='Completed'||
       !partyResourceSources1058.witnessVictory(priorGame))){
    send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:'Witness Testimony requires the completed Q015 escort.',turn:turnPublic3300(r)}});return;
   }
   const bracePlays=failedQuestReset3302?[]:[...(r.phaseTxn3320.bracePlays?.values()||[])];
   const shieldError=!failedQuestReset3302&&roomBrace1061.shieldDiscardError(resolvedGame,r.phaseTxn3320.braceShieldCards);
   if(shieldError){send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:shieldError,turn:turnPublic3300(r)}});return}
   if(!resolvedGame.campaign?.downtime&&bracePlays.some(play=>
      !Array.isArray(resolvedGame.heroDiscard)||!resolvedGame.heroDiscard.some(card=>card?.uid===play.cardUid&&card.id==='H001-010')||
      resolvedGame.heroHand?.some(card=>card?.uid===play.cardUid))){
    send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:'Aldric’s played Brace must enter his discard pile.',turn:turnPublic3300(r)}});return;
   }
   const braceRewards=bracePlays.filter(play=>play.settled?.used);
   if(braceRewards.length){
    const finalEnemies=enemyMap3301(resolvedGame),credited=Number(resolvedGame.heroKills3259?.Aldric||0)-Number(priorGame.heroKills3259?.Aldric||0);
    if(credited<braceRewards.length||braceRewards.some(play=>Number(finalEnemies.get(play.enemyId)?.enemy?.hp||0)>0||
       !Array.isArray(resolvedGame.divineResolve1061)||!resolvedGame.divineResolve1061.includes(play.settled.encounter))){
     send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:'The phase result did not include Aldric’s resolved Brace counterattack.',turn:turnPublic3300(r)}});return;
    }
   }
   const phaseJob=r.phaseTxn3320,phaseReactions=failedQuestReset3302?null:phaseJob;
   const dodgeError=!failedQuestReset3302&&validateDodgeRoll1061(phaseReactions,priorGame,resolvedGame);
   if(dodgeError){send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:dodgeError,turn:turnPublic3300(r)}});return}
   const lyraError=validateLyraTiming1061(phaseReactions,resolvedGame)||validateSidestep1061(phaseReactions,resolvedGame)||validateMaleficEcho1061(phaseReactions,resolvedGame)||validatePhaseApprenticeReactions1061(phaseReactions,priorGame,resolvedGame)||validateWandReaction1061(phaseReactions,resolvedGame)||
    (!failedQuestReset3302&&(validateTooAngryToFall1061(phaseReactions,priorGame,resolvedGame)||validatePhaseDragonfire1061(phaseReactions,priorGame,resolvedGame)||validateLegacyBrace1061(phaseReactions,priorGame,resolvedGame)||validatePhaseWandCurse1061(phaseReactions,priorGame,resolvedGame)||validateElaraDefense1061(phaseReactions,priorGame,resolvedGame)));
   if(lyraError){send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:lyraError,turn:turnPublic3300(r)}});return}
   const reactionDefeats=phaseEquipmentReactions1061(phaseReactions).filter(play=>play.credited).concat(phaseDivineResolveDefeats1061(phaseReactions));
   const reactionError=(!failedQuestReset3302&&(validateHoldTheLine1061(phaseReactions,priorGame,resolvedGame)||validatePhaseHeavyCrossbow1061(phaseReactions,priorGame,resolvedGame)||
    validatePhaseArcaneBallista1061(phaseReactions,priorGame,resolvedGame)))||
    (!failedQuestReset3302&&scoutCompassPhase1061.validate(phaseReactions,resolvedGame))||
    (!failedQuestReset3302&&validateArcaneWardPhase1061(phaseReactions,priorGame,resolvedGame))||
    (!failedQuestReset3302&&validateArcaneBarrierPhase1061(phaseReactions,priorGame,resolvedGame))||
    (!failedQuestReset3302&&validateBlinkPhase1061(phaseReactions,priorGame,resolvedGame))||
    (!failedQuestReset3302&&validateTemporalStasisPhase1061(phaseReactions,priorGame,resolvedGame))||
    (!failedQuestReset3302&&validateSpellReflectionPhase1061(phaseReactions,priorGame,resolvedGame))||
    (!failedQuestReset3302&&validatePhaseShift1061(phaseReactions,priorGame,resolvedGame))||
    (!failedQuestReset3302&&(validateAutomaticCountermeasurePhase1061(phaseReactions,priorGame,resolvedGame)||validatePhaseArcLightning1061(phaseReactions,resolvedGame)))||
    (!failedQuestReset3302&&(validatePhaseVampiricCounter1061(phaseReactions,priorGame,resolvedGame)||validatePhaseBloodletter1061(phaseReactions,priorGame,resolvedGame)||
     validatePhaseRecklessBrace1061(phaseReactions,priorGame,resolvedGame)))||
    equipmentReactionResultError1061(priorGame,resolvedGame,reactionDefeats,braceRewards)||
    (!failedQuestReset3302&&validatePhaseSteelLongswordRiposte1061(phaseReactions,priorGame,resolvedGame,braceRewards))||
    (!failedQuestReset3302&&validatePhaseDuelistRapierRiposte1061(phaseReactions,priorGame,resolvedGame,braceRewards));
   if(reactionError){send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:reactionError,turn:turnPublic3300(r)}});return}
   const mineRound1061=!failedQuestReset3302&&q010MineCharge1061.eligibleReinforcement(resolvedGame);
   if(mineRound1061&&q010MineCharge1061.armed(priorGame)&&q010MineCharge1061.eligibleReinforcement(priorGame)&&
      !q010MineCharge1061.phaseReceiptMatches(priorGame,resolvedGame)){
    send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:'Reload the latest rules to resolve the armed Mine Collapse Charge on this Gate reinforcement.',turn:turnPublic3300(r)}});return;
   }
   if(priorGame.campaign?.currentQuest==='Q005'&&priorGame.campaign.questStatus?.Q005!=='Completed'&&
      resolvedGame.campaign?.questStatus?.Q005==='Completed'){
    send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:'The room settles Q005 after the War Chief defeat. Reload the latest rules and retry this round.',turn:turnPublic3300(r)}});return;
   }
   if(priorGame.campaign?.currentQuest==='Q024'&&priorGame.campaign.questStatus?.Q024!=='Completed'&&resolvedGame.campaign?.questStatus?.Q024==='Completed'){
    send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:'Choose the Veiled Crown’s fate after the room confirms the Veiled Sovereign defeat.',turn:turnPublic3300(r)}});return;
   }
   const finaleDefeat=!failedQuestReset3302&&verifiedFinalePhaseDefeat1061(priorGame,resolvedGame,phaseJob);
   const q024PhaseError=!failedQuestReset3302&&(enemyWorld1074.q024ValidatePhase(priorGame,resolvedGame,finaleDefeat)||
    enemyWorld1074.q072ValidatePhase(priorGame,resolvedGame,finaleDefeat));
   if(q024PhaseError){send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:q024PhaseError,turn:turnPublic3300(r)}});return}
   const huntError=!failedQuestReset3302&&owlbearHunt1061.phaseError(priorGame,resolvedGame);
   if(huntError){send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:huntError,turn:turnPublic3300(r)}});return}
   const strongboxBefore1061=q002Strongbox1061.capture(priorGame);
   const finaleOutcomeError=questTransition33626.validateGoblinUprisingDefeat(priorGame,resolvedGame,{phaseResult:true})||
    questTransition33626.validateDrownedTideOutcome(priorGame,resolvedGame,{phaseResult:true})||
    questTransition33626.validateFallenSunOutcome(priorGame,resolvedGame,{phaseResult:true});
   if(finaleOutcomeError){send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:finaleOutcomeError,turn:turnPublic3300(r)}});return}
   const spiritWolf=!failedQuestReset3302&&enemyWorld1074.spiritWolfPhase(priorGame,resolvedGame);
   const phaseErr3311=spiritWolf?.error||validateRoundResult3311(r,state,t,failedQuestReset3302)||(!failedQuestReset3302&&enemyWorld1074.lavaVentRoundError(priorGame,resolvedGame,{spiritWolf}))||enemyPhaseSource1074(priorGame,state.game,failedQuestReset3302)||(!failedQuestReset3302&&(wargHunterSalve1061.phaseError(priorGame,state.game)||bearHidePadding1061.phaseError(priorGame,state.game)))||(!failedQuestReset3302&&enemyWorld1074.q039ValidatePhase(priorGame,state.game))||equipmentInstances1061.validateTransition(priorGame,state.game)||(!failedQuestReset3302&&locationQuest33627.validateQ001Round(gameFromRoom3300(r),state.game,t.round))||(!failedQuestReset3302&&locationQuest33627.validateQ002Round(priorGame,state.game))||(!failedQuestReset3302&&(enemyWorld1074.q053ValidatePhase(priorGame,state.game)||enemyWorld1074.covenantValidatePhase(priorGame,state.game)))||(!failedQuestReset3302&&enemyWorld1074.q054ValidatePhase(priorGame,state.game))||enemyWorld1074.q055ValidateStormPhase(priorGame,state.game)||(!failedQuestReset3302&&enemyWorld1074.q056ValidatePhase(priorGame,state.game))||(!failedQuestReset3302&&enemyWorld1074.q057ValidatePhase(priorGame,state.game))||enemyWorld1074.q058ValidatePhase(priorGame,state.game)||enemyWorld1074.q047ValidatePhase(priorGame,state.game)||enemyWorld1074.q059ValidatePhase(priorGame,state.game)||enemyWorld1074.q060ValidatePhase(priorGame,state.game)||(!failedQuestReset3302&&enemyWorld1074.q055ValidateGuardPhase(priorGame,state.game))||(!failedQuestReset3302&&battlefield1071.validatePhaseBones(gameFromRoom3300(r),state.game));if(phaseErr3311){send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:phaseErr3311,turn:turnPublic3300(r)}});return}
   const crisisWard=!failedQuestReset3302&&resolveQ058CrisisWard1061(phaseReactions,priorGame,resolvedGame);
   if(crisisWard?.error){send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:crisisWard.error,turn:turnPublic3300(r)}});return}
   const q004ChiefDefeat=!failedQuestReset3302&&q004ChiefPhaseDefeat1061(priorGame,phaseJob);
   const chiefLoss=!failedQuestReset3302&&q004Journal1061.chiefPhaseError(priorGame,resolvedGame,q004ChiefDefeat);
   if(chiefLoss){send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:chiefLoss,turn:turnPublic3300(r)}});return;}
   const q004Finished=q004Journal1061.active(priorGame)&&resolvedGame.campaign?.lastQuestOutcome?.quest==='Q004'&&
    resolvedGame.campaign.lastQuestOutcome.outcome==='Completed';
   const chiefProof=!failedQuestReset3302&&q004Journal1061.chiefPhaseProof(priorGame,resolvedGame,q004ChiefDefeat);
   const chiefVictory=q004Finished&&chiefProof;
   if(q004Finished&&!chiefVictory){send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:'Q004 requires the confirmed defeat of its Goblin War Chief.',turn:turnPublic3300(r)}});return;}
   const defeatedAftermath=closedDefeatedAftermath1061(r,priorGame,state,t.round);
   const q012Finished=q012Banner1061.active(priorGame)&&resolvedGame.campaign?.lastQuestOutcome?.quest==='Q012'&&
    resolvedGame.campaign.lastQuestOutcome.outcome==='Completed';
   const bannerGame=q012Finished?q012Banner1061.phaseEvidence(priorGame,resolvedGame):null;
   const bannerError=q012Finished&&q012Banner1061.completionError(priorGame,resolvedGame,bannerGame);
   if(bannerError){send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:bannerError,turn:turnPublic3300(r)}});return;}
   const goblinVictory=bannerGame&&questRewards33622.goblinBannerVictoryReady(bannerGame);
   if((Number(resolvedGame.round||0)<Number(t.round||0)&&!failedQuestReset3302)||
      !defeatedAftermath&&!goblinVictory&&!chiefVictory&&['World Phase','End Phase'].includes(resolvedPhase)){
     send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:'Resolved state stopped in the middle of round resolution.',turn:turnPublic3300(r)}});return
   }
   if(defeatedAftermath||goblinVictory||chiefVictory)resolvedGame.phase='Hero Phase';
   if(failedQuestReset3302){
     ensureCombatStore3301(r);r.processedCombat3301.clear();r.enemyTombstones3301.clear();r.combatSeq3301=Number(r.combatSeq3301||0)+1;
     debugEvent('ROOM_QUEST_FAILURE_RESET_ACCEPTED_3302',{room:rn,fromRound:Number(t.round||0),toRound:Number(resolvedGame.round||0),quest:resolvedGame.campaign?.currentQuest||null});
   }
   if(!failedQuestReset3302)statusRules33627.expireRound(resolvedGame,Number(t.round));
   const huntPhase=owlbearHunt1061.record(priorGame)?.stage==='hunting'&&resolvedGame[owlbearHunt1061.field]?.stage==='defeated';
   const riteDue=Object.values(priorGame.blightRites33624||{}).some(rite=>rite.deadline<=priorGame.round);
   const lavaPhase=!failedQuestReset3302&&enemyWorld1074.lavaVentRoundApplied(priorGame,resolvedGame);
   const ritualRound=!failedQuestReset3302&&resolvedGame.round>t.round;
   const ritualPhase=ritualRound&&Object.values(priorGame.tiles||{}).some(firstVisit1061.ritualCircle);
   const phaseSaveSource=(phaseReactions?.dodgeRollPlays1061?.size?'Dodge Roll':null)||(bracePlays.some(play=>play.legacyBrace1061)?'Brace':null)||
    (!isDeepStrictEqual(priorGame[enemyWorld1074.militiaSpearField],resolvedGame[enemyWorld1074.militiaSpearField])?'Militia Spear Brace':null)||
    (phaseChannelAttacks1061(phaseReactions).length?'Channel':null)||phaseStarterSaveLabel1061(phaseReactions)||(phaseReactions?.holdTheLine1061?.size?'Hold the Line':null)||(phaseReactions?.apprenticeReactionPlays1061?.size?'The Apprentice Reaction':null)||(phaseWandReprisals1061(phaseReactions).length||phaseSunhammerReprisals1061(phaseReactions).length?'Static Reprisal':null)||(phaseReactions?.perfectRiposte1061?'Perfect Riposte':null)||(phaseReactions?.rageBeyondDeath1061?'Rage Beyond Death':null)||(phaseReactions?.lastCitadelHits1061?.size?'Last Citadel':null)||(Object.keys(phaseHeavyCrossbowLoads1061(phaseReactions)).length?'Heavy Crossbow':null)||
    phaseArcaneBallistaSaveLabel1061(phaseReactions)||(merchantTerrain33627.guardedMerchant(priorGame)?'Merchant Under Guard':null)||(scoutPatrol1061.lostChildRescues(priorGame).length?'Lost Child rescue':null)||(ritualPhase?'Dark Ritual':null)||(!failedQuestReset3302&&statusRules33627.newEquipmentDefenseUse1061(priorGame,resolvedGame,'EQ077')?'Wooden Buckler':null)||
    (!failedQuestReset3302&&statusRules33627.newEquipmentDefenseUse1061(priorGame,resolvedGame,'EQ081')?'Padded Gambeson':null)||
    (phaseCounterWounds1061(phaseReactions).length?'Bloodletter Axe':null)||(spiritWolf?'Spirit Wolf damage':null)||(resolvedGame.campaign?.lastQuestOutcome?.q072Defeat||enemyWorld1074.q072VictoryEvidence(resolvedGame)?'The Fallen Sun outcome':null)||(enemyWorld1074.q024SovereignVictory(resolvedGame)?'The Veiled Sovereign defeat':null)||(priorGame.campaign?.currentQuest==='Q051'&&resolvedGame.campaign?.lastQuestOutcome?.quest==='Q051'&&resolvedGame.campaign.lastQuestOutcome.outcome==='Completed'?'Bellbreaker Key':null)||(priorGame.campaign?.currentQuest==='Q047'?'Briar Pursuit':null)||(crisisWard||phaseReactions?.arcaneWardEntry1061?'Arcane Ward':phaseReactions?.arcaneBarrierPlays1061?.size?'Arcane Barrier':phaseReactions?.spellReflectionPlays1061?.size?'Spell Reflection':phaseReactions?.blinkPlays1061?.size?'Blink':phaseReactions?.phaseShiftPlays1061?.size?'Phase Shift':phaseReactions?.temporalStasisPlays1061?.size?'Temporal Stasis':phaseReactions?.automaticCountermeasurePlays1061?.size?'Automatic Countermeasure':null)||(!failedQuestReset3302&&enemyWorld1074.M.routeAidUsed(priorGame,resolvedGame))||(!isDeepStrictEqual(priorGame[bearHidePadding1061.field],resolvedGame[bearHidePadding1061.field])?'Bear-Hide Padding':priorGame[wargHunterSalve1061.field]?'Warg-Hunter Salve':lavaPhase?'Scorching Heat':goblinVictory?'Q012 victory':chiefVictory?'Q004 victory':chiefProof&&q004ChiefDefeat?'The War Chief defeat':huntPhase?'The Owlbear Hunt':riteDue?'The Ash Druid Rite':phaseVampiricCounterUses1061(phaseReactions).length?'Vampiric Longsword':phaseDragonfireReceipts1061(phaseReactions).length?'Dragonfire Ember':encounterEffects1070.hazardCombatActive(priorGame)?'The Hazard Encounter':encounterEffects1070.beastCombatActive(priorGame)?'The Beast Encounter':phaseReactions?.stormwovenReprisals1061?.size?'Static Reprisal':
    reactionDefeats[0]?.reaction||(duelistRapierRipostes1061(phaseReactions).length?'Riposte Master':null)||(phaseReactions?.steelLongswordRiposte1061?'Steel Longsword Riposte':null)||(bracePlays.some(play=>play.settled?.recklessBrace1061)?'Reckless Assault':null)||(braceRewards.length?'The Brace counterattack':null)||(phaseReactions?.lyraPlays1061?.size?'Lyra’s Reaction':null)||(phaseReactions?.maleficEchoPlays1061?.size?'Malefic Echo':null)||(phaseReactions?.tooAngryToFall1061?'Too Angry to Fall':null)||(phaseReactions?.elaraDefensePlays1061?.size?'Elara’s Reaction':null));
   const phaseSaveBaseline=trapDefeat||resolvedGame.campaign?.goblinUprisingDefeat1061||phaseSaveSource||preparedAmbush1061.blocked(priorGame)||captainsOrders1061.phaseProof(priorGame,resolvedGame)?{...scoutRoomBaseline1061(r),phaseSeq3311:r.phaseSeq3311,phaseTxn3320:phaseJob}:null;
   const phaseReward=questRewards33622.adoptPhaseResult(priorGame,resolvedGame,{actor:ws.role,goblinBannerEvidence:goblinVictory,q004ChiefDefeat});
   if(phaseReward.error){send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:phaseReward.error,turn:turnPublic3300(r)}});return}
   if(!phaseReward.changed)questRewards33622.preserve(gameFromRoom3300(r),resolvedGame);
   masterwork1066.preserve(gameFromRoom3300(r),resolvedGame,failedQuestReset3302);
   scoutPatrol1061.preserve(priorGame,resolvedGame,failedQuestReset3302);
   if(!failedQuestReset3302){
    const confirmed=Array.from(new Set([...reactionDefeats,...braceRewards].map(receipt=>receipt.enemyId).filter(Boolean)));
    scoutPatrol1061.recordDefeats(resolvedGame,confirmed.map(enemyId=>({enemyId,hpBefore:1,hpAfter:0})));
    if(priorGame.pendingMerchant320?.sourceCard==='EN011'||priorGame.activeMerchant?.sourceCard==='EN011'){
     merchantTerrain33627.preserveOffers(priorGame,resolvedGame);
     merchantTerrain33627.recordGuardDefeats(resolvedGame,confirmed.map(enemyId=>({enemyId,hpBefore:1,hpAfter:0})));
    }
   }
   encounterGold1065.preserve(gameFromRoom3300(r),resolvedGame,failedQuestReset3302);if(!failedQuestReset3302)encounterGold1065.settle(resolvedGame);
   state.game.extraTurns33621=clone3301(r.latestState?.game?.extraTurns33621||{used:{},active:{}});state.game.extraTurns33621.active={};state.game.mechanicsProcessed33621=clone3301(r.latestState?.game?.mechanicsProcessed33621||[]);
   const merged=preserveSnares33622(r,mergeCanonicalDowntime33622(r,state,{phaseResult:!failedQuestReset3302,freshAttempt:failedQuestReset3302,roundEnd:mineRound1061,q004ChiefDefeat,spiritWolf}),true,failedQuestReset3302);
   if(phaseReactions){
    commitPhaseReactions1061(merged.game,phaseReactions);
    settlePhaseTrophyHunter1061(r,priorGame,merged.game,phaseReactions);
   }
   if(!failedQuestReset3302)preparedAmbush1061.recordDefeats(merged.game,
    preparedAmbushPhaseDefeats1061(priorGame,merged.game,phaseJob));
   if(ritualRound)firstVisit1061.ritualRoundEnd(merged.game,Number(t.round),{spawn:encounterEnemy1070});
   if(crisisWard)arcaneWard1061.sync(merged.game,crisisWard.ward);
   if(phaseReward.changed&&phaseReward.receipt?.quest==='Q025'){
    (merged.game.campaign.questRewardReceipts33622??={})[phaseReward.receipt.key]=clone3301(phaseReward.receipt);
   }
   if(phaseReward.receipt?.questItems?.includes('LT134')){
    questRewards33622.gainAncientBanner(merged.game,'Q012-victory',phaseReward.receipt.day);
   }
   if(goblinVictory&&phaseReward.receipt?.quest==='Q012'){
    const trophies=questRewards33622.settleGoblinTrophies(merged.game,'Q012-victory',phaseReward.receipt.day,{actor:ws.role});
    const writ=questRewards33622.settleHeroWrit(merged.game,'Q012-victory',phaseReward.receipt.day);
    const receipt=merged.game.campaign.questRewardReceipts33622?.[phaseReward.receipt.key];
    if(trophies&&receipt)receipt.q012Trophies1061=trophies;
    if(writ&&receipt){
     receipt.q012HeroWrit1061=writ;
     if(writ.status==='awarded')(receipt.questItems??=[]).push(questRewards33622.heroWrit);
    }
   }
   if(!failedQuestReset3302){goblinSignal1061.settle(merged.game,drawSearchLoot3305);settleBeastRewards1061(r,merged.game,Number(t.round));settleFirstVisitCaches1061(r,merged.game);}
   const rescueOutcome=merged.game.campaign?.lastQuestOutcome;
   const failedAcrossQuest=rescueOutcome?.outcome==='Failed'&&rescueOutcome.quest===priorGame.campaign?.currentQuest&&
    merged.game.campaign?.currentQuest!==priorGame.campaign?.currentQuest;
   if(failedQuestReset3302||failedAcrossQuest)scoutPatrol1061.failLostChildRescues(merged.game,priorGame);
   if(!failedQuestReset3302)q002Strongbox1061.award(merged.game,strongboxBefore1061,ws.role);
   if(!failedQuestReset3302)captainsOrders1061.settle(merged.game);
   if(!failedQuestReset3302&&owlbearHunt1061.settle(merged.game)){
    const campaign=merged.game.campaign;
    const defeated=campaign.defeatedEnemyNames??=[];
    if(!defeated.includes('Owlbear'))defeated.push('Owlbear');
   }
   if(!priorGame.campaign?.downtime&&merged.game.campaign?.downtime===true){
    const deaths=questTransition33626.settlePermanentDeaths(merged.game);
    if(deaths.error){send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:deaths.error,turn:turnPublic3300(r)}});return}
   }
   r.latestState=merged;merchantTerrain33627.completeGuardedOffer(r.latestState.game);r.latestState.adventureStarted32723=true;ensureEnemyIds3301(r.latestState.game,r);ensureHeroStore3303(r);r.heroSeq3303=Number(r.heroSeq3303||0)+1;resetExplorationAfterRound3305(r);
   // The designated room resolver is the only source allowed to commit Enemy/World/End effects.
   // Its completed transaction also becomes the new canonical card/inventory/loot baseline.
   ensureResourceStore3310(r);r.resourceSeq3310=Number(r.resourceSeq3310||0)+1;r.latestState.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};r.latestState.game.resourceAuthority3310={version:ROOM_RESOURCE_VERSION_3310,seq:r.resourceSeq3310};
   r.phaseSeq3311=Number(r.phaseSeq3311||0)+1;r.latestState.phaseAuthority3311={version:ROOM_PHASE_VERSION_3311,seq:r.phaseSeq3311,fromRound:Number(t.round||0),toRound:Number(resolvedGame.round||0),resolverRole:String(ws.role||'')};
   r.latestState.heroOwners32724={...(r.heroOwners32724||{})};if(r.latestState.game)r.latestState.game.heroOwners32724={...(r.heroOwners32724||{})};
   const committedPhaseJob3320=r.phaseTxn3320;r.phaseTxn3320=null;
   const oldRound=t.round,oldSeq=t.seq;r.turnAuthority3300=buildTurnAuthority3300(r,oldSeq+1);applyTurnAuthorityToGame3300(r);
   r.revision=(r.revision||0)+1;
   if(!saveRoomState(rn,r.latestState)&&phaseSaveBaseline){
    Object.assign(r,phaseSaveBaseline);
    send(ws,{type:'ROUND_RESOLVE_REJECTED',room:rn,from:'SERVER',data:{reason:(phaseSaveSource||(preparedAmbush1061.blocked(priorGame)?'The Prepared Ambush phase':'The Lookout Captain defeat'))+' could not be saved. Retry with the current room state.',turn:turnPublic3300(r)}});return;
   }
   debugEvent('ROOM_ROUND_RESOLVE_COMMIT_3300',{room:rn,fromRound:oldRound,toRound:r.turnAuthority3300?.round,resolverRole:ws.role,revision:r.revision,seq:r.turnAuthority3300?.seq});
   persistLog(`ROOM AUTH ${rn} resolver=${ws.role} committed round ${oldRound} -> ${r.turnAuthority3300?.round} rev=${r.revision}`);
   for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
   broadcastTurn3300(r,rn,{reason:'round-resolved'});
   broadcastHero3303(r,rn,{reason:'round-resolved'});
   broadcastExploration3305(r,rn,{reason:'round-resolved'});
   broadcastResources3310(r,rn,{reason:'round-resolved'});broadcastPhase3311(r,rn,{reason:'round-resolved'});
   send(ws,{type:'ROUND_RESOLVE_ACK',room:rn,from:'SERVER',revision:r.revision,data:{fromRound:oldRound,toRound:r.turnAuthority3300?.round,seq:r.turnAuthority3300?.seq}});
   settlePlacedObjectiveVictory1061(r,rn,ws.role);return;
  }
  if(m.type==='GAME_PATCH_3322'&&m.data?.state){
   const result=commitCompatibilityPatch3322(r,rn,ws,Number(m.data?.baseRevision),m.data.state);
   if(!result.ok){if(result.reason==='stale')send(ws,{type:'STATE_REJECTED',room:rn,from:'SERVER',revision:r.revision,data:result.state});else send(ws,{type:'GAME_PATCH_REJECTED_3322',room:rn,from:'SERVER',revision:r.revision,data:{reason:result.reason}});return}
   persistLog(`PATCH ${rn} rev=${r.revision} seq=${r.legacyPatchSeq3322} from=${ws.role}`);
   for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
   broadcastTurn3300(r,rn,{reason:'compatibility-patch'});broadcastHero3303(r,rn,{reason:'compatibility-patch'});broadcastResources3310(r,rn,{reason:'compatibility-patch'});broadcastExploration3305(r,rn,{reason:'compatibility-patch'});
   return;
  }
  if(m.type==='STATE'&&m.data){
   // 3.32.2: direct whole-state mutation is retired. New clients send GAME_PATCH_3322.
   send(ws,{type:'STATE_WRITE_DEPRECATED_3322',room:rn,from:'SERVER',revision:r.revision,data:{reason:'Whole STATE writes are retired; upgrade this client.',state:r.latestState}});return;
  }
  /*
   // 3.30.0: whole-game snapshots still carry gameplay effects during migration, but
   // Actions / Pass / Round / Phase are server-owned and can never be overwritten here.
   if(r.turnAuthority3300?.resolving){send(ws,{type:'STATE_IGNORED_RESOLVING',room:rn,from:'SERVER',data:{turn:turnPublic3300(r)}});return}
   // 3.27.0: the ROOM owns the canonical snapshot. A client may propose a new snapshot
   // only from the revision it most recently received. Stale whole-game snapshots are
   // rejected instead of overwriting newer Hero/deck/position state from another player.
   const base=Number(m.baseRevision);
   if(r.latestState && (!Number.isInteger(base) || base!==r.revision)){
     persistLog(`REJECT STALE STATE ${rn} from=${ws.role} base=${m.baseRevision} roomRev=${r.revision}`);
     send(ws,{type:'STATE_REJECTED',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
     return;
   }
   const owner32729=null;
   r.latestState=mergeCanonicalEnemies3301(r,mergeCanonicalHeroes3303(r,mergeCanonicalExploration3305(r,mergeCanonicalResources3310(r,preserveServerTurnFields3300(r,m.data)))));
   if(owner32729){r.latestState.campaignOwner32729=owner32729;if(r.latestState.game)r.latestState.game.campaignOwner32729=owner32729}
   // Never let a client snapshot erase or forge server-owned Hero reservations.
   r.latestState.heroOwners32724={...(r.heroOwners32724||{})};
   if(r.latestState.game)r.latestState.game.heroOwners32724={...(r.heroOwners32724||{})};
   r.revision=(r.revision||0)+1;saveRoomState(rn,r.latestState);
   persistLog(`COMMIT ${rn} rev=${r.revision} from=${ws.role}`);
   // Server broadcasts the committed canonical snapshot to EVERY client, including sender.
   for(const peer of r.clients)send(peer,{type:'STATE',room:rn,from:'SERVER',revision:r.revision,data:r.latestState});
   broadcastTurn3300(r,rn,{reason:'snapshot-commit'});
   broadcastHero3303(r,rn,{reason:'snapshot-commit'});broadcastResources3310(r,rn,{reason:'snapshot-patch'});
   return;
  */
  // Legacy request remains supported only after JOIN; disk remains authoritative.
  if(m.type==='REQUEST_STATE'){
   if(r.pendingRouteMoveRefund1061)saveRoomState(rn,r.latestState);
   const diskState=r.pendingRouteMoveRefund1061?null:loadRoomState(rn);
   if(diskState){r.latestState=diskState;if(!r.revision)r.revision=1}
   if(r.latestState){ensureHeroStore3303(r);ensureExploreStore3305(r)}
   const statusOffer=currentGarrukStatusOffer1061(r);
   if(statusOffer)offerGarrukStatus1061(r,rn,ws,statusOffer);
   const blightOffer=r.latestState?.[blightGarrukOfferField1061];
   if(blightOffer&&typeof blightOffer.accepted!=='boolean'&&blightGarrukContext1061(r,blightOffer.actor,blightOffer.choice)?.stamp===blightOffer.stamp)offerBlightGarruk1061(rn,ws,blightOffer);
   send(ws,{type:r.latestState?'ROOM_STATE':'ROOM_EMPTY',room:rn,from:'SERVER',revision:r.revision||0,data:r.latestState||null});if(r.latestState){send(ws,{type:'TURN_STATE',room:rn,from:'SERVER',data:turnPublic3300(r)});send(ws,{type:'HERO_STATE',room:rn,from:'SERVER',data:heroPublic3303(r)});send(ws,{type:'EXPLORATION_STATE',room:rn,from:'SERVER',data:explorationPublic3305(r)});send(ws,{type:'RESOURCE_STATE',room:rn,from:'SERVER',data:resourcePublic3310(r)});send(ws,{type:'PHASE_STATE',room:rn,from:'SERVER',data:phasePublic3311(r)});send(ws,{type:'CAMPAIGN_AUTH_STATE',room:rn,from:'SERVER',data:syncCampaignAuthority3321(r,rn,r.latestState)});send(ws,{type:'PHASE_JOB_STATE',room:rn,from:'SERVER',data:phaseJobPublic3320(r)})}return;
  }
  for(const peer of r.clients)if(peer!==ws)send(peer,m);
 });
 ws.on('close',()=>{if(ws.room&&rooms.has(ws.room)){const rn=ws.room,r=rooms.get(rn);if(!r.clients.has(ws))return;const oldHost=r.host,oldHostRole=r.host?.role||null;resetResolverIfGone3300(r,rn,ws.role);r.clients.delete(ws);transferQuestChoiceResolver1074(r,rn);for(const c of new Set(r.enemyChoices1074?.values()||[]))if(!c.result&&!c.cancelled&&c.responderRole===ws.role)offerEnemyChoice1074(r,rn,c);
   const turn33618=ensureTurnAuthority3300(r);
   const settlingBell=Number(turn33618?.actions?.[ws.role])===0&&gameFromRoom3300(r)?.enemyRules1074?.pending?.some(e=>e.sourceId==='Q054'&&e.type==='choice');
   const settlingFinale=healingSummons33627.perfectFinaleReceipt(gameFromRoom3300(r),ws.role);
   const settlingRestoration=ws.role==='Elara'&&healingSummons33627.currentRestoration1061(gameFromRoom3300(r));
   const settlingStatus=ws.role===garrukStatusReaction1061.hero&&currentGarrukStatusOffer1061(r);
   const settlingUndertow=encounterEffects1070.undertow(gameFromRoom3300(r))?.actor===ws.role;
   const game=gameFromRoom3300(r),settlingStorm=lucienStorm1061.pending(game,ws.role)||kaelBeyond1061.pending(game,ws.role),settlingRampage=garrukRampage1061.current(game,ws.role),settlingTitan=garrukTitan1061.pending(game,ws.role)||garrukFury1061.pending(game,ws.role),settlingTimeStop=runicTimeStopOffer1061(game,ws.role);
   const settlingCoordination=ws.role==='Aldric'&&aldricGrantPending1061(game);
   const settlingBow=worldTreeBow1061.pending(game,ws.role)||
    healingSummons33627.passiveChoices(game,ws.role).some(choice=>choice.type==='livingArrowBloom');
   if(turn33618?.turnHero===ws.role&&!r.explorePending3305?.[ws.role]&&!settlingBell&&!settlingFinale&&!settlingRestoration&&!settlingStatus&&!settlingBow&&!settlingUndertow&&!settlingStorm&&!noWitnesses1061.pending(game,ws.role)&&!settlingRampage&&!settlingCoordination&&!drivingAssault1061.current(game,ws.role)&&!settlingTitan&&!settlingTimeStop&&!scoutCompass1061.candidate(game,ws.role)){
     turn33618.turnHero=null;turn33618.activationSeq=Number(turn33618.activationSeq||0)+1;turn33618.seq++;
     applyTurnAuthorityToGame3300(r);saveRoomState(rn,r.latestState);
     debugEvent('ROOM_TURN_RELEASE_33618',{room:rn,hero:ws.role||null,reason:'disconnect',activationSeq:turn33618.activationSeq});
     broadcastTurn3300(r,rn,{reason:'turn-owner-disconnected'});
   }
   const live=[...r.clients].filter(c=>c.readyState===1);if(r.host===ws||!r.host||r.host.readyState!==1)r.host=live[0]||null;const hostMigrated=oldHost!==r.host&&!!r.host;const heroes=[...new Set(live.map(c=>c.role).filter(Boolean))];const customHeroDefinitions=Object.fromEntries(live.filter(c=>c.heroDefinition?.id).map(c=>[c.role,c.heroDefinition]));const players=live.map(c=>{let displayName=c.account32716||c.role;try{if(c.account32716)displayName=readAccount(c.account32716).displayName||c.account32716}catch(_){}return {hero:c.role,username:c.account32716,displayName,ready:!!c.ready32716,isHost:c===r.host}});for(const peer of live){send(peer,{type:'PARTY_ROSTER',room:rn,from:'SERVER',data:{heroes,customHeroDefinitions}});send(peer,{type:'HOST_STATUS',room:rn,from:'SERVER',data:{isHost:peer===r.host,hostRole:r.host?.role||null}});send(peer,{type:'PARTY_LOBBY',room:rn,from:'SERVER',data:{players,hostRole:r.host?.role||null}});if(hostMigrated)send(peer,{type:'HOST_MIGRATED',room:rn,from:'SERVER',data:{previousHostRole:oldHostRole,hostRole:r.host?.role||null,isHost:peer===r.host,adventureStarted:!!r.adventureStarted}})}if(hostMigrated)persistLog(`HOST MIGRATED ${rn} ${oldHostRole||'none'} -> ${r.host?.role||'none'}`);persistLog(`DISCONNECT ${rn} hero=${ws.role||'?'} remaining=${live.length} host=${r.host?.role||'none'}`);debugEvent('PLAYER_DISCONNECTED',{room:rn,hero:ws.role||null,remaining:heroes,hostRole:r.host?.role||null});if(!r.clients.size)setTimeout(()=>{const current=rooms.get(rn);if(current?.clients.size===0)rooms.delete(rn)},3600000)}});
});
const PORT=process.env.PORT||3000;
server.listen(PORT,()=>{console.log(`Ascendance 3.36.21 STABILITY / REGRESSION FOUNDATION running on port ${PORT}; persistent saves ${persistenceEnabled?'ENABLED':'DISABLED'} at ${DATA_DIR}`);persistLog(`START directory=${DATA_DIR} exists=${fs.existsSync(DATA_DIR)}`);if(persistenceEnabled){try{persistLog(`START files=${fs.readdirSync(DATA_DIR).join(',')||'(none)'}`)}catch(e){console.warn(`[PERSIST] START directory listing error: ${e.message}`)}}});
