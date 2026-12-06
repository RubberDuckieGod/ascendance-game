'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events'),WebSocket=require('ws');
const W=require('../public/enemy-world-v1074.js'),S=require('../public/status-rules-33627.js'),C=W.C;
const pause=ms=>new Promise(r=>setTimeout(r,ms)),copy=x=>structuredClone(x);
let processHandle,port,dir,roomSerial=0,commandSerial=0,eventSerial=0;const clients=[];

function fixture(id='E015',extra={}){
 const row=C.get(id),en={...copy(row),enemyId:id,enemyUid1074:'fixture-'+id,name:row.name,hp:row.hp,max:row.hp,conditions:[],enemyState1074:{},...extra.enemy};
 const g={round:1,phase:'Hero Phase',activeHero:'Lyra',partyHeroes:['Lyra','Aldric'],hero:{x:0,y:0},hp:12,maxHp:12,actions:0,conditions:[],heroDeck:[],heroHand:[],heroDiscard:[],
  lyra:{hp:8,maxHp:8,actions:0,x:0,y:0,conditions:[]},lyraDeck:[],lyraHand:[],lyraDiscard:[],
  equipped:{Lyra:{Accessory:[]},Aldric:{Accessory:[]}},inventory:{Lyra:[],Aldric:[]},levels:{Lyra:1,Aldric:1},xp:{Lyra:0,Aldric:0},gold:0,reputation:0,
  tiles:{'0,0':{id:'L001',name:'Origin',terrain:'Road',traits:[],edges:{E:1},visited:true,revealResolved:true,enc:false,enemies:[en]},
   '1,0':{id:'L003',name:'Road',terrain:'Road',traits:[],edges:{W:1,E:1},visited:true,revealResolved:true,enc:false,enemies:[]},
   '2,0':{id:'L004',name:'Road',terrain:'Road',traits:[],edges:{W:1},visited:true,revealResolved:true,enc:false,enemies:[]}},pool:[],searchDeck:[],encDeck:[],encDiscard:[],lootDeck:[],lootDiscard:[],
  campaign:{currentQuest:'Q002',activeEvent:'WE001',instanceId32537:'enemy-server-1074',day:1,downtime:false,questStatus:{Q002:'Available'},history:[],heroFates:{},q002:{resolved:false,wagons:[]}}};
 W.state(g).sourceHash=C.source.sha256;extra.setup?.(g,en);return g;
}
async function startServer(){
 processHandle=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let log='';
 for(const stream of [processHandle.stdout,processHandle.stderr])stream.on('data',data=>{log=(log+data).slice(-12000)});
 for(let n=0;n<150;n++){if(processHandle.exitCode!==null)throw Error(log);try{if((await fetch(`http://127.0.0.1:${port}/health`)).ok)return}catch(_){}await pause(30)}throw Error('Enemy test server startup deadline: '+log);
}
test.before(async()=>{dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-enemies-1074-'));port=await new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})});await startServer()});
test.after(async()=>{for(const c of clients)c.ws.terminate();if(processHandle?.exitCode===null){const end=once(processHandle,'exit');processHandle.kill('SIGTERM');await end}if(dir)fs.rmSync(dir,{recursive:true,force:true})});
async function connect(room,hero){
 const ws=new WebSocket(`ws://127.0.0.1:${port}/ws`),messages=[];ws.on('message',raw=>messages.push(JSON.parse(String(raw))));await once(ws,'open');
 const c={ws,room,hero,messages,send(type,data){const at=messages.length;ws.send(JSON.stringify({room,from:hero,type,data}));return at},async wait(at,p){for(let n=0;n<400;n++){const x=messages.slice(at).find(p);if(x)return x;await pause(10)}throw Error('Missing reply: '+messages.slice(at).map(m=>m.type+':'+(m.data?.reason||'')).join(','))},async rpc(type,op,args={}){const id=args.id||'ENEMY-CMD-'+(++commandSerial),at=this.send(type,{hero,round:1,sourceHash1074:C.source.sha256,op,...args,id});return this.wait(at,m=>m.data?.id===id&&/_(ACK|REJECTED)$/.test(m.type))},async canonical(){const at=this.send('REQUEST_STATE',{});return this.wait(at,m=>m.type==='ROOM_STATE')}};
 clients.push(c);return c;
}
async function room(id,extra={}){
 const name='ENEMY1074-'+(++roomSerial),a=await connect(name,extra.owner||'Lyra');let at=a.send('NEW_GAME_JOIN',{game:fixture(id,extra)});await a.wait(at,m=>m.type==='PARTY_LOBBY');const b=await connect(name,extra.peer||'Aldric');at=b.send('JOIN',{});await b.wait(at,m=>m.type==='PARTY_LOBBY');a.send('LOBBY_READY',{ready:true});b.send('LOBBY_READY',{ready:true});await a.wait(0,m=>m.type==='PARTY_LOBBY'&&m.data.players.length===2&&m.data.players.every(p=>p.ready));at=a.send('START_ADVENTURE',{});await a.wait(at,m=>m.type==='ADVENTURE_START');assert.equal((await a.rpc('TURN_COMMAND','CLAIM_TURN',{round:extra.round??1})).type,'TURN_COMMAND_ACK');return {a,b,name};
}
function one(g){return Object.values(g.tiles).flatMap(t=>t.enemies||[])[0]}

const dodgeRollCard={id:'H005-018',uid:'rowan-dodge-roll-physical-copy',name:'Dodge Roll',cost:0,speed:'Reaction',category:'Protection'};

function rowanDodgeFixture(g){
 const start=require('../public/quest-transition-rules-33626.js').starting('Rowan');
 Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
 g.partyHeroes=['Aldric','Rowan'];g.activeHero='Aldric';g.hero.x=2;
 g.heroRuntimeStates={Rowan:{hp:start.maxHp,maxHp:start.maxHp,x:0,y:0,actions:0,conditions:['Guarded'],
  hand:[copy(dodgeRollCard)],deck:[],discard:[]}};
 g.equipped.Rowan=start.equipment;g.inventory.Rowan=[];
}

async function resolvePrintedDodgeAttack(game,{accept,requestChoice,ballistas=false,target='Rowan',redirect}){
 const vm=require('node:vm'),root=path.resolve(__dirname,'../public');
 const index=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const runtime=fs.readFileSync(path.join(root,'enemy-runtime-v1074.js'),'utf8');
 const heroData=JSON.parse(index.match(/^const HERO_RUNTIME_DATA=(.*);$/m)[1]);
 const equipment=JSON.parse(index.match(/^const WORKBOOK_DATABASE=(.*);$/m)[1]).Equipment;
 const math=Object.create(Math);math.random=()=>ballistas?0:0.5;
 const prompts=[],log=[],options=()=>({});
 const enemy=one(game);
 if(enemy)W.activationStart(game,enemy);
 const box={g:game,W,S,B:W.B,Math:math,options,enemyAttack:null,num:value=>Number(value)||0,key:(x,y)=>`${x},${y}`,
  distance:(x1,y1,x2,y2)=>Math.abs(x1-x2)+Math.abs(y1-y2),G:()=>game,context:enemy=>W.context(game,enemy,options()),
  findE(enemy){const found=W.find(game,enemy),[x,y]=found.key.split(',').map(Number);return {x,y,t:game.tiles[found.key],en:enemy};},
  effAttack:enemy=>enemy.attack,enemyAttackValue322:()=>box.enemyAttack.attack,enemyArmorIgnore322:()=>box.enemyAttack.ignore,
  heroCanBeEnemyTarget:hero=>S.canEnemyTarget(game,hero),heroCurrentHp:hero=>S.body(game,hero).hp,heroDisplayName:hero=>hero,
  heroDefeated:hero=>S.body(game,hero).hp<=0,partyHeroes:()=>game.partyHeroes,isRuntimeHero:hero=>hero==='Rowan',
  runtimeHeroState:hero=>S.body(game,hero),heroHasCondition:(hero,condition)=>S.has(S.body(game,hero),condition),
  heroTarget(hero){return {id:hero,...S.position(game,hero)};},HERO_RUNTIME_DATA:heroData,
  equipmentArmor:hero=>Number(equipment.find(row=>row['Card ID']===game.equipped[hero]?.Armor)?.Armor||0),
  heroArmorValue:hero=>S.armorValue(S.body(game,hero),box.extraArmor(hero)),
  ascBattlefieldSupport1071:require('../public/battlefield-support-v1071.js'),
  ascHealingSummonsRules33627:require('../public/healing-summons-rules-33627.js'),
  ascApprenticeWand1061:require('../public/apprentice-wand-1061.js'),Tower:require('../public/tower-shield-1061.js'),
  ascDodgeRoll1061:require('../public/dodge-roll-1061.js'),crypto:require('node:crypto'),
  boundObjectiveRoom:()=>!!requestChoice,online:()=>!!requestChoice,mpConnected:()=>!!requestChoice,
  mpMode:requestChoice?'remote':'local',roomEquipmentDamage:requestChoice,equipmentPhaseId:()=>'active-test-job',
  enemyTurns:enemy?[{enemy,game,id:enemy.enemyState1074.activationToken}]:[],enemyTurnHistory1061:new WeakMap(),enemyEntryRoutes1074:new WeakMap(),
  confirm(prompt){prompts.push(prompt);return accept;},log:line=>log.push(line),
  suppressed:()=>false,locationGrantsCover:()=>false,hasCond:S.has,postDamageCounters1061:{},
  async knightsLongswordRedirect1061(_game,enemy,victim,damage,range){
   if(redirect)return redirect({enemy,victim,damage,range,hitId:box.enemyHitId1061(enemy)});
  },async arcaneBarrierChoice1061(){},async settleShadowReactions(){},
  sanctuaryReduce:(_hero,damage)=>damage,seraphineIntercession:(_hero,damage)=>damage,
  resolvedHeroDamage(_enemy,_location,target,damage){return {dealt:S.heroDamage(game,target.id,damage,{isAttack:true,meleeAttack:true})};},
  sourceEffects:(enemy,hook,args,extra)=>W.run(game,enemy,hook,args,extra),
  async drain(){},async lyraUncannyAfter1061(){},lavaVentAfterEnemyAttack(){},
 };
 box.window=box;
 const ctx=vm.createContext(box),take=(source,start,next)=>source.slice(source.indexOf(start),source.indexOf(next,source.indexOf(start)+start.length));
 for(const source of [
  take(index,'function extraArmor(', 'function extraAttack('),
  take(index,'function discardExtraCard(', 'function ensureFullHeroState('),
  take(index,'function extraCardInHand(', 'function extraBasicAttackAgainst('),
  take(index,'function extraReactionOffer(', 'async function extraEnemyEntryReactionWindow('),
  take(runtime,'async function resolveAttack(', 'async function knightsLongswordRedirect1061('),
  take(runtime,'async function dodgeRollReaction1061(', 'async function phaseShiftAttackChoice1061('),
  take(runtime,'function enemyHitId1061(', 'async function postDamageCounter1061('),
 ])vm.runInContext(source,ctx);
 if(ballistas){
  box.q3231=()=>game.campaign.genericQuest;
  box.questTileEntry=id=>{const [key,t]=Object.entries(game.tiles).find(([,tile])=>tile.id===id),[x,y]=key.split(',').map(Number);return {x,y,t};};
  box.heroCandidates=()=>W.B.legalHeroes(W.context(game,null));
  box.damageHeroBy=(hero,damage,label)=>log.push(`${label}: ${hero} takes ${S.heroDamage(game,hero,damage)} damage.`);
  box.ascEnemyRuntime1074={q010DodgeRoll1061:box.q010DodgeRoll1061,async q010BallistaRedirect1061(){},finishDodgeRoll1061:box.finishDodgeRoll1061};
  vm.runInContext(take(index,'const Q010_STATS_3231=', 'function q3231(')+
   take(index,'async function q010BallistaFire3231(', 'const _genericQuestEndWorldPhase3231='),ctx);
  await box.q010BallistaFire3231();
 }else await box.resolveAttack(enemy,box.heroTarget(target),{ability:'E001.BasicAttack'});
 return {log,prompts};
}

test('H005-018 typed Dodge Roll applies one Guarded before the Attack and restores prior Guarded unchanged',async t=>{
 for(const [prior,accept,health] of [[true,false,5],[true,true,5],[false,true,5],[false,false,4]]){
  const game=fixture('E001',{setup:rowanDodgeFixture}),rowan=S.body(game,'Rowan');
  if(prior)S.recordApplication(rowan,'Guarded',{round:game.round,duration:'Until the end of your next activation.',sourceHero:'Aldric',sourceToken:'prior-guard'});
  else rowan.conditions=[];
  const priorDuration=copy(rowan.statusDurations33628?.Guarded);
  game.phase='World Phase';
  const played=await resolvePrintedDodgeAttack(game,{accept});
  assert.equal(played.prompts.length,1);
  assert.match(played.prompts[0],/targets Rowan/);
  assert.equal(rowan.hp,health,played.log.join('\n'));
  assert.equal(rowan.actions,0);
  assert.equal(S.has(rowan,'Guarded'),prior);
  assert.deepEqual(rowan.statusDurations33628?.Guarded,priorDuration);
  assert.deepEqual(rowan.discard.map(card=>card.uid),accept?[dodgeRollCard.uid]:[]);
  t.diagnostic(played.log.join('\n'));
 }
});

function rowanBallistaFixture(game){
 rowanDodgeFixture(game);
 S.body(game,'Rowan').conditions=[];
 Object.assign(game.tiles['0,0'],{id:'L020',name:'Goblin Fortress Gate',revealed:true,enemies:[]});
 Object.assign(game.campaign,{currentQuest:'Q010',activeEvent:'WE004',questStatus:{Q010:'Available'},
  genericQuest:{id:'Q010',flags:{q010Setup:true},counters:{ballistas:[8,8],gateHp:12,ballistaRepairPending:-1}}});
}

test('H005-018 Q010 Fortress Gate Ballistas spend Dodge Roll on the first Attack only',async t=>{
 const game=fixture('E001',{setup:rowanBallistaFixture}),rowan=S.body(game,'Rowan');
 game.phase='World Phase';
 const played=await resolvePrintedDodgeAttack(game,{accept:true,ballistas:true});
 assert.equal(played.prompts.length,1);
 assert.match(played.prompts[0],/Fortress Gate Ballista 1 targets Rowan/);
 assert.deepEqual(played.log.filter(line=>line.startsWith('Q010 Ballista')), [
  'Q010 Ballista 1 (1+4 vs Armor 3): Rowan takes 2 damage.',
  'Q010 Ballista 2 (1+4 vs Armor 2): Rowan takes 3 damage.',
 ]);
 assert.equal(rowan.hp,4);
 assert.equal(rowan.actions,0);
 assert.equal(S.has(rowan,'Guarded'),false);
 assert.deepEqual(rowan.discard,[dodgeRollCard]);
 t.diagnostic(played.log.join('\n'));
});

test('H005-018 authenticated Q010 Ballista matches its nearest target and settles Rowan’s physical choice once',async t=>{
 const rules=require('../public/dodge-roll-1061.js');
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:'Rowan',setup:rowanBallistaFixture});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const start=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(start,message=>message.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,rowan=S.body(game,'Rowan'),round=game.round;
 assert.equal(W.q010BallistaShot(game,0).victim,'Rowan');
 const actions=rowan.actions;
 game.phase='World Phase';
 const played=await resolvePrintedDodgeAttack(game,{ballistas:true,async requestChoice(hero,_phase,field,request){
  const payload={targetId:hero,sourceUid:request.enemyId,phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,[field]:request};
  const resultFor=id=>message=>message.data?.id===id&&/^ENEMY_CHOICE_(RESULT|REJECTED)1074$/.test(message.type);
  const rejected=await a.wait(a.send('ENEMY_CHOICE_REQUEST1074',{...payload,id:'DODGE-WRONG-SLOT',[field]:{...request,ballistaIndex:1}}),resultFor('DODGE-WRONG-SLOT'));
  assert.equal(rejected.data.optionId,'decline');
  const id='DODGE-ACTUAL-BALLISTA',offerAt=b.messages.length;
  const resultAt=a.send('ENEMY_CHOICE_REQUEST1074',{...payload,id});
  const offered=await b.wait(offerAt,message=>message.type==='ENEMY_CHOICE_OFFER1074'&&message.data.id===id);
  assert.match(offered.data.prompt,/Fortress Gate Ballista 1 targets Rowan/);
  const response={id,optionId:'dodge'};
  assert.equal((await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',response),resultFor(id))).type,'ENEMY_CHOICE_REJECTED1074');
  b.send('ENEMY_CHOICE_RESPONSE1074',response);
  const approved=(await a.wait(resultAt,message=>message.type==='ENEMY_CHOICE_RESULT1074'&&message.data.id===id)).data;
  assert.equal(approved.answeredBy,'Rowan');
  return approved;
 }});
 assert.deepEqual(played.prompts,[]);
 assert.equal(rowan.hp,4);
 assert.equal(rowan.actions,actions);
 assert.equal(S.has(rowan,'Guarded'),false);
 Object.assign(game,{round:round+1,phase:'Hero Phase'});
 const result=await a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:round,state}),
  message=>/^ROUND_RESOLVE_(ACK|REJECTED)$/.test(message.type));
 assert.equal(result.type,'ROUND_RESOLVE_ACK',result.data.reason);
 const saved=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.equal(S.body(saved,'Rowan').hp,4);
 assert.equal(rules.active(S.body(saved,'Rowan')),false);
 assert.deepEqual(S.body(saved,'Rowan').discard,[dodgeRollCard]);
 t.diagnostic(played.log.join('\n'));
});

test('H005-018 supports the defined Reach Attack and never offers to an ineligible Hero',()=>{
 const rules=require('../public/dodge-roll-1061.js'),roomRules=require('../server/dodge-roll-1061.js');
 const game=fixture('E102',{setup:rowanDodgeFixture}),enemy=one(game),rowan=S.body(game,'Rowan');
 enemy.roomEnemyId3301='dodge-reach';rowan.x=1;
 const hitId=`${W.phaseToken(game)}:${W.uid(game,enemy)}:1/1`;
 const request={enemyId:enemy.roomEnemyId3301,enemyKey:'0,0',hitId,cardUid:dodgeRollCard.uid};
 assert.deepEqual(roomRules.offer(game,request),{enemyId:request.enemyId,hitId,cardUid:dodgeRollCard.uid});
 assert.equal(rules.offer(game,'another-physical-copy'),null);
 rowan.conditions.push('Stunned');
 assert.equal(rules.offer(game),null);
 assert.equal(roomRules.offer(game,request),null);
 rowan.conditions=['Guarded'];rowan.hp=0;
 assert.equal(rules.offer(game),null);
});

test('H005-018 only offers after Rowan accepts a legal Hold the Line redirection of the same typed Attack',async t=>{
 const Sword=require('../public/knights-longsword-1061.js'),{a,b,name}=await room('E001',{owner:'Aldric',peer:'Rowan',setup(game){
  rowanDodgeFixture(game);
  game.hero.x=0;game.hp=8;
  game.heroRuntimeStates.Rowan.conditions=[];game.equipped.Rowan.Weapon='EQ005';
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const at=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(at,message=>message.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,enemy=one(game),rowan=S.body(game,'Rowan'),round=game.round;
 const context=W.context(game,enemy);
 assert.equal(W.A.actionPlan(context,W.B.chooseTarget(context)).attacks[0]?.targetId,'Aldric');
 const originalHp=game.hp,actions=rowan.actions;
 const sourceUid=enemy.roomEnemyId3301;
 const ask=(id,fields)=>a.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:job.phaseTxnId,targetId:'Rowan',sourceUid,
  sourceHash1074:C.source.sha256,...fields});
 const answer=(at,id)=>a.wait(at,message=>message.data?.id===id&&/^ENEMY_CHOICE_(RESULT|REJECTED)1074$/.test(message.type));
 const ownerAccept=async(id,fields,optionId)=>{
  const offerAt=b.messages.length,requestAt=ask(id,fields);
  await b.wait(offerAt,message=>message.type==='ENEMY_CHOICE_OFFER1074'&&message.data.id===id);
  b.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId});
  const result=await answer(requestAt,id);
  assert.equal(result.data.answeredBy,'Rowan',result.data.reason);
  return result.data;
 };
 let redirectHit;
 game.phase='World Phase';
 const played=await resolvePrintedDodgeAttack(game,{target:'Aldric',async redirect({victim,damage,range,hitId}){
  redirectHit=hitId;
  const early='ROWAN-DODGE-BEFORE-REDIRECT';
  const denied=await answer(ask(early,{dodgeRoll1061:{cardUid:dodgeRollCard.uid,enemyId:sourceUid,enemyKey:'0,0',hitId}}),early);
  assert.equal(denied.data.optionId,'decline');
  const proof={victim,sourceId:sourceUid,sourceKey:'0,0',damage,range,hitId,actions:rowan.actions};
  const accepted=await ownerAccept('ROWAN-TAKES-ATTACK',{holdTheLine1061:proof},'redirect');
  assert.deepEqual(Sword.accept(game,'Rowan',proof),accepted.holdTheLine);
  return 'Rowan';
 },async requestChoice(hero,_phase,field,request){
  assert.equal(hero,'Rowan');assert.equal(request.hitId,redirectHit);
  return ownerAccept('ROWAN-DODGES-REDIRECTED-ATTACK',{[field]:request},'dodge');
 }});
 assert.deepEqual(played.prompts,[]);
 assert.equal(game.hp,originalHp);
 assert.equal(rowan.hp,5);
 assert.equal(rowan.actions,actions-1);
 assert.equal(S.has(rowan,'Guarded'),false);
 Object.assign(game,{round:round+1,phase:'Hero Phase'});
 const settled=await a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:round,state}),
  message=>/^ROUND_RESOLVE_(ACK|REJECTED)$/.test(message.type));
 assert.equal(settled.type,'ROUND_RESOLVE_ACK',settled.data.reason);
 const saved=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.equal(saved.hp,originalHp);
 assert.equal(S.body(saved,'Rowan').hp,5);
 assert.deepEqual(S.body(saved,'Rowan').discard,[dodgeRollCard]);
 assert.equal(Sword.uses(saved)[0].hitId,redirectHit);
 t.diagnostic(played.log.join('\n'));
});

for(const accept of [true,false])test(`H005-018 room lets only Rowan ${accept?'accept':'decline'} the current physical Dodge Roll`,async t=>{
 const rules=require('../public/dodge-roll-1061.js');
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:'Rowan',setup:rowanDodgeFixture});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const start=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(start,message=>message.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,rowan=S.body(game,'Rowan'),round=game.round;
 assert.equal(S.has(rowan,'Guarded'),true);
 assert.equal(rowan.hand[0].uid,dodgeRollCard.uid);
 const actions=rowan.actions,priorDuration=copy(rowan.statusDurations33628?.Guarded);
 let owner=b,receipt;
 game.phase='World Phase';
 const played=await resolvePrintedDodgeAttack(game,{async requestChoice(hero,_phase,field,request){
  assert.equal(hero,'Rowan');assert.equal(field,'dodgeRoll1061');
  const payload={targetId:hero,sourceUid:request.enemyId,phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,[field]:request};
  const resultFor=id=>message=>message.data?.id===id&&/^ENEMY_CHOICE_(RESULT|REJECTED)1074$/.test(message.type);
  const invalid='DODGE-WRONG-LOCATION';
  const denied=await a.wait(a.send('ENEMY_CHOICE_REQUEST1074',{...payload,id:invalid,[field]:{...request,enemyKey:'1,0'}}),resultFor(invalid));
  assert.equal(denied.data.optionId,'decline');
  const id='DODGE-ACTUAL-ATTACK',offerAt=owner.messages.length;
  const resultAt=a.send('ENEMY_CHOICE_REQUEST1074',{...payload,id});
  const offered=await owner.wait(offerAt,message=>message.type==='ENEMY_CHOICE_OFFER1074'&&message.data.id===id);
  assert.equal(offered.data.hero,'Rowan');
  const response={id,optionId:accept?'dodge':'decline'};
  const wrong=await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',response),resultFor(id));
  assert.equal(wrong.type,'ENEMY_CHOICE_REJECTED1074');
  if(accept){
   const token=(await owner.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
   const closed=once(owner.ws,'close');owner.ws.terminate();await closed;
   owner=await connect(name,'Rowan');
   const rejoinAt=owner.send('JOIN',{rejoinToken3321:token});
   await owner.wait(rejoinAt,message=>message.type==='ENEMY_CHOICE_OFFER1074'&&message.data.id===id);
  }
  owner.send('ENEMY_CHOICE_RESPONSE1074',response);
  receipt=(await a.wait(resultAt,message=>message.type==='ENEMY_CHOICE_RESULT1074'&&message.data.id===id)).data;
  const replay=await owner.wait(owner.send('ENEMY_CHOICE_RESPONSE1074',response),
   message=>message.type==='ENEMY_CHOICE_RESPONSE_ACK1074'&&message.data.id===id);
  assert.equal(replay.data.duplicate,true);
  assert.equal(receipt.answeredBy,'Rowan');
  return receipt;
 }});
 assert.deepEqual(played.prompts,[]);
 assert.equal(rowan.hp,5);
 assert.equal(rowan.actions,actions);
 assert.deepEqual(rowan.statusDurations33628?.Guarded,priorDuration);
 Object.assign(game,{round:round+1,phase:'Hero Phase'});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:round,state}),
  message=>/^ROUND_RESOLVE_(ACK|REJECTED)$/.test(message.type));
 const file=path.join(dir,name+'.json');
 if(accept){
  const proof=game[rules.proofField];delete game[rules.proofField];
  assert.match((await commit()).data.reason,/finish exactly the approved Dodge Roll/);
  game[rules.proofField]=proof;
  const [discarded]=rowan.discard.splice(0);
  assert.match((await commit()).data.reason,/discard the approved physical Dodge Roll/);
  rowan.discard.push(discarded);
  fs.mkdirSync(file+'.tmp');
  try{assert.match((await commit()).data.reason,/Dodge Roll could not be saved/i);}
  finally{fs.rmdirSync(file+'.tmp');}
  assert.equal(S.body((await owner.canonical()).data.game,'Rowan').hand[0].uid,dodgeRollCard.uid);
 }
 const result=await commit();
 assert.equal(result.type,'ROUND_RESOLVE_ACK',result.data.reason);
 for(const saved of [(await owner.canonical()).data.game,JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
  assert.equal(S.body(saved,'Rowan').hp,5);
  assert.equal(S.has(S.body(saved,'Rowan'),'Guarded'),true);
  assert.deepEqual(S.body(saved,'Rowan').discard.map(card=>card.uid),accept?[dodgeRollCard.uid]:[]);
  assert.deepEqual(S.body(saved,'Rowan').hand.map(card=>card.uid),accept?[]:[dodgeRollCard.uid]);
  assert.equal(saved[rules.proofField],undefined);
 }
 t.diagnostic(played.log.join('\n'));
});

async function starterAttackRoom(id,setup,hero='Lucien'){
 const name='STARTER-ATTACK-'+id,file=path.join(dir,name+'.json');
 const start=require('../public/quest-transition-rules-33626.js').starting(hero);
 const seed=fixture('E025',{enemy:{hp:35,max:35},setup(g,enemy){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=[hero,'Aldric'];g.activeHero=hero;g.hero.x=2;
  g.heroRuntimeStates={[hero]:{hp:start.maxHp,maxHp:start.maxHp,x:0,y:0,actions:3,conditions:[],hand:[],deck:[],discard:[]}};
  g.equipped[hero]=start.equipment;
  g.inventory[hero]=[];
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:hero,
   actions:{[hero]:3,Aldric:0},passed:{},started:{[hero]:true,Aldric:false},startSeqByHero:{[hero]:1,Aldric:0},activationSeq:1,seq:1};
  setup(g,enemy);
 }});
 fs.writeFileSync(file,JSON.stringify({room:name,state:{adventureStarted32723:true,game:seed}}));
 const a=await connect(name,hero),b=await connect(name,'Aldric');
 for(const client of [a,b])await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const canonical=async(client=b)=>(await client.canonical()).data.game;
 const restored=async()=>{
  const token=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token,closed=once(a.ws,'close');
  a.ws.terminate();await closed;
  const client=await connect(name,hero);
  await client.wait(client.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
  return canonical(client);
 };
 const pay=async(reason='basic-attack-payment',cost=1)=>{
  const result=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-cost,reason,combatPending33621:reason==='basic-attack-payment'});
  assert.equal(result.type,'TURN_COMMAND_ACK',result.data.reason);
 };
 const attack=async(tileKey,damage,card)=>{
  if(card)await pay('card-action-payment',card.cost);else await pay();
  const state=await canonical(),target=state.tiles[tileKey].enemies[0],enemyId=target.roomEnemyId3301;
  const ranged=W.key(S.position(state,hero))!==tileKey,id='starter-attack-'+(++eventSerial);
  const result=await a.rpc('COMBAT_COMMAND','',{id,changes:[{enemyId,hpDelta:-damage}],enemyEvents1074:[{
   enemyId,incoming:damage,afterDamage:damage,beforeState:target.enemyState1074,
   attack:{attackerId:hero,attackerKind:'hero',isAttack:true,ranged,melee:!ranged,eventId:id,
    ...(card?{equipmentCard1061:card.id,equipmentCardUid1061:card.uid,damageType:card.keywords}:{})}}]});
  assert.equal(result.type,'COMBAT_COMMAND_ACK',result.data.reason);
  return id;
 };
 const move=async(fromKey,toKey)=>{
  await pay('move');
  const [x,y]=toKey.split(',').map(Number);
  const result=await a.rpc('HERO_COMMAND','',{changes:[{hero,to:{x,y}}],enemyMoves1074:[{
   hero,fromKey,toKey,forced:false,ordinaryPaid1061:true,surcharge:0,entryHpDelta:0}]});
  assert.equal(result.type,'HERO_COMMAND_ACK',result.data.reason);
 };
 return {a,b,hero,name,file,canonical,restored,attack,move};
}
const starterUsed=(g,h,id)=>g.enemyRules1074?.receipts?.starterAttackBonuses1061?.[h]?.[id];

for(const weapon of ['EQ054','EQ057','EQ058'])for(const mode of ['same','distinct'])
test(`${weapon} stock Twin Blades settles the legal ${mode} Crossbow Basics`,async()=>{
 const A=require('../public/enemy-hero-attack-v1074.js'),hero='Lyra';
 const card={id:'H002-004',uid:'H002-004-0',name:'Twin Blades',copies:2,cost:2,speed:'Action',impl:true};
 const ballista=weapon==='EQ058',ordinary=weapon==='EQ057',barrier={name:'Barrier',remaining:2};
 const {a,canonical,restored}=await starterAttackRoom('TWIN-CROSSBOW-'+(++roomSerial),(g,enemy)=>{
  delete g.heroRuntimeStates;
  g.lyra.actions=3;g.lyraHand=[card];g.equipped.Lyra={Weapon:weapon};
  Object.assign(enemy,{hp:24,max:24,armor:ballista?12:4,conditions:ballista?[barrier]:[]});
  if(mode==='distinct')g.tiles['0,0'].enemies.push({...copy(enemy),enemyUid1074:'crossbow-twin-second'});
 },hero);
 const before=await canonical(),targets=before.tiles['0,0'].enemies.map(enemy=>enemy.roomEnemyId3301),trial=copy(before);
 const count=ordinary?2:1;
 const event=(g,index)=>{
  const enemyId=targets[mode==='same'?0:index],target=W.find(g,enemyId,false).en;
  const attack={attackerId:hero,attackerKind:'hero',isAttack:true,melee:true,ranged:false,weaponAttack:ballista,
   equipmentCard1061:card.id,equipmentAttackId:'HA1074-'+(index+1),eventId:'crossbow-twin-'+index,
   damageType:ballista?'Force':'Physical',...(ordinary?{}:{weaponId:weapon}),
   ...(ballista?{arcaneBallista1061:{copy:weapon,cardUid:card.uid}}:{})};
  const withoutBonus=A.preview(g,hero,{key:'0,0'}).attackValue-W.effectiveEnemyArmor(g,target,attack)-Number(index===1&&mode==='same');
  const incoming=Math.max(1,withoutBonus),beforeState=copy(target.enemyState1074);
  attack.twinBlades1061={withoutBonus,minimum:1};
  return {enemyId,beforeState,incoming,afterDamage:Math.min(target.hp,incoming),attack};
 };
 const first=event(trial,0);
 assert.equal(first.incoming,ballista?10:ordinary?5:7);
 assert.equal(W.damageEnemy(trial,W.find(trial,first.enemyId,false).en,first.incoming,first.attack).damage,first.afterDamage);
 const second=event(trial,1),events=count===2?[first,second]:[first];
 const claim={cardUid:card.uid,mode,targets};
 const settle=(hits)=>a.rpc('COMBAT_COMMAND','',{enemyEvents1074:hits,
  weaponAttack33621:{twinBlades1061:claim},changes:targets.flatMap(enemyId=>{
   const total=hits.filter(hit=>hit.enemyId===enemyId).reduce((sum,hit)=>sum+hit.afterDamage,0);
   return total?[{enemyId,hpDelta:-total}]:[];
  })});
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2,combatPending33621:true,
  reason:'twin-blades-attack-payment:'+card.uid})).type,'TURN_COMMAND_ACK');
 const payment=W.state(await canonical()).heroActionSpends.Lyra;
 assert.equal(payment.twinBladesPaid1061,card.uid);
 assert.equal(payment.arcaneBallistaPaid1061,undefined);
 assert.equal(payment.explosiveBoltPaid1061,undefined);
 if(!ordinary)assert.match((await settle([first,second])).data.reason,ballista?/Exhausted/:/Reload the Heavy Crossbow/);
 if(ballista){
  const wrongCopy={...first,attack:{...first.attack,arcaneBallista1061:{copy:'EQ058:copy:other',cardUid:card.uid}}};
  assert.match((await settle([wrongCopy])).data.reason,/exact equipped Arcane Ballista/);
  const physical={...first,attack:{...first.attack,damageType:'Physical',weaponId:undefined,arcaneBallista1061:undefined}};
  assert.match((await settle([physical])).data.reason,/exact equipped Arcane Ballista/);
 }
 const done=await settle(events);
 assert.equal(done.type,'COMBAT_COMMAND_ACK',done.data.reason);
 for(const save of [await canonical(),await restored()]){
  assert.equal(save.lyra.actions,1);
  assert.deepEqual(save.lyraHand,[]);
  assert.deepEqual(save.lyraDiscard.map(entry=>entry.uid),[card.uid]);
  assert.equal(A.crossbowUnloaded(save,hero),weapon==='EQ054');
  assert.equal(A.arcaneBallistaExhausted(save,hero),ballista);
  for(const enemyId of targets){
   const enemy=W.find(save,enemyId,false).en;
   assert.equal(enemy.hp,24-events.filter(hit=>hit.enemyId===enemyId).reduce((sum,hit)=>sum+hit.afterDamage,0));
   assert.deepEqual(enemy.conditions,ballista?[barrier]:[]);
  }
 }
});

for(const weapon of ['EQ054','EQ057','EQ058'])test(`${weapon} unavailable stock Twin Blades preserves both Actions and the card`,async()=>{
 const A=require('../public/enemy-hero-attack-v1074.js'),hero='Lyra';
 const card={id:'H002-004',uid:'H002-004-0',name:'Twin Blades',copies:2,cost:2,speed:'Action',impl:true};
 const {a,canonical}=await starterAttackRoom('TWIN-UNAVAILABLE-'+(++roomSerial),g=>{
  delete g.heroRuntimeStates;
  g.lyra.actions=3;g.lyraHand=[card];g.equipped.Lyra={Weapon:weapon};
  g[weapon==='EQ058'?A.arcaneBallistaField:A.explosiveCrossbowField]={[weapon]:true};
 },hero);
 const paid=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2,combatPending33621:true,
  reason:'twin-blades-attack-payment:'+card.uid});
 assert.equal(paid.type,'TURN_COMMAND_REJECTED',paid.data.reason);
 assert.match(paid.data.reason,weapon==='EQ058'?/Exhausted/:/Reload the .*Crossbow/);
 const saved=await canonical();
 assert.equal(saved.lyra.actions,3);
 assert.deepEqual(saved.lyraHand,[card]);
 assert.deepEqual(saved.lyraDiscard,[]);
});

for(const [weapon,mode,firstHp,boostHit,ally] of [
 ['EQ133','same',24,0],['EQ133','same',1,0],['EQ133','distinct',1,1],['EQ133','distinct',24,null],
 ['EQ134','same',24,0],['EQ134','distinct',24,0],['EQ134','distinct',24,null,true],
])test(`${weapon} uses the first eligible Basic in paid Twin Blades (${mode}, ${firstHp} HP${ally?', ally':''})`,async()=>{
 const card={id:'H002-004',uid:'physical-twin-blades',name:'Twin Blades',cost:2,speed:'Action'};
 const {a,b,canonical,restored}=await starterAttackRoom('TWIN-'+(++roomSerial),(g,enemy)=>{
  delete g.heroRuntimeStates;
  g.lyra.actions=mode==='same'&&weapon==='EQ134'?2:3;
  g.roomAuthority3300.actions.Lyra=g.lyra.actions;
  g.lyraHand=[card];
  g.equipped.Lyra={Weapon:weapon};
  g.hero.x=ally?0:2;
  enemy.hp=enemy.max=firstHp;
  if(mode==='distinct')g.tiles['0,0'].enemies.push({...copy(enemy),enemyUid1074:'twin-other-target',hp:24,max:24});
 },'Lyra');
 const before=await canonical(),initial=before.tiles['0,0'].enemies;
 const selected=mode==='same'?Array(firstHp===1?1:2).fill(initial[0]):initial;
 const targets=initial.map(enemy=>enemy.roomEnemyId3301);
 const trial=copy(before);
 const enemyEvents1074=selected.map((enemy,i)=>{
  const damage=i===1&&mode==='same'?3:4,target=W.find(trial,enemy.roomEnemyId3301,false).en;
  const attack={attackerId:'Lyra',attackerKind:'hero',isAttack:true,melee:true,ranged:false,
   equipmentCard1061:card.id,equipmentAttackId:'HA1074-'+(i+1),eventId:'twin-blades-'+i,
   twinBlades1061:{withoutBonus:damage,minimum:1}};
  const beforeState=copy(target.enemyState1074);
  const hit=W.damageEnemy(trial,target,damage+Number(i===boostHit),attack);
  assert.equal(hit.damage,i===0?Math.min(firstHp,damage+Number(i===boostHit)):damage+Number(i===boostHit));
  return {enemyId:enemy.roomEnemyId3301,beforeState,incoming:damage,afterDamage:hit.damage,attack};
 });
 const claim={cardUid:card.uid,mode,targets};
 const changes=initial.map(enemy=>{
  const total=enemyEvents1074.filter(ev=>ev.enemyId===enemy.roomEnemyId3301).reduce((sum,ev)=>sum+ev.afterDamage,0);
  return {enemyId:enemy.roomEnemyId3301,hpDelta:-Math.min(enemy.hp,total),remove:enemy.hp<=total};
 });
 const settle=(owner,events=enemyEvents1074,weaponAttack33621={twinBlades1061:claim})=>
  owner.rpc('COMBAT_COMMAND','',{enemyEvents1074:events,weaponAttack33621,changes});
 assert.equal((await settle(b)).type,'COMBAT_COMMAND_REJECTED');
 assert.equal((await settle(a)).type,'COMBAT_COMMAND_REJECTED');
 const payment=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{
  delta:-2,reason:'twin-blades-attack-payment:'+card.uid,combatPending33621:true});
 assert.equal(payment.type,'TURN_COMMAND_ACK',payment.data.reason);
 if(enemyEvents1074.length===2){
  const forged=copy(enemyEvents1074);
  forged[1].attack.equipmentAttackId=forged[0].attack.equipmentAttackId;
  assert.equal((await settle(a,forged)).type,'COMBAT_COMMAND_REJECTED');
  assert.equal((await settle(a,enemyEvents1074.slice(0,1))).type,'COMBAT_COMMAND_REJECTED');
 }
 const extra=copy(enemyEvents1074),repeated=extra.at(-1);
 extra.push({...copy(repeated),attack:{...repeated.attack,eventId:'third',equipmentAttackId:'HA1074-3'}});
 assert.equal((await settle(a,extra)).type,'COMBAT_COMMAND_REJECTED');
 const accepted=await settle(a);
 assert.equal(accepted.type,'COMBAT_COMMAND_ACK',accepted.data.reason);
 assert.equal((await settle(a)).type,'COMBAT_COMMAND_REJECTED');
 for(const save of [await canonical(),await restored()]){
  assert.equal(save.lyra.actions,before.lyra.actions-2);
  assert.deepEqual(save.lyraHand,[]);
  assert.equal(save.lyraDiscard.filter(row=>row.uid===card.uid).length,1);
  assert.deepEqual(starterUsed(save,'Lyra',weapon),boostHit===null?undefined:{round:1,eventId:'twin-blades-'+boostHit});
  const current=save.tiles['0,0'].enemies;
  const expected=initial.flatMap((enemy,i)=>{
   const hp=enemy.hp+changes[i].hpDelta;
   return hp>0?[[enemy.roomEnemyId3301,hp]]:[];
  });
  assert.deepEqual(current.map(enemy=>[enemy.roomEnemyId3301,enemy.hp]),expected);
 }
});


for(const selection of [[1],[2,0]])test(`H002-004 settles selected local targets ${selection} without starter equipment`,async()=>{
 const card={id:'H002-004',uid:'twin-choice-card',name:'Twin Blades',cost:2,speed:'Action'};
 const {a,canonical,restored}=await starterAttackRoom('PRINTED-TWIN-'+(++roomSerial),(g,enemy)=>{
  delete g.heroRuntimeStates;
  g.lyra.actions=3;
  g.lyraHand=[card];
  g.equipped.Lyra={Weapon:'EQ014'};
  const other=(suffix,extra={})=>({...copy(enemy),enemyUid1074:'twin-'+suffix,...extra});
  g.tiles['0,0'].enemies.push(other('second'),other('third'),other('hidden',{conditions:['Hidden']}));
  g.tiles['1,0'].enemies=[other('remote')];
 },'Lyra');
 const opened=await canonical(),local=opened.tiles['0,0'].enemies;
 const approved=selection.map(index=>local[index]);
 const targetIds=approved.map(enemy=>enemy.roomEnemyId3301);
 const weaponAttack33621={twinBlades1061:{cardUid:card.uid,mode:'distinct',targets:targetIds}};
 const enemyEvents1074=approved.map((enemy,index)=>({
  enemyId:enemy.roomEnemyId3301,beforeState:enemy.enemyState1074,incoming:4,afterDamage:4,
  attack:{attackerId:'Lyra',attackerKind:'hero',isAttack:true,melee:true,ranged:false,
   equipmentCard1061:card.id,equipmentAttackId:'HA1074-'+(index+1),eventId:'twin-choice-'+index,
   twinBlades1061:{withoutBonus:4,minimum:1}},
 }));
 const changes=approved.map(enemy=>({enemyId:enemy.roomEnemyId3301,hpDelta:-4}));
 const pay=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2,reason:'twin-blades-attack-payment:'+card.uid,combatPending33621:true});
 assert.equal(pay.type,'TURN_COMMAND_ACK',pay.data.reason);
 const submit=targets=>a.rpc('COMBAT_COMMAND','',{enemyEvents1074,changes,
  weaponAttack33621:{twinBlades1061:{...weaponAttack33621.twinBlades1061,targets}}});
 for(const targets of [
  [opened.tiles['1,0'].enemies[0].roomEnemyId3301],[local[3].roomEnemyId3301],
  [targetIds[0],targetIds[0]],local.slice(0,3).map(enemy=>enemy.roomEnemyId3301),
 ]){
  assert.match((await submit(targets)).data.reason,/separate Basic Attacks/);
 }
 const done=await submit(targetIds);
 assert.equal(done.type,'COMBAT_COMMAND_ACK',done.data.reason);
 for(const state of [await canonical(),await restored()]){
  assert.equal(state.lyra.actions,1);
  assert.deepEqual(state.lyraHand,[]);
  assert.equal(state.lyraDiscard.filter(row=>row.uid===card.uid).length,1);
  assert.deepEqual(state.tiles['0,0'].enemies.map(enemy=>enemy.hp),local.map((enemy,index)=>enemy.hp-(selection.includes(index)?4:0)));
  assert.equal(state.tiles['1,0'].enemies[0].hp,opened.tiles['1,0'].enemies[0].hp);
 }
});

test('H002-004 settles the last legal Basic without allowing a third EQ114 Attack in the turn',async()=>{
 const card={id:'H002-004',uid:'twin-after-warg-shot',name:'Twin Blades',cost:2,speed:'Action'};
 const {a,attack,canonical,restored}=await starterAttackRoom('TWIN-SLOW-RELOAD',g=>{
  delete g.heroRuntimeStates;
  g.lyra.actions=3;
  g.lyraHand=[card];
  g.equipped.Lyra={Weapon:'EQ114'};
 },'Lyra');
 await attack('0,0',4);
 const opened=await canonical(),target=one(opened),enemyId=target.roomEnemyId3301;
 assert.equal(W.wargHunterAttacksRemaining(opened,'Lyra'),1);
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{
  delta:-2,reason:'twin-blades-attack-payment:'+card.uid,combatPending33621:true,
 })).type,'TURN_COMMAND_ACK');
 const first={enemyId,beforeState:target.enemyState1074,incoming:4,afterDamage:4,
  attack:{attackerId:'Lyra',attackerKind:'hero',isAttack:true,melee:true,ranged:false,
   equipmentCard1061:card.id,equipmentAttackId:'HA1074-1',eventId:'warg-twin-first',
   twinBlades1061:{withoutBonus:4,minimum:1}}};
 const trial=copy(opened);
 W.damageEnemy(trial,one(trial),first.afterDamage,first.attack);
 const extra={...first,incoming:3,afterDamage:3,beforeState:one(trial).enemyState1074,
  attack:{...first.attack,equipmentAttackId:'HA1074-2',eventId:'warg-twin-second',
   twinBlades1061:{withoutBonus:3,minimum:1}}};
 const settle=(events,damage)=>a.rpc('COMBAT_COMMAND','',{
  enemyEvents1074:events,changes:[{enemyId,hpDelta:-damage}],
  weaponAttack33621:{twinBlades1061:{cardUid:card.uid,mode:'same',targets:[enemyId]}},
 });
 assert.equal((await settle([first,extra],7)).type,'COMBAT_COMMAND_REJECTED');
 const accepted=await settle([first],4);
 assert.equal(accepted.type,'COMBAT_COMMAND_ACK',accepted.data.reason);
 const saved=await restored();
 assert.equal(one(saved).hp,target.hp-4);
 assert.equal(saved.lyra.actions,0);
 assert.deepEqual(saved.lyraHand,[]);
 assert.equal(saved.lyraDiscard.filter(row=>row.uid===card.uid).length,1);
});

test('EQ133 and EQ143 publish independent paid Attack receipts from real starter equipment and preserve them on reconnect',async()=>{
 const {hero,file,canonical,restored,attack,move}=await starterAttackRoom('FOIL-TEMPO',(g,enemy)=>{
  g.tiles['0,0'].enemies=[];
  g.tiles['1,0'].enemies=[enemy];
 });
 const opening=await canonical();assert.equal(opening.equipped[hero].Weapon,'EQ133');assert.deepEqual(opening.equipped[hero].Accessory,['EQ143']);
 await move('0,0','1,0');
 const first=await attack('1,0',7);
 const paid=await canonical();assert.equal(one(paid).hp,28);
 for(const id of ['EQ133','EQ143'])assert.deepEqual(starterUsed(paid,hero,id),{round:1,eventId:first});
 await attack('1,0',5);
 for(const save of [await canonical(),await restored(),JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
  assert.equal(one(save).hp,23);assert.equal(S.body(save,hero).actions,0);
  for(const id of ['EQ133','EQ143'])assert.deepEqual(starterUsed(save,hero,id),{round:1,eventId:first});
 }
});

for(const [hero,cardId,title,trait] of [
 ['Lucien','H015-004','Flashing Blades','Finesse'],
 ['Garruk','H012-004','Sweeping Cleave','Heavy'],
])test(`EQ143 ${title} pays once and adds Tempo to both targets of the same Attack`,async()=>{
 const card={id:cardId,uid:'physical-tempo-'+cardId,name:title,category:'Attack',
  cost:2,speed:'Action',traits:'Martial; '+trait,range:'Your Location'};
 const wrongSource={...card,id:hero==='Garruk'?'H015-004':'H012-004',uid:'other-hero-tempo-card'};
 const hand=[card,wrongSource];
 const {a,b,canonical,restored,move,attack,file}=await starterAttackRoom('TEMPO-'+hero.toUpperCase(),(g,enemy)=>{
  g.heroRuntimeStates[hero].hand=hand;
  if(hero==='Garruk')g.equipped[hero].Accessory.push('EQ143');
  g.heroRuntimeStates[hero].actions=4;
  g.roomAuthority3300.actions[hero]=4;
  g.tiles['0,0'].enemies=[];
  g.tiles['1,0'].enemies=[enemy,...['tempo-second-target','tempo-spare-target'].map(enemyUid1074=>({...copy(enemy),enemyUid1074}))];
  g.tiles['2,0'].enemies=[{...copy(enemy),enemyUid1074:'tempo-distant-target'}];
 },hero);
 const pay=(client,delta,uid=card.uid)=>client.rpc('TURN_COMMAND','ADJUST_ACTIONS',{
  delta,reason:'duelist-tempo-card:'+uid,combatPending33621:true,
 });
 assert.equal((await pay(a,-2)).type,'TURN_COMMAND_REJECTED');
 await move('0,0','1,0');
 const opening=await canonical();
 assert.ok(opening.equipped[hero].Accessory.includes('EQ143'));
 assert.deepEqual(opening.heroRuntimeStates[hero].hand,hand);
 const [first,second,spare]=opening.tiles['1,0'].enemies,targets=[first,second],remote=opening.tiles['2,0'].enemies[0];
 const cast={cardUid:card.uid};
 const events=(targets,cardUid=card.uid)=>targets.map((enemy,index)=>({
  enemyId:enemy.roomEnemyId3301,beforeState:enemy.enemyState1074,incoming:5,afterDamage:6,
  attack:{attackerId:hero,attackerKind:'hero',isAttack:true,ranged:false,melee:true,
   equipmentCard1061:card.id,equipmentAttackId:'HA1074-'+(index+1),eventId:'flashing-tempo-'+index,
   duelistTempoAttack1061:{cardUid,minimum:0,withoutBonus:5}},
 }));
 const settle=(client,hits=events(targets),options={})=>client.rpc('COMBAT_COMMAND','',{
  weaponAttack33621:{duelistTempoAttack1061:cast},enemyEvents1074:hits,
  changes:hits.map(hit=>({enemyId:hit.enemyId,hpDelta:-hit.afterDamage})),...options,
 });
 assert.equal((await settle(a)).type,'COMBAT_COMMAND_REJECTED');
 assert.equal((await settle(b)).type,'COMBAT_COMMAND_REJECTED');
 assert.equal((await pay(a,-1)).type,'TURN_COMMAND_REJECTED');
 assert.equal((await pay(a,-2,wrongSource.uid)).type,'TURN_COMMAND_REJECTED');
 assert.equal((await pay(b,-2)).type,'TURN_COMMAND_REJECTED');
 const paid=await pay(a,-2);
 assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
 assert.equal((await settle(a,events(targets,'wrong-physical-copy'))).type,'COMBAT_COMMAND_REJECTED');
 assert.equal((await settle(a,events([targets[0],targets[0]]))).type,'COMBAT_COMMAND_REJECTED');
 assert.equal((await settle(a,events([targets[0],remote]))).type,'COMBAT_COMMAND_REJECTED');
 assert.equal((await settle(a,events([...targets,spare]))).type,'COMBAT_COMMAND_REJECTED');
 const split=events(targets);
 delete split[1].attack.duelistTempoAttack1061;
 assert.equal((await settle(a,split)).type,'COMBAT_COMMAND_REJECTED');
 const id='tempo-grouped-settlement';
 fs.mkdirSync(file+'.tmp');
 try{
  const failed=await settle(a,events(targets),{id});
  assert.equal(failed.type,'COMBAT_COMMAND_REJECTED');
  assert.ok(failed.data.reason.includes(title+' could not be saved'),failed.data.reason);
  const unchanged=await canonical();
  assert.deepEqual(unchanged.tiles['1,0'].enemies.map(enemy=>enemy.hp),[35,35,35]);
  assert.deepEqual(unchanged.heroRuntimeStates[hero].hand,hand);
  assert.equal(starterUsed(unchanged,hero,'EQ143'),undefined);
 }finally{fs.rmdirSync(file+'.tmp')}
 const resolved=await settle(a,events(targets),{id});
 assert.equal(resolved.type,'COMBAT_COMMAND_ACK',resolved.data.reason);
 assert.equal((await settle(a,events(targets),{id})).type,'COMBAT_COMMAND_ACK');
 assert.equal((await settle(a)).type,'COMBAT_COMMAND_REJECTED');
 const after=await canonical();
 assert.deepEqual(after.tiles['1,0'].enemies.map(enemy=>enemy.hp),[29,29,35]);
 assert.deepEqual(after.heroRuntimeStates[hero].hand,[wrongSource]);
 assert.deepEqual(after.heroRuntimeStates[hero].discard,[card]);
 assert.equal(after.heroRuntimeStates[hero].actions,1);
 const receipt={round:1,eventId:'flashing-tempo-0'};
 assert.equal(after.tiles['2,0'].enemies[0].hp,35);
 assert.deepEqual(starterUsed(after,hero,'EQ143'),receipt);
 await attack('1,0',5);
 const rejoined=await restored();
 assert.deepEqual(rejoined.tiles['1,0'].enemies.map(enemy=>enemy.hp),[24,29,35]);
 assert.equal(rejoined.heroRuntimeStates[hero].actions,0);
 assert.deepEqual(rejoined.heroRuntimeStates[hero].discard,[card]);
 assert.deepEqual(starterUsed(rejoined,hero,'EQ143'),receipt);
});

for(const spent of [false,true])test(`EQ143 Perfect Finale ${spent?'keeps its earlier Round use spent':'shares Tempo across all three targets, two paid-card Moves and rejoin'}`,async()=>{
 const hero='Lucien',Finale=require('../public/healing-summons-rules-33627.js');
 const card={id:'H015-020',uid:'physical-tempo-finale',name:'Perfect Finale',cost:3,speed:'Action',category:'Signature',
  range:'Your + Connected Locations',traits:'Martial; Finesse; Signature'};
 const {a,b,canonical,file,name}=await starterAttackRoom(spent?'FINALE-SPENT':'FINALE-READY',(g,enemy)=>{
  Object.assign(g.heroRuntimeStates[hero],{hand:[card],actions:4});
  g.roomAuthority3300.actions[hero]=4;
  g.tiles['0,0'].enemies=[];
  const eastHp=spent?5:6;
  g.tiles['1,0'].enemies=[{...enemy,hp:eastHp,max:eastHp},
   {...copy(enemy),hp:eastHp,max:eastHp,enemyUid1074:'finale-east-second'}];
  g.tiles['2,0'].enemies=['finale-third','finale-unselected'].map(enemyUid1074=>({...copy(enemy),enemyUid1074}));
  if(spent)W.recordStarterAttackBonuses(g,hero,['EQ143'],'earlier-round-attack');
 });
 let owner=a;
 const finaleId='paid-tempo-finale';
 const firstMove=tileKey=>a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{id:finaleId,cardId:card.id,cardUid:card.uid,tileKey});
 const start=await canonical();
 const [first,second]=start.tiles['1,0'].enemies.map(enemy=>enemy.roomEnemyId3301);
 const [third,fourth]=start.tiles['2,0'].enemies.map(enemy=>enemy.roomEnemyId3301);
 const strike=async(enemyId,{id='tempo-finale-'+(++eventSerial),client=owner,quote,claimedId=finaleId,bonus=Number(!spent)}={})=>{
  const enemy=W.find(await canonical(),enemyId)?.en;
  return client.rpc('COMBAT_COMMAND','',{
   id,weaponAttack33621:{enemyId,perfectFinale1061:{enemyId,finaleId:claimedId}},changes:[{enemyId,hpDelta:-(5+bonus)}],
   enemyEvents1074:[{enemyId,incoming:5,afterDamage:5+bonus,beforeState:enemy?.enemyState1074??{},
    attack:{attackerId:hero,attackerKind:'hero',equipmentCard1061:card.id,isAttack:true,ranged:false,melee:true,eventId:id,equipmentAttackId:'HA1074-1',
     ...(quote===false?{}:{duelistTempoFinale1061:quote??{finaleId,cardUid:card.uid,minimum:0,withoutBonus:5}})},
   }],
  });
 };
 assert.equal((await strike(first)).type,'COMBAT_COMMAND_REJECTED');
 assert.equal((await a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{cardId:card.id,cardUid:card.uid,tileKey:null})).type,'MECHANICS_COMMAND_REJECTED');
 assert.deepEqual(await canonical(),start);
 const paid=await firstMove('1,0');
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 const arrived=await canonical(),before=starterUsed(start,hero,'EQ143');
 assert.deepEqual(arrived.heroRuntimeStates[hero].discard,[card]);
 assert.equal(arrived.heroRuntimeStates[hero].actions,1);
 assert.equal(Finale.perfectFinaleReceipt(arrived,hero).entered,'1,0');
 assert.equal(arrived.enemyRules1074.receipts.duelistTempoMoves1061[hero],S.activationToken(arrived,hero));
 assert.deepEqual(starterUsed(arrived,hero,'EQ143'),before);
 assert.equal((await strike(third)).type,'COMBAT_COMMAND_REJECTED');
 assert.equal((await strike(first,{client:b})).type,'COMBAT_COMMAND_REJECTED');
 assert.equal((await strike(first,{claimedId:'another-finale'})).type,'COMBAT_COMMAND_REJECTED');
 assert.equal((await strike(first,{quote:{finaleId,cardUid:'wrong-physical-card',minimum:0,withoutBonus:5}})).type,'COMBAT_COMMAND_REJECTED');
 if(!spent)assert.equal((await strike(first,{quote:false,bonus:0})).type,'COMBAT_COMMAND_REJECTED');
 else assert.equal((await strike(first,{bonus:0})).type,'COMBAT_COMMAND_REJECTED');
 const firstId='tempo-finale-first';
 const initial=await strike(first,{id:firstId,quote:spent?false:undefined});
 assert.equal(initial.type,'COMBAT_COMMAND_ACK',initial.data.reason);
 const afterFirst=await canonical(),tempo=spent?before:{round:1,eventId:firstId,finaleId,cardUid:card.uid};
 assert.equal(W.find(afterFirst,first),null);
 assert.deepEqual(starterUsed(afterFirst,hero,'EQ143'),tempo);
 const credential=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token,closed=once(a.ws,'close');
 a.ws.terminate();await closed;
 owner=await connect(name,hero);
 await owner.wait(owner.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 const resumed=await canonical(owner);
 assert.deepEqual(starterUsed(resumed,hero,'EQ143'),tempo);
 assert.deepEqual(Finale.perfectFinaleReceipt(resumed,hero).attacked,[first]);
 assert.equal((await strike(first,{quote:spent?false:undefined})).type,'COMBAT_COMMAND_REJECTED');
 const secondId='tempo-finale-second';
 if(!spent){
  fs.mkdirSync(file+'.tmp');
  try{
   const failed=await strike(second,{id:secondId});
   assert.equal(failed.type,'COMBAT_COMMAND_REJECTED');
   assert.match(failed.data.reason,/Perfect Finale could not be saved/);
   const unchanged=await canonical();
   assert.equal(W.find(unchanged,second).en.hp,6);
   assert.deepEqual(Finale.perfectFinaleReceipt(unchanged,hero),Finale.perfectFinaleReceipt(afterFirst,hero));
   assert.deepEqual(starterUsed(unchanged,hero,'EQ143'),tempo);
  }finally{fs.rmdirSync(file+'.tmp')}
 }
 const next=await strike(second,{id:secondId,quote:spent?false:undefined});
 assert.equal(next.type,'COMBAT_COMMAND_ACK',next.data.reason);
 const moved=await owner.rpc('MECHANICS_COMMAND','PERFECT_FINALE_CONTINUE_1061',{finaleId,tileKey:'2,0'});
 assert.equal(moved.type,'MECHANICS_COMMAND_ACK',moved.data.reason);
 const last=await strike(third,{quote:spent?false:undefined});
 assert.equal(last.type,'COMBAT_COMMAND_ACK',last.data.reason);
 assert.equal((await strike(fourth,{quote:spent?false:undefined})).type,'COMBAT_COMMAND_REJECTED');
 const finished=await owner.rpc('MECHANICS_COMMAND','PERFECT_FINALE_CONTINUE_1061',{finaleId,tileKey:null});
 assert.equal(finished.type,'MECHANICS_COMMAND_ACK',finished.data.reason);
 const after=await canonical(owner);
 assert.equal(S.body(after,hero).x,2);
 assert.equal(S.body(after,hero).actions,1);
 assert.deepEqual(S.body(after,hero).discard,[card]);
 assert.equal(Finale.perfectFinaleReceipt(after,hero),null);
 assert.equal(W.find(after,second),null);
 assert.equal(W.find(after,third).en.hp,30-Number(!spent));
 const spare=W.find(after,fourth).en;
 assert.equal(spare.hp,35);
 assert.equal((await owner.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'basic-attack-payment'})).type,'TURN_COMMAND_ACK');
 const basic=await owner.rpc('COMBAT_COMMAND','',{changes:[{enemyId:fourth,hpDelta:-5}],
  enemyEvents1074:[{enemyId:fourth,incoming:5,afterDamage:5,beforeState:spare.enemyState1074,
   attack:{attackerId:hero,attackerKind:'hero',isAttack:true,melee:true,ranged:false,eventId:'post-finale-basic'}}],
 });
 assert.equal(basic.type,'COMBAT_COMMAND_ACK',basic.data.reason);
 const save=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(W.find(save,fourth).en.hp,30);
 assert.equal(S.body(save,hero).actions,0);
 assert.deepEqual(starterUsed(save,hero,'EQ143'),tempo);
});

test('EQ134 Lost Merchant sells the physical copy later used for Opening Cut against an unattended Enemy',async()=>{
 const id='EQ134',price=40;
 const {a,hero,canonical,restored,attack,move}=await starterAttackRoom('DAGGERS',(g,enemy)=>{
  g.gold=80;g.hero.x=0;g.tiles['0,0'].terrain='Forest';
  Object.assign(g.tiles['0,0'],{searchCount:0,searchLimit:1});
  g.tiles['0,0'].enemies=[];g.tiles['1,0'].enemies=[enemy];
  g.equipmentDecks={Common:[id]};g.searchDeck=[{id:'SD080',name:'Lost Merchant',elig:['Forest']}];
 });
 const draw=await a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD080'],free:false,source:'Search'});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 const found=await a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE');
 assert.equal(found.data.result?.lostMerchant1061?.opened,true,found.data.reason);
 const stock=await canonical();
 const purchase=await a.rpc('MECHANICS_COMMAND','MERCHANT_BUY',{itemId:id,kind:'equipment',baseResourceSeq:stock.resourceAuthority3310.seq,quotedPrice:price});
 assert.equal(purchase.type,'MECHANICS_COMMAND_ACK',purchase.data.reason);
 const sold=(await a.wait(a.send('REQUEST_RESOURCE_STATE',{}),m=>m.type==='RESOURCE_STATE')).data;
 assert.deepEqual(sold.resources.equipmentDecks.Common,[]);assert.equal(sold.resources.gold,40);
 const items=sold.resources.inventory[hero];assert.equal(items.find(row=>row.id===id)?.qty,1);
 sold.resources.inventory[hero]=items.filter(row=>row.id!==id);sold.resources.equipped[hero].Weapon=id;
 sold.resources.equipped[hero].Accessory=[];
 const equipped=await a.rpc('RESOURCE_COMMAND','',{baseSeq:sold.seq,resources:sold.resources});
 assert.equal(equipped.type,'RESOURCE_COMMAND_ACK',equipped.data.reason);
 await move('0,0','1,0');const first=await attack('1,0',6);
 for(const save of [await canonical(),await restored()]){
  assert.equal(save.equipped[hero].Weapon,id);assert.equal(S.body(save,hero).actions,0);
  assert.equal(save.tiles['1,0'].enemies[0].hp,29);assert.deepEqual(starterUsed(save,hero,id),{round:1,eventId:first});
 }
});

test('EQ136 and EQ139 preserve the first paid Lightning Lance’s receipts across room rejoin',async()=>{
 const hero='Malachar',header='const EXTRA_CARDS=';
 const line=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8').split('\n').find(row=>row.trimStart().startsWith(header)).trim();
 const [lance]=JSON.parse(line.slice(header.length,-1))[hero].filter(card=>card.id==='H011-002');
 const card={...lance,uid:'malachar-original-lightning-lance'};
 const {canonical,restored,attack,file}=await starterAttackRoom('ROBE-FOCUS',(g,enemy)=>{
  g.heroRuntimeStates[hero].hand=[card];g.tiles['0,0'].enemies=[];g.tiles['1,0'].enemies=[enemy];
 },hero);
 const opening=await canonical();
 assert.equal(opening.equipped[hero].Armor,'EQ136');assert.ok(opening.equipped[hero].Accessory.includes('EQ139'));
 assert.equal(S.body(opening,hero).hand[0].uid,card.uid);
 const hit=await attack('1,0',8,card);
 for(const save of [await canonical(),await restored(),JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
  assert.equal(one(save).hp,27);assert.equal(S.body(save,hero).actions,1);
  for(const id of ['EQ136','EQ139'])assert.deepEqual(starterUsed(save,hero,id),{round:1,eventId:hit});
 }
});

for(const id of ['H011-003','H011-007'])test(`EQ136 and EQ139 retain one receipt across the two settled ${id} hits and a later card`,async()=>{
 const hero='Malachar',header='const EXTRA_CARDS=';
 const line=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8').split('\n').find(row=>row.trimStart().startsWith(header)).trim();
 const printed=JSON.parse(line.slice(header.length,-1))[hero];
 const current={...printed.find(card=>card.id===id),uid:'first-paid-casting-copy'},
  later={...printed.find(card=>card.id==='H011-001'),uid:'later-fire-bolt-copy'};
 const {a,canonical,restored}=await starterAttackRoom('CARD-GROUP-'+id,(g,enemy)=>{
  g.heroRuntimeStates[hero].hand=[current,later];g.tiles['0,0'].enemies=[];
  g.tiles['1,0'].enemies=[enemy,{...copy(enemy),enemyUid1074:'starter-second-target'}];
 },hero);
 const hit=(target,card,incoming,afterDamage= incoming,details={})=>{
  const enemyId=target.roomEnemyId3301,eventId='starter-multi-attack-'+(++eventSerial);
  return {enemyId,incoming,afterDamage,beforeState:target.enemyState1074,
   attack:{attackerId:hero,attackerKind:'hero',isAttack:true,ranged:true,melee:false,eventId,
    damageType:card.keywords,equipmentCard1061:card.id,equipmentCardUid1061:card.uid,...details}};
 };
 const fire=async events=>{
  const result=await a.rpc('COMBAT_COMMAND','',{changes:events.map(({enemyId,afterDamage})=>({enemyId,hpDelta:-afterDamage})),enemyEvents1074:events});
  assert.equal(result.type,'COMBAT_COMMAND_ACK',result.data.reason);
 };
 const pay=async card=>{
  const result=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-card.cost,reason:'card-action-payment',combatPending33621:true});
  assert.equal(result.type,'TURN_COMMAND_ACK',result.data.reason);
 };
 const opening=await canonical();
 const targets=opening.tiles['1,0'].enemies;
 const damageType=current.id==='H011-003'?'Fire':'Lightning';
 current.keywords=damageType;
 await pay(current);
 const first=targets.map(target=>hit(target,current,5,damageType==='Fire'?6:5,
  damageType==='Fire'?{kindledFocus1061:{cardUid:current.uid,castId:'scorching-first-cast'}}:{}));
 await fire(first);
 const initial=await canonical(),used={round:1,eventId:first[0].attack.eventId};
 for(const item of ['EQ136','EQ139'])assert.deepEqual(starterUsed(initial,hero,item),used);
 assert.equal(S.body(initial,hero).actions,1);
 await pay(later);
 const kindled=damageType==='Lightning'?{kindledFocus1061:{cardUid:later.uid,castId:'fire-after-lightning'}}:{};
 await fire([hit(initial.tiles['1,0'].enemies[0],later,4,kindled.kindledFocus1061?5:4,kindled)]);
 for(const save of [await canonical(),await restored()]){
  assert.deepEqual(save.tiles['1,0'].enemies.map(enemy=>enemy.hp),[25,damageType==='Fire'?29:30]);
  for(const item of ['EQ136','EQ139'])assert.deepEqual(starterUsed(save,hero,item),used);
  assert.equal(S.body(save,hero).actions,0);
 }
});

test('EQ126 finite stock supports its first paid Skirmish Shot after this Hero moves and remembers it on rejoin',async()=>{
 const hero='Lyra',weapon='EQ126',price=35;
 const name='EQ126-SKIRMISH-SHORTBOW',file=path.join(dir,name+'.json');
 const seed=fixture('E025',{enemy:{hp:35,max:35},setup(g,enemy){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.gold=100;
  Object.assign(g.tiles['0,0'],{terrain:'Forest',searchCount:0,searchLimit:1,enemies:[]});
  Object.assign(g.tiles['1,0'],{id:'L007',name:'Campsite',enemies:[]});
  g.tiles['2,0'].enemies=[enemy];
  g.equipmentDecks={Common:[weapon]};g.searchDeck=[{id:'SD080',name:'Lost Merchant',elig:['Forest']}];
  g.inventory[hero].push({id:'LT150',kind:'loot',key:'loot:LT150',qty:1});
  g.lyra.actions=6;
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:hero,
   actions:{Lyra:6,Aldric:0},passed:{},started:{Lyra:true,Aldric:false},startSeqByHero:{Lyra:1,Aldric:0},activationSeq:1,seq:1};
 }});
 fs.writeFileSync(file,JSON.stringify({room:name,state:{adventureStarted32723:true,game:seed}}));
 const a=await connect(name,hero),b=await connect(name,'Aldric');
 for(const client of [a,b])await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const canonical=async client=>(await client.canonical()).data.game;
 const use=game=>game.enemyRules1074?.receipts?.skirmishShot1061?.[hero];
 const draw=await a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD080'],free:false,source:'Search'});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 assert.equal((await a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE')).data.result.lostMerchant1061.opened,true);
 const found=await canonical(b);
 const purchased=await a.rpc('MECHANICS_COMMAND','MERCHANT_BUY',{itemId:weapon,kind:'equipment',
  baseResourceSeq:found.resourceAuthority3310.seq,quotedPrice:price});
 assert.equal(purchased.type,'MECHANICS_COMMAND_ACK',purchased.data.reason);
 const stock=(await a.wait(a.send('REQUEST_RESOURCE_STATE',{}),m=>m.type==='RESOURCE_STATE')).data;
 assert.equal(stock.resources.gold,65);assert.deepEqual(stock.resources.equipmentDecks.Common,[]);
 const sold=stock.resources.inventory[hero].filter(item=>item.id===weapon);
 assert.equal(sold.length,1);assert.equal(sold[0].qty,1);
 stock.resources.inventory[hero]=stock.resources.inventory[hero].filter(item=>item.id!==weapon);
 stock.resources.equipped[hero].Weapon=weapon;
 assert.equal((await a.rpc('RESOURCE_COMMAND','',{baseSeq:stock.seq,resources:stock.resources})).type,'RESOURCE_COMMAND_ACK');
 const aim=async(client,withBonus=false)=>{
  const state=await canonical(client),target=one(state),enemyId=target.roomEnemyId3301,withoutBonus=4,minimum=1;
  const attack={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,ranged:true,melee:false,damageType:'Physical',
   eventId:`native-skirmish-${++eventSerial}`};
  if(withBonus)attack.skirmishShot1061={round:state.round,minimum,withoutBonus};
  const afterDamage=withoutBonus+Number(withBonus);
  return {id:attack.eventId,changes:[{enemyId,hpDelta:-afterDamage}],enemyEvents1074:[{
   enemyId,incoming:withoutBonus,afterDamage,beforeState:target.enemyState1074,attack}]};
 };
 const pay=async(client,reason='basic-attack-payment')=>assert.equal((await client.rpc('TURN_COMMAND','ADJUST_ACTIONS',{
  delta:-1,reason,combatPending33621:reason==='basic-attack-payment'})).type,'TURN_COMMAND_ACK');
 const fire=(client,packet)=>client.rpc('COMBAT_COMMAND','',packet);
 await pay(a);
 assert.match((await fire(a,await aim(a,true))).data.reason,/Skirmish Shot/);
 assert.equal((await fire(a,await aim(a))).type,'COMBAT_COMMAND_ACK');
 assert.equal(one(await canonical(b)).hp,31);
 assert.equal(use(await canonical(b)),undefined);
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'move'})).type,'TURN_COMMAND_ACK');
 const moved=await a.rpc('HERO_COMMAND','',{changes:[{hero,to:{x:1,y:0}}],enemyMoves1074:[{
  hero,fromKey:'0,0',toKey:'1,0',forced:false,ordinaryPaid1061:true,surcharge:0,entryHpDelta:0}]});
 assert.equal(moved.type,'HERO_COMMAND_ACK',moved.data.reason);
 const beforeExtra=await canonical(b);
 assert.equal(beforeExtra.lyra.x,1);
 const extra=await a.rpc('MECHANICS_COMMAND','EXTRA_TURN');
 assert.equal(extra.type,'MECHANICS_COMMAND_ACK',extra.data.reason);
 const afterExtra=await canonical(b);
 assert.equal(afterExtra.round,beforeExtra.round);
 assert.equal(afterExtra.roomAuthority3300.startSeqByHero.Lyra,beforeExtra.roomAuthority3300.startSeqByHero.Lyra+1);
 assert.equal(afterExtra.lyra.statusActivation33627.voluntaryMove1061,false);
 await pay(a,'skirmish-shot-attack-payment');
 const boosted=await aim(a,true);
 fs.mkdirSync(file+'.tmp');
 try{assert.match((await fire(a,boosted)).data.reason,/Skirmish Shot could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 assert.equal(one(await canonical(b)).hp,31);assert.equal(use(await canonical(b)),undefined);
 const settled=await fire(a,boosted);
 assert.equal(settled.type,'COMBAT_COMMAND_ACK',settled.data.reason);
 const used={round:1,eventId:boosted.id},paid=await canonical(b);
 assert.equal(one(paid).hp,26);assert.deepEqual(use(paid),used);
 await pay(a);
 assert.match((await fire(a,await aim(a,true))).data.reason,/Skirmish Shot/);
 assert.equal(one(await canonical(b)).hp,26);
 assert.equal((await fire(a,await aim(a))).type,'COMBAT_COMMAND_ACK');
 const credential=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token,closed=once(a.ws,'close');a.ws.terminate();await closed;
 const returning=await connect(name,hero);
 await returning.wait(returning.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 for(const saved of [await canonical(returning),JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
  assert.equal(saved.equipped[hero].Weapon,weapon);assert.equal(saved.gold,65);
  assert.equal(one(saved).hp,22);assert.deepEqual(use(saved),used);
 }
});

test('EQ123 verifies its first harmful-target Attack and retains the receipt after rollback and rejoin',async()=>{
 const hero='Mordren',name='EQ123-HEX-FOCUS',file=path.join(dir,name+'.json');
 const seed=fixture('E025',{enemy:{hp:35,max:35,conditions:['Ward']},setup(g,enemy){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=[hero,'Aldric'];g.activeHero=hero;
  g.heroRuntimeStates={[hero]:{hp:8,maxHp:8,x:0,y:0,actions:6,conditions:[],hand:[],deck:[],discard:[]}};
  g.equipped[hero]={Weapon:'EQ123',Armor:'EQ135',Accessory:['EQ139']};g.inventory[hero]=[];
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:hero,
   actions:{[hero]:6,Aldric:0},passed:{},started:{[hero]:true,Aldric:false},startSeqByHero:{[hero]:1,Aldric:0},activationSeq:1,seq:1};
  g.tiles['0,0'].enemies.push({...copy(enemy),enemyUid1074:'eq123-rooted-bear',conditions:['Rooted']});
 }});
 fs.writeFileSync(file,JSON.stringify({room:name,state:{adventureStarted32723:true,game:seed}}));
 const a=await connect(name,hero),b=await connect(name,'Aldric');
 for(const client of [a,b])await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const canonical=async client=>(await client.canonical()).data.game;
 const use=game=>game.enemyRules1074?.receipts?.hexFocus1061?.[hero];
 const hp=game=>game.tiles['0,0'].enemies.map(enemy=>enemy.hp);
 const aim=async(index,boost=false)=>{
  const game=await canonical(a),target=game.tiles['0,0'].enemies[index],enemyId=target.roomEnemyId3301;
  const attack={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,weaponId:'EQ123',equipmentCard1061:'BASIC',
   ranged:false,melee:true,damageType:'Shadow',eventId:`hex-focus-${++eventSerial}`};
  const minimum=1,withoutBonus=2,afterDamage=withoutBonus+Number(boost);
  if(boost)attack.hexFocus1061={round:game.round,minimum,withoutBonus};
  return {id:attack.eventId,changes:[{enemyId,hpDelta:-afterDamage}],enemyEvents1074:[{
   enemyId,incoming:withoutBonus,afterDamage,beforeState:target.enemyState1074,attack}]};
 };
 const pay=async reason=>assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason})).type,'TURN_COMMAND_ACK');
 const fire=packet=>a.rpc('COMBAT_COMMAND','',packet);
 await pay('basic-attack-payment');
 const clean=await fire(await aim(0));
 assert.equal(clean.type,'COMBAT_COMMAND_ACK',clean.data.reason);
 assert.deepEqual(hp(await canonical(b)),[33,35]);assert.equal(use(await canonical(b)),undefined);
 await pay('hex-focus-attack-payment');
 assert.match((await fire(await aim(0,true))).data.reason,/Hex Focus/);
 const boosted=await aim(1,true);
 const wrongType=copy(boosted);wrongType.id+='-wrong-type';wrongType.enemyEvents1074[0].attack.damageType='Physical';
 assert.match((await fire(wrongType)).data.reason,/needs the equipped Wand and Shadow damage/);
 fs.mkdirSync(file+'.tmp');
 try{assert.match((await fire(boosted)).data.reason,/Hex Focus could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 assert.deepEqual(hp(await canonical(b)),[33,35]);assert.equal(use(await canonical(b)),undefined);
 const result=await fire(boosted);
 assert.equal(result.type,'COMBAT_COMMAND_ACK',result.data.reason);
 const used={round:1,eventId:boosted.id};
 assert.deepEqual(hp(await canonical(b)),[33,32]);assert.deepEqual(use(await canonical(b)),used);
 await pay('hex-focus-attack-payment');
 assert.match((await fire(await aim(1,true))).data.reason,/Hex Focus/);
 assert.equal((await fire(await aim(1))).type,'COMBAT_COMMAND_ACK');
 const credential=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token,closed=once(a.ws,'close');a.ws.terminate();await closed;
 const restored=await connect(name,hero);
 await restored.wait(restored.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 for(const saved of [await canonical(restored),JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
  assert.deepEqual(hp(saved),[33,30]);assert.deepEqual(use(saved),used);
  assert.equal(saved.equipped[hero].Weapon,'EQ123');
 }
});

test('EQ123 Lost Merchant sells the physical Common copy for 40 Gold at neutral Reputation',async()=>{
 const {a,b}=await room('E025',{setup(g,enemy){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.gold=100;
  Object.assign(g.tiles['0,0'],{terrain:'Forest',searchCount:0,searchLimit:1,enemies:[]});
  g.tiles['1,0'].enemies=[enemy];
  g.equipmentDecks={Common:['EQ123']};g.searchDeck=[{id:'SD080',name:'Lost Merchant',elig:['Forest']}];
 }});
 const draw=await a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD080']});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 assert.equal((await a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE')).data.result.lostMerchant1061.opened,true);
 const before=(await b.canonical()).data.game;
 const bought=await a.rpc('MECHANICS_COMMAND','MERCHANT_BUY',{itemId:'EQ123',kind:'equipment',
  baseResourceSeq:before.resourceAuthority3310.seq,quotedPrice:40});
 assert.equal(bought.type,'MECHANICS_COMMAND_ACK',bought.data.reason);
 const saved=(await b.canonical()).data.game;
 assert.equal(saved.gold,60);assert.deepEqual(saved.equipmentDecks.Common,[]);
 assert.equal(saved.inventory.Lyra.find(item=>item.id==='EQ123').qty,1);
});

test('LT188 Q068 authenticates ordinary Explore on each authored Dawn Prism route link and repairs a saved pool',async()=>{
 const file=path.resolve(__dirname,'../public/campaign56-3350.js');
 const line=fs.readFileSync(file,'utf8').split('\n').find(row=>row.startsWith('const C56_LOCATIONS='));
 const cards=Object.fromEntries(JSON.parse(line.slice('const C56_LOCATIONS='.length,-1)).map(card=>[card.id,card]));
 for(const [from,to,blocked] of [['L204','L221','L226'],['L221','L225','L226'],['L225','L226','L227']]){
  const {a}=await room('E001',{setup(g){
   Object.assign(g.campaign,{currentQuest:'Q068',activeEvent:'WE023',c6Sunfall:4,questStatus:{Q068:'Available'}});
   g.campaign.c56Quest={id:'Q068',resolved:false,flags:{revealed:{[from]:true}},
    objectives:Object.fromEntries(['L204','L221','L226'].map(loc=>[loc+'#0',{loc,max:1,hp:1}]))};
   g.tiles={'0,0':{...cards[from],visited:true,revealed:true,enemies:[]}};
   g.pool=['L218','L221','L226','L227'].filter(id=>id!==from).map(id=>cards[id]);
  }});
  const initial=(await a.canonical()).data.game;
  assert.equal(initial.pool.filter(tile=>tile.id==='L225').length,Number(from!=='L225'));
  const draw=id=>a.rpc('EXPLORATION_COMMAND','EXPLORE_DRAW',{origin:{x:0,y:0},validTileIds:[id]});
  assert.equal((await draw(blocked)).type,'EXPLORATION_COMMAND_REJECTED');
  const offer=await draw(to);
  assert.equal(offer.type,'EXPLORATION_COMMAND_ACK',offer.data.reason);
  const tile=offer.data.result.pending.tile,placement=require('../server/scout-kit-explore-1061.js').legalPlacements(initial,'Lyra',tile)[0];
  assert.equal(tile.id,to);
  const bad=await a.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',{tileId:to,...placement,edges:{N:0,E:0,S:0,W:0}});
  assert.equal(bad.type,'EXPLORATION_COMMAND_REJECTED');
  const done=await a.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',{tileId:to,...placement});
  assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
  const after=(await a.canonical()).data.game;
  assert.equal(after.tiles[`${placement.x},${placement.y}`].id,to);
  assert.equal(after.lyra.actions,initial.lyra.actions-1);
 }
});

test('LT188 Q068 authenticates the last paid Dawn Prism, save rollback and one completion',async()=>{
 const name='LT188-Q068-PAID',file=path.join(dir,name+'.json'),seed=fixture('E001',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q068',activeEvent:'WE023',day:2,c6Sunfall:6,questStatus:{Q068:'Available'}});
  const sites=['L204','L221','L226'];
  for(const [index,loc] of sites.entries())Object.assign(g.tiles[`${index},0`],{id:loc,revealed:true,enemies:[]});
  g.lyra.x=2;
  g.campaign.c56Quest={id:'Q068',resolved:false,flags:{},objectives:Object.fromEntries(sites.map((loc,index)=>[loc+'#0',{loc,max:1,hp:Number(index===2)}]))};
 }});
 fs.writeFileSync(file,JSON.stringify({state:{game:seed,adventureStarted32723:true}}));
 const a=await connect(name,'Lyra'),b=await connect(name,'Aldric');
 for(const p of [a,b])await p.wait(p.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 assert.equal((await a.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const before=(await a.canonical()).data,summary=state=>({actions:state.game.lyra.actions,track:state.game.campaign.c6Sunfall,
  items:state.game.partyQuestItems||[],hp:state.game.campaign.c56Quest.objectives['L226#0'].hp});
 const select=(p,id)=>p.rpc('MECHANICS_COMMAND','COVENANT_OBJECTIVE_1074',{id,tileKey:'2,0',objectiveId:'L226#0'});
 const complete=state=>{
  const next=copy(state),c=next.game.campaign;
  c.questStatus.Q068='Completed';c.lastQuestOutcome={quest:'Q068',outcome:'Completed',day:2};
  c.history.push({...c.lastQuestOutcome,event:'WE023'});c.day=3;c.c56Quest.resolved=true;
  return next;
 };
 assert.match((await patch(a,complete(before))).data.reason,/Restore every placed Dawn Prism/);
 assert.equal((await select(b,'LT188-WRONG-OWNER')).type,'MECHANICS_COMMAND_REJECTED');
 fs.mkdirSync(file+'.tmp');
 try{assert.match((await select(a,'LT188-RESTORE-DAWN')).data.reason,/could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 assert.deepEqual(summary((await a.canonical()).data),summary(before));
 const paid=await select(a,'LT188-RESTORE-DAWN');
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 assert.equal(paid.data.result.completed,true);
 assert.equal((await select(a,'LT188-RESTORE-DAWN')).data.duplicate,true);
 const token=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(a.ws,'close');a.ws.terminate();await closed;
 const returning=await connect(name,'Lyra');
 await returning.wait(returning.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
 const ready=(await returning.canonical()).data;
 assert.deepEqual(summary(ready),{actions:before.game.lyra.actions-1,track:5,items:[],hp:0});
 fs.mkdirSync(file+'.tmp');
 try{assert.match((await patch(returning,complete(ready))).data.reason,/Q068 victory could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 const retry=(await returning.canonical()).data;
 assert.deepEqual(summary(retry),summary(ready));
 assert.equal((await patch(returning,complete(retry))).type,'STATE');
 const completeState=(await b.canonical()).data.game;
 assert.equal(completeState.campaign.questStatus.Q068,'Completed');
 assert.deepEqual(completeState.partyQuestItems,['LT188']);
 assert.equal(completeState.campaign.c6Sunfall,5);
 const opening=require('../public/quest-transition-rules-33626.js').eclipseGateSetup(completeState);
 assert.deepEqual(Object.values(opening.quest.objectives).map(row=>row.hp),[1,2,2,2]);
});

test('LT188 Q072 authenticates one party cancellation across two Rest commands and a rejoin',async()=>{
 const name='LT188-Q072-REST',file=path.join(dir,name+'.json'),seed=fixture('E001',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q072',activeEvent:'WE024',c6Sunfall:6,questStatus:{Q072:'Available'}});
  Object.assign(g.tiles['0,0'],{id:'L234',name:'Fallen Sun Core',terrain:'Solar',revealed:true,enemies:[]});
  g.lyra.hp=4;g.hp=5;g.partyQuestItems=['LT188'];
 }});
 fs.writeFileSync(file,JSON.stringify({state:{game:seed,adventureStarted32723:true}}));
 const a=await connect(name,'Lyra'),b=await connect(name,'Aldric');
 for(const p of [a,b])await p.wait(p.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 assert.equal((await a.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const rest=await a.rpc('MECHANICS_COMMAND','REST',{id:'LT188-FIRST-REST'});
 assert.equal(rest.type,'MECHANICS_COMMAND_ACK',rest.data.reason);
 assert.equal(rest.data.result.heal,3);
 const token=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(a.ws,'close');a.ws.terminate();await closed;
 const returning=await connect(name,'Lyra');
 await returning.wait(returning.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
 const saved=(await returning.canonical()).data.game;
 assert.equal(saved.lyra.hp,7);
 assert.deepEqual(saved.campaign.eclipseRecovery1061.heroes,['Lyra']);
 assert.equal(saved.campaign.eclipseRecovery1061.prism,true);
 assert.equal((await returning.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const second=await b.rpc('MECHANICS_COMMAND','REST',{id:'LT188-SECOND-REST'});
 assert.equal(second.type,'MECHANICS_COMMAND_ACK',second.data.reason);
 assert.equal(second.data.result.heal,2);
 const after=(await returning.canonical()).data.game;
 assert.equal(after.hp,7);
 assert.deepEqual(after.campaign.eclipseRecovery1061.heroes,['Lyra','Aldric']);
 assert.deepEqual(after.partyQuestItems,['LT188']);
});

test('The unetched Apprentice’s Staff pays 1 Action for the exact non-Spell Arcane Ward and remembers its Encounter',async()=>{
 const Ward=require('../public/arcane-ward-1061.js');
 const hero='Vaelis',token='apprentice-ward-1';
 const ward={id:'H004-019',uid:'apprentice-owned-ward',name:'Arcane Ward',speed:'Action',category:'Utility',
  cost:2,traits:'Arcane; Ward; Ritual'};
 const {a,b,name}=await room('E001',{owner:hero,peer:'Aldric',enemy:{encounterToken:token},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=[hero,'Aldric'];g.activeHero=hero;g.activeEncounter320={token,id:'EN001'};
  g.heroRuntimeStates={[hero]:{hp:7,maxHp:7,actions:0,x:0,y:0,conditions:[],deck:[],hand:[ward],discard:[]}};
  g.xp[hero]=0;g.levels[hero]=1;g.equipped[hero]={Weapon:'EQ061',Accessory:[]};g.inventory[hero]=[];
 }});
 const before=(await a.canonical()).data.game,request={id:'APPRENTICE-ARCANE-WARD',tileKey:'1,0',cardUid:ward.uid};
 const placed=await a.rpc('MECHANICS_COMMAND',Ward.op,request);
 assert.equal(placed.type,'MECHANICS_COMMAND_ACK',placed.data.reason);
 assert.equal(placed.data.result.cost,1);
 assert.equal((await a.rpc('MECHANICS_COMMAND',Ward.op,request)).data.duplicate,true);
 const verify=game=>{
  const body=game.heroRuntimeStates[hero];
  assert.equal(body.actions,before.heroRuntimeStates[hero].actions-1);
  assert.equal(body.apprenticeStaffUsedEncounter32611,token);
  assert.equal(body.discard.at(-1).uid,ward.uid);
  assert.equal(Ward.active(game).locationKey,'1,0');
 };
 verify((await b.canonical()).data.game);
 const credential=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(a.ws,'close');a.ws.terminate();await ended;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 verify((await resumed.canonical()).data.game);
});

test('An unetched Apprentice’s Staff saves the ordinary Arcane utility play before a later Arcane Ward',async()=>{
 const Ward=require('../public/arcane-ward-1061.js'),hero='Vaelis',token='apprentice-utility-encounter';
 const utility={id:'H004-018',uid:'apprentice-detect-magic',name:'Detect Magic',speed:'Action',category:'Utility',
  cost:1,traits:'Arcane; Divination; Spell'};
 const ward={id:'H004-019',uid:'apprentice-later-ward',name:'Arcane Ward',speed:'Action',category:'Utility',
  cost:2,traits:'Arcane; Ward; Ritual'};
 const {a,b}=await room('E001',{owner:hero,peer:'Aldric',enemy:{encounterToken:token},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=[hero,'Aldric'];g.activeHero=hero;g.activeEncounter320={token,id:'EN001'};
  g.heroRuntimeStates={[hero]:{hp:7,maxHp:7,actions:0,x:0,y:0,conditions:[],deck:[],hand:[utility,ward],discard:[]}};
  g.xp[hero]=0;g.levels[hero]=1;g.equipped[hero]={Weapon:'EQ061',Accessory:[]};g.inventory[hero]=[];
 }});
 const before=(await a.canonical()).data.game;
 const snapshot=(await a.wait(a.send('REQUEST_RESOURCE_STATE',{}),m=>m.type==='RESOURCE_STATE')).data;
 const resources=copy(snapshot.resources),cards=resources.cards[hero];
 cards.discard.push(cards.hand.splice(cards.hand.findIndex(card=>card.uid===utility.uid),1)[0]);
 const claim={cardId:utility.id,cardUid:utility.uid};
 const cast=await a.rpc('RESOURCE_COMMAND','',{baseSeq:snapshot.seq,resources,
  runicApprenticeCast1061:{...claim,encounter:token},runicSpellweaver1061:{...claim,round:before.round}});
 assert.equal(cast.type,'RESOURCE_COMMAND_ACK',cast.data.reason);
 const after=(await b.canonical()).data.game;
 assert.equal(after.heroRuntimeStates[hero].actions,before.heroRuntimeStates[hero].actions);
 assert.deepEqual(after.enemyRules1074.runicApprenticeCasts1061?.[hero],{...claim,encounter:token,attack:false});
 const next=await a.rpc('MECHANICS_COMMAND',Ward.op,{tileKey:'1,0',cardUid:ward.uid});
 assert.equal(next.type,'MECHANICS_COMMAND_ACK',next.data.reason);
 assert.equal(next.data.result.cost,2);
});

test('An unetched Apprentice’s Wand canonically binds Quick Cast to one exact Spell through rejoin',async()=>{
 const hero='Vaelis';
 const first={id:'H004-012',uid:'quick-cast-intellect',name:'Arcane Intellect',speed:'Action',category:'Support',
  cost:1,traits:'Arcane; Spell'};
 const second={id:'H004-001',uid:'quick-cast-bolt',name:'Arcane Bolt',speed:'Action',category:'Attack',
  cost:1,traits:'Arcane; Spell'};
 const {a,b,name}=await room('E001',{owner:hero,peer:'Aldric',setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=[hero,'Aldric'];g.activeHero=hero;
  g.heroRuntimeStates={[hero]:{hp:7,maxHp:7,actions:0,x:0,y:0,conditions:[],deck:[],hand:[first,second],discard:[]}};
  g.xp[hero]=0;g.levels[hero]=1;g.equipped[hero]={Weapon:'EQ069',Accessory:[]};g.inventory[hero]=[];
 }});
 const snapshot=async(socket,card)=>{
  const {seq,resources}=copy((await socket.wait(socket.send('REQUEST_RESOURCE_STATE',{}),m=>m.type==='RESOURCE_STATE')).data);
  const cards=resources.cards[hero];
  cards.discard.push(cards.hand.splice(cards.hand.findIndex(row=>row.uid===card.uid),1)[0]);
  return {baseSeq:seq,resources,apprenticeQuickCast1061:{cardId:card.id,cardUid:card.uid,round:1}};
 };
 const read=async socket=>{
  const game=(await socket.canonical()).data.game;
  return {receipt:game.enemyRules1074.apprenticeWandCasts1061?.[hero],
   actions:game.heroRuntimeStates[hero].actions,discard:game.heroRuntimeStates[hero].discard.map(card=>card.uid)};
 };
 const pay=async socket=>{
  const reply=await socket.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1});
  assert.equal(reply.type,'TURN_COMMAND_ACK',reply.data.reason);
 };
 const initial=await read(a);
 const stillHeld=await snapshot(a,second);
 const denied=await b.rpc('RESOURCE_COMMAND','',stillHeld);
 assert.equal(denied.type,'RESOURCE_COMMAND_REJECTED');
 assert.deepEqual(await read(a),initial);
 await pay(a);
 const played=await snapshot(a,first),receipt=played.apprenticeQuickCast1061;
 const accepted=await a.rpc('RESOURCE_COMMAND','',played);
 assert.equal(accepted.type,'RESOURCE_COMMAND_ACK',accepted.data.reason);
 const expected={receipt,actions:initial.actions-1,discard:[first.uid]};
 assert.deepEqual(await read(b),expected);
 const credential=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(a.ws,'close');a.ws.terminate();await ended;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 assert.deepEqual(await read(resumed),expected);
 const claim=await resumed.rpc('TURN_COMMAND','CLAIM_TURN');
 assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
 await pay(resumed);
 const later=await resumed.rpc('RESOURCE_COMMAND','',await snapshot(resumed,second));
 assert.equal(later.type,'RESOURCE_COMMAND_ACK',later.data.reason);
 assert.deepEqual(await read(b),{receipt,actions:initial.actions-2,discard:[first.uid,second.uid]});
});

function damagePacket(g,amount,options={},enemyId){
 const trial=copy(g),en=enemyId?W.find(trial,enemyId,false).en:one(trial),before=copy(en.enemyState1074||{}),hp=en.hp,heroHp=trial.lyra.hp,eventId='ENEMY-EVENT-'+(++eventSerial),attack={eventId,attackerId:'Lyra',isAttack:true,ranged:false,melee:true,damageType:'Physical',...options};
 const result=W.damageEnemy(trial,en,amount,attack,{maulAttack:!!options.maulAttack1061}),event={enemyId:en.roomEnemyId3301,incoming:amount,attack,beforeState:before,afterDamage:result.damage};
 return {trial,event,eventId,heroDelta:trial.lyra.hp-heroHp,changes:result.damage?[{enemyId:en.roomEnemyId3301,hpDelta:en.hp-hp,...(en.hp<=0?{remove:true}:{})}]:[]};
}
async function hit(a,amount,options={}){const packet=damagePacket((await a.canonical()).data.game,amount,options);const ack=await a.rpc('COMBAT_COMMAND','',{changes:packet.changes,enemyEvents1074:[packet.event]});return {...packet,ack}}
async function patch(c,state){const now=await c.canonical(),at=c.send('GAME_PATCH_3322',{baseRevision:now.revision,state});return c.wait(at,m=>m.type==='STATE'||m.type==='STATE_REJECTED'||m.type==='GAME_PATCH_REJECTED_3322')}

for(const withRiposte of [false,true])test(withRiposte?'Trophy Hunter keeps the first approved Shield Bash before a later lethal Riposte':
 'Trophy Hunter pays the defending Hero for a lethal approved Spiked Shield Bash',async()=>{
 const origin=withRiposte?'1,0':'0,0';
 const {a,b,name}=await room(withRiposte?'E002':'E001',{enemy:{hp:1,attack:0},setup(g,enemy){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.hero.x=0;g.lyra.x=2;g.gold=40;g.equipped.Aldric={Shield:'EQ080',Accessory:['EQ101']};
  if(withRiposte){
   g.equipped.Aldric.Weapon='EQ004';
   const raider={...copy(C.get('E001')),enemyId:'E001',hp:1,attack:0,conditions:[],enemyState1074:{}};
   g.tiles['0,0'].enemies=[raider];
   g.tiles['1,0'].enemies=[enemy];
   g.tiles={'1,0':g.tiles['1,0'],'0,0':g.tiles['0,0'],'2,0':g.tiles['2,0']};
  }
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const state=copy((await a.canonical()).data),game=state.game,attacker=game.tiles[origin].enemies[0];
 const enemyId=attacker.roomEnemyId3301,phase=job.round;
 game.phase='World Phase';
 W.activationStart(game,attacker);
 const witness={enemyId,activeEnemyId:enemyId,turnId:attacker.enemyState1074.activationToken,
  heroHpBefore:game.hp,heroHpAfter:game.hp,heroKey:'0,0',enemyKey:origin,enemyHpBefore:1,enemyHpAfter:0,
  beforeState:copy(attacker.enemyState1074),heroConditions:copy(game.conditions),enemyConditions:copy(attacker.conditions)};
 const request={id:'TROPHY-SPIKED-SHIELD-BLOCK',targetId:'Aldric',sourceUid:enemyId,phaseTxnId:job.phaseTxnId,
  sourceHash1074:C.source.sha256,shieldBash:witness};
 const reply=client=>client.wait(client.send('ENEMY_CHOICE_REQUEST1074',request),m=>m.data?.id===request.id);
 assert.equal((await reply(b)).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await reply(a)).type,'ENEMY_CHOICE_RESULT1074');
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:phase,state:{...state,game:{...game,round:phase+1,phase:'Hero Phase'}}}),
  m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/resolved Shield Bash defeat/);
 const damage=W.damageEnemy(game,attacker,1,{attackerId:'Aldric',attackerKind:'hero',isAttack:false,
  weaponAttack:false,damageType:'Physical'});
 assert.equal(damage.defeated,true);
 game.heroKills3259={Aldric:1};
 game.tiles[origin].enemies=[];
 if(withRiposte){
  const raider=game.tiles['0,0'].enemies[0];
  W.activationStart(game,raider);
  const hit={hitId:raider.enemyState1074.activationToken+'/1',melee:true,enemyId:raider.roomEnemyId3301,
   enemyKey:'0,0',enemyHpBefore:raider.hp,beforeState:copy(raider.enemyState1074),heroHpBefore:game.hp,heroHpAfter:game.hp,
   heroConditions:copy(game.conditions),enemyConditions:copy(raider.conditions)};
  const packet={...request,id:'TROPHY-STEEL-AFTER-SHIELD',sourceUid:raider.roomEnemyId3301,steelLongswordRiposte1061:hit};
  delete packet.shieldBash;
  const approval=await a.wait(a.send('ENEMY_CHOICE_REQUEST1074',packet),m=>m.data?.id===packet.id);
  assert.equal(approval.type,'ENEMY_CHOICE_RESULT1074',approval.data.reason);
  const riposte=W.steelLongswordRiposte(game,'Aldric',raider,hit);
  assert.equal(riposte.defeated,true);
  assert.deepEqual(riposte.receipt,approval.data.riposte);
  game.heroKills3259.Aldric=2;
  game.tiles['0,0'].enemies=[];
 }
 assert.equal(game.gold,40);
 const file=path.join(dir,name+'.json');
 fs.mkdirSync(file+'.tmp');
 try{
  const failed=await commit();
  assert.match(failed.data.reason,/Shield Bash could not be saved/);
  const prior=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  assert.equal(prior.gold,40);
  assert.equal(prior.tiles[origin].enemies[0].hp,1);
  assert.equal(prior.trophyHunter1061,undefined);
 }finally{fs.rmdirSync(file+'.tmp')}
 const accepted=await commit();
 assert.equal(accepted.type,'ROUND_RESOLVE_ACK',accepted.data.reason);
 const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(saved.gold,45);
 assert.equal(one(saved),undefined);
 assert.deepEqual(Object.values(saved.trophyHunter1061.defeats),[{hero:'Aldric',enemyId}]);
 assert.equal((await commit()).type,'ROUND_RESOLVE_REJECTED');
 assert.deepEqual((await b.canonical()).data.game.trophyHunter1061,saved.trophyHunter1061);
});

test('Trophy Hunter settles the accepted lethal Steel Longsword Riposte with the saved Enemy phase',async()=>{
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:'Lyra',enemy:{hp:1,armor:0,attack:0},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.activeHero='Aldric';g.gold=40;g.equipped.Aldric={Weapon:'EQ004',Accessory:['EQ101']};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const state=copy((await a.canonical()).data),game=state.game,enemy=one(game);
 const read=async client=>(await client.canonical()).data.game;
 game.phase='World Phase';
 W.activationStart(game,enemy);
 const hit={hitId:enemy.enemyState1074.activationToken+'/1',melee:true,heroHpBefore:game.hp,heroHpAfter:game.hp,
  enemyId:enemy.roomEnemyId3301,enemyKey:'0,0',enemyHpBefore:enemy.hp,beforeState:copy(enemy.enemyState1074),
  heroConditions:game.conditions,enemyConditions:enemy.conditions};
 const request={id:'TROPHY-HUNTER-STEEL-RIPOSTE',targetId:'Aldric',sourceUid:enemy.roomEnemyId3301,phaseTxnId:job.phaseTxnId,
  sourceHash1074:C.source.sha256,steelLongswordRiposte1061:hit};
 const reply=client=>client.wait(client.send('ENEMY_CHOICE_REQUEST1074',request),m=>m.data?.id===request.id);
 assert.equal((await reply(b)).type,'ENEMY_CHOICE_REJECTED1074');
 const approved=await reply(a);
 assert.equal(approved.type,'ENEMY_CHOICE_RESULT1074',approved.data.reason);
 const receipt=approved.data.riposte;
 assert.equal(receipt.hpBefore,1);
 assert.equal(receipt.hpAfter,0);
 assert.deepEqual((await reply(a)).data.riposte,receipt);
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state:{...state,game:{...game,round:job.round+1,phase:'Hero Phase'}}}),
  m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/exactly the approved Steel Longsword Riposte/);
 const resolved=W.steelLongswordRiposte(game,'Aldric',enemy,hit);
 assert.deepEqual(resolved.receipt,receipt);
 assert.equal(resolved.defeated,true);
 assert.equal(game.gold,40);
 assert.equal(game.trophyHunter1061,undefined);
 const kills=game.heroKills3259??={};kills.Aldric=Number(kills.Aldric||0)+1;
 game.tiles['0,0'].enemies=[];
 game.trophyHunter1061={scope:'worker-claimed-gold',defeats:{claimed:{hero:'Lyra',enemyId:'unrelated'}}};
 const saveFile=path.join(dir,name+'.json'),blocked=saveFile+'.tmp';
 fs.mkdirSync(blocked);
 try{
  const failure=await commit();
  assert.equal(failure.type,'ROUND_RESOLVE_REJECTED',failure.data.reason);
  assert.match(failure.data.reason,/Steel Longsword Riposte could not be saved/);
  const unchanged=JSON.parse(fs.readFileSync(saveFile,'utf8')).state.game;
  assert.equal(unchanged.gold,40);
  assert.equal(unchanged.trophyHunter1061,undefined);
  assert.equal(one(unchanged).hp,1);
 }finally{fs.rmdirSync(blocked)}
 const complete=await commit();
 assert.equal(complete.type,'ROUND_RESOLVE_ACK',complete.data.reason);
 const saved=JSON.parse(fs.readFileSync(saveFile,'utf8')).state.game;
 assert.equal(saved.gold,45);
 assert.equal(one(saved),undefined);
 assert.deepEqual(Object.values(saved.trophyHunter1061.defeats),[{hero:'Aldric',enemyId:receipt.enemyId}]);
 assert.equal((await commit()).type,'ROUND_RESOLVE_REJECTED');
 assert.equal((await read(b)).gold,45);
 const token=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(a.ws,'close');a.ws.terminate();await ended;
 const owner=await connect(name,'Aldric');
 await owner.wait(owner.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
 assert.deepEqual((await read(owner)).trophyHunter1061,saved.trophyHunter1061);
});

test('Trophy Hunter saves the authenticated owner’s first printed Goblin award with rollback, replay and rejoin',async()=>{
 const {a,b,name}=await room('E020',{enemy:{hp:1,name:'Goblin-named Wolf'},setup(g){
  g.gold=40;
  g.equipped.Lyra.Accessory=['EQ101'];
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  const roadblock=require('../public/encounter-deck-rules-33624.js').catalog({}).find(card=>card.id==='EN001');
  g.encDeck=[{...roadblock,fixedSeverity:1}];
  const targets=g.tiles['0,0'].enemies;
  for(const [id,uid] of [['E001','qualifying-raider'],['E003','second-spearman']]){
   const printed=C.get(id);
   targets.push({...copy(printed),enemyId:id,enemyUid1074:uid,hp:1,conditions:[],enemyState1074:{}});
  }
 }});
 const canonical=async()=>((await b.canonical()).data.game);
 assert.equal((await hit(a,1)).ack.type,'COMBAT_COMMAND_ACK');
 assert.equal((await canonical()).gold,40);
 const before=await canonical(),packet=damagePacket(before,1),id='TROPHY-HUNTER-FIRST';
 const command={id,changes:packet.changes,enemyEvents1074:[packet.event]};
 assert.equal((await b.rpc('COMBAT_COMMAND','',command)).type,'COMBAT_COMMAND_REJECTED');

 const roomFile=path.join(dir,name+'.json'),backup=roomFile+'.backup';
 fs.renameSync(roomFile,backup);
 fs.mkdirSync(roomFile);
 try{
  const failed=await a.rpc('COMBAT_COMMAND','',command);
  assert.equal(failed.type,'COMBAT_COMMAND_REJECTED');
  assert.match(failed.data.reason,/Trophy Hunter award could not be saved/);
  assert.equal((await canonical()).gold,40);
  assert.equal((await canonical()).trophyHunter1061,undefined);
 }finally{
  fs.rmdirSync(roomFile);
  fs.renameSync(backup,roomFile);
 }
 const committed=await a.rpc('COMBAT_COMMAND','',command);
 assert.equal(committed.type,'COMBAT_COMMAND_ACK',committed.data.reason);
 const first=(await canonical()).trophyHunter1061;
 assert.deepEqual(Object.values(first.defeats),[{hero:'Lyra',enemyId:packet.event.enemyId}]);
 assert.equal((await canonical()).gold,45);
 assert.equal((await a.rpc('COMBAT_COMMAND','',command)).type,'COMBAT_COMMAND_ACK');
 const forged=await b.canonical();
 forged.data.game.gold=100;
 delete forged.data.game.trophyHunter1061;
 await patch(b,forged.data);
 assert.equal((await canonical()).gold,45);
 assert.deepEqual((await canonical()).trophyHunter1061,first);

 a.ws.terminate();
 const owner=await connect(name,'Lyra');
 await owner.wait(owner.send('JOIN',{}),message=>message.type==='ROOM_STATE');
 assert.deepEqual((await owner.canonical()).data.game.trophyHunter1061,first);
 const claim=await owner.rpc('TURN_COMMAND','CLAIM_TURN');
 assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
 const same=await canonical(),spearman=same.tiles['0,0'].enemies.find(enemy=>enemy.enemyId==='E003'&&enemy.hp>0);
 const defeat=async(target,game)=>{
  const packet=damagePacket(game,target.hp,{},target.roomEnemyId3301);
  const result=await owner.rpc('COMBAT_COMMAND','',{changes:packet.changes,enemyEvents1074:[packet.event]});
  assert.equal(result.type,'COMBAT_COMMAND_ACK',result.data.reason);
  const remaining=(await canonical()).tiles['0,0'].enemies.find(enemy=>enemy.roomEnemyId3301===target.roomEnemyId3301);
  assert.ok(!remaining||remaining.hp===0);
  return packet;
 };
 await defeat(spearman,same);
 const repeatedState=await canonical();
 assert.equal(repeatedState.gold,45);
 assert.deepEqual(repeatedState.trophyHunter1061,first);
 const draw=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0,hero:'Lyra'}});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 const pending=draw.data.result.pending;
 assert.equal(pending.card.id,'EN001');
 assert.equal(pending.severity,1);
 assert.equal(pending.text,'1 E001');
 const printed=C.get('E001');
 const resolved=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{
  encounterSerial33621:pending.encounterSerial33621,
  spawnedEnemies:[{tileKey:'0,0',clientSpawnId:'new-roadblock-raider',enemy:{...copy(printed),enemyId:'E001',conditions:[]}}]
 });
 assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
 const roadblock=await canonical(),raider=roadblock.tiles['0,0'].enemies.find(enemy=>enemy.roomSpawnNonce3306==='new-roadblock-raider');
 assert.equal(raider.enemyId,'E001');
 assert.equal(raider.roomDivineResolveEncounter1061,'ROOM-ENCOUNTER-'+pending.encounterSerial33621);
 const next=await defeat(raider,roadblock);
 const saved=JSON.parse(fs.readFileSync(roomFile,'utf8')).state.game;
 assert.equal(saved.gold,65);
 assert.deepEqual(Object.values(saved.trophyHunter1061.defeats),[
  ...Object.values(first.defeats),{hero:'Lyra',enemyId:next.event.enemyId}
 ]);
});

test('Piercing Note records its exact Enemy activation duration only after damage in the authenticated room',async()=>{
 const hero='Cassian',cardId='H008-001',source='Piercing Note',name='PIERCING-NOTE-PRINTED-STATUS';
 const cards=['guarded-note','damaging-note'].map(uid=>({id:cardId,uid,name:source,cost:1,
  speed:'Action',category:'Attack',range:'Within 2 Connections',target:'One Enemy'}));
 const seed=fixture('E001',{enemy:{hp:24,max:24},setup(g,enemy){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.activeHero=hero;g.partyHeroes=[hero,'Aldric'];g.levels[hero]=1;g.inventory[hero]=[];
  g.equipped[hero]={Accessory:[]};g.heroRuntimeStates={[hero]:{x:0,y:0,hp:10,maxHp:10,actions:3,
   conditions:[],hand:cards,deck:[],discard:[]}};
  g.tiles['0,0'].enemies.length=0;g.tiles['2,0'].enemies=[enemy];
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:hero,started:{Cassian:true,Aldric:false},
   startSeqByHero:{Cassian:1,Aldric:0},actions:{Cassian:3,Aldric:0},passed:{},activationSeq:1,seq:1};
 }});
 fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify({room:name,state:{adventureStarted32723:true,game:seed}}));
 const a=await connect(name,hero),b=await connect(name,'Aldric');
 for(const client of [a,b])await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const use=async(uid,amount)=>{
  const pay=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1});
  assert.equal(pay.type,'TURN_COMMAND_ACK',pay.data.reason);
  const g=(await a.canonical()).data.game;
  const hit=await a.rpc('COMBAT_COMMAND','',{changes:[],enemyEvents1074:[{
   enemyId:one(g).roomEnemyId3301,beforeState:one(g).enemyState1074||{},incoming:amount,afterDamage:amount,
   attack:{eventId:'printed-status-'+uid,equipmentCard1061:cardId,equipmentCardUid1061:uid,
    attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:false,ranged:true,melee:false,damageType:'Physical'},
  }]});
  assert.equal(hit.type,'COMBAT_COMMAND_ACK',hit.data.reason);
 };
 await use(cards[0].uid,0);
 assert.equal(S.has(one((await b.canonical()).data.game),'Shaken'),false);
 await use(cards[1].uid,2);
 const packet=await b.canonical(),enemy=one(packet.data.game);
 assert.equal(enemy.hp,22);
 assert.equal(S.has(enemy,'Shaken'),true);
 assert.deepEqual(enemy.statusDurations33628.Shaken.sources,[{source:cardId,appliedToken:null,
  round:1,duration:'Until the end of its next activation.'}]);
 const credential=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(a.ws,'close');a.ws.terminate();await ended;
 const rejoined=await connect(name,hero);
 await rejoined.wait(rejoined.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 const resumed=one((await rejoined.canonical()).data.game);
 assert.deepEqual(resumed.statusDurations33628,enemy.statusDurations33628);
 assert.equal(S.has(resumed,'Shaken'),true);
});

test('Fortress Plate rejects the printed Push and Pull movement receipts in authenticated rooms',async()=>{
 for(const {id,ability} of [{id:'E010',ability:'CrushingBlow'},{id:'E060',ability:'ReelIn'}]){
  for(const equipped of [true,false]){
   const {a,b,name}=await room(id,{setup(g,en){
    g.equipped.Lyra.Armor=equipped?'EQ093':null;
    g.lyra.baseArmor=equipped?5:0;
    if(id==='E060'){
     g.hero.x=1;
     g.tiles['0,0'].enemies.pop();
     g.tiles['1,0'].enemies.push(en);
    }
    const guard={...copy(C.get('E003')),enemyId:'E003',enemyUid1074:'plate-test-second-enemy',hp:1,conditions:[],enemyState1074:{}};
    g.tiles['0,0'].enemies.unshift(guard);
   }});
   const read=async()=>((await b.canonical()).data.game);
   const g=await read(),source=W.all(g).find(row=>W.enemyId(row.en)===id).en;
   if(equipped){
    const armorNow=W.normalHero(g,'Lyra').armor;
    assert.equal(armorNow,id==='E010'?6:5);
   }
   const ctx=W.context(g,source),lyra=ctx.heroes.find(hero=>hero.id==='Lyra');
   const plan=id==='E010'?W.A.afterDamage(ctx,lyra,1):W.A.activationStart(ctx);
   const effect=plan.effects.find(effect=>effect.type==='moveHero'&&effect.ability===`${id}.${ability}`);
   assert.equal(effect?.targetId,'Lyra');
   assert.equal(effect.toKey,'1,0');
   const receipt={hero:'Lyra',fromKey:effect.fromKey,toKey:effect.toKey,forced:effect.forced,
    forcedKind1061:effect.ability,surcharge:0,entryHpDelta:0};
   const moved=await a.rpc('HERO_COMMAND','',{changes:[{hero:'Lyra',to:{x:1,y:0}}],enemyMoves1074:[receipt]});
   assert.equal(moved.type,equipped?'HERO_COMMAND_REJECTED':'HERO_COMMAND_ACK',moved.data.reason);
   if(equipped){
    assert.match(moved.data.reason,/Fortress Plate.*Immovable/);
    assert.equal((await read()).lyra.x,0);
    if(id==='E010'){
     const defeated=await hit(a,1);
     assert.equal(defeated.ack.type,'COMBAT_COMMAND_ACK',defeated.ack.data.reason);
     const after=await read();
     assert.equal(after.tiles['0,0'].enemies.length,1);
     assert.equal(W.normalHero(after,'Lyra').armor,5);
    }
    const closed=once(a.ws,'close');a.ws.terminate();await closed;
    const owner=await connect(name,'Lyra');
    await owner.wait(owner.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
    const rejoined=(await owner.canonical()).data.game;
    assert.equal(rejoined.lyra.x,0);
    assert.equal(W.normalHero(rejoined,'Lyra').armor,5);
   }else assert.equal((await read()).lyra.x,1);
  }
 }
});

test('Fortress Plate keeps the printed Push and Pull out of authenticated Enemy Phase resolution',async()=>{
 for(const {id,ability} of [{id:'E010',ability:'CrushingBlow'},{id:'E060',ability:'ReelIn'}]){
  const {a,b,name}=await room(id,{setup(g,en){
   g.equipped.Lyra.Armor='EQ093';
   if(id==='E060'){
    g.hero.x=1;
    g.tiles['0,0'].enemies.pop();
    g.tiles['1,0'].enemies.push(en);
   }
  }});
  assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
  assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const at=a.messages.length;
  assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
  const job=(await a.wait(at,message=>message.type==='ROUND_RESOLVE')).data;
  const state=(await a.canonical()).data,g=state.game,source=one(g),logs=[];
  g.phase='Enemy Phase';
  const options={log(line){logs.push(line);(g.adventureLog??=[]).unshift(line)}};
  let plan;
  if(id==='E010'){
   const lyra=W.normalHero(g,'Lyra');
   const hit={type:'damage',targetId:'Lyra',sourceId:id,sourceUid:W.uid(g,source),amount:1,ability:`${id}.${ability}`};
   assert.equal(W.apply(g,hit,options),true);
   plan=W.run(g,source,'afterDamage',[lyra,1],options);
  }else plan=W.activationStart(g,source,options);
  assert.ok(plan.effects.some(effect=>effect.type==='moveHero'&&effect.ability===`${id}.${ability}`&&effect.toKey==='1,0'));
  assert.ok(logs.some(line=>line.includes('Fortress Plate — Immovable')));
  Object.assign(g,{round:job.round+1,phase:'Hero Phase'});
  const result={token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:job.round,state};
  const committed=await a.wait(a.send('ROUND_RESOLVE_RESULT',result),packet=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(packet.type));
  assert.equal(committed.type,'ROUND_RESOLVE_ACK',committed.data.reason);
  const saved=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
  assert.equal(saved.lyra.x,0);
  assert.equal(saved.lyra.hp,id==='E010'?7:8);
  assert.equal(saved.equipped.Lyra.Armor,'EQ093');
 }
});

test('EQ088 keeps the signed Goblin Attack penalty and allows the real War Chief Push and Dorga Pull',async()=>{
 for(const id of ['E003','E010','E060']){
  const {a,b,name}=await room(id,{enemy:{attack:7},setup(g,en){
   g.equipped.Lyra.Armor='EQ088';
   Object.assign(g.lyra,{baseArmor:3,hp:20,maxHp:20});
   g.hero.x=id==='E060'?1:2;
   if(id==='E060')g.tiles['1,0'].enemies=g.tiles['0,0'].enemies.splice(0);
  }});
  assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
  assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const at=a.messages.length;
  assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
  const job=(await a.wait(at,packet=>packet.type==='ROUND_RESOLVE')).data;
  const state=(await a.canonical()).data,g=state.game,source=one(g),before=g.lyra.hp;
  g.phase='Enemy Phase';
  const defender=W.normalHero(g,'Lyra'),uid=W.uid(g,source);
  let damage=0;
  if(id==='E060'){
   const plan=W.activationStart(g,source);
   assert.ok(plan.effects.some(effect=>effect.ability==='E060.ReelIn'&&effect.targetId==='Lyra'));
  }else{
   const printed=W.context(g,source),attack=W.A.actionPlan(printed,defender).attacks.find(hit=>hit.targetId==='Lyra');
   assert.ok(attack);
   const bonus=W.attackMods(g,source,defender,{...attack,isAttack:true}).attackBonus;
   assert.equal(bonus,-1);
   assert.equal(defender.armor,3);
   damage=Math.max(1,6+source.attack+bonus-defender.armor);
   assert.equal(W.apply(g,{type:'damage',targetId:'Lyra',sourceId:id,sourceUid:uid,amount:damage,
    ability:attack.ability,isAttack:true}),true);
   if(id==='E010'){
    const plan=W.run(g,source,'afterDamage',[defender,damage]);
    assert.ok(plan.effects.some(effect=>effect.ability==='E010.CrushingBlow'&&effect.targetId==='Lyra'));
   }
  }
  const expected={x:id==='E003'?0:1,hp:before-damage,armor:'EQ088'};
  Object.assign(g,{round:job.round+1,phase:'Hero Phase'});
  const response={token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:job.round,state};
  const signed=await a.wait(a.send('ROUND_RESOLVE_RESULT',response),packet=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(packet.type));
  assert.equal(signed.type,'ROUND_RESOLVE_ACK',signed.data.reason);
  const token=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
  const ended=once(a.ws,'close');a.ws.terminate();await ended;
  const resumed=await connect(name,'Lyra');
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
  for(const game of [(await resumed.canonical()).data.game,JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game]){
   assert.deepEqual({x:game.lyra.x,hp:game.lyra.hp,armor:game.equipped.Lyra.Armor},expected,id);
  }
 }
});

test('Warg-Hunter Crossbow honors printed Beast Armor and two authenticated Basic Attacks through rejoin and next turn',async()=>{
 const {a,b,name}=await room('E020',{enemy:{hp:30,max:30,armor:4},setup(g){
  g.equipped.Lyra.Weapon='EQ114';
  g.tiles['0,0'].enemies.push({...copy(C.get('E001')),enemyId:'E001',enemyUid1074:'wolf-name-only',
   name:'Fake Beast',traits:'Beast',hp:30,max:30,armor:4,conditions:[],enemyState1074:{}});
 }});
 const roomGame=async()=>((await b.canonical()).data.game);
 const ordinary=async(owner,enemyId,id,{pay=true,round=1}={})=>{
  if(pay){
   const paid=await owner.rpc('TURN_COMMAND','ADJUST_ACTIONS',{round,delta:-1,combatPending33621:true,reason:'attack'});
   assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
  }
  const game=await roomGame(),enemy=W.all(game).find(({en})=>W.enemyId(en)===enemyId).en;
  const attack={attackerId:'Lyra',attackerKind:'hero',isAttack:true,weaponAttack:true,equipmentCard1061:'BASIC',
   equipmentAttackId:`HA1074-${++eventSerial}`,eventId:id+'-hit',melee:true,ranged:false,damageType:'Piercing'};
  const armor=Math.max(0,S.armorValue(enemy,enemy.armor)+W.enemyArmor(game,enemy,attack));
  const damage=Math.max(1,12-armor),packet={id,round,changes:[{enemyId:enemy.roomEnemyId3301,hpDelta:-damage}],
   enemyEvents1074:[{enemyId:enemy.roomEnemyId3301,attack,incoming:damage,afterDamage:damage,beforeState:enemy.enemyState1074||{}}]};
  const reply=await owner.rpc('COMBAT_COMMAND','',packet);
  return {reply,packet,armor,damage,enemyId:enemy.roomEnemyId3301};
 };
 const beast=await ordinary(a,'E020','WARG-HUNTER-FIRST');
 assert.equal(beast.reply.type,'COMBAT_COMMAND_ACK',beast.reply.data.reason);
 assert.deepEqual([beast.armor,beast.damage],[3,9]);
 assert.equal(W.find(await roomGame(),beast.enemyId).en.hp,21);
 assert.equal((await a.rpc('COMBAT_COMMAND','',beast.packet)).data.duplicate,true);
 const nonBeast=await ordinary(a,'E001','WARG-HUNTER-SECOND');
 assert.equal(nonBeast.reply.type,'COMBAT_COMMAND_ACK',nonBeast.reply.data.reason);
 assert.deepEqual([nonBeast.armor,nonBeast.damage],[4,8]);
 const after=await roomGame(),readLedger=game=>game.enemyRules1074.receipts.wargHunter1061.Lyra;
 assert.equal(W.find(after,nonBeast.enemyId).en.hp,22);
 assert.equal(readLedger(after).attacks.length,2);
 assert.equal(after.lyra.actions,1);

 const credential=(await a.wait(0,packet=>packet.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(a.ws,'close');a.ws.terminate();await closed;
 const owner=await connect(name,'Lyra');
 await owner.wait(owner.send('JOIN',{rejoinToken3321:credential}),packet=>packet.type==='ROOM_STATE');
 assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 assert.deepEqual(readLedger((await owner.canonical()).data.game),readLedger(after));
 const blocked=await ordinary(owner,'E020','WARG-HUNTER-THIRD',{pay:false});
 assert.equal(blocked.reply.type,'COMBAT_COMMAND_REJECTED');
 assert.match(blocked.reply.data.reason,/Slow Reload prevents a third Attack/);
 assert.equal(W.find(await roomGame(),beast.enemyId).en.hp,21);
 assert.equal((await roomGame()).lyra.actions,1);

 const at=owner.messages.length,peerAt=b.messages.length;
 assert.equal((await owner.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const isJob=packet=>packet.type==='ROUND_RESOLVE';
 const {worker,request}=await Promise.race([
  owner.wait(at,isJob).then(request=>({worker:owner,request})),
  b.wait(peerAt,isJob).then(request=>({worker:b,request})),
 ]);
 const state=(await worker.canonical()).data;
 Object.assign(state.game,{round:request.data.round+1,phase:'Hero Phase',passedHeroes32521:{},activeHero:'Lyra',turnHero:null});
 const result={token:request.data.token,phaseTxnId:request.data.phaseTxnId,beforeDigest:request.data.beforeDigest,fromRound:request.data.round,state};
 const settled=await worker.wait(worker.send('ROUND_RESOLVE_RESULT',result),packet=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(packet.type));
 assert.equal(settled.type,'ROUND_RESOLVE_ACK',settled.data.reason);
 const next=await roomGame();
 assert.equal(next.round,2);
 if(next.roomAuthority3300.turnHero==='Aldric'){
  const skip=await b.rpc('TURN_COMMAND','PASS',{round:next.round});
  assert.equal(skip.type,'TURN_COMMAND_ACK',skip.data.reason);
 }
 const nextTurn=await owner.rpc('TURN_COMMAND','CLAIM_TURN',{round:next.round});
 assert.equal(nextTurn.type,'TURN_COMMAND_ACK',nextTurn.data.reason);
 const fresh=await ordinary(owner,'E020','WARG-HUNTER-NEXT',{round:next.round});
 assert.equal(fresh.reply.type,'COMBAT_COMMAND_ACK',fresh.reply.data.reason);
 const saved=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.equal(W.find(saved,beast.enemyId).en.hp,12);
 assert.notEqual(readLedger(saved).turn,readLedger(after).turn);
 assert.equal(readLedger(saved).attacks.length,1);
});

test('Light Crossbow reduces real Armor in the owner-only Night Sovereign Attack and after room rejoin',async()=>{
 const Night=require('../public/night-sovereign-1061.js');
 const {a,b,name}=await room('E018',{enemy:{hp:40,max:40},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
  g.xp.Lyra=13500;g.levels.Lyra=16;g.equipped.Lyra.Weapon='EQ053';
 }});
 const before=(await a.canonical()).data.game;
 const command={id:'LIGHT-CROSSBOW-NIGHT-SOVEREIGN',weapon:Night.weapon(before),targetIds:[one(before).roomEnemyId3301]};
 assert.equal(command.weapon.id,'EQ053');
 assert.equal((await b.rpc('MECHANICS_COMMAND','NIGHT_SOVEREIGN_1061',command)).type,'MECHANICS_COMMAND_REJECTED');
 const reply=await a.rpc('MECHANICS_COMMAND','NIGHT_SOVEREIGN_1061',command);
 assert.equal(reply.type,'MECHANICS_COMMAND_ACK',reply.data.reason);
 const [hit]=reply.data.result.attacks;
 assert.equal(hit.armor,2);
 assert.equal(hit.damage,hit.attackValue-2);
 assert.equal((await a.rpc('MECHANICS_COMMAND','NIGHT_SOVEREIGN_1061',command)).data.duplicate,true);
 const after=(await b.canonical()).data.game;
 assert.equal(one(after).hp,one(before).hp-hit.damage);
 assert.equal(after.lyra.actions,before.lyra.actions);
 a.ws.terminate();
 const owner=await connect(name,'Lyra');
 await owner.wait(owner.send('JOIN',{}),message=>message.type==='ROOM_STATE');
 const resumed=(await owner.canonical()).data.game;
 assert.equal(one(resumed).hp,one(after).hp);
 assert.deepEqual(resumed.nightSovereign1061,after.nightSovereign1061);
});

test('Trophy Hunter pays once for Night Sovereign’s two room Goblin defeats and rolls back with the Attack',async()=>{
 const Night=require('../public/night-sovereign-1061.js');
 const {a,b,name}=await room('E020',{enemy:{hp:1,name:'Goblin-named Wolf'},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
  g.xp.Lyra=13500;g.levels.Lyra=16;g.equipped.Lyra.Accessory=['EQ101'];g.gold=40;
  for(const enemyId of ['E001','E003']){
   g.tiles['0,0'].enemies.push({...copy(C.get(enemyId)),enemyId,enemyUid1074:'night-'+enemyId,
    hp:1,conditions:[],enemyState1074:{}});
  }
 }});
 const read=async client=>(await client.canonical()).data.game;
 const before=await read(a),targets=before.tiles['0,0'].enemies;
 const command={id:'TROPHY-HUNTER-NIGHT-SOVEREIGN',weapon:Night.weapon(before),targetIds:targets.map(enemy=>enemy.roomEnemyId3301)};
 const attack=client=>client.rpc('MECHANICS_COMMAND','NIGHT_SOVEREIGN_1061',command);
 assert.equal((await attack(b)).type,'MECHANICS_COMMAND_REJECTED');
 const roomFile=path.join(dir,name+'.json'),blocked=roomFile+'.tmp';
 fs.mkdirSync(blocked);
 try{
  const failed=await attack(a);
  assert.equal(failed.type,'MECHANICS_COMMAND_REJECTED');
  assert.match(failed.data.reason,/could not be saved/);
  const rejected=await read(b);
  assert.equal(rejected.gold,40);
  assert.equal(rejected.trophyHunter1061,undefined);
  assert.equal(rejected.nightSovereign1061,undefined);
  assert.deepEqual(rejected.tiles['0,0'].enemies.map(enemy=>enemy.hp),[1,1,1]);
 }finally{fs.rmdirSync(blocked)}
 const completed=await attack(a);
 assert.equal(completed.type,'MECHANICS_COMMAND_ACK',completed.data.reason);
 assert.deepEqual(completed.data.result.enemyDamage.map(hit=>hit.hpAfter),[0,0,0]);
 assert.equal((await attack(a)).data.duplicate,true);
 const after=await read(b);
 assert.equal(after.gold,45);
 assert.deepEqual(Object.values(after.trophyHunter1061.defeats),[{hero:'Lyra',enemyId:targets[1].roomEnemyId3301}]);
 assert.equal(after.lyra.actions,before.lyra.actions);
 const credential=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(a.ws,'close');a.ws.terminate();await ended;
 const owner=await connect(name,'Lyra');
 await owner.wait(owner.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 const resumed=await read(owner),saved=JSON.parse(fs.readFileSync(roomFile,'utf8')).state.game;
 for(const state of [resumed,saved]){
  assert.equal(state.gold,45);
  assert.deepEqual(state.trophyHunter1061,after.trophyHunter1061);
  assert.deepEqual(state.nightSovereign1061,after.nightSovereign1061);
 }
});

test('EQ114 Night Sovereign rejects two targets before any cost or use when one Attack remains in the room',async()=>{
 const Night=require('../public/night-sovereign-1061.js');
 const {a,b,name}=await room('E018',{enemy:{hp:40,max:40},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
  g.xp.Lyra=13500;g.levels.Lyra=16;g.equipped.Lyra.Weapon='EQ114';
  g.tiles['0,0'].enemies.push({...copy(C.get('E020')),enemyId:'E020',enemyUid1074:'night-warg-beast',
   hp:40,max:40,armor:4,conditions:[],enemyState1074:{}});
 }});
 const paid=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'});
 assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
 const first=await hit(a,5,{weaponAttack:true,weaponId:'EQ114',ranged:true,melee:false});
 assert.equal(first.ack.type,'COMBAT_COMMAND_ACK',first.ack.data.reason);
 const read=async client=>((await client.canonical()).data.game);
 const before=await read(b),[firstId,beastId]=before.tiles['0,0'].enemies.map(enemy=>enemy.roomEnemyId3301);
 assert.equal(Night.options(before,'Lyra',{turnHero:'Lyra'}).maxTargets,1);
 const weapon=Night.weapon(before),request={id:'EQ114-NIGHT-VALID',weapon,targetIds:[beastId]};
 const denied=await a.rpc('MECHANICS_COMMAND','NIGHT_SOVEREIGN_1061',{id:'EQ114-NIGHT-TOO-MANY',weapon,targetIds:[firstId,beastId]});
 assert.equal(denied.type,'MECHANICS_COMMAND_REJECTED');
 assert.match(denied.data.reason,/Slow Reload prevents a third Attack/);
 assert.deepEqual(await read(b),before);
 const reply=await a.rpc('MECHANICS_COMMAND','NIGHT_SOVEREIGN_1061',request);
 assert.equal(reply.type,'MECHANICS_COMMAND_ACK',reply.data.reason);
 const [attack]=reply.data.result.attacks,settled=await read(b);
 assert.equal(reply.data.result.attacks.length,1);
 assert.equal(attack.armor,3);
 assert.equal(W.find(settled,beastId).en.hp,40-attack.damage);
 assert.equal(W.find(settled,firstId).en.hp,35);
 assert.equal(settled.lyra.actions,before.lyra.actions);
 assert.equal(settled.enemyRules1074.receipts.wargHunter1061.Lyra.attacks.length,2);
 assert.equal((await a.rpc('MECHANICS_COMMAND','NIGHT_SOVEREIGN_1061',request)).data.duplicate,true);
 const credential=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(a.ws,'close');a.ws.terminate();await ended;
 const resumed=await connect(name,'Lyra');
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 const saved=await read(resumed);
 assert.deepEqual(saved.nightSovereign1061,settled.nightSovereign1061);
 assert.deepEqual(saved.enemyRules1074.receipts.wargHunter1061,settled.enemyRules1074.receipts.wargHunter1061);
});

test('Arcane Ballista pays one Basic Attack, preserves Barrier, and readies only on the owner’s real next turn',async()=>{
 const Attack=require('../public/enemy-hero-attack-v1074.js');
 const {a,b,name}=await room('E004',{enemy:{hp:40,max:40,armor:8,conditions:[{name:'Barrier',remaining:2}]},setup(g){
  g.equipped.Lyra.Weapon='EQ058';
 }});
 const read=async owner=>(await owner.canonical()).data.game;
 const attack={weaponAttack:true,weaponId:'EQ058',equipmentCard1061:'BASIC',damageType:'Force',
  arcaneBallista1061:{copy:'EQ058'}};
 const packetFor=(game,id)=>{const {changes,event}=damagePacket(game,6,attack);return {id,round:game.round,changes,enemyEvents1074:[event]}};
 const shot=packetFor(await read(a),'BALLISTA-BASIC');
 const fire=(owner,packet)=>owner.rpc('COMBAT_COMMAND','',packet);
 assert.match((await fire(a,shot)).data.reason,/current paid Attack/);
 const pay=(owner,round)=>owner.rpc('TURN_COMMAND','ADJUST_ACTIONS',{round,delta:-1,combatPending33621:true,reason:'arcane-ballista-attack-payment'});
 assert.equal((await pay(a,1)).type,'TURN_COMMAND_ACK');
 const file=path.join(dir,name+'.json'),blocker=file+'.tmp';
 fs.mkdirSync(blocker);
 try{assert.match((await fire(a,shot)).data.reason,/could not be saved/)}finally{fs.rmdirSync(blocker)}
 assert.equal(one(await read(b)).hp,40);
 assert.equal(Attack.arcaneBallistaExhausted(await read(b),'Lyra'),false);
 const accepted=await fire(a,shot);assert.equal(accepted.type,'COMBAT_COMMAND_ACK',accepted.data.reason);
 assert.equal((await fire(a,shot)).data.duplicate,true);
 const exhausted=await read(b);
 assert.equal(one(exhausted).hp,34);
 assert.deepEqual(one(exhausted).conditions,[{name:'Barrier',remaining:2}]);
 assert.equal(Attack.arcaneBallistaExhausted(exhausted,'Lyra'),true);
 assert.deepEqual(accepted.data.combat[Attack.arcaneBallistaField],{EQ058:true});
 const observation=await b.wait(b.send('REQUEST_COMBAT_STATE',{}),message=>message.type==='COMBAT_STATE');
 assert.deepEqual(observation.data[Attack.arcaneBallistaField],{EQ058:true});
 assert.match((await fire(a,packetFor(exhausted,'EXHAUSTED-BALLISTA'))).data.reason,/Exhausted/);
 const reload=await a.rpc('MECHANICS_COMMAND','RELOAD_HEAVY_CROSSBOW_1061');
 assert.equal(reload.type,'MECHANICS_COMMAND_REJECTED');assert.equal((await read(b)).lyra.actions,exhausted.lyra.actions);
 const credential=(await a.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(a.ws,'close');a.ws.terminate();await closed;
 const owner=await connect(name,'Lyra');
 await owner.wait(owner.send('JOIN',{rejoinToken3321:credential}),message=>message.type==='ROOM_STATE');
 assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 assert.equal(Attack.arcaneBallistaExhausted(await read(owner),'Lyra'),true);
 const at=owner.messages.length,peerAt=b.messages.length;
 assert.equal((await owner.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 assert.equal(Attack.arcaneBallistaExhausted(await read(b),'Lyra'),true);
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const isJob=message=>message.type==='ROUND_RESOLVE';
 const {worker,request}=await Promise.race([
  owner.wait(at,isJob).then(request=>({worker:owner,request})),b.wait(peerAt,isJob).then(request=>({worker:b,request})),
 ]);
 const state=(await worker.canonical()).data;
 Object.assign(state.game,{round:2,phase:'Hero Phase',passedHeroes32521:{},activeHero:'Lyra',turnHero:null});
 const result={token:request.data.token,phaseTxnId:request.data.phaseTxnId,beforeDigest:request.data.beforeDigest,fromRound:request.data.round,state};
 const settled=await worker.wait(worker.send('ROUND_RESOLVE_RESULT',result),message=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(message.type));
 assert.equal(settled.type,'ROUND_RESOLVE_ACK',settled.data.reason);
 assert.equal(Attack.arcaneBallistaExhausted(await read(owner),'Lyra'),true);
 const beforeOwnerTurn=b.messages.length;
 const claim=await owner.rpc('TURN_COMMAND','CLAIM_TURN',{round:2});
 assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
 assert.equal(Attack.arcaneBallistaExhausted(await read(owner),'Lyra'),false);
 const turnUpdate=await b.wait(beforeOwnerTurn,message=>message.type==='STATE'&&message.statusOnly33627&&
  message.data.game.roomAuthority3300.turnHero==='Lyra');
 assert.equal(turnUpdate.data.game[Attack.arcaneBallistaField],undefined);
 const ready=await b.wait(b.send('REQUEST_COMBAT_STATE',{}),message=>message.type==='COMBAT_STATE');
 assert.equal(ready.data[Attack.arcaneBallistaField],null);
 assert.equal((await pay(owner,2)).type,'TURN_COMMAND_ACK');
 const fresh=await fire(owner,packetFor(await read(owner),'BALLISTA-NEXT-TURN'));
 assert.equal(fresh.type,'COMBAT_COMMAND_ACK',fresh.data.reason);
 assert.equal(one(await read(b)).hp,28);
});

for(const [hero,card] of [
 ['Rowan',{id:'H005-001',uid:'hunter-shot-ballista',name:'Hunter’s Shot',traits:'Martial; Bow; Ranger'}],
 ['Rowan',{id:'H005-002',uid:'quick-shot-ballista',name:'Quick Shot',traits:'Martial; Bow; Ranger'}],
 ['Rowan',{id:'H005-003',uid:'pinning-arrow-ballista',name:'Pinning Arrow',traits:'Martial; Bow; Ranger'}],
 ['Rowan',{id:'H005-005',uid:'armor-piercer-ballista',name:'Armor Piercer',traits:'Martial; Bow; Ranger'}],
 ['Rowan',{id:'H005-006',uid:'ricochet-arrow-ballista',name:'Ricochet Arrow',cost:2,traits:'Martial; Bow; Ranger'}],
 ['Mira',{id:'H010-001',uid:'precision-bolt-ballista',name:'Precision Bolt',traits:'Engineering; Artificer'}],
 ['Mira',{id:'H010-002',uid:'repeating-shot-ballista',name:'Repeating Shot',traits:'Engineering; Artificer'}],
])test(`Arcane Ballista uses ${hero}’s paid physical ${card.name} at its printed third connection`,async()=>{
 const A=require('../public/enemy-hero-attack-v1074.js');
 Object.assign(card,{category:'Attack',cost:card.cost??1,speed:'Action',range:'Within 3 Connections',keywords:'Ranged'});
 const ricochet=card.id==='H005-006';
 const {a,b}=await room('E004',{owner:hero,peer:'Aldric',enemy:{hp:40,max:40,armor:8,conditions:['Barrier']},setup(g,enemy){
  g.partyHeroes=[hero,'Aldric'];g.activeHero=hero;
  g.heroRuntimeStates={[hero]:{hp:10,maxHp:10,actions:3,x:0,y:0,conditions:[],deck:[],hand:[card],discard:[]}};
  g.inventory[hero]=[];g.equipped[hero]={Weapon:'EQ058',Accessory:[]};
  g.tiles['0,0'].enemies=[];g.tiles['2,0'].edges.E=1;
  g.tiles['3,0']={id:'L005',name:'Ancient Ruins',terrain:'Ruins',edges:{W:1},visited:true,revealResolved:true,enemies:[enemy]};
  if(ricochet)g.tiles['2,0'].enemies.push({...copy(enemy),enemyUid1074:'ricochet-neighbor'});
 }});
 const read=async()=>(await b.canonical()).data.game;
 const before=await read(),target=before.tiles['3,0'].enemies[0];
 assert.equal(A.arcaneBallistaPlan(before,hero,{tileKey:'3,0',basic:true}),null);
 assert.deepEqual(A.arcaneBallistaPlan(before,hero,{tileKey:'3,0',card}),{copy:'EQ058',cardUid:card.uid});
 const attacked=(id,proof)=>a.rpc('COMBAT_COMMAND','',{id,changes:[{enemyId:target.roomEnemyId3301,hpDelta:-6}],
  enemyEvents1074:[{enemyId:target.roomEnemyId3301,beforeState:target.enemyState1074||{},incoming:6,afterDamage:6,
   attack:{eventId:id+'-effect',attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,ranged:true,damageType:'Force',
    weaponId:'EQ058',equipmentCard1061:card.id,equipmentCardUid1061:card.uid,arcaneBallista1061:proof}}]});
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-card.cost,combatPending33621:true,reason:'arcane-ballista-attack-payment'})).type,'TURN_COMMAND_ACK');
 const forged=await attacked('FORGED-CARD-BALLISTA',{copy:'EQ058',cardUid:'another-copy'});
 assert.equal(forged.type,'COMBAT_COMMAND_REJECTED');assert.match(forged.data.reason,/exact equipped Arcane Ballista/);
 assert.equal((await read()).tiles['3,0'].enemies[0].hp,40);
 const accepted=await attacked('OWNED-CARD-BALLISTA',{copy:'EQ058',cardUid:card.uid});
 assert.equal(accepted.type,'COMBAT_COMMAND_ACK',accepted.data.reason);
 const after=await read();assert.equal(after.tiles['3,0'].enemies[0].hp,34);
 assert.deepEqual(after.tiles['3,0'].enemies[0].conditions,card.id==='H005-003'?['Barrier','Rooted']:['Barrier']);
 assert.equal(A.arcaneBallistaExhausted(after,hero),true);
 assert.equal(after.heroRuntimeStates[hero].actions,before.heroRuntimeStates[hero].actions-card.cost);
 if(ricochet){
  const second=after.tiles['2,0'].enemies[0];
  const shot=await a.rpc('COMBAT_COMMAND','',{id:'RICOCHET-EXHAUSTED-CONTINUATION',changes:[],enemyEvents1074:[{
   enemyId:second.roomEnemyId3301,beforeState:second.enemyState1074||{},incoming:6,afterDamage:6,
   attack:{eventId:'ricochet-second-shot',attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,ranged:true,
    damageType:'Force',weaponId:'EQ058',equipmentCard1061:'BASIC',arcaneBallista1061:{copy:'EQ058'}},
  }]});
  assert.equal(shot.type,'COMBAT_COMMAND_REJECTED');assert.match(shot.data.reason,/Exhausted/);
  assert.equal((await read()).tiles['2,0'].enemies[0].hp,40);
 }
});

for(const [cardId,title,price] of [['H010-001','Precision Bolt',1],['H010-002','Repeating Shot',1],['H010-007','Arc Cannon',2]]){
 test(`Mira’s ${title} uses the saved exact Arcane Ballista payment`,async()=>{
  const A=require('../public/enemy-hero-attack-v1074.js'),H=require('../public/healing-summons-rules-33627.js');
  const hero='Mira',card={id:cardId,name:title,uid:'mira-'+cardId,cost:price,category:'Attack',speed:'Action',range:'Within 3 Connections',traits:'Engineering; Artificer'};
  const cannon=cardId==='H010-007',instanceId=cannon?'mira-ballista-copy':null;
  const follow={...card,id:'H010-002',uid:'mira-other-attack',cost:1};
  const {a,b,name}=await room('E004',{owner:hero,enemy:{hp:40,max:40,armor:8,conditions:['Barrier']},setup(g,enemy){
   g.partyHeroes=[hero,'Aldric'];g.activeHero=hero;g.equipped[hero]={Weapon:'EQ058',Accessory:[]};g.inventory[hero]=[];
   if(instanceId)g.equippedInstances1061={[hero]:{Weapon:{id:'EQ058',instanceId}}};
   g.heroRuntimeStates={[hero]:{hp:10,maxHp:10,actions:3,x:0,y:0,conditions:[],deck:[],hand:[card,follow],discard:[]}};
   g.tiles['0,0'].enemies=[];g.tiles['2,0'].edges.E=1;
   g.tiles['3,0']={id:'L005',name:'Ancient Ruins',terrain:'Ruins',edges:{W:1},visited:true,revealResolved:true,enemies:[enemy]};
   if(cannon)g.tiles['3,0'].enemies.push({...copy(enemy),enemyUid1074:'cannon-secondary',conditions:[{name:'Barrier',remaining:1}]},
    {...copy(enemy),enemyUid1074:'cannon-unselected',conditions:[]});
  }});
  const read=async(owner=b)=>(await owner.canonical()).data.game;
  const initial=await read(),[target,secondary]=H.miraTargets(initial,hero,card.id),actions=game=>game.heroRuntimeStates.Mira.actions;
  const command={id:'MIRA-CARD-PAYMENT',cardId,cardUid:card.uid,target,...(cannon?{secondary}:{})};
  const pay=(owner,extra={})=>owner.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{...command,...extra});
  const blocker=path.join(dir,name+'.json.tmp');
  if(cannon){
   const unavailable=await pay(a,{id:'WRONG-SECONDARY',secondary:target});
   assert.equal(unavailable.type,'MECHANICS_COMMAND_REJECTED');assert.match(unavailable.data.reason,/different Enemy/);
   fs.mkdirSync(blocker);
   try{assert.match((await pay(a)).data.reason,/payment could not be saved/)}finally{fs.rmdirSync(blocker)}
   assert.ok(!H.grandReceipt(await read(),hero));
   assert.equal(actions(await read()),actions(initial));
  }
  const paid=await pay(a);assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);assert.equal(paid.data.result.cost,price);
  const pending=await read(),receipt=H.grandReceipt(pending,hero);
  const copyKey=instanceId?'EQ058:copy:'+instanceId:'EQ058';
  assert.deepEqual(receipt.ballista,{copy:copyKey,cardUid:card.uid});
  assert.equal(actions(pending),actions(initial)-price);
  assert.equal(pending.heroRuntimeStates.Mira.hand.some(row=>row.uid===card.uid),false);
  assert.equal(pending.heroRuntimeStates.Mira.discard.filter(row=>row.uid===card.uid).length,1);
  assert.equal(pending.enemyRules1074?.receipts?.heroActionSpends?.Mira?.arcaneBallistaPaid1061,undefined);
  const enemies=game=>game.tiles['3,0'].enemies,[first,second,third]=enemies(pending),firstId=first.roomEnemyId3301;
  const packet={id:'MIRA-BALLISTA-COMBAT',weaponAttack33621:{grandInventionId:receipt.id},changes:[{enemyId:firstId,hpDelta:-8}],
   enemyEvents1074:[{enemyId:firstId,beforeState:first.enemyState1074||{},incoming:8,afterDamage:8,
    attack:{eventId:'mira-ballista-force',attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,ranged:true,damageType:'Force',
     weaponId:'EQ058',equipmentCard1061:card.id,equipmentCardUid1061:card.uid,arcaneBallista1061:receipt.ballista}}]};
  if(cannon){
   packet.changes.push({enemyId:second.roomEnemyId3301,hpDelta:-1});
   packet.enemyEvents1074.push({enemyId:second.roomEnemyId3301,beforeState:second.enemyState1074||{},incoming:2,afterDamage:1,
    attack:{eventId:'arc-cannon-secondary',attackerId:hero,attackerKind:'hero',isAttack:false,weaponAttack:false,damageType:'Physical',arcCannonSecondary1061:receipt.id}});
  }
  const fire=(owner,shot=packet)=>owner.rpc('COMBAT_COMMAND','',shot);
  if(cannon){
   const malformed=[
    ['wrong weapon copy',p=>{p.enemyEvents1074[0].attack.arcaneBallista1061.copy='EQ058:copy:other'}],
    ['wrong card UID',p=>{p.enemyEvents1074[0].attack.equipmentCardUid1061=follow.uid}],
    ['wrong secondary',p=>{p.enemyEvents1074[1].enemyId=third.roomEnemyId3301}],
    ['extra damage',p=>{p.enemyEvents1074[1].incoming=3}],
    ['missing secondary',p=>{p.enemyEvents1074.pop();p.changes.pop()}],
    ['second weapon shot',p=>{p.enemyEvents1074[1].attack={...p.enemyEvents1074[0].attack,eventId:'second-force-shot'}}],
   ];
   for(const [label,forge] of malformed){const shot=copy(packet);forge(shot);const out=await fire(a,shot);assert.equal(out.type,'COMBAT_COMMAND_REJECTED',label);assert.match(out.data.reason,/exact paid card and its selected Enemies/,label)}
   fs.mkdirSync(blocker);
   try{assert.match((await fire(a)).data.reason,/could not be saved/)}finally{fs.rmdirSync(blocker)}
   const same=await read();assert.deepEqual(enemies(same).map(row=>row.hp),[40,40,40]);
   assert.equal(A.arcaneBallistaExhausted(same,hero),false);assert.deepEqual(H.grandReceipt(same,hero),receipt);
  }
  const committed=await fire(a);assert.equal(committed.type,'COMBAT_COMMAND_ACK',committed.data.reason);
  assert.equal((await fire(a)).data.duplicate,true);
  const saved=await read();
  assert.deepEqual(enemies(saved).map(row=>row.hp),cannon?[32,39,40]:[32]);
  assert.deepEqual(enemies(saved).map(row=>row.conditions),cannon?[['Barrier'],[],[]]:[['Barrier']]);
  assert.deepEqual(saved.arcaneBallistaExhausted1061,{[copyKey]:true});
  assert.equal(actions(saved),actions(initial)-price);
  assert.ok(!H.grandReceipt(saved,hero));
  assert.match((await pay(a,{id:'MIRA-EXHAUSTED-PAYMENT',cardId:follow.id,cardUid:follow.uid})).data.reason,/Exhausted/);
  if(cannon){
   const credential=(await a.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
   const closed=once(a.ws,'close');a.ws.terminate();await closed;
   const owner=await connect(name,hero);
   await owner.wait(owner.send('JOIN',{rejoinToken3321:credential}),message=>message.type==='ROOM_STATE');
   const joined=await read(owner);
   assert.equal(actions(joined),actions(saved));assert.deepEqual(joined.arcaneBallistaExhausted1061,{[copyKey]:true});
   assert.deepEqual(enemies(joined).map(row=>row.hp),[32,39,40]);
  }
 });
}

for(const lethal of [false,true])test(`EQ058 Arc Cannon saves Bodyguard interception and ${lethal?'skips the defeated selected secondary':'retains the selected direct target'}`,async()=>{
 const hero='Mira',card={id:'H010-007',name:'Arc Cannon',uid:'ballista-bodyguard-arc-cannon',cost:2,category:'Attack',speed:'Action',range:'Within 3 Connections'};
 const H=require('../public/healing-summons-rules-33627.js');
 const {a,b}=await room('E006',{owner:hero,enemy:{hp:40,max:40,armor:8,conditions:['Barrier']},setup(g,leader){
  g.partyHeroes=[hero,'Aldric'];g.activeHero=hero;g.equipped[hero]={Weapon:'EQ058',Accessory:[]};g.inventory[hero]=[];
  g.heroRuntimeStates={[hero]:{hp:10,maxHp:10,actions:3,x:0,y:0,conditions:[],deck:[],hand:[card],discard:[]}};
  const enemy=(id,uid,conditions)=>({...copy(C.get(id)),enemyId:id,enemyUid1074:uid,hp:40,max:40,armor:8,conditions,enemyState1074:{}});
  g.tiles['0,0'].enemies=[];
  const guard=enemy('E018','cannon-bodyguard',['Barrier']);
  if(lethal)guard.hp=1;
  g.tiles['1,0'].enemies=[leader,...(lethal?[]:[enemy('E002','cannon-selected-rider',[{name:'Barrier',remaining:1}])]),guard];
 }});
 const read=async()=>(await b.canonical()).data.game;
 const before=await read(),[target,secondary]=H.miraTargets(before,hero,card.id);
 const paid=await a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{cardId:card.id,cardUid:card.uid,target,secondary});
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 const pending=await read(),receipt=H.grandReceipt(pending,hero);
 const [leader,other]=pending.tiles['1,0'].enemies,guard=pending.tiles['1,0'].enemies.at(-1);
 assert.equal(W.A.redirectTarget(W.context(pending,leader),{isAttack:true}).redirectUid,W.find(pending,guard).uid);
 const shot={id:'CANNON-GUARD-COMBAT',weaponAttack33621:{grandInventionId:receipt.id},changes:[],enemyEvents1074:[
  {enemyId:guard.roomEnemyId3301,beforeState:guard.enemyState1074||{},incoming:8,afterDamage:lethal?1:8,
   attack:{eventId:'mira-guard-force',attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,ranged:true,damageType:'Force',
    weaponId:'EQ058',equipmentCard1061:card.id,equipmentCardUid1061:card.uid,arcaneBallista1061:receipt.ballista}},
 ]};
 if(!lethal)shot.enemyEvents1074.push({enemyId:other.roomEnemyId3301,beforeState:other.enemyState1074||{},incoming:2,afterDamage:1,
  attack:{eventId:'cannon-guard-rider',attackerId:hero,attackerKind:'hero',isAttack:false,weaponAttack:false,damageType:'Physical',arcCannonSecondary1061:receipt.id}});
 const skippedInterception=copy(shot);skippedInterception.enemyEvents1074[0].enemyId=leader.roomEnemyId3301;
 assert.match((await a.rpc('COMBAT_COMMAND','',skippedInterception)).data.reason,/exact paid card and its selected Enemies/);
 const result=await a.rpc('COMBAT_COMMAND','',shot);
 assert.equal(result.type,'COMBAT_COMMAND_ACK',result.data.reason);
 const settled=await read(),enemies=settled.tiles['1,0'].enemies;
 assert.deepEqual(enemies.map(enemy=>enemy.hp),lethal?[40]:[40,39,32]);
 assert.deepEqual(enemies.map(enemy=>enemy.conditions),lethal?[['Barrier']]:[['Barrier'],[],['Barrier']]);
 assert.deepEqual(settled.arcaneBallistaExhausted1061,{EQ058:true});
 assert.equal(settled.heroRuntimeStates.Mira.actions,before.heroRuntimeStates.Mira.actions-2);
 assert.ok(!H.grandReceipt(settled,hero));
});

for(const lethal of [true,false])test(`EQ058 pays Master’s Hunt once when its Force shot ${lethal?'defeats the marked Enemy':'is fully prevented'}`,async()=>{
 const A=require('../public/enemy-hero-attack-v1074.js'),H=require('../public/masters-hunt-rules-1061.js'),hero='Rowan';
 const original={id:'H005-019',uid:'ballista-masters-hunt-signature',name:'Master’s Hunt',category:'Signature',speed:'Action',cost:2};
 const follow={id:'H005-006',uid:'ballista-masters-hunt-ricochet',name:'Ricochet Arrow',category:'Attack',speed:'Action',cost:2,range:'Within 3 Connections'};
 const copyKey='EQ058:copy:hunt-physical-ballista';
 const hp=lethal?10:40;
 const {a,b,name}=await room(lethal?'E004':'E031',{owner:hero,enemy:{hp,max:hp,armor:99,conditions:['Marked','Barrier']},setup(g,enemy){
  g.partyHeroes=[hero,'Aldric'];g.activeHero=hero;g.equipped[hero]={Weapon:'EQ058',Accessory:[]};g.inventory[hero]=[];
  g.equippedInstances1061={[hero]:{Weapon:{id:'EQ058',instanceId:'hunt-physical-ballista'}}};
  g.heroRuntimeStates={[hero]:{hp:10,maxHp:10,actions:3,x:0,y:0,conditions:[],deck:[],hand:[original,follow],discard:[]}};
  g.tiles['0,0'].enemies=[];
  g.tiles['2,0'].edges.E=1;
  g.tiles['2,0'].enemies=[{...copy(C.get('E002')),enemyId:'E002',enemyUid1074:'hunt-ricochet-target',hp:40,max:40,conditions:[],enemyState1074:{}}];
  g.tiles['3,0']={id:'L005',name:'Ancient Ruins',terrain:'Ruins',edges:{W:1},visited:true,revealResolved:true,enemies:[enemy]};
 }});
 const read=async(owner=b)=>(await owner.canonical()).data.game;
 const before=await read(),target=before.tiles['3,0'].enemies[0],second=before.tiles['2,0'].enemies[0];
 assert.equal(A.arcaneBallistaPlan(before,hero,{tileKey:'3,0',basic:true}),null);
 assert.deepEqual(H.targets(before,original).map(q=>q.en.roomEnemyId3301),[target.roomEnemyId3301]);
 assert.deepEqual(H.eligibleFollowUps(before,target).map(card=>card.uid),[follow.uid]);
 const proof=A.arcaneBallistaPlan(before,hero,{tileKey:'3,0',card:original});
 assert.deepEqual(proof,{copy:copyKey,cardUid:original.uid});
 const incoming=H.damage(before,target),id='HUNT-PHYSICAL-BALLISTA';
 assert.ok(incoming>=hp||!lethal);
 const packet={id,weaponAttack33621:{mastersHunt1061:{originalUid:original.uid,selectedEnemyId:target.roomEnemyId3301,followUid:null}},
  changes:[],enemyEvents1074:[{enemyId:target.roomEnemyId3301,incoming,afterDamage:lethal?hp:0,beforeState:target.enemyState1074||{},
   attack:{eventId:'hunt-ballista-shot',attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,ranged:true,damageType:'Force',
    weaponId:'EQ058',equipmentCard1061:original.id,equipmentCardUid1061:original.uid,arcaneBallista1061:proof,mastersHunt1061:original.uid}}]};
 const send=(owner=a,command=packet)=>owner.rpc('COMBAT_COMMAND','',command);
 if(lethal){
  const wrongCopy=copy(packet);wrongCopy.enemyEvents1074[0].attack.arcaneBallista1061.copy='EQ058:copy:other';
  assert.match((await send(a,wrongCopy)).data.reason,/exact equipped Arcane Ballista/);
  const unpaid=copy(packet);delete unpaid.weaponAttack33621;delete unpaid.enemyEvents1074[0].attack.mastersHunt1061;
  assert.match((await send(a,unpaid)).data.reason,/exact equipped Arcane Ballista/);
  const wrongFollow=copy(packet);wrongFollow.weaponAttack33621.mastersHunt1061.followUid=follow.uid;
  wrongFollow.enemyEvents1074.push({enemyId:second.roomEnemyId3301,beforeState:second.enemyState1074||{},incoming:7,afterDamage:7,
   attack:{eventId:'hunt-forbidden-waived-ricochet',attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,ranged:true,damageType:'Force',
    weaponId:'EQ058',equipmentCard1061:follow.id,equipmentCardUid1061:follow.uid,
    arcaneBallista1061:{copy:copyKey,cardUid:follow.uid},mastersHunt1061:follow.uid}});
  assert.match((await send(a,wrongFollow)).data.reason,/Arcane Ballista is Exhausted/);
  const blocker=path.join(dir,name+'.json.tmp');fs.mkdirSync(blocker);
  try{assert.match((await send()).data.reason,/could not be saved/)}finally{fs.rmdirSync(blocker)}
  const failed=await read();
  assert.equal(failed.tiles['3,0'].enemies[0].hp,hp);
  assert.deepEqual(failed.heroRuntimeStates[hero].hand.map(card=>card.uid),[original.uid,follow.uid]);
  assert.equal(failed.heroRuntimeStates[hero].actions,before.heroRuntimeStates[hero].actions);
  assert.equal(A.arcaneBallistaExhausted(failed,hero),false);
 }
 const ack=await send();assert.equal(ack.type,'COMBAT_COMMAND_ACK',ack.data.reason);
 assert.deepEqual(ack.data.mastersHunt1061,{originalUid:original.uid,followUid:null,defeated:lethal,paid:2});
 assert.deepEqual(ack.data.combat[A.arcaneBallistaField],{[copyKey]:true});
 const after=await read(),body=after.heroRuntimeStates[hero];
 assert.equal(body.actions,before.heroRuntimeStates[hero].actions-2);
 assert.deepEqual(body.hand.map(card=>card.uid),[follow.uid]);
 assert.deepEqual(body.discard.map(card=>card.uid),[original.uid]);
 assert.deepEqual(after.arcaneBallistaExhausted1061,{[copyKey]:true});
 assert.equal(after.tiles['2,0'].enemies[0].hp,40);
 assert.equal(after.tiles['3,0'].enemies[0]?.hp??0,lethal?0:hp);
 if(!lethal)assert.deepEqual(after.tiles['3,0'].enemies[0].conditions,['Marked','Barrier']);
 assert.deepEqual(H.eligibleFollowUps(after,target),[]);
 assert.equal((await send()).data.duplicate,true);
 const replay=copy(packet);replay.id+='-new';
 assert.match((await send(a,replay)).data.reason,/Arcane Ballista is Exhausted/);
 if(lethal){
  const credential=(await a.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
  const closed=once(a.ws,'close');a.ws.terminate();await closed;
  const owner=await connect(name,hero);
  await owner.wait(owner.send('JOIN',{rejoinToken3321:credential}),message=>message.type==='ROOM_STATE');
  const joined=await read(owner);
  assert.equal(joined.heroRuntimeStates[hero].actions,body.actions);
  assert.deepEqual(joined.heroRuntimeStates[hero].hand,body.hand);
  assert.deepEqual(joined.arcaneBallistaExhausted1061,after.arcaneBallistaExhausted1061);
 }
});

test('Heavy Crossbow requires its owner to pay one Action to Reload before a second room Attack',async()=>{
 const Attack=require('../public/enemy-hero-attack-v1074.js');
 const {a,b,name}=await room('E018',{enemy:{hp:40,max:40},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
  g.equipped.Lyra.Weapon='EQ054';
 }});
 const before=(await a.canonical()).data.game,frame={weaponAttack:true,weaponId:'EQ054'};
 const first=await hit(a,5,frame);
 assert.equal(first.ack.type,'COMBAT_COMMAND_ACK',first.ack.data.reason);
 const unloaded=(await b.canonical()).data.game;
 assert.equal(one(unloaded).hp,one(before).hp-5);
 assert.equal(Attack.crossbowUnloaded(unloaded,'Lyra'),true);
 assert.match((await hit(a,5,frame)).ack.data.reason,/Reload the Heavy Crossbow/);
 assert.equal((await b.rpc('MECHANICS_COMMAND','RELOAD_HEAVY_CROSSBOW_1061')).type,'MECHANICS_COMMAND_REJECTED');
 const reloadId='HEAVY-CROSSBOW-RELOAD',reload=await a.rpc('MECHANICS_COMMAND','RELOAD_HEAVY_CROSSBOW_1061',{id:reloadId});
 assert.equal(reload.type,'MECHANICS_COMMAND_ACK',reload.data.reason);
 assert.equal(reload.data.result.cost,1);
 assert.equal((await a.rpc('MECHANICS_COMMAND','RELOAD_HEAVY_CROSSBOW_1061',{id:reloadId})).data.duplicate,true);
 const loaded=(await b.canonical()).data.game;
 assert.equal(loaded.lyra.actions,before.lyra.actions-1);
 assert.equal(Attack.crossbowUnloaded(loaded,'Lyra'),false);
 assert.equal((await hit(a,4,frame)).ack.type,'COMBAT_COMMAND_ACK');
 a.ws.terminate();
 const owner=await connect(name,'Lyra');
 await owner.wait(owner.send('JOIN',{}),message=>message.type==='ROOM_STATE');
 const resumed=(await owner.canonical()).data.game;
 assert.equal(one(resumed).hp,one(before).hp-9);
 assert.equal(Attack.crossbowUnloaded(resumed,'Lyra'),true);
});

test('Night Sovereign settles Divine Resolve on the first Undead defeat of each actual Encounter',async()=>{
 const Night=require('../public/night-sovereign-1061.js');
 const {a,b,name}=await room('E040',{enemy:{hp:1,encounterToken:'native-night-crypt'},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
  g.lyra.hp=4;g.xp.Lyra=13500;g.levels.Lyra=16;
  g.equipped.Lyra.Weapon='EQ024';
  const enemies=g.tiles['0,0'].enemies;
  for(const [id,uid,encounterToken] of [['E041','second-crypt-guard','native-night-crypt'],['E040','next-crypt-guard','next-night-crypt']]){
   const printed=C.get(id);
   enemies.push({...copy(printed),enemyId:id,enemyUid1074:uid,name:printed.name,hp:1,max:printed.hp,
    conditions:[],enemyState1074:{},encounterToken});
  }
 }});
 const before=(await a.canonical()).data.game,plan=Night.options(before,'Lyra',{room:true});
 assert.equal(plan.error,undefined,plan.error);
 assert.equal(plan.weapon.id,'EQ024');
 const targets=before.tiles['0,0'].enemies.map(enemy=>enemy.roomEnemyId3301);
 const cmd={id:'MORNINGSTAR-NIGHT-SOVEREIGN',weapon:plan.weapon,targetIds:targets};
 assert.equal((await b.rpc('MECHANICS_COMMAND','NIGHT_SOVEREIGN_1061',cmd)).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await a.rpc('MECHANICS_COMMAND','NIGHT_SOVEREIGN_1061',{...cmd,weapon:{id:'EQ038',instanceId:null}})).type,'MECHANICS_COMMAND_REJECTED');
 const accept=await a.rpc('MECHANICS_COMMAND','NIGHT_SOVEREIGN_1061',cmd);
 assert.equal(accept.type,'MECHANICS_COMMAND_ACK',accept.data.reason);
 assert.deepEqual(accept.data.result.divineResolve,[{hero:'Lyra',enemyId:targets[0],amount:2},{hero:'Lyra',enemyId:targets[2],amount:2}]);
 assert.equal(accept.data.result.attacks.length,3);
 for(const attack of accept.data.result.attacks)assert.equal(attack.weaponId,'EQ024');
 const after=(await b.canonical()).data.game;
 assert.deepEqual(after.tiles['0,0'].enemies,[]);
 assert.equal(after.lyra.hp,before.lyra.hp+4);
 assert.equal(after.lyra.actions,before.lyra.actions);
 assert.equal(after.divineResolve1061.length,2);
 assert.equal(after.heroKills3259.Lyra,3);
 assert.equal((await a.rpc('MECHANICS_COMMAND','NIGHT_SOVEREIGN_1061',cmd)).data.duplicate,true);
 a.ws.terminate();
 const owner=await connect(name,'Lyra');
 await owner.wait(owner.send('JOIN',{}),message=>message.type==='ROOM_STATE');
 const recovered=(await owner.canonical()).data.game;
 assert.deepEqual(recovered.divineResolve1061,after.divineResolve1061);
 assert.equal(recovered.lyra.hp,after.lyra.hp);
});

test('Storm of Blades shares the same Divine Resolve receipt across separate commands in one Encounter',async()=>{
 const Storm=require('../public/lucien-storm-blades-1061.js');
 const {a,b}=await room('E040',{owner:'Lucien',enemy:{hp:1,encounterToken:'storm-crypt'},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
  g.partyHeroes=['Lucien','Aldric'];g.activeHero='Lucien';g.xp.Lucien=11900;g.levels.Lucien=15;
  g.heroRuntimeStates={Lucien:{hp:4,maxHp:12,x:0,y:0,actions:0,conditions:[],deck:[],hand:[],discard:[]}};
  g.equipped.Lucien={Weapon:'EQ024',Accessory:[]};g.inventory.Lucien=[];
  const printed=C.get('E041');
  g.tiles['1,0'].enemies=[{...copy(printed),enemyId:'E041',enemyUid1074:'storm-crypt-next',name:printed.name,hp:1,
   conditions:[],enemyState1074:{},encounterToken:'storm-crypt'}];
 }});
 const before=(await a.canonical()).data.game,weapon=Storm.options(before,'Lucien',{turnHero:'Lucien'}).weapon;
 assert.equal(weapon?.id,'EQ024');
 const firstId=before.tiles['0,0'].enemies[0].roomEnemyId3301,secondId=before.tiles['1,0'].enemies[0].roomEnemyId3301;
 const first=await a.rpc('MECHANICS_COMMAND','LUCIEN_STORM_1061',{choice:'strike',targetId:firstId,weapon});
 assert.equal(first.type,'MECHANICS_COMMAND_ACK',first.data.reason);
 assert.deepEqual(first.data.result.divineResolve,[{hero:'Lucien',enemyId:firstId,amount:2}]);
 const second=await a.rpc('MECHANICS_COMMAND','LUCIEN_STORM_1061',{choice:'strike',targetId:secondId,weapon});
 assert.equal(second.type,'MECHANICS_COMMAND_ACK',second.data.reason);
 assert.equal(second.data.result.attack.hpAfter,0);
 assert.equal(second.data.result.divineResolve,undefined);
 const after=(await b.canonical()).data.game;
 assert.equal(after.heroRuntimeStates.Lucien.hp,before.heroRuntimeStates.Lucien.hp+2);
 assert.equal(after.divineResolve1061.length,1);
 assert.equal(after.heroKills3259.Lucien,2);
 assert.equal(after.heroRuntimeStates.Lucien.x,1);
});

test('EQ058 Storm of Blades commits one Force shot and allows an authenticated Sword change',async()=>{
 const A=require('../public/enemy-hero-attack-v1074.js'),Storm=require('../public/lucien-storm-blades-1061.js');
 const hero='Lucien',instanceId='storm-real-ballista',copyKey='EQ058:copy:'+instanceId,barrier={name:'Barrier',remaining:2};
 const {a,b,name}=await room('E001',{owner:hero,enemy:{hp:30,max:30,armor:18,conditions:[barrier]},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=[hero,'Aldric'];g.activeHero=hero;g.xp[hero]=11900;g.levels[hero]=15;
  g.heroRuntimeStates={[hero]:{hp:12,maxHp:12,x:0,y:0,actions:0,conditions:[],hand:[],deck:[],discard:[]}};
  g.equipped[hero]={Weapon:'EQ058',Accessory:[]};
  g.inventory[hero]=[{key:'equipment:EQ003',kind:'equipment',id:'EQ003',qty:1}];
  g.equippedInstances1061={[hero]:{Weapon:{key:'equipment:EQ058',kind:'equipment',id:'EQ058',qty:1,instanceId,
   attachment:{id:'CR183'}}}};
  const enemy=C.get('E001');
  g.tiles['0,0'].enemies.push({...copy(enemy),enemyId:'E001',enemyUid1074:'storm-ballista-second',hp:20,max:20,conditions:[]});
 }});
 const read=async(client=a)=>(await client.canonical()).data.game;
 const before=await read(),[firstId,secondId]=before.tiles['0,0'].enemies.map(enemy=>enemy.roomEnemyId3301);
 const weapon={id:'EQ058',instanceId},op='LUCIEN_STORM_1061';
 const request={id:'STORM-BALLISTA-FIRST',choice:'strike',targetId:firstId,weapon};
 assert.equal((await b.rpc('MECHANICS_COMMAND',op,request)).type,'MECHANICS_COMMAND_REJECTED');
 assert.match((await a.rpc('MECHANICS_COMMAND',op,{...request,id:'STORM-BALLISTA-FAKE-COPY',weapon:{...weapon,instanceId:'different'}})).data.reason,/Weapon changed/);
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await a.rpc('MECHANICS_COMMAND',op,request)).data.reason,/Storm of Blades could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 const rolledBack=await read(b);
 assert.equal(Storm.used(rolledBack),false);
 assert.equal(A.arcaneBallistaExhausted(rolledBack,hero),false);
 assert.equal(W.find(rolledBack,firstId).en.hp,30);
 const shot=await a.rpc('MECHANICS_COMMAND',op,request);
 assert.equal(shot.type,'MECHANICS_COMMAND_ACK',shot.data.reason);
 assert.equal(shot.data.result.attack.damageType,'Force');
 assert.equal(shot.data.result.attack.arcaneBallistaCopy,copyKey);
 assert.ok(shot.data.result.attack.damage>2);
 const fired=await read(b);
 assert.deepEqual(fired[A.arcaneBallistaField],{[copyKey]:true});
 assert.deepEqual(W.find(fired,firstId).en.conditions,[barrier]);
 assert.equal(W.find(fired,firstId).en.hp,30-shot.data.result.attack.damage);
 assert.equal(W.find(fired,secondId).en.hp,20);
 assert.deepEqual(Storm.options(fired,hero,{turnHero:hero}).targets,[]);
 assert.match((await a.rpc('MECHANICS_COMMAND',op,{...request,id:'STORM-BALLISTA-REPEAT',targetId:secondId})).data.reason,/Exhausted/);
 assert.equal((await a.rpc('MECHANICS_COMMAND',op,request)).data.duplicate,true);
 assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')).state.game[A.arcaneBallistaField],{[copyKey]:true});
 const credential=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(a.ws,'close');a.ws.terminate();await ended;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 const joined=await read(resumed);
 assert.equal(Storm.pending(joined).attacks.length,1);
 assert.equal(A.arcaneBallistaExhausted(joined,hero),true);
 assert.deepEqual(Storm.options(joined,hero,{turnHero:hero}).targets,[]);
 await resources(resumed,snapshot=>{
  snapshot.inventory[hero]=[snapshot.equippedInstances1061[hero].Weapon];
  snapshot.equipped[hero].Weapon='EQ003';
  delete snapshot.equippedInstances1061;
 });
 const reequipped=await read(resumed);
 assert.equal(reequipped.inventory[hero][0].instanceId,instanceId);
 assert.deepEqual(Storm.options(reequipped,hero,{turnHero:hero}).targets.map(enemy=>enemy.id),[secondId]);
 const sword=await resumed.rpc('MECHANICS_COMMAND',op,{choice:'strike',targetId:secondId,weapon:{id:'EQ003',instanceId:null}});
 assert.equal(sword.type,'MECHANICS_COMMAND_ACK',sword.data.reason);
 assert.equal(sword.data.result.attack.weaponId,'EQ003');
 const finished=await read(b);
 assert.deepEqual(Storm.receipt(finished).attacks.map(hit=>hit.weaponId),['EQ058','EQ003']);
 assert.equal(Storm.pending(finished),null);
 assert.equal(finished[A.arcaneBallistaField][copyKey],true);
 assert.equal(finished.heroRuntimeStates[hero].actions,before.heroRuntimeStates[hero].actions);
});

test('EQ111 Brace survives authentic Enemy entry, Round changes, rejoin, and one paid Attack',async()=>{
 const Attack=require('../public/enemy-hero-attack-v1074.js');
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:'Lyra',enemy:{hp:20,max:20},setup(g,en){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Aldric','Lyra'];g.activeHero='Aldric';
  g.equipped.Aldric={Weapon:'EQ111',Accessory:[]};
  g.tiles['0,0'].enemies=[];
  g.tiles['1,0'].enemies=[en];
 }});
 const read=client=>client.canonical();
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,message=>message.type==='ROUND_RESOLVE')).data;
 const state=copy((await read(a)).data),game=state.game,enemy=one(game),target=W.uid(game,enemy);
 assert.equal(W.find(game,enemy).key,'1,0');
 W.activationStart(game,enemy);
 assert.equal(W.moveUnit(game,{type:'moveEnemy',targetUid:target,toKey:'0,0'}),true);
 W.activationEnd(game,enemy);
 assert.deepEqual(game[W.militiaSpearField].targetsByHero,{Aldric:[target]});
 Object.assign(game,{round:2,phase:'Hero Phase',passedHeroes32521:{},activeHero:'Aldric',turnHero:null});
 delete game.roomAuthority3300;
 const finishRound=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,
  beforeDigest:job.beforeDigest,fromRound:job.round,state}),message=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(message.type));
 const file=path.join(dir,name+'.json');
 fs.mkdirSync(file+'.tmp');
 try{
  const failed=await finishRound();
  assert.match(failed.data.reason,/Militia Spear Brace could not be saved/);
  const unchanged=(await read(b)).data.game;
  assert.equal(unchanged.round,1);
  assert.equal(W.find(unchanged,target).key,'1,0');
  assert.equal(unchanged[W.militiaSpearField],undefined);
 }finally{fs.rmdirSync(file+'.tmp')}
 const reply=await finishRound();
 assert.equal(reply.type,'ROUND_RESOLVE_ACK',reply.data.reason);
 const armed=(await read(b)).data,armedReceipt=armed.game[W.militiaSpearField];
 assert.deepEqual(armedReceipt.targetsByHero,{Aldric:[target]});
 assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')).state.game[W.militiaSpearField],armedReceipt);
 const token=(await a.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(a.ws,'close');a.ws.close();await closed;
 const owner=await connect(name,'Aldric');
 await owner.wait(owner.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
 const restored=(await read(owner)).data.game;
 assert.deepEqual(restored[W.militiaSpearField],armedReceipt);
 const claim=await owner.rpc('TURN_COMMAND','CLAIM_TURN',{round:2});
 assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
 const pay=await owner.rpc('TURN_COMMAND','ADJUST_ACTIONS',{round:2,delta:-1,reason:'equipment-basic-attack-payment'});
 assert.equal(pay.type,'TURN_COMMAND_ACK',pay.data.reason);
 const canonical=(await read(owner)).data.game,calculation=copy(canonical),foe=one(calculation);
 const base=Attack.preview(calculation,'Aldric',{key:'0,0'}).attackValue;
 const actual=Attack.resolve(calculation,'Aldric',{key:'0,0'},{enemy:foe});
 assert.equal(actual.attackValue,base+1);
 const hit=damagePacket(canonical,Math.max(1,actual.attackValue-foe.armor),{attackerId:'Aldric',
  weaponAttack:true,weaponId:'EQ111',equipmentBasic1061:'EQ111'});
 const commit=()=>owner.rpc('COMBAT_COMMAND','',{id:'MILITIA-SPEAR-READY-ATTACK',round:2,
  changes:hit.changes,enemyEvents1074:[hit.event]});
 fs.mkdirSync(file+'.tmp');
 try{
  const failed=await commit();
  assert.match(failed.data.reason,/Militia Spear Brace could not be saved/);
  const retry=(await read(b)).data.game;
  assert.deepEqual(retry[W.militiaSpearField],armedReceipt);
  assert.equal(one(retry).hp,20);
 }finally{fs.rmdirSync(file+'.tmp')}
 const done=await commit();
 assert.equal(done.type,'COMBAT_COMMAND_ACK',done.data.reason);
 assert.equal((await commit()).data.duplicate,true);
 const settled=(await read(b)).data;
 assert.equal(one(settled.game).hp,20-hit.event.afterDamage);
 assert.equal(settled.game[W.militiaSpearField],undefined);
 const outdated=copy(settled);
 outdated.game[W.militiaSpearField]=armedReceipt;
 assert.ok(await patch(b,outdated));
 assert.equal((await read(owner)).data.game[W.militiaSpearField],undefined);
});

test('Stormcleaver Chain Lightning has one physical follow-up per turn across save failure and rejoin',async()=>{
 const hero='Lyra',tile='0,0';
 const {a,b,name}=await room('E001',{enemy:{hp:25,max:25},setup(g,en){
  Object.assign(g.campaign,{currentQuest:'Q003',activeEvent:'WE001',questStatus:{Q003:'Available'}});
  g.equipped[hero]={Weapon:'EQ018',Accessory:[]};
  g.inventory[hero]=[{id:'LT150',key:'loot:LT150',kind:'loot',qty:1}];
  g.tiles[tile].enemies=[en,{...copy(en),name:'Second Raider',enemyUid1074:'stormcleaver-second'}];
  g.tiles['1,0'].enemies=[{...copy(en),name:'Distant Raider',enemyUid1074:'stormcleaver-distant'}];
 }});
 const canonical=async client=>(await client.canonical()).data.game;
 const health=state=>[...state.tiles[tile].enemies,...state.tiles['1,0'].enemies].map(enemy=>enemy.hp);
 const receipt=state=>state.enemyRules1074.receipts.stormcleaverChain1061;
 const pay=async client=>{
  const action=await client.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'basic-attack-payment'});
  assert.equal(action.type,'TURN_COMMAND_ACK',action.data.reason);
 };
 const hit=(client,state,id,secondary)=>{
  const struck=damagePacket(state,3,{attackerKind:'hero',weaponAttack:true,weaponId:'EQ018',equipmentCard1061:'BASIC',
   ranged:false,melee:true,damageType:'Slashing',arcLightningTarget1061:secondary});
  return client.rpc('COMBAT_COMMAND','',{id,changes:struck.changes,enemyEvents1074:[struck.event]});
 };
 await pay(a);
 const before=await canonical(a),secondary=before.tiles[tile].enemies[1].roomEnemyId3301,distant=before.tiles['1,0'].enemies[0].roomEnemyId3301;
 assert.match((await hit(a,before,'CHAIN-WRONG-LOCATION',distant)).data.reason,/different living Enemy/);
 const file=path.join(dir,name+'.json');
 const strike=()=>hit(a,before,'CHAIN-LIGHTNING-FIRST',secondary);
 fs.mkdirSync(file+'.tmp');
 try{
  assert.match((await strike()).data.reason,/Chain Lightning could not be saved/);
  const unchanged=await canonical(b);
  assert.deepEqual(health(unchanged),[25,25,25]);
  assert.equal(receipt(unchanged),undefined);
 }finally{fs.rmdirSync(file+'.tmp')}
 const first=await strike();
 assert.equal(first.type,'COMBAT_COMMAND_ACK',first.data.reason);
 const spent=await canonical(b);
 assert.deepEqual(health(spent),[22,24,25]);
 assert.ok(receipt(spent));
 const token=(await a.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(a.ws,'close');a.ws.close();await ended;
 const owner=await connect(name,hero);
 await owner.wait(owner.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
 assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 await pay(owner);
 const loaded=await canonical(owner);
 assert.equal(receipt(loaded),receipt(spent));
 assert.match((await hit(owner,loaded,'CHAIN-ALREADY-SPENT',secondary)).data.reason,/different living Enemy/);
 const ordinary=await hit(owner,loaded,'CHAIN-SECOND-BASIC');
 assert.equal(ordinary.type,'COMBAT_COMMAND_ACK',ordinary.data.reason);
 assert.deepEqual(health(await canonical(b)),[19,24,25]);
 const extra=await owner.rpc('MECHANICS_COMMAND','EXTRA_TURN');
 assert.equal(extra.type,'MECHANICS_COMMAND_ACK',extra.data.reason);
 await pay(owner);
 const nextTurn=await canonical(owner);
 assert.equal(nextTurn.round,spent.round);
 const next=await hit(owner,nextTurn,'CHAIN-NEXT-TURN',secondary);
 assert.equal(next.type,'COMBAT_COMMAND_ACK',next.data.reason);
 const settled=await canonical(b);
 assert.deepEqual(health(settled),[16,23,25]);
 assert.notEqual(receipt(settled),receipt(spent));
});

test('Stormcleaver Thunder Crash Staggers Enemies in the defeated Enemy’s Location once per Encounter',async()=>{
 const hero='Lyra';
 const {a,b,name}=await room('E001',{enemy:{hp:3,max:25},setup(g,en){
  Object.assign(g.campaign,{currentQuest:'Q003',activeEvent:'WE001',questStatus:{Q003:'Available'}});
  g.equipped[hero]={Weapon:'EQ018',Accessory:[]};
  g.tiles['0,0'].enemies=[en,{...copy(en),hp:25,name:'Second Raider',enemyUid1074:'thunder-second'},
   {...copy(en),hp:25,conditions:['Ward'],name:'Warded Raider',enemyUid1074:'thunder-warded'}];
  g.tiles['1,0'].enemies=[{...copy(en),hp:25,name:'Distant Raider',enemyUid1074:'thunder-distant'}];
 }});
 const canonical=async client=>(await client.canonical()).data.game;
 const effects=state=>[...state.tiles['0,0'].enemies,...state.tiles['1,0'].enemies].map(enemy=>({
  hp:enemy.hp,staggered:S.has(enemy,'Staggered'),warded:S.has(enemy,'Ward'),
 }));
 const pay=async()=>{
  const action=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'basic-attack-payment'});
  assert.equal(action.type,'TURN_COMMAND_ACK',action.data.reason);
 };
 const hit=(state,amount,id,secondary)=>{
  const struck=damagePacket(state,amount,{attackerKind:'hero',weaponAttack:true,weaponId:'EQ018',equipmentCard1061:'BASIC',
   damageType:'Slashing',arcLightningTarget1061:secondary});
  return a.rpc('COMBAT_COMMAND','',{id,changes:struck.changes,enemyEvents1074:[struck.event]});
 };
 await pay();
 const before=await canonical(a),secondary=before.tiles['0,0'].enemies[1].roomEnemyId3301;
 const strike=()=>hit(before,3,'THUNDER-CRASH-FIRST',secondary);
 const file=path.join(dir,name+'.json');
 fs.mkdirSync(file+'.tmp');
 try{
  assert.match((await strike()).data.reason,/Chain Lightning could not be saved/);
  const unchanged=await canonical(b);
  assert.deepEqual(effects(unchanged),effects(before));
  assert.equal(unchanged.enemyRules1074.receipts.stormcleaverCrash1061,undefined);
 }finally{fs.rmdirSync(file+'.tmp')}
 const first=await strike();
 assert.equal(first.type,'COMBAT_COMMAND_ACK',first.data.reason);
 const after=await canonical(b);
 assert.deepEqual(effects(after),[
  {hp:24,staggered:true,warded:false},{hp:25,staggered:false,warded:false},{hp:25,staggered:false,warded:false},
 ]);
 const receipt=after.enemyRules1074.receipts.stormcleaverCrash1061;
 assert.equal(receipt.length,1);
 assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')).state.game.enemyRules1074.receipts.stormcleaverCrash1061,receipt);
 await pay();
 const recent=await canonical(a),last=await hit(recent,24,'THUNDER-CRASH-ALREADY-SPENT');
 assert.equal(last.type,'COMBAT_COMMAND_ACK',last.data.reason);
 const settled=await canonical(b);
 assert.deepEqual(effects(settled),[{hp:25,staggered:false,warded:false},{hp:25,staggered:false,warded:false}]);
 assert.deepEqual(settled.enemyRules1074.receipts.stormcleaverCrash1061,receipt);
});

test('EQ070 arcs a paid Lightning Basic Attack to one other Enemy in its Location',async()=>{
 const {a,b,name}=await room('E001',{enemy:{hp:20,max:20},setup(g,en){
  Object.assign(g.campaign,{currentQuest:'Q003',activeEvent:'WE001',questStatus:{Q003:'Available'}});
  g.equipped.Lyra={Weapon:'EQ070',Accessory:[]};
  const main=g.tiles['1,0'],far=g.tiles['2,0'];
  g.tiles['0,0'].enemies=[];
  Object.assign(main,{id:'L007',name:'Abandoned Campsite',terrain:'Forest',revealed:true});
  Object.assign(far,{id:'L001',name:'Forest Path',terrain:'Forest',revealed:true});
  main.enemies=[en,{...copy(en),name:'Second Raider',enemyUid1074:'sparks-second'},
   {...copy(en),name:'Third Raider',enemyUid1074:'sparks-third'}];
  far.enemies=[{...copy(en),name:'Distant Raider',enemyUid1074:'sparks-distant'}];
 }});
 const pay=async(client)=>{
  const paid=await client.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'basic-attack-payment'});
  assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
 };
 const fire=(client,snapshot,target,id,overrides={})=>{
  const strike=damagePacket(snapshot,3,{weaponAttack:true,weaponId:'EQ070',equipmentCard1061:'BASIC',
   ranged:true,melee:false,damageType:'Lightning',arcLightningTarget1061:target,...overrides});
  return client.rpc('COMBAT_COMMAND','',{id,changes:strike.changes,enemyEvents1074:[strike.event]});
 };
 const hitPoints=game=>[...game.tiles['1,0'].enemies,...game.tiles['2,0'].enemies].map(enemy=>enemy.hp);
 await pay(a);
 const game=(await a.canonical()).data.game,second=game.tiles['1,0'].enemies[1],distant=game.tiles['2,0'].enemies[0];
 const wrongPlace=await fire(a,game,distant.roomEnemyId3301,'WAND-WRONG-LOCATION');
 assert.match(wrongPlace.data.reason,/different living Enemy in the damaged Enemy’s Location/);
 assert.deepEqual(hitPoints((await b.canonical()).data.game),[20,20,20,20]);
 const missingChoice=await fire(a,game,undefined,'WAND-MISSING-CHOICE');
 assert.match(missingChoice.data.reason,/different living Enemy/);
 const wronglyTyped=await fire(a,game,second.roomEnemyId3301,'WAND-PHYSICAL',{damageType:'Physical'});
 assert.equal(wronglyTyped.type,'COMBAT_COMMAND_REJECTED');
 const commit=()=>fire(a,game,second.roomEnemyId3301,'WAND-OF-SPARKS-BASIC');
 const file=path.join(dir,name+'.json');
 fs.mkdirSync(file+'.tmp');
 try{
  const failed=await commit();
  assert.match(failed.data.reason,/Arc Lightning could not be saved/);
  assert.deepEqual(hitPoints((await b.canonical()).data.game),[20,20,20,20]);
 }finally{fs.rmdirSync(file+'.tmp')}
 const attack=await commit();
 assert.equal(attack.type,'COMBAT_COMMAND_ACK',attack.data.reason);
 assert.equal((await commit()).data.duplicate,true);
 assert.deepEqual(hitPoints((await b.canonical()).data.game),[17,19,20,20]);
 const token=(await a.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(a.ws,'close');a.ws.close();await closed;
 const owner=await connect(name,'Lyra');
 await owner.wait(owner.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
 assert.deepEqual(hitPoints((await owner.canonical()).data.game),[17,19,20,20]);
 const claimed=await owner.rpc('TURN_COMMAND','CLAIM_TURN');
 assert.equal(claimed.type,'TURN_COMMAND_ACK',claimed.data.reason);
 await pay(owner);
 const rejoined=(await owner.canonical()).data.game,other=rejoined.tiles['1,0'].enemies[2];
 const repeated=await fire(owner,rejoined,other.roomEnemyId3301,'WAND-OF-SPARKS-SECOND-BASIC');
 assert.equal(repeated.type,'COMBAT_COMMAND_ACK',repeated.data.reason);
 assert.deepEqual(hitPoints((await b.canonical()).data.game),[14,19,19,20]);
});

test('EQ070 verifies the owner’s exact Lightning Hero Card before settling the separate damage',async()=>{
 const owned={id:'H010-003',uid:'native-sparks-shock-cartridge',name:'Shock Cartridge',category:'Attack',
  speed:'Action',cost:1,traits:'Engineering; Artificer',keywords:'Lightning; Shocked'};
 const {a,b}=await room('E001',{owner:'Mira',enemy:{hp:20,max:20},setup(g,en){
  Object.assign(g.campaign,{currentQuest:'Q003',activeEvent:'WE001',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Mira','Aldric'];g.activeHero='Mira';
  g.heroRuntimeStates={Mira:{hp:10,maxHp:10,x:0,y:0,actions:0,conditions:[],deck:[],hand:[owned],discard:[]}};
  g.equipped.Mira={Weapon:'EQ070',Accessory:[]};
  const main=g.tiles['1,0'];g.tiles['0,0'].enemies=[];
  Object.assign(main,{id:'L007',name:'Abandoned Campsite',terrain:'Forest',revealed:true});
  main.enemies=[en,{...copy(en),name:'Second Raider',enemyUid1074:'sparks-card-second'}];
 }});
 const paid=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'card-action-payment'});
 assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
 const game=(await a.canonical()).data.game,other=game.tiles['1,0'].enemies[1];
 const fire=(uid,id)=>{
  const hit=damagePacket(game,3,{attackerId:'Mira',ranged:true,melee:false,damageType:'Lightning',
   equipmentCard1061:'H010-003',arcLightningCardUid1061:uid,arcLightningTarget1061:other.roomEnemyId3301});
  return a.rpc('COMBAT_COMMAND','',{id,changes:hit.changes,enemyEvents1074:[hit.event]});
 };
 const falseCard=await fire('wrong-card-copy','WAND-UNPAID-CARD');
 assert.match(falseCard.data.reason,/actual Lightning Attack source/);
 const card=await fire(owned.uid,'WAND-SHOCK-CARTRIDGE');
 assert.equal(card.type,'COMBAT_COMMAND_ACK',card.data.reason);
 assert.deepEqual((await b.canonical()).data.game.tiles['1,0'].enemies.map(enemy=>enemy.hp),[17,19]);
});

for(const consecrated of [false,true])test(`EQ115 Mira’s paid Arc Cannon authenticates only its chosen secondary ${consecrated?'on earned Consecrated ground':'off Consecrated ground'}`,async()=>{
 const hero='Mira',card={id:'H010-007',uid:'sunhammer-physical-arc-cannon',name:'Arc Cannon',category:'Attack',speed:'Action',cost:2};
 const elaraCard={id:'H003-004',uid:'sunhammer-cannon-consecration',name:'Consecrated Blow',category:'Attack',speed:'Action',cost:1};
 const {a:elara,b:mira,name}=await room('E031',{owner:'Elara',peer:hero,enemy:{hp:20,max:20,conditions:['Guarded']},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',activeEvent:'WE001',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Elara',hero];g.activeHero='Elara';
  g.heroRuntimeStates={Elara:{hp:10,maxHp:10,x:0,y:0,actions:0,conditions:[],deck:[],hand:consecrated?[elaraCard]:[],discard:[]},
   [hero]:{hp:10,maxHp:10,x:0,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
  for(const owner of g.partyHeroes){g.equipped[owner]={Weapon:owner===hero?'EQ115':null,Accessory:[]};g.inventory[owner]=[];}
  g.tiles['0,0'].enemies.push({...copy(C.get('E002')),enemyId:'E002',enemyUid1074:'cannon-chosen',hp:10,conditions:['Guarded']});
  g.tiles['1,0'].enemies.push({...copy(C.get('E001')),enemyId:'E001',enemyUid1074:'cannon-elsewhere',hp:9,conditions:['Guarded']});
 }});
 const read=async(client=mira)=>(await client.canonical()).data.game;
 const target=(g,key,index=0)=>g.tiles[key].enemies[index];
 if(consecrated){
  const practice=target(await read(),'1,0');
  const pay=await elara.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'consecrating-attack-payment'});
  assert.equal(pay.type,'TURN_COMMAND_ACK',pay.data.reason);
  const attack={eventId:'arc-cannon-ground',attackerId:'Elara',attackerKind:'hero',isAttack:true,weaponAttack:true,ranged:true,damageType:'Radiant',
   equipmentCard1061:elaraCard.id,consecrationClaim33627:{id:elaraCard.id,uid:elaraCard.uid}};
  const cast=await elara.rpc('COMBAT_COMMAND','',{changes:[{enemyId:practice.roomEnemyId3301,hpDelta:-3}],enemyEvents1074:[{
   enemyId:practice.roomEnemyId3301,incoming:3,afterDamage:3,beforeState:copy(practice.enemyState1074||{}),attack}]});
  assert.equal(cast.type,'COMBAT_COMMAND_ACK',cast.data.reason);
 }
 assert.equal((await elara.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await mira.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const initial=await read(),unit=game=>game.heroRuntimeStates[hero],actions=unit(initial).actions;
 assert.equal(Boolean(initial.tiles['0,0'].consecratedAuthority33627?.active),consecrated);
 const chosen=target(initial,'0,0',1),primary=target(initial,'0,0'),outsider=target(initial,'1,0');
 const ref=(tileKey,index,enemy)=>({tileKey,index,id:enemy.roomEnemyId3301});
 const args={cardId:card.id,cardUid:card.uid,target:ref('0,0',0,primary),secondary:ref('0,0',1,chosen)};
 const payment=async(fields,client=mira)=>client.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{...args,...fields});
 assert.equal((await payment({},elara)).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await payment({secondary:ref('1,0',0,outsider)})).type,'MECHANICS_COMMAND_REJECTED');
 const receiptId='sunhammer-arc-cannon-paid';
 const paid=await payment({id:receiptId});
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 assert.deepEqual([paid.data.result.cost,paid.data.result.grandAttack],[2,true]);
 const spent=await read();
 assert.equal(unit(spent).actions,actions-2);
 assert.equal(unit(spent).hand.length,0);
 assert.equal(unit(spent).discard.filter(row=>row.uid===card.uid).length,1);
 assert.equal(unit(spent).miraAttack1069.card.uid,card.uid);
 const first={enemyId:primary.roomEnemyId3301,incoming:4,afterDamage:0,beforeState:copy(primary.enemyState1074||{}),
  attack:{eventId:'sunhammer-cannon-primary',attackerId:hero,attackerKind:'hero',isAttack:true,
   weaponAttack:false,damageType:'Lightning',equipmentCard1061:card.id}};
 const damage=consecrated?3:2;
 const second={enemyId:chosen.roomEnemyId3301,incoming:2,afterDamage:damage,beforeState:copy(chosen.enemyState1074||{}),
  attack:{eventId:'sunhammer-cannon-chosen',attackerId:hero,attackerKind:'hero',isAttack:false,weaponAttack:false,
   damageType:'Physical',equipmentCard1061:card.id,miraArcCannon1061:{receiptId,cardUid:card.uid}}};
 const submit=(id,enemyEvents1074=[first,second],changes=[{enemyId:second.enemyId,hpDelta:-damage}])=>mira.rpc('COMBAT_COMMAND','',{
  id,changes,enemyEvents1074,weaponAttack33621:{grandInventionId:receiptId}});
 for(const [id,events] of [
  ['wrong-primary-order',[second,first]],['missing-secondary',[first]],['wrong-secondary',[first,{...second,enemyId:outsider.roomEnemyId3301}]],
  ['wrong-source',[first,{...second,attack:{...second.attack,miraArcCannon1061:{receiptId,cardUid:'foreign-card'}}}]],
  ['wrong-base',[first,{...second,incoming:3}]],['double-secondary',[first,second,second]],
 ])assert.match((await submit(id,events)).data.reason,/exact paid card/);
 assert.match((await submit('no-false-guard-strip',[first,second],[
  {enemyId:first.enemyId,removeConditions:['Guarded']},{enemyId:second.enemyId,hpDelta:-damage},
 ])).data.reason,/only removes Guarded on the first Enemy/);
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await submit('arc-cannon-complete')).data.reason,/Sunhammer damage could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 const rolledBack=await read(elara);
 assert.equal(target(rolledBack,'0,0',1).hp,10);
 assert.equal(unit(rolledBack).miraAttack1069.card.uid,card.uid);
 const accepted=await submit('arc-cannon-complete');
 assert.equal(accepted.type,'COMBAT_COMMAND_ACK',accepted.data.reason);
 assert.equal((await submit('arc-cannon-complete')).data.duplicate,true);
 const token=(await mira.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(mira.ws,'close');mira.ws.terminate();await closed;
 const owner=await connect(name,hero);
 await owner.wait(owner.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
 const saved=await read(owner);
 assert.equal(target(saved,'0,0').hp,20);
 assert.deepEqual(target(saved,'0,0').conditions,['Guarded']);
 assert.equal(target(saved,'0,0',1).hp,10-damage);
 assert.deepEqual(target(saved,'0,0',1).conditions,[]);
 assert.equal(target(saved,'1,0').hp,outsider.hp);
 assert.equal(unit(saved).miraAttack1069,undefined);
 assert.equal(unit(saved).discard.filter(row=>row.uid===card.uid).length,1);
 assert.equal(unit(saved).actions,actions-2);
 assert.deepEqual(saved.enemyRules1074.receipts.radiantImpact1061[hero],{round:initial.round,eventId:second.attack.eventId});
});

for(const choice of ['different secondary','different secondary after lethal interception','surviving Bodyguard','defeated Bodyguard'])test(`EQ115 Arc Cannon authenticates interception with the ${choice}`,async()=>{
 const hero='Mira',card={id:'H010-007',uid:'owned-intercepted-arc-cannon',name:'Arc Cannon',category:'Attack',speed:'Action',cost:2};
 const otherSelected=choice.startsWith('different secondary'),defeatedGuard=choice.includes('lethal')||choice==='defeated Bodyguard';
 const {a,b}=await room('E032',{owner:hero,peer:'Aldric',enemy:{hp:25,conditions:[]},setup(g){
  g.partyHeroes=[hero,'Aldric'];g.activeHero=hero;
  g.heroRuntimeStates={[hero]:{hp:10,maxHp:10,x:0,y:0,actions:0,hand:[card],deck:[],discard:[],conditions:[]}};
  g.equipped[hero]={Weapon:'EQ115',Accessory:[]};g.inventory[hero]=[];
  g.tiles['0,0'].enemies.push(
   {...copy(C.get('E018')),enemyId:'E018',enemyUid1074:'cannon-original-guard',hp:defeatedGuard?1:16,conditions:['Guarded']},
   {...copy(C.get('E002')),enemyId:'E002',enemyUid1074:'cannon-other-secondary',hp:10,conditions:['Guarded']});
 }});
 const read=async client=>(await client.canonical()).data.game;
 const start=await read(a),[leader,guard,other]=start.tiles['0,0'].enemies;
 const pick=(index,enemy)=>({tileKey:'0,0',index,id:enemy.roomEnemyId3301});
 const receiptId='paid-intercepted-arc-cannon';
 const paid=await a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{id:receiptId,cardId:card.id,cardUid:card.uid,
  target:pick(0,leader),secondary:otherSelected?pick(2,other):pick(1,guard)});
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 const baseline=copy(await read(b));
 const build=(target,incoming,attack)=>{
  const enemy=W.find(baseline,target.roomEnemyId3301,false).en,beforeState=copy(enemy.enemyState1074||{});
  const damage=W.damageEnemy(baseline,enemy,incoming,attack);
  return {enemyId:target.roomEnemyId3301,incoming,afterDamage:damage.damage,beforeState,attack};
 };
 const primary=build(guard,4,{eventId:'intercepted-cannon-primary',attackerId:hero,attackerKind:'hero',
  isAttack:true,melee:true,weaponAttack:false,damageType:'Physical',equipmentCard1061:card.id});
 const secondary=defeatedGuard&&!otherSelected?null:build(otherSelected?other:guard,2,{eventId:'intercepted-cannon-secondary',attackerId:hero,attackerKind:'hero',
  isAttack:false,weaponAttack:false,damageType:'Physical',equipmentCard1061:card.id,miraArcCannon1061:{receiptId,cardUid:card.uid}});
 const submit=(id,enemyEvents1074)=>a.rpc('COMBAT_COMMAND','',{id,enemyEvents1074,changes:[],weaponAttack33621:{grandInventionId:receiptId}});
 assert.match((await submit('ignore-interception',[{...primary,enemyId:leader.roomEnemyId3301},...(secondary?[secondary]:[])])).data.reason,/exact paid card/);
 if(secondary)assert.match((await submit('missing-selected-secondary',[primary])).data.reason,/exact paid card/);
 const result=await submit('intercepted-cannon-resolved',secondary?[primary,secondary]:[primary]);
 assert.equal(result.type,'COMBAT_COMMAND_ACK',result.data.reason);
 const after=await read(b);
 assert.equal(W.find(after,leader.roomEnemyId3301,false).en.hp,leader.hp);
 assert.equal(W.find(after,guard.roomEnemyId3301,false)?.en.hp,defeatedGuard?undefined:guard.hp-4-(otherSelected?0:2));
 const nextOther=W.find(after,other.roomEnemyId3301,false).en;
 assert.equal(nextOther.hp,other.hp-(otherSelected?2:0));
 assert.deepEqual(nextOther.conditions,['Guarded']);
 assert.equal(after.heroRuntimeStates[hero].miraAttack1069,undefined);
 assert.deepEqual(after.enemyRules1074.receipts.radiantImpact1061[hero],{round:start.round,eventId:primary.attack.eventId});
});

test('EQ115 Grand Invention keeps its separate Turret and area Attack and cannot authorize Arc Cannon',async()=>{
 const hero='Mira',card={id:'H010-020',uid:'sunhammer-grand-invention',name:'Grand Invention',category:'Signature',speed:'Action',cost:3};
 const {a,b}=await room('E001',{owner:hero,enemy:{hp:9,conditions:['Guarded']},setup(g,enemy){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=[hero,'Aldric'];g.activeHero=hero;
  g.heroRuntimeStates={[hero]:{hp:10,maxHp:10,x:0,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped[hero]={Weapon:'EQ115',Accessory:[]};g.inventory[hero]=[];
  g.tiles['0,0'].enemies.push({...copy(enemy),enemyUid1074:'sunhammer-grand-other'});
 }});
 const receiptId='sunhammer-paid-grand',paid=await a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{id:receiptId,cardId:card.id,cardUid:card.uid});
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 assert.equal(paid.data.result.cost,3);
 const state=(await b.canonical()).data.game;
 assert.equal(state.heroRuntimeStates.Mira.actions,0);
 assert.equal(state.heroRuntimeStates.Mira.grandInvention1068.card.uid,card.uid);
 assert.equal(state.heroRuntimeStates.Mira.miraAttack1069,undefined);
 const enemies=state.tiles['0,0'].enemies;
 const events=enemies.map((enemy,i)=>({enemyId:enemy.roomEnemyId3301,incoming:3,afterDamage:3,beforeState:copy(enemy.enemyState1074||{}),
  attack:{eventId:`sunhammer-grand-${i}`,attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:false,equipmentCard1061:card.id}}));
 const submit=(id,enemyEvents1074)=>a.rpc('COMBAT_COMMAND','',{id,enemyEvents1074,weaponAttack33621:{grandInventionId:receiptId},
  changes:enemies.map(enemy=>({enemyId:enemy.roomEnemyId3301,hpDelta:-3,addConditions:['Burning']}))});
 const bogus=copy(events);
 bogus[1].attack.miraArcCannon1061={receiptId,cardUid:card.uid};
 assert.match((await submit('grand-forged-cannon',bogus)).data.reason,/Arc Cannon needs Mira’s exact paid card/);
 const result=await submit('grand-real-area',events);
 assert.equal(result.type,'COMBAT_COMMAND_ACK',result.data.reason);
 const after=(await b.canonical()).data.game;
 assert.deepEqual(after.tiles['0,0'].enemies.map(enemy=>[enemy.hp,enemy.conditions]),[[6,['Burning']],[6,['Guarded','Burning']]]);
 assert.equal(after.heroCreatedPieces3294.filter(piece=>piece.type==='turret'&&piece.owner===hero).length,1);
 assert.deepEqual(after.heroRuntimeStates.Mira.discard.map(row=>row.uid),[card.uid]);
 assert.equal(after.heroRuntimeStates.Mira.grandInvention1068,undefined);
});

test('H010-008 Overloaded Reactor settles each paid local Attack with a single post-Armor bonus and the real defenses',async()=>{
 const hero='Mira',card={id:'H010-008',uid:'reactor-physical',name:'Overloaded Reactor',category:'Attack',cost:3,speed:'Action'};
 const extra=(enemyId,enemyUid1074,conditions=[])=>({...copy(C.get(enemyId)),enemyId,enemyUid1074,conditions,hp:6,max:6});
 const {a,b,name}=await room('E031',{owner:hero,enemy:{hp:20,max:20,conditions:['Burning','Guarded']},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=[hero,'Aldric'];g.activeHero=hero;
  g.heroRuntimeStates={[hero]:{hp:10,maxHp:10,x:0,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped[hero]={Weapon:'EQ115',Accessory:[]};g.inventory[hero]=[];
  g.tiles['0,0'].enemies.push(extra('E002','reactor-protected',['Burning','Protected','Guarded']),extra('E001','reactor-clean',['Guarded']),
   extra('E020','reactor-hidden',['Burning','Hidden']));
  g.tiles['1,0'].enemies.push(extra('E003','reactor-other-location',['Burning']));
 }});
 const receiptId='reactor-pending-action',unit=game=>game.heroRuntimeStates[hero];
 const read=async(client=b)=>(await client.canonical()).data.game;
 const pay=await a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{id:receiptId,cardId:card.id,cardUid:card.uid});
 assert.equal(pay.type,'MECHANICS_COMMAND_ACK',pay.data.reason);
 assert.deepEqual([pay.data.result.cost,pay.data.result.grandAttack],[3,true]);
 const before=await read(),[ethereal,burning,clean,hidden]=before.tiles['0,0'].enemies,outside=before.tiles['1,0'].enemies[0];
 assert.deepEqual(unit(before).miraAttack1069.targets.map(ref=>ref.id),[ethereal,burning,clean].map(enemy=>enemy.roomEnemyId3301));
 const packet=(enemy,incoming,afterDamage)=>({enemyId:enemy.roomEnemyId3301,incoming,afterDamage,beforeState:copy(enemy.enemyState1074||{}),
  attack:{eventId:`reactor-${enemy.roomEnemyId3301}`,attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:false,damageType:'Physical',
   equipmentCard1061:card.id,overloadedReactor1061:{receiptId,cardUid:card.uid,selectedEnemyId:enemy.roomEnemyId3301}}});
 const events=[packet(ethereal,4,0),packet(burning,0,1),packet(clean,0,1)];
 const changes=events.slice(1).map(event=>({enemyId:event.enemyId,hpDelta:-1}));
 const submit=(id,enemyEvents1074=events,delta=changes,client=a)=>client.rpc('COMBAT_COMMAND','',{id,changes:delta,enemyEvents1074,
  weaponAttack33621:{grandInventionId:receiptId}});
 for(const [id,altered] of [
  ['reactor-unordered',[events[1],events[0],events[2]]],['reactor-unresolved',events.slice(0,2)],
  ['reactor-extra',[...events,packet(hidden,4,5)]],['reactor-other-tile',[events[0],packet(outside,1,2),events[2]]],
  ['reactor-direct',[{...events[0],attack:{...events[0].attack,isAttack:false}},...events.slice(1)]],
  ['reactor-new-burning',[{kind:'statusApplication',enemyId:clean.roomEnemyId3301,status:'Burning'},...events]],
  ['reactor-wrong-copy',[{...events[0],attack:{...events[0].attack,overloadedReactor1061:{...events[0].attack.overloadedReactor1061,cardUid:'other'}}},...events.slice(1)]],
 ])assert.match((await submit(id,altered,[])).data.reason,/exact paid card/);
 assert.equal((await submit('reactor-foreign-owner',events,changes,b)).type,'COMBAT_COMMAND_REJECTED');
 assert.match((await submit('reactor-false-damage',[{...events[0],afterDamage:1},...events.slice(1)],[])).data.reason,/Enemy.*(?:defense|damage)|verified damage/i);
 assert.match((await submit('reactor-raw-burning',events,[...changes,{enemyId:clean.roomEnemyId3301,addConditions:['Burning']}])).data.reason,/requires an existing Burning condition/);
 assert.match((await submit('reactor-raw-guarded',events,[...changes,{enemyId:ethereal.roomEnemyId3301,removeConditions:['Guarded']}])).data.reason,/Radiant Impact/);
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await submit('reactor-complete')).data.reason,/Overloaded Reactor could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 const rollback=await read();
 assert.equal(unit(rollback).miraAttack1069.id,receiptId);
 assert.equal(rollback.tiles['0,0'].enemies[1].hp,6);
 const result=await submit('reactor-complete');
 assert.equal(result.type,'COMBAT_COMMAND_ACK',result.data.reason);
 assert.equal((await submit('reactor-complete')).data.duplicate,true);
 const token=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(a.ws,'close');a.ws.terminate();await closed;
 const owner=await connect(name,hero);
 await owner.wait(owner.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
 const after=await read(owner);
 assert.deepEqual(after.tiles['0,0'].enemies.map(enemy=>[enemy.hp,enemy.conditions]),[
  [20,['Burning','Guarded']],[5,['Burning']],[5,['Guarded']],[6,['Burning','Hidden']],
 ]);
 assert.equal(after.tiles['1,0'].enemies[0].hp,6);
 assert.deepEqual(after.enemyRules1074.receipts.radiantImpact1061.Mira,{round:before.round,eventId:events[1].attack.eventId});
 assert.deepEqual(unit(after).discard.map(row=>row.uid),[card.uid]);
 assert.equal(unit(after).miraAttack1069,undefined);
});

test('H010-008 Overloaded Reactor replays an intercepted original selection and the Bodyguard’s own Attack',async()=>{
 const hero='Mira',card={id:'H010-008',uid:'reactor-bodyguard-card',name:'Overloaded Reactor',category:'Attack',cost:3,speed:'Action'};
 const {a,b}=await room('E006',{owner:hero,enemy:{hp:20,max:20},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=[hero,'Aldric'];g.activeHero=hero;
  g.heroRuntimeStates={[hero]:{hp:10,maxHp:10,x:0,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped[hero]={Accessory:[]};g.inventory[hero]=[];
  g.tiles['0,0'].enemies.push({...copy(C.get('E018')),enemyId:'E018',enemyUid1074:'reactor-bodyguard',hp:10,conditions:['Burning']});
 }});
 const receiptId='reactor-bodyguard-paid',pay=await a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{id:receiptId,cardId:card.id,cardUid:card.uid});
 assert.equal(pay.type,'MECHANICS_COMMAND_ACK',pay.data.reason);
 const next=(await a.canonical()).data.game,[chief,guard]=next.tiles['0,0'].enemies;
 const events=[chief,guard].map((selected,i)=>{
  const attack={eventId:`reactor-bodyguard-hit-${i}`,attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:false,equipmentCard1061:card.id,
   overloadedReactor1061:{receiptId,cardUid:card.uid,selectedEnemyId:selected.roomEnemyId3301}};
  const beforeState=copy(guard.enemyState1074||{}),result=W.damageEnemy(next,guard,2,attack);
  return {enemyId:guard.roomEnemyId3301,incoming:2,afterDamage:result.damage,beforeState,attack};
 });
 assert.deepEqual(events.map(event=>event.afterDamage),[3,3]);
 const submit=(id,enemyEvents1074)=>a.rpc('COMBAT_COMMAND','',{id,enemyEvents1074,weaponAttack33621:{grandInventionId:receiptId},changes:[{enemyId:guard.roomEnemyId3301,hpDelta:-6}]});
 assert.match((await submit('reactor-skip-bodyguard',[{...events[0],enemyId:chief.roomEnemyId3301,
  beforeState:copy(chief.enemyState1074||{}),attack:{...events[0].attack,redirected:true}},events[1]])).data.reason,/one Attack for each eligible Enemy/);
 const accepted=await submit('reactor-both-originals',events);
 assert.equal(accepted.type,'COMBAT_COMMAND_ACK',accepted.data.reason);
 assert.deepEqual((await b.canonical()).data.game.tiles['0,0'].enemies.map(enemy=>enemy.hp),[20,4]);
});

test('EQ115 Sunhammer settles the first real hit and Elara’s paid Consecrated Location in an authenticated room',async()=>{
 const hero='Elara',card={id:'H003-004',uid:'sunhammer-consecrated-blow',name:'Consecrated Blow',category:'Attack',
  speed:'Action',cost:1,traits:'Divine; Spell',keywords:'Consecrated'};
 const {a,b,name}=await room('E031',{owner:hero,enemy:{hp:20,max:20,conditions:['Guarded']},setup(g,spirit){
  Object.assign(g.campaign,{currentQuest:'Q003',activeEvent:'WE001',questStatus:{Q003:'Available'}});
  g.partyHeroes=[hero,'Aldric'];g.activeHero=hero;
  g.heroRuntimeStates={Elara:{hp:10,maxHp:10,x:0,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped.Elara={Weapon:'EQ115',Accessory:[]};
  g.tiles['0,0'].traits=['Sacred'];
  g.tiles['0,0'].enemies.push({...copy(C.get('E001')),enemyId:'E001',enemyUid1074:'sunhammer-raider',
   name:'Guarded Raider',hp:20,max:20,conditions:['Guarded'],enemyState1074:{}});
 }});
 const read=async(client=b)=>(await client.canonical()).data.game;
 const targets=game=>game.tiles['0,0'].enemies;
 const receipt=game=>game.enemyRules1074?.receipts?.radiantImpact1061?.Elara;
 const ground=game=>game.tiles['0,0'].consecratedAuthority33627;
 const pay=async reason=>{
  const result=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason});
  assert.equal(result.type,'TURN_COMMAND_ACK',result.data.reason);
 };
 const command=(id,enemy,afterDamage,cardClaim=null)=>{
  const attack={eventId:`${id}-hit`,attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,damageType:'Radiant'};
  if(cardClaim)Object.assign(attack,{equipmentCard1061:card.id,consecrationClaim33627:{id:card.id,uid:cardClaim}});
  return {id,changes:afterDamage?[{enemyId:enemy.roomEnemyId3301,hpDelta:-afterDamage}]:[],enemyEvents1074:[{
   enemyId:enemy.roomEnemyId3301,incoming:3,afterDamage,beforeState:copy(enemy.enemyState1074||{}),attack,
  }]};
 };
 const send=(packet,client=a)=>client.rpc('COMBAT_COMMAND','',packet);
 const initial=await read();
 await pay('basic-attack-payment');
 const prevented=command('sunhammer-prevented',targets(initial)[0],0);
 assert.equal((await send(prevented,b)).type,'COMBAT_COMMAND_REJECTED');
 const first=await send(prevented);
 assert.equal(first.type,'COMBAT_COMMAND_ACK',first.data.reason);
 const stillUnused=await read();
 assert.equal(targets(stillUnused)[0].hp,20);
 assert.equal(S.has(targets(stillUnused)[0],'Guarded'),true);
 assert.equal(receipt(stillUnused),undefined);
 assert.equal(ground(stillUnused),undefined);

 await pay('consecrating-attack-payment');
 const before=await read(),raider=targets(before)[1];
 assert.match((await send(command('sunhammer-wrong-card',raider,3,'foreign-uid'))).data.reason,/current paid Attack card/);
 const create=command('sunhammer-create-ground',raider,3,card.uid),file=path.join(dir,name+'.json');
 fs.mkdirSync(file+'.tmp');
 try{
  assert.match((await send(create)).data.reason,/Sunhammer damage could not be saved/);
  const refused=await read();
  assert.equal(targets(refused)[1].hp,20);
  assert.equal(S.has(targets(refused)[1],'Guarded'),true);
  assert.equal(receipt(refused),undefined);
  assert.equal(ground(refused),undefined);
 }finally{fs.rmdirSync(file+'.tmp');}
 const earned=await send(create);
 assert.equal(earned.type,'COMBAT_COMMAND_ACK',earned.data.reason);
 assert.equal((await send(create)).data.duplicate,true);
 const consecrated=await read();
 assert.equal(targets(consecrated)[1].hp,17);
 assert.equal(S.has(targets(consecrated)[1],'Guarded'),false);
 assert.deepEqual(receipt(consecrated),{round:initial.round,eventId:'sunhammer-create-ground-hit'});
 assert.deepEqual([ground(consecrated).owner,ground(consecrated).cardId,ground(consecrated).active],[hero,card.id,true]);
 assert.equal(consecrated.heroRuntimeStates.Elara.hand.some(held=>held.uid===card.uid),false);
 assert.equal(consecrated.heroRuntimeStates.Elara.discard.some(spent=>spent.uid===card.uid),true);

 const token=(await a.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(a.ws,'close');a.ws.close();await closed;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
 const rejoined=await read(resumed);
 assert.deepEqual(receipt(rejoined),receipt(consecrated));
 assert.deepEqual(ground(rejoined),ground(consecrated));
 const claimed=await resumed.rpc('TURN_COMMAND','CLAIM_TURN');
 assert.equal(claimed.type,'TURN_COMMAND_ACK',claimed.data.reason);
 const paid=await resumed.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'basic-attack-payment',combatPending33621:true});
 assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
 const last=command('sunhammer-on-ground',targets(await read(resumed))[0],4);
 const struck=await send(last,resumed);
 assert.equal(struck.type,'COMBAT_COMMAND_ACK',struck.data.reason);
 const final=await read();
 assert.equal(targets(final)[0].hp,16);
 assert.equal(S.has(targets(final)[0],'Guarded'),true);
 assert.deepEqual(receipt(final),receipt(consecrated));
});

test('EQ121 Kindled Focus commits only the first damaging Fire Hero card through save and rejoin',async()=>{
 const owned={id:'H011-001',uid:'ember-wand-fire-bolt',name:'Fire Bolt',category:'Attack',
  speed:'Action',cost:1,traits:'Arcane; Fire; Spell; Evocation',keywords:'Fire'};
 const another={...owned,uid:'ember-wand-second-fire-bolt'};
 const {a,b,name}=await room('E001',{owner:'Malachar',enemy:{hp:20,max:20},setup(g,en){
  Object.assign(g.campaign,{currentQuest:'Q003',activeEvent:'WE001',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Malachar','Aldric'];g.activeHero='Malachar';
  g.heroRuntimeStates={Malachar:{hp:10,maxHp:10,x:0,y:0,actions:0,conditions:[],deck:[],hand:[owned,another],discard:[]}};
  g.equipped.Malachar={Weapon:'EQ121',Accessory:[]};
  const main=g.tiles['1,0'];g.tiles['0,0'].enemies=[];
  Object.assign(main,{id:'L007',name:'Abandoned Campsite',terrain:'Forest',revealed:true});
  main.enemies=[en,{...copy(en),name:'Second Raider',enemyUid1074:'sparks-card-second'}];
 }});
 const pay=async client=>{
  const paid=await client.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'card-action-payment'});
  assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
 };
 const fire=(client,game,uid,id)=>{
  const hit=damagePacket(game,3,{attackerId:'Malachar',ranged:true,melee:false,damageType:'Fire',
   equipmentCard1061:'H011-001',kindledFocus1061:{cardUid:uid,castId:'fire-bolt-cast'}});
  return client.rpc('COMBAT_COMMAND','',{id,changes:hit.changes,enemyEvents1074:[hit.event]});
 };
 const health=game=>game.tiles['1,0'].enemies.map(enemy=>enemy.hp);
 await pay(a);
 const game=(await a.canonical()).data.game;
 assert.match((await fire(a,game,'not-the-physical-card','EMBER-WAND-WRONG-COPY')).data.reason,/exact Fire Hero card/);
 const commit=()=>fire(a,game,owned.uid,'EMBER-WAND-FIRE-BOLT');
 const file=path.join(dir,name+'.json');
 fs.mkdirSync(file+'.tmp');
 try{
  assert.match((await commit()).data.reason,/Kindled Focus could not be saved/);
  const unchanged=(await b.canonical()).data.game;
  assert.deepEqual(health(unchanged),[20,20]);
  assert.equal(W.kindledFocusReceipt(unchanged,'Malachar'),null);
 }finally{fs.rmdirSync(file+'.tmp')}
 const card=await commit();
 assert.equal(card.type,'COMBAT_COMMAND_ACK',card.data.reason);
 assert.equal((await commit()).data.duplicate,true);
 const committed=(await b.canonical()).data.game;
 assert.deepEqual(health(committed),[16,20]);
 assert.equal(W.kindledFocusReceipt(committed,'Malachar').cardUid,owned.uid);
 const token=(await a.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(a.ws,'close');a.ws.close();await ended;
 const owner=await connect(name,'Malachar');
 await owner.wait(owner.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
 assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 await pay(owner);
 const current=(await owner.canonical()).data.game;
 const spent=damagePacket(current,3,{attackerId:'Malachar',ranged:true,melee:false,damageType:'Fire',
  equipmentCard1061:'H011-001',kindledFocus1061:{cardUid:another.uid,castId:'another-cast'}});
 assert.equal((await owner.rpc('COMBAT_COMMAND','',{id:'EMBER-WAND-SECOND-FIRE-BOLT',changes:spent.changes,enemyEvents1074:[spent.event]})).type,'COMBAT_COMMAND_ACK');
 assert.deepEqual(health((await b.canonical()).data.game),[13,20]);
 assert.equal(W.kindledFocusReceipt((await b.canonical()).data.game,'Malachar').cardUid,owned.uid);
});

async function survivingCombustionRoom(label){
 const hero='Malachar',card={id:'H011-009',uid:'combustion-at-the-boundary',name:'Combustion',cost:2,speed:'Action',
  category:'Attack',traits:'Arcane; Fire; Spell; Evocation',keywords:'Fire'};
 const enemy=(name)=>({...copy(C.get('E001')),enemyId:'E001',enemyUid1074:name,name,hp:20,max:20,armor:1,conditions:[],enemyState1074:{}});
 const room=await starterAttackRoom('COMBUSTION-'+label,g=>{
  S.body(g,hero).hand=[card];
  g.equipped[hero]={Weapon:'EQ121',Accessory:[]};
  const template=copy(g.tiles['1,0']);
  for(let x=0;x<=4;x++)g.tiles[x+',0']={...copy(template),edges:{W:x>0,E:x<4},enemies:[]};
  g.tiles['3,0'].enemies=[enemy('Surviving primary'),enemy('Same-site alternate')];
  g.tiles['4,0'].enemies=[enemy('Fourth connection')];
  g.tiles['0,0'].edges.S={open:false};
  g.tiles['0,1']={...copy(template),edges:{N:{open:false}},enemies:[enemy('Closed connection')]};
 },hero);
 const pay=await room.a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-card.cost,reason:'card-action-payment'});
 assert.equal(pay.type,'TURN_COMMAND_ACK',pay.data.reason);
 const opening=await room.canonical();
 const play=(site,id='COMBUSTION-HIT')=>{
  const packet=damagePacket(opening,6,{attackerId:hero,attackerKind:'hero',ranged:true,melee:false,
   damageType:'Fire',equipmentCard1061:card.id,equipmentCardUid1061:card.uid,
   kindledFocus1061:{cardUid:card.uid,castId:'one-combustion'}},opening.tiles[site].enemies[0].roomEnemyId3301);
  return room.a.rpc('COMBAT_COMMAND','',{id,changes:packet.changes,enemyEvents1074:[packet.event]});
 };
 const view=g=>({
  actions:S.body(g,hero).actions,hand:S.body(g,hero).hand.map(row=>row.uid),discard:S.body(g,hero).discard.map(row=>row.uid),
  health:Object.fromEntries(W.all(g).map(({en})=>[en.name,en.hp])),receipt:W.kindledFocusReceipt(g,hero)?.cardUid??null,
 });
 return {...room,opening,play,view,card};
}

for(const [label,site] of [['FOURTH','4,0'],['CLOSED','0,1']])
 test(`the paid Combustion room rejects an Enemy beyond its legal range at ${label}`,async()=>{
  const {canonical,b,opening,view,play}=await survivingCombustionRoom(label);
  const reply=await play(site);
  assert.equal(reply.type,'COMBAT_COMMAND_REJECTED');
  assert.match(reply.data.reason,/Combustion/);
  assert.deepEqual(view(await canonical(b)),view(opening));
 });

test('the paid Combustion room saves one hit and one physical discard when the third-connection primary survives',async()=>{
 const {a,b,canonical,restored,file,opening,play,view,card}=await survivingCombustionRoom('SURVIVES');
 const ack=await play('3,0');
 assert.equal(ack.type,'COMBAT_COMMAND_ACK',ack.data.reason);
 assert.equal((await play('3,0')).data.duplicate,true);
 const at=a.send('REQUEST_RESOURCE_STATE',{});
 const snap=(await a.wait(at,message=>message.type==='RESOURCE_STATE')).data,resources=copy(snap.resources);
 const zone=resources.cards.Malachar;
 zone.discard.push(zone.hand.splice(zone.hand.findIndex(value=>value.uid===card.uid),1)[0]);
 const discard=await a.rpc('RESOURCE_COMMAND','',{baseSeq:snap.seq,resources});
 assert.equal(discard.type,'RESOURCE_COMMAND_ACK',discard.data.reason);
 const expected={...view(opening),hand:[],discard:[card.uid],receipt:card.uid,
  health:{...view(opening).health,'Surviving primary':13}};
 for(const game of [await canonical(b),await restored(),JSON.parse(fs.readFileSync(file,'utf8')).state.game])
  assert.deepEqual(view(game),expected);
});

test('EQ121 paid Inferno keeps Kindled Focus through an immune hit and a lethal hit across connected Locations',async t=>{
 const hero='Malachar',header='const EXTRA_CARDS=';
 const index=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8');
 const source=index.split('\n').find(line=>line.trimStart().startsWith(header)).trim();
 const printed=JSON.parse(source.slice(header.length,-1))[hero];
 const inferno={...printed.find(card=>card.id==='H011-006'),uid:'paid-inferno-copy'};
 const bolt={...printed.find(card=>card.id==='H011-001'),uid:'later-fire-bolt-copy'};
 const immune='Fire-immune Magma Whelp',lethal='First eligible Goblin',neighbor='Connected Goblin',distant='Distant Goblin';
 const enemy=(id,name,hp)=>({...copy(C.get(id)),enemyId:id,enemyUid1074:name,name,hp,max:hp,conditions:[],enemyState1074:{}});
 const {a,b,canonical,restored,file}=await starterAttackRoom('EMBER-WAND-INFERNO',g=>{
  const unit=S.body(g,hero);
  unit.hand=[inferno,bolt];unit.actions=5;g.roomAuthority3300.actions[hero]=5;
  assert.equal(g.equipped[hero].Weapon,'EQ121');
  g.equipped[hero]={Weapon:'EQ121',Accessory:[]};
  g.tiles['0,0'].enemies=[enemy('E061',immune,9),enemy('E001',lethal,6)];
  g.tiles['1,0'].enemies=[enemy('E001',neighbor,20)];
  g.tiles['2,0'].enemies=[enemy('E001',distant,20)];
 },hero);
 const health=game=>Object.fromEntries(W.all(game).map(({en})=>[en.name,en.hp]));
 const pay=async card=>{
  const result=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-card.cost,reason:'card-action-payment'});
  assert.equal(result.type,'TURN_COMMAND_ACK',result.data.reason);
 };
 const discard=async card=>{
  const at=a.send('REQUEST_RESOURCE_STATE',{});
  const snapshot=(await a.wait(at,message=>message.type==='RESOURCE_STATE')).data;
  const resources=copy(snapshot.resources),zones=resources.cards[hero];
  const index=zones.hand.findIndex(row=>row.uid===card.uid);
  assert.notEqual(index,-1);
  zones.discard.push(zones.hand.splice(index,1)[0]);
  const ack=await a.rpc('RESOURCE_COMMAND','',{baseSeq:snapshot.seq,resources});
  assert.equal(ack.type,'RESOURCE_COMMAND_ACK',ack.data.reason);
 };
 const opening=await canonical(),local=copy(opening),attacks=[];
 const infernoRuntime=index.slice(index.indexOf('// ===== 3.29.1 COMPLETE H011-H016 HERO DECK MECHANICS ====='));
 const take=(start,end)=>infernoRuntime.slice(infernoRuntime.indexOf(start),infernoRuntime.indexOf(end));
 const dispatch=[take(' function st(h)',' function S()'),take(' function locationsWithin',' function chooseLocation'),
  take(' function bonusState',' function discardOne('),take(' function resolveAction',' // Persistent attack bonuses')];
 const play=require('node:vm').runInNewContext(dispatch.join('\n')+'\nplayExtraCard(inferno)',{
  g:local,inferno,playExtraCard:()=>false,controlledHero:()=>hero,mine:card=>card.id===inferno.id,
  runtimeHeroState:actor=>S.body(local,actor),heroPos:actor=>S.position(local,actor),
  graphDistance:(x,y,tx,ty)=>W.B.distance(W.context(local,null),`${x},${y}`,`${tx},${ty}`),
  livingEnemies:tile=>tile.enemies.filter(en=>en.hp>0),busy:()=>false,heroDefeated:()=>false,
  extraCardActionCost32611:(_actor,card)=>card.cost,heroDisplayName:actor=>actor,
  confirm:()=>false,log(){},render(){},mpScheduleState(){},
  discardExtraCard(actor,card){const unit=S.body(local,actor);unit.discard.push(unit.hand.splice(unit.hand.findIndex(row=>row.uid===card.uid),1)[0]);},
  runtimeHeroAttackEnemy(actor,card,target,bonus,ignore){
   assert.equal(bonus,2);assert.equal(ignore,0);
   const en=target.en,before=en.hp,incoming=2+2+bonus-en.armor;
   const attack={attackerId:actor,attackerKind:'hero',isAttack:true,ranged:target.dist>0,melee:target.dist===0,
    eventId:'inferno-hit-'+(++eventSerial),damageType:'Fire',equipmentCard1061:card.id,equipmentCardUid1061:card.uid,
    kindledFocus1061:{cardUid:card.uid,castId:'the-inferno-cast'}};
   const beforeState=copy(en.enemyState1074||{}),result=W.damageEnemy(local,en,incoming,attack);
   const enemyId=en.roomEnemyId3301,event={enemyId,incoming,attack,beforeState,afterDamage:result.damage};
   const changes=result.damage?[{enemyId,hpDelta:en.hp-before,...(en.hp<=0?{remove:true}:{})}]:[];
   attacks.push({target:en.name,event,changes,used:W.kindledFocusReceipt(local,hero)?.cardUid});
   return en.hp<=0;
  },
 });
 assert.equal(play,true);
 assert.equal(S.body(local,hero).actions,2);
 assert.deepEqual(S.body(local,hero).discard.map(card=>card.uid),[inferno.uid]);
 assert.deepEqual(attacks.map(({target,event})=>[target,event.incoming,event.afterDamage]),
  [[immune,6,0],[lethal,5,6],[neighbor,5,6]]);
 assert.deepEqual(attacks.map(({used})=>used),[undefined,inferno.uid,inferno.uid]);
 await pay(inferno);
 const resolve=()=>a.rpc('COMBAT_COMMAND','',{id:'EMBER-WAND-INFERNO-COMMIT',
  changes:attacks.flatMap(packet=>packet.changes),enemyEvents1074:attacks.map(packet=>packet.event)});
 fs.mkdirSync(file+'.tmp');
 try{
  assert.match((await resolve()).data.reason,/Kindled Focus could not be saved/);
  const failed=await canonical();
  assert.deepEqual(health(failed),{[immune]:9,[lethal]:6,[neighbor]:20,[distant]:20});
  assert.equal(W.kindledFocusReady(failed,hero),true);
  assert.equal(S.body(failed,hero).actions,2);
  assert.deepEqual(S.body(failed,hero).hand.map(card=>card.uid),[inferno.uid,bolt.uid]);
 }finally{fs.rmdirSync(file+'.tmp')}
 const settled=await resolve();
 assert.equal(settled.type,'COMBAT_COMMAND_ACK',settled.data.reason);
 assert.equal((await resolve()).data.duplicate,true);
 await discard(inferno);
 const saved=await canonical(b),receipt=W.kindledFocusReceipt(saved,hero);
 assert.deepEqual(receipt,{cardUid:inferno.uid,castId:'EMBER-WAND-INFERNO-COMMIT:the-inferno-cast',round:1});
 assert.deepEqual(health(saved),{[immune]:9,[neighbor]:14,[distant]:20});
 assert.equal(S.body(saved,hero).actions,2);
 assert.deepEqual(S.body(saved,hero).discard.map(card=>card.uid),[inferno.uid]);
 await pay(bolt);
 const beforeBolt=await canonical();
 const target=beforeBolt.tiles['1,0'].enemies[0];
 const later=damagePacket(beforeBolt,5,{attackerId:hero,attackerKind:'hero',ranged:true,melee:false,
  damageType:'Fire',equipmentCard1061:bolt.id,equipmentCardUid1061:bolt.uid},target.roomEnemyId3301);
 const next=await a.rpc('COMBAT_COMMAND','',{id:'EMBER-WAND-INFERNO-LATER-BOLT',changes:later.changes,enemyEvents1074:[later.event]});
 assert.equal(next.type,'COMBAT_COMMAND_ACK',next.data.reason);
 await discard(bolt);
 for(const game of [await canonical(b),await restored(),JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
  assert.deepEqual(health(game),{[immune]:9,[neighbor]:9,[distant]:20});
  assert.equal(S.body(game,hero).actions,1);
  assert.deepEqual(S.body(game,hero).discard.map(card=>card.uid),[inferno.uid,bolt.uid]);
  assert.deepEqual(W.kindledFocusReceipt(game,hero),receipt);
 }
 t.diagnostic('Inferno resolved Fire immunity, the first eligible defeat, and a distinct connected target under one cast receipt. A later paid Fire Bolt dealt ordinary damage.');
});

test('EQ121 paid Cataclysm keeps one Kindled Focus across the first eligible hit and the two-connection area',async()=>{
 const hero='Malachar',header='const EXTRA_CARDS=';
 const index=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8');
 const row=index.split('\n').find(line=>line.trimStart().startsWith(header)).trim();
 const cards=JSON.parse(row.slice(header.length,-1))[hero];
 const cataclysm={...cards.find(card=>card.id==='H011-020'),uid:'paid-cataclysm'};
 const bolt={...cards.find(card=>card.id==='H011-001'),uid:'after-cataclysm-fire-bolt'};
 const make=(name,hp=20,patch={})=>({...copy(C.get('E001')),enemyId:'E001',enemyUid1074:name,name,hp,max:hp,
  conditions:[],enemyState1074:{},...patch});
 const {a,b,canonical,restored,file}=await starterAttackRoom('EMBER-WAND-CATACLYSM',g=>{
  const body=S.body(g,hero);
  Object.assign(body,{hand:[cataclysm,bolt],actions:5,hp:7,overloadRound:g.round});
  g.roomAuthority3300.actions[hero]=5;
  assert.equal(g.equipped[hero].Weapon,'EQ121');
  g.equipped[hero]={Weapon:'EQ121',Accessory:[]};
  g.tiles['0,0'].enemies=[make('Prevented',20,{armor:6,conditions:[{name:'Barrier',remaining:2},'Protected']}),make('First',8)];
  g.tiles['1,0'].enemies=[make('One connection')];
  g.tiles['2,0'].enemies=[make('Two connections')];g.tiles['2,0'].edges.E=true;
  g.tiles['3,0']={...copy(g.tiles['2,0']),edges:{W:true},enemies:[make('Out of range')]};
 },hero);
 const pay=async card=>{
  const ack=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-card.cost,reason:'card-action-payment'});
  assert.equal(ack.type,'TURN_COMMAND_ACK',ack.data.reason);
 };
 const discard=async card=>{
  const at=a.send('REQUEST_RESOURCE_STATE',{});
  const snapshot=(await a.wait(at,message=>message.type==='RESOURCE_STATE')).data;
  const resources=copy(snapshot.resources),zone=resources.cards[hero];
  const held=zone.hand.findIndex(value=>value.uid===card.uid);
  assert.notEqual(held,-1);
  zone.discard.push(zone.hand.splice(held,1)[0]);
  const ack=await a.rpc('RESOURCE_COMMAND','',{baseSeq:snapshot.seq,resources});
  assert.equal(ack.type,'RESOURCE_COMMAND_ACK',ack.data.reason);
 };
 const health=g=>Object.fromEntries(W.all(g).map(({en})=>[en.name,en.hp]));
 await pay(cataclysm);
 const opening=await canonical(),shadow=copy(opening),receipts=[];
 const packets=W.all(shadow).slice(0,4).map(({key,en})=>{
  const enemyId=en.roomEnemyId3301,hitBefore=en.hp,beforeState=copy(en.enemyState1074);
  const attack={attackerId:hero,attackerKind:'hero',isAttack:true,ranged:key!=='0,0',melee:key==='0,0',
   eventId:'cataclysm-hit-'+(++eventSerial),damageType:'Lightning',equipmentCard1061:cataclysm.id,
   kindledFocus1061:{cardUid:cataclysm.uid,castId:'one-cataclysm'}};
  const incoming=9-en.armor,result=W.damageEnemy(shadow,en,incoming,attack);
  receipts.push(W.kindledFocusReceipt(shadow,hero)?.cardUid);
  return {event:{enemyId,attack,incoming,beforeState,afterDamage:result.damage},
   changes:result.damage?[{enemyId,hpDelta:en.hp-hitBefore,...(en.hp<=0?{remove:true}:{})}]:[]};
 });
 assert.deepEqual(packets.map(({event})=>event.afterDamage),[0,8,9,9]);
 assert.deepEqual(receipts,[undefined,cataclysm.uid,cataclysm.uid,cataclysm.uid]);
 const send=()=>a.rpc('COMBAT_COMMAND','',{id:'CATACLYSM-ONE-CAST',
  changes:packets.flatMap(packet=>packet.changes),enemyEvents1074:packets.map(packet=>packet.event)});
 fs.mkdirSync(file+'.tmp');
 try{
  assert.match((await send()).data.reason,/Kindled Focus could not be saved/);
  const unchanged=await canonical(b);
  assert.deepEqual(health(unchanged),health(opening));
  assert.equal(W.kindledFocusReady(unchanged,hero),true);
 }finally{fs.rmdirSync(file+'.tmp')}
 const settled=await send();
 assert.equal(settled.type,'COMBAT_COMMAND_ACK',settled.data.reason);
 assert.equal((await send()).data.duplicate,true);
 const recoil=()=>a.rpc('HERO_COMMAND','',{id:'CATACLYSM-OVERLOAD-HEALTH',changes:[{hero,hpDelta:-1}]});
 const harm=await recoil();
 assert.equal(harm.type,'HERO_COMMAND_ACK',harm.data.reason);
 assert.equal((await recoil()).data.duplicate,true);
 await discard(cataclysm);
 const after=await canonical(b),receipt=W.kindledFocusReceipt(after,hero);
 assert.equal(S.body(after,hero).hp,6);
 assert.equal(S.body(after,hero).actions,2);
 assert.deepEqual(health(after),{Prevented:20,'One connection':11,'Two connections':11,'Out of range':20});
 assert.deepEqual(receipt,{cardUid:cataclysm.uid,castId:'CATACLYSM-ONE-CAST:one-cataclysm',round:1});
 await pay(bolt);
 const later=await canonical(),target=later.tiles['2,0'].enemies[0];
 const shot=damagePacket(later,5,{attackerId:hero,attackerKind:'hero',ranged:true,melee:false,damageType:'Fire',
  equipmentCard1061:bolt.id,equipmentCardUid1061:bolt.uid},target.roomEnemyId3301);
 const next=await a.rpc('COMBAT_COMMAND','',{id:'FIRE-BOLT-AFTER-CATACLYSM',changes:shot.changes,enemyEvents1074:[shot.event]});
 assert.equal(next.type,'COMBAT_COMMAND_ACK',next.data.reason);
 await discard(bolt);
 for(const game of [await canonical(b),await restored(),JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
  assert.deepEqual(health(game),{Prevented:20,'One connection':11,'Two connections':6,'Out of range':20});
  assert.equal(S.body(game,hero).hp,6);assert.equal(S.body(game,hero).actions,1);
  assert.deepEqual(S.body(game,hero).discard.map(card=>card.uid),[cataclysm.uid,bolt.uid]);
  assert.deepEqual(W.kindledFocusReceipt(game,hero),receipt);
 }
});

for(const arcane of [true,false])test(`EQ121 paid Meteor Shard's positive selected hits ${arcane?'gain':'do not gain'} the Arcane start-only Burning`,async()=>{
 const hero='Vaelis',header='const HERO_RUNTIME_CARDS=';
 const fileSource=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8');
 const printed=fileSource.split('\n').find(line=>line.trimStart().startsWith(header)).trim();
 const card={...JSON.parse(printed.slice(header.length,-1))[hero].find(row=>row.id==='H004-006'),uid:'paid-meteor-copy'};
 const enemy=(id,name)=>({...copy(C.get(id)),enemyId:id,enemyUid1074:name,name,hp:20,max:20,conditions:[],enemyState1074:{}});
 const {a,b,file,canonical,restored}=await starterAttackRoom(arcane?'EMBER-WAND-METEOR-ARCANE':'EMBER-WAND-METEOR-ORDINARY',g=>{
  S.body(g,hero).hand=[card];
  g.equipped[hero]={Weapon:'EQ121',Accessory:[]};
  g.tiles['0,0'].traits=arcane?['Arcane']:[];
  g.tiles['0,0'].enemies=[enemy('E001','At the caster')];
  g.tiles['1,0'].enemies=[enemy('E061','Immune'),enemy('E001','First'),enemy('E001','Second'),enemy('E001','Unselected')];
  g.tiles['2,0'].enemies=[enemy('E001','Distant')];
 },hero);
 const paid=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-card.cost,reason:'card-action-payment'});
 assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
 const before=await canonical(),shadow=copy(before);
 const health=game=>Object.fromEntries(W.all(game).map(({en})=>[en.name,en.hp]));
 const makePacket=({key,en})=>{
  const eventId='meteor-hit-'+(++eventSerial);
  const attack={eventId,attackerId:hero,attackerKind:'hero',isAttack:true,ranged:key!=='0,0',melee:key==='0,0',
   damageType:'Fire',equipmentCard1061:card.id,equipmentCardUid1061:card.uid,
   kindledFocus1061:{cardUid:card.uid,castId:'meteor-cast'}};
  const beforeState=copy(en.enemyState1074),incoming=3,beforeHp=en.hp;
  const result=W.damageEnemy(shadow,en,incoming,attack);
  const enemyId=en.roomEnemyId3301;
  return {event:{enemyId,incoming,attack,beforeState,afterDamage:result.damage},
   changes:result.damage?[{enemyId,hpDelta:en.hp-beforeHp}]:[]};
 };
 const send=(id,list)=>a.rpc('COMBAT_COMMAND','',{id,
  changes:list.flatMap(x=>x.changes),enemyEvents1074:list.map(x=>x.event)});
 const hits=W.all(shadow).map(makePacket);
 const illegal=await send('METEOR-OWN-LOCATION',[hits[0]]);
 assert.equal(illegal.type,'COMBAT_COMMAND_REJECTED');
 assert.match(illegal.data.reason,/one connected Location/);
 const tooMany=await send('METEOR-FOUR-ENEMIES',hits.slice(1,5));
 assert.equal(tooMany.type,'COMBAT_COMMAND_REJECTED');
 assert.match(tooMany.data.reason,/up to three Enemies/);
 const multiLocation=await send('METEOR-MULTIPLE-LOCATIONS',hits.slice(-3));
 assert.equal(multiLocation.type,'COMBAT_COMMAND_REJECTED');
 assert.match(multiLocation.data.reason,/one connected Location/);
 assert.deepEqual(health(await canonical()),health(before));
 const legal=hits.slice(1,4),commit='METEOR-COMMIT';
 if(arcane){
  fs.mkdirSync(file+'.tmp');
  try{
   assert.match((await send(commit,legal)).data.reason,/Kindled Focus could not be saved/);
   assert.deepEqual(health(await canonical()),health(before));
  }finally{fs.rmdirSync(file+'.tmp')}
 }
 const ack=await send(commit,legal);
 assert.equal(ack.type,'COMBAT_COMMAND_ACK',ack.data.reason);
 assert.equal((await send(commit,legal)).data.duplicate,true);
 const at=a.send('REQUEST_RESOURCE_STATE',{});
 const snapshot=(await a.wait(at,message=>message.type==='RESOURCE_STATE')).data;
 const resources=copy(snapshot.resources),zone=resources.cards[hero];
 zone.discard.push(zone.hand.splice(zone.hand.findIndex(value=>value.uid===card.uid),1)[0]);
 const discard=await a.rpc('RESOURCE_COMMAND','',{baseSeq:snapshot.seq,resources});
 assert.equal(discard.type,'RESOURCE_COMMAND_ACK',discard.data.reason);
 for(const game of [await canonical(b),await restored(),JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
  assert.deepEqual(health(game),{'At the caster':20,Immune:20,First:16,Second:16,Unselected:20,Distant:20});
  assert.equal(W.kindledFocusReceipt(game,hero)?.cardUid,card.uid);
  assert.equal(S.body(game,hero).actions,1);
  assert.equal(S.body(game,hero).discard.filter(value=>value.uid===card.uid).length,1);
  const affected=game.tiles['1,0'].enemies;
  assert.deepEqual(affected.map(en=>S.has(en,'Burning')),[false,arcane,arcane,false]);
  for(const target of affected.slice(1,3)){
   const enemy=copy(target),step={token:'next-activation',game};
   assert.equal(enemy.statusDurations33628?.Burning?.source,arcane?'H004-006':undefined);
   S.start(enemy,step);
   assert.equal(enemy.hp,arcane?15:16);
   assert.equal(S.has(enemy,'Burning'),false);
   S.start(enemy,step);S.end(enemy,step);
   assert.equal(enemy.hp,arcane?15:16);
  }
 }
});

for(const mode of ['ordinary','arcane','parallel'])test(`EQ116 Channel settles the first Hero card Attack in its ${mode} case`,async()=>{
 const arcane=mode==='arcane',parallel=mode==='parallel';
 const hero='Vaelis',owned={id:'H004-001',uid:'channeling-arcane-bolt-1',name:'Arcane Bolt',category:'Attack',
  speed:'Action',cost:1,traits:'Arcane; Spell',keywords:'Arcane',rules:'Make a basic Attack against an enemy in your Location or a connected Location.'};
 const another={...owned,uid:'channeling-arcane-bolt-2'},channel=arcane?2:1;
 const intellect={id:'H004-012',uid:'prior-arcane-intellect',name:'Arcane Intellect',category:'Support',
  speed:'Action',cost:1,traits:'Arcane; Spell',keywords:'Arcane',rules:'Draw 2 cards.'};
 const {a,b,name}=await room('E001',{owner:hero,enemy:{hp:20,max:20},setup(g,enemy){
  const quest=arcane?'Q014':'Q003';
  Object.assign(g.campaign,{currentQuest:quest,activeEvent:arcane?'WE005':'WE001',questStatus:{[quest]:'Available'}});
  g.activeHero=hero;g.partyHeroes=[hero,'Aldric'];g.levels[hero]=1;
  g.heroRuntimeStates={[hero]:{x:0,y:0,hp:7,maxHp:7,actions:0,conditions:[],deck:[],hand:[owned,another],discard:[]}};
  g.equipped[hero]={Weapon:'EQ116',Accessory:[]};
  if(parallel){
   g.levels[hero]=14;g.xp[hero]=10400;
   const unit=g.heroRuntimeStates[hero];unit.discard=[intellect];unit.playedSpellRound=g.round;
   W.state(g).runicVaelisSpells1061={round:g.round,resolved:[{cardId:intellect.id,cardUid:intellect.uid}]};
  }
  if(arcane)Object.assign(g.tiles['0,0'],{id:'L068',name:'Scholar’s Row',terrain:'Urban',traits:['Urban','Academic','Arcane']});
  g.tiles['0,0'].enemies=[];g.tiles['1,0'].enemies=[enemy];
 }});
 const read=async client=>(await client.canonical()).data.game;
 const used=game=>game.enemyRules1074?.receipts?.channelAttack1061?.[hero];
 const pay=async()=>assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{
  delta:-1,reason:'channel-attack-payment'})).type,'TURN_COMMAND_ACK');
 const packet=(g,card,bonus)=>{
  const target=one(g),withoutBonus=5+Number(arcane),id='CHANNEL-ATTACK-'+(++eventSerial);
  const attack={attackerId:hero,attackerKind:'hero',isAttack:true,ranged:true,melee:false,
   damageType:'Arcane',equipmentCard1061:card.id,eventId:id};
  if(bonus)attack.channelAttack1061={cardUid:card.uid,round:g.round,minimum:0,withoutBonus};
  const damage=withoutBonus+bonus;
  return {id,changes:[{enemyId:target.roomEnemyId3301,hpDelta:-damage}],enemyEvents1074:[{
   enemyId:target.roomEnemyId3301,incoming:withoutBonus,afterDamage:damage,beforeState:target.enemyState1074,attack}]};
 };
 const fire=hit=>a.rpc('COMBAT_COMMAND','',hit);
 if(!parallel){
  const unpaid=packet(await read(a),owned,channel);
  assert.match((await fire(unpaid)).data.reason,/Channel needs the equipped Staff/);
  await pay();
 }
 const original=await read(a),first=packet(original,owned,channel);
 const wrongCard=packet(original,{...owned,uid:'wrong-arcane-bolt'},channel);
 assert.match((await fire(wrongCard)).data.reason,/Channel needs the equipped Staff/);
 const file=path.join(dir,name+'.json');
 fs.mkdirSync(file+'.tmp');
 try{assert.match((await fire(first)).data.reason,/Channel could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp')}
 assert.equal(one(await read(b)).hp,20);assert.equal(used(await read(b)),undefined);
 const result=await fire(first);
 assert.equal(result.type,'COMBAT_COMMAND_ACK',result.data.reason);
 const settled=await read(b),defense=5+Number(arcane);
 assert.equal(one(settled).hp,20-defense-channel);
 assert.deepEqual(used(settled),{round:1,eventId:first.id,cardUid:owned.uid});
 if(parallel){
  assert.equal(settled.heroRuntimeStates[hero].actions,original.heroRuntimeStates[hero].actions);
  assert.ok(settled.heroRuntimeStates[hero].discard.some(card=>card.uid===owned.uid));
  assert.equal(settled.enemyRules1074.runicVaelisSpells1061.parallel.cardUid,owned.uid);
 }
 assert.equal((await fire(first)).data.duplicate,true);
 const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.deepEqual(used(saved),used(settled));
 await pay();
 assert.equal((await fire(packet(saved,another,0))).type,'COMBAT_COMMAND_ACK');
 assert.equal(one(await read(b)).hp,20-2*defense-channel);
 assert.deepEqual(used(await read(b)),used(settled));
 const token=(await a.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(a.ws,'close');a.ws.close();await closed;
 const owner=await connect(name,hero);
 await owner.wait(owner.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
 assert.deepEqual(used(await read(owner)),used(settled));
});

for(const [hero,id,name,cost] of [['Rowan','H005-019','Master’s Hunt',2],['Lucien','H015-020','Perfect Finale',3]])
test(`EQ116 Channel recognizes ${name} and its already authorized payment`,async()=>{
 const hunt=hero==='Rowan',card={id,uid:'channel-'+id,name,cost,speed:'Action',category:'Signature'};
 const {a,b}=await room('E001',{owner:hero,enemy:{hp:30,max:30},setup(g,enemy){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.activeHero=hero;g.partyHeroes=[hero,'Aldric'];
  g.heroRuntimeStates={[hero]:{hp:9,maxHp:9,x:0,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped[hero]={Weapon:'EQ116',Accessory:[]};g.inventory[hero]=[];
  g.tiles['0,0'].enemies=[];g.tiles['1,0'].enemies=[enemy];
  if(hunt)enemy.conditions=['Marked'];
  else g.tiles['1,0'].enemies.push({...copy(enemy),enemyUid1074:'channel-finale-second-target'});
 }});
 const read=async client=>(await client.canonical()).data.game;
 const before=await read(a),enemyId=one(before).roomEnemyId3301,finaleId='CHANNEL-PAID-FINALE';
 if(!hunt){
  const move=await a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{id:finaleId,cardId:id,cardUid:card.uid,tileKey:'1,0'});
  assert.equal(move.type,'MECHANICS_COMMAND_ACK',move.data.reason);
 }
 const paid=await read(a),target=one(paid),eventId='channel-special-attack';
 const incoming=hunt?require('../public/masters-hunt-rules-1061.js').damage(paid,target):3;
 const claim=hunt?{mastersHunt1061:{originalUid:card.uid,selectedEnemyId:enemyId}}:{perfectFinale1061:{finaleId,enemyId}};
 const packet={id:eventId,changes:[{enemyId,hpDelta:-(incoming+1)}],weaponAttack33621:{enemyId,...claim},enemyEvents1074:[{
  enemyId,incoming,afterDamage:incoming+1,beforeState:target.enemyState1074,attack:{attackerId:hero,attackerKind:'hero',isAttack:true,
   equipmentCard1061:id,eventId,ranged:hunt,melee:!hunt,damageType:'Physical',...(hunt?{mastersHunt1061:card.uid}:{}),
   channelAttack1061:{round:paid.round,cardUid:card.uid,minimum:0,withoutBonus:incoming}},
 }]};
 const wrong=copy(packet);wrong.id+='-wrong';wrong.enemyEvents1074[0].attack.channelAttack1061.cardUid='another-card';
 assert.equal((await a.rpc('COMBAT_COMMAND','',wrong)).type,'COMBAT_COMMAND_REJECTED');
 const result=await a.rpc('COMBAT_COMMAND','',packet);
 assert.equal(result.type,'COMBAT_COMMAND_ACK',result.data.reason);
 const after=await read(b),unit=after.heroRuntimeStates[hero];
 assert.equal(unit.actions,before.heroRuntimeStates[hero].actions-cost);
 assert.equal(one(after).hp,30-incoming-1);
 assert.equal(unit.discard[0].uid,card.uid);
 const receipt={round:paid.round,cardUid:card.uid,eventId,...(!hunt?{finaleId,bonus:1}:{})};
 assert.deepEqual(after.enemyRules1074.receipts.channelAttack1061[hero],receipt);
 assert.equal((await a.rpc('COMBAT_COMMAND','',packet)).data.duplicate,true);
 if(!hunt){
  const second=after.tiles['1,0'].enemies[1],secondId=second.roomEnemyId3301;
  const next=copy(packet);
  next.id='channel-finale-second-target';next.changes[0].enemyId=secondId;
  next.weaponAttack33621={enemyId:secondId,perfectFinale1061:{finaleId,enemyId:secondId}};
  Object.assign(next.enemyEvents1074[0],{enemyId:secondId,beforeState:second.enemyState1074});
  next.enemyEvents1074[0].attack.eventId=next.id;
  const continued=await a.rpc('COMBAT_COMMAND','',next);
  assert.equal(continued.type,'COMBAT_COMMAND_ACK',continued.data.reason);
  const used=await read(b);
  assert.equal(W.find(used,secondId).en.hp,26);
  assert.equal(used.heroRuntimeStates[hero].actions,unit.actions);
  assert.deepEqual(used.enemyRules1074.receipts.channelAttack1061[hero],receipt);
 }
});

for(const [hero,id,title,cost,grouped] of [
 ['Malachar','H011-007','Arc Lightning',2,true],
 ['Garruk','H012-004','Sweeping Cleave',2,true],
 ['Veyra','H013-006','Cursed Chain',2,true],
 ['Lucien','H015-004','Flashing Blades',2,true],
 ['Malachar','H011-003','Scorching Ray',2,false],
])test(`EQ116 Channel counts ${title} by its printed number of Attacks`,async()=>{
 const card={id,uid:'channel-group-'+id,name:title,cost,speed:'Action',category:'Attack'};
 const ranged=hero==='Malachar'||hero==='Veyra';
 const {a,b}=await room('E001',{owner:hero,enemy:{hp:40,max:40},setup(g,enemy){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=[hero,'Aldric'];g.activeHero=hero;
  g.heroRuntimeStates={[hero]:{x:0,y:0,hp:10,maxHp:10,actions:0,conditions:[],hand:[card],discard:[],deck:[]}};
  g.equipped[hero]={Weapon:'EQ116',Accessory:[]};
  g.tiles['0,0'].enemies=[];
  g.tiles[ranged?'1,0':'0,0'].enemies=[enemy,{...copy(enemy),enemyUid1074:'channel-group-second'}];
  g.tiles['2,0'].enemies=[{...copy(enemy),enemyUid1074:'channel-group-other-location'}];
 }});
 const read=async client=>(await client.canonical()).data.game;
 const before=await read(a),groupKey=ranged?'1,0':'0,0';
 const pay=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-cost,reason:'card-action-payment'});
 assert.equal(pay.type,'TURN_COMMAND_ACK',pay.data.reason);
 const targets=before.tiles[groupKey].enemies;
 const far=before.tiles['2,0'].enemies[0];
 const packet=(key,selected,boosts,game=before)=>{
  const trial=copy(game);
  const hits=selected.map((target,index)=>{
   const enemyId=target.roomEnemyId3301,enemy=W.find(trial,enemyId).en;
   const beforeState=copy(enemy.enemyState1074||{});
   const attack={attackerId:hero,attackerKind:'hero',isAttack:true,equipmentCard1061:id,eventId:`${key}-${index}`,
    ranged,melee:!ranged,damageType:'Physical',
    ...(boosts[index]?{channelAttack1061:{round:before.round,cardUid:card.uid,minimum:0,withoutBonus:5}}:{}),
   };
   const result=W.damageEnemy(trial,enemy,5+Number(boosts[index]),attack);
   return {enemyId,beforeState,incoming:5,afterDamage:result.damage,attack};
  });
  return {id:key,changes:[],enemyEvents1074:hits};
 };
 const fire=payload=>a.rpc('COMBAT_COMMAND','',payload);
 if(grouped){
  assert.match((await fire(packet('same-selected-target',[targets[0],targets[0]],[true,true]))).data.reason,/distinct selected Enemies/);
  assert.match((await fire(packet('different-location',[targets[0],far],[true,true]))).data.reason,/same printed Location/);
  assert.deepEqual((await read(b)).tiles[groupKey].enemies.map(enemy=>enemy.hp),[40,40]);
 }else{
  assert.match((await fire(packet('second-separate-attack',[targets[0],targets[1]],[true,true]))).data.reason,/paid Attack card/);
 }
 const exact=packet('auth-channel-'+id,targets,[true,grouped]);
 const ack=await fire(exact);
 assert.equal(ack.type,'COMBAT_COMMAND_ACK',ack.data.reason);
 const after=await read(b);
 assert.deepEqual(after.tiles[groupKey].enemies.map(enemy=>enemy.hp),[34,grouped?34:35]);
 assert.equal(after.heroRuntimeStates[hero].actions,before.heroRuntimeStates[hero].actions-cost);
 assert.deepEqual(after.enemyRules1074.receipts.channelAttack1061[hero],{
  round:before.round,eventId:exact.enemyEvents1074[0].attack.eventId,cardUid:card.uid,
  ...(grouped?{groupId:exact.id,bonus:1}:{}),
 });
 assert.equal((await fire(exact)).data.duplicate,true);
 assert.match((await fire(packet('different-attack-frame',[targets[1]],[true],after))).data.reason,/paid Attack card/);
});

test('H001-008 Hold the Line keeps its exact paid card and armor across authenticated rejoin',async()=>{
 const R=require('../public/battlefield-support-v1071.js'),hero='Aldric';
 const card={id:'H001-008',uid:'room-hold-line-paid',name:'Hold the Line',cost:1,speed:'Action'};
 const {a,b,name}=await room('E002',{owner:hero,peer:'Lyra',setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=[hero,'Lyra'];g.activeHero=hero;g.heroDeck=[card];
 }});
 const read=async client=>(await client.canonical()).data.game;
 const start=await read(a);
 const play=(client=a,id='Aldric-Hold-Line',cardUid=card.uid)=>client.rpc('MECHANICS_COMMAND',R.holdLineOp,{id,cardUid});
 assert.match((await play(b,'wrong-owner')).data.reason,/current Hero/);
 assert.match((await play(a,'wrong-card','another-copy')).data.reason,/not in Aldric’s hand/);
 const file=path.join(dir,name+'.json');
 fs.mkdirSync(file+'.tmp');
 try{assert.match((await play()).data.reason,/could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp')}
 assert.equal(R.holdLineArmor(await read(b),hero),0);
 const result=await play();assert.equal(result.type,'MECHANICS_COMMAND_ACK',result.data.reason);
 assert.deepEqual(result.data.result,{cardId:card.id,cost:1,armor:1});
 const after=await read(b),receipt=after.aldricHoldLine1061;
 assert.equal(receipt.cardUid,card.uid);
 assert.equal(after.actions,start.actions-1);
 assert.equal(after.heroHand.some(row=>row.uid===card.uid),false);
 assert.deepEqual(after.heroDiscard.filter(row=>row.uid===card.uid),[card]);
 assert.equal(R.holdLineArmor(after,hero),1);
 assert.equal((await play()).data.duplicate,true);
 const stale=(await a.canonical()).data;delete stale.game.aldricHoldLine1061;stale.game.holdLine=false;
 assert.equal((await patch(a,stale)).type,'STATE');
 assert.deepEqual((await read(b)).aldricHoldLine1061,receipt);
 const token=(await a.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(a.ws,'close');a.ws.close();await closed;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
 assert.deepEqual((await read(resumed)).aldricHoldLine1061,receipt);
 assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')).state.game.aldricHoldLine1061,receipt);
});

for(const [decline,lethal,voluntary] of [[true,false,false],[false,true,false],[false,false,true]])
test(`H001-008 settles ${voluntary?'Vanish':lethal?'a lethal strike before a push':'a declined Shield Bash push'} after room rejoin`,async()=>{
 const R=require('../public/battlefield-support-v1071.js'),hero='Aldric';
 const stance={id:'H001-008',uid:'paid-hold-line',name:'Hold the Line',cost:1,speed:'Action'};
 const shield={id:'H001-001',uid:'paid-shield-bash',name:'Shield Bash',cost:1,speed:'Action'};
 const hp=lethal?4:40,{a,b,name}=await room(voluntary?'E036':'E001',{owner:hero,peer:'Lyra',enemy:{hp,max:hp},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=[hero,'Lyra'];g.activeHero=hero;g.equipped.Aldric={Weapon:'EQ116',Accessory:[]};g.heroDeck=[stance,shield];
 }});
 const read=async client=>(await client.canonical()).data.game;
 const played=await a.rpc('MECHANICS_COMMAND',R.holdLineOp,{cardUid:stance.uid});
 assert.equal(played.type,'MECHANICS_COMMAND_ACK',played.data.reason);
 const pay=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'card-action-payment',combatPending33621:true});
 assert.equal(pay.type,'TURN_COMMAND_ACK',pay.data.reason);
 const before=await read(a),victim=one(before),enemyId=victim.roomEnemyId3301;
 const hit={attackerId:hero,attackerKind:'hero',isAttack:true,melee:true,damageType:'Physical',
  equipmentCard1061:shield.id,eventId:'before-hold-line-strike'};
 const trial=copy(before);
 const amount=W.damageEnemy(trial,one(trial),2,hit).damage;
 const events=[{enemyId,beforeState:copy(victim.enemyState1074||{}),incoming:2,afterDamage:amount,attack:hit}];
 if(!voluntary)events.push({kind:'forcedMove',enemyId,beforeState:copy(one(trial).enemyState1074||{}),fromKey:'0,0',toKey:'1,0',
  attackerId:hero,allowed:true,eventId:'paid-shield-bash-push'});
 const opened=await a.rpc('COMBAT_COMMAND','',{id:'hold-line-prepare-move',changes:[],enemyEvents1074:events});
 assert.equal(opened.type,'COMBAT_COMMAND_ACK',opened.data.reason);
 const waiting=await read(b),pending=W.pendingHoldLineDeparture(waiting,hero);
 assert.ok(pending,'departure must pause in the original Location');
 assert.equal(W.find(waiting,enemyId).key,'0,0');assert.equal(one(waiting).hp,hp-amount);
 assert.equal(waiting.actions,1);
 assert.match((await a.rpc('TURN_COMMAND','PASS')).data.reason,/Answer Hold the Line/);
 const token=(await a.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(a.ws,'close');a.ws.close();await closed;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
 assert.deepEqual(W.pendingHoldLineDeparture(await read(resumed),hero),pending);
 assert.match((await b.rpc('TURN_COMMAND','CLAIM_TURN')).data.reason,/Wait for Aldric/);
 assert.equal((await resumed.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const answer=(client=resumed,id='hold-line-answer',offerId=pending.id)=>client.rpc('MECHANICS_COMMAND',W.holdLineChoiceOp,{id,offerId,accept:!decline});
 assert.equal((await answer(b,'foreign-hold-line-answer')).type,'MECHANICS_COMMAND_REJECTED');
 assert.match((await answer(resumed,'incorrect-hold-line-answer','wrong')).data.reason,/no longer pending/);
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await answer()).data.reason,/could not be saved/)}
 finally{fs.rmdirSync(file+'.tmp')}
 assert.deepEqual(W.pendingHoldLineDeparture(await read(b),hero),pending);
 const ack=await answer();assert.equal(ack.type,'MECHANICS_COMMAND_ACK',ack.data.reason);
 const after=await read(b);
 assert.equal(after.actions,Number(decline));assert.equal(W.pendingHoldLineDeparture(after),null);
 assert.deepEqual(ack.data.result.holdLineDeparture,{id:pending.id,accepted:!decline,moved:!lethal});
 if(lethal)assert.equal(W.find(after,enemyId,false),null);
 else assert.equal(W.find(after,enemyId,false).key,pending.toKey);
 if(decline)assert.equal(after.enemyRules1074.receipts.channelAttack1061?.Aldric,undefined);
 else assert.deepEqual(after.enemyRules1074.receipts.channelAttack1061.Aldric,{round:after.round,eventId:pending.id,cardUid:stance.uid});
 assert.equal((await answer()).data.duplicate,true);
});

test('EQ116 Channel retains distinct Arc Lightning selections when a Bodyguard intercepts',async()=>{
 const hero='Malachar',card={id:'H011-007',uid:'channel-bodyguard-lightning',name:'Arc Lightning',cost:2,speed:'Action',category:'Attack'};
 const {a,b}=await room('E018',{owner:hero,enemy:{hp:40,max:40},setup(g,guard){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=[hero,'Aldric'];g.activeHero=hero;
  g.heroRuntimeStates={[hero]:{x:0,y:0,hp:10,maxHp:10,actions:0,conditions:[],hand:[card],discard:[],deck:[]}};
  g.equipped[hero]={Weapon:'EQ116',Accessory:[]};
  g.tiles['0,0'].enemies=[];
  g.tiles['1,0'].enemies=[guard,{...copy(C.get('E006')),enemyId:'E006',enemyUid1074:'channel-guarded-leader',hp:40,max:40,conditions:[],enemyState1074:{}}];
 }});
 const pay=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2,reason:'card-action-payment'});
 assert.equal(pay.type,'TURN_COMMAND_ACK',pay.data.reason);
 const trial=(await a.canonical()).data.game;
 const [guard,leader]=trial.tiles['1,0'].enemies;
 const payload={id:'ARC-LIGHTNING-BODYGUARD',changes:[],enemyEvents1074:[leader,guard].map((selected,index)=>{
  const beforeState=copy(guard.enemyState1074||{});
  const attack={attackerId:hero,attackerKind:'hero',isAttack:true,ranged:true,damageType:'Lightning',
   equipmentCard1061:card.id,eventId:'ARC-LIGHTNING-BODYGUARD-'+index,
   channelAttack1061:{round:trial.round,cardUid:card.uid,minimum:0,withoutBonus:5,
    ...(selected!==guard?{selectedEnemyId:selected.roomEnemyId3301}:{}),
   },
  };
  const result=W.damageEnemy(trial,guard,6,attack);
  return {enemyId:guard.roomEnemyId3301,beforeState,incoming:5,afterDamage:result.damage,attack};
 })};
 const resolved=await a.rpc('COMBAT_COMMAND','',payload);
 assert.equal(resolved.type,'COMBAT_COMMAND_ACK',resolved.data.reason);
 const final=(await b.canonical()).data.game;
 assert.deepEqual(final.tiles['1,0'].enemies.map(enemy=>enemy.hp),[28,40]);
 assert.equal(final.enemyRules1074.receipts.channelAttack1061[hero].eventId,payload.enemyEvents1074[0].attack.eventId);
});

test('EQ122 Static Focus settles only the first paid Lightning Hero Card across rejoin and rollback',async()=>{
 const owned={id:'H010-003',uid:'native-focus-shock-cartridge',name:'Shock Cartridge',category:'Attack',
  speed:'Action',cost:1,traits:'Engineering; Artificer',keywords:'Lightning; Shocked'};
 const secondCopy={...owned,uid:'native-focus-second-shock-cartridge'};
 const {a,b,name}=await room('E001',{owner:'Mira',enemy:{hp:20,max:20},setup(g,en){
  Object.assign(g.campaign,{currentQuest:'Q003',activeEvent:'WE001',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Mira','Aldric'];g.activeHero='Mira';
  g.heroRuntimeStates={Mira:{hp:10,maxHp:10,x:0,y:0,actions:0,conditions:[],deck:[],hand:[owned,secondCopy],discard:[]}};
  g.equipped.Mira={Weapon:'EQ122',Accessory:[]};
  const main=g.tiles['1,0'];g.tiles['0,0'].enemies=[];
  Object.assign(main,{id:'L007',name:'Abandoned Campsite',terrain:'Forest',revealed:true});
  main.enemies=[en,{...copy(en),name:'Second Raider',enemyUid1074:'sparks-card-second'}];
 }});
 const pay=async client=>{
  const paid=await client.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'card-action-payment'});
  assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
 };
 const fire=(client,game,uid,id)=>{
  const hit=damagePacket(game,3,{attackerId:'Mira',ranged:true,melee:false,damageType:'Lightning',
   equipmentCard1061:'H010-003',arcLightningCardUid1061:uid});
  return client.rpc('COMBAT_COMMAND','',{id,changes:hit.changes,enemyEvents1074:[hit.event]});
 };
 const health=game=>game.tiles['1,0'].enemies.map(enemy=>enemy.hp);
 await pay(a);
 const before=(await a.canonical()).data.game;
 assert.match((await fire(a,before,'wrong-physical-copy','FAKE-STORM-WAND-CARD')).data.reason,/actual Lightning Attack source/);
 const commit=()=>fire(a,before,owned.uid,'STORM-WAND-SHOCK-CARTRIDGE');
 const file=path.join(dir,name+'.json');
 fs.mkdirSync(file+'.tmp');
 try{
  assert.match((await commit()).data.reason,/Static Focus could not be saved/);
  const unchanged=(await b.canonical()).data.game;
  assert.deepEqual(health(unchanged),[20,20]);
  assert.equal(W.staticFocusUsed(unchanged,'Mira'),false);
 }finally{fs.rmdirSync(file+'.tmp')}
 const card=await commit();
 assert.equal(card.type,'COMBAT_COMMAND_ACK',card.data.reason);
 assert.equal((await commit()).data.duplicate,true);
 const canonical=(await b.canonical()).data.game;
 assert.deepEqual(health(canonical),[17,19]);
 assert.equal(W.staticFocusUsed(canonical,'Mira'),true);
 const token=(await a.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(a.ws,'close');a.ws.close();await ended;
 const owner=await connect(name,'Mira');
 await owner.wait(owner.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
 assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 await pay(owner);
 const resumed=(await owner.canonical()).data.game;
 assert.equal(W.staticFocusUsed(resumed,'Mira'),true);
 const again=await fire(owner,resumed,secondCopy.uid,'STORM-WAND-SECOND-LIGHTNING');
 assert.equal(again.type,'COMBAT_COMMAND_ACK',again.data.reason);
 assert.deepEqual(health((await b.canonical()).data.game),[14,19]);
});

test('EQ113 adds exactly one High Ground Weapon Bonus to Rowan’s server-resolved One Shot',async()=>{
 const Shot=require('../public/rowan-one-shot-1061.js');
 const sites=[
  {id:'L017',name:'Fallen Watchtower',terrain:'Ruins',traits:['Outdoor','Ruins']},
  {id:'L013',name:'Ancient Stone Bridge',terrain:'Bridge',traits:['Outdoor','Structure']},
 ];
 const damage=[];
 for(const site of sites){
  const card={id:'H005-007',uid:'watchtower-longbow-mark',name:'Predator’s Mark',cost:1,speed:'Normal'};
  const {a,b}=await room('E018',{owner:'Rowan',enemy:{hp:50,max:50},setup(g){
   Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
   g.partyHeroes=['Rowan','Aldric'];g.activeHero='Rowan';g.xp.Rowan=13500;g.levels.Rowan=16;
   g.heroRuntimeStates={Rowan:{hp:12,maxHp:12,x:0,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
   g.equipped.Rowan={Weapon:'EQ113',Accessory:[]};g.inventory.Rowan=[];
   const origin=g.tiles['0,0'],target=g.tiles['1,0'];
   Object.assign(origin,site);
   Object.assign(target,{id:'L007',name:'Abandoned Campsite',terrain:'Forest',revealed:true});
   target.enemies=origin.enemies.splice(0);
  }});
  const before=(await a.canonical()).data.game,enemy=one(before);
  const mark=await a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{cardId:card.id,cardUid:card.uid,enemyId:W.uid(before,enemy)});
  assert.equal(mark.type,'MECHANICS_COMMAND_ACK',mark.data.reason);
  const tracked=(await a.canonical()).data.game,plan=Shot.options(tracked,'Rowan',{turnHero:'Rowan'});
  assert.equal(plan.error,undefined,plan.error);
  assert.equal(plan.weapon.id,'EQ113');
  const reply=await a.rpc('MECHANICS_COMMAND','ROWAN_ONE_SHOT_1061',{
   id:'HIGH-GROUND-ONE-SHOT',weapon:plan.weapon,enemyId:plan.enemyId});
  assert.equal(reply.type,'MECHANICS_COMMAND_ACK',reply.data.reason);
  const shot=reply.data.result.shot;
  const after=(await b.canonical()).data.game;
  assert.equal(shot.weapon.id,'EQ113');
  assert.equal(shot.hpBefore-shot.hpAfter,shot.damage);
  assert.equal(one(after).hp,shot.hpAfter);
  assert.equal(after.heroRuntimeStates.Rowan.actions,before.heroRuntimeStates.Rowan.actions-1);
  damage.push(shot.damage);
 }
 assert.equal(damage[0],damage[1]+1);
});

test('Rowan’s marked One Shot uses the held Morningstar and credits the actual Undead defeat',async()=>{
 const Shot=require('../public/rowan-one-shot-1061.js');
 const card={id:'H005-007',uid:'rowan-crypt-mark',name:'Predator’s Mark',cost:1,speed:'Normal'};
 const {a,b}=await room('E040',{owner:'Rowan',enemy:{hp:1,encounterToken:'quarry-crypt'},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
  g.partyHeroes=['Rowan','Aldric'];g.activeHero='Rowan';g.xp.Rowan=13500;g.levels.Rowan=16;
  g.heroRuntimeStates={Rowan:{hp:4,maxHp:12,x:0,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped.Rowan={Weapon:'EQ024',Accessory:[]};g.inventory.Rowan=[];
 }});
 const before=(await a.canonical()).data.game,enemy=one(before);
 const mark=await a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{cardId:card.id,cardUid:card.uid,enemyId:W.uid(before,enemy)});
 assert.equal(mark.type,'MECHANICS_COMMAND_ACK',mark.data.reason);
 const tracked=(await a.canonical()).data.game,plan=Shot.options(tracked,'Rowan',{turnHero:'Rowan'});
 assert.equal(plan.error,undefined,plan.error);
 assert.equal(plan.weapon.id,'EQ024');
 const result=await a.rpc('MECHANICS_COMMAND','ROWAN_ONE_SHOT_1061',{weapon:plan.weapon,enemyId:plan.enemyId});
 assert.equal(result.type,'MECHANICS_COMMAND_ACK',result.data.reason);
 assert.deepEqual(result.data.result.divineResolve,[{hero:'Rowan',enemyId:enemy.roomEnemyId3301,amount:2}]);
 const after=(await b.canonical()).data.game;
 assert.equal(one(after),undefined);
 assert.equal(after.heroRuntimeStates.Rowan.hp,before.heroRuntimeStates.Rowan.hp+2);
 assert.equal(after.heroRuntimeStates.Rowan.actions,before.heroRuntimeStates.Rowan.actions-1);
 assert.equal(after.divineResolve1061.length,1);
});

for(const hero of ['Kael','Garruk'])test(`${hero} recovers with the Morningstar after the actual move-and-strike sequence`,async()=>{
 const card={id:'H012-007',uid:'garruk-crypt-rampage',name:'Rampage',cost:2,speed:'Normal'};
 const {a,b}=await room('E040',{owner:hero,enemy:{hp:1,encounterToken:'next-tile-crypt'},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
  g.partyHeroes=[hero,'Aldric'];g.activeHero=hero;
  if(hero==='Kael'){g.xp[hero]=13500;g.levels[hero]=16;}
  g.heroRuntimeStates={[hero]:{hp:4,maxHp:12,x:0,y:0,actions:0,conditions:[],deck:[],hand:hero==='Garruk'?[card]:[],discard:[]}};
  g.equipped[hero]={Weapon:'EQ024',Accessory:[]};g.inventory[hero]=[];
  g.tiles['1,0'].enemies=g.tiles['0,0'].enemies.splice(0);
 }});
 const before=(await a.canonical()).data.game;
 const enemyId=before.tiles['1,0'].enemies[0].roomEnemyId3301;
 let hit;
 if(hero==='Kael'){
  const move=await a.rpc('MECHANICS_COMMAND','KAEL_BEYOND_MOTION_1061',{choice:'move',tileKey:'1,0'});
  assert.equal(move.type,'MECHANICS_COMMAND_ACK',move.data.reason);
  const moved=(await a.canonical()).data.game,Beyond=require('../public/kael-beyond-motion-1061.js');
  const weapon=Beyond.options(moved,hero,{turnHero:hero}).weapon;
  hit=await a.rpc('MECHANICS_COMMAND','KAEL_BEYOND_MOTION_1061',{choice:'strike',targetId:enemyId,weapon});
 }else{
  const move=await a.rpc('MECHANICS_COMMAND','GARRUK_RAMPAGE_MOVE_1061',{tileKey:'1,0',cardUid:card.uid});
  assert.equal(move.type,'MECHANICS_COMMAND_ACK',move.data.reason);
  hit=await a.rpc('MECHANICS_COMMAND','GARRUK_RAMPAGE_STRIKE_1061',{moveId:move.data.result.rampage.id,enemyId});
 }
 assert.equal(hit.type,'MECHANICS_COMMAND_ACK',hit.data.reason);
 assert.deepEqual(hit.data.result.divineResolve,[{hero,enemyId,amount:2}]);
 const after=(await b.canonical()).data.game;
 assert.equal(one(after),undefined);
 assert.equal(after.heroRuntimeStates[hero].hp,before.heroRuntimeStates[hero].hp+2);
 assert.equal(after.heroRuntimeStates[hero].actions,before.heroRuntimeStates[hero].actions-(hero==='Garruk'?2:0));
 assert.equal(after.heroRuntimeStates[hero].x,1);
 assert.equal(after.divineResolve1061.length,1);
});

test('EQ116 Channel adds the printed bonus to Garruk’s paid primary Rampage Attack',async()=>{
 const hero='Garruk',weapon='EQ116',card={id:'H012-007',uid:'rampage-channel',name:'Rampage',cost:2,speed:'Normal'};
 const A=require('../public/enemy-hero-attack-v1074.js');
 for(const lethal of [false,true]){
  const {a,b}=await room('E001',{owner:hero,enemy:{hp:lethal?1:20,max:20},setup(g,enemy){
   Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
   g.partyHeroes=[hero,'Aldric'];g.activeHero=hero;
   g.heroRuntimeStates={[hero]:{hp:12,maxHp:12,x:0,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
   g.equipped[hero]={Weapon:weapon,Accessory:[]};g.inventory[hero]=[];
   g.tiles['0,0'].enemies=[];
   g.tiles['1,0'].enemies=[enemy,{...copy(enemy),hp:20,enemyUid1074:'remaining-rampage-raider'}];
  }});
  const read=async()=>(await b.canonical()).data.game;
  const before=await read(),move=await a.rpc('MECHANICS_COMMAND','GARRUK_RAMPAGE_MOVE_1061',{tileKey:'1,0',cardUid:card.uid});
  assert.equal(move.type,'MECHANICS_COMMAND_ACK',move.data.reason);
  const moved=await read(),moveId=move.data.result.rampage.id,[first,second]=moved.tiles['1,0'].enemies;
  const attack=enemy=>a.rpc('MECHANICS_COMMAND','GARRUK_RAMPAGE_STRIKE_1061',{moveId,enemyId:enemy.roomEnemyId3301});
  const ordinary=(game,enemy)=>A.preview(game,hero,{key:'1,0'}).attackValue-Number(enemy.armor||0);
  const result=await attack(first);
  assert.equal(result.type,'MECHANICS_COMMAND_ACK',result.data.reason);
  const after=await read(),unit=after.heroRuntimeStates[hero],receipt={round:moved.round,cardUid:card.uid,eventId:moveId+':primary'};
  assert.equal(unit.actions,before.heroRuntimeStates[hero].actions-2);
  assert.equal(unit.discard[0].uid,card.uid);
  assert.deepEqual(after.enemyRules1074.receipts.channelAttack1061[hero],receipt);
  assert.equal(result.data.result.rampage.attacks[0].damage,lethal?1:ordinary(moved,first)+3);
  if(lethal){
   const follow=await attack(second);
   assert.equal(follow.type,'MECHANICS_COMMAND_ACK',follow.data.reason);
   assert.equal(follow.data.result.rampage.attacks[1].damage,ordinary(after,second));
   assert.deepEqual((await read()).enemyRules1074.receipts.channelAttack1061[hero],receipt);
  }
 }
});

test('EQ114 Rampage closes its lethal second Attack before a third Attack or bonus choice in the room',async()=>{
 const hero='Garruk',card={id:'H012-007',uid:'warg-rampage-copy',name:'Rampage',cost:2,speed:'Normal'};
 const {a,b}=await room('E001',{owner:hero,enemy:{hp:4},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=[hero,'Aldric'];g.activeHero=hero;
  g.heroRuntimeStates={[hero]:{hp:12,maxHp:12,x:0,y:0,actions:0,conditions:[],deck:[],
   hand:[card,{...card,uid:'warg-unspent-rampage-copy'}],discard:[]}};
  g.equipped[hero]={Weapon:'EQ114',Accessory:[]};g.inventory[hero]=[];
  const goblin=C.get('E001');
  g.tiles['1,0'].enemies.push(...[['warg-rampage-kill',1],['warg-rampage-control',30]].map(([uid,hp])=>
   ({...copy(goblin),enemyId:'E001',enemyUid1074:uid,hp,max:30,conditions:[],enemyState1074:{}})));
 }});
 const paid=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'});
 assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
 const before=(await b.canonical()).data.game,enemyId=one(before).roomEnemyId3301;
 const first=await a.rpc('COMBAT_COMMAND','',{changes:[{enemyId,hpDelta:-4,remove:true}],enemyEvents1074:[{
  enemyId,incoming:4,afterDamage:4,beforeState:{},attack:{eventId:'warg-rampage-original',attackerId:hero,attackerKind:'hero',
   isAttack:true,weaponAttack:true,weaponId:'EQ114',ranged:true,melee:false,damageType:'Physical'},
 }]});
 assert.equal(first.type,'COMBAT_COMMAND_ACK',first.data.reason);
 const move=await a.rpc('MECHANICS_COMMAND','GARRUK_RAMPAGE_MOVE_1061',{tileKey:'1,0',cardUid:card.uid});
 assert.equal(move.type,'MECHANICS_COMMAND_ACK',move.data.reason);
 const moved=(await b.canonical()).data.game,[lastTarget,control]=moved.tiles['1,0'].enemies.map(enemy=>enemy.roomEnemyId3301);
 const moveId=move.data.result.rampage.id,second=await a.rpc('MECHANICS_COMMAND','GARRUK_RAMPAGE_STRIKE_1061',{moveId,enemyId:lastTarget});
 assert.equal(second.type,'MECHANICS_COMMAND_ACK',second.data.reason);
 assert.equal(second.data.result.rampage.stage,'finished');
 assert.equal(second.data.result.rampage.attacks.length,1);
 assert.equal(second.data.result.rampage.attacks[0].defeated,true);
 const settled=(await b.canonical()).data.game;
 assert.equal(W.find(settled,lastTarget),null);
 assert.equal(W.find(settled,control).en.hp,30);
 assert.deepEqual(settled.heroRuntimeStates[hero].hand.map(card=>card.uid),['warg-unspent-rampage-copy']);
 assert.equal(settled.heroRuntimeStates[hero].actions,before.heroRuntimeStates[hero].actions-2);
 assert.equal(settled.enemyRules1074.receipts.wargHunter1061[hero].attacks.length,2);
 const denied=await a.rpc('MECHANICS_COMMAND','GARRUK_RAMPAGE_STRIKE_1061',{moveId,enemyId:control});
 assert.equal(denied.type,'MECHANICS_COMMAND_REJECTED');
 assert.deepEqual((await b.canonical()).data.game,settled);
});

async function wargCardRoom(hero,card){
 const name='ENEMY1074-'+(++roomSerial),file=path.join(dir,name+'.json');
 const game=fixture('E001',{enemy:{hp:30,max:30},setup(g,enemy){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=[hero,'Lyra'];g.activeHero=hero;
  if(hero==='Aldric'){g.actions=6;g.heroHand=[card];}
  else g.heroRuntimeStates={[hero]:{hp:12,maxHp:12,x:0,y:0,actions:6,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped[hero]={Weapon:'EQ114',Accessory:[]};g.inventory[hero]=[];
  g.tiles['0,0'].enemies=[];
  g.tiles['1,0'].enemies=[enemy,...[1,2].map(i=>({...copy(enemy),enemyUid1074:'warg-card-target-'+i}))];
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:hero,
   actions:{[hero]:6,Lyra:0},passed:{},started:{[hero]:true,Lyra:false},startSeqByHero:{[hero]:1,Lyra:0},activationSeq:1,seq:1};
 }});
 fs.writeFileSync(file,JSON.stringify({room:name,state:{adventureStarted32723:true,game}}));
 const a=await connect(name,hero),b=await connect(name,'Lyra');
 for(const client of [a,b])await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const read=async (client=b)=>(await client.canonical()).data.game;
 const combat=async(enemyId,attack,weaponAttack33621,actor=a)=>{
  const target=W.find(await read(),enemyId).en;
  return actor.rpc('COMBAT_COMMAND','',{changes:[{enemyId,hpDelta:-3}],weaponAttack33621,enemyEvents1074:[{
   enemyId,incoming:3,afterDamage:3,beforeState:target.enemyState1074||{},attack:{attackerId:hero,attackerKind:'hero',isAttack:true,
    weaponAttack:true,eventId:'warg-special-'+(++eventSerial),damageType:'Physical',...attack},
  }]});
 };
 const ids=(await read()).tiles['1,0'].enemies.map(enemy=>enemy.roomEnemyId3301);
 const ordinary=async()=>{
  assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'})).type,'TURN_COMMAND_ACK');
  const reply=await combat(ids[0],{ranged:true,melee:false,weaponId:'EQ114'});
  assert.equal(reply.type,'COMBAT_COMMAND_ACK',reply.data.reason);
 };
 return {a,combat,file,ids,name,ordinary,read};
}

test('EQ116 Channel recognizes the physical Driving Assault card already paid and discarded on Move',async()=>{
 const hero='Aldric',card={id:'H001-005',uid:'channel-driving',name:'Driving Assault',cost:2,speed:'Action'};
 const {a,b}=await room('E001',{owner:hero,peer:'Lyra',enemy:{hp:20},setup(g,enemy){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.activeHero=hero;g.partyHeroes=[hero,'Lyra'];g.heroHand=[card];g.equipped[hero].Weapon='EQ116';
  g.tiles['0,0'].enemies=[];g.tiles['1,0'].enemies=[enemy];
 }});
 const read=async()=>(await b.canonical()).data.game,before=await read();
 const move=await a.rpc('MECHANICS_COMMAND','DRIVING_ASSAULT_MOVE_1061',{tileKey:'1,0',cardUid:card.uid});
 assert.equal(move.type,'MECHANICS_COMMAND_ACK',move.data.reason);
 const moved=await read(),enemy=one(moved),enemyId=enemy.roomEnemyId3301,eventId='channel-driving-attack';
 const moveId=move.data.result.drivingAssault.id;
 const hit=await a.rpc('COMBAT_COMMAND','',{id:eventId,changes:[{enemyId,hpDelta:-4}],enemyEvents1074:[{
  enemyId,incoming:3,afterDamage:4,beforeState:enemy.enemyState1074,attack:{attackerId:hero,attackerKind:'hero',isAttack:true,
   equipmentCard1061:card.id,eventId,ranged:false,melee:true,damageType:'Physical',drivingAssault1061:{moveId},
   channelAttack1061:{round:moved.round,cardUid:card.uid,minimum:1,withoutBonus:3}},
 }]});
 assert.equal(hit.type,'COMBAT_COMMAND_ACK',hit.data.reason);
 const after=await read();
 assert.equal(after.actions,before.actions-2);assert.equal(one(after).hp,16);assert.deepEqual(after.heroDiscard,[card]);
 assert.deepEqual(after.enemyRules1074.receipts.channelAttack1061[hero],{round:moved.round,cardUid:card.uid,eventId});
 const finish=await a.rpc('MECHANICS_COMMAND','DRIVING_ASSAULT_CHOICE_1061',{moveId,tileKey:null});
 assert.equal(finish.type,'MECHANICS_COMMAND_ACK',finish.data.reason);
 assert.equal((await read()).actions,after.actions);
});

test('H001-008 pauses the typed Driving Assault departure and spends the retained Hasted Action from the exact owner',async()=>{
 const R=require('../public/battlefield-support-v1071.js'),hero='Aldric';
 const stance={id:'H001-008',uid:'hold-line-for-driving',name:'Hold the Line',cost:1,speed:'Action'};
 const driving={id:'H001-005',uid:'driving-while-holding',name:'Driving Assault',cost:2,speed:'Action'};
 const {a,b,name}=await room('E001',{owner:hero,peer:'Lyra',enemy:{hp:25,max:25},setup(g,enemy){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.activeHero=hero;g.partyHeroes=[hero,'Lyra'];g.heroDeck=[stance,driving];
  g.conditions=['Hasted'];g.equipped.Aldric={Weapon:'EQ003',Accessory:[]};
  g.tiles['0,0'].enemies=[];g.tiles['1,0'].enemies=[enemy];
 }});
 const read=async client=>(await client.canonical()).data.game;
 assert.equal((await read(a)).actions,4);
 assert.equal((await a.rpc('MECHANICS_COMMAND',R.holdLineOp,{cardUid:stance.uid})).type,'MECHANICS_COMMAND_ACK');
 const move=await a.rpc('MECHANICS_COMMAND','DRIVING_ASSAULT_MOVE_1061',{tileKey:'1,0',cardUid:driving.uid});
 assert.equal(move.type,'MECHANICS_COMMAND_ACK',move.data.reason);
 const moved=await read(b),enemy=one(moved),enemyId=enemy.roomEnemyId3301,moveId=move.data.result.drivingAssault.id;
 const eventId='driving-hold-line-attack';
 const hit=await a.rpc('COMBAT_COMMAND','',{id:eventId,changes:[{enemyId,hpDelta:-3}],enemyEvents1074:[{
  enemyId,incoming:3,afterDamage:3,beforeState:enemy.enemyState1074,attack:{attackerId:hero,attackerKind:'hero',isAttack:true,
   equipmentCard1061:driving.id,eventId,ranged:false,melee:true,damageType:'Physical',drivingAssault1061:{moveId}},
 }]});
 assert.equal(hit.type,'COMBAT_COMMAND_ACK',hit.data.reason);
 const opened=await a.rpc('MECHANICS_COMMAND','DRIVING_ASSAULT_CHOICE_1061',{moveId,tileKey:'2,0'});
 assert.equal(opened.type,'MECHANICS_COMMAND_ACK',opened.data.reason);
 const waiting=await read(b),pending=W.pendingHoldLineDeparture(waiting);
 assert.deepEqual(waiting.heroDiscard.map(card=>card.uid),[stance.uid,driving.uid]);
 assert.equal(waiting.actions,1);assert.equal(W.find(waiting,enemyId).key,'1,0');assert.equal(one(waiting).hp,22);
 assert.equal(pending.move.ability,driving.id);
 assert.deepEqual({enemyId:pending.enemyId,from:pending.fromKey,to:pending.toKey},{enemyId,from:'1,0',to:'2,0'});
 const token=(await a.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(a.ws,'close');a.ws.close();await closed;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
 assert.equal((await resumed.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 assert.deepEqual(W.pendingHoldLineDeparture(await read(resumed)),pending);
 const accepted=await resumed.rpc('MECHANICS_COMMAND',W.holdLineChoiceOp,{offerId:pending.id,accept:true});
 assert.equal(accepted.type,'MECHANICS_COMMAND_ACK',accepted.data.reason);
 const after=await read(b);
 assert.deepEqual(accepted.data.result.holdLineDeparture,{id:pending.id,accepted:true,moved:true});
 assert.equal(after.actions,0);assert.equal(W.find(after,enemyId).key,'2,0');assert.ok(one(after).hp<22);
 assert.equal(W.pendingHoldLineDeparture(after),null);
});

for(const withStance of [false,true])test(`H001-006 leaves Aldric at the Enemy’s origin ${withStance?'after Hasted Hold the Line and rejoin':'after the ordinary paid push'}`,async()=>{
 const R=require('../public/battlefield-support-v1071.js'),hero='Aldric';
 const stance={id:'H001-008',uid:'hold-line-for-shield-charge',name:'Hold the Line',cost:1,speed:'Action'};
 const charge={id:'H001-006',uid:'charge-while-holding',name:'Shield Charge',cost:2,speed:'Action'};
 const {a,b,name}=await room('E001',{owner:hero,peer:'Lyra',enemy:{hp:25,max:25},setup(g,enemy){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.activeHero=hero;g.partyHeroes=[hero,'Lyra'];g.heroDeck=withStance?[stance,charge]:[charge];
  g.conditions=withStance?['Hasted']:[];g.equipped.Aldric={Weapon:'EQ116',Accessory:[]};
  g.tiles['0,0'].enemies=[];g.tiles['1,0'].enemies=[enemy];
 }});
 const read=async client=>(await client.canonical()).data.game;
 assert.equal((await read(a)).actions,withStance?4:3);
 if(withStance)assert.equal((await a.rpc('MECHANICS_COMMAND',R.holdLineOp,{cardUid:stance.uid})).type,'MECHANICS_COMMAND_ACK');
 const pay=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2,reason:`shield-charge-card:${charge.uid}`});
 assert.equal(pay.type,'TURN_COMMAND_ACK',pay.data.reason);
 const moved=await a.rpc('HERO_COMMAND','',{changes:[{hero,to:{x:1,y:0}}],enemyMoves1074:[{
  hero,fromKey:'0,0',toKey:'1,0',forced:false,surcharge:0,entryHpDelta:0,
 }]});
 assert.equal(moved.type,'HERO_COMMAND_ACK',moved.data.reason);
 const before=await read(b),enemy=one(before),enemyId=enemy.roomEnemyId3301,eventId='shield-charge-origin-primary';
 const hit=await a.rpc('COMBAT_COMMAND','',{id:eventId,changes:[{enemyId,hpDelta:-4}],enemyEvents1074:[{
  enemyId,incoming:3,afterDamage:4,beforeState:enemy.enemyState1074,attack:{attackerId:hero,attackerKind:'hero',isAttack:true,
   equipmentCard1061:charge.id,eventId,ranged:false,melee:true,damageType:'Physical',shieldChargeCardUid1061:charge.uid,
   channelAttack1061:{cardUid:charge.uid,round:before.round,minimum:1,withoutBonus:3}},
 }]});
 assert.equal(hit.type,'COMBAT_COMMAND_ACK',hit.data.reason);
 const struck=await read(b),push=cardUid=>a.rpc('COMBAT_COMMAND','',{changes:[],enemyEvents1074:[{
  kind:'forcedMove',enemyId,beforeState:one(struck).enemyState1074,fromKey:'1,0',toKey:'2,0',
  attackerId:hero,allowed:true,eventId:`shield-charge-push-${cardUid}`,shieldChargeCardUid1061:cardUid,
 }]});
 const rejected=await push(stance.uid);
 assert.equal(rejected.type,'COMBAT_COMMAND_REJECTED');assert.match(rejected.data.reason,/surviving Enemy damaged by its paid card/);
 const opened=await push(charge.uid);
 assert.equal(opened.type,'COMBAT_COMMAND_ACK',opened.data.reason);
 const pushed=await read(b),pending=W.pendingHoldLineDeparture(pushed);
 assert.deepEqual(pushed.heroDiscard.map(card=>card.uid),withStance?[stance.uid,charge.uid]:[charge.uid]);
 assert.equal(pushed.actions,1);assert.equal(pushed.hero.x,1);assert.equal(one(pushed).hp,21);
 const channel={round:before.round,cardUid:charge.uid,eventId};
 assert.deepEqual(pushed.enemyRules1074.receipts.channelAttack1061.Aldric,channel);
 if(!withStance){
  assert.equal(W.find(pushed,enemyId).key,'2,0');assert.equal(pending,null);
  return;
 }
 assert.equal(W.find(pushed,enemyId).key,'1,0');
 assert.deepEqual({from:pending.fromKey,to:pending.toKey,enemyId:pending.enemyId},{from:'1,0',to:'2,0',enemyId});
 const token=(await a.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(a.ws,'close');a.ws.close();await closed;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
 assert.equal((await resumed.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 assert.deepEqual(W.pendingHoldLineDeparture(await read(resumed)),pending);
 const args={id:'accepted-departure-on-shield-charge',offerId:pending.id,accept:true};
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await resumed.rpc('MECHANICS_COMMAND',W.holdLineChoiceOp,args)).data.reason,/could not be saved/)}
 finally{fs.rmdirSync(file+'.tmp')}
 const failed=await read(b);
 assert.equal(failed.hero.x,1);assert.deepEqual(W.pendingHoldLineDeparture(failed),pending);
 const settled=await resumed.rpc('MECHANICS_COMMAND',W.holdLineChoiceOp,args);
 assert.equal(settled.type,'MECHANICS_COMMAND_ACK',settled.data.reason);
 const final=await read(b);
 assert.equal(final.actions,0);assert.equal(W.find(final,enemyId).key,'2,0');assert.equal(final.hero.x,1);
 assert.ok(one(final).hp<21);assert.equal(W.pendingHoldLineDeparture(final),null);
 assert.deepEqual(final.enemyRules1074.receipts.channelAttack1061.Aldric,channel);
 assert.equal((await resumed.rpc('MECHANICS_COMMAND',W.holdLineChoiceOp,args)).data.duplicate,true);
});

test('EQ114 Driving Assault denies a capped paid Move and still offers the secondary Enemy move after a legal second Attack',async()=>{
 const card={id:'H001-005',uid:'warg-driving-owned',name:'Driving Assault',cost:2,speed:'Action'};
 for(const count of [2,1]){
  const {a,combat,ids,ordinary,read}=await wargCardRoom('Aldric',card);
  for(let i=0;i<count;i++)await ordinary();
  const before=await read(),move=await a.rpc('MECHANICS_COMMAND','DRIVING_ASSAULT_MOVE_1061',{tileKey:'1,0',cardUid:card.uid});
  if(count===2){
   assert.equal(move.type,'MECHANICS_COMMAND_REJECTED');
   assert.match(move.data.reason,/Slow Reload prevents a third Attack/);
   assert.deepEqual(await read(),before);
   continue;
  }
  assert.equal(move.type,'MECHANICS_COMMAND_ACK',move.data.reason);
  const moveId=move.data.result.drivingAssault.id,hit=await combat(ids[1],{melee:true,equipmentCard1061:card.id,drivingAssault1061:{moveId}});
  assert.equal(hit.type,'COMBAT_COMMAND_ACK',hit.data.reason);
  const attacked=await read();
  assert.equal(attacked.drivingAssault1061.stage,'enemyMove');
  assert.equal(attacked.actions,before.actions-2);
  assert.equal(attacked.enemyRules1074.receipts.wargHunter1061.Aldric.attacks.length,2);
  const done=await a.rpc('MECHANICS_COMMAND','DRIVING_ASSAULT_CHOICE_1061',{moveId,tileKey:'2,0'});
  assert.equal(done.type,'MECHANICS_COMMAND_ACK',done.data.reason);
  const final=await read();
  assert.equal(W.find(final,ids[1]).key,'2,0');
  assert.equal(final.actions,attacked.actions);
 }
});

test('EQ114 Perfect Finale shares one authenticated Attack across three authorized targets and preserves standalone Moves at the cap',async()=>{
 const hero='Lucien',Finale=require('../public/healing-summons-rules-33627.js');
 const card={id:'H015-020',uid:'warg-finale-owned',name:'Perfect Finale',cost:3,speed:'Action',category:'Signature'};
 for(const count of [1,2]){
  const {a,combat,file,ids,name,ordinary,read}=await wargCardRoom(hero,card);
  for(let i=0;i<count;i++)await ordinary();
  const before=await read(),finaleId=`WARG-FINALE-${count}`;
  const move=await a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{id:finaleId,cardId:card.id,cardUid:card.uid,tileKey:'1,0'});
  assert.equal(move.type,'MECHANICS_COMMAND_ACK',move.data.reason);
  const moved=await read();let owner=a;
  const strike=enemyId=>combat(enemyId,{melee:true,equipmentCard1061:card.id},
   {enemyId,perfectFinale1061:{finaleId,enemyId}},owner);
  assert.equal(moved.heroRuntimeStates[hero].actions,before.heroRuntimeStates[hero].actions-3);
  assert.equal(moved.heroRuntimeStates[hero].x,1);
  if(count===1){
   const first=await strike(ids[0]);
   assert.equal(first.type,'COMBAT_COMMAND_ACK',first.data.reason);
   const staged=await read();
   assert.deepEqual(Finale.perfectFinaleReceipt(staged,hero).attacked,ids.slice(0,1));
   const token=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
   const ended=once(a.ws,'close');a.ws.terminate();await ended;
   owner=await connect(name,hero);
   await owner.wait(owner.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
   assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   const resumed=await read(owner);
   assert.deepEqual(Finale.perfectFinaleReceipt(resumed,hero).attacked,ids.slice(0,1));
   assert.deepEqual(resumed.enemyRules1074.receipts.wargHunter1061[hero],staged.enemyRules1074.receipts.wargHunter1061[hero]);
   for(const id of ids.slice(1)){
    assert.ok(Finale.perfectFinaleTargets(await read(),hero).some(target=>target.id===id));
    const hit=await strike(id);
    assert.equal(hit.type,'COMBAT_COMMAND_ACK',hit.data.reason);
   }
   const attacked=await read();
   assert.deepEqual(Finale.perfectFinaleReceipt(attacked,hero).attacked,ids);
   assert.deepEqual(attacked.enemyRules1074.receipts.wargHunter1061[hero].attacks.slice(1),[Finale.perfectFinaleAttackFrame(finaleId)]);
   assert.deepEqual(ids.map(id=>W.find(attacked,id).en.hp),[24,27,27]);
   assert.equal((await strike(ids[0])).type,'COMBAT_COMMAND_REJECTED');
   assert.deepEqual(await read(),attacked);
   const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   for(const game of [saved,await read(owner)]){
    assert.deepEqual(Finale.perfectFinaleReceipt(game,hero).attacked,ids);
    assert.deepEqual(game.enemyRules1074.receipts.wargHunter1061[hero],attacked.enemyRules1074.receipts.wargHunter1061[hero]);
   }
  }else{
   assert.deepEqual(Finale.perfectFinaleTargets(moved,hero),[]);
   assert.equal((await strike(ids[0])).type,'COMBAT_COMMAND_REJECTED');
   assert.deepEqual(await read(),moved);
   const done=await a.rpc('MECHANICS_COMMAND','PERFECT_FINALE_CONTINUE_1061',{finaleId,tileKey:null});
   assert.equal(done.type,'MECHANICS_COMMAND_ACK',done.data.reason);
   assert.equal(Finale.perfectFinaleReceipt(await read(),hero),null);
  }
 }
});

test('Earthbreaker holds the last paid Attack, binds the owner to the legal Push, and resumes on rejoin',async()=>{
 const maul=require('../public/maul-of-the-mountain-1061.js');
 const {a,b,name}=await room('E025',{enemy:{hp:8},setup(g){g.equipped.Lyra.Weapon='EQ023';}});
 const attack={weaponAttack:true,maulAttack1061:{weapon:'EQ023'}};
 let state=(await a.canonical()).data;
 const payload=damagePacket(state.game,4,attack);
 const forged=await a.rpc('COMBAT_COMMAND','',{changes:payload.changes,enemyEvents1074:[payload.event]});
 assert.equal(forged.type,'COMBAT_COMMAND_REJECTED');
 assert.match(forged.data.reason,/paid or authorized/);
 assert.equal(one((await b.canonical()).data.game).hp,8);
 const prior=state.game.lyra.actions-1;
 if(prior>0)assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-prior,reason:'prior fixture spend'})).type,'TURN_COMMAND_ACK');
 const paid=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'maul-attack-payment'});
 assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
 const refusedPass=await a.rpc('TURN_COMMAND','PASS');
 assert.equal(refusedPass.type,'TURN_COMMAND_REJECTED');
 const result=await hit(a,4,attack);
 assert.equal(result.ack.type,'COMBAT_COMMAND_ACK',result.ack.data.reason);
 state=(await b.canonical()).data;
 const [offer]=maul.pending(state.game,'Lyra');assert.ok(offer);
 assert.equal(state.game.roomAuthority3300.turnHero,'Lyra');
 assert.equal(state.game.lyra.actions,0);
 assert.equal(one(state.game).hp,4);
 const choose={offerId:offer.id,destination:'1,0'};
 assert.equal((await b.rpc('MECHANICS_COMMAND','MAUL_PUSH_1061',choose)).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await a.rpc('MECHANICS_COMMAND','MAUL_PUSH_1061',{...choose,destination:'2,0'})).type,'MECHANICS_COMMAND_REJECTED');
 await patch(b,{...copy(state),game:{...copy(state.game),maulOfTheMountain1061:null}});
 a.ws.terminate();
 await pause(40);
 const resumed=await connect(name,'Lyra');
 await resumed.wait(resumed.send('JOIN',{}),message=>message.type==='ROOM_STATE');
 assert.deepEqual(maul.pending((await resumed.canonical()).data.game,'Lyra'),[offer]);
 const accepted=await resumed.rpc('MECHANICS_COMMAND','MAUL_PUSH_1061',{...choose,id:'earthbreaker-choice-1'});
 assert.equal(accepted.type,'MECHANICS_COMMAND_ACK',accepted.data.reason);
 assert.equal(accepted.data.result.moved,true);
 state=(await b.canonical()).data;
 assert.equal(state.game.tiles['0,0'].enemies.length,0);
 assert.equal(state.game.tiles['1,0'].enemies[0].hp,4);
 assert.deepEqual(maul.pending(state.game),[]);
 assert.equal(state.game.lyra.actions,0);
 assert.equal((await resumed.rpc('MECHANICS_COMMAND','MAUL_PUSH_1061',{...choose,id:'earthbreaker-choice-1'})).data.duplicate,true);
});

test('Heavy Impact is automatic only for genuine inability to Push in an authenticated room',async()=>{
 const maul=require('../public/maul-of-the-mountain-1061.js');
 const {a,b}=await room('E095',{enemy:{hp:8},setup(g){g.equipped.Lyra.Weapon='EQ023';}});
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'maul-attack-payment'})).type,'TURN_COMMAND_ACK');
 const result=await hit(a,3,{weaponAttack:true,maulAttack1061:{weapon:'EQ023'}});
 assert.equal(result.ack.type,'COMBAT_COMMAND_ACK',result.ack.data.reason);
 const g=(await b.canonical()).data.game;
 assert.equal(one(g).hp,4);
 assert.deepEqual(maul.pending(g),[]);
 assert.equal(g.tiles['0,0'].enemies.length,1);
});

test('A paid Maul Attack preserves the carried Dragonfire Ember and applies both separate one-damage effects once',async()=>{
 const {a,b}=await room('E095',{enemy:{hp:8},setup(g){
  g.equipped.Lyra.Weapon='EQ023';g.inventory.Lyra.push({id:'LT147',key:'loot:LT147',kind:'loot',qty:1});
 }});
 const attack={weaponAttack:true,maulAttack1061:{weapon:'EQ023'}};
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'maul-attack-payment'})).type,'TURN_COMMAND_ACK');
 const first=await hit(a,3,{...attack,dragonfireEmber1061:true});
 assert.equal(first.ack.type,'COMBAT_COMMAND_ACK',first.ack.data.reason);
 assert.equal(first.ack.data.applied[0].hpAfter,3);
 const after=(await b.canonical()).data.game;
 assert.deepEqual(after.inventory.Lyra,[{id:'LT147',key:'loot:LT147',kind:'loot',qty:1}]);
 assert.equal(after.dragonfireEmber1061.Lyra.eventId,first.eventId);
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'maul-attack-payment'})).type,'TURN_COMMAND_ACK');
 const next=await hit(a,1,attack);
 assert.equal(next.ack.type,'COMBAT_COMMAND_ACK',next.ack.data.reason);
 assert.equal(next.ack.data.applied[0].hpAfter,1);
 assert.deepEqual((await b.canonical()).data.game.dragonfireEmber1061,after.dragonfireEmber1061);
});

test('Heavy Crossbow Overwatch unloads on a prevented Enemy Phase Attack and persists on rejoin',async()=>{
 const Attack=require('../public/enemy-hero-attack-v1074.js');
 const hero='Rowan',card={id:'H005-017',uid:'heavy-crossbow-overwatch',name:'Overwatch',cost:1,speed:'Reaction',category:'Attack'};
 const {a,b,name}=await room('E031',{owner:'Aldric',peer:hero,setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Aldric',hero];g.activeHero='Aldric';g.tiles['2,0'].enemies=g.tiles['0,0'].enemies.splice(0);
  g.heroRuntimeStates={Rowan:{hp:8,maxHp:8,x:0,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped.Rowan={Weapon:'EQ054',Accessory:[]};g.inventory.Rowan=[];
  g.equippedInstances1061={Rowan:{Weapon:{id:'EQ054',kind:'equipment',key:'equipment:EQ054',qty:1,
   instanceId:'rowan-overwatch-copy',attachment:{id:'CR183'}}}};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const prior=(await a.canonical()).data,enemy=one(prior.game),sourceUid=enemy.roomEnemyId3301;
 const heavyCrossbowCopy=Attack.reloadableCrossbow(prior.game,hero,'EQ054').copy;
 const common={phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,sourceUid,targetId:hero,cardUid:card.uid,route:['2,0','1,0']};
 const request=(client,id,stage,other={})=>client.send('ENEMY_CHOICE_REQUEST1074',{...common,id,dragonfireOverwatchStage:stage,...other});
 const reply=(client,at,id)=>client.wait(at,m=>m.data?.id===id&&['ENEMY_CHOICE_RESULT1074','ENEMY_CHOICE_REJECTED1074'].includes(m.type));
 assert.equal((await reply(b,request(b,'OVERWATCH-WRONG-RESOLVER','offer'),'OVERWATCH-WRONG-RESOLVER')).type,'ENEMY_CHOICE_REJECTED1074');
 const offered=b.messages.length,choiceId='HEAVY-CROSSBOW-OVERWATCH-OFFER';
 request(a,choiceId,'offer');
 assert.equal((await b.wait(offered,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===choiceId)).data.hero,hero);
 const choice={id:choiceId,optionId:'overwatch'};
 assert.equal((await reply(a,a.send('ENEMY_CHOICE_RESPONSE1074',choice),choiceId)).type,'ENEMY_CHOICE_REJECTED1074');
 const accepted=a.messages.length;b.send('ENEMY_CHOICE_RESPONSE1074',choice);
 assert.equal((await reply(a,accepted,choiceId)).data.optionId,'overwatch');

 const state=copy(prior),game=state.game,rowan=game.heroRuntimeStates.Rowan;
 const target=game.tiles['2,0'].enemies.pop();game.tiles['1,0'].enemies.push(target);
 game.phase='World Phase';
 const attack={attackerId:hero,attackerKind:'hero',weaponId:'EQ054',isAttack:true,weaponAttack:false,ranged:true,
  damageType:'Physical',eventId:'HEAVY-CROSSBOW-OVERWATCH-ATTACK'};
 const beforeState=copy(target.enemyState1074||{}),played=W.damageEnemy(game,target,6,attack);
 assert.equal(played.damage,0);
 assert.equal(Attack.crossbowUnloaded(game,hero),true);
 const strike={enemyId:sourceUid,enemyHpBefore:enemy.hp,enemyHpAfter:target.hp,incoming:6,afterDamage:played.damage,
  beforeState,heroConditions:[],attack};
 const settleId='HEAVY-CROSSBOW-OVERWATCH-SETTLE';
 const settled=await reply(a,request(a,settleId,'settle',{strike}),settleId);
 assert.equal(settled.data.heavyCrossbowCopy,heavyCrossbowCopy,settled.data.reason);
 assert.equal(settled.data.dragonfire,undefined);
 rowan.discard.push(rowan.hand.shift());rowan.actions--;
 Object.assign(game,{round:2,phase:'Hero Phase'});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 delete game[Attack.explosiveCrossbowField];
 assert.match((await commit()).data.reason,/Heavy Crossbow load state/i);
 game[Attack.explosiveCrossbowField]={'EQ054:copy:incorrect-overwatch-copy':true};
 assert.match((await commit()).data.reason,/Heavy Crossbow load state/i);
 game[Attack.explosiveCrossbowField]={[heavyCrossbowCopy]:true};
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/Heavy Crossbow could not be saved/i);}
 finally{fs.rmdirSync(file+'.tmp');}
 const rolledBack=(await b.canonical()).data.game;
 assert.equal(Attack.crossbowUnloaded(rolledBack,hero),false);
 assert.equal(rolledBack.heroRuntimeStates.Rowan.hand[0].uid,card.uid);
 const done=await commit();assert.equal(done.type,'ROUND_RESOLVE_ACK',done.data.reason);
 const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(Attack.crossbowUnloaded(saved,hero),true);
 assert.equal(one(saved).hp,enemy.hp);
 assert.equal(saved.heroRuntimeStates.Rowan.discard[0].uid,card.uid);
 b.ws.terminate();
 const owner=await connect(name,hero);
 await owner.wait(owner.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const resumed=(await owner.canonical()).data.game;
 assert.equal(Attack.crossbowUnloaded(resumed,hero),true);
 assert.deepEqual(resumed[Attack.explosiveCrossbowField],saved[Attack.explosiveCrossbowField]);
});

for(const prevented of [false,true])test(`EQ058 Overwatch ${prevented?'exhausts on a prevented shot':'fires on the approved third connection'} and readies on Rowan’s next activation`,async()=>{
 const A=require('../public/enemy-hero-attack-v1074.js'),hero='Rowan';
 const card={id:'H005-017',uid:'arcane-ballista-overwatch',name:'Overwatch',cost:1,speed:'Reaction',category:'Attack'};
 const copyKey=prevented?'EQ058:copy:overwatch-physical-ballista':'EQ058';
 const {a,b,name}=await room(prevented?'E031':'E001',{owner:'Aldric',peer:hero,enemy:{hp:30,max:30,armor:8,conditions:['Barrier']},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Aldric',hero];g.activeHero='Aldric';
  g.heroRuntimeStates={Rowan:{hp:8,maxHp:8,x:0,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped.Rowan={Weapon:'EQ058',Accessory:[]};g.inventory.Rowan=[];
  if(prevented)g.equippedInstances1061={Rowan:{Weapon:{id:'EQ058',kind:'equipment',key:'equipment:EQ058',qty:1,
   instanceId:'overwatch-physical-ballista',attachment:{id:'CR183'}}}};
  g.tiles['2,0'].edges.E=1;
  g.tiles['3,0']={id:'L005',name:'Ancient Ruins',terrain:'Ruins',edges:{W:1,E:1},visited:true,revealResolved:true,enemies:[]};
  g.tiles['4,0']={id:'L001',name:'Far road',terrain:'Road',edges:{W:1},visited:true,revealResolved:true,enemies:g.tiles['0,0'].enemies.splice(0)};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,message=>message.type==='ROUND_RESOLVE')).data;
 const prior=(await a.canonical()).data,enemy=one(prior.game),sourceUid=enemy.roomEnemyId3301;
 const common={phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,sourceUid,targetId:hero,cardUid:card.uid,route:['4,0','3,0']};
 const request=(client,id,stage,extra={})=>client.send('ENEMY_CHOICE_REQUEST1074',{...common,id,dragonfireOverwatchStage:stage,...extra});
 const reply=(client,at,id)=>client.wait(at,message=>message.data?.id===id&&['ENEMY_CHOICE_RESULT1074','ENEMY_CHOICE_REJECTED1074'].includes(message.type));
 const wrongResolver='BALLISTA-OVERWATCH-WRONG-RESOLVER',wrongRoute='BALLISTA-OVERWATCH-WRONG-ROUTE';
 assert.equal((await reply(b,request(b,wrongResolver,'offer'),wrongResolver)).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await reply(a,request(a,wrongRoute,'offer',{route:['4,0','2,0']}),wrongRoute)).data.unavailable,true);
 const offered=b.messages.length,choiceId='BALLISTA-OVERWATCH-OFFER';
 request(a,choiceId,'offer');
 assert.equal((await b.wait(offered,message=>message.type==='ENEMY_CHOICE_OFFER1074'&&message.data.id===choiceId)).data.hero,hero);
 const choice={id:choiceId,optionId:'overwatch'};
 assert.equal((await reply(a,a.send('ENEMY_CHOICE_RESPONSE1074',choice),choiceId)).type,'ENEMY_CHOICE_REJECTED1074');
 const accepted=a.messages.length;b.send('ENEMY_CHOICE_RESPONSE1074',choice);
 assert.equal((await reply(a,accepted,choiceId)).data.optionId,'overwatch');

 const state=copy(prior),g=state.game,rowan=g.heroRuntimeStates.Rowan;
 const target=g.tiles['4,0'].enemies.pop();g.tiles['3,0'].enemies.push(target);
 g.phase='World Phase';
 const aim=A.arcaneBallistaOverwatch(g,hero,{tileKey:'3,0',card});
 assert.deepEqual(aim,{copy:copyKey,cardUid:card.uid});
 const attack={attackerId:hero,attackerKind:'hero',weaponId:'EQ058',isAttack:true,weaponAttack:true,ranged:true,damageType:'Force',
  eventId:'ARCANE-BALLISTA-OVERWATCH-ATTACK',arcaneBallista1061:aim};
 const beforeState=copy(target.enemyState1074||{}),played=W.damageEnemy(g,target,7,attack);
 assert.equal(played.damage,prevented?0:7);assert.deepEqual(target.conditions,['Barrier']);
 assert.equal(A.arcaneBallistaExhausted(g,hero),true);
 const strike={enemyId:sourceUid,enemyHpBefore:enemy.hp,enemyHpAfter:target.hp,incoming:7,afterDamage:played.damage,beforeState,heroConditions:[],attack};
 const settle=(id,strike)=>reply(a,request(a,id,'settle',{strike}),id);
 const otherCopy=copy(strike);otherCopy.attack.arcaneBallista1061.copy='EQ058:copy:another';
 assert.match((await settle('BALLISTA-OVERWATCH-WRONG-COPY',otherCopy)).data.reason,/approved physical card/);
 const settled=await settle('BALLISTA-OVERWATCH-SETTLE',strike);
 assert.equal(settled.data.arcaneBallistaCopy,copyKey,settled.data.reason);
 assert.equal(settled.data.afterHp,target.hp);
 assert.equal((await settle('BALLISTA-OVERWATCH-DUPLICATE',strike)).data.arcaneBallistaCopy,copyKey);
 assert.match((await settle('BALLISTA-OVERWATCH-DUPLICATE-CHANGED',otherCopy)).data.reason,/already settled/);
 rowan.discard.push(rowan.hand.shift());
 Object.assign(g,{round:2,phase:'Hero Phase',passedHeroes32521:{},activeHero:hero,turnHero:null});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),message=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(message.type));
 assert.match((await commit()).data.reason,/spend the saved general Action/);
 rowan.actions--;
 delete g[A.arcaneBallistaField];
 assert.match((await commit()).data.reason,/authorized Arcane Ballista exhaustion/);
 g[A.arcaneBallistaField]={[copyKey]:true};
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/Arcane Ballista Overwatch could not be saved/i)}finally{fs.rmdirSync(file+'.tmp')}
 const rolledBack=(await b.canonical()).data.game;
 assert.equal(A.arcaneBallistaExhausted(rolledBack,hero),false);
 assert.equal(rolledBack.heroRuntimeStates.Rowan.hand[0].uid,card.uid);
 const done=await commit();assert.equal(done.type,'ROUND_RESOLVE_ACK',done.data.reason);
 const combat=await a.wait(a.send('REQUEST_COMBAT_STATE',{}),message=>message.type==='COMBAT_STATE');
 assert.deepEqual(combat.data[A.arcaneBallistaField],{[copyKey]:true});
 const saved=(await b.canonical()).data.game;
 assert.equal(A.arcaneBallistaExhausted(saved,hero),true);
 assert.equal(one(saved).hp,enemy.hp-played.damage);
 assert.deepEqual(one(saved).conditions,['Barrier']);
 assert.equal(saved.heroRuntimeStates.Rowan.discard[0].uid,card.uid);
 const token=(await b.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(b.ws,'close');b.ws.terminate();await closed;
 const owner=await connect(name,hero);
 await owner.wait(owner.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
 assert.equal(A.arcaneBallistaExhausted((await owner.canonical()).data.game,hero),true);
 const nextTurn=await owner.rpc('TURN_COMMAND','CLAIM_TURN',{round:2});
 assert.equal(nextTurn.type,'TURN_COMMAND_ACK',nextTurn.data.reason);
 assert.equal(A.arcaneBallistaExhausted((await owner.canonical()).data.game,hero),false);
});

for(const gear of ['EQ116','EQ136'])test(gear==='EQ116'?'EQ116 Channel settles Rowan’s exact physical Overwatch without a Dragonfire Ember':
 'EQ136 Open Channel independently settles and saves Rowan’s exact paid Overwatch',async()=>{
 const robes=gear==='EQ136',hero='Rowan',card={id:'H005-017',uid:'channel-overwatch',name:'Overwatch',cost:1,speed:'Reaction',category:'Attack'};
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:hero,enemy:{hp:20,max:20},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q014',activeEvent:'WE005',questStatus:{Q014:'Available'}});
  g.partyHeroes=['Aldric',hero];g.activeHero='Aldric';g.tiles['2,0'].enemies=g.tiles['0,0'].enemies.splice(0);
  Object.assign(g.tiles['0,0'],{id:'L068',name:'Scholar’s Row',terrain:'Urban',traits:['Urban','Academic','Arcane']});
  g.heroRuntimeStates={[hero]:{hp:8,maxHp:8,x:0,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped[hero]={Weapon:robes?'EQ045':'EQ116',Armor:robes?'EQ136':null,Accessory:[]};g.inventory[hero]=[];
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const prior=(await a.canonical()).data,enemy=one(prior.game),sourceUid=enemy.roomEnemyId3301;
 const common={phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,sourceUid,targetId:hero,cardUid:card.uid,route:['2,0','1,0']};
 const request=(client,id,stage,other={})=>client.send('ENEMY_CHOICE_REQUEST1074',{...common,id,dragonfireOverwatchStage:stage,...other});
 const reply=(client,at,id)=>client.wait(at,m=>m.data?.id===id&&['ENEMY_CHOICE_RESULT1074','ENEMY_CHOICE_REJECTED1074'].includes(m.type));
 const offerAt=b.messages.length,choiceId='CHANNEL-OVERWATCH-OFFER';request(a,choiceId,'offer');
 assert.equal((await b.wait(offerAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===choiceId)).data.hero,hero);
 const choice={id:choiceId,optionId:'overwatch'};
 assert.equal((await reply(a,a.send('ENEMY_CHOICE_RESPONSE1074',choice),choiceId)).type,'ENEMY_CHOICE_REJECTED1074');
 const accepted=a.messages.length;b.send('ENEMY_CHOICE_RESPONSE1074',choice);
 assert.equal((await reply(a,accepted,choiceId)).data.optionId,'overwatch');
 const state=copy(prior),game=state.game,rowan=game.heroRuntimeStates[hero],round=game.round,eventId='channel-verified-overwatch';
 const proofField=robes?'openChannelOverwatch1061':'channelAttack1061',incoming=3,afterDamage=robes?4:5;
 const attack={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:false,ranged:true,damageType:'Physical',eventId,
  [proofField]:{cardUid:card.uid,round,minimum:0,withoutBonus:incoming}};
 const strike={enemyId:sourceUid,enemyHpBefore:20,enemyHpAfter:20-afterDamage,incoming,afterDamage,beforeState:{},heroConditions:[],attack};
 const settle=(id,strike)=>reply(a,request(a,id,'settle',{strike}),id);
 if(robes){
  const wrong=copy(strike);wrong.attack[proofField].cardUid='another-copy';
  assert.match((await settle('WRONG-OVERWATCH-OPEN-CHANNEL',wrong)).data.reason,/exact Overwatch card/);
 }
 const approved=await settle('CHANNEL-OVERWATCH-SETTLE',strike),receipt={round,eventId,...(robes?{}:{cardUid:card.uid})};
 assert.deepEqual(approved.data[proofField],{hero,scope:W.scope(game),receipt,...(robes?{weapon:gear}:{})});
 assert.equal(approved.data.dragonfire,undefined);
 assert.deepEqual((await settle('CHANNEL-OVERWATCH-RETRY',strike)).data[proofField],approved.data[proofField]);
 assert.equal((await settle('CHANNEL-OVERWATCH-FORGED',{...strike,incoming:1})).type,'ENEMY_CHOICE_REJECTED1074');
 rowan.discard.push(rowan.hand.shift());rowan.actions--;
 const target=game.tiles['2,0'].enemies.pop();game.tiles['1,0'].enemies.push(target);
 Object.assign(game,{round:round+1,phase:'Hero Phase'});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/approved Overwatch damage/);
 target.hp=20-afterDamage;
 const saved=await commit();assert.equal(saved.type,'ROUND_RESOLVE_ACK',saved.data.reason);
 const disk=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.deepEqual(robes?starterUsed(disk,hero,gear):disk.enemyRules1074.receipts.channelAttack1061[hero],receipt);
 assert.equal(disk.heroRuntimeStates[hero].discard[0].uid,card.uid);
 assert.equal(disk.tiles['1,0'].enemies[0].hp,20-afterDamage);
 if(robes){
  const token=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
  const ended=once(b.ws,'close');b.ws.terminate();await ended;
  const returning=await connect(name,hero);
  await returning.wait(returning.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
  assert.deepEqual(starterUsed((await returning.canonical()).data.game,hero,gear),receipt);
 }
});

test('Divine Resolve grants and persists one authenticated free Counter Strike recovery on an Undead kill',{timeout:20000},async()=>{
 const card={id:'H009-018',uid:'native-free-morningstar-counter',name:'Counter Strike',cost:0,speed:'Reaction'};
 const {a,b,name}=await room('E040',{owner:'Aldric',peer:'Kael',enemy:{hp:5,encounterToken:'crypt-reactive-recovery'},setup(g){
  g.partyHeroes=['Aldric','Kael'];g.activeHero='Aldric';
  Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
  g.heroRuntimeStates={Kael:{hp:4,maxHp:9,x:0,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped.Kael={Weapon:'EQ024',Armor:null,Accessory:[]};g.inventory.Kael=[];
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const jobAt=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(jobAt,m=>m.type==='ROUND_RESOLVE')).data;
 const prior=(await a.canonical()).data,enemy=one(prior.game),sourceUid=enemy.roomEnemyId3301;
 const common={phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,sourceUid,targetId:'Kael'};
 const hitId=`${W.phaseToken(prior.game)}:${enemy.enemyUid1074}:1/1`,choiceId='MORNINGSTAR-FREE-PHASE-COUNTER';
 const promptAt=b.messages.length;
 a.send('ENEMY_CHOICE_REQUEST1074',{...common,id:choiceId,postDamageCounter1061:{stage:'offer',cardUid:card.uid,hitId,
  hit:{heroHpBefore:4,heroHpAfter:4,heroKey:'0,0',enemyKey:'0,0',attackResolved:true}}});
 assert.equal((await b.wait(promptAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===choiceId)).data.hero,'Kael');
 const chargedAt=a.messages.length;
 b.send('ENEMY_CHOICE_RESPONSE1074',{id:choiceId,optionId:'counter'});
 await a.wait(chargedAt,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===choiceId);
 const strike={enemyId:sourceUid,enemyHpBefore:5,enemyHpAfter:0,incoming:3,afterDamage:5,beforeState:{},heroConditions:[],
  attack:{attackerId:'Kael',isAttack:true,weaponAttack:true,ranged:false,damageType:'Physical',eventId:'exact-morningstar-counter'}};
 const settle=(id,receipt)=>a.wait(a.send('ENEMY_CHOICE_REQUEST1074',{...common,id,
  postDamageCounter1061:{stage:'settle',cardUid:card.uid,hitId,strike:receipt}}),
  m=>m.data?.id===id&&['ENEMY_CHOICE_RESULT1074','ENEMY_CHOICE_REJECTED1074'].includes(m.type));
 const approved=await settle('MORNINGSTAR-REACTIVE-KILL',strike),reward=approved.data.divineResolve;
 assert.deepEqual(reward,{hero:'Kael',enemyId:sourceUid,heal:2,used:true,encounter:reward?.encounter});
 assert.ok(reward.encounter);
 assert.deepEqual((await settle('MORNINGSTAR-REACTIVE-SAME-STRIKE',strike)).data.divineResolve,reward);
 assert.equal((await settle('MORNINGSTAR-REACTIVE-FORGED-STRIKE',{...strike,afterDamage:7})).type,'ENEMY_CHOICE_REJECTED1074');

 const state=copy(prior),hero=state.game.heroRuntimeStates.Kael;
 hero.discard.push(hero.hand.splice(0)[0]);
 hero.hp+=reward.heal;
 Object.assign(state.game,{round:prior.game.round+1,phase:'Hero Phase',heroKills3259:{Kael:1,Aldric:0}});
 state.game.tiles['0,0'].enemies=[];
 const finish={token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:job.round,state};
 const missingAt=a.send('ROUND_RESOLVE_RESULT',finish);
 assert.match((await a.wait(missingAt,m=>m.type==='ROUND_RESOLVE_REJECTED')).data.reason,/Divine Resolve from Counter Strike/);
 state.game.divineResolve1061=[reward.encounter];
 const ack=await a.wait(a.send('ROUND_RESOLVE_RESULT',finish),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.equal(ack.type,'ROUND_RESOLVE_ACK',ack.data.reason);
 const disk=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.deepEqual(disk.divineResolve1061,[reward.encounter]);
 assert.equal(disk.heroRuntimeStates.Kael.hp,6);
 assert.equal(disk.heroRuntimeStates.Kael.discard[0].uid,card.uid);
});

test('EQ058 paid Riposte commits one Action, the exact card, and Lucien’s local Force attack',async()=>{
 const A=require('../public/enemy-hero-attack-v1074.js'),hero='Lucien',card={id:'H015-005',uid:'paid-ballista-riposte',name:'Riposte',cost:1,speed:'Reaction'};
 const copyKey='EQ058:copy:paid-riposte-ballista',barrier={name:'Barrier',remaining:2};
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:hero,enemy:{hp:30,max:30,armor:18,conditions:[barrier]},setup(g){
  g.partyHeroes=['Aldric',hero];g.activeHero='Aldric';g.hero={x:2,y:0};
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.heroRuntimeStates={[hero]:{hp:9,maxHp:9,x:0,y:0,actions:1,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped[hero]={Weapon:'EQ058',Accessory:[]};g.inventory[hero]=[];
  g.equippedInstances1061={[hero]:{Weapon:{id:'EQ058',kind:'equipment',key:'equipment:EQ058',qty:1,
   instanceId:'paid-riposte-ballista',attachment:{id:'CR183'}}}};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const jobAt=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(jobAt,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,enemy=one(game),enemyId=enemy.roomEnemyId3301;
 const command={phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,sourceUid:enemyId,targetId:hero};
 const hitId=`${W.phaseToken(game)}:${enemy.enemyUid1074}:1/1`,choiceId='PAID-BALLISTA-RIPOSTE';
 const ownerAt=b.messages.length,hit={heroHpBefore:9,heroHpAfter:9,heroKey:'0,0',enemyKey:'0,0',attackResolved:true};
 const request=(id,witness)=>a.send('ENEMY_CHOICE_REQUEST1074',{...command,id,
  postDamageCounter1061:{stage:'offer',cardUid:card.uid,hitId,hit:witness}});
 const inactive='PAID-RIPOSTE-NONZERO';
 assert.equal((await a.wait(request(inactive,{...hit,heroHpAfter:8}),m=>m.data?.id===inactive)).data.optionId,'decline');
 a.send('ENEMY_CHOICE_REQUEST1074',{...command,id:choiceId,postDamageCounter1061:{stage:'offer',cardUid:card.uid,hitId,hit}});
 assert.equal((await b.wait(ownerAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===choiceId)).data.hero,hero);
 const answer={id:choiceId,optionId:'counter'};
 assert.equal((await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',answer),m=>m.type==='ENEMY_CHOICE_REJECTED1074')).data.id,choiceId);
 const accepted=a.messages.length;b.send('ENEMY_CHOICE_RESPONSE1074',answer);
 assert.equal((await a.wait(accepted,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===choiceId)).data.optionId,'counter');
 const incoming=A.resolve(copy(game),hero,{key:'0,0'},{primaryWeaponOnly:true,enemy}).attackValue;
 const attack={attackerId:hero,isAttack:true,weaponAttack:true,ranged:false,damageType:'Force',weaponId:'EQ058',
  eventId:'PAID-RIPOSTE-FORCE',arcaneBallista1061:{copy:copyKey,cardUid:card.uid}};
 const strike={enemyId,sourceEnemyId:enemyId,enemyHpBefore:30,enemyHpAfter:30-incoming,incoming,afterDamage:incoming,beforeState:{},
  heroConditions:[],enemyConditions:[barrier],payment:{cardUid:card.uid,before:3,after:2,attackOnly:0,discarded:true},attack};
 const settle=(id,proof)=>a.wait(a.send('ENEMY_CHOICE_REQUEST1074',{...command,id,
  postDamageCounter1061:{stage:'settle',cardUid:card.uid,hitId,strike:proof}}),m=>m.data?.id===id);
 assert.equal((await settle('PAID-RIPOSTE-MISSING-STRIKE',null)).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await settle('PAID-RIPOSTE-PHYSICAL',{...strike,attack:{...attack,damageType:'Physical'}})).type,'ENEMY_CHOICE_REJECTED1074');
 assert.match((await settle('PAID-RIPOSTE-FREE',{...strike,payment:{...strike.payment,after:3}})).data.reason,/one saved general Action/);
 const fire=await settle('PAID-RIPOSTE-EXACT',strike);
 assert.equal(fire.data.arcaneBallistaCopy,copyKey,fire.data.reason);
 assert.equal(fire.data.damage,strike.afterDamage);
 assert.equal((await settle('PAID-RIPOSTE-SAME',strike)).data.arcaneBallistaCopy,copyKey);
 assert.equal((await settle('PAID-RIPOSTE-CHANGED',{...strike,afterDamage:1})).type,'ENEMY_CHOICE_REJECTED1074');
 const unit=S.body(game,hero);unit.actions=0;
 Object.assign(game,{round:2,phase:'Hero Phase',turnHero:null,passedHeroes32521:{}});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/discard the approved counterattack Reaction/);
 unit.discard.push(unit.hand.shift());
 assert.match((await commit()).data.reason,/include the approved Basic Attack/);
 enemy.hp=strike.enemyHpAfter;
 assert.match((await commit()).data.reason,/authorized Arcane Ballista exhaustion/);
 game[A.arcaneBallistaField]={[copyKey]:true};
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/Arcane Ballista Riposte could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 const restored=(await b.canonical()).data.game;
 assert.equal(S.body(restored,hero).hand[0].uid,card.uid);
 assert.equal(one(restored).hp,30);
 assert.equal(A.arcaneBallistaExhausted(restored,hero),false);
 const saved=await commit();assert.equal(saved.type,'ROUND_RESOLVE_ACK',saved.data.reason);
 const token=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
 for(const persisted of [JSON.parse(fs.readFileSync(file,'utf8')).state.game,(await resumed.canonical()).data.game]){
  assert.equal(S.body(persisted,hero).discard[0].uid,card.uid);
  assert.deepEqual(one(persisted).conditions,[barrier]);
  assert.equal(one(persisted).hp,strike.enemyHpAfter);
  assert.equal(A.arcaneBallistaExhausted(persisted,hero),true);
 }
});

test('An owned Bloodletter Axe Counter Strike commits only the verified lasting Bleeding and survives room rejoin',async()=>{
 const hero='Kael',card={id:'H009-018',uid:'bloodletter-counter-card',name:'Counter Strike',cost:0,speed:'Reaction'};
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:hero,enemy:{hp:6},setup(g){
  g.partyHeroes=['Aldric',hero];g.activeHero='Aldric';
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.heroRuntimeStates={[hero]:{hp:9,maxHp:9,x:0,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped[hero]={Weapon:'EQ019',Accessory:[]};g.inventory[hero]=[];
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const jobAt=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(jobAt,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,enemy=one(game),enemyId=enemy.roomEnemyId3301;
 const command={phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,sourceUid:enemyId,targetId:hero};
 const hitId=`${W.phaseToken(game)}:${enemy.enemyUid1074}:1/1`,choiceId='BLOODLETTER-PHASE-COUNTER';
 const ownerAt=b.messages.length;
 a.send('ENEMY_CHOICE_REQUEST1074',{...command,id:choiceId,postDamageCounter1061:{stage:'offer',cardUid:card.uid,hitId,
  hit:{heroHpBefore:9,heroHpAfter:9,heroKey:'0,0',enemyKey:'0,0',attackResolved:true}}});
 assert.equal((await b.wait(ownerAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===choiceId)).data.hero,hero);
 const answer={id:choiceId,optionId:'counter'};
 assert.equal((await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',answer),m=>m.type==='ENEMY_CHOICE_REJECTED1074')).data.id,choiceId);
 const accepted=a.messages.length;b.send('ENEMY_CHOICE_RESPONSE1074',answer);
 await a.wait(accepted,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===choiceId);
 const strike={enemyId,enemyHpBefore:6,enemyHpAfter:3,incoming:3,afterDamage:3,beforeState:{},heroConditions:[],enemyConditions:[],
  attack:{attackerId:hero,isAttack:true,weaponAttack:false,ranged:false,damageType:'Physical',eventId:'bloodletter-owner-counter'}};
 const settle=(id,receipt)=>a.wait(a.send('ENEMY_CHOICE_REQUEST1074',{...command,id,
  postDamageCounter1061:{stage:'settle',cardUid:card.uid,hitId,strike:receipt}}),m=>m.data?.id===id);
 assert.equal((await settle('NO-COUNTER-WITNESS',null)).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await settle('EXTRA-COUNTER-ROLL',{...strike,deepWoundsRolls1061:{sanctified:2}})).type,'ENEMY_CHOICE_REJECTED1074');
 const proof=(await settle('TRUE-COUNTER',strike)).data.deepWounds;
 assert.deepEqual(proof,{enemyId,applied:true,wardSpent:false});
 assert.deepEqual((await settle('SAME-COUNTER',strike)).data.deepWounds,proof);
 const unit=game.heroRuntimeStates[hero];
 unit.discard.push(unit.hand.shift());enemy.hp=3;
 Object.assign(game,{round:2,phase:'Hero Phase'});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/approved Bloodletter Axe effects/);
 enemy.conditions.push('Bleeding');S.recordApplication(enemy,'Bleeding',{round:1});
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/Bloodletter Axe could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 assert.equal(one((await b.canonical()).data.game).hp,6);
 const saved=await commit();assert.equal(saved.type,'ROUND_RESOLVE_ACK',saved.data.reason);
 assert.equal(one(JSON.parse(fs.readFileSync(file,'utf8')).state.game).statusDurations33628.Bleeding.duration,'Until removed.');
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 const joined=(await resumed.canonical()).data.game;
 assert.deepEqual(one(joined).conditions,['Bleeding']);assert.equal(one(joined).hp,3);
 assert.equal(joined.heroRuntimeStates[hero].discard[0].uid,card.uid);
});

for(const [hero,id,label,cost,heroHpAfter] of [
 ['Kael','H009-018','Counter Strike',0,9],['Garruk','H012-018','Blood for Blood',1,7],['Lucien','H015-005','Riposte',1,9],
])test(`EQ116 Channel settles the exact ${label} through Enemy Phase and rejoin`,async()=>{
 const card={id,uid:'channel-reaction-'+id,name:label,cost,speed:'Reaction'},arcane=hero!=='Kael';
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:hero,enemy:{hp:20,max:20},setup(g){
  g.partyHeroes=['Aldric',hero];g.activeHero='Aldric';
  Object.assign(g.campaign,{currentQuest:arcane?'Q014':'Q003',activeEvent:arcane?'WE005':'WE001',questStatus:{[arcane?'Q014':'Q003']:'Available'}});
  g.heroRuntimeStates={[hero]:{hp:9,maxHp:9,x:0,y:0,actions:cost,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped[hero]={Weapon:'EQ116',Armor:null,Accessory:[]};g.inventory[hero]=[];
  if(arcane)Object.assign(g.tiles['0,0'],{id:'L068',name:'Scholar’s Row',terrain:'Urban',traits:['Urban','Academic','Arcane']});
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const jobAt=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(jobAt,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,enemy=one(game),enemyId=enemy.roomEnemyId3301;
 const command={phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,sourceUid:enemyId,targetId:hero};
 const hitId=`${W.phaseToken(game)}:${enemy.enemyUid1074}:1/1`,choiceId='CHANNEL-REACTION-OFFER';
 const ownerAt=b.messages.length;
 a.send('ENEMY_CHOICE_REQUEST1074',{...command,id:choiceId,postDamageCounter1061:{stage:'offer',cardUid:card.uid,hitId,
  hit:{heroHpBefore:9,heroHpAfter,heroKey:'0,0',enemyKey:'0,0',attackResolved:true}}});
 assert.equal((await b.wait(ownerAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===choiceId)).data.hero,hero);
 const choice={id:choiceId,optionId:'counter'};
 assert.equal((await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',choice),m=>m.type==='ENEMY_CHOICE_REJECTED1074')).data.id,choiceId);
 const accepted=a.messages.length;b.send('ENEMY_CHOICE_RESPONSE1074',choice);
 await a.wait(accepted,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===choiceId);
 const incoming=3,round=game.round,afterDamage=incoming+(arcane?2:1),eventId='channel-approved-reaction';
 const strike={enemyId,enemyHpBefore:20,enemyHpAfter:20-afterDamage,incoming,afterDamage,
  beforeState:{},heroConditions:[],enemyConditions:[],attack:{attackerId:hero,isAttack:true,weaponAttack:false,
   ranged:false,damageType:'Physical',eventId,channelAttack1061:{round,cardUid:card.uid,minimum:0,withoutBonus:incoming}}};
 const settle=(id,receipt)=>a.wait(a.send('ENEMY_CHOICE_REQUEST1074',{...command,id,
  postDamageCounter1061:{stage:'settle',cardUid:card.uid,hitId,strike:receipt}}),m=>m.data?.id===id);
 assert.equal((await settle('NO-CHANNEL-STRIKE',null)).type,'ENEMY_CHOICE_REJECTED1074');
 const forged=copy(strike);forged.attack.channelAttack1061.cardUid='another-card';
 assert.equal((await settle('WRONG-CHANNEL-CARD',forged)).type,'ENEMY_CHOICE_REJECTED1074');
 const proved=await settle('APPROVED-CHANNEL-STRIKE',strike),receipt={round,cardUid:card.uid,eventId};
 assert.deepEqual(proved.data.channelAttack1061,{hero,scope:W.scope(game),receipt});
 assert.deepEqual((await settle('REPLAY-CHANNEL-STRIKE',strike)).data.channelAttack1061,proved.data.channelAttack1061);
 const counterHero=game.heroRuntimeStates[hero];counterHero.discard.push(counterHero.hand.shift());counterHero.hp=heroHpAfter;
 Object.assign(game,{round:round+1,phase:'Hero Phase'});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/include the approved Basic Attack/);
 enemy.hp=strike.enemyHpAfter;
 game.enemyRules1074.receipts.channelAttack1061={[hero]:{round,cardUid:'forged-marker',eventId:'forged-marker'}};
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/Channel could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp')}
 assert.equal(one((await b.canonical()).data.game).hp,20);
 const saved=await commit();assert.equal(saved.type,'ROUND_RESOLVE_ACK',saved.data.reason);
 const disk=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.deepEqual(disk.enemyRules1074.receipts.channelAttack1061[hero],receipt);
 assert.equal(one(disk).hp,strike.enemyHpAfter);
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 const joined=(await resumed.canonical()).data.game;
 assert.equal(joined.heroRuntimeStates[hero].discard[0].uid,card.uid);
 assert.deepEqual(joined.enemyRules1074.receipts.channelAttack1061[hero],receipt);
});

for(const [hero,cardId,reaction,cost,heroHpAfter] of [
 ['Lucien','H015-005','Riposte',1,9],['Kael','H009-018','Counter Strike',0,9],['Garruk','H012-018','Blood for Blood',1,7],
])for(const weapon of ['EQ133','EQ134'])test(`${weapon} authenticates ${hero}’s ${reaction} and starter receipt in Enemy Phase`,async()=>{
 const card={id:cardId,uid:'starter-counter-'+weapon,name:reaction,cost,speed:'Reaction'};
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:hero,enemy:{hp:20,max:20},setup(g){
  g.partyHeroes=['Aldric',hero];g.activeHero='Aldric';g.hero.x=1;
  g.heroRuntimeStates={[hero]:{hp:9,maxHp:9,x:0,y:0,actions:cost,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped[hero]={Weapon:weapon,Armor:'EQ138',Accessory:['EQ143']};g.inventory[hero]=[];
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const jobAt=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(jobAt,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,enemy=one(game),enemyId=enemy.roomEnemyId3301;
 const command={phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,sourceUid:enemyId,targetId:hero};
 const hitId=`${W.phaseToken(game)}:${enemy.enemyUid1074}:1/1`,choiceId='STARTER-RIPOSTE-OFFER';
 const ownerAt=b.messages.length;
 a.send('ENEMY_CHOICE_REQUEST1074',{...command,id:choiceId,postDamageCounter1061:{stage:'offer',cardUid:card.uid,hitId,
  hit:{heroHpBefore:9,heroHpAfter,heroKey:'0,0',enemyKey:'0,0',attackResolved:true}}});
 assert.equal((await b.wait(ownerAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===choiceId)).data.hero,hero);
 const choice={id:choiceId,optionId:'counter'};
 assert.equal((await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',choice),m=>m.type==='ENEMY_CHOICE_REJECTED1074')).data.id,choiceId);
 const accepted=a.messages.length;b.send('ENEMY_CHOICE_RESPONSE1074',choice);
 await a.wait(accepted,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===choiceId);
 const round=game.round,eventId='starter-riposte-exact-'+weapon,receipt={round,eventId};
 const incoming=4,afterDamage=5;
 const strike={enemyId,enemyHpBefore:20,enemyHpAfter:20-afterDamage,incoming,afterDamage,
  beforeState:{},heroConditions:[],enemyConditions:[],attack:{attackerId:hero,isAttack:true,weaponAttack:false,
   ranged:false,damageType:'Physical',eventId,starterRiposte1061:{weapon,round,cardUid:card.uid,minimum:0,withoutBonus:incoming}}};
 const settle=(id,strike)=>a.wait(a.send('ENEMY_CHOICE_REQUEST1074',{...command,id,
  postDamageCounter1061:{stage:'settle',cardUid:card.uid,hitId,strike}}),m=>m.data?.id===id);
 assert.equal((await settle('NO-STARTER-RIPOSTE',null)).type,'ENEMY_CHOICE_REJECTED1074');
 const forged=copy(strike);forged.attack.starterRiposte1061.cardUid='other-card';
 assert.equal((await settle('WRONG-STARTER-RIPOSTE-CARD',forged)).type,'ENEMY_CHOICE_REJECTED1074');
 const proved=await settle('EXACT-STARTER-RIPOSTE',strike);
 assert.deepEqual(proved.data.starterRiposte1061,{hero,scope:W.scope(game),weapon,receipt});
 assert.deepEqual((await settle('REPLAY-STARTER-RIPOSTE',strike)).data.starterRiposte1061,proved.data.starterRiposte1061);
 const actor=game.heroRuntimeStates[hero];actor.discard.push(actor.hand.shift());actor.actions-=cost;actor.hp=heroHpAfter;
 Object.assign(game,{round:round+1,phase:'Hero Phase'});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/include the approved Basic Attack/);
 enemy.hp=strike.enemyHpAfter;
 game.enemyRules1074.receipts.starterAttackBonuses1061={[hero]:{[weapon]:{round,eventId:'forged-serial'}}};
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,new RegExp(reaction+' could not be saved'));}
 finally{fs.rmdirSync(file+'.tmp')}
 assert.equal(one((await b.canonical()).data.game).hp,20);
 const saved=await commit();assert.equal(saved.type,'ROUND_RESOLVE_ACK',saved.data.reason);
 const disk=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.deepEqual(starterUsed(disk,hero,weapon),receipt);
 assert.equal(starterUsed(disk,hero,'EQ143'),undefined);
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 const joined=(await resumed.canonical()).data.game;
 assert.equal(joined.heroRuntimeStates[hero].discard[0].uid,card.uid);
 assert.equal(one(joined).hp,15);
 assert.deepEqual(starterUsed(joined,hero,weapon),receipt);
});

test('A Heavy Crossbow Counter Strike saves its exact copy unloaded only through the approved Enemy Phase',async()=>{
 const Attack=require('../public/enemy-hero-attack-v1074.js');
 const hero='Kael',card={id:'H009-018',uid:'heavy-crossbow-counter-card',name:'Counter Strike',cost:0,speed:'Reaction'};
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:hero,enemy:{hp:6},setup(g){
  g.partyHeroes=['Aldric',hero];g.activeHero='Aldric';
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.heroRuntimeStates={[hero]:{hp:9,maxHp:9,x:0,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped[hero]={Weapon:'EQ054',Accessory:[]};g.inventory[hero]=[];
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const jobAt=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(jobAt,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,enemy=one(game),enemyId=enemy.roomEnemyId3301;
 const command={phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,sourceUid:enemyId,targetId:hero};
 const hitId=`${W.phaseToken(game)}:${enemy.enemyUid1074}:1/1`,choiceId='HEAVY-CROSSBOW-PHASE-COUNTER';
 const ownerAt=b.messages.length;
 a.send('ENEMY_CHOICE_REQUEST1074',{...command,id:choiceId,postDamageCounter1061:{stage:'offer',cardUid:card.uid,hitId,
  hit:{heroHpBefore:9,heroHpAfter:9,heroKey:'0,0',enemyKey:'0,0',attackResolved:true}}});
 assert.equal((await b.wait(ownerAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===choiceId)).data.hero,hero);
 const answer={id:choiceId,optionId:'counter'};
 assert.equal((await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',answer),m=>m.type==='ENEMY_CHOICE_REJECTED1074')).data.id,choiceId);
 const accepted=a.messages.length;
 b.send('ENEMY_CHOICE_RESPONSE1074',answer);
 await a.wait(accepted,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===choiceId);
 const strike={enemyId,enemyHpBefore:6,enemyHpAfter:3,incoming:3,afterDamage:3,beforeState:{},heroConditions:[],enemyConditions:[],
  attack:{attackerId:hero,isAttack:true,weaponAttack:false,ranged:false,damageType:'Physical',weaponId:'EQ054',eventId:'heavy-crossbow-owner-counter'}};
 const settle=(id,receipt)=>a.wait(a.send('ENEMY_CHOICE_REQUEST1074',{...command,id,
  postDamageCounter1061:{stage:'settle',cardUid:card.uid,hitId,strike:receipt}}),m=>m.data?.id===id);
 assert.equal((await settle('NO-HEAVY-CROSSBOW-WITNESS',null)).type,'ENEMY_CHOICE_REJECTED1074');
 const physical=Attack.reloadableCrossbow(game,hero,'EQ054').copy;
 const settled=await settle('HEAVY-CROSSBOW-COUNTER',strike);
 assert.equal(settled.data.heavyCrossbowCopy,physical,settled.data.reason);
 assert.equal((await settle('HEAVY-CROSSBOW-SAME-STRIKE',strike)).data.heavyCrossbowCopy,physical);
 const unit=game.heroRuntimeStates[hero];unit.discard.push(unit.hand.shift());enemy.hp=3;
 Object.assign(game,{round:2,phase:'Hero Phase'});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/authorized Heavy Crossbow load state/);
 game[Attack.explosiveCrossbowField]={[physical]:true};
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/Heavy Crossbow could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 assert.equal(Attack.crossbowUnloaded((await b.canonical()).data.game,hero),false);
 const saved=await commit();assert.equal(saved.type,'ROUND_RESOLVE_ACK',saved.data.reason);
 assert.equal(Attack.crossbowUnloaded(JSON.parse(fs.readFileSync(file,'utf8')).state.game,hero),true);
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 const joined=(await resumed.canonical()).data.game;
 assert.equal(one(joined).hp,3);
 assert.equal(Attack.crossbowUnloaded(joined,hero),true);
 assert.equal(joined.heroRuntimeStates[hero].discard[0].uid,card.uid);
});

for(const [weaponId,label] of [['EQ054','Heavy Crossbow'],['EQ114','EQ114 Warg-Hunter Crossbow']])test(`Kael’s Perfect Sequence authenticates Attack, Move and Search before the 0 Action ${label} repeat`,async()=>{
 const Attack=require('../public/enemy-hero-attack-v1074.js'),Sequence=require('../public/kael-perfect-sequence-1061.js');
 const hero='Kael',name='ENEMY1074-'+(++roomSerial),file=path.join(dir,name+'.json');
 const heavy=weaponId==='EQ054',actions=heavy?4:3,instanceId='sequence-auth-equipped';
 const g=fixture('E018',{enemy:{hp:40,max:40},setup(game,enemy){
  game.partyHeroes=[hero,'Aldric'];game.activeHero=hero;game.hero={x:2,y:0};
  Object.assign(game.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  game.xp[hero]=11900;game.levels[hero]=15;
  game.heroRuntimeStates={[hero]:{hp:9,maxHp:9,x:0,y:0,actions,conditions:[],deck:[],hand:[],discard:[]}};
  game.equipped[hero]={Weapon:weaponId,Accessory:[]};game.inventory[hero]=[];
  game.equippedInstances1061={[hero]:{Weapon:{id:weaponId,instanceId}}};
  game.tiles['0,0'].enemies=[];game.tiles['2,0'].enemies=[enemy];
  Object.assign(game.tiles['1,0'],{id:'L007',searchLimit:1,searchCount:0});
  Object.assign(game.tiles['2,0'],{id:'L001'});
  game.searchDeck=[{id:'SD001',name:'Hidden Cache',category:'Discovery',elig:['Any'],text:'Draw 1 Loot card.'}];
  game.lootDeck=['LT031'];
  game.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:hero,
   actions:{[hero]:actions,Aldric:0},passed:{},started:{[hero]:true,Aldric:false},startSeqByHero:{[hero]:1,Aldric:0},activationSeq:1,seq:1};
 }});
 fs.writeFileSync(file,JSON.stringify({room:name,state:{adventureStarted32723:true,game:g}}));
 const a=await connect(name,hero),b=await connect(name,'Aldric');
 for(const client of [a,b])await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const before=(await a.canonical()).data.game;
 const targetId=one(before).roomEnemyId3301;
 const request={id:'PERFECT-SEQUENCE-SAVED',targetId,copy:weaponId+':copy:'+instanceId};
 const use=(client=a,command=request)=>client.rpc('MECHANICS_COMMAND',Sequence.op,command);
 assert.match((await use()).data.reason,/two other different Actions/);
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'completed-basic-attack-payment',combatPending33621:true})).type,'TURN_COMMAND_ACK');
 const frame={eventId:'sequence-original-strike',attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,
  weaponId,ranged:true,melee:false,damageType:'Physical'};
 const incoming=7;
 const original=await a.rpc('COMBAT_COMMAND','',{changes:[{enemyId:targetId,hpDelta:-incoming}],
  enemyEvents1074:[{enemyId:targetId,incoming,attack:frame,beforeState:{},afterDamage:incoming}]});
 assert.equal(original.type,'COMBAT_COMMAND_ACK',original.data.reason);
 assert.deepEqual(Sequence.types((await a.canonical()).data.game,true),['Attack']);
 if(heavy)assert.equal((await a.rpc('MECHANICS_COMMAND','RELOAD_HEAVY_CROSSBOW_1061')).type,'MECHANICS_COMMAND_ACK');
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'move'})).type,'TURN_COMMAND_ACK');
 const moved=await a.rpc('HERO_COMMAND','',{changes:[{hero,to:{x:1,y:0}}],enemyMoves1074:[
  {hero,fromKey:'0,0',toKey:'1,0',forced:false,surcharge:0,entryHpDelta:0,ordinaryPaid1061:true}]});
 assert.equal(moved.type,'HERO_COMMAND_ACK',moved.data.reason);
 assert.deepEqual(Sequence.types((await a.canonical()).data.game,true),['Attack','Move']);
 const draw=await a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'1,0',eligibleCardIds:['SD001'],free:false,source:'Search'});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 assert.match((await use()).data.reason,/current prompt/);
 const search=await a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{canonicalHiddenCache1061:true});
 assert.equal(search.type,'EXPLORATION_COMMAND_ACK',search.data.reason);
 const ready=(await b.canonical()).data.game;
 assert.equal(ready.heroRuntimeStates[hero].actions,0);
 assert.equal(ready.roomAuthority3300.turnHero,hero);
 assert.deepEqual(Sequence.types(ready,true),['Attack','Move','Search']);
 assert.equal((await use(b)).type,'MECHANICS_COMMAND_REJECTED');
 const blocked=file+'.tmp';fs.mkdirSync(blocked);
 try{assert.match((await use()).data.reason,/could not be saved/)}finally{fs.rmdirSync(blocked)}
 const rolledBack=(await b.canonical()).data.game;
 assert.equal(Sequence.used(rolledBack),false);
 assert.equal(one(rolledBack).hp,33);
 assert.equal(Attack.crossbowUnloaded(rolledBack,hero),false);
 const reply=await use();
 assert.equal(reply.type,'MECHANICS_COMMAND_ACK',reply.data.reason);
 assert.equal(reply.data.result.cost,0);
 assert.equal(reply.data.result.perfectSequence.armor,heavy?0:2);
 const settled=(await b.canonical()).data.game;
 assert.equal(Attack.crossbowUnloaded(settled,hero),heavy);
 assert.equal(settled.heroRuntimeStates[hero].actions,0);
 assert.equal(one(settled).hp,33-reply.data.result.perfectSequence.damage);
 assert.deepEqual(Sequence.receipt(settled),reply.data.result.perfectSequence);
 assert.equal((await use()).data.duplicate,true);
 const credential=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(a.ws,'close');a.ws.terminate();await ended;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 for(const game of [(await resumed.canonical()).data.game,JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
  assert.deepEqual(Sequence.receipt(game),Sequence.receipt(settled));
  assert.equal(one(game).hp,one(settled).hp);
  assert.equal(Attack.crossbowUnloaded(game,hero),heavy);
  if(!heavy){
   assert.equal(game.enemyRules1074.receipts.wargHunter1061[hero].attacks.length,2);
   assert.equal(Sequence.receipt(game).copy,request.copy);
  }
 }
});

test('Level 14 Perfect Riposte commits its authenticated Heavy Crossbow Attack once per round',async()=>{
 const Attack=require('../public/enemy-hero-attack-v1074.js');
 const Riposte=require('../public/perfect-riposte-1061.js'),hero='Lucien';
 const {a,b,name}=await room('E018',{owner:'Aldric',peer:hero,enemy:{hp:30,max:30},setup(g){
  g.partyHeroes=['Aldric',hero];g.activeHero='Aldric';g.hero={x:2,y:0};
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.xp[hero]=10400;g.levels[hero]=14;
  g.heroRuntimeStates={[hero]:{hp:9,maxHp:9,x:0,y:0,actions:0,conditions:[],deck:[],hand:[],discard:[]}};
  g.equipped[hero]={Weapon:'EQ054',Accessory:[]};g.inventory[hero]=[];
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const jobAt=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(jobAt,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,enemy=one(game),enemyId=enemy.roomEnemyId3301;
 const witness={hitId:`${W.phaseToken(game)}:${enemy.enemyUid1074}:1/1`,heroHpBefore:9,heroHpAfter:7,
  heroKey:'0,0',enemyKey:'0,0',enemyHp:30,heroConditions:[],enemyConditions:[],attackResolved:true};
 const base={phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,sourceUid:enemyId,targetId:hero};
 const send=(client,id,proof)=>client.wait(client.send('ENEMY_CHOICE_REQUEST1074',{...base,id,perfectRiposte1061:proof}),m=>m.data?.id===id);
 assert.equal((await send(b,'PERFECT-RIPOSTE-WRONG-WORKER',witness)).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await send(a,'PERFECT-RIPOSTE-TOO-MUCH-DAMAGE',{...witness,heroHpAfter:6})).data.perfectRiposte,null);
 const approved=await send(a,'PERFECT-RIPOSTE-VALID',witness),receipt=approved.data.perfectRiposte;
 assert.equal(approved.type,'ENEMY_CHOICE_RESULT1074',approved.data.reason);
 assert.equal(receipt.armor,1);
 assert.equal(receipt.weaponId,'EQ054');
 assert.equal(receipt.sourceEnemyId,enemyId);
 assert.ok(receipt.damage>0);
 assert.deepEqual((await send(a,'PERFECT-RIPOSTE-IDEMPOTENT',witness)).data.perfectRiposte,receipt);
 assert.equal((await send(a,'PERFECT-RIPOSTE-SECOND-ATTACK',{...witness,hitId:witness.hitId.replace(/1$/,'2')})).type,'ENEMY_CHOICE_REJECTED1074');
 game.heroRuntimeStates[hero].hp=7;
 enemy.hp=receipt.afterHp;
 game[Attack.explosiveCrossbowField]={EQ054:true};
 Object.assign(game,{round:2,phase:'Hero Phase'});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/approved Perfect Riposte/);
 game[Riposte.field]=receipt;
 assert.equal((await commit()).type,'ROUND_RESOLVE_ACK');
 const saved=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.deepEqual(saved[Riposte.field],receipt);
 assert.equal(one(saved).hp,receipt.afterHp);
 assert.equal(Attack.crossbowUnloaded(saved,hero),true);
});

test('EQ058 Perfect Riposte commits the authenticated automatic Force Attack with the exact copy',async()=>{
 const A=require('../public/enemy-hero-attack-v1074.js'),R=require('../public/perfect-riposte-1061.js');
 const hero='Lucien',copyKey='EQ058:copy:perfect-riposte-ballista',barrier={name:'Barrier',remaining:2};
 const {a,b,name}=await room('E018',{owner:'Aldric',peer:hero,enemy:{hp:30,max:30,armor:18,conditions:[barrier]},setup(g){
  g.partyHeroes=['Aldric',hero];g.activeHero='Aldric';g.hero={x:2,y:0};
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.xp[hero]=10400;g.levels[hero]=14;
  g.heroRuntimeStates={[hero]:{hp:9,maxHp:9,x:0,y:0,actions:0,conditions:[],deck:[],hand:[],discard:[]}};
  g.equipped[hero]={Weapon:'EQ058',Accessory:[]};g.inventory[hero]=[];
  g.equippedInstances1061={[hero]:{Weapon:{id:'EQ058',kind:'equipment',key:'equipment:EQ058',qty:1,
   instanceId:'perfect-riposte-ballista',attachment:{id:'CR183'}}}};
  const shaman=C.get('E005');
  g.tiles['0,0'].enemies.push({...copy(shaman),enemyId:'E005',enemyUid1074:'riposte-ballista-shaman',hp:shaman.hp,conditions:[]});
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const at=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(at,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,enemy=one(game),enemyId=enemy.roomEnemyId3301;
 const phaseToken=W.phaseToken(game);
 const witness={hitId:`${W.phaseToken(game)}:${enemy.enemyUid1074}:1/1`,heroHpBefore:9,heroHpAfter:7,
  heroKey:'0,0',enemyKey:'0,0',enemyHp:30,heroConditions:[],enemyConditions:[barrier],attackResolved:true};
 const base={phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,sourceUid:enemyId,targetId:hero};
 const send=(client,id,proof,extra={})=>client.wait(client.send('ENEMY_CHOICE_REQUEST1074',{
  ...base,...extra,id,perfectRiposte1061:proof}),m=>m.data?.id===id);
 assert.equal((await send(b,'BALLISTA-RIPOSTE-WRONG-WORKER',witness)).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await send(a,'BALLISTA-RIPOSTE-WRONG-HERO',witness,{targetId:'Aldric'})).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await send(a,'BALLISTA-RIPOSTE-TOO-MUCH-DAMAGE',{...witness,heroHpAfter:6})).data.perfectRiposte,null);
 const shaman=game.tiles['0,0'].enemies[1];
 assert.equal((await send(a,'BALLISTA-RIPOSTE-WRONG-ATTACKER',witness,{sourceUid:shaman.roomEnemyId3301})).type,'ENEMY_CHOICE_REJECTED1074');
 const accepted=await send(a,'BALLISTA-RIPOSTE-READY',witness),receipt=accepted.data.perfectRiposte;
 assert.equal(accepted.type,'ENEMY_CHOICE_RESULT1074',accepted.data.reason);
 assert.equal(receipt.weaponId,'EQ058');
 assert.equal(receipt.damageType,'Force');
 assert.equal(receipt.arcaneBallistaCopy,copyKey);
 assert.equal(receipt.armor,0);
 assert.ok(receipt.damage>2);
 assert.equal(receipt.sourceEnemyId,enemyId);
 assert.deepEqual((await send(a,'BALLISTA-RIPOSTE-DUPLICATE',witness)).data.perfectRiposte,receipt);
 assert.equal((await send(a,'BALLISTA-RIPOSTE-SECOND-ATTACK',{...witness,hitId:witness.hitId.replace(/1$/,'2')})).type,
  'ENEMY_CHOICE_REJECTED1074');
 game.heroRuntimeStates[hero].hp=7;
 enemy.hp=30;
 game[R.field]=receipt;
 Object.assign(game,{round:2,phase:'Hero Phase',turnHero:null,passedHeroes32521:{}});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/authorized Arcane Ballista exhaustion/);
 game[A.arcaneBallistaField]={'EQ058:copy:different-ballista':true};
 assert.match((await commit()).data.reason,/authorized Arcane Ballista exhaustion/);
 game[A.arcaneBallistaField]={[copyKey]:true};
 assert.match((await commit()).data.reason,/approved Perfect Riposte damage/);
 enemy.hp=receipt.afterHp+1;
 const healId='BALLISTA-RIPOSTE-TRIBAL-BLESSING',activationToken=`${phaseToken}:${shaman.enemyUid1074}:1`;
 const heal={eventId:receipt.eventId,targetId:enemyId,sourceId:shaman.roomEnemyId3301,activationToken,
  tileKey:'0,0',ability:'E005.TribalBlessing',beforeHp:receipt.afterHp,afterHp:enemy.hp};
 const recovery=await a.wait(a.send('ENEMY_CHOICE_REQUEST1074',{...base,id:healId,sourceUid:heal.sourceId,
  dragonfireRecovery1061:heal}),m=>m.data?.id===healId);
 assert.equal(recovery.data.recovery?.afterHp,enemy.hp,recovery.data.reason);
 (shaman.enemyState1074??={}).receipts={activationStart:activationToken};
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/Perfect Riposte could not be saved/i);}
 finally{fs.rmdirSync(file+'.tmp');}
 const rolledBack=(await b.canonical()).data.game;
 assert.equal(rolledBack[R.field],undefined);
 assert.equal(one(rolledBack).hp,30);
 assert.equal(A.arcaneBallistaExhausted(rolledBack,hero),false);
 const committed=await commit();
 assert.equal(committed.type,'ROUND_RESOLVE_ACK',committed.data.reason);
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 for(const saved of [(await resumed.canonical()).data.game,JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
  assert.deepEqual(saved[R.field],receipt);
  assert.equal(one(saved).hp,receipt.afterHp+1);
  assert.deepEqual(one(saved).conditions,[barrier]);
  assert.equal(A.arcaneBallistaExhausted(saved,hero),true);
  assert.equal(S.body(saved,hero).actions,0);
 }
 const aldricTurn=await a.rpc('TURN_COMMAND','CLAIM_TURN',{round:2});
 assert.equal(aldricTurn.type,'TURN_COMMAND_ACK',aldricTurn.data.reason);
 assert.equal(A.arcaneBallistaExhausted((await resumed.canonical()).data.game,hero),true);
 assert.equal((await a.rpc('TURN_COMMAND','PASS',{round:2})).type,'TURN_COMMAND_ACK');
 const lucienTurn=await resumed.rpc('TURN_COMMAND','CLAIM_TURN',{round:2});
 assert.equal(lucienTurn.type,'TURN_COMMAND_ACK',lucienTurn.data.reason);
 assert.equal(A.arcaneBallistaExhausted((await resumed.canonical()).data.game,hero),false);
});

test('Q021 Ritual Pulse settles the Cathedral group before the damaged ally’s Last Citadel Reaction',async()=>{
 const R=require('../public/aldric-legendary-bastion-1061.js').lastCitadel;
 const Sword=require('../public/knights-longsword-1061.js'),Attack=require('../public/enemy-hero-attack-v1074.js');
 const {a,b}=await room('E048',{owner:'Aldric',peer:'Lyra',setup(g){
  g.activeHero='Aldric';g.xp.Aldric=7700;g.levels.Aldric=12;g.equipped.Lyra.Weapon='EQ054';
  g.conditions=['Protected'];g.lyra.conditions=['Barrier'];
  Object.assign(g.tiles['0,0'],{id:'L086',name:'Black Cathedral'});
  Object.assign(g.campaign,{activeEvent:'WE007',currentQuest:'Q021',questStatus:{Q021:'Available'},
   c2Quest:{id:'Q021',counters:{focus:3},flags:{cathedralSetup:true}}});
 }});
 assert.equal((await a.rpc('MECHANICS_COMMAND',R.op)).type,'MECHANICS_COMMAND_ACK');
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const at=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(at,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,source=one(game),sourceId=source.roomEnemyId3301;
 const program=W.activationStart(game,source,{activationPlan:plan=>plan}),group=program.effects.filter(R.ritualPulse);
 assert.deepEqual(group.map(effect=>effect.targetId).sort(),['Aldric','Lyra']);
 const health=[game.hp,game.lyra.hp],remainingActions=game.lyra.actions;
 game.phase='Enemy Phase';
 W.applyPlan(game,source,program);
 assert.deepEqual([game.hp,game.lyra.hp],health.map(hp=>hp-1));
 assert.equal(S.has(game,'Protected'),true);
 assert.equal(S.has(game.lyra,'Barrier'),true);
 const directEffect=group.find(effect=>effect.targetId==='Lyra');
 const proof={directEffect,hitId:Sword.directHitId(directEffect),heroHpBefore:health[1],heroHpAfter:game.lyra.hp,
  heroKey:'0,0',heroConditions:game.lyra.conditions,actions:remainingActions,sourceKey:'0,0',targets:[{id:sourceId,key:'0,0',hp:source.hp,conditions:[]}]};
 const request=(id,claim)=>a.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:job.phaseTxnId,targetId:'Lyra',
  sourceUid:sourceId,sourceHash1074:C.source.sha256,lastCitadel1061:claim});
 const forged={...directEffect,targetId:'Aldric'},id='RITUAL-PULSE-REDIRECT';
 const reject=await a.wait(request(id,{...proof,directEffect:forged,hitId:Sword.directHitId(forged)}),m=>m.data?.id===id);
 assert.equal(reject.type,'ENEMY_CHOICE_REJECTED1074');
 const forgedActivation={...directEffect,activationToken:'invented-activation'};
 const badClock=await a.wait(request('RITUAL-PULSE-WRONG-ACTIVATION',{...proof,directEffect:forgedActivation,
  hitId:Sword.directHitId(forgedActivation)}),m=>m.data?.id==='RITUAL-PULSE-WRONG-ACTIVATION');
 assert.equal(badClock.type,'ENEMY_CHOICE_REJECTED1074');
 assert.match(badClock.data.reason,/printed Enemy damage effect/);
 const choiceId='RITUAL-PULSE-CURRENT',offerAt=b.messages.length,responseAt=request(choiceId,proof);
 const offer=(await b.wait(offerAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===choiceId)).data;
 assert.equal(offer.hero,'Lyra');
 b.send('ENEMY_CHOICE_RESPONSE1074',{id:choiceId,optionId:sourceId});
 const paid=(await a.wait(responseAt,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===choiceId)).data.lastCitadel1061;
 assert.equal(paid.actionsAfter,remainingActions-1);
 assert.equal(paid.attack.armor,1);
 assert.deepEqual(R.resolve(game,'Lyra',sourceId,proof,sourceId),paid);
 Object.assign(game,{round:2,phase:'Hero Phase',passedHeroes32521:{}});
 const commit=await a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.equal(commit.type,'ROUND_RESOLVE_ACK',commit.data.reason);
 const saved=(await b.canonical()).data.game;
 assert.deepEqual([saved.hp,saved.lyra.hp],health.map(hp=>hp-1));
 assert.equal(S.has(saved,'Protected'),true);
 assert.equal(S.has(saved.lyra,'Barrier'),true);
 assert.equal(saved.campaign.c2Quest.counters.focus,3);
 assert.equal(Attack.crossbowUnloaded(saved,'Lyra'),true);
 assert.deepEqual(R.receipt(saved).hits,{Lyra:paid});
});

test('Last Citadel offers Drowning Toll only to the actual Hold the Line recipient at the remaining Action count',async()=>{
 const R=require('../public/aldric-legendary-bastion-1061.js').lastCitadel,Sword=require('../public/knights-longsword-1061.js');
 const {a,b}=await room('E097',{owner:'Aldric',peer:'Lyra',setup(g){
  g.activeHero='Aldric';g.xp.Aldric=7700;g.levels.Aldric=12;g.equipped.Lyra.Weapon='EQ005';
  Object.assign(g.campaign,{currentQuest:'Q051',questStatus:{Q051:'Available'}});
 }});
 assert.equal((await a.rpc('MECHANICS_COMMAND',R.op)).type,'MECHANICS_COMMAND_ACK');
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const at=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(at,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,source=one(game),sourceId=source.roomEnemyId3301;
 const effect=W.activationStart(game,source,{choices:{'E097.DrowningToll':'Aldric'},activationPlan:plan=>plan}).effects
  .find(candidate=>candidate.ability==='E097.DrowningToll');
 assert.equal(effect.targetId,'Aldric');
 const request=(id,kind,proof,hero='Lyra')=>a.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:job.phaseTxnId,targetId:hero,
  sourceUid:sourceId,sourceHash1074:C.source.sha256,[kind]:proof});
 const ownerChoice=async(id,kind,proof,choice)=>{
  const offerAt=b.messages.length,responseAt=request(id,kind,proof);
  await b.wait(offerAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===id);
  b.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId:choice});
  return (await a.wait(responseAt,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===id)).data;
 };
 const before=game.lyra.actions,hitId=Sword.directHitId(effect);
 const guard=(await ownerChoice('CITADEL-DROWNING-REDIRECT','holdTheLine1061',{sourceId:effect.sourceUid,sourceKey:'0,0',hitId,
  directEffect:effect,actions:before,damage:effect.amount},'redirect')).holdTheLine;
 assert.equal(guard.hero,'Lyra');
 const redirected=Sword.directAccept(game,'Lyra',effect);
 assert.deepEqual(redirected.receipt,guard);
 const victimHp=game.hp,beforeHp=game.lyra.hp;
 game.phase='Enemy Phase';
 W.apply(game,redirected.effect);
 const proof={hitId,heroHpBefore:beforeHp,heroHpAfter:game.lyra.hp,heroKey:'0,0',heroConditions:[],actions:game.lyra.actions,
  directEffect:effect,sourceKey:'0,0',targets:[{id:sourceId,key:'0,0',hp:source.hp,conditions:[]}]};
 assert.equal(game.hp,victimHp);
 assert.equal(proof.actions,before-1);
 const forged='CITADEL-DROWNING-UNPAID';
 const denied=await a.wait(request(forged,'lastCitadel1061',{...proof,actions:before}),m=>m.data?.id===forged);
 assert.equal(denied.type,'ENEMY_CHOICE_REJECTED1074');
 assert.match(denied.data.reason,/available Actions/);
 const paid=(await ownerChoice('CITADEL-DROWNING-ATTACK','lastCitadel1061',proof,sourceId)).lastCitadel1061;
 assert.equal(paid.cost,1);
 assert.equal(paid.actionsAfter,before-2);
 assert.deepEqual(R.resolve(game,'Lyra',sourceId,proof,sourceId),paid);
 Object.assign(game,{round:2,phase:'Hero Phase',passedHeroes32521:{}});
 const commit=await a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.equal(commit.type,'ROUND_RESOLVE_ACK',commit.data.reason);
 const saved=(await b.canonical()).data.game;
 assert.equal(saved.hp,victimHp);
 assert.equal(saved.lyra.hp,beforeHp-1);
 assert.deepEqual(Sword.uses(saved),[guard]);
 assert.deepEqual(R.receipt(saved).hits.Lyra,paid);
});

test('Last Citadel gives the damaged ally an owner-only saved Action Reaction after the real Broken Bridge Hazard',async()=>{
 const R=require('../public/aldric-legendary-bastion-1061.js').lastCitadel;
 const bridge=require('../public/encounter-deck-rules-33624.js').catalog({}).find(card=>card.id==='EN010');
 const {a,b,name}=await room('E018',{owner:'Aldric',peer:'Lyra',enemy:{hp:40,max:40},setup(g){
  g.activeHero='Aldric';g.xp.Aldric=7700;g.levels.Aldric=12;g.equipped.Lyra.Weapon='EQ054';
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.encDeck=[{...bridge,fixedSeverity:5}];
 }});
 assert.equal((await a.rpc('MECHANICS_COMMAND',R.op)).type,'MECHANICS_COMMAND_ACK');
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const before=(await b.canonical()).data.game;
 const draw=await b.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0,hero:'Lyra'}});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 const pending=draw.data.result.pending;
 assert.equal(pending.card.id,'EN010');
 assert.equal(pending.severity,5);
 const encounter=await b.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:pending.encounterSerial33621,
  encounterChoices1070:{'bridge-supplies':'damage'}});
 assert.equal(encounter.type,'EXPLORATION_COMMAND_ACK',encounter.data.reason);
 const after=(await b.canonical()).data.game,offered=R.pending(after,'Lyra');
 assert.equal(after.lyra.hp,before.lyra.hp-1);
 assert.equal(after.lyra.actions,before.lyra.actions);
 assert.ok(offered);
 assert.match(offered.sourceId,/^ENC1070-/);
 assert.equal(R.pending(after,'Aldric'),null);
 const args={hitId:offered.hit.hitId,targetId:one(after).roomEnemyId3301};
 assert.equal((await a.rpc('MECHANICS_COMMAND',R.damageOp,{...args,hero:'Lyra'})).type,'MECHANICS_COMMAND_REJECTED');
 assert.match((await b.rpc('TURN_COMMAND','PASS')).data.reason,/must answer Last Citadel/);
 const approved=await b.rpc('MECHANICS_COMMAND',R.damageOp,args);
 assert.equal(approved.type,'MECHANICS_COMMAND_ACK',approved.data.reason);
 const hit=approved.data.result.lastCitadel;
 assert.equal(hit.cost,1);
 assert.equal(hit.actionsAfter,before.lyra.actions-1);
 assert.equal(hit.attack.armor,1);
 const saved=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.equal(saved.lyra.actions,before.lyra.actions-1);
 assert.equal(R.pending(saved,'Lyra'),null);
 assert.deepEqual(R.receipt(saved).hits.Lyra,hit);
 assert.equal(one(saved).hp,one(before).hp-hit.attack.damage);
});

test('EQ114 Last Citadel settles the authenticated Broken Bridge damage without offering a third Attack or spending its saved Action',async()=>{
 const R=require('../public/aldric-legendary-bastion-1061.js').lastCitadel;
 const bridge=require('../public/encounter-deck-rules-33624.js').catalog({}).find(card=>card.id==='EN010');
 const {a,b,name}=await room('E018',{owner:'Aldric',peer:'Lyra',enemy:{hp:40,max:40},setup(g){
  g.activeHero='Aldric';g.xp.Aldric=7700;g.levels.Aldric=12;g.equipped.Lyra.Weapon='EQ114';
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.encDeck=[{...bridge,fixedSeverity:5}];
 }});
 assert.equal((await a.rpc('MECHANICS_COMMAND',R.op)).type,'MECHANICS_COMMAND_ACK');
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 for(let i=0;i<2;i++){
  assert.equal((await b.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'})).type,'TURN_COMMAND_ACK');
  const shot=await hit(b,3,{weaponId:'EQ114',weaponAttack:true});
  assert.equal(shot.ack.type,'COMBAT_COMMAND_ACK',shot.ack.data.reason);
 }
 const before=(await b.canonical()).data.game;
 assert.equal(before.lyra.actions,1);
 const draw=await b.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0,hero:'Lyra'}});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 const {card,severity,encounterSerial33621}=draw.data.result.pending;
 assert.deepEqual([card.id,severity],['EN010',5]);
 const crossed=await b.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621,encounterChoices1070:{'bridge-supplies':'damage'}});
 assert.equal(crossed.type,'EXPLORATION_COMMAND_ACK',crossed.data.reason);
 const after=(await b.canonical()).data.game;
 const recorded=R.receipt(after).hits.Lyra;
 assert.equal(after.lyra.hp,before.lyra.hp-1);
 assert.equal(after.lyra.actions,before.lyra.actions);
 assert.equal(one(after).hp,one(before).hp);
 assert.equal(R.pending(after,'Lyra'),null);
 assert.equal(recorded.cost,0);
 assert.equal(recorded.attack,undefined);
 const replay=await b.rpc('MECHANICS_COMMAND',R.damageOp,{hitId:recorded.hitId,targetId:one(after).roomEnemyId3301});
 assert.equal(replay.type,'MECHANICS_COMMAND_REJECTED');
 const saved=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.deepEqual(R.receipt(saved).hits.Lyra,recorded);
 assert.deepEqual(saved.enemyRules1074.receipts.wargHunter1061,before.enemyRules1074.receipts.wargHunter1061);
});

for(const weapon of ['EQ054','EQ131'])test(weapon==='EQ054'?
 'Last Citadel atomically pays Aldric once and lets the damaged ally spend one Action on another legal Enemy':
 'EQ131 Crushing Weight is applied before Last Citadel damage and saved by its approved owner Reaction',async()=>{
 const op='ALDRIC_LAST_CITADEL_1061';
 const Attack=require('../public/enemy-hero-attack-v1074.js');
 const {a,b,name}=await room('E018',{owner:'Aldric',peer:'Lyra',enemy:{hp:40,max:40},setup(g){
  g.activeHero='Aldric';g.xp.Aldric=7700;g.levels.Aldric=12;g.equipped.Lyra.Weapon=weapon;
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  const printed=C.get('E018');
  g.tiles['0,0'].enemies.push({...printed,enemyId:'E018',enemyUid1074:'citadel-other-enemy',hp:35,max:35,conditions:[]});
 }});
 const before=(await a.canonical()).data.game;
 assert.equal((await b.rpc('MECHANICS_COMMAND',op)).type,'MECHANICS_COMMAND_REJECTED');
 const paid=await a.rpc('MECHANICS_COMMAND',op,{id:'LAST-CITADEL-ACTIVATE'});
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 assert.equal(paid.data.result.cost,1);
 const settled=(await b.canonical()).data.game;
 const R=require('../public/aldric-legendary-bastion-1061.js').lastCitadel;
 assert.equal(settled.actions,before.actions-1);
 assert.equal((await a.rpc('MECHANICS_COMMAND',op,{id:'LAST-CITADEL-ACTIVATE'})).data.duplicate,true);
 assert.match((await a.rpc('MECHANICS_COMMAND',op)).data.reason,/already been used this Quest/);
 assert.equal(R.armor(settled,'Aldric'),0);
 assert.equal(R.armor(settled,'Lyra'),3);
 assert.equal(W.apply(settled,{type:'moveHero',targetId:'Lyra',toKey:'1,0',forced:true,ability:'Shove',
  sourceUid:W.uid(settled,one(settled))}),false);
 const save=()=>JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.deepEqual(R.receipt(save()),R.receipt(settled));
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const jobAt=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(jobAt,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,[attacker,target]=game.tiles['0,0'].enemies;
 const hit={hitId:`${W.phaseToken(game)}:${attacker.enemyUid1074}:1/1`,heroHpBefore:game.lyra.hp,heroHpAfter:game.lyra.hp-1,
  heroKey:'0,0',actions:game.lyra.actions,heroConditions:[],targets:[attacker,target].map(en=>({
   id:en.roomEnemyId3301,key:'0,0',hp:en.hp,conditions:[]
  }))};
 assert.ok(hit.actions>0);
 const request={id:'LAST-CITADEL-FIRST-HIT',phaseTxnId:job.phaseTxnId,sourceUid:attacker.roomEnemyId3301,targetId:'Lyra',
  sourceHash1074:C.source.sha256,lastCitadel1061:hit};
 const offerAt=b.messages.length;
 a.send('ENEMY_CHOICE_REQUEST1074',request);
 const offered=(await b.wait(offerAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===request.id)).data;
 assert.ok(offered.options.some(pick=>pick.id===target.roomEnemyId3301));
 const choice={id:request.id,optionId:target.roomEnemyId3301};
 assert.equal((await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',choice),m=>m.type==='ENEMY_CHOICE_REJECTED1074')).data.id,request.id);
 const responseAt=a.messages.length;
 b.send('ENEMY_CHOICE_RESPONSE1074',choice);
 const approved=(await a.wait(responseAt,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===request.id)).data.lastCitadel1061;
 assert.equal(approved.attack.enemyId,target.roomEnemyId3301);
 assert.equal(approved.sourceId,attacker.roomEnemyId3301);
 assert.equal(approved.cost,1);
 assert.equal(approved.actionsAfter,hit.actions-1);
 if(weapon==='EQ054')assert.equal(approved.attack.copy,Attack.reloadableCrossbow(game,'Lyra','EQ054').copy);
 else{
  assert.equal(approved.attack.armor,2);
  assert.equal(approved.attack.damage,Math.max(1,approved.attack.attackValue-2));
  assert.equal(approved.attack.encounterPiercing1061.ignored,1);
 }
 assert.equal((await a.wait(a.send('ENEMY_CHOICE_REQUEST1074',{...request,id:'LAST-CITADEL-REPEAT'}),m=>m.type==='ENEMY_CHOICE_REJECTED1074')).data.id,'LAST-CITADEL-REPEAT');
 game.lyra.hp=hit.heroHpAfter;
 const locallySettled=R.resolve(game,'Lyra',attacker.roomEnemyId3301,hit,target.roomEnemyId3301);
 assert.deepEqual(locallySettled,approved);
 Object.assign(game,{round:2,phase:'Hero Phase',passedHeroes32521:{}});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,
  beforeDigest:job.beforeDigest,fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 if(weapon==='EQ131'){
  const receipts=W.state(game).receipts,uses=receipts.encounterPiercing1061;
  delete receipts.encounterPiercing1061;
  assert.match((await commit()).data.reason,/approved first Armor bypass/);
  receipts.encounterPiercing1061=uses;
 }
 const completed=await commit();
 assert.equal(completed.type,'ROUND_RESOLVE_ACK',completed.data.reason);
 assert.deepEqual(R.receipt(save()).hits.Lyra,approved);
 assert.equal(Attack.crossbowUnloaded(save(),'Lyra'),weapon==='EQ054');
 if(weapon==='EQ131'){
  const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token,ended=once(b.ws,'close');b.ws.terminate();await ended;
  const resumed=await connect(name,'Lyra');
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
  for(const saved of [save(),(await resumed.canonical()).data.game]){
   const uses=W.state(saved).receipts.encounterPiercing1061?.Lyra.EQ131;
   assert.deepEqual(uses[approved.attack.encounterPiercing1061.encounter],{eventId:hit.hitId});
  }
 }
 assert.equal(one(save()).hp,attacker.hp);
});

for(const weapon of ['EQ054','EQ128'])test(weapon==='EQ054'?
 'Legendary Bastion atomically pays Aldric and lets the damaged owner choose the first Heavy Crossbow retaliation':
 'EQ128 Prepared Bolt applies to a free Legendary Bastion retaliation and survives rejoin',async()=>{
 const R=require('../public/aldric-legendary-bastion-1061.js'),Attack=require('../public/enemy-hero-attack-v1074.js');
 const {a,b,name}=await room('E018',{owner:'Aldric',peer:'Lyra',enemy:{hp:40,max:40},setup(g){
  g.activeHero='Aldric';g.xp.Aldric=13500;g.levels.Aldric=16;g.equipped.Lyra.Weapon=weapon;
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
 }});
 const baseline=(await a.canonical()).data.game;
 assert.equal((await b.rpc('MECHANICS_COMMAND',R.op)).type,'MECHANICS_COMMAND_REJECTED');
 const rest=path.join(dir,name+'.json.tmp');
 fs.mkdirSync(rest);
 let failed;
 try{failed=await a.rpc('MECHANICS_COMMAND',R.op,{id:'BASTION-ACTIVATE'})}
 finally{fs.rmdirSync(rest)}
 assert.match(failed.data.reason,/could not be saved/);
 assert.equal((await a.canonical()).data.game.actions,baseline.actions);
 const paid=await a.rpc('MECHANICS_COMMAND',R.op,{id:'BASTION-ACTIVATE'});
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 assert.equal(paid.data.result.cost,1);
 assert.equal((await a.rpc('MECHANICS_COMMAND',R.op,{id:'BASTION-ACTIVATE'})).data.duplicate,true);
 assert.equal((await a.rpc('MECHANICS_COMMAND',R.op)).type,'MECHANICS_COMMAND_REJECTED');
 const activated=(await b.canonical()).data;
 assert.equal(activated.game.actions,baseline.actions-1);
 assert.equal(R.armor(activated.game,'Aldric'),2);
 assert.equal(R.armor(activated.game,'Lyra'),2);
 const stale=copy(activated);
 delete stale.game[R.field];
 stale.game.campaign.levelRuntime3360={quest:'Q003',hero:{Aldric:{used:{16:true},buff:{bastion:true,bastionUntilRound:8}}}};
 await patch(a,stale);
 const preserved=(await b.canonical()).data.game;
 assert.deepEqual(R.receipt(preserved),R.receipt(activated.game));
 assert.equal(preserved.campaign.levelRuntime3360?.hero.Aldric?.buff?.bastion,undefined);
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 assert.equal(R.armor((await a.canonical()).data.game,'Lyra'),2);
 const jobAt=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(jobAt,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,enemy=one(game),enemyId=enemy.roomEnemyId3301;
 const witness={hitId:`${W.phaseToken(game)}:${enemy.enemyUid1074}:1/1`,heroHpBefore:game.lyra.hp,heroHpAfter:game.lyra.hp-2,
  heroKey:'0,0',enemyKey:'0,0',enemyHp:40,heroConditions:[],enemyConditions:[]};
 const request={id:'BASTION-FIRST-HIT',phaseTxnId:job.phaseTxnId,sourceUid:enemyId,targetId:'Lyra',
  sourceHash1074:C.source.sha256,legendaryBastion1061:witness};
 assert.equal((await a.wait(a.send('ENEMY_CHOICE_REQUEST1074',{...request,id:'BASTION-ZERO-HIT',
  legendaryBastion1061:{...witness,heroHpAfter:witness.heroHpBefore}}),m=>m.type==='ENEMY_CHOICE_REJECTED1074')).data.id,'BASTION-ZERO-HIT');
 const offerAt=b.messages.length;
 a.send('ENEMY_CHOICE_REQUEST1074',request);
 await b.wait(offerAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===request.id);
 const choice={id:request.id,optionId:'retaliate'};
 assert.equal((await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',choice),m=>m.type==='ENEMY_CHOICE_REJECTED1074')).data.id,request.id);
 const responseAt=a.messages.length;
 b.send('ENEMY_CHOICE_RESPONSE1074',choice);
 const hit=(await a.wait(responseAt,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===request.id)).data.legendaryBastion1061;
 const armor=weapon==='EQ054'?1:2;
 assert.equal(hit.attack.armor,armor);
 assert.equal(hit.attack.damage,hit.attack.attackValue-armor);
 if(weapon==='EQ054')assert.equal(hit.attack.copy,Attack.reloadableCrossbow(game,'Lyra','EQ054').copy);
 else assert.equal(hit.attack.encounterPiercing1061.ignored,1);
 assert.equal((await a.wait(a.send('ENEMY_CHOICE_REQUEST1074',{...request,id:'BASTION-REPEAT-HIT'}),m=>m.type==='ENEMY_CHOICE_REJECTED1074')).data.id,'BASTION-REPEAT-HIT');
 const declinedAt=a.messages.length,declinedId='BASTION-ALDRIC-DECLINES';
 a.send('ENEMY_CHOICE_REQUEST1074',{...request,id:declinedId,targetId:'Aldric',
  legendaryBastion1061:{...witness,hitId:witness.hitId.replace(/1$/,'2'),enemyHp:hit.attack.after,
   heroHpBefore:game.hp,heroHpAfter:game.hp-1}});
 await a.wait(declinedAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===declinedId);
 const declinedReply=(await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',{id:declinedId,optionId:'decline'}),
  m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===declinedId)).data.legendaryBastion1061;
 assert.equal(declinedReply.attack,undefined);
 game.lyra.hp=witness.heroHpAfter;game.hp=declinedReply.after;
 assert.deepEqual(R.resolve(game,'Lyra',enemyId,witness,true),hit);
 Object.assign(game,{round:2,phase:'Hero Phase',passedHeroes32521:{}});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/approved Legendary Bastion/);
 game[R.field].hits.Aldric=declinedReply;
 const settled=await commit();
 assert.equal(settled.type,'ROUND_RESOLVE_ACK',settled.data.reason);
 const saved=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.deepEqual(saved[R.field].hits,{Lyra:hit,Aldric:declinedReply});
 assert.equal(Attack.crossbowUnloaded(saved,'Lyra'),weapon==='EQ054');
 assert.equal(R.armor(saved,'Lyra'),2);
 const token=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token,ended=once(b.ws,'close');
 b.ws.terminate();await ended;
 const restored=await connect(name,'Lyra');
 await restored.wait(restored.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
 const restoredGame=(await restored.canonical()).data.game;
 assert.deepEqual(R.receipt(restoredGame),R.receipt(saved));
 if(weapon==='EQ128')assert.deepEqual(W.state(restoredGame).receipts.encounterPiercing1061?.Lyra.EQ128[hit.attack.encounterPiercing1061.encounter],
  {eventId:witness.hitId});
 const lyraTurn=await restored.rpc('TURN_COMMAND','CLAIM_TURN',{round:2});
 assert.equal(lyraTurn.type,'TURN_COMMAND_ACK',JSON.stringify(lyraTurn.data));
 assert.equal(R.armor((await a.canonical()).data.game,'Lyra'),2);
 assert.equal((await restored.rpc('TURN_COMMAND','PASS',{round:2})).type,'TURN_COMMAND_ACK');
 assert.equal((await a.rpc('TURN_COMMAND','CLAIM_TURN',{round:2})).type,'TURN_COMMAND_ACK');
 assert.equal(R.armor((await restored.canonical()).data.game,'Lyra'),0);
});

test('Bloodletter Axe Counter Strike commits its Ward resistance without adding Bleeding',async()=>{
 const hero='Kael',card={id:'H009-018',uid:'bloodletter-counter-card',name:'Counter Strike',cost:0,speed:'Reaction'};
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:hero,enemy:{hp:6,conditions:['Ward']},setup(g){
  g.partyHeroes=['Aldric',hero];g.activeHero='Aldric';
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.heroRuntimeStates={[hero]:{hp:9,maxHp:9,x:0,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped[hero]={Weapon:'EQ019',Accessory:[]};g.inventory[hero]=[];
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const jobAt=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(jobAt,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,enemy=one(game),enemyId=enemy.roomEnemyId3301;
 const command={phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,sourceUid:enemyId,targetId:hero};
 const hitId=`${W.phaseToken(game)}:${enemy.enemyUid1074}:1/1`,choiceId='BLOODLETTER-PHASE-COUNTER';
 const ownerAt=b.messages.length;
 a.send('ENEMY_CHOICE_REQUEST1074',{...command,id:choiceId,postDamageCounter1061:{stage:'offer',cardUid:card.uid,hitId,
  hit:{heroHpBefore:9,heroHpAfter:9,heroKey:'0,0',enemyKey:'0,0',attackResolved:true}}});
 assert.equal((await b.wait(ownerAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===choiceId)).data.hero,hero);
 const answer={id:choiceId,optionId:'counter'};
 assert.equal((await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',answer),m=>m.type==='ENEMY_CHOICE_REJECTED1074')).data.id,choiceId);
 const accepted=a.messages.length;b.send('ENEMY_CHOICE_RESPONSE1074',answer);
 await a.wait(accepted,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===choiceId);
 const strike={enemyId,enemyHpBefore:6,enemyHpAfter:3,incoming:3,afterDamage:3,beforeState:{},heroConditions:[],enemyConditions:['Ward'],
  attack:{attackerId:hero,isAttack:true,weaponAttack:false,ranged:false,damageType:'Physical',eventId:'bloodletter-owner-counter'}};
 const settle=(id,receipt)=>a.wait(a.send('ENEMY_CHOICE_REQUEST1074',{...command,id,
  postDamageCounter1061:{stage:'settle',cardUid:card.uid,hitId,strike:receipt}}),m=>m.data?.id===id);
 assert.equal((await settle('NO-COUNTER-WITNESS',null)).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await settle('EXTRA-COUNTER-ROLL',{...strike,deepWoundsRolls1061:{sanctified:2}})).type,'ENEMY_CHOICE_REJECTED1074');
 const proof=(await settle('TRUE-COUNTER',strike)).data.deepWounds;
 assert.deepEqual(proof,{enemyId,applied:false,wardSpent:true});
 assert.deepEqual((await settle('SAME-COUNTER',strike)).data.deepWounds,proof);
 const unit=game.heroRuntimeStates[hero];
 unit.discard.push(unit.hand.shift());enemy.hp=3;
 Object.assign(game,{round:2,phase:'Hero Phase'});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/approved Bloodletter Axe effects/);
 S.remove(enemy,'Ward');
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/Bloodletter Axe could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 assert.equal(one((await b.canonical()).data.game).hp,6);
 const saved=await commit();assert.equal(saved.type,'ROUND_RESOLVE_ACK',saved.data.reason);
 assert.deepEqual(one(JSON.parse(fs.readFileSync(file,'utf8')).state.game).conditions,[]);
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 const joined=(await resumed.canonical()).data.game;
 assert.deepEqual(one(joined).conditions,[]);assert.equal(one(joined).hp,3);
 assert.equal(joined.heroRuntimeStates[hero].discard[0].uid,card.uid);
});

test('Bloodletter Static Reprisal belongs to Malachar and verifies direct damage and lasting Bleeding',async()=>{
 const hero='Malachar',card={id:'H011-018',uid:'bloodletter-reprisal-card',name:'Static Reprisal',cost:1,speed:'Reaction'};
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:hero,enemy:{hp:6},setup(g){
  g.partyHeroes=['Aldric',hero];g.activeHero='Aldric';
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.heroRuntimeStates={[hero]:{hp:9,maxHp:9,x:0,y:0,actions:1,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped[hero]={Weapon:'EQ019',Accessory:[]};g.inventory[hero]=[];
  g.tiles['2,0'].enemies=g.tiles['0,0'].enemies.splice(0);
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const jobAt=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(jobAt,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,enemy=one(game),enemyId=enemy.roomEnemyId3301;
 const command={phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,sourceUid:enemyId,targetId:hero};
 const hitId=`${W.phaseToken(game)}:${enemy.enemyUid1074}:1/1`,choiceId='BLOODLETTER-PHASE-COUNTER';
 const ownerAt=b.messages.length;
 a.send('ENEMY_CHOICE_REQUEST1074',{...command,id:choiceId,postDamageCounter1061:{stage:'offer',cardUid:card.uid,hitId,
  hit:{heroHpBefore:9,heroHpAfter:7,heroKey:'0,0',enemyKey:'2,0',attackResolved:true}}});
 assert.equal((await b.wait(ownerAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===choiceId)).data.hero,hero);
 const answer={id:choiceId,optionId:'counter'};
 assert.equal((await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',answer),m=>m.type==='ENEMY_CHOICE_REJECTED1074')).data.id,choiceId);
 const accepted=a.messages.length;b.send('ENEMY_CHOICE_RESPONSE1074',answer);
 await a.wait(accepted,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===choiceId);
 const strike={enemyId,enemyHpBefore:6,enemyHpAfter:4,incoming:2,afterDamage:2,beforeState:{},heroConditions:[],enemyConditions:[],
  attack:{attackerId:hero,isAttack:false,weaponAttack:false,ranged:true,damageType:'Lightning',eventId:'bloodletter-owner-counter'}};
 const settle=(id,receipt)=>a.wait(a.send('ENEMY_CHOICE_REQUEST1074',{...command,id,
  postDamageCounter1061:{stage:'settle',cardUid:card.uid,hitId,strike:receipt}}),m=>m.data?.id===id);
 assert.equal((await settle('NO-COUNTER-WITNESS',null)).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await settle('WRONG-LIGHTNING-AMOUNT',{...strike,incoming:3})).type,'ENEMY_CHOICE_REJECTED1074');
 const proof=(await settle('TRUE-COUNTER',strike)).data.deepWounds;
 assert.deepEqual(proof,{enemyId,applied:true,wardSpent:false});
 assert.deepEqual((await settle('SAME-COUNTER',strike)).data.deepWounds,proof);
 const unit=game.heroRuntimeStates[hero];
 unit.discard.push(unit.hand.shift());unit.actions--;unit.hp=7;enemy.hp=4;
 Object.assign(game,{round:2,phase:'Hero Phase'});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/approved Bloodletter Axe effects/);
 enemy.conditions.push('Bleeding');S.recordApplication(enemy,'Bleeding',{round:1});
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/Bloodletter Axe could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 assert.equal(one((await b.canonical()).data.game).hp,6);
 const saved=await commit();assert.equal(saved.type,'ROUND_RESOLVE_ACK',saved.data.reason);
 assert.equal(one(JSON.parse(fs.readFileSync(file,'utf8')).state.game).statusDurations33628.Bleeding.duration,'Until removed.');
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 const joined=(await resumed.canonical()).data.game;
 assert.deepEqual(one(joined).conditions,['Bleeding']);assert.equal(one(joined).hp,4);
 assert.equal(joined.heroRuntimeStates[hero].discard[0].uid,card.uid);
});

test('EQ115 Sunhammer settles Malachar’s paid Static Reprisal and first Radiant Impact in the hosted Enemy Phase',async()=>{
 const hero='Malachar',cards=['first','second'].map(copy=>({id:'H011-018',uid:`sunhammer-reprisal-${copy}`,
  name:'Static Reprisal',cost:1,speed:'Reaction'}));
 const groundCard={id:'H003-004',uid:'sunhammer-phase-consecrated-blow',name:'Consecrated Blow',category:'Attack',
  speed:'Action',cost:1,traits:'Divine; Spell',keywords:'Consecrated'};
 const {a,b,name}=await room('E001',{owner:'Elara',peer:hero,enemy:{hp:6,conditions:['Guarded']},setup(g){
  g.partyHeroes=['Elara',hero];g.activeHero='Elara';
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.heroRuntimeStates={Elara:{hp:10,maxHp:10,x:0,y:0,actions:0,conditions:[],deck:[],hand:[groundCard],discard:[]},
   [hero]:{hp:9,maxHp:9,x:0,y:0,actions:2,conditions:[],deck:[],hand:cards,discard:[]}};
  g.equipped.Elara={Weapon:null,Accessory:[]};g.inventory.Elara=[];
  g.equipped[hero]={Weapon:'EQ115',Accessory:[]};g.inventory[hero]=[];
  g.tiles['2,0'].enemies=g.tiles['0,0'].enemies.splice(0);
  g.tiles['1,0'].enemies=[{...copy(C.get('E002')),enemyUid1074:'sunhammer-second-original',enemyId:'E002',hp:8,conditions:['Guarded']}];
  g.tiles['0,0'].enemies=[{...copy(C.get('E001')),enemyUid1074:'sunhammer-ground-practice',enemyId:'E001',hp:8,conditions:[]}];
 }});
 const practice=one((await a.canonical()).data.game),elaraPay=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'consecrating-attack-payment'});
 assert.equal(elaraPay.type,'TURN_COMMAND_ACK',elaraPay.data.reason);
 const attack={eventId:'elara-ground-before-reprisal',attackerId:'Elara',attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,damageType:'Radiant',
  equipmentCard1061:groundCard.id,consecrationClaim33627:{id:groundCard.id,uid:groundCard.uid}};
 const consecrate=await a.rpc('COMBAT_COMMAND','',{changes:[{enemyId:practice.roomEnemyId3301,hpDelta:-3}],enemyEvents1074:[{
  enemyId:practice.roomEnemyId3301,incoming:3,afterDamage:3,beforeState:copy(practice.enemyState1074||{}),attack}]});
 assert.equal(consecrate.type,'COMBAT_COMMAND_ACK',consecrate.data.reason);
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const jobAt=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(jobAt,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,unit=game.heroRuntimeStates[hero];
 assert.equal(game.tiles['0,0'].consecratedAuthority33627?.active,true);
 const phaseRound=game.round,source=W.phaseToken(game),scope=W.scope(game);
 const byKey=key=>game.tiles[key].enemies[0];
 game.phase='World Phase';
 for(const [index,enemyKey] of ['2,0','1,0'].entries()){
  const enemy=byKey(enemyKey),enemyId=enemy.roomEnemyId3301,card=cards[index],hp=unit.hp;
  W.activationStart(game,enemy);
  const hitId=`${source}:${enemy.enemyUid1074}:1/1`;
  const choose=(id,details)=>a.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,
   sourceUid:enemyId,targetId:hero,postDamageCounter1061:{cardUid:card.uid,hitId,...details}});
  const choice=`SUNHAMMER-REPRISAL-${index}`,ownerAt=b.messages.length;
  const offer=choose(choice,{stage:'offer',hit:{heroHpBefore:hp,heroHpAfter:hp-2,heroKey:'0,0',enemyKey,attackResolved:true}});
  const asked=await b.wait(ownerAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===choice);
  assert.equal(asked.data.options[0].label,'Use Static Reprisal (1 Action)');
  const answer={id:choice,optionId:'counter'};
  if(!index)assert.equal((await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',answer),m=>m.type==='ENEMY_CHOICE_REJECTED1074')).data.id,choice);
  b.send('ENEMY_CHOICE_RESPONSE1074',answer);
  await a.wait(offer,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===choice);
  const frame={attackerId:hero,attackerKind:'hero',isAttack:false,weaponAttack:false,damageType:'Lightning',eventId:`sunhammer-phase-hit-${index}`};
  const strike={enemyId,enemyHpBefore:enemy.hp,enemyHpAfter:enemy.hp-3,incoming:2,afterDamage:3,
   beforeState:copy(enemy.enemyState1074),heroConditions:copy(unit.conditions),enemyConditions:copy(enemy.conditions),attack:frame};
  const settle=(id,proof)=>a.wait(choose(id,{stage:'settle',strike:proof}),m=>m.data?.id===id);
  if(!index){
   assert.match((await settle('SUNHAMMER-MISSING-STRIKE',null)).data.reason,/direct Lightning damage receipt/);
   assert.match((await settle('SUNHAMMER-WRONG-TARGET',{...strike,enemyId:byKey('1,0').roomEnemyId3301})).data.reason,/original attacker/);
   assert.match((await settle('SUNHAMMER-WRONG-DAMAGE',{...strike,afterDamage:2,enemyHpAfter:enemy.hp-2})).data.reason,/actual defenses/);
  }
  const result=await settle(choice+'-SETTLE',strike);
  assert.equal(result.type,'ENEMY_CHOICE_RESULT1074',result.data.reason);
  assert.equal(result.data.damage,3);
  assert.deepEqual(result.data.radiantImpact1061,index?undefined:{scope,round:phaseRound,eventId:frame.eventId});
  assert.deepEqual((await settle(choice+'-RETRY',strike)).data.radiantImpact1061,result.data.radiantImpact1061);
  unit.discard.push(unit.hand.shift());unit.actions--;unit.hp=hp-2;
  assert.equal(W.damageEnemy(game,enemy,2,frame).damage,3);
  assert.equal(S.has(enemy,'Guarded'),Boolean(index));
  W.activationEnd(game,enemy);
 }
 Object.assign(game,{round:phaseRound+1,phase:'Hero Phase'});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:phaseRound,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 byKey('2,0').conditions.push('Guarded');
 assert.match((await commit()).data.reason,/Radiant Impact.*Guarded/);
 S.remove(byKey('2,0'),'Guarded');
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/Static Reprisal could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 assert.equal((await b.canonical()).data.game.tiles['2,0'].enemies[0].hp,6);
 const result=await commit();assert.equal(result.type,'ROUND_RESOLVE_ACK',result.data.reason);
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 const after=(await resumed.canonical()).data.game;
 assert.deepEqual(after.tiles['2,0'].enemies[0].conditions,[]);
 assert.deepEqual(after.tiles['1,0'].enemies[0].conditions,['Guarded']);
 assert.deepEqual([after.tiles['2,0'].enemies[0].hp,after.tiles['1,0'].enemies[0].hp],[3,5]);
 assert.deepEqual(after.enemyRules1074.receipts.radiantImpact1061[hero],{round:phaseRound,eventId:'sunhammer-phase-hit-0'});
 assert.deepEqual(after.heroRuntimeStates[hero].discard.map(card=>card.uid),cards.map(card=>card.uid));
 assert.equal(after.heroRuntimeStates[hero].hp,5);
});

test('Blessed Morningstar recovers on credited room defeats once per Encounter across stale sync and restart',{timeout:20000},async()=>{
 const {a:lyra,b:aldric,name}=await room('E041',{enemy:{hp:3,encounterToken:'first-crypt-ambush'},setup(g,enemy){
  Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
  g.lyra.hp=5;
  g.equipped.Lyra.Weapon='EQ024';
  g.inventory.Lyra=[{id:'LT020',kind:'loot',key:'loot:LT020',qty:1}];
  g.tiles['0,0'].enemies.push({...copy(enemy),hp:1,enemyUid1074:'second-crypt-archer'});
  g.encDeck=[{id:'EN040',name:'Arrows of the Dead',type:'Ambush',a:'1 E041',b:'2 E041',c:'2 E041 + 1 E040',d:'2 E041 + 1 E044',reward:'1 Loot draw'}];
  g.lootDeck=['LT002'];
 }});
 const before=(await lyra.canonical()).data;
 const first=damagePacket(before.game,1,{weaponAttack:true});
 assert.equal(first.event.afterDamage,3);
 const payload={id:'morningstar-crypt-hit',changes:first.changes,enemyEvents1074:[first.event]};
 const malformed={...first.event,afterDamage:first.event.afterDamage+1};
 assert.equal((await lyra.rpc('COMBAT_COMMAND','',{changes:first.changes,enemyEvents1074:[malformed]})).type,'COMBAT_COMMAND_REJECTED');
 assert.equal((await aldric.rpc('COMBAT_COMMAND','',payload)).type,'COMBAT_COMMAND_REJECTED');
 assert.equal((await lyra.canonical()).data.game.lyra.hp,5);
 const pay=socket=>socket.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true});
 assert.equal((await pay(lyra)).type,'TURN_COMMAND_ACK');
 const killed=await lyra.rpc('COMBAT_COMMAND','',payload);
 assert.equal(killed.type,'COMBAT_COMMAND_ACK',killed.data.reason);
 assert.deepEqual(killed.data.divineResolve,[{hero:'Lyra',enemyId:first.event.enemyId,amount:2}]);
 let current=(await aldric.canonical()).data.game;
 assert.equal(current.lyra.hp,7);
 assert.equal(current.divineResolve1061.length,1);
 const firstScope=current.divineResolve1061;
 const sync=copy(before);
 sync.game.divineResolve1061=['forged-scope'];
 assert.equal((await patch(aldric,sync)).type,'STATE');
 current=(await lyra.canonical()).data.game;
 assert.deepEqual(current.divineResolve1061,firstScope);
 assert.equal(current.lyra.hp,7);
 assert.equal((await lyra.rpc('COMBAT_COMMAND','',payload)).data.duplicate,true);
 const second=await lyra.rpc('MECHANICS_COMMAND','DAMAGE_CONSUMABLE_1089',{itemKey:'loot:LT020',enemyId:one(current).roomEnemyId3301});
 assert.equal(second.type,'MECHANICS_COMMAND_ACK',second.data.reason);
 assert.equal(second.data.result.killed,true);
 assert.equal(second.data.result.divineResolve,undefined);
 assert.equal((await aldric.canonical()).data.game.lyra.hp,7);

 lyra.ws.terminate();aldric.ws.terminate();
 const ended=once(processHandle,'exit');processHandle.kill('SIGTERM');await ended;await startServer();
 const resumed=await connect(name,'Lyra');await resumed.wait(resumed.send('JOIN',{}),message=>message.type==='ROOM_STATE');
 current=(await resumed.canonical()).data.game;
 assert.equal(current.lyra.hp,7);
 assert.deepEqual(current.divineResolve1061,firstScope);
 assert.equal((await resumed.rpc('COMBAT_COMMAND','',payload)).data.duplicate,true);
 if(current.roomAuthority3300?.turnHero!=='Lyra'){
  const resumedTurn=await resumed.rpc('TURN_COMMAND','CLAIM_TURN');
  assert.equal(resumedTurn.type,'TURN_COMMAND_ACK',resumedTurn.data.reason);
 }
 const draw=await resumed.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Search Card',origin:{x:0,y:0,hero:'Lyra'},fixedSeverity:1});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 assert.equal(draw.data.result.pending.card.id,'EN040');
 const encounterSerial33621=draw.data.result.pending.encounterSerial33621;
 const resolved=await resumed.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621});
 assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
 const actual=one((await resumed.canonical()).data.game);
 assert.equal(actual.hp,C.get('E041').hp);
 assert.equal(actual.roomDivineResolveEncounter1061,`ROOM-ENCOUNTER-${encounterSerial33621}`);
 assert.equal((await pay(resumed)).type,'TURN_COMMAND_ACK');
 const next=await hit(resumed,7,{weaponAttack:true});
 assert.equal(next.ack.type,'COMBAT_COMMAND_ACK',next.ack.data.reason);
 assert.deepEqual(next.ack.data.divineResolve,[{hero:'Lyra',enemyId:next.event.enemyId,amount:1}]);
 current=(await resumed.canonical()).data.game;
 assert.equal(current.lyra.hp,8);
 assert.deepEqual(current.divineResolve1061.slice(0,1),firstScope);
 assert.equal(current.divineResolve1061.length,2);
 assert.equal(current.inventory.Lyra.find(row=>row.id==='LT002')?.qty,1);
 assert.deepEqual(current.lootDeck,[]);
 assert.equal(current.activeEncounter320,null);
 assert.equal(Object.values(current.printedHazardCombat1070)[0].stage,'resolved');
});

test('Set Snare recovery requires the paid token, the actual lethal Enemy entry, and one phase commit',async()=>{
 const card={id:'H005-009',uid:'MORNINGSTAR-SNARE-CARD',name:'Set Snare',cost:1,speed:'Action'};
 const {a,b,name}=await room('E040',{owner:'Rowan',enemy:{hp:2,encounterToken:'snare-crypt'},setup(g){
  g.partyHeroes=['Rowan','Aldric'];g.activeHero='Rowan';
  Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
  g.heroRuntimeStates={Rowan:{hp:4,maxHp:10,x:0,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped.Rowan={Weapon:'EQ024',Accessory:[]};g.inventory.Rowan=[];
  g.tiles['2,0'].enemies=g.tiles['0,0'].enemies.splice(0);
 }});
 const arm=await a.rpc('MECHANICS_COMMAND','PLACE_SNARE',{cardUid:card.uid,tileKey:'1,0'});
 assert.equal(arm.type,'MECHANICS_COMMAND_ACK',arm.data.reason);
 assert.equal(arm.data.result.cost,1);
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const jobAt=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(jobAt,m=>m.type==='ROUND_RESOLVE')).data;
 const prior=(await a.canonical()).data,enemyId=one(prior.game).roomEnemyId3301;
 const proof={snareId:arm.data.result.snareId,enemyId,beforeHp:2,tileKey:'1,0',route:['2,0','1,0']};
 const sendProof=(socket,id,hit)=>socket.wait(socket.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:job.phaseTxnId,
  targetId:'Rowan',sourceHash1074:C.source.sha256,snareDivineResolve1061:hit}),m=>m.data?.id===id);
 assert.equal((await sendProof(b,'SNARE-FOREIGN-WORKER',proof)).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await sendProof(a,'SNARE-FORGED-LOCATION',{...proof,route:['0,0','1,0']})).data.divineResolve,null);
 assert.equal((await sendProof(a,'SNARE-FORGED-TOKEN',{...proof,snareId:'another-token'})).data.divineResolve,null);
 assert.equal((await sendProof(a,'SNARE-FORGED-HEALTH',{...proof,beforeHp:1})).data.divineResolve,null);
 const result=await sendProof(a,'SNARE-REAL-ENTRY',proof),reward=result.data.divineResolve;
 assert.equal(result.type,'ENEMY_CHOICE_RESULT1074');
 assert.deepEqual(reward,{hero:'Rowan',enemyId,used:true,heal:2,encounter:reward?.encounter});
 assert.ok(reward.encounter);
 assert.deepEqual((await sendProof(a,'SNARE-REPEATED-SAME',proof)).data.divineResolve,reward);
 const state=copy(prior);
 Object.assign(state.game,{round:prior.game.round+1,phase:'Hero Phase',heroKills3259:{Rowan:1,Aldric:0}});
 state.game.heroRuntimeStates.Rowan.hp=6;
 state.game.divineResolve1061=[reward.encounter];
 state.game.tiles['2,0'].enemies=[];
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/consume the resolved Set Snare/);
 delete state.game.tiles['1,0'].snare32526;
 delete state.game.divineResolve1061;
 assert.match((await commit()).data.reason,/Divine Resolve from Set Snare/);
 state.game.divineResolve1061=[reward.encounter];
 const ack=await commit();
 assert.equal(ack.type,'ROUND_RESOLVE_ACK',ack.data.reason);
 const saved=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.equal(saved.heroRuntimeStates.Rowan.hp,6);
 assert.equal(saved.heroRuntimeStates.Rowan.discard[0].uid,card.uid);
 assert.deepEqual(saved.divineResolve1061,[reward.encounter]);
 assert.equal(saved.tiles['1,0'].snare32526,undefined);
 assert.equal((await sendProof(a,'SNARE-STALE-ENTRY',proof)).type,'ENEMY_CHOICE_REJECTED1074');
});

test('A canonical Maul Push into Rowan’s armed Snare credits Rowan and recovers outside the Enemy phase',async()=>{
 const Maul=require('../public/maul-of-the-mountain-1061.js');
 const card={id:'H005-009',uid:'MORNINGSTAR-FORCED-SNARE-CARD',name:'Set Snare',cost:1,speed:'Action'};
 const {a:rowan,b:lyra}=await room('E040',{owner:'Rowan',peer:'Lyra',enemy:{hp:3,encounterToken:'forced-snare-crypt'},setup(g){
  g.partyHeroes=['Rowan','Lyra'];g.activeHero='Rowan';
  Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
  g.heroRuntimeStates={Rowan:{hp:4,maxHp:10,x:0,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped.Rowan={Weapon:'EQ024',Accessory:[]};g.inventory.Rowan=[];g.equipped.Lyra.Weapon='EQ023';
 }});
 const arm=await rowan.rpc('MECHANICS_COMMAND','PLACE_SNARE',{cardUid:card.uid,tileKey:'1,0'});
 assert.equal(arm.type,'MECHANICS_COMMAND_ACK',arm.data.reason);
 assert.equal((await rowan.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await lyra.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 assert.equal((await lyra.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'maul-attack-payment'})).type,'TURN_COMMAND_ACK');
 const strike=await hit(lyra,1,{weaponAttack:true,maulAttack1061:{weapon:'EQ023'}});
 assert.equal(strike.ack.type,'COMBAT_COMMAND_ACK',strike.ack.data.reason);
 const before=(await rowan.canonical()).data.game,[offer]=Maul.pending(before,'Lyra');
 assert.ok(offer);assert.equal(one(before).hp,2);
 const push=await lyra.rpc('MECHANICS_COMMAND','MAUL_PUSH_1061',{offerId:offer.id,destination:'1,0'});
 assert.equal(push.type,'MECHANICS_COMMAND_ACK',push.data.reason);
 assert.equal(push.data.result.moved,true);
 const after=(await rowan.canonical()).data.game;
 assert.equal(one(after),undefined);
 assert.equal(after.heroRuntimeStates.Rowan.hp,6);
 assert.equal(after.lyra.hp,before.lyra.hp);
 assert.equal(after.heroKills3259.Rowan,1);
 assert.equal(after.divineResolve1061.length,1);
 assert.equal(after.tiles['1,0'].snare32526,undefined);
});

test('Mira’s zero-Action Countermeasure authorizes one real entering Enemy and preserves the Vampire proof across rollback',async()=>{
 const Rule=require('../public/automatic-countermeasure-1061.js');
 const card={id:Rule.cardId,uid:'owned-countermeasure-room-card',name:'Automatic Countermeasure',cost:0,speed:'Reaction'};
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:'Mira',enemy:{hp:2},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Aldric','Mira'];g.activeHero='Aldric';g.hero={x:2,y:0};
  g.equipped.Mira={Weapon:'EQ007',Accessory:[]};g.inventory.Mira=[];
  g.heroRuntimeStates={Mira:{hp:4,maxHp:9,x:1,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const prior=(await a.canonical()).data,trial=copy(prior.game),enemy=one(trial),route=['0,0','1,0'];
 W.activationStart(trial,enemy);
 const turn=enemy.enemyState1074.activationToken,enemyId=enemy.roomEnemyId3301;
 assert.equal(W.moveUnit(trial,{type:'moveEnemy',targetUid:enemyId,toKey:'1,0'}),true);
 const local=Rule.offer(trial,enemy,route,turn,card.uid);
 const evidence={...local,route,enemyHp:2,heroHp:4},choiceId='MIRA-ENTRANT-EXACT';
 const send=(socket,id,proof)=>socket.send('ENEMY_CHOICE_REQUEST1074',{id,targetId:'Mira',phaseTxnId:job.phaseTxnId,
  sourceHash1074:C.source.sha256,automaticCountermeasure1061:proof});
 const result=(socket,id,proof)=>socket.wait(send(socket,id,proof),m=>m.data?.id===id);
 assert.equal((await result(b,'MIRA-WRONG-RESOLVER',evidence)).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await result(a,'MIRA-WRONG-EDGE',{...evidence,route:['0,0','2,0']})).data.optionId,'decline');
 assert.equal((await result(a,'MIRA-WRONG-HEALTH',{...evidence,enemyHp:3})).data.optionId,'decline');
 const observed=b.messages.length;send(a,choiceId,evidence);
 const offer=(await b.wait(observed,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===choiceId)).data;
 assert.equal(offer.hero,'Mira');assert.equal(offer.fallback,false);
 const select={id:choiceId,optionId:'countermeasure'};
 assert.equal((await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',select),m=>m.type==='ENEMY_CHOICE_REJECTED1074')).data.id,choiceId);
 const acceptedAt=a.messages.length;b.send('ENEMY_CHOICE_RESPONSE1074',select);
 const response=(await a.wait(acceptedAt,m=>m.data?.id===choiceId&&m.type==='ENEMY_CHOICE_RESULT1074')).data;
 const receipt=response.automaticCountermeasure1061;
 assert.equal(receipt.enemyId,enemyId);assert.equal(receipt.damage,2);assert.equal(receipt.credited,true);
 assert.deepEqual(receipt.vampiric.effects.lifeDrain,{turn,healed:1});
 assert.equal((await result(a,'MIRA-REPEAT-ENTRY',evidence)).data.optionId,'decline');
 const state=copy(prior);state.game=trial;
 assert.deepEqual(Rule.play(trial,enemy,route,turn,card.uid),receipt);
 const actions=trial.heroRuntimeStates.Mira.actions;
 Object.assign(trial,{round:2,phase:'Hero Phase'});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/exact approved Automatic Countermeasure/);
 trial[Rule.proofField]={[choiceId]:receipt};
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/Automatic Countermeasure could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 const rolledBack=(await b.canonical()).data.game;
 assert.equal(one(rolledBack).hp,2);assert.equal(rolledBack.heroRuntimeStates.Mira.hp,4);
 assert.equal(rolledBack.heroRuntimeStates.Mira.hand[0].uid,card.uid);
 assert.equal((await commit()).type,'ROUND_RESOLVE_ACK');
 const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(one(saved),undefined);assert.equal(saved.heroRuntimeStates.Mira.hp,5);assert.equal(saved.heroKills3259.Mira,1);
 assert.equal(saved.heroRuntimeStates.Mira.discard[0].uid,card.uid);
 assert.equal(actions,prior.game.heroRuntimeStates.Mira.actions);assert.equal(W.buffs(saved,'Mira','attack'),1);
 assert.equal(saved[Rule.proofField],undefined);
});

for(const guarded of [false,true])test(`Mira’s authenticated Bloodletter Countermeasure preserves ${guarded?'consumed Ward':'lasting Bleeding'} across rollback`,async()=>{
 const Rule=require('../public/automatic-countermeasure-1061.js');
 const card={id:Rule.cardId,uid:'owned-countermeasure-room-card',name:'Automatic Countermeasure',cost:0,speed:'Reaction'};
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:'Mira',enemy:{hp:6,conditions:guarded?['Ward']:[]},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Aldric','Mira'];g.activeHero='Aldric';g.hero={x:2,y:0};
  g.equipped.Mira={Weapon:'EQ019',Accessory:[]};g.inventory.Mira=[];
  g.heroRuntimeStates={Mira:{hp:4,maxHp:9,x:1,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const prior=(await a.canonical()).data,trial=copy(prior.game),enemy=one(trial),route=['0,0','1,0'];
 W.activationStart(trial,enemy);
 const turn=enemy.enemyState1074.activationToken,enemyId=enemy.roomEnemyId3301;
 assert.equal(W.moveUnit(trial,{type:'moveEnemy',targetUid:enemyId,toKey:'1,0'}),true);
 const local=Rule.offer(trial,enemy,route,turn,card.uid);
 const evidence={...local,route,enemyHp:6,heroHp:4},choiceId='MIRA-ENTRANT-EXACT';
 const send=(socket,id,proof)=>socket.send('ENEMY_CHOICE_REQUEST1074',{id,targetId:'Mira',phaseTxnId:job.phaseTxnId,
  sourceHash1074:C.source.sha256,automaticCountermeasure1061:proof});
 const result=(socket,id,proof)=>socket.wait(send(socket,id,proof),m=>m.data?.id===id);
 assert.equal((await result(b,'MIRA-WRONG-RESOLVER',evidence)).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await result(a,'MIRA-WRONG-EDGE',{...evidence,route:['0,0','2,0']})).data.optionId,'decline');
 assert.equal((await result(a,'MIRA-WRONG-HEALTH',{...evidence,enemyHp:7})).data.optionId,'decline');
 const observed=b.messages.length;send(a,choiceId,evidence);
 const offer=(await b.wait(observed,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===choiceId)).data;
 assert.equal(offer.hero,'Mira');assert.equal(offer.fallback,false);
 const select={id:choiceId,optionId:'countermeasure'};
 assert.equal((await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',select),m=>m.type==='ENEMY_CHOICE_REJECTED1074')).data.id,choiceId);
 const acceptedAt=a.messages.length;b.send('ENEMY_CHOICE_RESPONSE1074',select);
 const response=(await a.wait(acceptedAt,m=>m.data?.id===choiceId&&m.type==='ENEMY_CHOICE_RESULT1074')).data;
 const receipt=response.automaticCountermeasure1061;
 assert.equal(receipt.enemyId,enemyId);assert.equal(receipt.damage,2);assert.equal(receipt.credited,false);
 assert.deepEqual(receipt.deepWounds,{enemyId,applied:!guarded,wardSpent:guarded,rolls:{}});
 assert.equal((await result(a,'MIRA-REPEAT-ENTRY',evidence)).data.optionId,'decline');
 const state=copy(prior);state.game=trial;
 assert.deepEqual(Rule.play(trial,enemy,route,turn,card.uid,{deepWounds:true,deepWoundsRolls1061:receipt.deepWounds.rolls}),receipt);
 const actions=trial.heroRuntimeStates.Mira.actions;
 Object.assign(trial,{round:2,phase:'Hero Phase'});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/exact approved Automatic Countermeasure/);
 trial[Rule.proofField]={[choiceId]:receipt};
 enemy.conditions=guarded?['Ward']:[];
 assert.match((await commit()).data.reason,/approved Bloodletter Axe effects/);
 enemy.conditions=guarded?[]:['Bleeding'];
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/Bloodletter Axe could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 const rolledBack=(await b.canonical()).data.game;
 assert.equal(one(rolledBack).hp,6);assert.equal(rolledBack.heroRuntimeStates.Mira.hp,4);
 assert.equal(rolledBack.heroRuntimeStates.Mira.hand[0].uid,card.uid);
 assert.equal((await commit()).type,'ROUND_RESOLVE_ACK');
 const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(one(saved).hp,4);assert.equal(saved.heroRuntimeStates.Mira.hp,4);
 assert.deepEqual(one(saved).conditions,guarded?[]:['Bleeding']);
 assert.equal(one(saved).statusDurations33628?.Bleeding?.duration,guarded?undefined:'Until removed.');
 assert.equal(saved.heroRuntimeStates.Mira.discard[0].uid,card.uid);
 assert.equal(actions,prior.game.heroRuntimeStates.Mira.actions);
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const resumed=await connect(name,'Mira');
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 assert.deepEqual(one((await resumed.canonical()).data.game).conditions,one(saved).conditions);
 assert.equal(saved[Rule.proofField],undefined);
});

test('Enemy-turn Tidal Pull uses Mira’s approved Countermeasure damage and exact owner choice',async()=>{
 const reaction=require('../public/automatic-countermeasure-1061.js'),trident=require('../public/trident-of-the-tides-1061.js');
 const card={id:reaction.cardId,uid:'trident-enemy-reaction',name:'Automatic Countermeasure',cost:0,speed:'Reaction'};
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:'Mira',enemy:{hp:4},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Aldric','Mira'];g.activeHero='Aldric';g.hero={x:2,y:0};
  g.equipped.Mira={Weapon:trident.id,Accessory:[]};g.inventory.Mira=[];
  g.heroRuntimeStates={Mira:{hp:8,maxHp:9,x:1,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const phaseAt=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(phaseAt,m=>m.type==='ROUND_RESOLVE')).data;
 const initial=(await a.canonical()).data,trial=copy(initial.game),enemy=one(trial),route=['0,0','1,0'];
 trial.phase='World Phase';
 W.activationStart(trial,enemy);
 const turn=enemy.enemyState1074.activationToken,enemyId=enemy.roomEnemyId3301;
 assert.equal(W.moveUnit(trial,{type:'moveEnemy',targetUid:enemyId,toKey:'1,0'}),true);
 const local=reaction.offer(trial,enemy,route,turn,card.uid);
 const req=(socket,id,fields)=>socket.send('ENEMY_CHOICE_REQUEST1074',{id,targetId:'Mira',sourceUid:enemyId,
  phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,...fields});
 const result=(socket,id,fields)=>socket.wait(req(socket,id,fields),m=>m.data?.id===id);
 const attackId='MIRA-TRIDENT-CARD',tidalId='MIRA-TRIDENT-CHOICE',tidal={phaseTidalPull1061:{countermeasureId:attackId}};
 assert.equal((await result(a,'NO-DAMAGE-COMMIT',tidal)).type,'ENEMY_CHOICE_REJECTED1074');
 let observed=b.messages.length;
 req(a,attackId,{automaticCountermeasure1061:{...local,route,enemyHp:4,heroHp:8}});
 await b.wait(observed,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===attackId);
 let approval=a.messages.length;b.send('ENEMY_CHOICE_RESPONSE1074',{id:attackId,optionId:'countermeasure'});
 const agreed=(await a.wait(approval,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===attackId)).data;
 assert.equal(agreed.tidalPullOffered,true);
 assert.deepEqual(reaction.play(trial,enemy,route,turn,card.uid),agreed.automaticCountermeasure1061);
 trial[reaction.proofField]={[attackId]:agreed.automaticCountermeasure1061};
 assert.equal(enemy.hp,2);
 assert.equal((await result(b,'OWNER-IS-NOT-WORKER',tidal)).type,'ENEMY_CHOICE_REJECTED1074');
 observed=b.messages.length;req(a,tidalId,tidal);
 const offer=(await b.wait(observed,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===tidalId)).data;
 assert.equal(offer.ability,'EQ034.TidalPull');assert.equal(offer.fallback,false);
 assert.deepEqual(offer.options.map(row=>row.id),['decline','2,0','0,0']);
 const answer=(socket,optionId)=>socket.wait(socket.send('ENEMY_CHOICE_RESPONSE1074',{id:tidalId,optionId}),m=>m.data?.id===tidalId);
 assert.equal((await answer(a,'0,0')).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await answer(b,'2,1')).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await result(a,'MIRA-TRIDENT-FRESH-ID',tidal)).type,'ENEMY_CHOICE_REJECTED1074');
 approval=a.messages.length;b.send('ENEMY_CHOICE_RESPONSE1074',{id:tidalId,optionId:'0,0'});
 const moved=(await a.wait(approval,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===tidalId)).data.phaseTidalPull1061;
 assert.deepEqual(moved,{enemyId,destination:'0,0',turn});
 const pending=trident.record(trial,'Mira',enemy,{eventId:`${attackId}:tidal`,hpBefore:4,enemyTurn:turn});
 const finish=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state:{...initial,game:{...trial,round:2,phase:'Hero Phase'}}}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await finish()).data.reason,/must apply the chosen Tidal Pull movement/);
 assert.equal(trident.decide(trial,'Mira',{offerId:pending.id,destination:moved.destination},{enemyTurn:turn}).moved,true);
 assert.match((await finish()).data.reason,/must commit the approved Tidal Pull choice/);
 trial[trident.phaseProofField]={[attackId]:moved};
 assert.equal((await finish()).type,'ROUND_RESOLVE_ACK');
 const saved=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.equal(saved.tiles['0,0'].enemies[0].hp,2);
 assert.equal(saved.tiles['0,0'].enemies[0].roomEnemyId3301,enemyId);assert.deepEqual(saved.tiles['1,0'].enemies,[]);
 assert.equal(saved.heroRuntimeStates.Mira.hp,8);assert.deepEqual(saved.heroRuntimeStates.Mira.discard,[card]);
 assert.equal(saved[trident.phaseProofField],undefined);
});

test('Mira may interrupt Earthbreaker’s forced entry on another Hero’s turn through rejoin and rollback',async()=>{
 const Rule=require('../public/automatic-countermeasure-1061.js'),maul=require('../public/maul-of-the-mountain-1061.js');
 const card={id:Rule.cardId,uid:'mira-earthbreaker-card',name:'Automatic Countermeasure',cost:0,speed:'Reaction'};
 const {a,b,name}=await room('E001',{peer:'Mira',enemy:{hp:6},setup(g){
  g.partyHeroes=['Lyra','Mira'];g.equipped.Lyra.Weapon='EQ023';g.equipped.Mira={Weapon:'EQ007',Accessory:[]};g.inventory.Mira=[];
  g.heroRuntimeStates={Mira:{hp:4,maxHp:9,x:1,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'maul-attack-payment'})).type,'TURN_COMMAND_ACK');
 const attack=await hit(a,4,{weaponAttack:true,maulAttack1061:{weapon:'EQ023'}});
 assert.equal(attack.ack.type,'COMBAT_COMMAND_ACK',attack.ack.data.reason);
 const hitState=(await a.canonical()).data.game,[offer]=maul.pending(hitState,'Lyra');
 const enemyId=one(hitState).roomEnemyId3301;
 assert.equal(one(hitState).hp,2);assert.ok(offer);
 assert.equal(Rule.pendingForced(hitState),null);
 const push={id:'mira-earthbreaker-push',offerId:offer.id,destination:'1,0'};
 const pushed=await a.rpc('MECHANICS_COMMAND','MAUL_PUSH_1061',push);
 assert.equal(pushed.type,'MECHANICS_COMMAND_ACK',pushed.data.reason);
 assert.equal(pushed.data.result.countermeasurePending,true);
 const afterPush=(await b.canonical()).data.game,entry=Rule.pendingForced(afterPush);
 assert.equal(entry.enemyId,enemyId);assert.equal(entry.cardUid,card.uid);
 assert.equal(afterPush.tiles['1,0'].enemies[0].hp,2);
 assert.equal(afterPush.heroRuntimeStates.Mira.hand[0].uid,card.uid);
 assert.equal(afterPush.roomAuthority3300.turnHero,'Lyra');
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_REJECTED');
 assert.equal((await a.rpc('MECHANICS_COMMAND','MAUL_PUSH_1061',push)).data.duplicate,true);
 const answer={id:'mira-earthbreaker-answer',entryId:entry.entryId,accept:true};
 assert.equal((await a.rpc('MECHANICS_COMMAND',Rule.forcedChoice,answer)).type,'MECHANICS_COMMAND_REJECTED');
 b.ws.terminate();await pause(40);
 const resumed=await connect(name,'Mira');
 await resumed.wait(resumed.send('JOIN',{}),message=>message.type==='ROOM_STATE');
 assert.deepEqual(Rule.pendingForced((await resumed.canonical()).data.game),entry);
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await resumed.rpc('MECHANICS_COMMAND',Rule.forcedChoice,answer)).data.reason,/Automatic Countermeasure could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 const rolledBack=(await a.canonical()).data.game;
 assert.deepEqual(Rule.pendingForced(rolledBack),entry);assert.equal(one(rolledBack).hp,2);
 assert.equal(rolledBack.heroRuntimeStates.Mira.hp,4);
 const accepted=await resumed.rpc('MECHANICS_COMMAND',Rule.forcedChoice,answer);
 assert.equal(accepted.type,'MECHANICS_COMMAND_ACK',accepted.data.reason);
 assert.equal(accepted.data.result.countermeasure.damage,2);
 const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(one(saved),undefined);assert.equal(saved.heroKills3259.Mira,1);
 assert.equal(saved.heroRuntimeStates.Mira.hp,5);assert.equal(saved.heroRuntimeStates.Mira.actions,0);
 assert.deepEqual(saved.heroRuntimeStates.Mira.discard,[card]);assert.equal(W.buffs(saved,'Mira','attack'),1);
 assert.equal(Rule.pendingForced(saved),null);
 assert.equal((await resumed.rpc('MECHANICS_COMMAND',Rule.forcedChoice,answer)).data.duplicate,true);
});

test('Tidal Pull spends only the verified legal move and pauses for Mira on the exact new entry',async()=>{
 const rule=require('../public/trident-of-the-tides-1061.js'),reaction=require('../public/automatic-countermeasure-1061.js');
 const card={id:reaction.cardId,uid:'trident-entry-reaction',name:'Automatic Countermeasure',cost:0,speed:'Reaction'};
 const {a,b,name}=await room('E001',{peer:'Mira',enemy:{hp:4},setup(g,enemy){
  g.partyHeroes=['Lyra','Mira'];g.equipped.Lyra.Weapon=rule.id;
  g.heroRuntimeStates={Mira:{hp:8,maxHp:9,x:1,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
  g.tiles['0,0'].enemies.push({...copy(enemy),enemyUid1074:'another-raider',hp:6});
 }});
 const damage=async amount=>{
  const attack=await hit(a,amount,{weaponAttack:true,attackerKind:'hero'});
  assert.equal(attack.ack.type,'COMBAT_COMMAND_ACK',attack.ack.data.reason);
 };
 const pay=async()=>assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'paid-trident-attack',combatPending33621:true})).type,'TURN_COMMAND_ACK');
 await damage(0);
 assert.deepEqual(rule.pending((await a.canonical()).data.game),[]);
 await pay();await damage(1);
 const firstGame=(await b.canonical()).data.game,[first]=rule.pending(firstGame);
 const enemyId=firstGame.tiles['0,0'].enemies[0].roomEnemyId3301;
 assert.equal(firstGame.tiles['0,0'].enemies[0].hp,3);
 assert.deepEqual(first.moves.map(row=>[row.tileKey,row.direction]),[['1,0','Push']]);
 assert.match((await a.rpc('TURN_COMMAND','PASS')).data.reason,/Tidal Pull/);
 const answer=(actor,offer,destination,id)=>actor.rpc('MECHANICS_COMMAND',rule.op,{offerId:offer.id,destination,id});
 assert.equal((await answer(b,first,'1,0')).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await answer(a,first,'2,0')).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await answer(a,first,rule.decline)).data.result.declined,true);
 const declined=(await a.canonical()).data.game;
 assert.equal(declined[rule.field].used.Lyra,undefined);
 assert.equal(declined.tiles['0,0'].enemies[0].hp,3);
 await pay();await damage(1);
 const [second]=rule.pending((await a.canonical()).data.game);
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await answer(a,second,'1,0','tidal-push')).data.reason,/Tidal Pull choice could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 const held=(await b.canonical()).data.game;
 assert.deepEqual(rule.pending(held),[second]);assert.equal(held.tiles['0,0'].enemies[0].hp,2);
 const pushed=await answer(a,second,'1,0','tidal-push');
 assert.equal(pushed.type,'MECHANICS_COMMAND_ACK',pushed.data.reason);
 assert.equal(pushed.data.result.countermeasurePending,true);
 assert.equal((await answer(a,second,'1,0','tidal-push')).data.duplicate,true);
 const afterMove=(await b.canonical()).data.game,entry=reaction.pendingForced(afterMove);
 assert.equal(afterMove.tiles['1,0'].enemies[0].roomEnemyId3301,enemyId);
 assert.equal(afterMove[rule.field].used.Lyra,second.turn);
 assert.equal(entry.enemyId,enemyId);assert.equal(entry.cardUid,card.uid);
 const accepted=await b.rpc('MECHANICS_COMMAND',reaction.forcedChoice,{entryId:entry.entryId,accept:true});
 assert.equal(accepted.data.result.countermeasure.hpAfter,0);
 await pay();await damage(1);
 const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.deepEqual(rule.pending(saved),[]);assert.equal(saved.tiles['0,0'].enemies[0].hp,5);
 assert.equal(saved[rule.field].used.Lyra,second.turn);
 assert.deepEqual(saved.heroRuntimeStates.Mira.discard,[card]);assert.deepEqual(saved.tiles['1,0'].enemies,[]);
});

test('Tidal Pull can trigger on Aldric’s actual turn after Lyra already used it on hers in the same round',async()=>{
 const rule=require('../public/trident-of-the-tides-1061.js');
 const card={id:'H001-013',uid:'tidal-coordinated-strike',name:'Coordinated Strike',cost:2,speed:'Action'};
 const {a,b}=await room('E001',{setup(g,enemy){
  g.equipped.Lyra.Weapon=rule.id;g.heroHand=[card];
  g.tiles['0,0'].enemies.push({...copy(enemy),enemyUid1074:'tidal-grant-target'});
 }});
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true})).type,'TURN_COMMAND_ACK');
 const firstHit=await hit(a,1,{weaponAttack:true});
 assert.equal(firstHit.ack.type,'COMBAT_COMMAND_ACK',firstHit.ack.data.reason);
 const [first]=rule.pending((await a.canonical()).data.game);
 const firstPush=await a.rpc('MECHANICS_COMMAND',rule.op,{offerId:first.id,destination:'1,0'});
 assert.equal(firstPush.type,'MECHANICS_COMMAND_ACK',firstPush.data.reason);
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const grant=await authorizeCoordinated(b,a,card.uid,'tidal-grant');
 const granted=await hit(b,1,{weaponAttack:true,attackerKind:'hero',grant});
 assert.equal(granted.ack.type,'COMBAT_COMMAND_ACK',granted.ack.data.reason);
 await declineCoordinatedMove(b);
 const next=(await b.canonical()).data.game,[second]=rule.pending(next);
 assert.equal(next.round,1);assert.equal(second.turnHero,'Aldric');assert.equal(second.hero,'Lyra');
 assert.notEqual(second.turn,first.turn);
 assert.equal((await b.rpc('MECHANICS_COMMAND',rule.op,{offerId:second.id,destination:'1,0'})).type,'MECHANICS_COMMAND_REJECTED');
 const secondPush=await a.rpc('MECHANICS_COMMAND',rule.op,{offerId:second.id,destination:'1,0'});
 assert.equal(secondPush.type,'MECHANICS_COMMAND_ACK',secondPush.data.reason);
 assert.equal((await b.canonical()).data.game[rule.field].used.Lyra,second.turn);
});

for(const occupied of [false,true])test(`Flowing Armor ${occupied?'stays inactive with an Enemy present':'survives authenticated Pass, ally start, and rejoin'}`,async()=>{
 const {a,b,name}=await room('E001',{setup(g){
  g.equipped.Lyra.Weapon='EQ034';g.lyra.armor=2;
  if(!occupied)g.tiles['2,0'].enemies=g.tiles['0,0'].enemies.splice(0);
 }});
 const before=(await a.canonical()).data.game;
 assert.equal(W.buffs(before,'Lyra','armor'),0);
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const passed=(await b.canonical()).data.game;
 assert.equal(passed.round,before.round);assert.equal(passed.passedHeroes32521.Lyra,true);
 assert.equal(W.normalHero(passed,'Lyra').armor,occupied?2:3);
 const effect=passed.enemyRules1074.effects.find(row=>row.sourceId==='EQ034');
 if(occupied){assert.equal(effect,undefined);return;}
 assert.deepEqual({target:effect.targetId,amount:effect.amount,duration:effect.duration},
  {target:'Lyra',amount:1,duration:'startNextHeroActivation'});
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 a.ws.terminate();await pause(40);
 const resumed=await connect(name,'Lyra');
 await resumed.wait(resumed.send('JOIN',{}),message=>message.type==='ROOM_STATE');
 const restored=(await resumed.canonical()).data.game;
 assert.equal(restored.roomAuthority3300.turnHero,'Aldric');
 assert.equal(W.normalHero(restored,'Lyra').armor,3);
 assert.equal(W.buffs(restored,'Aldric','armor'),0);
});

test('Arcane Barrier authenticates Vaelis’s paid Reaction and its original attacker through room rollback and rejoin',async()=>{
 const Barrier=require('../public/arcane-barrier-1061.js');
 const card={id:Barrier.cardId,uid:'paid-barrier-room-card',name:'Arcane Barrier',cost:1,speed:'Reaction'};
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:'Vaelis',enemy:{hp:1},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Aldric','Vaelis'];g.activeHero='Aldric';g.tiles['0,0'].traits=['Arcane'];
  g.equipped.Vaelis={Weapon:'EQ007',Accessory:[]};g.inventory.Vaelis=[];
  g.heroRuntimeStates={Vaelis:{hp:4,maxHp:10,x:0,y:0,actions:1,conditions:[],deck:[],hand:[card],discard:[]}};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const prior=(await a.canonical()).data,enemy=one(prior.game),enemyId=enemy.roomEnemyId3301,choiceId='ARCANE-BARRIER-OFFER';
 const hitId=`${W.phaseToken(prior.game)}:${enemy.enemyUid1074}:1/1`;
 const offer={stage:'offer',cardUid:card.uid,enemyId,enemyKey:'0,0',defender:'Aldric',hitId};
 const send=(socket,id,witness)=>socket.send('ENEMY_CHOICE_REQUEST1074',{id,targetId:'Vaelis',phaseTxnId:job.phaseTxnId,
  sourceHash1074:C.source.sha256,arcaneBarrier1061:witness});
 const expected=(socket,id,witness)=>socket.wait(send(socket,id,witness),m=>m.data?.id===id);
 assert.equal((await expected(b,'BARRIER-FOREIGN-RESOLVER',offer)).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await expected(a,'BARRIER-FALSE-ORIGIN',{...offer,enemyKey:'1,0'})).data.optionId,'decline');
 const ownerAt=b.messages.length;send(a,choiceId,offer);
 const choice=(await b.wait(ownerAt,m=>m.data?.id===choiceId&&m.type==='ENEMY_CHOICE_OFFER1074')).data;
 assert.equal(choice.hero,'Vaelis');assert.equal(choice.fallback,false);
 const select={id:choiceId,optionId:'barrier'};
 assert.equal((await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',select),m=>m.type==='ENEMY_CHOICE_REJECTED1074')).data.id,choiceId);
 const accepted=a.messages.length;b.send('ENEMY_CHOICE_RESPONSE1074',select);
 assert.equal((await a.wait(accepted,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===choiceId)).data.arcaneBarrier1061.choiceId,choiceId);
 const settlement={stage:'settle',choiceId,hitId,resolved:true,enemyHp:1,heroHp:4};
 assert.equal((await expected(a,'BARRIER-WRONG-ATTACK',{...settlement,hitId:'other'})).type,'ENEMY_CHOICE_REJECTED1074');
 const proof=(await expected(a,'BARRIER-REAL-ATTACK',settlement)).data.arcaneBarrier1061;
 assert.equal(proof.defender,'Aldric');assert.equal(proof.enemyId,enemyId);assert.equal(proof.retaliation.damage,1);
 assert.equal(proof.retaliation.credited,true);assert.equal(proof.retaliation.heroHpAfter,5);
 assert.equal(proof.retaliation.vampiric.weapon,'EQ007');
 assert.deepEqual((await expected(a,'BARRIER-REPLAY',settlement)).data.arcaneBarrier1061,proof);
 assert.equal((await expected(a,'BARRIER-CHANGED-REPLAY',{...settlement,enemyHp:null})).type,'ENEMY_CHOICE_REJECTED1074');
 const state=copy(prior),game=state.game,caster=game.heroRuntimeStates.Vaelis;
 Object.assign(game,{round:2,phase:'Hero Phase',heroKills3259:{Vaelis:1}});
 game.tiles['0,0'].enemies=[];
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/exact approved Arcane Barrier/);
 game[Barrier.proofField]={[choiceId]:proof};
 assert.match((await commit()).data.reason,/physical Arcane Barrier/);
 caster.discard.push(caster.hand.shift());caster.actions--;caster.hp=5;
 assert.match((await commit()).data.reason,/approved Vampiric Longsword/);
 const effects=proof.retaliation.vampiric.effects;
 W.state(game).effects.push(effects.blood);(W.state(game).receipts.lifeDrain1061??={}).Vaelis=effects.lifeDrain.turn;
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/Arcane Barrier could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 const rolledBack=(await b.canonical()).data.game;
 assert.equal(one(rolledBack).hp,1);assert.equal(rolledBack.heroRuntimeStates.Vaelis.hp,4);
 assert.equal(rolledBack.heroRuntimeStates.Vaelis.hand[0].uid,card.uid);
 const done=await commit();assert.equal(done.type,'ROUND_RESOLVE_ACK',done.data.reason);
 const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(one(saved),undefined);assert.equal(saved.heroKills3259.Vaelis,1);
 assert.equal(saved.heroRuntimeStates.Vaelis.hp,5);assert.equal(saved.heroRuntimeStates.Vaelis.discard[0].uid,card.uid);
 assert.equal(W.buffs(saved,'Vaelis','attack'),1);assert.equal(saved[Barrier.proofField],undefined);
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const resumed=await connect(name,'Vaelis');
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 assert.equal((await resumed.canonical()).data.game.heroRuntimeStates.Vaelis.hp,5);
});

test('Unetched Apprentice’s Staff authorizes and saves a 0-Action Arcane Barrier in a real room phase',async()=>{
 const Barrier=require('../public/arcane-barrier-1061.js'),token='barrier-staff-live-encounter';
 const first={id:Barrier.cardId,uid:'staff-barrier-first',name:'Arcane Barrier',cost:1,speed:'Reaction',traits:'Arcane; Spell'};
 const second={...first,uid:'staff-barrier-second'};
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:'Vaelis',enemy:{encounterToken:token},setup(g,enemy){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Aldric','Vaelis'];g.activeHero='Aldric';g.activeEncounter320={token,id:'EN001'};
  g.equipped.Vaelis={Weapon:'EQ061',Accessory:[]};g.inventory.Vaelis=[];
  g.heroRuntimeStates={Vaelis:{hp:7,maxHp:7,x:0,y:0,actions:0,conditions:[],deck:[],hand:[first,second],discard:[]}};
  g.tiles['0,0'].enemies.push({...copy(enemy),enemyUid1074:'second-staff-raider'});
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-3,reason:'spend-before-reaction'})).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(0,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,body=game.heroRuntimeStates.Vaelis;
 assert.equal(body.actions,0);
 const [source,other]=game.tiles['0,0'].enemies,choiceId='STAFF-BARRIER-OFFER';
 const offer=(enemy,card)=>({stage:'offer',cardUid:card.uid,defender:'Aldric',
  enemyId:enemy.roomEnemyId3301,enemyKey:'0,0',hitId:`${W.phaseToken(game)}:${enemy.enemyUid1074}:1/1`});
 const send=(id,witness)=>a.send('ENEMY_CHOICE_REQUEST1074',{id,targetId:'Vaelis',phaseTxnId:job.phaseTxnId,
  sourceHash1074:C.source.sha256,arcaneBarrier1061:witness});
 const initial=offer(source,first);
 const at=b.messages.length;send(choiceId,initial);
 const prompt=(await b.wait(at,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===choiceId)).data;
 assert.equal(prompt.options.find(option=>option.id==='barrier').label,'Play Arcane Barrier (0 Actions)');
 const accepted=a.messages.length;
 b.send('ENEMY_CHOICE_RESPONSE1074',{id:choiceId,optionId:'barrier'});
 await a.wait(accepted,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===choiceId);
 const settled='STAFF-BARRIER-SETTLE';
 const proof=(await a.wait(send(settled,{stage:'settle',choiceId,hitId:initial.hitId,resolved:true,enemyHp:null,heroHp:7}),
  m=>m.data?.id===settled)).data.arcaneBarrier1061;
 assert.equal(proof.cost,0);
 assert.equal(proof.staffEncounter,token);
 const another='STAFF-BARRIER-NEXT';
 assert.equal((await a.wait(send(another,offer(other,second)),m=>m.data?.id===another)).data.optionId,'decline');
 Object.assign(game,{round:2,phase:'Hero Phase'});
 game[Barrier.proofField]={[choiceId]:proof};
 body.discard.push(body.hand.shift());
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 const done=await commit();assert.equal(done.type,'ROUND_RESOLVE_ACK',done.data.reason);
 const saved=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.equal(saved.heroRuntimeStates.Vaelis.apprenticeStaffUsedEncounter32611,token);
 assert.equal(saved.heroRuntimeStates.Vaelis.discard[0].uid,first.uid);
 assert.equal(saved.heroRuntimeStates.Vaelis.hand[0].uid,second.uid);
 assert.equal(saved[Barrier.proofField],undefined);
});

test('Enemy-turn Tidal Pull follows Vaelis’s owner-approved Arcane Barrier damage against its surviving attacker',async()=>{
 const barrier=require('../public/arcane-barrier-1061.js'),trident=require('../public/trident-of-the-tides-1061.js');
 const card={id:barrier.cardId,uid:'tidal-arcane-barrier',name:'Arcane Barrier',cost:1,speed:'Reaction'};
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:'Vaelis',enemy:{hp:3},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Aldric','Vaelis'];g.activeHero='Aldric';g.tiles['0,0'].traits=['Arcane'];
  g.equipped.Vaelis={Weapon:trident.id,Accessory:[]};g.inventory.Vaelis=[];
  g.heroRuntimeStates={Vaelis:{hp:8,maxHp:10,x:0,y:0,actions:1,conditions:[],deck:[],hand:[card],discard:[]}};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const pendingPhase=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(pendingPhase,m=>m.type==='ROUND_RESOLVE')).data;
 const state=copy((await a.canonical()).data),game=state.game,enemy=one(game),enemyId=enemy.roomEnemyId3301;
 game.phase='World Phase';W.activationStart(game,enemy);
 const turn=enemy.enemyState1074.activationToken,hitId=`${turn}/1`,choiceId='VAELIS-TRIDENT-BARRIER',tidalId='VAELIS-TRIDENT-MOVE';
 const request=(socket,id,detail)=>socket.send('ENEMY_CHOICE_REQUEST1074',{id,targetId:'Vaelis',sourceUid:enemyId,
  phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,...detail});
 const tidal={phaseTidalPull1061:{sourceId:choiceId}},barrierOffer={arcaneBarrier1061:{stage:'offer',cardUid:card.uid,enemyId,
  enemyKey:'0,0',defender:'Aldric',hitId}};
 let offered=b.messages.length;request(a,choiceId,barrierOffer);
 await b.wait(offered,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===choiceId);
 let accepted=a.messages.length;b.send('ENEMY_CHOICE_RESPONSE1074',{id:choiceId,optionId:'barrier'});
 await a.wait(accepted,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===choiceId);
 const early=request(a,'BARRIER-WITHOUT-DAMAGE',tidal);
 assert.equal((await a.wait(early,m=>m.data?.id==='BARRIER-WITHOUT-DAMAGE')).type,'ENEMY_CHOICE_REJECTED1074');
 const settlement=request(a,'BARRIER-DAMAGED-ATTACKER',{arcaneBarrier1061:{stage:'settle',choiceId,hitId,resolved:true,enemyHp:3,heroHp:8}});
 const answer=(await a.wait(settlement,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id==='BARRIER-DAMAGED-ATTACKER')).data;
 assert.equal(answer.tidalPullOffered,true);
 const actionsBeforeBarrier=game.heroRuntimeStates.Vaelis.actions;
 const cast=barrier.play(game,'Aldric',card.uid);
 assert.equal(game.heroRuntimeStates.Vaelis.actions,actionsBeforeBarrier-1);
 const counter=barrier.retaliate(game,enemy,{...cast,enemyId});
 assert.deepEqual(counter,answer.arcaneBarrier1061.retaliation);assert.equal(enemy.hp,2);
 game[barrier.proofField]={[choiceId]:answer.arcaneBarrier1061};
 offered=b.messages.length;request(a,tidalId,tidal);
 const offer=(await b.wait(offered,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===tidalId)).data;
 assert.equal(offer.hero,'Vaelis');assert.equal(offer.ability,'EQ034.TidalPull');
 assert.deepEqual(offer.options.map(option=>option.id),['decline','1,0']);
 const rejected=a.send('ENEMY_CHOICE_RESPONSE1074',{id:tidalId,optionId:'1,0'});
 assert.equal((await a.wait(rejected,m=>m.data?.id===tidalId)).type,'ENEMY_CHOICE_REJECTED1074');
 accepted=a.messages.length;b.send('ENEMY_CHOICE_RESPONSE1074',{id:tidalId,optionId:'1,0'});
 const move=(await a.wait(accepted,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===tidalId)).data;
 assert.equal(move.answeredBy,'Vaelis');assert.deepEqual(move.phaseTidalPull1061,{enemyId,destination:'1,0',turn});
 const planned=trident.record(game,'Vaelis',enemy,{eventId:`${choiceId}:tidal`,hpBefore:counter.hpBefore,enemyTurn:turn});
 assert.ok(planned);
 const finish=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state:{...state,game:{...game,round:2,phase:'Hero Phase'}}}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await finish()).data.reason,/must apply the chosen Tidal Pull movement/);
 assert.equal(trident.decide(game,'Vaelis',{offerId:planned.id,destination:'1,0'},{enemyTurn:turn}).moved,true);
 assert.match((await finish()).data.reason,/must commit the approved Tidal Pull choice/);
 game[trident.phaseProofField]={[choiceId]:move.phaseTidalPull1061};
 const done=await finish();assert.equal(done.type,'ROUND_RESOLVE_ACK',done.data.reason);
 const saved=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.equal(saved.tiles['1,0'].enemies[0].hp,2);assert.equal(saved.tiles['1,0'].enemies[0].roomEnemyId3301,enemyId);
 assert.deepEqual(saved.heroRuntimeStates.Vaelis.discard,[card]);
});

for(const [weapon,usedBefore] of [['EQ070',false],['EQ122',false],['EQ122',true]])test(
 `${weapon} authenticates the physical Static Reprisal payment${usedBefore?' after the Round’s Static Focus was used':' and exact secondary damage'}`,async()=>{
 const hero='Malachar',card={id:'H011-018',uid:'wand-static-reprisal-copy',name:'Static Reprisal',cost:1,speed:'Reaction',traits:'Arcane; Lightning; Spell'};
 const lance={id:'H011-002',uid:'paid-lightning-lance',name:'Lightning Lance',cost:2,speed:'Action',traits:'Arcane; Lightning; Spell; Evocation'};
 const {a,b,name}=await room('E093',{owner:'Aldric',peer:hero,enemy:{hp:20,max:20},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Aldric',hero];g.activeHero='Aldric';g.hero={x:2,y:0};
  g.equipped[hero]={Weapon:weapon,Accessory:[]};g.inventory[hero]=[];
  g.heroRuntimeStates={[hero]:{hp:12,maxHp:12,x:0,y:0,actions:1,conditions:[],deck:[],hand:usedBefore?[card,lance]:[card],discard:[]}};
  const raider=C.get('E001');
  for(const [uid,hp] of [['wand-reprisal-first',10],['wand-reprisal-second',8]])
   g.tiles['0,0'].enemies.push({...copy(raider),enemyUid1074:uid,enemyId:'E001',hp,max:hp,conditions:[],enemyState1074:{}});
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 if(usedBefore){
  const paid=await b.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2,reason:'card-action-payment'});
  assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
  const board=(await a.canonical()).data.game,other=board.tiles['0,0'].enemies[2];
  const lanceHit=damagePacket(board,3,{attackerId:hero,damageType:'Lightning',equipmentCard1061:lance.id,
   arcLightningCardUid1061:lance.uid,arcLightningTarget1061:other.roomEnemyId3301});
  const used=await b.rpc('COMBAT_COMMAND','',{id:'EQ122-ROUND-LIGHTNING-LANCE',changes:lanceHit.changes,enemyEvents1074:[lanceHit.event]});
  assert.equal(used.type,'COMBAT_COMMAND_ACK',used.data.reason);
  assert.equal(W.staticFocusUsed((await a.canonical()).data.game,hero),true);
 }
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const state=copy((await a.canonical()).data),game=state.game,[enemy,first,second]=game.tiles['0,0'].enemies,enemyId=enemy.roomEnemyId3301;
 game.phase='World Phase';W.activationStart(game,enemy);
 const hitId=enemy.enemyState1074.activationToken+'/1';
 const hit={heroHpBefore:12,heroHpAfter:9,heroKey:'0,0',enemyKey:'0,0',attackResolved:true};
 const request=(id,stage,detail)=>a.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:job.phaseTxnId,
  sourceHash1074:C.source.sha256,sourceUid:enemyId,targetId:hero,postDamageCounter1061:{stage,cardUid:card.uid,hitId,...detail}});
 const offerId='WAND-PHYSICAL-STATIC-OFFER',observed=b.messages.length;
 const source=request(offerId,'offer',{hit});
 const offered=(await b.wait(observed,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===offerId)).data;
 assert.equal(offered.hero,hero);
 assert.equal(offered.options[0].label,'Use Static Reprisal (1 Action)');
 b.send('ENEMY_CHOICE_RESPONSE1074',{id:offerId,optionId:'counter'});
 const approved=(await a.wait(source,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===offerId)).data;
 assert.equal(approved.answeredBy,hero);
 assert.equal(approved.apprenticePayment1061,undefined);
 const badId='WAND-STATIC-NO-DAMAGE';
 assert.match((await a.wait(request(badId,'settle',{}),m=>m.data?.id===badId)).data.reason,/direct Lightning damage receipt/);
 const attack={attackerId:hero,isAttack:false,weaponAttack:false,ranged:false,damageType:'Lightning',eventId:'WAND-AUTHENTICATED-LIGHTNING'};
 const hpBefore=usedBefore?17:20;
 const strike={enemyId,enemyHpBefore:hpBefore,enemyHpAfter:hpBefore-2,incoming:2,afterDamage:2,beforeState:copy(enemy.enemyState1074),heroConditions:[],enemyConditions:[],attack};
 const settleId='WAND-STATIC-CANONICAL-DAMAGE',beforeChoice=b.messages.length;
 const at=request(settleId,'settle',{strike,arcLightningRoutes1061:{}});
 if(!usedBefore){
  const targetOffer=(await b.wait(beforeChoice,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===settleId)).data;
  assert.equal(targetOffer.ability,weapon==='EQ122'?'EQ122.StaticFocus':'EQ070.ArcLightning');
  assert.deepEqual(targetOffer.options.map(option=>option.id),[first.roomEnemyId3301,second.roomEnemyId3301]);
  const refused=a.send('ENEMY_CHOICE_RESPONSE1074',{id:settleId,optionId:first.roomEnemyId3301});
  assert.equal((await a.wait(refused,m=>m.data.id===settleId)).type,'ENEMY_CHOICE_REJECTED1074');
  b.send('ENEMY_CHOICE_RESPONSE1074',{id:settleId,optionId:second.roomEnemyId3301});
  const settled=(await a.wait(at,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===settleId)).data;
  assert.equal(settled.damage,2);assert.equal(settled.answeredBy,hero);
  const winner=settled.phaseArcLightning1061;
  assert.deepEqual(winner,{enemyId:second.roomEnemyId3301,tileKey:'0,0',hpBefore:8,hpAfter:7,damage:1,defeated:false});
  const applied=W.resolveArcLightning(game,'0,0',enemy,{...attack,attackerKind:'hero',eventId:settleId,
   arcLightningCardUid1061:card.uid},2,winner.enemyId);
  assert.deepEqual(applied,winner);
  game[W.arcLightningPhaseField]={[settleId]:winner};
 }else{
  const settled=(await a.wait(at,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===settleId)).data;
  assert.equal(settled.damage,2);
  assert.equal(settled.phaseArcLightning1061,undefined);
  assert.equal(b.messages.slice(beforeChoice).some(message=>message.type==='ENEMY_CHOICE_OFFER1074'&&message.data.id===settleId),false);
 }
 const body=game.heroRuntimeStates[hero];
 body.hp=9;body.actions--;
 assert.equal(W.damageEnemy(game,enemy,2,{...attack,attackerKind:'hero'}).damage,2);
 Object.assign(game,{round:2,phase:'Hero Phase'});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/discard the approved counterattack Reaction/);
 body.discard.push(...body.hand.splice(body.hand.findIndex(held=>held.uid===card.uid),1));
 const file=path.join(dir,name+'.json');
 fs.mkdirSync(file+'.tmp');
 try{
  assert.match((await commit()).data.reason,/Static Reprisal could not be saved/);
  const unchanged=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  assert.deepEqual(unchanged.tiles['0,0'].enemies.map(foe=>foe.hp),[hpBefore,10,usedBefore?7:8]);
  assert.equal(unchanged.heroRuntimeStates[hero].hand[0].uid,card.uid);
 }finally{fs.rmdirSync(file+'.tmp')}
 const done=await commit();assert.equal(done.type,'ROUND_RESOLVE_ACK',done.data.reason);
 const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.deepEqual(saved.tiles['0,0'].enemies.map(foe=>foe.hp),[hpBefore-2,10,7]);
 assert.equal(saved.heroRuntimeStates[hero].hp,9);
 assert.equal(saved.heroRuntimeStates[hero].discard.filter(held=>held.uid===card.uid).length,1);
 assert.equal(saved[W.arcLightningPhaseField],undefined);
 if(weapon==='EQ122'){
  assert.deepEqual(saved.enemyRules1074.receipts.staticFocus1061,{round:1,heroes:['Malachar']});
  assert.equal(W.staticFocusUsed(saved,hero),false);
 }
});

test('Enemy-turn EQ070 binds verified Stormwoven damage and the selected nearby Enemy to its wearer across rejoin',async()=>{
 const tide=require('../public/trident-of-the-tides-1061.js');
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:'Mira',enemy:{hp:3},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Aldric','Mira'];g.activeHero='Aldric';g.hero={x:2,y:0};
  g.equipped.Mira={Weapon:'EQ070',Armor:'EQ090',Accessory:[]};g.inventory.Mira=[];
  g.equipped.Aldric={Weapon:tide.id,Armor:'EQ090',Accessory:[]};
  g.heroRuntimeStates={Mira:{hp:8,maxHp:9,x:0,y:0,actions:1,conditions:[],deck:[],hand:[],discard:[]}};
  const reference=C.get('E001');
  const enemy=(name,hp)=>({...copy(reference),name,enemyId:'E001',enemyUid1074:name,hp,max:hp,conditions:[],enemyState1074:{}});
  g.tiles['0,0'].enemies.push(enemy('Arc candidate one',10),enemy('Arc candidate two',8));
  g.tiles['1,0'].enemies=[enemy('Arc candidate distant',10)];
  g.tiles['2,0'].enemies=[enemy('Tidal attacker',3)];
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const state=copy((await a.canonical()).data),game=state.game,[attacker,first,second]=game.tiles['0,0'].enemies;
 const enemyId=attacker.roomEnemyId3301,distant=game.tiles['1,0'].enemies[0],id='STORMWOVEN-WAND-ENEMY-PHASE';
 game.phase='World Phase';W.activationStart(game,attacker);
 const evidence={enemyId,round:1,heroHpBefore:8,heroHpAfter:7,heroKey:'0,0',enemyKey:'0,0',enemyHpBefore:3,enemyHpAfter:2,
  beforeState:copy(attacker.enemyState1074),heroConditions:[],enemyConditions:[],arcLightningRoutes1061:{}};
 const request=socket=>socket.send('ENEMY_CHOICE_REQUEST1074',{id,targetId:'Mira',sourceUid:enemyId,
  phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,stormwovenReprisal:evidence});
 const offered=b.messages.length;request(a);
 const choice=(await b.wait(offered,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===id)).data;
 assert.equal(choice.hero,'Mira');
 assert.equal(choice.ability,'EQ070.ArcLightning');
 assert.deepEqual(choice.options.map(option=>option.id),[first.roomEnemyId3301,second.roomEnemyId3301]);
 async function finish(){
  return a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
   fromRound:job.round,state:{...state,game:{...game,round:2,phase:'Hero Phase'}}}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 }
 assert.match((await finish()).data.reason,/pending Enemy choice/);
 const respond=(socket,optionId)=>socket.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId});
 assert.equal((await a.wait(respond(a,second.roomEnemyId3301),m=>m.data?.id===id)).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await b.wait(respond(b,distant.roomEnemyId3301),m=>m.data?.id===id)).type,'ENEMY_CHOICE_REJECTED1074');
 const token=(await b.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(b.ws,'close');b.ws.close();await ended;
 const owner=await connect(name,'Mira');
 const joined=owner.send('JOIN',{rejoinToken3321:token});
 assert.equal((await owner.wait(joined,message=>message.type==='ENEMY_CHOICE_OFFER1074'&&message.data.id===id)).data.hero,'Mira');
 const origin=a.messages.length;respond(owner,second.roomEnemyId3301);
 const response=(await a.wait(origin,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===id)).data;
 const receipt={enemyId:second.roomEnemyId3301,tileKey:'0,0',hpBefore:8,hpAfter:7,damage:1,defeated:false};
 assert.deepEqual(response.phaseArcLightning1061,receipt);
 assert.equal(response.answeredBy,'Mira');
 assert.deepEqual((await a.wait(request(a),m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===id)).data,response);
 game.heroRuntimeStates.Mira.hp=7;
 const attack={attackerId:'Mira',attackerKind:'hero',isAttack:false,weaponAttack:false,damageType:'Lightning',eventId:id};
 assert.equal(W.damageEnemy(game,attacker,1,attack).damage,1);
 W.markStormwoven(game,'Mira');
 assert.match((await finish()).data.reason,/apply the approved Arc Lightning damage/);
 const applied=W.resolveArcLightning(game,'0,0',attacker,attack,1,second.roomEnemyId3301);
 assert.deepEqual(applied,receipt);
 assert.match((await finish()).data.reason,/include exactly the approved Arc Lightning damage/);
 game[W.arcLightningPhaseField]={[id]:applied};
 const tidalAttacker=game.tiles['2,0'].enemies[0],tidalEnemyId=tidalAttacker.roomEnemyId3301;
 W.activationStart(game,tidalAttacker);
 const turn=tidalAttacker.enemyState1074.activationToken,tidalId='STORMWOVEN-WAND-INDEPENDENT-TIDAL';
 const requestTidal=(id,detail)=>a.send('ENEMY_CHOICE_REQUEST1074',{id,targetId:'Aldric',sourceUid:tidalEnemyId,
  phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,...detail});
 const observed=requestTidal(tidalId,{stormwovenReprisal:{enemyId:tidalEnemyId,round:1,heroHpBefore:12,heroHpAfter:11,
  heroKey:'2,0',enemyKey:'2,0',enemyHpBefore:3,enemyHpAfter:2,beforeState:copy(tidalAttacker.enemyState1074),
  heroConditions:[],enemyConditions:[],hitId:turn+'/1'}});
 const retaliation=(await a.wait(observed,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===tidalId)).data;
 assert.equal(retaliation.tidalPullOffered,true);
 const moveId=tidalId+'-CHOOSE',prompted=requestTidal(moveId,{phaseTidalPull1061:{sourceId:tidalId}});
 assert.equal((await a.wait(prompted,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===moveId)).data.ability,'EQ034.TidalPull');
 const settled=a.send('ENEMY_CHOICE_RESPONSE1074',{id:moveId,optionId:'1,0'});
 const tidalChoice=(await a.wait(settled,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===moveId)).data.phaseTidalPull1061;
 game.hp=11;
 const wound=W.damageEnemy(game,tidalAttacker,1,{...attack,attackerId:'Aldric',eventId:tidalId});
 assert.equal(wound.damage,1);W.markStormwoven(game,'Aldric');
 const push=tide.record(game,'Aldric',tidalAttacker,{eventId:tidalId+':tidal',hpBefore:3,enemyTurn:turn});
 assert.equal(tide.decide(game,'Aldric',{offerId:push.id,destination:'1,0'},{enemyTurn:turn}).moved,true);
 game[tide.phaseProofField]={[tidalId]:tidalChoice};
 const result=await finish();
 assert.equal(result.type,'ROUND_RESOLVE_ACK',result.data.reason);
 const saved=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.equal(saved.heroRuntimeStates.Mira.hp,7);
 assert.deepEqual(saved.tiles['0,0'].enemies.map(enemy=>enemy.hp),[2,10,7]);
 assert.equal(saved.hp,11);
 assert.deepEqual(saved.tiles['1,0'].enemies.map(enemy=>enemy.hp),[10,2]);
 assert.equal(saved[W.arcLightningPhaseField],undefined);
});

for(const {weapon,startX,destination,ap,endsAttack,blinkFirst=false} of [
 {weapon:'EQ061',startX:2,destination:'3,0',ap:0,endsAttack:true},
 {weapon:'EQ069',startX:1,destination:'2,0',ap:1,endsAttack:false},
 {weapon:'EQ061',startX:1,destination:'3,0',ap:1,endsAttack:true,blinkFirst:true},
])test(blinkFirst?'A free Blink draws Phase Shift, which pays its own Action and reuses the approved position':
 `${weapon} authenticates Phase Shift’s exact card, connected Arcane Move and Enemy Attack through rejoin`,async()=>{
 const Shift=require('../public/phase-shift-1061.js'),Wand=require('../public/apprentice-wand-1061.js');
 const Blink=require('../public/blink-1061.js');
 const hero=Shift.hero,token=`${weapon}-phase-shift-encounter`;
 const card={id:Shift.cardId,uid:`${weapon}-physical-phase-shift`,name:'Phase Shift',cost:1,speed:'Reaction',
  category:'Protection',traits:'Arcane; Transmutation; Spell'};
 const blink={id:Blink.cardId,uid:'phase-shift-opening-blink',name:'Blink',cost:1,speed:'Reaction',traits:'Arcane; Teleportation; Spell'};
 const opening=blinkFirst?['H004-002','H004-006'].map(id=>({id,uid:`phase-shift-opening-${id}`,name:id,cost:1,speed:'Action'})):[];
 const {a,b,name}=await room('E034',{owner:'Aldric',peer:hero,enemy:{encounterToken:token},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Aldric',hero];g.activeHero='Aldric';g.hero.x=3;
  g.activeEncounter320={token,id:'EN001'};
  g.tiles['2,0'].edges.E=1;
  g.tiles['3,0']={id:'L005',name:'Arcane Road',traits:[],edges:{W:1},visited:true,revealResolved:true,enc:false,enemies:[]};
  g.tiles[destination].traits=['Arcane'];
  if(blinkFirst)g.tiles['2,0'].traits=['Arcane'];
  g.equipped[hero]={Weapon:weapon,Accessory:[]};g.inventory[hero]=[];
  g.heroRuntimeStates={[hero]:{hp:4,maxHp:8,x:startX,y:0,actions:0,conditions:[],
   deck:blinkFirst?[...opening,card]:[],hand:blinkFirst?[blink]:[card],discard:[]}};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:ap-3})).type,'TURN_COMMAND_ACK');
 if(ap)assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(0,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,caster=S.body(game,hero),source=one(game);
 assert.equal(caster.actions,ap);
 const request={cardUid:card.uid,from:`${blinkFirst?2:startX},0`,damage:4,roll:3,heroHp:4,enemyId:source.roomEnemyId3301,enemyKey:'0,0',
  hitId:`${W.phaseToken(game)}:${source.enemyUid1074}:1/1`};
 if(blinkFirst){
  const id='PHASE-SHIFT-OPENING-BLINK',ask=b.messages.length;
  a.send('ENEMY_CHOICE_REQUEST1074',{id,targetId:hero,phaseTxnId:job.phaseTxnId,sourceUid:request.enemyId,sourceHash1074:C.source.sha256,
   blink1061:{cardUid:blink.uid,from:'1,0',enemyId:request.enemyId,enemyKey:'0,0',hitId:request.hitId}});
  await b.wait(ask,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===id);
  const at=a.messages.length;b.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId:'2,0'});
  const used=(await a.wait(at,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===id)).data.blink1061;
  assert.equal(used.cost,0);assert.equal(used.endsAttack,false);assert.equal(used.drawUid,card.uid);
  assert.ok(Blink.play(game,used,{move(){caster.x=2;return true;},draw(){caster.hand.push(caster.deck.shift());}}));
  game[Blink.proofField]={[id]:used};
 }
 const send=(socket,id,witness)=>socket.send('ENEMY_CHOICE_REQUEST1074',{id,targetId:hero,phaseTxnId:job.phaseTxnId,
  sourceUid:request.enemyId,sourceHash1074:C.source.sha256,phaseShift1061:witness});
 const reply=(socket,id,witness)=>socket.wait(send(socket,id,witness),m=>m.data?.id===id);
 assert.equal((await reply(b,`${weapon}-NOT-WORKER`,request)).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await reply(a,`${weapon}-ZERO-DAMAGE`,{...request,damage:0})).data.optionId,'decline');
 assert.equal((await reply(a,`${weapon}-WRONG-SOURCE`,{...request,enemyKey:'2,0'})).data.optionId,'decline');
 const choiceId=`${weapon}-PHASE-SHIFT`,at=b.messages.length;
 send(a,choiceId,request);
 const choice=(await b.wait(at,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===choiceId)).data;
 assert.equal(choice.hero,hero);assert.equal(choice.fallback,false);assert.equal(choice.ability,Shift.ability);
 assert.equal(choice.options.find(option=>option.id==='stay').label,`Play and stay (${ap} Action${ap===1?'':'s'})`);
 assert.ok(choice.options.some(option=>option.id===destination));
 const respond=(socket,optionId)=>socket.wait(socket.send('ENEMY_CHOICE_RESPONSE1074',{id:choiceId,optionId}),
  m=>m.type==='ENEMY_CHOICE_REJECTED1074'&&m.data?.id===choiceId);
 assert.match((await respond(a,destination)).data.reason,/assigned Hero owner/);
 assert.match((await respond(b,'-8,0')).data.reason,/offered option/);
 const accepted=a.messages.length;
 b.send('ENEMY_CHOICE_RESPONSE1074',{id:choiceId,optionId:destination});
 const proof=(await a.wait(accepted,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===choiceId)).data.phaseShift1061;
 assert.equal(proof.cost,ap);assert.equal(proof.arcane,true);assert.equal(proof.recovered,1);
 assert.equal(proof.reduced,2);assert.equal(proof.endsAttack,endsAttack);
 assert.equal((await reply(a,`${weapon}-REPEATED-CARD`,request)).data.optionId,'decline');
 const applied=Shift.play(game,Shift.offer(game,request.damage,card.uid),destination);
 assert.deepEqual({...applied,enemyId:request.enemyId,hitId:request.hitId,endsAttack},proof);
 if(!endsAttack)assert.equal(S.heroDamage(game,hero,applied.reduced,{isAttack:true,rangedAttack:true}),2);
 assert.equal(caster.actions,0);assert.equal(caster.hp,endsAttack?5:3);
 Object.assign(game,{round:2,phase:'Hero Phase'});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/exact approved Phase Shift/);
 game[Shift.proofField]={[choiceId]:proof};
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,blinkFirst?/Blink could not be saved/:/Phase Shift could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 assert.equal(S.body((await b.canonical()).data.game,hero).hp,4);
 const done=await commit();assert.equal(done.type,'ROUND_RESOLVE_ACK',done.data.reason);
 const verify=saved=>{
  const unit=S.body(saved,hero);
  assert.equal(W.key(S.position(saved,hero)),destination);
  assert.equal(unit.hp,endsAttack?5:3);
  assert.deepEqual(unit.discard,blinkFirst?[blink,card]:[card]);assert.deepEqual(unit.hand,opening);
  assert.equal(unit.apprenticeStaffUsedEncounter32611,weapon==='EQ061'?token:undefined);
  assert.deepEqual(W.state(saved)[Wand.field]?.[hero],weapon==='EQ069'?{cardId:card.id,cardUid:card.uid,round:1}:undefined);
  assert.equal(saved[Shift.proofField],undefined);
 };
 verify(JSON.parse(fs.readFileSync(file,'utf8')).state.game);
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token,ended=once(b.ws,'close');b.ws.terminate();await ended;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 verify((await resumed.canonical()).data.game);
});

for(const {enemyId,weapon,actions,redirect=false,inspired=false,protectedNow=false} of [
 {enemyId:'E096',weapon:'EQ061',actions:0},
 {enemyId:'E096',weapon:'EQ005',actions:2,redirect:true},
 {enemyId:'E097',weapon:'EQ069',actions:1},
 {enemyId:'E097',weapon:'EQ005',actions:1,redirect:true},
 {enemyId:'E097',weapon:'EQ069',actions:1,inspired:true},
 {enemyId:'E097',weapon:'EQ069',actions:1,protectedNow:true},
])test(`${enemyId} Phase Shift ${inspired?'skips Drowning Toll’s Inspired removal':protectedNow?'waits for actual pending Health loss':redirect?
 `checks the actual redirected recipient with ${actions-1} saved Action${actions===2?'':'s'}`:`settles the chosen damage before Health loss with ${weapon}`}`,async()=>{
 const Shift=require('../public/phase-shift-1061.js'),Sword=require('../public/knights-longsword-1061.js');
 const Wand=require('../public/apprentice-wand-1061.js'),hero=Shift.hero,resonant=enemyId==='E096';
 const originalHero=redirect?'Aldric':hero,ability=resonant?'E096.ResonantToll':'E097.DrowningToll';
 const token=`phase-shift-toll-${enemyId}-${weapon}`,card={id:Shift.cardId,uid:'exact-toll-phase-shift',name:'Phase Shift',
  cost:1,speed:'Reaction',category:'Protection',traits:'Arcane; Transmutation; Spell'};
 const spare={id:redirect?'H001-001':'H004-001',uid:'exact-resonant-discard',name:'Original Hero card',cost:1,speed:'Action'};
 const {a,b,name}=await room(enemyId,{owner:'Aldric',peer:hero,enemy:{encounterToken:token},setup(g,enemy){
  Object.assign(g.campaign,{currentQuest:'Q051',questStatus:{Q051:'Available'},
   c56Quest:{id:'Q051',flags:{},objectives:{'L176#0':{id:'L176#0',loc:'L176',kind:'Bell Lock',hp:2,max:2}}}});
  g.partyHeroes=['Aldric',hero];g.activeHero='Aldric';g.hero.x=redirect?0:2;
  g.tiles['0,0'].id='L176';g.tiles['1,0'].traits=['Arcane'];
  g.activeEncounter320={token,id:'EN001'};
  if(resonant)g.tiles['0,0'].enemies.push({...copy(enemy),enemyUid1074:'second-resonant-thrall'});
  if(resonant&&redirect)g.heroHand=[spare];
  g.equipped[hero]={Weapon:weapon,Accessory:[]};g.inventory[hero]=[];
  g.heroRuntimeStates={[hero]:{x:0,y:0,hp:5,maxHp:7,actions:0,conditions:inspired?['Inspired']:protectedNow?['Protected']:[],
   deck:[],discard:[],hand:resonant&&!redirect?[card,spare]:[card]}};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:actions-3})).type,'TURN_COMMAND_ACK');
 if(actions)assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(0,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,unit=S.body(game,hero),origin=S.body(game,originalHero);
 const [first,second]=game.tiles['0,0'].enemies;
 const originalOwner=redirect?a:b;
 const activate=source=>W.activationStart(game,source,{activationPlan:plan=>plan}).effects.find(effect=>effect.ability===ability);
 const ask=(socket,id,source,details)=>socket.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:job.phaseTxnId,targetId:hero,
  sourceHash1074:C.source.sha256,sourceUid:source.roomEnemyId3301,...details});
 const reply=(id,source,details)=>a.wait(ask(a,id,source,details),m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===id);
 const witness=(source,effect,choiceId)=>({cardUid:card.uid,enemyId:source.roomEnemyId3301,enemyKey:'0,0',directEffect:effect,
  resonantTollChoiceId:choiceId,from:'0,0',heroHp:unit.hp,hitId:Sword.directHitId(effect)});
 const choice=async(id,effect,optionId,cardUid)=>{
  const offered=originalOwner.messages.length,at=a.send('ENEMY_CHOICE_REQUEST1074',{id,sourceUid:effect.sourceUid,ability,targetId:effect.targetId,
   prompt:effect.prompt,sourceHash1074:C.source.sha256,options:effect.options.map(option=>({id:option.id,label:option.label,requiresCard:option.id==='discard'})),
   hand:[spare]});
  assert.equal((await originalOwner.wait(offered,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===id)).data.hero,originalHero);
  originalOwner.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId,cardUid});
  const result=(await a.wait(at,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===id)).data;
  assert.equal(result.answeredBy,originalHero);return result.id;
 };
 let source=first,effect=activate(first),choiceId;
 assert.equal(effect.targetId,originalHero);
 if(resonant){
  const firstDamage=effect.options.find(option=>option.id==='damage').effects[0];
  assert.equal((await reply('TOLL-AWAITS-OWNER',first,{phaseShift1061:witness(first,firstDamage)})).data.optionId,'decline');
  const discarded=await choice('TOLL-DISCARD',effect,'discard',spare.uid);
  assert.equal((await reply('TOLL-CANNOT-REPLACE-DISCARD',first,{phaseShift1061:witness(first,firstDamage,discarded)})).data.optionId,'decline');
  const discard=effect.options.find(option=>option.id==='discard').effects[0];
  const originalHand=redirect?game.heroHand:unit.hand;
  W.apply(game,discard,{discardIndex:originalHand.findIndex(row=>row.uid===spare.uid)});
  assert.ok(!(redirect?game.heroHand:unit.hand).some(row=>row.uid===spare.uid));
  source=second;effect=activate(second);
  choiceId=await choice('TOLL-REAL-DAMAGE',effect,'damage');
  effect=effect.options.find(option=>option.id==='damage').effects[0];
 }
 let actual=effect;
 const request=witness(source,effect,choiceId),originalHealth=origin.hp;
 if(redirect){
  assert.equal((await reply('TOLL-WRONG-RECIPIENT',source,{phaseShift1061:request})).data.optionId,'decline');
  const id='TOLL-PAID-REDIRECTION',at=b.messages.length;
  const asked=ask(a,id,source,{holdTheLine1061:{sourceId:effect.sourceUid,sourceKey:'0,0',hitId:request.hitId,
   damage:effect.amount,actions:unit.actions,directEffect:effect,resonantTollChoiceId:choiceId}});
  await b.wait(at,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===id);
  b.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId:'redirect'});
  const hold=(await a.wait(asked,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===id)).data.holdTheLine;
  const local=Sword.directAccept(game,hero,effect);
  assert.deepEqual(local.receipt,hold);actual=local.effect;assert.equal(unit.actions,actions-1);
 }
 const canPlay=!inspired&&!protectedNow&&(!redirect||actions===2);
 let receipt;
 if(canPlay){
  const id='TOLL-PHASE-SHIFT',at=b.messages.length;
  const forged={...effect,amount:2};
  assert.equal((await reply('TOLL-WRONG-AMOUNT',source,{phaseShift1061:witness(source,forged,choiceId)})).data.optionId,'decline');
  const asked=ask(a,id,source,{phaseShift1061:request});
  const offered=(await b.wait(at,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===id)).data;
  const cost=weapon==='EQ061'?0:1;
  assert.deepEqual(offered.options.map(option=>option.id),['stay','decline']);
  assert.equal(offered.options[0].label,`Play and stay (${cost} Action${cost===1?'':'s'})`);
  assert.match((await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId:'stay'}),
   m=>m.type==='ENEMY_CHOICE_REJECTED1074'&&m.data.id===id)).data.reason,/assigned Hero owner/);
  b.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId:'stay'});
  receipt=(await a.wait(asked,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===id)).data.phaseShift1061;
  assert.deepEqual([receipt.directAbility,receipt.damage,receipt.reduced,receipt.cost],[ability,1,0,cost]);
  assert.equal(receipt.endsAttack,undefined);
  assert.deepEqual({...Shift.play(game,Shift.offer(game,actual.amount,card.uid),null),enemyId:request.enemyId,hitId:request.hitId,
   directAbility:ability},receipt);
  game[Shift.proofField]={[id]:receipt};
 }else{
  assert.equal((await reply('TOLL-NO-DAMAGE-OR-PAYMENT',source,{phaseShift1061:request})).data.optionId,'decline');
  W.apply(game,actual);
 }
 assert.equal(unit.hp,!canPlay&&!inspired&&!protectedNow?4:5);
 if(redirect)assert.equal(origin.hp,originalHealth);
 if(inspired)assert.equal(S.has(unit,'Inspired'),false);
 if(protectedNow)assert.equal(S.has(unit,'Protected'),false);
 Object.assign(game,{round:2,phase:'Hero Phase'});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 const settled=await commit();assert.equal(settled.type,'ROUND_RESOLVE_ACK',settled.data.reason);
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token,ended=once(b.ws,'close');b.ws.terminate();await ended;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 const saved=(await resumed.canonical()).data.game,savedUnit=S.body(saved,hero);
 assert.equal(savedUnit.hp,unit.hp);assert.equal(saved[Shift.proofField],undefined);
 assert.equal(savedUnit.discard.filter(row=>row.uid===card.uid).length,Number(canPlay));
 assert.equal(savedUnit.hand.some(row=>row.uid===card.uid),!canPlay);
 if(resonant)assert.equal((redirect?saved.heroDiscard:savedUnit.discard).filter(row=>row.uid===spare.uid).length,1);
 if(weapon==='EQ061')assert.equal(savedUnit.apprenticeStaffUsedEncounter32611,token);
 if(weapon==='EQ069')assert.deepEqual(W.state(saved)[Wand.field]?.[hero],canPlay?{cardId:card.id,cardUid:card.uid,round:1}:undefined);
});

for(const currentTurn of [true,false])test(`Stormwoven Tidal Pull ${currentTurn?'follows the approved Static Reprisal from the current attacker':'requires the verified Enemy activation'}`,async()=>{
 const rule=require('../public/trident-of-the-tides-1061.js');
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:'Mira',enemy:{hp:3},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Aldric','Mira'];g.activeHero='Aldric';g.hero={x:2,y:0};
  g.equipped.Mira={Weapon:rule.id,Armor:'EQ090',Accessory:[]};g.inventory.Mira=[];
  g.heroRuntimeStates={Mira:{hp:8,maxHp:9,x:0,y:0,actions:1,conditions:[],deck:[],hand:[],discard:[]}};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const state=copy((await a.canonical()).data),game=state.game,enemy=one(game),enemyId=enemy.roomEnemyId3301;
 game.phase='World Phase';W.activationStart(game,enemy);
 const turn=enemy.enemyState1074.activationToken,id='STORMWOVEN-TIDAL-DAMAGE';
 const evidence={enemyId,round:1,heroHpBefore:8,heroHpAfter:7,heroKey:'0,0',enemyKey:'0,0',enemyHpBefore:3,enemyHpAfter:2,
  beforeState:copy(enemy.enemyState1074),heroConditions:[],enemyConditions:[],hitId:currentTurn?`${turn}/1`:`${turn}:99/1`};
 const request=(socket,requestId,detail)=>socket.send('ENEMY_CHOICE_REQUEST1074',{id:requestId,targetId:'Mira',sourceUid:enemyId,
  phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,...detail});
 const observed=request(a,id,{stormwovenReprisal:evidence});
 const response=(await a.wait(observed,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===id)).data;
 assert.equal(response.used,true);
 assert.equal(!!response.tidalPullOffered,currentTurn);
 const tidalId='STORMWOVEN-TIDAL-CHOICE',tidal={phaseTidalPull1061:{sourceId:id}};
 if(!currentTurn){
  const refused=request(a,tidalId,tidal);
  assert.equal((await a.wait(refused,m=>m.data?.id===tidalId)).type,'ENEMY_CHOICE_REJECTED1074');
  return;
 }
 const offered=b.messages.length;request(a,tidalId,tidal);
 const confirm=(await b.wait(offered,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===tidalId)).data;
 assert.equal(confirm.hero,'Mira');assert.equal(confirm.ability,'EQ034.TidalPull');
 assert.deepEqual(confirm.options.map(choice=>choice.id),['decline','1,0']);
 const falseOwner=a.send('ENEMY_CHOICE_RESPONSE1074',{id:tidalId,optionId:'1,0'});
 assert.equal((await a.wait(falseOwner,m=>m.data?.id===tidalId)).type,'ENEMY_CHOICE_REJECTED1074');
 const accepted=a.messages.length;b.send('ENEMY_CHOICE_RESPONSE1074',{id:tidalId,optionId:'1,0'});
 const moved=(await a.wait(accepted,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===tidalId)).data.phaseTidalPull1061;
 assert.deepEqual(moved,{enemyId,destination:'1,0',turn});
 game.heroRuntimeStates.Mira.hp=7;
 const hit=W.damageEnemy(game,enemy,1,{attackerId:'Mira',attackerKind:'hero',isAttack:false,damageType:'Lightning'});
 assert.equal(hit.damage,1);W.markStormwoven(game,'Mira');
 const offeredMove=rule.record(game,'Mira',enemy,{eventId:`${id}:tidal`,hpBefore:3,enemyTurn:turn});
 assert.ok(offeredMove);
 const finish=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state:{...state,game:{...game,round:2,phase:'Hero Phase'}}}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await finish()).data.reason,/must apply the chosen Tidal Pull movement/);
 assert.equal(rule.decide(game,'Mira',{offerId:offeredMove.id,destination:'1,0'},{enemyTurn:turn}).moved,true);
 game[rule.phaseProofField]={[id]:moved};
 const done=await finish();assert.equal(done.type,'ROUND_RESOLVE_ACK',done.data.reason);
 const saved=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.equal(saved.heroRuntimeStates.Mira.hp,7);assert.equal(saved.tiles['1,0'].enemies[0].hp,2);
 assert.equal(saved.tiles['1,0'].enemies[0].roomEnemyId3301,enemyId);assert.deepEqual(saved.tiles['0,0'].enemies,[]);
});

for(const protectedTarget of [false,true])test(`Arcane Barrier verifies Bloodletter Axe in an authenticated Enemy phase with ${protectedTarget?'Ward':'a surviving attacker'}`,async()=>{
 const Barrier=require('../public/arcane-barrier-1061.js');
 const card={id:Barrier.cardId,uid:'bloodletter-barrier-room-card',name:'Arcane Barrier',cost:1,speed:'Reaction'};
 const conditions=protectedTarget?['Ward','Slowed']:['Slowed'];
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:'Vaelis',enemy:{hp:3,conditions},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Aldric','Vaelis'];g.activeHero='Aldric';g.tiles['0,0'].traits=['Arcane'];
  g.equipped.Vaelis={Weapon:'EQ019',Accessory:[]};g.inventory.Vaelis=[];
  g.heroRuntimeStates={Vaelis:{hp:4,maxHp:10,x:0,y:0,actions:1,conditions:[],deck:[],hand:[card],discard:[]}};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,enemy=one(game),enemyId=enemy.roomEnemyId3301;
 const choiceId='BLOODLETTER-ARCANE-BARRIER',hitId=`${W.phaseToken(game)}:${enemy.enemyUid1074}:1/1`;
 const request=(socket,id,witness)=>socket.send('ENEMY_CHOICE_REQUEST1074',{id,targetId:'Vaelis',phaseTxnId:job.phaseTxnId,
  sourceHash1074:C.source.sha256,arcaneBarrier1061:witness});
 const offered=b.messages.length;
 request(a,choiceId,{stage:'offer',cardUid:card.uid,enemyId,enemyKey:'0,0',defender:'Aldric',hitId});
 assert.equal((await b.wait(offered,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===choiceId)).data.hero,'Vaelis');
 const accepted=a.messages.length;
 b.send('ENEMY_CHOICE_RESPONSE1074',{id:choiceId,optionId:'barrier'});
 await a.wait(accepted,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===choiceId);
 const witness={stage:'settle',choiceId,hitId,resolved:true,enemyHp:3,heroHp:4};
 const settle=async(id,value)=>a.wait(request(a,id,value),m=>m.data?.id===id);
 const proof=(await settle('BLOODLETTER-ARCANE-HIT',witness)).data.arcaneBarrier1061;
 assert.equal(proof.retaliation.damage,1);
 assert.equal(proof.retaliation.hpAfter,2);
 assert.deepEqual(proof.retaliation.deepWounds,{applied:!protectedTarget,wardSpent:protectedTarget,rolls:{}});
 assert.deepEqual((await settle('BLOODLETTER-ARCANE-REPLAY',witness)).data.arcaneBarrier1061,proof);
 assert.equal((await settle('BLOODLETTER-ARCANE-CHANGED',{...witness,enemyHp:2})).type,'ENEMY_CHOICE_REJECTED1074');
 const cast=Barrier.play(game,'Aldric',card.uid);
 assert.deepEqual(Barrier.retaliate(game,enemy,{...cast,enemyId},{deepWounds:true}),proof.retaliation);
 Object.assign(game,{round:2,phase:'Hero Phase'});
 game[Barrier.proofField]={[choiceId]:proof};
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 const correctConditions=copy(enemy.conditions);
 enemy.conditions=protectedTarget?['Slowed','Bleeding']:['Slowed'];
 assert.match((await commit()).data.reason,/approved Bloodletter Axe effects/);
 if(protectedTarget){
  enemy.conditions=['Ward','Slowed'];
  assert.match((await commit()).data.reason,/approved Bloodletter Axe effects/);
 }
 enemy.conditions=correctConditions;
 if(!protectedTarget){
  const duration=enemy.statusDurations33628.Bleeding;
  const temporary='Until the start of its next activation.';
  enemy.statusDurations33628.Bleeding={...duration,duration:temporary};
  assert.match((await commit()).data.reason,/approved Bloodletter Axe effects/);
  enemy.statusDurations33628.Bleeding={...duration,sources:[{duration:temporary}]};
  assert.match((await commit()).data.reason,/approved Bloodletter Axe effects/);
  enemy.statusDurations33628.Bleeding=duration;
 }
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/Arcane Barrier could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 const rolledBack=(await b.canonical()).data.game;
 assert.equal(one(rolledBack).hp,3);
 assert.deepEqual(one(rolledBack).conditions,conditions);
 assert.equal(rolledBack.heroRuntimeStates.Vaelis.hand[0].uid,card.uid);
 const done=await commit();assert.equal(done.type,'ROUND_RESOLVE_ACK',done.data.reason);
 const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(one(saved).hp,2);
 assert.deepEqual(one(saved).conditions,protectedTarget?['Slowed']:['Slowed','Bleeding']);
 assert.equal(one(saved).statusDurations33628?.Bleeding?.duration,protectedTarget?undefined:'Until removed.');
 assert.equal(saved[Barrier.proofField],undefined);
 assert.equal(saved.heroRuntimeStates.Vaelis.discard[0].uid,card.uid);
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const resumed=await connect(name,'Vaelis');
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 assert.deepEqual(one((await resumed.canonical()).data.game).conditions,one(saved).conditions);
});

test('A hosted Arcane Barrier Deep Wound follows Brace Ignite’s already spent Ward and Zeal',async()=>{
 const Barrier=require('../public/arcane-barrier-1061.js');
 const card={id:Barrier.cardId,uid:'barrier-after-brace',name:'Arcane Barrier',cost:1,speed:'Reaction'};
 const brace={id:'H001-010',uid:'brace-before-barrier',name:'Brace',cost:2,speed:'Reaction'};
 const {a,b}=await room('E109',{owner:'Aldric',peer:'Vaelis',enemy:{hp:9,conditions:['Ward']},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Aldric','Vaelis'];g.activeHero='Aldric';g.tiles['0,0'].traits=['Arcane'];
  g.heroHand=[brace];g.equipped.Aldric.Weapon='EQ006';g.equipped.Vaelis={Weapon:'EQ019',Accessory:[]};g.inventory.Vaelis=[];
  g.heroRuntimeStates={Vaelis:{hp:4,maxHp:10,x:0,y:0,actions:1,conditions:[],deck:[],hand:[card],discard:[]}};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const start=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(start,m=>m.type==='ROUND_RESOLVE')).data;
 const game=(await a.canonical()).data.game,enemy=one(game),enemyId=enemy.roomEnemyId3301;
 const hitId=`${W.phaseToken(game)}:${enemy.enemyUid1074}:1/1`;
 const request=(id,details)=>a.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:job.phaseTxnId,sourceUid:enemyId,
  sourceHash1074:C.source.sha256,...details});
 const choose=async(owner,id,option,at)=>{
  await owner.wait(at,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===id);
  const resultAt=a.messages.length;
  owner.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId:option});
  return a.wait(resultAt,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===id);
 };
 const offerAt=b.messages.length;
 request('SAME-HIT-BARRIER',{targetId:'Vaelis',arcaneBarrier1061:{stage:'offer',cardUid:card.uid,enemyId,enemyKey:'0,0',defender:'Aldric',hitId}});
 await choose(b,'SAME-HIT-BARRIER','barrier',offerAt);
 const braceAt=request('BEFORE-BARRIER-BRACE',{braceStage:'play',cardUid:brace.uid,generalActions:2,damage:7});
 await choose(a,'BEFORE-BARRIER-BRACE','brace',braceAt);
 const braceCounter=request('BEFORE-BARRIER-COUNTER',{braceStage:'counter',cardUid:brace.uid,hit:{heroHpBefore:12,heroHpAfter:8,heroKey:'0,0',enemyKey:'0,0'}});
 await choose(a,'BEFORE-BARRIER-COUNTER','counter',braceCounter);
 const expectedResult=(id,details)=>a.wait(request(id,details),m=>m.data?.id===id);
 const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,damageType:'Physical'};
 const strike={enemyId,enemyHpBefore:9,enemyHpAfter:5,incoming:4,afterDamage:4,beforeState:{},heroConditions:[],
  enemyConditions:['Ward'],attack,flamingLongswordRolls1061:{zeal:2}};
 const ignition=await expectedResult('BEFORE-BARRIER-IGNITE',{braceStage:'settle',cardUid:brace.uid,strike});
 assert.equal(ignition.data.flamingLongsword?.ignite,false);
 const result=await expectedResult('SAME-HIT-WOUND',{targetId:'Vaelis',arcaneBarrier1061:{stage:'settle',choiceId:'SAME-HIT-BARRIER',hitId,
  resolved:true,enemyHp:5,heroHp:4}});
 assert.equal(result.type,'ENEMY_CHOICE_RESULT1074',result.data.reason);
 assert.deepEqual(result.data.arcaneBarrier1061.retaliation.deepWounds,{applied:true,wardSpent:false,rolls:{}});
 assert.equal(result.data.arcaneBarrier1061.retaliation.hpAfter,4);
});

test('A paid Arcane Ward verifies its Enemy entry, credited defeat, recovery and persisted round charge',async()=>{
 const Ward=require('../public/arcane-ward-1061.js');
 const card={id:Ward.cardId,uid:'ROOM-WARD-CARD',name:'Arcane Ward',cost:2,speed:'Action'};
 const {a,b,name}=await room('E040',{owner:'Vaelis',enemy:{hp:2,encounterToken:'ward-crypt'},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
  g.partyHeroes=['Vaelis','Aldric'];g.activeHero='Vaelis';
  g.heroRuntimeStates={Vaelis:{hp:4,maxHp:10,x:0,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped.Vaelis={Weapon:'EQ024',Accessory:[]};g.inventory.Vaelis=[];
  g.tiles['2,0'].enemies=g.tiles['0,0'].enemies.splice(0);
  g.tiles['7,0']={id:'L054',name:'Unrevealed Location',unrevealed:true,edges:{},enemies:[]};
 }});
 const pending=(await a.canonical()).data,cmd={id:'WARD-EXACT',cardUid:card.uid,tileKey:'1,0'};
 assert.equal((await b.rpc('MECHANICS_COMMAND',Ward.op,cmd)).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await a.rpc('MECHANICS_COMMAND',Ward.op,{...cmd,tileKey:'7,0'})).type,'MECHANICS_COMMAND_REJECTED');
 const save=path.join(dir,name+'.json');fs.mkdirSync(save+'.tmp');
 try{assert.match((await a.rpc('MECHANICS_COMMAND',Ward.op,cmd)).data.reason,/placement could not be saved/);}
 finally{fs.rmdirSync(save+'.tmp');}
 const rolledBack=(await a.canonical()).data.game;
 assert.equal(Ward.active(rolledBack),null);
 assert.equal(rolledBack.heroRuntimeStates.Vaelis.actions,pending.game.heroRuntimeStates.Vaelis.actions);
 assert.equal(rolledBack.heroRuntimeStates.Vaelis.hand[0].uid,card.uid);
 const place=await a.rpc('MECHANICS_COMMAND',Ward.op,cmd);
 assert.equal(place.type,'MECHANICS_COMMAND_ACK',place.data.reason);
 assert.equal(place.data.result.cost,2);
 const armed=(await a.canonical()).data;
 assert.equal(armed.game.heroRuntimeStates.Vaelis.actions,pending.game.heroRuntimeStates.Vaelis.actions-2);
 assert.equal(armed.game.heroRuntimeStates.Vaelis.discard[0].uid,card.uid);
 assert.deepEqual(armed.game.tiles['1,0'].arcaneWard32527,Ward.active(armed.game));
 assert.equal((await a.rpc('MECHANICS_COMMAND',Ward.op,cmd)).data.duplicate,true);
 const stale=copy(armed);stale.game.arcaneWard3259={...Ward.active(armed.game),triggers:2,locationKey:'0,0'};
 stale.game.tiles['0,0'].arcaneWard32527=stale.game.arcaneWard3259;
 assert.equal((await patch(b,stale)).type,'STATE');
 const restored=(await a.canonical()).data.game;
 assert.deepEqual(Ward.active(restored),Ward.active(armed.game));
 assert.equal(restored.tiles['0,0'].arcaneWard32527,undefined);

 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const jobAt=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(jobAt,m=>m.type==='ROUND_RESOLVE')).data;
 const prior=(await a.canonical()).data,enemyId=one(prior.game).roomEnemyId3301;
 const evidence={wardId:cmd.id,enemyId,tileKey:'1,0',route:['2,0','1,0'],beforeHp:2};
 const entry=(socket,id,hit)=>socket.wait(socket.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:job.phaseTxnId,
  targetId:'Vaelis',sourceHash1074:C.source.sha256,arcaneWardEntry1061:hit}),m=>m.data?.id===id);
 assert.equal((await entry(b,'WARD-FOREIGN-WORKER',evidence)).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await entry(a,'WARD-FORGED-ROUTE',{...evidence,route:['0,0','1,0']})).data.wardEntry,null);
 assert.equal((await entry(a,'WARD-FORGED-HEALTH',{...evidence,beforeHp:1})).data.wardEntry,null);
 const accepted=await entry(a,'WARD-ROUTED-ENTRY',evidence),{wardEntry,divineResolve}=accepted.data;
 assert.equal(accepted.type,'ENEMY_CHOICE_RESULT1074');
 assert.equal(wardEntry.damage,2);assert.equal(wardEntry.afterHp,0);assert.equal(wardEntry.credited,true);
 assert.equal(wardEntry.ward.triggers,1);assert.equal(wardEntry.ward.roundTriggered,1);
 assert.deepEqual(divineResolve,{hero:'Vaelis',enemyId,used:true,heal:2,encounter:divineResolve.encounter});
 assert.deepEqual((await entry(a,'WARD-DUPLICATE-ENTRY',evidence)).data.wardEntry,wardEntry);
 const state=copy(prior);Object.assign(state.game,{round:2,phase:'Hero Phase',heroKills3259:{Vaelis:1,Aldric:0}});
 state.game.tiles['2,0'].enemies=[];
 state.game.heroRuntimeStates.Vaelis.hp=6;
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/approved Arcane Ward entry/);
 Ward.sync(state.game,wardEntry.ward);
 assert.match((await commit()).data.reason,/Divine Resolve from Arcane Ward/);
 state.game.divineResolve1061=[divineResolve.encounter];
 const done=await commit();assert.equal(done.type,'ROUND_RESOLVE_ACK',done.data.reason);
 const saved=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.equal(saved.heroRuntimeStates.Vaelis.hp,6);
 assert.deepEqual(Ward.active(saved),wardEntry.ward);
 assert.deepEqual(saved.divineResolve1061,[divineResolve.encounter]);
 assert.equal((await entry(a,'WARD-STALE-ENTRY',evidence)).type,'ENEMY_CHOICE_REJECTED1074');
});

test('A paid Arcane Ward proves the exact owned Vampiric Longsword defeat without Life Drain through phase rollback',async()=>{
 const Ward=require('../public/arcane-ward-1061.js');
 const card={id:Ward.cardId,uid:'VAMPIRIC-WARD-CARD',name:'Arcane Ward',cost:2,speed:'Action'},weapon='vaelis-ward-sword';
 const {a,b,name}=await room('E040',{owner:'Vaelis',enemy:{hp:2,encounterToken:'ward-only-credit'},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
  g.partyHeroes=['Vaelis','Aldric'];g.activeHero='Vaelis';
  g.heroRuntimeStates={Vaelis:{hp:4,maxHp:10,x:0,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped.Vaelis={Weapon:'EQ007',Accessory:[]};g.inventory.Vaelis=[];
  g.equippedInstances1061={Vaelis:{Weapon:{id:'EQ007',kind:'equipment',key:'equipment:EQ007',qty:1,instanceId:weapon,attachment:{id:'CR183'}}}};
  g.tiles['2,0'].enemies=g.tiles['0,0'].enemies.splice(0);
 }});
 const base=(await a.canonical()).data.game;
 const cast=await a.rpc('MECHANICS_COMMAND',Ward.op,{id:'VAMPIRIC-WARD',cardUid:card.uid,tileKey:'1,0'});
 assert.equal(cast.type,'MECHANICS_COMMAND_ACK',cast.data.reason);
 assert.equal(cast.data.result.cost,2);
 const armed=(await a.canonical()).data.game;
 assert.equal(armed.heroRuntimeStates.Vaelis.actions,base.heroRuntimeStates.Vaelis.actions-2);
 assert.deepEqual(armed.heroRuntimeStates.Vaelis.hand,[]);
 assert.deepEqual(armed.heroRuntimeStates.Vaelis.discard.map(card=>card.uid),[card.uid]);
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const prior=(await a.canonical()).data,enemyId=one(prior.game).roomEnemyId3301;
 const request={phaseTxnId:job.phaseTxnId,targetId:'Vaelis',sourceHash1074:C.source.sha256,
  arcaneWardEntry1061:{wardId:cast.data.result.ward.id,enemyId,tileKey:'1,0',route:['2,0','1,0'],beforeHp:2}};
 const entry=(socket,id,changes={})=>socket.wait(socket.send('ENEMY_CHOICE_REQUEST1074',{...request,id,...changes}),m=>m.data?.id===id);
 assert.equal((await entry(b,'VAMPIRIC-WARD-FOREIGN')).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await entry(a,'VAMPIRIC-WARD-WRONG-ENEMY',{arcaneWardEntry1061:{...request.arcaneWardEntry1061,enemyId:'unrelated'}})).data.wardEntry,null);
 const accepted=(await entry(a,'VAMPIRIC-WARD-ENTRY')).data,ward=accepted.wardEntry,proof=ward.vampiricDefeat1061;
 assert.deepEqual(proof,{wardId:request.arcaneWardEntry1061.wardId,enemyId,hero:'Vaelis',weapon,blood:proof.blood});
 assert.equal(ward.credited,true);assert.equal(ward.afterHp,0);assert.equal(accepted.divineResolve,null);
 assert.deepEqual((await entry(a,'VAMPIRIC-WARD-REPLAY')).data.wardEntry,ward);
 const state=copy(prior),game=state.game;
 Object.assign(game,{round:2,phase:'Hero Phase',heroKills3259:{Vaelis:1,Aldric:0}});
 game.tiles['2,0'].enemies=[];Ward.sync(game,ward.ward);
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/approved Blood Hunger/);
 W.state(game).effects.push({...proof.blood,amount:2});
 assert.match((await commit()).data.reason,/approved Blood Hunger/);
 W.state(game).effects=[proof.blood,proof.blood];
 assert.match((await commit()).data.reason,/approved Blood Hunger/);
 W.state(game).effects=[proof.blood];
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/Arcane Ward could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 const rolledBack=(await b.canonical()).data.game;
 assert.equal(rolledBack.heroRuntimeStates.Vaelis.hp,4);assert.equal(Ward.active(rolledBack).triggers,0);
 assert.equal(one(rolledBack).hp,2);assert.equal(W.buffs(rolledBack,'Vaelis','attack'),0);
 const done=await commit();assert.equal(done.type,'ROUND_RESOLVE_ACK',done.data.reason);
 const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(saved.heroRuntimeStates.Vaelis.hp,4);assert.equal(Ward.active(saved).triggers,1);
 assert.equal(saved.heroKills3259.Vaelis,1);assert.equal(one(saved),undefined);
 assert.equal(W.state(saved).receipts.lifeDrain1061,undefined);
 assert.deepEqual(W.state(saved).effects.filter(row=>row.sourceId==='EQ007'),[proof.blood]);
 assert.equal((await entry(a,'VAMPIRIC-WARD-STALE')).type,'ENEMY_CHOICE_REJECTED1074');
});

for(const weapon of ['EQ024','EQ007'])test(`A typed Earthbreaker Push into an Arcane Ward credits Vaelis instead of the mover with ${weapon}`,async()=>{
 const Ward=require('../public/arcane-ward-1061.js'),Maul=require('../public/maul-of-the-mountain-1061.js');
 const card={id:Ward.cardId,uid:'PUSH-WARD-CARD',name:'Arcane Ward',cost:2,speed:'Action'};
 const {a:vaelis,b:lyra}=await room('E040',{owner:'Vaelis',peer:'Lyra',enemy:{hp:3,encounterToken:'forced-ward-crypt'},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
  g.partyHeroes=['Vaelis','Lyra'];g.activeHero='Vaelis';
  g.heroRuntimeStates={Vaelis:{hp:4,maxHp:10,x:0,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped.Vaelis={Weapon:weapon,Accessory:[]};g.inventory.Vaelis=[];g.equipped.Lyra.Weapon='EQ023';
 }});
 const armed=await vaelis.rpc('MECHANICS_COMMAND',Ward.op,{cardUid:card.uid,tileKey:'1,0'});
 assert.equal(armed.type,'MECHANICS_COMMAND_ACK',armed.data.reason);
 assert.equal((await vaelis.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await lyra.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 assert.equal((await lyra.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'maul-attack-payment'})).type,'TURN_COMMAND_ACK');
 const attack=await hit(lyra,1,{weaponAttack:true,maulAttack1061:{weapon:'EQ023'}});
 assert.equal(attack.ack.type,'COMBAT_COMMAND_ACK',attack.ack.data.reason);
 const before=(await vaelis.canonical()).data.game,[offer]=Maul.pending(before,'Lyra');
 const enemy=one(before);assert.ok(offer);assert.equal(enemy.hp,2);
 const push=await lyra.rpc('MECHANICS_COMMAND','MAUL_PUSH_1061',{offerId:offer.id,destination:'1,0'});
 assert.equal(push.type,'MECHANICS_COMMAND_ACK',push.data.reason);
 const complete=(await vaelis.canonical()).data.game;
 if(weapon==='EQ024')assert.deepEqual(push.data.result.divineResolve,{hero:'Vaelis',enemyId:enemy.roomEnemyId3301,amount:2});
 else{
  const proof=push.data.result.vampiricDefeat1061;
  assert.deepEqual(proof,{wardId:armed.data.result.ward.id,enemyId:enemy.roomEnemyId3301,hero:'Vaelis',weapon:'EQ007',blood:proof.blood});
  assert.deepEqual(W.state(complete).effects.filter(row=>row.sourceId==='EQ007'),[proof.blood]);
  assert.equal(W.state(complete).receipts.lifeDrain1061,undefined);
 }
 assert.equal(one(complete),undefined);
 assert.equal(Ward.active(complete).triggers,1);
 assert.equal(complete.heroRuntimeStates.Vaelis.hp,weapon==='EQ024'?6:4);
 assert.equal(complete.lyra.hp,before.lyra.hp);
 assert.equal(complete.heroKills3259.Vaelis,1);
});

test('A paid Ward damages the fresh Q058 Crisis arrival once, even across room save rollback',async()=>{
 const Ward=require('../public/arcane-ward-1061.js');
 const card={id:Ward.cardId,uid:'Q058-WARD-CARD',name:'Arcane Ward',cost:2,speed:'Action'};
 const sites=['L163','L164','L165','L166'];
 const {a,b,name}=await room('E090',{owner:'Vaelis',setup(g){
  Object.assign(g.campaign,{currentQuest:'Q058',activeEvent:'WE020',questStatus:{Q058:'Available'}});
  g.campaign.c56Quest={id:'Q058',resolved:false,counters:{crisis:1,savedSites:0},flags:{q058ChosenSites:sites},
   objectives:Object.fromEntries(sites.map(loc=>[loc+'#0',{loc,hp:1,max:1,kind:'Site',label:'Site'}]))};
  g.partyHeroes=['Vaelis','Aldric'];g.activeHero='Vaelis';
  g.heroRuntimeStates={Vaelis:{hp:4,maxHp:10,x:0,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped.Vaelis={Weapon:'EQ024',Accessory:[]};g.inventory.Vaelis=[];
  g.tiles['0,0'].id='L162';g.tiles['0,0'].enemies=[];g.tiles['1,0'].id='L163';g.tiles['2,0'].id='L164';
 }});
 const cast=await a.rpc('MECHANICS_COMMAND',Ward.op,{cardUid:card.uid,tileKey:'1,0'});
 assert.equal(cast.type,'MECHANICS_COMMAND_ACK',cast.data.reason);
 assert.equal(cast.data.result.cost,2);
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const prior=(await a.canonical()).data,state=copy(prior),phase=state.game;
 phase.phase='World Phase';W.phaseEnd(phase);
 assert.equal(W.q058EndEnemyPhase(phase).crisis,2);
 phase.round=2;phase.phase='Hero Phase';
 const wave=Ward.q058CrisisArrivals(phase);
 assert.equal(wave.tileKey,'1,0');assert.equal(wave.enemies[0].hp,14);
 const result={token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:job.round,state};
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',result),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 wave.enemies[0].hp=12;
 assert.match((await commit()).data.reason,/exact fresh Q058 Crisis arrivals/);
 wave.enemies[0].hp=14;
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/Arcane Ward could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 const rolledBack=(await b.canonical()).data.game;
 assert.equal(Ward.active(rolledBack).triggers,0);
 assert.equal(rolledBack.tiles['1,0'].enemies.length,0);
 assert.equal(rolledBack.round,1);
 const accepted=await commit();assert.equal(accepted.type,'ROUND_RESOLVE_ACK',accepted.data.reason);
 const committed=(await b.canonical()).data.game;
 assert.deepEqual(Ward.q058CrisisArrivals(committed).enemies.map(enemy=>enemy.hp),[12]);
 assert.equal(Ward.active(committed).triggers,1);assert.equal(Ward.active(committed).roundTriggered,1);
 assert.equal(committed.heroRuntimeStates.Vaelis.hp,4);
 assert.equal(committed.divineResolve1061,undefined);
 assert.deepEqual(Ward.active(JSON.parse(fs.readFileSync(file,'utf8')).state.game),Ward.active(committed));
});

test('Time Stop can place Arcane Ward with the exact offered non-Spell card for zero Actions',async()=>{
 const Ward=require('../public/arcane-ward-1061.js');
 const cards=[{id:'H004-020',uid:'STOP-SCOPE',name:'Time Stop',cost:3,speed:'Action',traits:'Arcane; Spell'},
  {id:Ward.cardId,uid:'STOP-WARD-CARD',name:'Arcane Ward',cost:2,speed:'Action',traits:'Arcane; Ward; Ritual'}];
 const {a,b}=await room('E040',{owner:'Vaelis',setup(g){
  Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
  g.partyHeroes=['Vaelis','Aldric'];g.activeHero='Vaelis';
  g.heroRuntimeStates={Vaelis:{hp:4,maxHp:10,x:0,y:0,actions:0,conditions:[],deck:[],hand:cards,discard:[]}};
  g.equipped.Vaelis={Weapon:'EQ024',Accessory:[]};g.inventory.Vaelis=[];
 }});
 const stop=await a.rpc('MECHANICS_COMMAND','RUNIC_TIME_STOP_START_1061',{cardUid:cards[0].uid});
 assert.equal(stop.type,'MECHANICS_COMMAND_ACK',stop.data.reason);
 const pending=(await a.canonical()).data.game,offerId=pending.runicTimeStopOffer1061.id;
 const choice={offerId,cardId:cards[1].id,cardUid:cards[1].uid};
 const place={cardUid:cards[1].uid,tileKey:'2,0',runicTimeStop1061:choice};
 assert.equal((await a.rpc('MECHANICS_COMMAND',Ward.op,{...place,runicTimeStop1061:{...choice,offerId:'stale'}})).type,'MECHANICS_COMMAND_REJECTED');
 const accepted=await a.rpc('MECHANICS_COMMAND',Ward.op,place);
 assert.equal(accepted.type,'MECHANICS_COMMAND_ACK',accepted.data.reason);
 assert.equal(accepted.data.result.cost,0);
 const after=(await b.canonical()).data.game;
 assert.equal(after.heroRuntimeStates.Vaelis.actions,pending.heroRuntimeStates.Vaelis.actions);
 assert.deepEqual(after.heroRuntimeStates.Vaelis.discard.map(card=>card.uid),cards.map(card=>card.uid));
 assert.equal(after.runicTimeStopOffer1061,undefined);
 assert.equal(Ward.active(after).locationKey,'2,0');
});

test('Q012 room awards one Ancient Banner after four paid Banners and an actual E032 defeat', {timeout:20000}, async()=>{
 const {a:lyra,b:aldric,name}=await room('E032',{enemy:{hp:2,enemyState1074:{lastStand:true}},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q012',activeEvent:'WE004',questStatus:{Q012:'Available'},
   genericQuest:{id:'Q012',resolved:false,flags:{q012Setup:true},counters:{banners:4}}});
  Object.assign(g.tiles['0,0'],{id:'L021',name:'Goblin Throne Room'});
  g.partyQuestItems=[];g.lootDeck=['LT031','LT134','LT094',{id:'LT160',qty:'1'},'LT034'];g.equipmentDecks={Legendary:['EQ008','EQ012']};
 }});
 const completion=state=>{
  const proposed=copy(state),c=proposed.game.campaign;
  c.genericQuest.resolved=true;c.questStatus.Q012='Completed';
  c.lastQuestOutcome={quest:'Q012',outcome:'Completed',day:c.day};
  c.history.push({event:'WE004',...c.lastQuestOutcome});c.day++;c.downtime=true;
  return proposed;
 };
 const initial=(await lyra.canonical()).data;
 const injected=copy(initial);
 injected.game.campaign.genericQuest.counters.banners=0;
 injected.game.q012BannerAuthority1061.remaining=0;
 injected.game.q012GoblinKingDefeat1061={uid:one(initial.game).roomEnemyId3301,tileKey:'0,0',round:1};
 injected.game.partyQuestItems.push('LT134');
 for(const id of ['LT134','LT094','LT160'])injected.game.inventory.Lyra.push({key:'loot:'+id,kind:'loot',id,qty:1});
 injected.game.campaign.q012Trophies1061={quest:'Q012',event:'WE004',instance:injected.game.campaign.instanceId32537,day:1,source:'Q012-victory'};
 assert.equal((await patch(lyra,injected)).type,'STATE');
 let canonical=(await aldric.canonical()).data;
 assert.equal(canonical.game.q012BannerAuthority1061.remaining,4);
 assert.equal(canonical.game.q012GoblinKingDefeat1061,undefined);
 assert.deepEqual(canonical.game.inventory.Lyra,[]);
 assert.deepEqual(canonical.game.partyQuestItems,[]);
 assert.equal(canonical.game.campaign.q012Trophies1061,undefined);
 const resourceAt=lyra.send('REQUEST_RESOURCE_STATE',{});
 const {data:resource}=await lyra.wait(resourceAt,m=>m.type==='RESOURCE_STATE');
 const forged=copy(resource.resources);
 forged.lootDeck=forged.lootDeck.filter(item=>!['LT094','LT160'].includes(typeof item==='string'?item:item.id));
 forged.inventory.Lyra.push({key:'loot:LT094',kind:'loot',id:'LT094',qty:1},{key:'loot:LT160',kind:'loot',id:'LT160',qty:1});
 const attempted=await lyra.rpc('RESOURCE_COMMAND','',{baseSeq:resource.seq,resources:forged});
 assert.equal(attempted.type,'RESOURCE_COMMAND_ACK',attempted.data.reason);
 assert.deepEqual(attempted.data.resource.resources.inventory.Lyra,[]);
 assert.deepEqual(attempted.data.resource.resources.lootDeck,resource.resources.lootDeck);
 assert.match((await patch(lyra,completion(canonical))).data.reason,/Destroy all four Banners/);
 const prevented=await hit(lyra,2);
 assert.equal(prevented.ack.type,'COMBAT_COMMAND_ACK',prevented.ack.data.reason);
 assert.equal(prevented.event.afterDamage,0);

 const pay=(socket,id,delta=-1)=>socket.rpc('TURN_COMMAND','ADJUST_ACTIONS',{id,delta,reason:'q012-banner-payment'});
 assert.equal((await pay(aldric,'wrong-active-hero')).type,'TURN_COMMAND_REJECTED');
 assert.equal((await pay(lyra,'wrong-price',-2)).type,'TURN_COMMAND_REJECTED');
 for(const id of ['banner-1','banner-2','banner-3'])assert.equal((await pay(lyra,id)).type,'TURN_COMMAND_ACK');
 assert.equal((await pay(lyra,'banner-1')).data.duplicate,true);
 assert.equal((await aldric.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const lastPayment=await pay(aldric,'banner-4');
 assert.equal(lastPayment.type,'TURN_COMMAND_ACK',lastPayment.data.reason);
 canonical=(await aldric.canonical()).data;
 assert.equal(canonical.game.q012BannerAuthority1061.remaining,0);
 assert.equal(canonical.game.campaign.genericQuest.counters.banners,0);
 assert.deepEqual(canonical.game.q012BannerAuthority1061.payments.map(row=>row.hero),['Lyra','Lyra','Lyra','Aldric']);
 assert.match((await patch(aldric,completion(canonical))).data.reason,/Defeat the Goblin King/);
 assert.equal((await aldric.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true})).type,'TURN_COMMAND_ACK');
 const killed=await hit(aldric,2,{attackerId:'Aldric'});
 assert.equal(killed.ack.type,'COMBAT_COMMAND_ACK',killed.ack.data.reason);
 assert.equal(killed.event.afterDamage,2);
 canonical=(await aldric.canonical()).data;
 assert.equal(canonical.game.q012GoblinKingDefeat1061.uid,one(initial.game).roomEnemyId3301);
 const claim=completion(canonical),file=path.join(dir,name+'.json');
 fs.mkdirSync(file+'.tmp');
 assert.match((await patch(aldric,claim)).data.reason,/victory could not be saved/);
 fs.rmdirSync(file+'.tmp');
 const afterFailedSave=(await aldric.canonical()).data.game;
 assert.equal(afterFailedSave.campaign.questStatus.Q012,'Available');
 assert.equal(afterFailedSave.campaign.q012Trophies1061,undefined);
 assert.equal(afterFailedSave.campaign.q012HeroWrit1061,undefined);
 assert.equal(afterFailedSave.partyQuestItems.includes('LT135'),false);
 assert.deepEqual(afterFailedSave.lootDeck,resource.resources.lootDeck);
 assert.equal((await patch(aldric,claim)).type,'STATE');
 const paid=(await lyra.canonical()).data.game;
 assert.equal(paid.campaign.questStatus.Q012,'Completed');
 assert.deepEqual(paid.partyQuestItems,['LT134','LT135']);
 assert.deepEqual(paid.lootDeck,['LT031','LT034']);
 const receipt=Object.values(paid.campaign.questRewardReceipts33622).find(row=>row.quest==='Q012');
 assert.deepEqual(receipt.questItems,['LT134','LT135']);
 assert.equal(paid.campaign.ancientBanner1061.source,'Q012-victory');
 assert.equal(paid.campaign.q012HeroWrit1061.status,'awarded');
 assert.deepEqual(receipt.q012HeroWrit1061,paid.campaign.q012HeroWrit1061);
 const trophies={LT094:{status:'awarded',hero:'Aldric'},LT160:{status:'awarded',hero:'Aldric'}};
 assert.deepEqual(paid.campaign.q012Trophies1061.items,trophies);
 assert.deepEqual(receipt.q012Trophies1061,paid.campaign.q012Trophies1061);
 assert.deepEqual(paid.inventory.Aldric.filter(item=>item.kind==='loot').map(({id,qty})=>({id,qty})),[{id:'LT094',qty:1},{id:'LT160',qty:1}]);
 assert.deepEqual(paid.inventory.Lyra.filter(item=>item.kind==='loot'),[]);
 assert.equal((await patch(aldric,claim)).type,'STATE');
 assert.deepEqual((await lyra.canonical()).data.game.partyQuestItems,['LT134','LT135']);
 for(const socket of [lyra,aldric])socket.ws.terminate();
 const stopped=once(processHandle,'exit');processHandle.kill('SIGTERM');await stopped;
 await startServer();
 const resumed=await connect(name,'Lyra');
 const joined=await resumed.wait(resumed.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 assert.deepEqual(joined.data.game.partyQuestItems,['LT134','LT135']);
 assert.deepEqual(joined.data.game.campaign.q012HeroWrit1061,paid.campaign.q012HeroWrit1061);
 assert.deepEqual(joined.data.game.campaign.questRewardReceipts33622[receipt.key],receipt);
 assert.deepEqual(joined.data.game.campaign.q012Trophies1061.items,trophies);
 assert.deepEqual(joined.data.game.inventory.Aldric,paid.inventory.Aldric);
});

function q030Setup(prior=0,core=false){return (g,en)=>{g.campaign.currentQuest='Q030';g.campaign.activeEvent='WE010';g.campaign.c34Quest={id:'Q030',resolved:false,counters:{},flags:{},objectives:Object.fromEntries([0,1,2].map(i=>['L109#'+i,{loc:'L109',hp:i<prior?0:1,max:2}]))};g.tiles['0,0'].id='L109';g.partyQuestItems=core?['LT168']:[];W.state(g).q030={destroyed:Array.from({length:prior},(_,i)=>'L109#'+i),swings:Object.fromEntries(Array.from({length:prior},(_,i)=>[i+1,{status:'resolved'}])),coreUsed:false,historyOrigin:'explicit-fixture-history'};en.hp=15}}
async function answerQ030(a,b,e,optionId,{wrongOwner=false}={}){const id='Q030-CHOICE-'+(++commandSerial),owner=e.targetId===a.hero?a:b,at=owner.messages.length;a.send('ENEMY_CHOICE_REQUEST1074',{id,sourceUid:e.sourceUid,ability:e.ability,targetId:e.targetId});const offer=await owner.wait(at,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===id);assert.equal(offer.data.hero,e.targetId);if(wrongOwner){const other=owner===a?b:a,pos=other.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId});assert.equal((await other.wait(pos,m=>m.data?.id===id&&/REJECTED/.test(m.type))).type,'ENEMY_CHOICE_REJECTED1074')};const before=a.messages.length;owner.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId});return a.wait(before,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===id)}

test('Q030 canonical interaction commits payment and Lock Health together, preserving the result through stale snapshots and duplicate commands',{timeout:20000},async()=>{
 const setup=q030Setup(),{a,b}=await room('E060',{setup(g,en){setup(g,en);g.campaign.c34Quest.objectives['L109#0'].hp=2}}),before=(await a.canonical()).data;
 const denied=await a.rpc('MECHANICS_COMMAND','Q030_CHAIN_LOCK_1074',{sourceHash1074:'wrong',lockId:'L109#0'});assert.equal(denied.type,'MECHANICS_COMMAND_REJECTED');assert.equal((await b.canonical()).data.game.lyra.actions,3);
 const ack=await a.rpc('MECHANICS_COMMAND','Q030_CHAIN_LOCK_1074',{lockId:'L109#0'});assert.equal(ack.type,'MECHANICS_COMMAND_ACK',ack.data.reason);assert.equal(ack.data.result.damage,1);assert.equal(ack.data.result.destroyed,false);
 await patch(a,before);for(const c of [a,b]){const g=(await c.canonical()).data.game;assert.equal(g.campaign.c34Quest.objectives['L109#0'].hp,1);assert.equal(g.lyra.actions,2)}
 const replay=await a.rpc('MECHANICS_COMMAND','Q030_CHAIN_LOCK_1074',{id:ack.data.id,lockId:'L109#0'});assert.equal(replay.data.duplicate,true);assert.equal((await a.canonical()).data.game.lyra.actions,2);
});
test('Q030 first-swing destinations are owned by each Hero, stay legal, and replay forced entry effects once',{timeout:20000},async()=>{
 const setup=q030Setup(),{a,b}=await room('E060',{setup(g,en){setup(g,en);W.apply(g,{type:'piece',kind:'BurningTrail',key:'1,0',entryDamage:1,consumeOnEntry:true,sourceId:'E061',sourceUid:'trail',ability:'E061.BurningTrail'});W.apply(g,{type:'movePenalty',targetId:'Lyra',sourceId:'E020',sourceUid:'wolf',ability:'E020.HamstringBite',amount:1,nextMoveOnly:true})}});
 const ack=await a.rpc('MECHANICS_COMMAND','Q030_CHAIN_LOCK_1074');assert.equal(ack.type,'MECHANICS_COMMAND_ACK',ack.data.reason);let g=(await a.canonical()).data.game;assert.equal(g.lyra.actions,2);assert.equal(W.q030Pending(g).length,2);
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_REJECTED');
 await answerQ030(a,b,W.q030Pending(g).find(e=>e.targetId==='Lyra'),'1,0',{wrongOwner:true});g=(await a.canonical()).data.game;await answerQ030(a,b,W.q030Pending(g).find(e=>e.targetId==='Aldric'),'1,0',{wrongOwner:true});
 for(const c of [a,b]){g=(await c.canonical()).data.game;assert.equal(g.lyra.x,1);assert.equal(g.hero.x,1);assert.equal(g.lyra.hp,7);assert.equal(g.hp,12);assert.equal(g.lyra.actions,2);assert.equal(g.actions,0);assert.equal(W.heroEffects(g,'Lyra','movePenalty').length,1);assert.equal(W.q030Pending(g).length,0)}
});
test('Q030 Core choice cancels the exact third consequence once and keeps the final Lock and floor released across rejoin',{timeout:20000},async()=>{
 const {a,b}=await room('E060',{setup:q030Setup(2,true)});assert.equal((await hit(a,5)).event.afterDamage,1);const old=(await a.canonical()).data;
 assert.equal((await a.rpc('MECHANICS_COMMAND','Q030_CHAIN_LOCK_1074')).type,'MECHANICS_COMMAND_ACK');let g=(await a.canonical()).data.game;const effect=W.q030Pending(g)[0];assert.equal(effect.type,'choice');const result=await answerQ030(a,b,effect,'cancel');assert.equal(result.data.canonical,true);g=(await b.canonical()).data.game;assert.equal(W.state(g).q030.coreUsed,true);assert.equal(W.q030Pending(g).length,0);assert.deepEqual(g.partyQuestItems,['LT168']);assert.equal(g.campaign.c34Quest.objectives['L109#2'].hp,0);assert.equal(g.lyra.actions,2);
 await patch(a,old);assert.equal((await hit(a,4)).event.afterDamage,4);const closed=once(b.ws,'close');b.ws.terminate();await closed;const again=await connect(a.room,'Aldric'),at=again.send('JOIN',{});await again.wait(at,m=>m.type==='ROOM_STATE');g=(await again.canonical()).data.game;assert.equal(one(g).hp,10);assert.equal(W.state(g).q030.coreUsed,true);assert.equal(g.campaign.c34Quest.objectives['L109#2'].hp,0);
});
test('Q030 START_ADVENTURE finalizes a fresh draft against the final party without reinitializing played saves',{timeout:20000},async()=>{
 const setup=q030Setup(),{a}=await room('E060',{setup(g,en){setup(g,en);g.tiles['0,0'].id='L105';g.tiles['0,0'].enemies=[];for(const o of Object.values(g.campaign.c34Quest.objectives))o.hp=2;g.partyHeroes=['Lyra'];delete W.state(g).q030;assert.equal(W.q030Setup(g,{fresh:true}).locks,2);g.partyHeroes=['Lyra','Aldric']}});
 const g=(await a.canonical()).data.game;assert.equal(Object.keys(g.campaign.c34Quest.objectives).length,3);assert.equal(g.enemyRules1074.q030.setup.partySize,2);assert.equal(g.enemyRules1074.q030.setup.finalized,true);assert.deepEqual(g.enemyRules1074.q030.destroyed,[]);
});
test('canonical Q029 to Q030 transition installs fresh Key-scaled Locks with a durable setup receipt',{timeout:20000},async()=>{
 const rules=require('../public/quest-transition-rules-33626.js'),{a,b}=await room('E001',{setup(g){g.campaign.currentQuest='Q029';g.campaign.activeEvent='WE010';g.campaign.questStatus={Q029:'Completed',Q030:'Available'};g.campaign.history=[{quest:'Q029',outcome:'Completed'}];g.partyQuestItems=['LT169']}}),current=await a.canonical(),candidate=copy(current.data),g=candidate.game;
 Object.assign(g,rules.canonicalResources(g,'Q030').values);g.round=1;g.phase='Hero Phase';g.campaign.currentQuest='Q030';g.campaign.downtime=false;g.campaign.c34Quest={id:'Q030',resolved:false,counters:{},flags:{},objectives:Object.fromEntries([0,1,2].map(i=>['L109#'+i,{loc:'L109',hp:2,max:2}]))};g.tiles={'0,0':{id:'L105',name:'Chasm Bridge',edges:{E:1},enemies:[]}};g.pool=[{id:'L109'}];g.hero={x:0,y:0};g.lyra.x=0;g.lyra.y=0;
 const id='Q030-TRANSITION-'+(++commandSerial),at=a.send('QUEST_TRANSITION_33626',{id,baseRevision:current.revision,fromQuest:'Q029',quest:'Q030',state:candidate}),ack=await a.wait(at,m=>m.data?.id===id&&/^QUEST_TRANSITION_(ACK|REJECTED)/.test(m.type));assert.equal(ack.type,'QUEST_TRANSITION_ACK_33626',ack.data.reason);
 for(const c of [a,b]){const next=(await c.canonical()).data.game;assert.equal(Object.keys(next.campaign.c34Quest.objectives).length,2);assert.equal(next.enemyRules1074.q030.setup.clanKey,true);assert.equal(next.enemyRules1074.q030.setup.finalized,true);assert.deepEqual(next.enemyRules1074.q030.destroyed,[]);assert.deepEqual(next.partyQuestItems,['LT169'])}
});
test('Q033 Regulator prevents one Forge Surge, keeps the Quest item and persists paid Nodes and spawning through a room rejoin',{timeout:20000},async()=>{
 const {a,b,name}=await room('E066',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q033',activeEvent:'WE012',questStatus:{Q033:'Available'},c34Quest:{id:'Q033',resolved:false,counters:{},flags:{},objectives:Object.fromEntries(Array.from({length:4},(_,index)=>[`L115#${index}`,{loc:'L115',hp:1,max:1}]))}});
  Object.assign(g.tiles['0,0'],{id:'L115',name:'Worldforge Antechamber',terrain:'Forge'});
  Object.assign(g.tiles['1,0'],{id:'L110',name:'Molten Works',terrain:'Forge'});
  g.partyQuestItems=['LT170'];
 }});
 const previous=(await a.canonical()).data;
 const wrong=await b.rpc('MECHANICS_COMMAND','Q033_FORGE_NODE_1074');
 assert.equal(wrong.type,'MECHANICS_COMMAND_REJECTED');
 const act=()=>a.rpc('MECHANICS_COMMAND','Q033_FORGE_NODE_1074');
 const file=path.join(dir,name+'.json'),firstId='Q033-FORGE-NODE-FAILURE-RETRY';
 fs.mkdirSync(file+'.tmp');
 const refused=await a.rpc('MECHANICS_COMMAND','Q033_FORGE_NODE_1074',{id:firstId});
 assert.equal(refused.type,'MECHANICS_COMMAND_REJECTED');
 assert.match(refused.data.reason,/could not be saved/);
 fs.rmdirSync(file+'.tmp');
 const untouched=(await a.canonical()).data.game;
 assert.equal(untouched.lyra.actions,3);
 assert.equal(untouched.campaign.c34Quest.objectives['L115#0'].hp,1);
 assert.equal(untouched.campaign.c34Quest.flags.regulatorSurgeRound,undefined);
 const first=await a.rpc('MECHANICS_COMMAND','Q033_FORGE_NODE_1074',{id:firstId});
 assert.equal(first.type,'MECHANICS_COMMAND_ACK',first.data.reason);
 assert.deepEqual([first.data.result.ordinal,first.data.result.prevented],[1,true]);
 const second=await act();
 assert.equal(second.type,'MECHANICS_COMMAND_ACK',second.data.reason);
 assert.deepEqual([second.data.result.ordinal,second.data.result.spawned],[2,'1,0']);
 assert.equal((await a.rpc('MECHANICS_COMMAND','Q033_FORGE_NODE_1074',{id:second.data.id})).data.duplicate,true);
 assert.equal((await patch(a,previous)).type,'STATE');
 const third=await act();
 assert.equal(third.type,'MECHANICS_COMMAND_ACK',third.data.reason);
 assert.deepEqual([third.data.result.ordinal,third.data.result.prevented],[3,false]);
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const again=await connect(a.room,'Aldric'),joined=again.send('JOIN',{});await again.wait(joined,m=>m.type==='ROOM_STATE');
 const state=(await again.canonical()).data.game;
 assert.deepEqual([state.lyra.hp,state.hp,state.lyra.actions],[7,11,0]);
 assert.deepEqual(Object.values(state.campaign.c34Quest.objectives).map(node=>node.hp),[0,0,0,1]);
 assert.equal(state.campaign.c34Quest.flags.regulatorSurgeRound,1);
 assert.deepEqual(state.partyQuestItems,['LT170']);
 assert.deepEqual(state.tiles['1,0'].enemies.map(W.enemyId),['E061']);
 const persisted=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.deepEqual(persisted.campaign.c34Quest,state.campaign.c34Quest);
 assert.deepEqual(persisted.partyQuestItems,state.partyQuestItems);
});
test('Q035 authenticates the Worldforge Master Key gate and paid paired Core Lift across save, stale sync and rejoin',{timeout:20000},async()=>{
 const locations=require('../public/location-quest-rules-33627.js');
 const quest=key=>({setup(g){
  Object.assign(g.campaign,{currentQuest:'Q035',activeEvent:'WE012',questStatus:{Q035:'Available'},c34Quest:{id:'Q035',resolved:false,flags:{},objectives:{}}});
  g.partyQuestItems=key?['LT171']:[];
  Object.assign(g.hero,{x:0,y:2});Object.assign(g.lyra,{x:0,y:2});
  const card=(id,name,terrain,edges,required=null)=>({id,name,terrain,edges,required,can:['Ancient','Forge','Cavern'],enemies:[],enc:false,visited:true,searchLimit:1});
  g.tiles={
   '0,0':card('L116','Heartshaft','Ancient',{N:1,E:0,S:1,W:1}),
   '0,1':card('L117','Broken Foundry','Forge',{N:1,E:1,S:1,W:0}),
   '0,2':card('L118','Ancient Lift','Ancient',{N:1,E:0,S:1,W:1})
  };
  g.pool=[{...card('L122','Worldforge Core','Forge',{N:1,E:1,S:1,W:0},'Heartshaft route'),visited:false}];
 }});
 const draw=hero=>hero.rpc('EXPLORATION_COMMAND','EXPLORE_DRAW',{origin:{x:0,y:2},validTileIds:['L122']});
 const unkeyed=await room('E001',quest(false));
 assert.equal((await draw(unkeyed.a)).type,'EXPLORATION_COMMAND_REJECTED');
 assert.equal((await unkeyed.a.canonical()).data.game.lyra.actions,3);

 const {a,b,name}=await room('E001',quest(true));
 const offered=await draw(a);
 assert.equal(offered.type,'EXPLORATION_COMMAND_ACK',offered.data.reason);
 assert.equal(offered.data.result.pending.tile.id,'L122');
 const placement=await a.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',{tileId:'L122',x:0,y:3,edges:{N:1,E:1,S:1,W:0}});
 assert.equal(placement.type,'EXPLORATION_COMMAND_ACK',placement.data.reason);
 assert.equal((await a.rpc('EXPLORATION_COMMAND','FIRST_VISIT',{tileKey:'0,3'})).type,'EXPLORATION_COMMAND_REJECTED');
 const before=(await a.canonical()).data;
 assert.equal(locations.q035LocationAvailable(before.game,'L123'),false);
 const args={ally:'Aldric',toKey:'0,3',id:'paid-core-lift'};
 const lift=(socket,values=args)=>socket.rpc('MECHANICS_COMMAND','Q035_CORE_LIFT_1074',values);
 assert.equal((await lift(b,{...args,ally:'Lyra'})).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await lift(a,{...args,toKey:'9,9'})).type,'MECHANICS_COMMAND_REJECTED');
 const file=path.join(dir,name+'.json');
 fs.mkdirSync(file+'.tmp');
 const refused=await lift(a);
 assert.equal(refused.type,'MECHANICS_COMMAND_REJECTED');
 assert.match(refused.data.reason,/could not be saved/);
 fs.rmdirSync(file+'.tmp');
 const untouched=(await a.canonical()).data.game;
 assert.deepEqual([untouched.lyra.actions,untouched.hero.y,untouched.lyra.y],[2,2,2]);
 const paid=await lift(a);
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 assert.equal(paid.data.result.cost,1);
 assert.equal((await lift(a)).data.duplicate,true);
 assert.equal((await patch(a,before)).type,'STATE');
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const again=await connect(a.room,'Aldric'),joined=again.send('JOIN',{});await again.wait(joined,m=>m.type==='ROOM_STATE');
 const g=(await again.canonical()).data.game;
 assert.deepEqual([g.lyra.actions,g.hero.y,g.lyra.y,g.actions],[1,3,3,0]);
 assert.deepEqual(g.partyQuestItems,['LT171']);
 assert.match(g.enemyRules1074.q035CoreLift.toKey,/^0,3$/);
 assert.equal(locations.q035LocationAvailable(g,'L123'),true);
 const persisted=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.deepEqual(persisted.enemyRules1074.q035CoreLift,g.enemyRules1074.q035CoreLift);
 assert.deepEqual(persisted.partyQuestItems,g.partyQuestItems);
});
test('Q038 allows the authored Briar Gate exit and reserves Moonherb Glade until three wilderness reveals',{timeout:20000},async()=>{
 const {a}=await room('E001',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q038',activeEvent:'WE013',questStatus:{Q038:'Available'},c34Quest:{id:'Q038',flags:{},objectives:{}}});
  g.tiles={'0,0':{id:'L127',name:'Lantern Apothecary',terrain:'Urban',can:['Urban','Grove'],traits:['Eldergrove'],edges:{N:1,E:1,S:0,W:1},enemies:[],visited:true}};
  g.pool=[{id:'L138',name:'Moonherb Glade',terrain:'Grove',edges:{N:1,E:1,S:1,W:0}},
   {id:'L132',name:'Briar Gate',terrain:'Forest',required:'Eldergrove',edges:{N:1,E:1,S:1,W:0}}];
 }});
 const draw=id=>a.rpc('EXPLORATION_COMMAND','EXPLORE_DRAW',{origin:{x:0,y:0},validTileIds:[id]});
 assert.equal((await draw('L138')).type,'EXPLORATION_COMMAND_REJECTED');
 const gate=await draw('L132');assert.equal(gate.type,'EXPLORATION_COMMAND_ACK',gate.data.reason);
 const placed=await a.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',{tileId:'L132',x:1,y:0,edges:{N:0,E:1,S:1,W:1}});
 assert.equal(placed.type,'EXPLORATION_COMMAND_ACK',placed.data.reason);
 const g=(await a.canonical()).data.game;
 assert.equal(g.tiles['1,0'].id,'L132');assert.equal(g.lyra.actions,2);
 assert.deepEqual(g.pool.map(tile=>tile.id),['L138']);
});
test('Q039 resolved Poisonous Spores uses the party Formula once with rollback and retry across room saves',{timeout:20000},async()=>{
 const {a,b,name}=await room('E001',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q039',activeEvent:'WE013',questStatus:{Q039:'Available'},c34Quest:{id:'Q039',flags:{},objectives:{}}});
  g.partyQuestItems=['LT173'];g.tiles['0,0'].enemies=[];
  Object.assign(g.tiles['0,0'],{id:'L133',name:'Moss Road',terrain:'Forest',searchLimit:2,searchCount:0,visited:true,enc:false});
  g.searchDeck=[{id:'SD048',name:'Poisonous Spores',category:'Hazard',elig:['Forest'],text:'The exploring Hero gains Poisoned.'}];
 }});
 const blight=require('../public/blight-encounter-rules-33624.js');
 const draw=()=>a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD048']});
 const request=(id)=>a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{id});
 assert.equal((await draw()).type,'EXPLORATION_COMMAND_ACK');
 const cancelled=await a.rpc('EXPLORATION_COMMAND','SEARCH_CANCEL');
 assert.equal(cancelled.type,'EXPLORATION_COMMAND_ACK',cancelled.data.reason);
 assert.equal(blight.bloomwardAvailable((await a.canonical()).data.game),true);
 assert.equal((await draw()).type,'EXPLORATION_COMMAND_ACK');
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 assert.match((await request('bloomward-sd048')).data.reason,/could not be saved/);
 fs.rmdirSync(file+'.tmp');
 const before=(await a.canonical()).data.game;
 assert.equal(blight.bloomwardAvailable(before),true);
 assert.equal(before.tiles['0,0'].searchCount,0);
 const first=await request('bloomward-sd048');
 assert.deepEqual(first.data.result.poisonousSpores,{ignored:true,poisoned:false});
 assert.equal((await request('bloomward-sd048')).data.duplicate,true);
 const used=(await b.canonical()).data.game;
 assert.equal(blight.bloomwardAvailable(used),false);
 assert.equal(S.has(used.lyra,'Poisoned'),false);
 assert.deepEqual(used.partyQuestItems,['LT173']);
 assert.equal(used.tiles['0,0'].searchCount,1);
 assert.equal((await draw()).type,'EXPLORATION_COMMAND_ACK');
 const next=await request('next-sd048');
 assert.deepEqual(next.data.result.poisonousSpores,{ignored:false,poisoned:true});
 const disk=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(S.has(disk.lyra,'Poisoned'),true);
 assert.equal(disk.tiles['0,0'].searchCount,2);
 assert.equal(blight.bloomwardAvailable(disk),false);
});
test('Q039 room awards one Blightheart Sample after the paid final Vein, immediate Matron activation and confirmed defeat',{timeout:20000},async()=>{
 const {a,b,name}=await room('E074',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q039',activeEvent:'WE013',c4Blight:4,questStatus:{Q039:'Available'},
   c34Quest:{id:'Q039',flags:{},objectives:{}}});
  Object.assign(g.tiles['0,0'],{id:'L139',name:'Blightheart Den',terrain:'Fungal',enemies:[]});
  W.q039RevealDen(g,'0,0');
  const roots=g.campaign.c34Quest.objectives;
  roots['L139#0'].hp=0;roots['L139#1'].hp=0;roots['L139#2'].hp=1;
  g.tiles['0,0'].enemies.find(enemy=>enemy.enemyId==='E074').hp=12;
  g.partyQuestItems=[];g.equipmentDecks={Rare:['EQ024']};
 }});
 const complete=snapshot=>{
  const state=copy(snapshot),c=state.game.campaign;
  c.c34Quest.resolved=true;c.questStatus.Q039='Completed';
  c.lastQuestOutcome={quest:'Q039',outcome:'Completed',day:c.day};
  c.history.push({event:'WE013',...c.lastQuestOutcome});c.day++;c.downtime=true;
  return state;
 };
 const before=(await a.canonical()).data;
 assert.match((await patch(a,complete(before))).data.reason,/Root Veins/);
 const damage=(player,extra={})=>player.rpc('MECHANICS_COMMAND','Q039_ROOT_VEIN_1074',{id:'last-root-vein',rootId:'L139#2',...extra});
 assert.equal((await damage(b)).type,'MECHANICS_COMMAND_REJECTED');
 const paid=await damage(a);
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 assert.deepEqual([paid.data.result.cost,paid.data.result.afterHp],[1,0]);
 let current=(await a.canonical()).data.game;
 assert.equal(current.lyra.actions,2);
 assert.deepEqual(current.partyQuestItems,[]);
 const started=a.send('ENEMY_ACTIVATION_REQUEST1074',{sourceHash1074:C.source.sha256});
 const job=(await a.wait(started,m=>m.type==='ENEMY_ACTIVATION_RESOLVE1074')).data;
 assert.equal(job.effect.sourceId,'Q039');
 const state=copy(job.state),board=state.game,matron=W.find(board,job.enemyId).en;
 W.activationStart(board,matron);W.activationEnd(board,matron);
 W.state(board).pending=W.state(board).pending.filter(effect=>effect.id!==job.effect.id);
 const resolved=a.send('ENEMY_ACTIVATION_RESULT1074',{token:job.token,beforeDigest:job.beforeDigest,sourceHash1074:C.source.sha256,state});
 const resolvedReply=await a.wait(resolved,m=>['ENEMY_ACTIVATION_ACK1074','ENEMY_ACTIVATION_REJECTED1074'].includes(m.type));
 assert.equal(resolvedReply.type,'ENEMY_ACTIVATION_ACK1074',resolvedReply.data.reason);
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true})).type,'TURN_COMMAND_ACK');
 const strike=await hit(a,24);
 assert.equal(strike.ack.type,'COMBAT_COMMAND_ACK',strike.ack.data.reason);
 const ready=(await a.canonical()).data;
 assert.equal(W.q039Victory(ready.game),true);
 const claim=complete(ready),file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 assert.match((await patch(a,claim)).data.reason,/victory could not be saved/);
 fs.rmdirSync(file+'.tmp');
 assert.deepEqual((await b.canonical()).data.game.partyQuestItems,[]);
 assert.equal((await patch(a,claim)).type,'STATE');
 current=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.deepEqual(current.partyQuestItems,['LT174']);
 assert.equal(current.campaign.c4Blight,3);
 const receipts=Object.values(current.campaign.questRewardReceipts33622);
 assert.equal(receipts.filter(r=>r.quest==='Q039').length,1);
 assert.deepEqual(receipts.find(r=>r.quest==='Q039').q039Matron,{uid:matron.enemyUid1074,round:1});
});
test('EQ143 Q039 settles Tempo on the moved Hero’s approved Riposte Master during Matron’s immediate job',async()=>{
 const hero='Lucien',O=await starterAttackRoom('Q039-TEMPO',(g)=>{
  Object.assign(g.campaign,{currentQuest:'Q039',activeEvent:'WE013',questStatus:{Q039:'Available'},
   c34Quest:{id:'Q039',flags:{},objectives:{}}});
  g.equipped[hero].Weapon='EQ010';
  Object.assign(g.tiles['0,0'],{id:'L137',name:'Fungal Hollow',terrain:'Fungal',enemies:[]});
  Object.assign(g.tiles['1,0'],{id:'L139',name:'Blightheart Den',terrain:'Fungal',enemies:[]});
  assert.equal(W.q039RevealDen(g,'1,0').changed,true);
  const roots=g.campaign.c34Quest.objectives;
  roots['L139#0'].hp=0;roots['L139#1'].hp=0;roots['L139#2'].hp=1;
 },hero);
 const {a,b,file,move,canonical,restored}=O;
 const damage=client=>client.rpc('MECHANICS_COMMAND','Q039_ROOT_VEIN_1074',{rootId:'L139#2'});
 assert.equal((await damage(a)).type,'MECHANICS_COMMAND_REJECTED');
 await move('0,0','1,0');
 const moved=await canonical();
 assert.equal(S.body(moved,hero).actions,2);
 assert.equal(moved.enemyRules1074.receipts.duelistTempoMoves1061[hero],S.activationToken(moved,hero));
 assert.equal((await damage(b)).type,'MECHANICS_COMMAND_REJECTED');
 const paid=await damage(a);
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 assert.deepEqual([paid.data.result.cost,paid.data.result.afterHp],[1,0]);
 const started=a.send('ENEMY_ACTIVATION_REQUEST1074',{sourceHash1074:C.source.sha256});
 const job=(await a.wait(started,m=>m.type==='ENEMY_ACTIVATION_RESOLVE1074')).data;
 assert.equal(job.effect.sourceUid,'Q039:RootVein:3');
 const state=copy(job.state),game=state.game,unit=S.body(game,hero);
 const original=await canonical(),target=W.find(game,job.enemyId),matron=target.en;
 assert.equal(W.enemyId(matron),'E074');
 assert.equal(unit.actions,1);
 assert.equal(game.roomAuthority3300.turnHero,hero);
 assert.equal(game.phase,'Hero Phase');
 assert.equal(starterUsed(game,hero,'EQ143'),undefined);
 W.activationStart(game,matron);
 assert.equal(W.B.attackKind(W.C.byId.E074,0),'melee');
 assert.equal(W.B.chooseTarget(W.context(game,matron)).id,hero);
 const hpBefore=unit.hp,hit={
  hitId:matron.enemyState1074.activationToken+'/1',enemyId:matron.roomEnemyId3301,enemyKey:target.key,
  attackResolved:true,melee:true,heroHpBefore:hpBefore,heroHpAfter:hpBefore-1,
  heroActionsBefore:unit.actions,attackOnlyActions:0,enemyHpBefore:matron.hp,beforeState:copy(matron.enemyState1074),
  heroConditions:copy(unit.conditions),enemyConditions:copy(matron.conditions),
 };
 const request={id:'TEMPO-MATRON-REACTION',phaseTxnId:job.token,targetId:hero,sourceUid:hit.enemyId,
  sourceHash1074:C.source.sha256,duelistRapierRiposte1061:hit};
 const sendRequest=client=>client.send('ENEMY_CHOICE_REQUEST1074',request);
 const offerAt=sendRequest(a);
 await a.wait(offerAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===request.id);
 const choice={id:request.id,optionId:'riposte'};
 assert.equal((await b.wait(b.send('ENEMY_CHOICE_RESPONSE1074',choice),m=>m.type==='ENEMY_CHOICE_REJECTED1074')).data.id,request.id);
 const approved=await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',choice),m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===request.id);
 const receipt=approved.data.riposte;
 assert.equal(receipt.enemyId,hit.enemyId);
 assert.deepEqual([receipt.heroActionsBefore,receipt.heroActionsAfter],[1,0]);
 const replay=require('../server/steel-longsword-riposte-1061.js');
 const comparison=copy(original);
 comparison.equipped[hero].Accessory=[];
 const ordinary=replay.verify(comparison,hero,hit,{immediateEnemyId:hit.enemyId,duelist:true});
 assert.ok(ordinary.receipt,ordinary.error);
 assert.equal(receipt.damage,ordinary.receipt.damage+1);
 unit.hp=hit.heroHpAfter;
 const riposte=W.duelistRapierRiposte(game,hero,matron,hit,{immediate:true});
 assert.deepEqual(riposte.receipt,receipt);
 const tempo={round:game.round,eventId:hit.hitId};
 assert.equal(starterUsed(game,hero,'EQ143')?.round,tempo.round);
 W.activationEnd(game,matron);
 W.state(game).pending=W.state(game).pending.filter(effect=>effect.id!==job.effect.id);
 // The authoritative result uses the approved strike, including when a worker omits this round marker.
 delete game.enemyRules1074.receipts.starterAttackBonuses1061[hero].EQ143;
 const commit=()=>a.wait(a.send('ENEMY_ACTIVATION_RESULT1074',{token:job.token,beforeDigest:job.beforeDigest,
  sourceHash1074:C.source.sha256,state}),m=>['ENEMY_ACTIVATION_ACK1074','ENEMY_ACTIVATION_REJECTED1074'].includes(m.type));
 fs.mkdirSync(file+'.tmp');
 try{
  const failure=await commit();
  assert.equal(failure.type,'ENEMY_ACTIVATION_REJECTED1074');
  assert.match(failure.data.reason,/Riposte Master could not be saved/);
  const unchanged=await canonical();
  assert.equal(W.find(unchanged,hit.enemyId).en.hp,hit.enemyHpBefore);
  assert.equal(starterUsed(unchanged,hero,'EQ143'),undefined);
 }finally{fs.rmdirSync(file+'.tmp')}
 const settled=await commit();
 assert.equal(settled.type,'ENEMY_ACTIVATION_ACK1074',settled.data.reason);
 const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 for(const board of [saved,await canonical(),await restored()]){
  assert.deepEqual(starterUsed(board,hero,'EQ143'),tempo);
  assert.deepEqual(board.duelistRapierRiposte1061[hero],receipt);
  assert.equal(W.find(board,hit.enemyId).en.hp,receipt.hpAfter);
  assert.equal(S.body(board,hero).actions,0);
 }
});

test('WE014 room Sample inspection records known Rite provenance once and survives room rejoin',{timeout:20000},async()=>{
 const {a,b,name}=await room('E076',{round:2,setup(g,enemy){
  const Blight=require('../public/blight-encounter-rules-33624.js');
  Object.assign(g.campaign,{currentQuest:'Q041',activeEvent:'WE014',questStatus:{Q041:'Available'},c34Quest:{id:'Q041',flags:{}}});
  Object.assign(g.tiles['0,0'],{id:'L144',name:'Ashen Grove',terrain:'Grove'});
  g.partyQuestItems=['LT174'];enemy.encounterToken='EN068-recorded';
  Blight.registerRite(g,'0,0',enemy.encounterToken);
  g.round=2;
  W.phaseEnd(g);
 }});
 const before=(await a.canonical()).data;
 assert.deepEqual(before.game.tiles['0,0'].blightPatchSources33624,[{origin:'thorned-circle',cardId:'EN068'}]);
 const inspect=(player,id='sample-inspection')=>player.rpc('MECHANICS_COMMAND','INSPECT_BLIGHT_SAMPLE_33624',{id,round:2});
 assert.equal((await inspect(b)).type,'MECHANICS_COMMAND_REJECTED');
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 assert.match((await inspect(a)).data.reason,/could not be saved/);
 fs.rmdirSync(file+'.tmp');
 assert.equal((await a.canonical()).data.game.campaign.c34Quest.flags.sampleInspection33624,undefined);
 const receipt=await inspect(a);
 assert.equal(receipt.type,'MECHANICS_COMMAND_ACK',receipt.data.reason);
 assert.deepEqual([receipt.data.result.identified,receipt.data.result.origin,receipt.data.result.cardId],[true,'thorned-circle','EN068']);
 assert.equal((await inspect(a)).data.duplicate,true);
 assert.match((await inspect(a,'second-sample-inspection')).data.reason,/already used/);
 const state=(await b.canonical()).data.game;
 assert.equal(state.lyra.actions,before.game.lyra.actions);
 assert.equal(state.tiles['0,0'].blightPatches33624,1);
 assert.deepEqual(state.partyQuestItems,['LT174']);
 assert.equal((await patch(b,before)).type,'STATE');
 const closed=once(b.ws,'close');b.ws.terminate();await closed;
 const observer=await connect(name,'Aldric');await observer.wait(observer.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const persisted=(await observer.canonical()).data.game;
 assert.match(persisted.campaign.c34Quest.flags.sampleInspection33624,/^Q041:/);
 assert.deepEqual(persisted.tiles['0,0'].blightPatchSources33624,state.tiles['0,0'].blightPatchSources33624);
});
test('Q030 remaining owner choices finish after the relay actor dies without restoring that Hero’s Action authority',{timeout:20000},async()=>{
 const setup=q030Setup(),{a,b}=await room('E060',{setup(g,en){setup(g,en);g.lyra.hp=1;W.apply(g,{type:'piece',kind:'BurningTrail',key:'1,0',entryDamage:1,consumeOnEntry:true,sourceId:'E061',sourceUid:'trail',ability:'E061.BurningTrail'})}});await a.rpc('MECHANICS_COMMAND','Q030_CHAIN_LOCK_1074');let g=(await a.canonical()).data.game;await answerQ030(a,b,W.q030Pending(g).find(e=>e.targetId==='Lyra'),'1,0');g=(await a.canonical()).data.game;assert.equal(g.lyra.hp,0);assert.notEqual(g.roomAuthority3300.turnHero,'Lyra');assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_REJECTED');
 await answerQ030(a,b,W.q030Pending(g).find(e=>e.targetId==='Aldric'),'1,0');g=(await b.canonical()).data.game;assert.equal(g.hero.x,1);assert.equal(W.q030Pending(g).length,0);assert.equal((await a.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_REJECTED');assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
});
test('Q030 pending owner choice hands off its resolver after disconnect and survives rejoin without replay',{timeout:20000},async()=>{
 const {a,b}=await room('E060',{setup:q030Setup()});await a.rpc('MECHANICS_COMMAND','Q030_CHAIN_LOCK_1074');let g=(await a.canonical()).data.game;await answerQ030(a,b,W.q030Pending(g).find(e=>e.targetId==='Lyra'),'1,0');g=(await a.canonical()).data.game;const effect=W.q030Pending(g)[0],oldId='Q030-OLD-OFFER-'+(++commandSerial),before=b.messages.length;a.send('ENEMY_CHOICE_REQUEST1074',{id:oldId,sourceUid:effect.sourceUid,ability:effect.ability,targetId:effect.targetId});await b.wait(before,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===oldId);
 const closed=once(a.ws,'close');a.ws.terminate();await closed;await b.wait(before,m=>m.type==='STATE'&&m.data?.game?.enemyRules1074?.q030?.choiceResolver==='Aldric');assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_REJECTED');
 const newId='Q030-HANDOFF-'+(++commandSerial),at=b.send('ENEMY_CHOICE_REQUEST1074',{id:newId,sourceUid:effect.sourceUid,ability:effect.ability,targetId:effect.targetId});await b.wait(at,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===oldId);b.send('ENEMY_CHOICE_RESPONSE1074',{id:oldId,optionId:'1,0'});await b.wait(at,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===newId);assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const lateId='Q030-LATE-'+(++commandSerial),late=b.send('ENEMY_CHOICE_REQUEST1074',{id:lateId,sourceUid:effect.sourceUid,ability:effect.ability,targetId:effect.targetId}),lateResult=await b.wait(late,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===lateId);assert.equal(lateResult.data.duplicate,true);assert.equal(lateResult.data.canonical,true);
 const again=await connect(b.room,'Lyra'),joined=again.send('JOIN',{});await again.wait(joined,m=>m.type==='ROOM_STATE');g=(await again.canonical()).data.game;assert.equal(g.hero.x,1);assert.equal(g.lyra.x,1);assert.equal(W.q030Pending(g).length,0);assert.equal(g.campaign.c34Quest.objectives['L109#0'].hp,0);
});
test('Q030 third-swing activation locks normal mutations immediately before its server job is requested',{timeout:20000},async()=>{
 const {a}=await room('E060',{setup:q030Setup(2)});assert.equal((await a.rpc('MECHANICS_COMMAND','Q030_CHAIN_LOCK_1074')).type,'MECHANICS_COMMAND_ACK');const g=(await a.canonical()).data.game,packet=damagePacket(g,99);assert.equal(W.q030Pending(g)[0].type,'immediateActivation');
 for(const [type,op,data]of [['TURN_COMMAND','ADJUST_ACTIONS',{delta:-1}],['MECHANICS_COMMAND','Q030_CHAIN_LOCK_1074',{}],['COMBAT_COMMAND','',{changes:packet.changes,enemyEvents1074:[packet.event]}],['HERO_COMMAND','',{changes:[{hero:'Lyra',hpDelta:-1}]}]]){const denied=await a.rpc(type,op,data);assert.match(denied.type,/REJECTED$/);assert.match(denied.data.reason,/pending Enemy activation or choice/)}
 const at=a.send('ENEMY_ACTIVATION_REQUEST1074',{enemyId:one(g).roomEnemyId3301,sourceHash1074:C.source.sha256}),job=await a.wait(at,m=>m.type==='ENEMY_ACTIVATION_RESOLVE1074');assert.equal(job.data.effect.sourceId,'Q030');assert.equal(one((await a.canonical()).data.game).hp,15);
});

test('zero-damage first-Attack prevention commits once and survives stale snapshots, peer sync and rejoin',{timeout:20000},async()=>{
 const {a,b}=await room('E015'),old=copy((await a.canonical()).data),hp=one(old.game).hp,first=await hit(a,2);
 assert.equal(first.event.afterDamage,0);assert.equal(first.ack.type,'COMBAT_COMMAND_ACK',first.ack.data.reason);assert.equal(one((await b.canonical()).data.game).hp,hp);
 const after=(await a.canonical()).data;assert.ok(one(after.game).enemyState1074.receipts.VeteranWarrior);assert.equal(first.ack.data.combat.sourceHash1074,C.source.sha256);
 await patch(a,old);assert.deepEqual(one((await b.canonical()).data.game).enemyState1074,one(after.game).enemyState1074);
 const second=await hit(a,2);assert.equal(second.event.afterDamage,2);assert.equal(second.ack.type,'COMBAT_COMMAND_ACK',second.ack.data.reason);assert.equal(one((await b.canonical()).data.game).hp,hp-2);
 const id=second.ack.data.id,replay=await a.rpc('COMBAT_COMMAND','',{id,changes:second.changes,enemyEvents1074:[second.event]});assert.equal(replay.data.duplicate,true);
 const closed=once(b.ws,'close');b.ws.terminate();await closed;const b2=await connect(a.room,'Aldric'),at=b2.send('JOIN',{});await b2.wait(at,m=>m.type==='ROOM_STATE');assert.equal(one((await b2.canonical()).data.game).hp,hp-2);
 const persisted=JSON.parse(fs.readFileSync(path.join(dir,a.room+'.json'),'utf8')).state.game;assert.ok(persisted.enemyRules1074.combatCommands.includes(id));assert.deepEqual(one(persisted).enemyState1074,one((await a.canonical()).data.game).enemyState1074);
});

test('forged source, damage or before-state rejects the whole command and legacy HP-only bypass is blocked',{timeout:20000},async()=>{
 const {a}=await room('E031'),base=(await a.canonical()).data.game,packet=damagePacket(base,4),uid=one(base).roomEnemyId3301;
 for(const args of [{sourceHash1074:'wrong',enemyEvents1074:[packet.event]},{enemyEvents1074:[{...packet.event,afterDamage:4}]},{enemyEvents1074:[{...packet.event,beforeState:{receipts:{EtherealForm:'forged'}}}]},{changes:[{enemyId:uid,hpDelta:-4}]}]){
  const ack=await a.rpc('COMBAT_COMMAND','',{changes:[],...args});assert.equal(ack.type,'COMBAT_COMMAND_REJECTED');const now=(await a.canonical()).data.game;assert.equal(one(now).hp,one(base).hp);assert.deepEqual(one(now).enemyState1074,one(base).enemyState1074);
 }
 const second={...packet.event,attack:{...packet.event.attack,eventId:'ENEMY-BAD-SECOND'},beforeState:{},afterDamage:99};
 assert.equal((await a.rpc('COMBAT_COMMAND','',{changes:[],enemyEvents1074:[packet.event,second]})).type,'COMBAT_COMMAND_REJECTED');assert.deepEqual(one((await a.canonical()).data.game).enemyState1074,one(base).enemyState1074);
 assert.equal((await hit(a,4)).ack.type,'COMBAT_COMMAND_ACK');assert.equal((await hit(a,4)).event.afterDamage,4);
});

test('concealed Enemies reject targeted Attacks while a non-Attack damage effect remains legal',{timeout:20000},async()=>{
 const {a}=await room('E001',{enemy:{conditions:['Hidden']}}),g=(await a.canonical()).data.game;
 const attack=damagePacket(g,1);assert.equal((await a.rpc('COMBAT_COMMAND','',{changes:attack.changes,enemyEvents1074:[attack.event]})).type,'COMBAT_COMMAND_REJECTED');
 const effect=await hit(a,1,{isAttack:false});assert.equal(effect.ack.type,'COMBAT_COMMAND_ACK',effect.ack.data.reason);assert.equal(one((await a.canonical()).data.game).hp,one(g).hp-1);
});

test('a verified lethal Attack accepts the real browser remove-only ledger without requiring an absent hpDelta',{timeout:20000},async()=>{
 const {a,b}=await room('E020',{enemy:{hp:1,max:7}}),g=(await a.canonical()).data.game,packet=damagePacket(g,5);assert.equal(packet.event.afterDamage,1);
 const ack=await a.rpc('COMBAT_COMMAND','',{changes:[{enemyId:packet.event.enemyId,remove:true}],enemyEvents1074:[packet.event]});assert.equal(ack.type,'COMBAT_COMMAND_ACK',ack.data.reason);assert.equal(ack.data.applied[0].hpBefore,1);assert.equal(ack.data.applied[0].hpAfter,0);assert.equal(W.all((await b.canonical()).data.game).length,0);
});

test('paid Move replays Snare entry damage once, consumes Hamstring surcharge, and protects pieces/effects from stale state',{timeout:20000},async()=>{
 const {a,b}=await room('E020',{setup(g,en){W.state(g).effects.push({type:'movePenalty',targetId:'Lyra',sourceId:'E020',sourceUid:en.enemyUid1074,ability:'E020.HamstringBite',amount:1,nextMoveOnly:true,duration:'endNextHeroActivation'});W.state(g).pieces.push({id:'trap',kind:'Snare',key:'1,0',sourceId:'E012',sourceUid:'trap-source',ability:'E012.SetSnare',active:true})}}),old=copy((await a.canonical()).data);
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
 const change={hero:'Lyra',to:{x:1,y:0},hpDelta:-2},receipt={hero:'Lyra',fromKey:'0,0',toKey:'1,0',forced:false,surcharge:1,entryHpDelta:-2};
 const ack=await a.rpc('HERO_COMMAND','',{changes:[change],enemyMoves1074:[receipt]});assert.equal(ack.type,'HERO_COMMAND_ACK',ack.data.reason);
 for(const c of [a,b]){const g=(await c.canonical()).data.game;assert.equal(g.lyra.hp,6);assert.equal(g.lyra.actions,1);assert.equal(g.lyra.x,1);assert.equal(W.state(g).pieces.length,0);assert.ok(!W.state(g).effects.some(e=>e.type==='movePenalty'));assert.ok(W.state(g).effects.some(e=>e.type==='endMovement'))}
 await patch(a,old);const g=(await b.canonical()).data.game;assert.equal(g.lyra.hp,6);assert.equal(g.lyra.x,1);assert.equal(W.state(g).pieces.length,0);assert.ok(!W.state(g).effects.some(e=>e.type==='movePenalty'));
 const stopped=await a.rpc('HERO_COMMAND','',{changes:[{hero:'Lyra',to:{x:2,y:0}}],enemyMoves1074:[{hero:'Lyra',fromKey:'1,0',toKey:'2,0',forced:false,surcharge:0,entryHpDelta:0}]});assert.equal(stopped.type,'HERO_COMMAND_REJECTED');assert.match(stopped.data.reason,/Movement has ended/);
});

test('entry proof is mandatory when a Move changes Enemy rules, and wrong cost/damage cannot partly consume a trap',{timeout:20000},async()=>{
 const {a}=await room('E001',{setup(g){W.state(g).pieces.push({id:'fire',kind:'Fire',key:'1,0',sourceId:'E014',sourceUid:'fire-source',ability:'E014.FireBomb',active:true})}});
 const change={hero:'Lyra',to:{x:1,y:0},hpDelta:-2},receipt={hero:'Lyra',fromKey:'0,0',toKey:'1,0',forced:false,surcharge:0,entryHpDelta:-2};
 for(const args of [{changes:[change]},{changes:[change],enemyMoves1074:[{...receipt,surcharge:1}]},{changes:[change],enemyMoves1074:[{...receipt,entryHpDelta:0}]}]){const ack=await a.rpc('HERO_COMMAND','',args);assert.equal(ack.type,'HERO_COMMAND_REJECTED');const g=(await a.canonical()).data.game;assert.equal(g.lyra.hp,8);assert.equal(g.lyra.x,0);assert.equal(W.state(g).pieces.length,1)}
 assert.equal((await a.rpc('HERO_COMMAND','',{changes:[change],enemyMoves1074:[receipt]})).type,'HERO_COMMAND_ACK');assert.equal((await a.canonical()).data.game.lyra.hp,6);
});

test('a legacy card’s allied voluntary Move pays that Hero’s Enemy surcharge once and keeps actor TURN payment separate',{timeout:20000},async()=>{
 const {a,b}=await room('E020',{setup(g,en){g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',actions:{Lyra:0,Aldric:2},started:{Lyra:false,Aldric:true},startSeqByHero:{Lyra:0,Aldric:1},seq:1};W.state(g).effects.push({type:'movePenalty',targetId:'Aldric',sourceId:'E020',sourceUid:en.enemyUid1074,ability:'E020.HamstringBite',amount:1,nextMoveOnly:true,duration:'endNextHeroActivation'});W.state(g).pieces.push({id:'ally-fire',kind:'Fire',key:'1,0',sourceId:'E014',sourceUid:'bomber',ability:'E014.FireBomb',active:true})}}),old=copy((await a.canonical()).data);
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
 const data={changes:[{hero:'Aldric',to:{x:1,y:0},hpDelta:-2}],enemyMoves1074:[{hero:'Aldric',fromKey:'0,0',toKey:'1,0',forced:false,surcharge:1,entryHpDelta:-2}]},ack=await a.rpc('HERO_COMMAND','',data);assert.equal(ack.type,'HERO_COMMAND_ACK',ack.data.reason);
 for(const c of [a,b]){const g=(await c.canonical()).data.game;assert.equal(g.actions,1);assert.equal(g.roomAuthority3300.actions.Aldric,1);assert.equal(g.lyra.actions,2);assert.equal(g.hero.x,1);assert.equal(g.hp,10);assert.ok(!W.state(g).effects.some(e=>e.type==='movePenalty'))}
 const replay=await a.rpc('HERO_COMMAND','',{...data,id:ack.data.id});assert.equal(replay.data.duplicate,true);await patch(a,old);let g=(await b.canonical()).data.game;assert.equal(g.actions,1);assert.equal(g.hero.x,1);assert.equal(g.hp,10);
 const closed=once(b.ws,'close');b.ws.terminate();await closed;const again=await connect(a.room,'Aldric'),at=again.send('JOIN',{});await again.wait(at,m=>m.type==='ROOM_STATE');g=(await again.canonical()).data.game;assert.equal(g.actions,1);assert.equal(g.roomAuthority3300.actions.Aldric,1);
});
test('an ally without enough general Actions cannot consume a voluntary movement penalty, while forced movement remains free',{timeout:20000},async()=>{
 const {a}=await room('E020',{setup(g,en){g.attackOnlyActions=1;g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',actions:{Lyra:0,Aldric:1},started:{Lyra:false,Aldric:true},startSeqByHero:{Lyra:0,Aldric:1},seq:1};W.state(g).effects.push({type:'movePenalty',targetId:'Aldric',sourceId:'E020',sourceUid:en.enemyUid1074,ability:'E020.HamstringBite',amount:1,nextMoveOnly:true,duration:'endNextHeroActivation'})}});
 const change={hero:'Aldric',to:{x:1,y:0}},receipt={hero:'Aldric',fromKey:'0,0',toKey:'1,0',forced:false,surcharge:1,entryHpDelta:0},denied=await a.rpc('HERO_COMMAND','',{changes:[change],enemyMoves1074:[receipt]});assert.equal(denied.type,'HERO_COMMAND_REJECTED');assert.match(denied.data.reason,/general Action/);let g=(await a.canonical()).data.game;assert.equal(g.hero.x,0);assert.equal(g.actions,1);assert.ok(W.state(g).effects.some(e=>e.type==='movePenalty'));
 const forced=await a.rpc('HERO_COMMAND','',{changes:[change],enemyMoves1074:[{...receipt,forced:true,surcharge:0}]});assert.equal(forced.type,'HERO_COMMAND_ACK',forced.data.reason);g=(await a.canonical()).data.game;assert.equal(g.hero.x,1);assert.equal(g.actions,1);assert.ok(W.state(g).effects.some(e=>e.type==='movePenalty'));
});

test('Glass Body retaliation commits in COMBAT and its Hero ledger credit prevents a second loss',{timeout:20000},async()=>{
 const {a,b}=await room('E116'),hitResult=await hit(a,5);assert.equal(hitResult.heroDelta,-1);assert.equal(hitResult.ack.type,'COMBAT_COMMAND_ACK',hitResult.ack.data.reason);
 assert.equal((await b.canonical()).data.game.lyra.hp,7);
 const data={changes:[{hero:'Lyra',hpDelta:-1}],enemyDamageEvents1074:[{eventId:hitResult.eventId,hero:'Lyra',hpDelta:-1}]};const ack=await a.rpc('HERO_COMMAND','',data);assert.equal(ack.type,'HERO_COMMAND_ACK',ack.data.reason);assert.equal((await a.canonical()).data.game.lyra.hp,7);
 const retry=await a.rpc('HERO_COMMAND','',data);assert.equal(retry.type,'HERO_COMMAND_REJECTED');assert.equal((await a.canonical()).data.game.lyra.hp,7);
});

async function stormwovenWandRoom(count){
 const blade={id:'H002-002',uid:'stormwoven-wand-backstab',name:'Backstab',category:'Attack',cost:1,speed:'Action'};
 const run=await room('E116',{enemy:{hp:6},setup(g,enemy){
  g.equipped.Lyra={Weapon:'EQ070',Armor:'EQ090',Accessory:[]};
  g.lyraHand=[blade];
  const ref=C.get('E001');
  const raider=id=>({...copy(ref),enemyId:'E001',enemyUid1074:id,hp:10,max:10,conditions:[],enemyState1074:{}});
  for(let i=0;i<count;i++)g.tiles['0,0'].enemies.push(raider(`stormwoven-wand-near-${i}`));
  g.tiles['1,0'].enemies=[raider('stormwoven-wand-distant')];
 }});
 const {a}=run;
 const paid=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'card-action-payment'});
 assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
 const game=(await a.canonical()).data.game;
 const attack=damagePacket(game,5,{melee:true,ranged:false,weaponAttack:false,damageType:'Physical',equipmentCard1061:blade.id});
 const fire=()=>a.rpc('COMBAT_COMMAND','',{id:'STORMWOVEN-WAND-ACTUAL-RETALIATION',changes:attack.changes,enemyEvents1074:[attack.event]});
 return {...run,fire};
}
test('EQ070 Stormwoven Mail’s Lightning retaliation hits the only same-Location secondary',async()=>{
 const {a,b,fire}=await stormwovenWandRoom(1);
 const first=await fire();
 assert.equal(first.type,'COMBAT_COMMAND_ACK',first.data.reason);
 const game=(await b.canonical()).data.game;
 assert.equal(W.stormwovenUsed(game,'Lyra'),true);
 assert.equal(game.lyra.hp,7);
 assert.equal(game.tiles['0,0'].enemies[0].enemyUid1074,'stormwoven-wand-near-0');
 assert.equal(game.tiles['0,0'].enemies[0].hp,9);
 assert.equal(game.tiles['1,0'].enemies[0].hp,10);
 assert.equal((await fire()).data.duplicate,true);
});

test('EQ070 Stormwoven Mail saves a mandatory target choice for the authenticated wearer through rejoin',async()=>{
 const {a,b,name,fire}=await stormwovenWandRoom(2);
 const file=path.join(dir,name+'.json');
 fs.mkdirSync(file+'.tmp');
 try{
  const unsaved=await fire();
  assert.match(unsaved.data.reason,/Arc Lightning could not be saved/);
  const unchanged=(await b.canonical()).data.game;
  assert.equal(unchanged.lyra.hp,8);
  assert.equal(unchanged.tiles['0,0'].enemies[0].hp,6);
  assert.deepEqual(W.pendingArcLightning(unchanged),[]);
 }finally{fs.rmdirSync(file+'.tmp')}
 const dealt=await fire();
 assert.equal(dealt.type,'COMBAT_COMMAND_ACK',dealt.data.reason);
 const state=(await b.canonical()).data,game=state.game;
 const [first,second]=game.tiles['0,0'].enemies,distant=game.tiles['1,0'].enemies[0];
 const [offer]=W.pendingArcLightning(game,'Lyra');
 assert.deepEqual(offer.candidates,[first.roomEnemyId3301,second.roomEnemyId3301]);
 assert.deepEqual([first.hp,second.hp,distant.hp],[10,10,10]);
 assert.equal(game.lyra.hp,7);
 assert.deepEqual(W.pendingArcLightning(JSON.parse(fs.readFileSync(file,'utf8')).state.game),[offer]);
 assert.equal((await fire()).data.duplicate,true);
 const blocked=await a.rpc('TURN_COMMAND','PASS');
 assert.match(blocked.data.reason,/Arc Lightning first/);
 const choose=(client,targetId,id)=>client.rpc('MECHANICS_COMMAND',W.arcLightningChoiceOp,{id,offerId:offer.id,targetId});
 assert.equal((await choose(b,second.roomEnemyId3301,'STORMWOVEN-ARC-PEER')).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await choose(a,distant.roomEnemyId3301,'STORMWOVEN-ARC-WRONG-LOCATION')).type,'MECHANICS_COMMAND_REJECTED');
 const token=(await a.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(a.ws,'close');a.ws.close();await ended;
 const owner=await connect(name,'Lyra');
 await owner.wait(owner.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
 assert.deepEqual(W.pendingArcLightning((await owner.canonical()).data.game,'Lyra'),[offer]);
 const pick=()=>choose(owner,second.roomEnemyId3301,'STORMWOVEN-ARC-CORRECT');
 fs.mkdirSync(file+'.tmp');
 try{
  const failed=await pick();
  assert.match(failed.data.reason,/Arc Lightning choice could not be saved/);
  const still=(await b.canonical()).data.game;
  assert.deepEqual(W.pendingArcLightning(still,'Lyra'),[offer]);
  assert.deepEqual(still.tiles['0,0'].enemies.map(enemy=>enemy.hp),[10,10]);
 }finally{fs.rmdirSync(file+'.tmp')}
 const selected=await pick();
 assert.equal(selected.type,'MECHANICS_COMMAND_ACK',selected.data.reason);
 assert.equal(selected.data.result.arcLightning.damage,1);
 assert.equal((await pick()).data.duplicate,true);
 const committed=(await b.canonical()).data.game;
 assert.deepEqual(W.pendingArcLightning(committed),[]);
 assert.deepEqual(committed.tiles['0,0'].enemies.map(enemy=>enemy.hp),[10,9]);
 assert.equal(committed.tiles['1,0'].enemies[0].hp,10);
 assert.ok(await patch(b,state));
 assert.deepEqual(W.pendingArcLightning((await owner.canonical()).data.game),[]);
});

test('Stormwoven Mail answers Glass Body once during the Hero Phase and preserves the room defeat credit',{timeout:20000},async()=>{
 const {a,b}=await room('E116',{enemy:{hp:6},setup(g,enemy){
  g.equipped.Lyra.Armor='EQ090';
  g.tiles['0,0'].enemies.push({...copy(enemy),enemyUid1074:'second-glass-body'});
 }});
 const first=await hit(a,5);
 assert.equal(first.ack.type,'COMBAT_COMMAND_ACK',first.ack.data.reason);
 assert.equal(first.heroDelta,-1);
 let game=(await b.canonical()).data.game;
 assert.equal(one(game).enemyUid1074,'second-glass-body');
 assert.equal(game.heroKills3259.Lyra,1);
 assert.equal(game.lyra.hp,7);
 assert.equal(W.stormwovenUsed(game,'Lyra'),true);
 const heroReceipt=await a.rpc('HERO_COMMAND','',{changes:[{hero:'Lyra',hpDelta:-1}],
  enemyDamageEvents1074:[{eventId:first.eventId,hero:'Lyra',hpDelta:-1}]});
 assert.equal(heroReceipt.type,'HERO_COMMAND_ACK',heroReceipt.data.reason);
 assert.equal((await a.canonical()).data.game.lyra.hp,7);

 const stale=copy((await b.canonical()).data);
 delete stale.game.stormwovenReprisal1061;
 assert.equal((await patch(b,stale)).type,'STATE');
 const second=await hit(a,5);
 assert.equal(second.ack.type,'COMBAT_COMMAND_ACK',second.ack.data.reason);
 game=(await b.canonical()).data.game;
 assert.equal(one(game).hp,1);
 assert.equal(game.heroKills3259.Lyra,1);
 assert.equal(game.lyra.hp,6);
 assert.equal(W.stormwovenUsed(game,'Lyra'),true);
});

for(const shield of [true,false])test(`Bloodletter Axe settles authenticated ${shield?'Shield Bash':'Static Reprisal'} before the next activation`,{timeout:20000},async()=>{
 const conditions=shield?[]:['Sanctified'];
 const {a,b,name}=await room('E001',{enemy:{hp:4,conditions},setup(g){
  g.equipped.Aldric.Weapon='EQ019';
  if(shield)g.equipped.Aldric.Shield='EQ080';else g.equipped.Aldric.Armor='EQ090';
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,enemy=one(game),enemyId=enemy.roomEnemyId3301;
 game.phase='World Phase';
 W.activationStart(game,enemy);
 const before=game.hp;
 if(!shield){S.heroDamage(game,'Aldric',1);W.markStormwoven(game,'Aldric');}
 const evidence={enemyId,activeEnemyId:enemyId,turnId:enemy.enemyState1074.activationToken,round:game.round,
  heroHpBefore:before,heroHpAfter:game.hp,heroKey:'0,0',enemyKey:'0,0',enemyHpBefore:4,enemyHpAfter:3,
  beforeState:copy(enemy.enemyState1074),heroConditions:copy(game.conditions),enemyConditions:copy(enemy.conditions)};
 const rolls=shield?undefined:{sanctified:4};
 const field=shield?'shieldBash':'stormwovenReprisal';
 const request=(socket,id,witness)=>socket.send('ENEMY_CHOICE_REQUEST1074',{id,targetId:'Aldric',phaseTxnId:job.phaseTxnId,
  sourceHash1074:C.source.sha256,[field]:witness});
 if(!shield){
  const incomplete=b.messages.length;
  const invalidAt=request(a,'BLOODLETTER-REPRISAL-MISSING-ROLL',evidence);
  const invalid=await a.wait(invalidAt,m=>m.data.id==='BLOODLETTER-REPRISAL-MISSING-ROLL');
  assert.equal(invalid.type,'ENEMY_CHOICE_REJECTED1074');
  assert.match(invalid.data.reason,/actual harmful-Condition rolls/);
  assert.equal(b.messages.slice(incomplete).some(m=>m.type==='ENEMY_CHOICE_OFFER1074'),false);
  evidence.deepWoundsRolls1061=rolls;
 }
 const choiceId='BLOODLETTER-EQUIPMENT-REACTION',offerAt=b.messages.length;
 const requestAt=request(a,choiceId,evidence);
 if(shield){
  const offer=await b.wait(offerAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===choiceId);
  assert.equal(offer.data.hero,'Aldric');
  b.send('ENEMY_CHOICE_RESPONSE1074',{id:choiceId,optionId:'decline'});
 }
 const accepted=await a.wait(requestAt,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===choiceId);
 if(!shield)assert.equal(accepted.data.used,true);
 const hit=W.damageEnemy(game,enemy,1,{attackerId:'Aldric',attackerKind:'hero',isAttack:false,
  damageType:shield?'Physical':'Lightning'},{deepWounds:true,deepWoundsRolls1061:rolls});
 assert.equal(hit.damage,1);
 assert.equal(hit.deepWounds,true);
 W.activationEnd(game,enemy);
 Object.assign(game,{round:2,phase:'Hero Phase'});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 const duration=enemy.statusDurations33628.Bleeding.duration;
 enemy.statusDurations33628.Bleeding.duration='Until the start of your next activation.';
 assert.match((await commit()).data.reason,/approved Bloodletter Axe effects/);
 enemy.statusDurations33628.Bleeding.duration=duration;
 assert.equal(one((await b.canonical()).data.game).hp,4);
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/Bloodletter Axe could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 assert.equal(S.has(one((await b.canonical()).data.game),'Bleeding'),false);
 assert.equal((await commit()).type,'ROUND_RESOLVE_ACK');
 const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(one(saved).hp,3);
 assert.deepEqual(one(saved).conditions,[...conditions,'Bleeding']);
 const closed=once(b.ws,'close');b.ws.terminate();await closed;
 const resumed=await connect(name,'Aldric');
 await resumed.wait(resumed.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const recovered=one((await resumed.canonical()).data.game);
 assert.deepEqual(recovered.statusDurations33628.Bleeding,one(saved).statusDurations33628.Bleeding);
 S.start(recovered,{token:'next-activation',round:2});
 S.start(recovered,{token:'next-activation',round:2});
 assert.equal(recovered.hp,2);
});

test('a mixed heal and Move batch subtracts verified Fire entry damage while retaining the bounded healing delta',{timeout:20000},async()=>{
 const {a,b}=await room('E001',{setup(g){g.lyra.hp=6;W.state(g).pieces.push({id:'mixed-fire',kind:'Fire',key:'1,0',sourceId:'E014',sourceUid:'fire-source',ability:'E014.FireBomb',active:true})}});
 const receipt={hero:'Lyra',fromKey:'0,0',toKey:'1,0',forced:false,surcharge:0,entryHpDelta:-2};
 const invalid=await a.rpc('HERO_COMMAND','',{changes:[{hero:'Lyra',to:{x:1,y:0},hpDelta:99}],enemyMoves1074:[receipt]});assert.equal(invalid.type,'HERO_COMMAND_REJECTED');assert.equal((await a.canonical()).data.game.lyra.hp,6);
 const ack=await a.rpc('HERO_COMMAND','',{changes:[{hero:'Lyra',to:{x:1,y:0},hpDelta:-1}],enemyMoves1074:[receipt]});assert.equal(ack.type,'HERO_COMMAND_ACK',ack.data.reason);
 for(const c of [a,b]){const g=(await c.canonical()).data.game;assert.equal(g.lyra.x,1);assert.equal(g.lyra.hp,5,'6 Health + 1 healing - 2 canonical Fire damage')}
});

function statusPacket(g,status='Poisoned',roll=6,allowed=false){const en=one(g);return {kind:'statusApplication',enemyId:en.roomEnemyId3301,eventId:'STATUS-EVENT-'+(++eventSerial),attackerId:'Lyra',status,roll,beforeState:copy(en.enemyState1074||{}),allowed}}
test('Zeal zero-difference prevention persists its encounter receipt without consuming Ward, including stale state and rejoin',{timeout:20000},async()=>{
 const {a,b}=await room('E109',{enemy:{conditions:['Ward']}}),old=copy((await a.canonical()).data),event=statusPacket(old.game);
 const ack=await a.rpc('COMBAT_COMMAND','',{changes:[],enemyEvents1074:[event]});assert.equal(ack.type,'COMBAT_COMMAND_ACK',ack.data.reason);
 let g=(await b.canonical()).data.game;assert.ok(one(g).enemyState1074.receipts.Zeal);assert.equal(S.has(one(g),'Poisoned'),false);assert.equal(S.has(one(g),'Ward'),true);
 await patch(a,old);g=(await a.canonical()).data.game;assert.ok(one(g).enemyState1074.receipts.Zeal);
 const closed=once(b.ws,'close');b.ws.terminate();await closed;const again=await connect(a.room,'Aldric'),at=again.send('JOIN',{});await again.wait(at,m=>m.type==='ROOM_STATE');g=(await again.canonical()).data.game;assert.ok(one(g).enemyState1074.receipts.Zeal);assert.equal(S.has(one(g),'Ward'),true);
 assert.equal((await a.rpc('COMBAT_COMMAND','',{changes:[{enemyId:one(g).roomEnemyId3301,addConditions:['Poisoned']}]})).type,'COMBAT_COMMAND_ACK');g=(await a.canonical()).data.game;assert.equal(S.has(one(g),'Poisoned'),false);assert.equal(S.has(one(g),'Ward'),false,'the next ordinary application consumes Ward');
 assert.equal((await a.rpc('COMBAT_COMMAND','',{changes:[{enemyId:one(g).roomEnemyId3301,addConditions:['Poisoned']}]})).type,'COMBAT_COMMAND_ACK');assert.equal(S.has(one((await a.canonical()).data.game),'Poisoned'),true);
});
test('Zeal rejects forged d6/allow outcomes, prevented raw conditions, and first harmful applications without a receipt atomically',{timeout:20000},async()=>{
 const {a}=await room('E109'),g=(await a.canonical()).data.game,event=statusPacket(g),change={enemyId:one(g).roomEnemyId3301,addConditions:['Poisoned']};
 for(const packet of [{changes:[change]},{changes:[],enemyEvents1074:[{...event,roll:0}]},{changes:[],enemyEvents1074:[{...event,roll:7}]},{changes:[],enemyEvents1074:[{...event,roll:2}]},{changes:[],enemyEvents1074:[{...event,allowed:true}]},{changes:[change],enemyEvents1074:[event]}]){const ack=await a.rpc('COMBAT_COMMAND','',packet);assert.equal(ack.type,'COMBAT_COMMAND_REJECTED');const now=one((await a.canonical()).data.game);assert.deepEqual(now.enemyState1074,one(g).enemyState1074);assert.equal(S.has(now,'Poisoned'),false)}
 const allowed=statusPacket(g,'Poisoned',2,true),ack=await a.rpc('COMBAT_COMMAND','',{changes:[change],enemyEvents1074:[allowed]});assert.equal(ack.type,'COMBAT_COMMAND_ACK',ack.data.reason);const now=one((await a.canonical()).data.game);assert.ok(now.enemyState1074.receipts.Zeal);assert.equal(S.has(now,'Poisoned'),true);
});
test('allowed Zeal roll delegates Ward once and neutral Exhausted does not spend Zeal',{timeout:20000},async()=>{
 const {a}=await room('E109',{enemy:{conditions:['Ward']}});let g=(await a.canonical()).data.game;
 assert.equal((await a.rpc('COMBAT_COMMAND','',{changes:[{enemyId:one(g).roomEnemyId3301,addConditions:['Exhausted']}]})).type,'COMBAT_COMMAND_ACK');g=(await a.canonical()).data.game;assert.equal(S.has(one(g),'Exhausted'),true);assert.ok(!one(g).enemyState1074.receipts?.Zeal);assert.equal(S.has(one(g),'Ward'),true);
 const event=statusPacket(g,'Poisoned',2,true),ack=await a.rpc('COMBAT_COMMAND','',{changes:[{enemyId:one(g).roomEnemyId3301,addConditions:['Poisoned'],removeConditions:['Ward']}],enemyEvents1074:[event]});assert.equal(ack.type,'COMBAT_COMMAND_ACK',ack.data.reason);g=(await a.canonical()).data.game;assert.ok(one(g).enemyState1074.receipts.Zeal);assert.equal(S.has(one(g),'Poisoned'),false,'raw condition delta cannot bypass the Ward consumed during replay');assert.equal(S.has(one(g),'Ward'),false);
});

async function resources(c,edit){const at=c.send('REQUEST_RESOURCE_STATE',{}),data=(await c.wait(at,m=>m.type==='RESOURCE_STATE')).data,after=copy(data.resources);edit(after);const ack=await c.rpc('RESOURCE_COMMAND','',{baseSeq:data.seq,resources:after});assert.equal(ack.type,'RESOURCE_COMMAND_ACK',ack.data.reason)}
async function aldricTurn(r){assert.equal((await r.a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');assert.equal((await r.b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');return r.b}
const grantCard=(id,uid)=>({id,uid,name:id==='H001-013'?'Coordinated Strike':'Heroic Charge',cost:2,speed:'Action'});
const Coordinated=require('../public/coordinated-strike-1061.js');
const HeroicCharge=require('../public/heroic-charge-1061.js');
async function readCoordinated(client){return (await client.canonical()).data.game}
function coordinatedChoice(game,ability){
 return game.enemyRules1074.pending.find(e=>Coordinated.isChoice(e)&&e.ability===ability);
}
function requestCoordinated(client,choice,id=choice.id+'-request'){
 return client.wait(client.send('ENEMY_CHOICE_REQUEST1074',{id,sourceUid:choice.sourceUid,
  ability:choice.ability,targetId:choice.targetId,sourceHash1074:C.source.sha256}),m=>
   m.data?.id===id&&['ENEMY_CHOICE_OFFER1074','ENEMY_CHOICE_REJECTED1074'].includes(m.type));
}
function answerCoordinated(client,id,optionId){
 return client.wait(client.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId}),m=>
  m.data?.id===id&&['ENEMY_CHOICE_RESULT1074','ENEMY_CHOICE_REJECTED1074'].includes(m.type));
}
async function authorizeCoordinated(sponsor,ally,cardUid,resolutionId,targetUid){
 const ack=await sponsor.rpc('MECHANICS_COMMAND',Coordinated.op,{id:resolutionId,cardUid,ally:ally.hero});
 assert.equal(ack.type,'MECHANICS_COMMAND_ACK',ack.data.reason);
 const choice=coordinatedChoice(await readCoordinated(ally),Coordinated.attackAbility);
 assert.ok(choice);
 const offer=await requestCoordinated(ally,choice);
 assert.equal(offer.type,'ENEMY_CHOICE_OFFER1074',offer.data.reason);
 const answer=await answerCoordinated(ally,offer.data.id,targetUid||offer.data.options[0].id);
 assert.equal(answer.type,'ENEMY_CHOICE_RESULT1074',answer.data.reason);
 return {cardId:Coordinated.cardId,cardUid,byHero:'Aldric',resolutionId};
}
async function declineCoordinatedMove(sponsor){
 const choice=coordinatedChoice(await readCoordinated(sponsor),Coordinated.moveAbility);
 if(!choice)return;
 const offer=await requestCoordinated(sponsor,choice);
 assert.equal(offer.type,'ENEMY_CHOICE_OFFER1074',offer.data.reason);
 const answer=await answerCoordinated(sponsor,offer.data.id,'decline');
 assert.equal(answer.type,'ENEMY_CHOICE_RESULT1074',answer.data.reason);
}

function chargeChoice(game,ability,hero){
 return game.enemyRules1074.pending.find(effect=>HeroicCharge.isChoice(effect)&&
  effect.ability===ability&&effect.targetId===hero);
}
async function openChargeChoice(owner,ability,requestId){
 const effect=chargeChoice(await readCoordinated(owner),ability,owner.hero);
 assert.ok(effect,`Expected ${ability} for ${owner.hero}.`);
 const offer=await requestCoordinated(owner,effect,requestId);
 assert.equal(offer.type,'ENEMY_CHOICE_OFFER1074',offer.data.reason);
 assert.equal(offer.data.responderRole,owner.hero);
 return offer.data;
}
async function chooseCharge(owner,ability,optionId){
 const offer=await openChargeChoice(owner,ability);
 const answer=await answerCoordinated(owner,offer.id,optionId||offer.options[0].id);
 assert.equal(answer.type,'ENEMY_CHOICE_RESULT1074',answer.data.reason);
}
const chargeGrant=(cardUid,resolutionId)=>({cardId:HeroicCharge.cardId,cardUid,byHero:'Aldric',resolutionId});
const payCharge=(sponsor,grant,allies=[],destination='1,0')=>sponsor.rpc('MECHANICS_COMMAND',HeroicCharge.op,
 {id:grant.resolutionId,cardUid:grant.cardUid,allies,destination});
async function rejoinCharge(owner){
 const credential=(await owner.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
 const close=once(owner.ws,'close');owner.ws.terminate();await close;
 const client=await connect(owner.room,owner.hero);
 await client.wait(client.send('JOIN',{rejoinToken3321:credential}),message=>message.type==='ROOM_STATE');
 return client;
}
function chargeStatus(game,hero){
 const unit=S.body(game,hero);
 return S.has(unit,'Inspired')||!!unit.inspired;
}
async function savedChargeRoom(card,setup){
 const name='ENEMY1074-'+(++roomSerial),file=path.join(dir,name+'.json');
 const game=fixture('E015',{setup(g,enemy){
  g.partyHeroes=['Aldric','Lyra','Seraphine'];g.activeHero='Aldric';g.actions=3;g.heroHand=[card];
  g.seraphine={hp:10,maxHp:10,x:0,y:0,actions:0,conditions:[]};
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',
   actions:{Aldric:3,Lyra:0,Seraphine:0},passed:{},started:{Aldric:true,Lyra:false,Seraphine:false},
   startSeqByHero:{Aldric:1,Lyra:0,Seraphine:0},activationSeq:1,seq:1};
  g.tiles['0,0'].enemies=[];g.tiles['1,0'].enemies=[enemy];
  setup?.(g,enemy);
 }});
 fs.writeFileSync(file,JSON.stringify({room:name,state:{adventureStarted32723:true,game}}));
 const sponsor=await connect(name,'Aldric'),lyra=await connect(name,'Lyra'),seraphine=await connect(name,'Seraphine');
 for(const client of [sponsor,lyra,seraphine])await client.wait(client.send('JOIN',{}),message=>message.type==='ROOM_STATE');
 return {sponsor,lyra,seraphine,file};
}

for(const first of ['Coordinated Strike','Heroic Charge'])test(`LT147 Dragonfire Ember settles ${first} and shares its Round use across grants and trade`,{timeout:20000},async()=>{
 const coordinated=grantCard('H001-013','granted-ember-coordinated');
 const charge=grantCard('H001-020','granted-ember-charge');
 const ember={key:'loot:LT147',id:'LT147',kind:'loot',qty:1};
 const coordinatedFirst=first==='Coordinated Strike';
 const {sponsor,lyra,seraphine,file}=await savedChargeRoom(charge,(game,enemy)=>{
  game.actions=5;game.roomAuthority3300.actions.Aldric=5;game.heroHand=[charge,coordinated];
  game.inventory.Lyra=[ember];game.inventory.Seraphine=[];
  const raider=(uid,hp)=>({...copy(C.byId.E001),enemyId:'E001',enemyUid1074:uid,hp,max:hp,conditions:[],enemyState1074:{}});
  if(coordinatedFirst)game.tiles['0,0'].enemies=[raider('ember-charge-origin',4)];
  Object.assign(enemy,raider('ember-charge-destination',coordinatedFirst?2:6));
  game.tiles['2,0'].enemies=[raider('ember-after-transfer',20)];
 });
 const chargePlay=async ally=>{
  const grant=chargeGrant(charge.uid,'EMBER-CHARGE');
  const paid=await payCharge(sponsor,grant,['Lyra','Seraphine']);
  assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
  await chooseCharge(sponsor,HeroicCharge.selfAttackAbility,'decline');
  await chooseCharge(sponsor,HeroicCharge.chooseAllyAbility,'Lyra');
  await chooseCharge(ally,HeroicCharge.allyAttackAbility);
  return grant;
 };
 const coordinatedPlay=ally=>authorizeCoordinated(sponsor,ally,coordinated.uid,'EMBER-COORDINATED');
 const attack=(grant,dragonfireEmber1061,attackerId='Lyra')=>({
  grant,dragonfireEmber1061,attackerId,attackerKind:'hero',equipmentCard1061:'BASIC'});
 const firstGrant=await (coordinatedFirst?coordinatedPlay(lyra):chargePlay(lyra));
 const denied=await hit(sponsor,3,attack(firstGrant,true,'Aldric'));
 assert.equal(denied.ack.type,'COMBAT_COMMAND_REJECTED');
 const used=await hit(sponsor,3,attack(firstGrant,true));
 assert.equal(used.ack.type,'COMBAT_COMMAND_ACK',used.ack.data.reason);
 assert.equal(used.event.afterDamage,4,'The valid Basic Attack deals three, then the surviving target takes one separate damage.');
 const afterFirst=await readCoordinated(lyra),receipt=afterFirst[W.dragonfireField].Lyra;
 assert.equal(receipt.eventId,used.eventId);assert.equal(receipt.round,1);
 assert.deepEqual(Object.keys(afterFirst[W.dragonfireField]),['Lyra']);
 assert.equal(afterFirst.lyra.actions,0);assert.deepEqual(afterFirst.inventory.Lyra,[ember]);
 assert.equal(afterFirst.actions,3);assert.deepEqual(afterFirst.heroDiscard.map(c=>c.uid),[firstGrant.cardUid]);
 assert.equal(coordinatedChoice(afterFirst,Coordinated.moveAbility),undefined);
 const restored=await rejoinCharge(lyra);
 assert.deepEqual((await readCoordinated(restored))[W.dragonfireField].Lyra,receipt);
 const secondGrant=await (coordinatedFirst?chargePlay(restored):coordinatedPlay(restored));
 const duplicateUse=await hit(sponsor,2,attack(secondGrant,true));
 assert.equal(duplicateUse.ack.type,'COMBAT_COMMAND_REJECTED');
 assert.match(duplicateUse.ack.data.reason,/carried relic and a successful paid or granted Attack/);
 const second=await hit(sponsor,2,attack(secondGrant,false));
 assert.equal(second.ack.type,'COMBAT_COMMAND_ACK',second.ack.data.reason);
 assert.equal(second.event.afterDamage,2);
 const afterSecond=await readCoordinated(sponsor);
 assert.equal(afterSecond.actions,1);assert.equal(afterSecond.lyra.actions,0);
 assert.deepEqual(afterSecond.heroDiscard.map(c=>c.uid),[firstGrant.cardUid,secondGrant.cardUid]);
 assert.deepEqual(afterSecond[W.dragonfireField],{Lyra:receipt});
 assert.equal(afterSecond.tiles['1,0'].enemies.length,0);
 assert.equal(Coordinated.current(afterSecond),null);assert.equal(HeroicCharge.current(afterSecond),null);
 assert.equal((await sponsor.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await restored.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 await resources(restored,res=>{
  const [relic]=res.inventory.Lyra.splice(res.inventory.Lyra.findIndex(row=>row.id==='LT147'),1);
  res.inventory.Seraphine.push(relic);
 });
 const traded=await readCoordinated(seraphine);
 assert.deepEqual(traded.inventory.Seraphine,[ember]);assert.deepEqual(traded.inventory.Lyra,[]);
 assert.equal(traded.round,receipt.round);
 assert.deepEqual(traded[W.dragonfireField],{Lyra:receipt});
 assert.equal(W.dragonfireAvailable(traded,'Seraphine'),false);
 assert.equal((await restored.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await seraphine.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 assert.equal((await seraphine.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'move-payment'})).type,'TURN_COMMAND_ACK');
 const move=await seraphine.rpc('HERO_COMMAND','',{changes:[{hero:'Seraphine',to:{x:2,y:0}}]});
 assert.equal(move.type,'HERO_COMMAND_ACK',move.data.reason);
 assert.equal((await seraphine.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'basic-attack-payment'})).type,'TURN_COMMAND_ACK');
 const ordinary=await hit(seraphine,2,{attackerId:'Seraphine',attackerKind:'hero',equipmentCard1061:'BASIC'});
 assert.equal(ordinary.ack.type,'COMBAT_COMMAND_ACK',ordinary.ack.data.reason);
 assert.equal(ordinary.event.afterDamage,2);
 const finished=await readCoordinated(seraphine),saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 for(const game of [finished,saved]){
  assert.equal(one(game).hp,18);
  assert.deepEqual(game[W.dragonfireField],{Lyra:receipt});
  assert.deepEqual(game.inventory.Seraphine,[ember]);
  assert.equal(game.round,1);
 }
});

test('EQ114 caps the third allied Attack while Heroic Charge still moves and Inspires both Heroes',async()=>{
 const name='ENEMY1074-'+(++roomSerial),file=path.join(dir,name+'.json');
 const cards=[grantCard('H001-013','eq114-first-order'),grantCard('H001-013','eq114-second-order'),
  grantCard('H001-020','eq114-charge')];
 const game=fixture('E001',{enemy:{hp:6,max:6},setup(g,enemy){
  g.partyHeroes=['Aldric','Lyra'];g.activeHero='Aldric';g.actions=6;
  g.equipped.Lyra.Weapon='EQ114';g.heroHand=cards;
  g.tiles['1,0'].enemies=[{...copy(enemy),enemyUid1074:'charge-destination',hp:30,max:30}];
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',
   actions:{Aldric:6,Lyra:0},passed:{},started:{Aldric:true,Lyra:false},startSeqByHero:{Aldric:1,Lyra:0},activationSeq:1,seq:1};
 }});
 fs.writeFileSync(file,JSON.stringify({room:name,state:{adventureStarted32723:true,game}}));
 const sponsor=await connect(name,'Aldric'),wearer=await connect(name,'Lyra');
 for(const client of [sponsor,wearer])await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const read=async ()=>(await wearer.canonical()).data.game;
 for(const [index,card] of cards.slice(0,2).entries()){
  const grant=await authorizeCoordinated(sponsor,wearer,card.uid,'eq114-same-hero-turn-'+index);
  const before=await read(),packet=damagePacket(before,3,{weaponAttack:true,weaponId:'EQ114',grant});
  assert.equal(before.roomAuthority3300.turnHero,'Aldric');
  assert.equal(before.lyra.actions,0);
  const hit=await sponsor.rpc('COMBAT_COMMAND','',{changes:packet.changes,enemyEvents1074:[packet.event]});
  assert.equal(hit.type,'COMBAT_COMMAND_ACK',hit.data.reason);
  const after=await read();
  assert.equal(after.tiles['0,0'].enemies[0]?.hp||0,3-3*index);
  assert.equal(after.enemyRules1074.receipts.wargHunter1061.Lyra.attacks.length,index+1);
  await declineCoordinatedMove(sponsor);
 }
 const grant=chargeGrant(cards[2].uid,'eq114-heroic-charge');
 const paid=await payCharge(sponsor,grant,['Lyra']);
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 await chooseCharge(sponsor,HeroicCharge.selfAttackAbility,'decline');
 const settled=await read();
 assert.equal(HeroicCharge.current(settled),null);
 assert.equal(chargeChoice(settled,HeroicCharge.allyAttackAbility,'Lyra'),undefined);
 assert.equal(W.key(S.position(settled,'Aldric')),'1,0');assert.equal(W.key(S.position(settled,'Lyra')),'1,0');
 assert.equal(chargeStatus(settled,'Aldric'),true);assert.equal(chargeStatus(settled,'Lyra'),true);
 assert.equal(settled.actions,0);assert.equal(settled.lyra.actions,0);
 assert.deepEqual(settled.heroDiscard.map(card=>card.uid),cards.map(card=>card.uid));
 assert.deepEqual(settled.tiles['0,0'].enemies,[]);
 assert.equal(settled.tiles['1,0'].enemies[0].hp,30);
 assert.equal(settled.enemyRules1074.receipts.wargHunter1061.Lyra.attacks.length,2);
});

test('A paid Coordinated Strike grants the allied Maul wearer the Earthbreaker choice',async()=>{
 const maul=require('../public/maul-of-the-mountain-1061.js');
 const r=await room('E025',{enemy:{hp:8},setup(g){
  g.equipped.Lyra.Weapon='EQ023';g.heroHand=[grantCard('H001-013','maul-ally-card')];
 }}),aldric=await aldricTurn(r);
 const grant=await authorizeCoordinated(aldric,r.a,'maul-ally-card','maul-ally-grant');
 const g=await readCoordinated(aldric),lyraActions=g.lyra.actions;
 const attack=damagePacket(g,2,{weaponAttack:true,maulAttack1061:{weapon:'EQ023'},grant});
 const hit=await aldric.rpc('COMBAT_COMMAND','',{changes:attack.changes,enemyEvents1074:[attack.event]});
 assert.equal(hit.type,'COMBAT_COMMAND_ACK',hit.data.reason);
 const after=(await r.a.canonical()).data.game,[offer]=maul.pending(after,'Lyra');
 assert.ok(offer);assert.equal(after.actions,g.actions);assert.equal(after.lyra.actions,lyraActions);
 await declineCoordinatedMove(aldric);
 const choice={offerId:offer.id,destination:maul.decline};
 assert.equal((await aldric.rpc('MECHANICS_COMMAND','MAUL_PUSH_1061',choice)).type,'MECHANICS_COMMAND_REJECTED');
 const decline=await r.a.rpc('MECHANICS_COMMAND','MAUL_PUSH_1061',choice);
 assert.equal(decline.type,'MECHANICS_COMMAND_ACK',decline.data.reason);
 const finished=(await aldric.canonical()).data.game;
 assert.equal(finished.tiles['0,0'].enemies[0].hp,6);
 assert.equal(finished.lyra.actions,lyraActions);
 assert.deepEqual(maul.pending(finished),[]);
});
test('Coordinated Strike requires exact payment, allied approval and a fresh play after physical card recovery',async()=>{
 const card=grantCard('H001-013','coord-card');
 const r=await room('E015',{setup(g){g.heroHand=[card]}}),sponsor=await aldricTurn(r);
 const grant={cardId:card.id,cardUid:card.uid,byHero:'Aldric',resolutionId:'GRANT-1'};
 const attack=(game,changedGrant=grant)=>damagePacket(game,2,{grant:changedGrant});
 const send=(packet,id)=>sponsor.rpc('COMBAT_COMMAND','',{id,changes:packet.changes,enemyEvents1074:[packet.event]});
 const before=await readCoordinated(sponsor);
 assert.equal((await send(attack(before))).type,'COMBAT_COMMAND_REJECTED');
 assert.equal((await sponsor.rpc('MECHANICS_COMMAND',Coordinated.op,{cardUid:'other-copy',ally:'Lyra'})).type,'MECHANICS_COMMAND_REJECTED');
 const pay=await sponsor.rpc('MECHANICS_COMMAND',Coordinated.op,{id:grant.resolutionId,cardUid:card.uid,ally:'Lyra'});
 assert.equal(pay.type,'MECHANICS_COMMAND_ACK',pay.data.reason);
 const paid=await readCoordinated(sponsor),choice=coordinatedChoice(paid,Coordinated.attackAbility);
 assert.equal(paid.actions,1);assert.equal(paid.lyra.actions,before.lyra.actions);
 assert.deepEqual(paid.heroHand,[]);assert.deepEqual(paid.heroDiscard,[card]);
 assert.equal((await send(attack(paid))).type,'COMBAT_COMMAND_REJECTED');
 assert.equal((await requestCoordinated(sponsor,choice,'WRONG-SPONSOR-REQUEST')).type,'ENEMY_CHOICE_REJECTED1074');
 const offer=await requestCoordinated(r.a,choice);
 assert.deepEqual(offer.data.options.map(o=>o.id),[W.uid(paid,one(paid)),'decline']);
 assert.equal((await answerCoordinated(sponsor,offer.data.id,'decline')).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await answerCoordinated(r.a,offer.data.id,'different-enemy')).type,'ENEMY_CHOICE_REJECTED1074');
 const answer=await answerCoordinated(r.a,offer.data.id,offer.data.options[0].id);
 assert.equal(answer.type,'ENEMY_CHOICE_RESULT1074',answer.data.reason);
 let game=await readCoordinated(sponsor);
 for(const changed of [{...grant,byHero:'Lyra'},{...grant,cardUid:'other-copy'},{...grant,resolutionId:'OTHER-GRANT'}])
  assert.equal((await send(attack(game,changed))).type,'COMBAT_COMMAND_REJECTED');
 const forgedCardAttack=attack(game);
 forgedCardAttack.event.attack.equipmentCard1061='H002-002';
 assert.equal((await send(forgedCardAttack)).type,'COMBAT_COMMAND_REJECTED');
 assert.equal((await sponsor.rpc('TURN_COMMAND','STATUS')).type,'TURN_COMMAND_ACK');
 const hit=await send(attack(game),'ONE-APPROVED-ATTACK');
 assert.equal(hit.type,'COMBAT_COMMAND_ACK',hit.data.reason);
 game=await readCoordinated(r.a);
 assert.ok(one(game).enemyState1074.receipts.VeteranWarrior);
 assert.equal(one(game).hp,before.tiles['0,0'].enemies[0].hp);
 assert.equal(Coordinated.current(game),null,'zero damage never opens forced movement');
 assert.equal(game.lyra.actions,before.lyra.actions);
 for(const resolutionId of ['GRANT-1','FORGED-NEW-UUID'])
  assert.equal((await send(attack(game,{...grant,resolutionId}))).type,'COMBAT_COMMAND_REJECTED');
 await resources(sponsor,res=>{
  const card=res.cards.Aldric.discard.find(x=>x.uid==='coord-card');
  res.cards.Aldric.discard=res.cards.Aldric.discard.filter(x=>x.uid!==card.uid);
  res.cards.Aldric.hand.push(card);
 });
 assert.equal((await sponsor.rpc('MECHANICS_COMMAND',Coordinated.op,{cardUid:card.uid,ally:'Lyra'})).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await sponsor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:2})).type,'TURN_COMMAND_ACK');
 const fresh=await authorizeCoordinated(sponsor,r.a,card.uid,'RECOVERED-PLAY');
 const repeated=await send(attack(await readCoordinated(sponsor),fresh));
 assert.equal(repeated.type,'COMBAT_COMMAND_ACK',repeated.data.reason);
 await declineCoordinatedMove(sponsor);
 game=await readCoordinated(sponsor);
 assert.equal(one(game).hp,C.get('E015').hp-2);
 assert.deepEqual(Object.values(game.enemyRules1074.grantAttackUses).map(use=>use.resolutionId),['GRANT-1','RECOVERED-PLAY']);
});
for(const prevented of [false,true])test(`EQ058 Coordinated Strike ${prevented?'exhausts on a prevented hit':'commits the paid allied Force shot'}`,async()=>{
 const A=require('../public/enemy-hero-attack-v1074.js'),hero='Lyra',weapon='EQ058',barrier={name:'Barrier',remaining:2};
 const copyKey='EQ058:copy:lyra-coordinated-ballista';
 const card=grantCard('H001-013','sponsor-ballista-grant');
 const r=await room(prevented?'E031':'E001',{enemy:{hp:24,max:24,armor:18,conditions:[barrier]},setup(g){
  g.heroHand=[card];g.lyra.x=2;g.equipped.Lyra={Weapon:weapon,Accessory:[]};
  g.equippedInstances1061={Lyra:{Weapon:{id:weapon,kind:'equipment',key:'equipment:EQ058',qty:1,
   instanceId:'lyra-coordinated-ballista',attachment:{id:'CR183'}}}};
  g.tiles['2,0'].enemies=g.tiles['0,0'].enemies.splice(0);
 }}),sponsor=await aldricTurn(r);
 const before=await readCoordinated(sponsor),allyActions=before.lyra.actions;
 const resolutionId='PAID-BALLISTA-GRANT',grant={cardId:card.id,cardUid:card.uid,byHero:'Aldric',resolutionId};
 const sponsored=await sponsor.rpc('MECHANICS_COMMAND',Coordinated.op,{id:resolutionId,cardUid:card.uid,ally:hero});
 assert.equal(sponsored.type,'MECHANICS_COMMAND_ACK',sponsored.data.reason);
 const paid=await readCoordinated(sponsor);
 assert.equal(paid.actions,before.actions-2);
 assert.deepEqual(paid.heroDiscard,[card]);
 const choice=coordinatedChoice(paid,Coordinated.attackAbility),offered=await requestCoordinated(r.a,choice);
 assert.equal(offered.data.responderRole,hero);
 assert.equal((await answerCoordinated(sponsor,offered.data.id,offered.data.options[0].id)).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await answerCoordinated(r.a,offered.data.id,offered.data.options[0].id)).type,'ENEMY_CHOICE_RESULT1074');
 const approved=await readCoordinated(sponsor);
 const attack={attackerKind:'hero',weaponAttack:true,weaponId:weapon,damageType:'Force',equipmentCard1061:'BASIC',
  arcaneBallista1061:{copy:copyKey},grant};
 assert.deepEqual(A.arcaneBallistaPlan(approved,hero,{basic:true,tileKey:'2,0'}),attack.arcaneBallista1061);
 assert.equal(W.effectiveEnemyArmor(approved,one(approved),{...attack,attackerId:hero,isAttack:true}),0);
 const packet=damagePacket(approved,10,attack);
 assert.equal(packet.event.afterDamage,prevented?0:10);
 assert.deepEqual(one(packet.trial).conditions,[barrier]);
 const fire=(id,attack=packet.event.attack)=>sponsor.rpc('COMBAT_COMMAND','',{id,changes:packet.changes,
  enemyEvents1074:[{...packet.event,attack}]});
 assert.match((await fire('WRONG-GRANT-COPY',{...packet.event.attack,arcaneBallista1061:{copy:'EQ058:copy:other'}})).data.reason,/exact equipped Arcane Ballista/);
 assert.match((await fire('ORDINARY-GRANT-FALLBACK',{...packet.event.attack,weaponId:undefined,arcaneBallista1061:undefined,damageType:'Physical'})).data.reason,
  /exact equipped Arcane Ballista/);
 const shotId='PAID-BALLISTA-GRANT-SHOT',file=path.join(dir,r.name+'.json');
 fs.mkdirSync(file+'.tmp');
 try{assert.match((await fire(shotId)).data.reason,/Arcane Ballista Attack could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 const rolledBack=await readCoordinated(r.a);
 assert.equal(A.arcaneBallistaExhausted(rolledBack,hero),false);
 assert.equal(Coordinated.current(rolledBack).stage,'attack');
 assert.equal(one(rolledBack).hp,24);
 const done=await fire(shotId);
 assert.equal(done.type,'COMBAT_COMMAND_ACK',done.data.reason);
 const after=await readCoordinated(r.a);
 assert.deepEqual(after[A.arcaneBallistaField],{[copyKey]:true});
 assert.equal(after.lyra.actions,allyActions);
 assert.equal(one(after).hp,24-packet.event.afterDamage);
 assert.deepEqual(one(after).conditions,[barrier]);
 assert.equal(Boolean(coordinatedChoice(after,Coordinated.moveAbility)),!prevented);
 if(!prevented)await declineCoordinatedMove(sponsor);
 assert.equal((await fire('FRESH-COMMAND-SAME-GRANT')).type,'COMBAT_COMMAND_REJECTED');
 const credential=(await r.a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(r.a.ws,'close');r.a.ws.terminate();await closed;
 const owner=await connect(r.name,hero);
 await owner.wait(owner.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 for(const saved of [await readCoordinated(owner),JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
  assert.deepEqual(saved[A.arcaneBallistaField],{[copyKey]:true});
  assert.equal(saved.lyra.actions,allyActions);
  assert.equal(saved.actions,paid.actions);
  assert.equal(one(saved).hp,24-packet.event.afterDamage);
  assert.deepEqual(one(saved).conditions,[barrier]);
  assert.deepEqual(saved.heroDiscard,[card]);
  assert.equal(Coordinated.current(saved),null);
 }
});

test('Coordinated Strike preserves its paid ally and sponsor choices across rejoin, with one authorized surviving target',async()=>{
 const card=grantCard('H001-013','saved-coordination');
 const r=await room('E001',{enemy:{hp:12},setup(g,en){
  g.heroHand=[card];
  g.tiles['0,0'].enemies.push({...copy(en),name:'Second Goblin',enemyUid1074:'second-visible-enemy'});
  g.tiles['2,0'].enemies.push({...copy(en),name:'Far Goblin',enemyUid1074:'far-enemy'});
 }}),sponsor=await aldricTurn(r);
 const resolutionId='PAIR-REJOIN';
 const pay=await sponsor.rpc('MECHANICS_COMMAND',Coordinated.op,{id:resolutionId,cardUid:card.uid,ally:'Lyra'});
 assert.equal(pay.type,'MECHANICS_COMMAND_ACK',pay.data.reason);
 const game=await readCoordinated(sponsor),[first,second]=game.tiles['0,0'].enemies;
 const attack=coordinatedChoice(game,Coordinated.attackAbility);
 const initialOffer=await requestCoordinated(r.a,attack);
 assert.deepEqual(initialOffer.data.options.map(o=>o.id),[W.uid(game,first),W.uid(game,second),'decline']);
 const rejoin=async original=>{
  const credential=(await original.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
  const close=once(original.ws,'close');original.ws.terminate();await close;
  const next=await connect(r.name,original.hero);
  await next.wait(next.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
  return next;
 };
 const ally=await rejoin(r.a);
 const refreshed=await requestCoordinated(ally,attack,'REJOINED-ALLY-CHOICE');
 assert.deepEqual(refreshed.data.options,initialOffer.data.options);
 const accept=await answerCoordinated(ally,refreshed.data.id,W.uid(game,first));
 assert.equal(accept.type,'ENEMY_CHOICE_RESULT1074',accept.data.reason);
 const grant={cardId:card.id,cardUid:card.uid,byHero:'Aldric',resolutionId};
 const hitResult=await hit(sponsor,3,{grant});
 assert.equal(hitResult.ack.type,'COMBAT_COMMAND_ACK',hitResult.ack.data.reason);
 const moved=coordinatedChoice(await readCoordinated(ally),Coordinated.moveAbility);
 assert.ok(moved);
 assert.equal((await requestCoordinated(ally,moved,'WRONG-PUSH-OWNER')).type,'ENEMY_CHOICE_REJECTED1074');
 const nextSponsor=await rejoin(sponsor);
 const offer=await requestCoordinated(nextSponsor,moved,'REJOINED-SPONSOR-CHOICE');
 assert.deepEqual(offer.data.options.map(o=>o.id),['1,0','decline']);
 const move=await answerCoordinated(nextSponsor,offer.data.id,'1,0');
 assert.equal(move.type,'ENEMY_CHOICE_RESULT1074',move.data.reason);
 const now=await readCoordinated(nextSponsor),target=now.tiles['0,0'].enemies[0];
 const event={kind:'forcedMove',eventId:'ONE-SIGNED-PUSH',enemyId:target.roomEnemyId3301,
  attackerId:'Aldric',fromKey:'0,0',toKey:'1,0',allowed:true,beforeState:copy(target.enemyState1074),coordinatedStrike1061:resolutionId};
 const send=enemy=>nextSponsor.rpc('COMBAT_COMMAND','',{changes:[{enemyId:enemy.roomEnemyId3301,toTileKey:'1,0'}],
  enemyEvents1074:[{...event,enemyId:enemy.roomEnemyId3301,beforeState:copy(enemy.enemyState1074)}]});
 assert.equal((await send(now.tiles['0,0'].enemies[1])).type,'COMBAT_COMMAND_REJECTED');
 const push=await send(target);
 assert.equal(push.type,'COMBAT_COMMAND_ACK',push.data.reason);
 const finished=await readCoordinated(ally);
 assert.equal(finished.tiles['0,0'].enemies[0].roomEnemyId3301,second.roomEnemyId3301);
 assert.equal(finished.tiles['1,0'].enemies[0].roomEnemyId3301,first.roomEnemyId3301);
 assert.equal(finished.tiles['1,0'].enemies[0].hp,9);
 assert.equal(finished.actions,1);assert.deepEqual(finished.heroDiscard,[card]);
 assert.equal(Coordinated.current(finished),null);
});
for(const decision of ['decline','defeat'])test(`Coordinated Strike closes without a move after allied ${decision}`,async()=>{
 const card=grantCard('H001-013','coord-decline-or-defeat');
 const r=await room('E001',{enemy:{hp:1},setup(g){g.heroHand=[card]}}),sponsor=await aldricTurn(r);
 if(decision==='decline'){
  const paid=await sponsor.rpc('MECHANICS_COMMAND',Coordinated.op,{cardUid:card.uid,ally:'Lyra'});
  assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
  const choice=coordinatedChoice(await readCoordinated(r.a),Coordinated.attackAbility);
  const offer=await requestCoordinated(r.a,choice);
  assert.equal((await answerCoordinated(r.a,offer.data.id,'decline')).type,'ENEMY_CHOICE_RESULT1074');
 }else{
  const grant=await authorizeCoordinated(sponsor,r.a,card.uid,'DEFEAT-NO-PUSH');
  const attack=await hit(sponsor,2,{grant});
  assert.equal(attack.ack.type,'COMBAT_COMMAND_ACK',attack.ack.data.reason);
 }
 const game=await readCoordinated(sponsor);
 assert.equal(Coordinated.current(game),null);
 assert.equal(coordinatedChoice(game,Coordinated.moveAbility),undefined);
 assert.deepEqual(game.heroDiscard,[card]);assert.equal(game.actions,1);
 assert.equal(game.tiles['0,0'].enemies.length,Number(decision==='decline'));
});
test('Coordinated Strike cannot grant a Basic Attack across a closed connection',async()=>{
 const r=await room('E001',{setup(g){
  g.heroHand=[grantCard('H001-013','far-card')];g.lyra.x=2;
  g.tiles['2,0'].enemies=g.tiles['0,0'].enemies.splice(0);g.tiles['1,0'].edges.W=0;
 }}),sponsor=await aldricTurn(r);
 const ack=await sponsor.rpc('MECHANICS_COMMAND',Coordinated.op,{cardUid:'far-card',ally:'Lyra'});
 assert.equal(ack.type,'MECHANICS_COMMAND_REJECTED');
 assert.match(ack.data.reason,/within two connections/);
 assert.equal((await readCoordinated(sponsor)).actions,3);
});
test('Coordinated Strike cannot offer a Basic Attack to an ally in saved Temporal Stasis',async()=>{
 const card=grantCard('H001-013','stasis-ally-coordination');
 const {a:sponsor}=await room('E001',{owner:'Aldric',peer:'Lyra',setup(g){
  g.activeHero='Aldric';g.partyHeroes=['Aldric','Lyra'];g.heroHand=[card];g.lyra.hp=1;
  g.lyra.temporalStasis33611={x:0,y:0,returnRound:2,draw:false};
 }});
 const before=await readCoordinated(sponsor);
 assert.equal(S.offBoard(before.lyra),true);
 const ack=await sponsor.rpc('MECHANICS_COMMAND',Coordinated.op,{cardUid:card.uid,ally:'Lyra'});
 assert.equal(ack.type,'MECHANICS_COMMAND_REJECTED');
 assert.match(ack.data.reason,/eligible allied Hero/);
 const game=await readCoordinated(sponsor);
 assert.equal(game.actions,before.actions);assert.deepEqual(game.heroHand,[card]);assert.deepEqual(game.heroDiscard,[]);
 assert.equal(Coordinated.current(game),null);
});
test('Coordinated Strike charges a canonical Leyline discount once',async()=>{
 const r=await room('E015',{setup(g){
  g.heroHand=[grantCard('H001-013','discounted-coord')];g.leylineDiscount32517=true;g.nextCardDiscount=1;
 }}),sponsor=await aldricTurn(r);
 const grant=await authorizeCoordinated(sponsor,r.a,'discounted-coord','DISCOUNT-GRANT');
 const attempt=await hit(sponsor,2,{grant});
 assert.equal(attempt.ack.type,'COMBAT_COMMAND_ACK',attempt.ack.data.reason);
 const game=await readCoordinated(sponsor);
 assert.equal(game.actions,2);assert.equal(game.nextCardDiscount,0);assert.equal(game.leylineDiscount32517,false);
 assert.equal(Object.values(game.enemyRules1074.grantAttackUses)[0].cost,1);
});
test('Heroic Charge saves one paid group Move and exactly two owner-approved Basic Attacks',{timeout:20000},async()=>{
 const card=grantCard('H001-020','charge-card');
 const {sponsor,lyra,seraphine,file}=await savedChargeRoom(card);
 const grant=chargeGrant(card.uid,'THREE-HERO-CHARGE');
 const allies=['Lyra','Seraphine'];
 const before=await readCoordinated(sponsor),roomHeroes=['Aldric',...allies];
 const group=game=>roomHeroes.map(hero=>({location:W.key(S.position(game,hero)),inspired:chargeStatus(game,hero),actions:S.body(game,hero).actions}));
 assert.deepEqual(group(before),[
  {location:'0,0',inspired:false,actions:3},
  {location:'0,0',inspired:false,actions:0},
  {location:'0,0',inspired:false,actions:0},
 ]);
 for(const [picked,destination] of [[allies,'2,0'],[['Lyra','Lyra'],'1,0'],[['Lyra','Seraphine','Aldric'],'1,0']]){
  const invalid=await payCharge(sponsor,{...grant,resolutionId:grant.resolutionId+'-INVALID'},picked,destination);
  assert.equal(invalid.type,'MECHANICS_COMMAND_REJECTED');
  const untouched=await readCoordinated(lyra);
  assert.deepEqual(group(untouched),group(before));assert.deepEqual(untouched.heroHand,[card]);
 }
 assert.equal((await payCharge(lyra,grant,allies)).type,'MECHANICS_COMMAND_REJECTED');
 fs.mkdirSync(file+'.tmp');
 try{
  const rolledBack=await payCharge(sponsor,grant,allies);
  assert.equal(rolledBack.type,'MECHANICS_COMMAND_REJECTED');assert.match(rolledBack.data.reason,/could not be saved/i);
  const untouched=await readCoordinated(seraphine);
  assert.deepEqual(group(untouched),group(before));assert.deepEqual(untouched.heroHand,[card]);
  assert.deepEqual(untouched.heroDiscard,[]);assert.equal(HeroicCharge.current(untouched),null);
 }finally{fs.rmdirSync(file+'.tmp')}
 const paid=await payCharge(sponsor,grant,allies);
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 const moved=await readCoordinated(seraphine);
 assert.deepEqual(group(moved),[
  {location:'1,0',inspired:true,actions:1},
  {location:'1,0',inspired:true,actions:0},
  {location:'1,0',inspired:true,actions:0},
 ]);
 assert.deepEqual(moved.heroHand,[]);assert.deepEqual(moved.heroDiscard,[card]);
 assert.equal((await hit(sponsor,2,{attackerId:'Aldric',grant})).ack.type,'COMBAT_COMMAND_REJECTED');
 const resumedSponsor=await rejoinCharge(sponsor);
 assert.equal((await readCoordinated(resumedSponsor)).roomAuthority3300.turnHero,'Aldric');
 const enemyUid=W.uid(moved,one(moved));
 const selfOffer=await openChargeChoice(resumedSponsor,HeroicCharge.selfAttackAbility,'REJOIN-SPONSOR-ATTACK');
 assert.deepEqual(selfOffer.options.map(option=>option.id),[enemyUid,'decline']);
 assert.equal((await answerCoordinated(lyra,selfOffer.id,enemyUid)).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await answerCoordinated(resumedSponsor,selfOffer.id,enemyUid)).type,'ENEMY_CHOICE_RESULT1074');
 const ownAttack=await hit(resumedSponsor,2,{attackerId:'Aldric',grant});
 assert.equal(ownAttack.ack.type,'COMBAT_COMMAND_ACK',ownAttack.ack.data.reason);
 assert.equal(ownAttack.event.afterDamage,0);
 const designate=await openChargeChoice(resumedSponsor,HeroicCharge.chooseAllyAbility);
 assert.deepEqual(new Set(designate.options.map(option=>option.id)),new Set(['Lyra','Seraphine','decline']));
 assert.equal((await answerCoordinated(resumedSponsor,designate.id,'Seraphine')).type,'ENEMY_CHOICE_RESULT1074');
 const waiting=await readCoordinated(lyra),choice=chargeChoice(waiting,HeroicCharge.allyAttackAbility,'Seraphine');
 assert.ok(choice);
 assert.equal(chargeChoice(waiting,HeroicCharge.allyAttackAbility,'Lyra'),undefined);
 assert.equal((await requestCoordinated(resumedSponsor,choice,'WRONG-CHARGE-OWNER')).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await hit(resumedSponsor,3,{attackerId:'Seraphine',grant})).ack.type,'COMBAT_COMMAND_REJECTED');
 const firstOffer=await openChargeChoice(seraphine,HeroicCharge.allyAttackAbility);
 const resumedAlly=await rejoinCharge(seraphine);
 const allyOffer=await openChargeChoice(resumedAlly,HeroicCharge.allyAttackAbility,'REJOIN-ALLY-ATTACK');
 assert.deepEqual(allyOffer.options,firstOffer.options);
 assert.equal((await answerCoordinated(resumedSponsor,allyOffer.id,'decline')).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await answerCoordinated(resumedAlly,allyOffer.id,enemyUid)).type,'ENEMY_CHOICE_RESULT1074');
 for(const wrong of [{attackerId:'Lyra'},{attackerId:'Seraphine',equipmentCard1061:'H003-001'}])
  assert.equal((await hit(resumedSponsor,3,{...wrong,grant})).ack.type,'COMBAT_COMMAND_REJECTED');
 const alliedAttack=await hit(resumedSponsor,3,{attackerId:'Seraphine',grant});
 assert.equal(alliedAttack.ack.type,'COMBAT_COMMAND_ACK',alliedAttack.ack.data.reason);
 const settled=await readCoordinated(resumedAlly);
 assert.deepEqual(group(settled),group(moved));
 assert.equal(one(settled).hp,C.get('E015').hp-3);assert.deepEqual(settled.heroDiscard,[card]);
 const [use]=Object.values(settled.enemyRules1074.grantAttackUses);
 assert.equal(use.cardUid,card.uid);assert.equal(use.cost,2);
 assert.deepEqual(Object.keys(use.attackers),['Aldric','Seraphine']);
 for(const attackerId of roomHeroes)assert.equal((await hit(resumedSponsor,2,{attackerId,grant})).ack.type,'COMBAT_COMMAND_REJECTED');
});

for(const wearer of ['Aldric','Lyra'])test(`EQ058 Heroic Charge fires ${wearer}’s owner-approved physical Ballista`,async()=>{
 const A=require('../public/enemy-hero-attack-v1074.js'),self=wearer==='Aldric',weapon='EQ058',barrier={name:'Barrier',remaining:2};
 const instanceId='heroic-charge-ballista',copyKey='EQ058:copy:'+instanceId;
 const card=grantCard('H001-020','charge-ballista-card');
 const {sponsor,lyra,file}=await savedChargeRoom(card,(g,enemy)=>{
  g.equipped[wearer]={Weapon:weapon,Accessory:[]};
  g.equippedInstances1061={[wearer]:{Weapon:{id:weapon,kind:'equipment',key:'equipment:EQ058',qty:1,
   instanceId,attachment:{id:'CR183'}}}};
  const enemyId=self?'E001':'E031';
  Object.assign(enemy,C.get(enemyId),{workbookId:enemyId,enemyId,hp:24,max:24,armor:18,conditions:[barrier]});
 });
 const grant=chargeGrant(card.uid,'PAID-BALLISTA-CHARGE'),paid=await payCharge(sponsor,grant,['Lyra']);
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 const moved=await readCoordinated(sponsor);
 assert.deepEqual([moved.actions,moved.lyra.actions,chargeStatus(moved,'Aldric'),chargeStatus(moved,'Lyra')],[1,0,true,true]);
 assert.deepEqual(['Aldric','Lyra'].map(hero=>W.key(S.position(moved,hero))),['1,0','1,0']);
 if(!self)await chooseCharge(sponsor,HeroicCharge.selfAttackAbility,'decline');
 const owner=self?sponsor:lyra,other=self?lyra:sponsor;
 const offer=await openChargeChoice(owner,self?HeroicCharge.selfAttackAbility:HeroicCharge.allyAttackAbility);
 assert.equal((await answerCoordinated(other,offer.id,offer.options[0].id)).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await answerCoordinated(owner,offer.id,offer.options[0].id)).type,'ENEMY_CHOICE_RESULT1074');
 const ready=await readCoordinated(sponsor),attack={attackerId:wearer,attackerKind:'hero',weaponAttack:true,weaponId:weapon,
  damageType:'Force',equipmentCard1061:'BASIC',arcaneBallista1061:{copy:copyKey},grant};
 assert.deepEqual(A.arcaneBallistaPlan(ready,wearer,{basic:true,tileKey:'1,0'}),attack.arcaneBallista1061);
 assert.equal(W.effectiveEnemyArmor(ready,one(ready),{...attack,isAttack:true}),0);
 const packet=damagePacket(ready,10,attack);
 assert.equal(packet.event.afterDamage,self?10:0);
 assert.deepEqual(one(packet.trial).conditions,[barrier]);
 const fire=(id,attack=packet.event.attack)=>sponsor.rpc('COMBAT_COMMAND','',{id,changes:packet.changes,enemyEvents1074:[{...packet.event,attack}]});
 assert.match((await fire('HEROIC-CHARGE-RANGED',{...packet.event.attack,ranged:true,melee:false})).data.reason,/approved Basic Attack/);
 assert.match((await fire('HEROIC-CHARGE-WRONG-COPY',{...packet.event.attack,arcaneBallista1061:{copy:'EQ058:copy:other'}})).data.reason,
  /exact equipped Arcane Ballista/);
 assert.match((await fire('HEROIC-CHARGE-NON-FORCE',{...packet.event.attack,weaponId:undefined,arcaneBallista1061:undefined,damageType:'Physical'})).data.reason,
  /exact equipped Arcane Ballista/);
 const shotId='HEROIC-CHARGE-BALLISTA-SHOT';
 fs.mkdirSync(file+'.tmp');
 try{assert.match((await fire(shotId)).data.reason,/Arcane Ballista Attack could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 const rollback=await readCoordinated(lyra);
 assert.equal(A.arcaneBallistaExhausted(rollback,wearer),false);
 assert.equal(one(rollback).hp,24);
 assert.equal(HeroicCharge.current(rollback).attacker,wearer);
 const done=await fire(shotId);
 assert.equal(done.type,'COMBAT_COMMAND_ACK',done.data.reason);
 const after=await readCoordinated(lyra);
 assert.equal(A.arcaneBallistaExhausted(after,wearer),true);
 assert.deepEqual(after[A.arcaneBallistaField],{[copyKey]:true});
 assert.deepEqual([after.actions,after.lyra.actions],[1,0]);
 assert.equal(one(after).hp,24-packet.event.afterDamage);
 assert.deepEqual(one(after).conditions,[barrier]);
 if(self){
  await chooseCharge(lyra,HeroicCharge.allyAttackAbility);
  const ordinary=await hit(sponsor,3,{attackerId:'Lyra',grant});
  assert.equal(ordinary.ack.type,'COMBAT_COMMAND_ACK',ordinary.ack.data.reason);
 }
 assert.equal((await fire('HEROIC-CHARGE-FRESH-ID-SAME-GRANT')).type,'COMBAT_COMMAND_REJECTED');
 const resumed=await rejoinCharge(owner);
 for(const state of [await readCoordinated(resumed),JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
  assert.equal(HeroicCharge.current(state),null);
  assert.deepEqual(state.heroDiscard,[card]);
  assert.deepEqual([state.actions,state.lyra.actions],[1,0]);
  assert.deepEqual(state[A.arcaneBallistaField],{[copyKey]:true});
  assert.deepEqual(Object.keys(Object.values(state.enemyRules1074.grantAttackUses)[0].attackers),self?['Aldric','Lyra']:['Lyra']);
 }
});

test('EQ116 Channel recognizes Aldric’s own authorized Heroic Charge Attack',async()=>{
 const card=grantCard('H001-020','charge-channeling-staff');
 const {sponsor,lyra}=await savedChargeRoom(card,(game,enemy)=>{
  game.equipped.Aldric={Weapon:'EQ116',Armor:null,Shield:null,Accessory:[]};
  Object.assign(enemy,C.get('E001'),{workbookId:'E001',enemyId:'E001',hp:20,max:20,conditions:[]});
 });
 const grant=chargeGrant(card.uid,'HEROIC-CHARGE-CHANNEL'),started=await payCharge(sponsor,grant);
 assert.equal(started.type,'MECHANICS_COMMAND_ACK',started.data.reason);
 await chooseCharge(sponsor,HeroicCharge.selfAttackAbility);
 const before=await readCoordinated(sponsor),target=one(before),enemyId=target.roomEnemyId3301;
 const eventId='exact-channel-charge-hit',attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:false,
  ranged:false,melee:true,damageType:'Physical',eventId,grant,channelAttack1061:{round:before.round,cardUid:card.uid,minimum:1,withoutBonus:3}};
 const request={id:eventId,changes:[{enemyId,hpDelta:-4}],enemyEvents1074:[{enemyId,incoming:3,afterDamage:4,beforeState:target.enemyState1074,attack}]};
 const wrong=copy(request);wrong.id+='-wrong';wrong.enemyEvents1074[0].attack.channelAttack1061.cardUid='another-card';
 assert.equal((await sponsor.rpc('COMBAT_COMMAND','',wrong)).type,'COMBAT_COMMAND_REJECTED');
 const result=await sponsor.rpc('COMBAT_COMMAND','',request);
 assert.equal(result.type,'COMBAT_COMMAND_ACK',result.data.reason);
 const after=await readCoordinated(lyra);
 assert.equal(one(after).hp,16);assert.equal(after.actions,1);assert.deepEqual(after.heroDiscard,[card]);
 assert.deepEqual(after.enemyRules1074.receipts.channelAttack1061.Aldric,{round:before.round,cardUid:card.uid,eventId});
});

test('Heroic Charge keeps an allied EQ123 Basic Attack Shadow and spends Hex Focus once',async()=>{
 const hero='Mordren',card=grantCard('H001-020','charge-hexwood');
 const {a:sponsor,b:owner}=await room('E025',{owner:'Aldric',peer:hero,enemy:{hp:35,conditions:['Rooted']},setup(g,enemy){
  g.activeHero='Aldric';g.partyHeroes=['Aldric',hero];g.heroHand=[card];
  g.heroRuntimeStates={[hero]:{hp:8,maxHp:8,x:0,y:0,actions:0,conditions:[],hand:[],deck:[],discard:[]}};
  g.equipped[hero]={Weapon:'EQ123',Accessory:[]};g.inventory[hero]=[];
  g.tiles['0,0'].enemies=[];g.tiles['1,0'].enemies=[enemy];
 }});
 const grant=chargeGrant(card.uid,'CHARGE-WITH-HEXWOOD');
 const payment=await payCharge(sponsor,grant,[hero]);
 assert.equal(payment.type,'MECHANICS_COMMAND_ACK',payment.data.reason);
 await chooseCharge(sponsor,HeroicCharge.selfAttackAbility,'decline');
 await chooseCharge(owner,HeroicCharge.allyAttackAbility);
 const before=await readCoordinated(sponsor),target=one(before),enemyId=target.roomEnemyId3301;
 const eventId='HEROIC-HEXWOOD-BASIC',attack={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,
  weaponId:'EQ123',equipmentCard1061:'BASIC',ranged:false,melee:true,damageType:'Shadow',eventId,grant,
  hexFocus1061:{round:before.round,minimum:1,withoutBonus:2}};
 const request={changes:[{enemyId,hpDelta:-3}],enemyEvents1074:[{enemyId,incoming:2,afterDamage:3,beforeState:target.enemyState1074,attack}]};
 const wrong=copy(request);wrong.enemyEvents1074[0].attack.damageType='Physical';
 assert.match((await sponsor.rpc('COMBAT_COMMAND','',wrong)).data.reason,/needs the equipped Wand and Shadow damage/);
 const hit=await sponsor.rpc('COMBAT_COMMAND','',request);
 assert.equal(hit.type,'COMBAT_COMMAND_ACK',hit.data.reason);
 const after=await readCoordinated(owner);
 assert.equal(one(after).hp,32);
 assert.equal(after.heroRuntimeStates[hero].actions,0);
 assert.deepEqual(after.enemyRules1074.receipts.hexFocus1061[hero],{round:before.round,eventId});
 assert.equal(HeroicCharge.current(after),null);
 assert.equal(W.hexFocusRound(after,hero,one(after),attack),null);
});

for(const alliedDecision of ['accept','decline'])test(`Q060 Heroic Charge defers the allied ${alliedDecision} through the one canonical Heart Surge and rejoin`,{timeout:20000},async()=>{
 const card=grantCard('H001-020','heart-surge-charge-'+alliedDecision);
 const name='ENEMY1074-'+(++roomSerial),file=path.join(dir,name+'.json');
 const seed=fixture('E105',{setup(g,serik){
  g.partyHeroes=['Aldric','Lyra'];g.activeHero='Aldric';g.actions=3;g.heroHand=[card];
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',actions:{Aldric:3,Lyra:0},
   passed:{},started:{Aldric:true,Lyra:false},startSeqByHero:{Aldric:1,Lyra:0},activationSeq:1,seq:1};
  Object.assign(g.campaign,{currentQuest:'Q060',activeEvent:'WE020',c5Doomtide:3,questStatus:{Q060:'Available'}});
  g.campaign.c56Quest={id:'Q060',resolved:false,counters:{},flags:{
   revealed:{L198:true},transformed:false,q060ChainCount:3,q060PartySize:2,
  },objectives:Object.fromEntries(Array.from({length:3},(_,i)=>['L198#'+i,{loc:'L198',hp:2,max:2,kind:'Deep Chain'}]))};
  Object.assign(g.tiles['0,0'],{id:'L197',name:'Deepheart Gate',revealed:true,enemies:[]});
  Object.assign(g.tiles['1,0'],{id:'L198',name:'Leviathan Heart',revealed:true,enemies:[serik]});
  assert.equal(W.q060BindOpening(g,'1,0'),true);
  W.damageEnemy(g,serik,40,{isAttack:true,attackerId:'Aldric',eventId:'previously-resolved-serik-strike'});
  const heart=one(g);
  assert.equal(W.enemyId(heart),'E106');assert.equal(W.q060IsBoss(g,heart),true);
  heart.hp=23;
 }});
 fs.writeFileSync(file,JSON.stringify({room:name,state:{adventureStarted32723:true,game:seed}}));
 const sponsor=await connect(name,'Aldric'),lyra=await connect(name,'Lyra');
 for(const client of [sponsor,lyra])await client.wait(client.send('JOIN',{}),message=>message.type==='ROOM_STATE');
 const grant=chargeGrant(card.uid,'Q060-CHARGE-'+alliedDecision);
 const initial=await readCoordinated(sponsor),initialHeart=one(initial);
 assert.equal(initialHeart.hp,23);assert.equal(W.q060IsBoss(initial,initialHeart),true);
 assert.equal((await payCharge(sponsor,grant,['Lyra'])).type,'MECHANICS_COMMAND_ACK');
 await chooseCharge(sponsor,HeroicCharge.selfAttackAbility,W.uid(initial,initialHeart));
 const attackAt=sponsor.messages.length;
 const own=await hit(sponsor,3,{attackerId:'Aldric',attackerKind:'hero',equipmentCard1061:'BASIC',grant});
 assert.equal(own.ack.type,'COMBAT_COMMAND_ACK',own.ack.data.reason);
 assert.equal(own.event.afterDamage,1);
 const pending=await readCoordinated(lyra),heart=one(pending),enemyId=heart.roomEnemyId3301;
 const surge=pending.campaign.c56Quest.flags.q060Surge;
 const pendingSurges=game=>W.state(game).pending.filter(effect=>effect.ability==='Q060.HeartSurge');
 const noAlliedAttack=game=>{
  assert.equal(chargeChoice(game,HeroicCharge.allyAttackAbility,'Lyra'),undefined);
  assert.equal(chargeChoice(game,HeroicCharge.chooseAllyAbility,'Aldric'),undefined);
 };
 assert.equal(heart.hp,22);assert.equal(surge.hp,22);assert.equal(pendingSurges(pending).length,1);
 assert.equal(HeroicCharge.deferred(pending)?.id,grant.resolutionId);
 assert.equal(HeroicCharge.deferred(pending)?.next,'ally');
 noAlliedAttack(pending);
 const announced=await sponsor.wait(attackAt,message=>message.type==='ENEMY_ACTIVATION_PENDING1074');
 assert.equal(announced.data.ability,'Q060.HeartSurge');
 assert.equal(announced.data.enemyId,surge.uid);
 const premature={id:'ALLY-BEFORE-SURGE-'+alliedDecision,sourceUid:grant.resolutionId,
  ability:HeroicCharge.allyAttackAbility,targetId:'Lyra',sourceHash1074:C.source.sha256};
 assert.equal((await lyra.wait(lyra.send('ENEMY_CHOICE_REQUEST1074',premature),m=>m.data?.id===premature.id)).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await hit(sponsor,2,{attackerId:'Lyra',grant})).ack.type,'COMBAT_COMMAND_REJECTED');
 const ally=await rejoinCharge(lyra),worker=await rejoinCharge(sponsor);
 const restored=await readCoordinated(worker);
 assert.equal(restored.roomAuthority3300.turnHero,'Aldric');
 assert.deepEqual(restored.campaign.c56Quest.flags.q060Surge,surge);
 assert.deepEqual(pendingSurges(restored),pendingSurges(pending));
 noAlliedAttack(restored);
 const begin=await worker.wait(worker.send('ENEMY_ACTIVATION_REQUEST1074',{enemyId,sourceHash1074:C.source.sha256}),
  m=>['ENEMY_ACTIVATION_RESOLVE1074','ENEMY_ACTIVATION_REJECTED1074'].includes(m.type));
 assert.equal(begin.type,'ENEMY_ACTIVATION_RESOLVE1074',begin.data.reason);
 const job=begin.data,state=copy(job.state),game=state.game,target=W.find(game,job.enemyId).en;
 assert.equal(job.effect.id,surge.id);
 assert.equal(job.effect.ability,'Q060.HeartSurge');
 assert.equal(target.roomEnemyId3301,enemyId);
 assert.equal((await worker.wait(worker.send('ENEMY_ACTIVATION_REQUEST1074',{enemyId,sourceHash1074:C.source.sha256}),
  m=>m.type==='ENEMY_ACTIVATION_REJECTED1074')).type,'ENEMY_ACTIVATION_REJECTED1074');
 noAlliedAttack(await readCoordinated(ally));
 const serial=Number(target.enemyState1074?.activationSerial||0);
 W.state(game).pending=W.state(game).pending.filter(effect=>effect.id!==job.effect.id);
 W.activationStart(game,target);W.activationEnd(game,target);
 const packet={token:job.token,beforeDigest:job.beforeDigest,sourceHash1074:C.source.sha256,state};
 const commit=()=>worker.wait(worker.send('ENEMY_ACTIVATION_RESULT1074',packet),
  m=>['ENEMY_ACTIVATION_ACK1074','ENEMY_ACTIVATION_REJECTED1074'].includes(m.type));
 const settled=await commit();
 assert.equal(settled.type,'ENEMY_ACTIVATION_ACK1074',settled.data.reason);
 assert.equal((await commit()).data.duplicate,true);
 const after=await readCoordinated(ally);
 assert.equal(pendingSurges(after).length,0);
 assert.equal(one(after).enemyState1074.activationSerial,serial+1);
 assert.equal(chargeChoice(after,HeroicCharge.selfAttackAbility,'Aldric'),undefined);
 assert.equal((await hit(worker,2,{attackerId:'Aldric',grant})).ack.type,'COMBAT_COMMAND_REJECTED');
 const offer=await openChargeChoice(ally,HeroicCharge.allyAttackAbility);
 const decision=alliedDecision==='decline'?'decline':W.uid(after,one(after));
 assert.equal((await answerCoordinated(worker,offer.id,decision)).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await answerCoordinated(ally,offer.id,decision)).type,'ENEMY_CHOICE_RESULT1074');
 if(alliedDecision==='accept'){
  const continuation=await hit(worker,2,{attackerId:'Lyra',attackerKind:'hero',equipmentCard1061:'BASIC',grant});
  assert.equal(continuation.ack.type,'COMBAT_COMMAND_ACK',continuation.ack.data.reason);
  assert.equal(continuation.event.afterDamage,0,'Standing Deep Chains retain the printed 22 Health floor.');
 }
 const done=await readCoordinated(ally),[use]=Object.values(done.enemyRules1074.grantAttackUses);
 assert.deepEqual(Object.keys(use.attackers),alliedDecision==='accept'?['Aldric','Lyra']:['Aldric']);
 assert.equal(use.cost,2);assert.equal(done.actions,1);assert.deepEqual(done.heroDiscard,[card]);
 assert.equal(HeroicCharge.current(done),null);assert.equal(pendingSurges(done).length,0);
 assert.equal(Object.keys(done.enemyRules1074.activationJobs).length,1);
 assert.equal((await worker.wait(worker.send('ENEMY_ACTIVATION_REQUEST1074',{enemyId,sourceHash1074:C.source.sha256}),
  m=>m.type==='ENEMY_ACTIVATION_REJECTED1074')).type,'ENEMY_ACTIVATION_REJECTED1074');
});

for(const earthbreaker of ['decline','push'])test(`Heroic Charge waits for Aldric’s Earthbreaker ${earthbreaker} before offering the allied Attack`,{timeout:20000},async()=>{
 const maul=require('../public/maul-of-the-mountain-1061.js'),card=grantCard('H001-020','maul-heroic-charge-'+earthbreaker);
 const {sponsor,lyra}=await savedChargeRoom(card,(g,enemy)=>{
  g.equipped.Aldric.Weapon='EQ023';
  Object.assign(enemy,{...copy(C.byId.E001),enemyId:'E001',enemyUid1074:'charge-maul-target',hp:20,max:20,
   conditions:[],enemyState1074:{}});
 });
 const grant=chargeGrant(card.uid,'MAUL-CHARGE-'+earthbreaker);
 const paid=await payCharge(sponsor,grant,['Lyra']);
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 await chooseCharge(sponsor,HeroicCharge.selfAttackAbility);
 const first=damagePacket(await readCoordinated(sponsor),2,{attackerId:'Aldric',attackerKind:'hero',
  equipmentCard1061:'BASIC',weaponAttack:true,maulAttack1061:{weapon:'EQ023'},grant});
 const attack={id:'CHARGE-MAUL-ATTACK-'+earthbreaker,changes:first.changes,enemyEvents1074:[first.event]};
 const own=await sponsor.rpc('COMBAT_COMMAND','',attack);
 assert.equal(own.type,'COMBAT_COMMAND_ACK',own.data.reason);
 const before=await readCoordinated(lyra),[offer]=maul.pending(before,'Aldric'),enemy=one(before);
 assert.ok(offer);assert.equal(enemy.hp,20-first.event.afterDamage);
 assert.equal(HeroicCharge.current(before)?.id,grant.resolutionId);
 assert.equal(HeroicCharge.current(before)?.cardUid,card.uid);
 assert.equal(chargeChoice(before,HeroicCharge.allyAttackAbility,'Lyra'),undefined);
 const stale={id:'EARTHBREAKER-ALLIED-PREMATURE-'+earthbreaker,sourceUid:grant.resolutionId,
  targetId:'Lyra',ability:HeroicCharge.allyAttackAbility,sourceHash1074:C.source.sha256};
 assert.equal((await lyra.wait(lyra.send('ENEMY_CHOICE_REQUEST1074',stale),m=>m.data?.id===stale.id)).type,'ENEMY_CHOICE_REJECTED1074');
 const holder=await rejoinCharge(sponsor),ally=await rejoinCharge(lyra);
 const rejoined=await readCoordinated(holder);
 assert.equal(rejoined.roomAuthority3300.turnHero,'Aldric');
 assert.equal(HeroicCharge.current(rejoined)?.id,grant.resolutionId);
 assert.deepEqual(maul.pending(rejoined,'Aldric'),[offer]);
 assert.deepEqual(rejoined.heroDiscard,[card]);
 assert.equal(chargeChoice(rejoined,HeroicCharge.allyAttackAbility,'Lyra'),undefined);
 const decision={offerId:offer.id,destination:earthbreaker==='decline'?maul.decline:'0,0'};
 assert.equal((await ally.rpc('MECHANICS_COMMAND','MAUL_PUSH_1061',decision)).type,'MECHANICS_COMMAND_REJECTED');
 const resolved=await holder.rpc('MECHANICS_COMMAND','MAUL_PUSH_1061',decision);
 assert.equal(resolved.type,'MECHANICS_COMMAND_ACK',resolved.data.reason);
 const afterPush=await readCoordinated(ally);
 assert.deepEqual(maul.pending(afterPush,'Aldric'),[]);
 assert.equal(W.find(afterPush,enemy.roomEnemyId3301,false).key,earthbreaker==='decline'?'1,0':'0,0');
 assert.equal(one(afterPush).hp,enemy.hp);
 let damage=0;
 if(earthbreaker==='decline'){
  const choice=await openChargeChoice(ally,HeroicCharge.allyAttackAbility);
  assert.deepEqual(choice.options.map(option=>option.id),[W.uid(afterPush,one(afterPush)),'decline']);
  assert.equal((await answerCoordinated(holder,choice.id,choice.options[0].id)).type,'ENEMY_CHOICE_REJECTED1074');
  assert.equal((await answerCoordinated(ally,choice.id,choice.options[0].id)).type,'ENEMY_CHOICE_RESULT1074');
  assert.equal((await hit(holder,2,{attackerId:'Aldric',equipmentCard1061:'BASIC',grant})).ack.type,'COMBAT_COMMAND_REJECTED');
  const allied=await hit(holder,2,{attackerId:'Lyra',attackerKind:'hero',equipmentCard1061:'BASIC',grant});
  assert.equal(allied.ack.type,'COMBAT_COMMAND_ACK',allied.ack.data.reason);
  damage=allied.event.afterDamage;
 }else assert.equal(chargeChoice(afterPush,HeroicCharge.allyAttackAbility,'Lyra'),undefined);
 const finished=await readCoordinated(ally),[use]=Object.values(finished.enemyRules1074.grantAttackUses);
 assert.equal(HeroicCharge.current(finished),null);
 assert.equal(one(finished).hp,enemy.hp-damage);
 assert.equal(finished.actions,1);assert.equal(finished.lyra.actions,0);
 assert.deepEqual(finished.heroDiscard,[card]);assert.equal(use.cardUid,card.uid);assert.equal(use.cost,2);
 assert.deepEqual(Object.keys(use.attackers),earthbreaker==='decline'?['Aldric','Lyra']:['Aldric']);
 assert.equal((await holder.rpc('COMBAT_COMMAND','',attack)).data.duplicate,true);
 assert.equal((await hit(holder,2,{attackerId:'Lyra',equipmentCard1061:'BASIC',grant})).ack.type,'COMBAT_COMMAND_REJECTED');
});

test('Heroic Charge refuses a blocked member before moving or paying for the entire group',async()=>{
 const card=grantCard('H001-020','stopped-group-charge');
 const {sponsor,lyra}=await savedChargeRoom(card,g=>{g.lyra.conditions=['Frozen']});
 const before=await readCoordinated(lyra);
 const refused=await payCharge(sponsor,chargeGrant(card.uid,'CHARGE-WITH-FROZEN-ALLY'),['Lyra','Seraphine']);
 assert.equal(refused.type,'MECHANICS_COMMAND_REJECTED');
 const after=await readCoordinated(lyra);
 for(const hero of before.partyHeroes){
  assert.equal(W.key(S.position(after,hero)),'0,0');
  assert.equal(chargeStatus(after,hero),false);
  assert.equal(S.body(after,hero).actions,S.body(before,hero).actions);
 }
 assert.deepEqual(after.heroHand,[card]);assert.deepEqual(after.heroDiscard,[]);
 assert.equal(HeroicCharge.current(after),null);
});

test('Heroic Charge honors both declines and ends only its Inspired at Aldric’s next actual turn',{timeout:20000},async()=>{
 const card=grantCard('H001-020','inspired-through-rejoin');
 const {sponsor,lyra,seraphine}=await savedChargeRoom(card,g=>{
  g.lyra.conditions=['Inspired'];
  S.recordApplication(g.lyra,'Inspired',{round:1});
 });
 const grant=chargeGrant(card.uid,'TEMPORARY-CHARGE-INSPIRED');
 assert.equal((await payCharge(sponsor,grant,['Lyra','Seraphine'])).type,'MECHANICS_COMMAND_ACK');
 await chooseCharge(sponsor,HeroicCharge.selfAttackAbility,'decline');
 await chooseCharge(sponsor,HeroicCharge.chooseAllyAbility,'Lyra');
 await chooseCharge(lyra,HeroicCharge.allyAttackAbility,'decline');
 const moved=await readCoordinated(lyra);
 assert.equal(HeroicCharge.current(moved),null);
 assert.equal(one(moved).hp,C.get('E015').hp);
 assert.deepEqual(moved.heroDiscard,[card]);assert.equal(moved.actions,1);
 const party=['Aldric','Lyra','Seraphine'];
 const inspired=game=>party.map(hero=>chargeStatus(game,hero));
 const offSource=game=>S.body(game,'Lyra').statusDurations33628?.Inspired;
 assert.deepEqual(inspired(moved),[true,true,true]);
 assert.ok(offSource(moved)?.sources?.some(source=>source.source===HeroicCharge.cardId));
 const turn=(client,op,round=1)=>client.rpc('TURN_COMMAND',op,{round});
 assert.equal((await turn(sponsor,'PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await turn(lyra,'CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 assert.deepEqual(inspired(await readCoordinated(lyra)),[true,true,true]);
 assert.equal((await turn(lyra,'PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await turn(seraphine,'CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 assert.deepEqual(inspired(await readCoordinated(seraphine)),[true,true,true]);
 const jobAt=sponsor.messages.length;
 assert.equal((await turn(seraphine,'PASS')).type,'TURN_COMMAND_ACK');
 const job=(await sponsor.wait(jobAt,message=>message.type==='ROUND_RESOLVE')).data;
 const state=(await sponsor.canonical()).data;
 Object.assign(state.game,{round:2,phase:'Hero Phase',passedHeroes32521:{},activeHero:'Lyra',turnHero:null});
 const submitted=sponsor.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,
  beforeDigest:job.beforeDigest,fromRound:job.round,state});
 const advance=await sponsor.wait(submitted,message=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(message.type));
 assert.equal(advance.type,'ROUND_RESOLVE_ACK',advance.data.reason);
 const rejoined=await rejoinCharge(lyra);
 assert.deepEqual(inspired(await readCoordinated(rejoined)),[true,true,true]);
 assert.equal((await turn(rejoined,'CLAIM_TURN',2)).type,'TURN_COMMAND_ACK');
 assert.deepEqual(inspired(await readCoordinated(rejoined)),[true,true,true]);
 assert.equal((await turn(rejoined,'PASS',2)).type,'TURN_COMMAND_ACK');
 assert.equal((await turn(sponsor,'CLAIM_TURN',2)).type,'TURN_COMMAND_ACK');
 const expired=await readCoordinated(seraphine);
 assert.deepEqual(inspired(expired),[false,true,false]);
 assert.ok(!offSource(expired)?.sources?.some(source=>source.source===HeroicCharge.cardId));
 assert.equal(offSource(expired)?.duration,'Until removed.');
});

test('canonical Shepherd resolves both voluntary Enemy entry effects once and preserves the ally Action surcharge',{timeout:20000},async()=>{
 const {a,b}=await room('E001',{owner:'Elara',setup(g){g.activeHero='Elara';g.partyHeroes=['Elara','Aldric'];g.heroRuntimeStates={Elara:{hp:6,maxHp:10,actions:0,x:0,y:0,conditions:[],deck:[],hand:[{id:'H003-016',uid:'shepherd-enemy',name:'Shepherd the Faithful',cost:1,category:'Movement',speed:'Action'}],discard:[]}};g.equipped.Elara={Accessory:[]};g.inventory.Elara=[];g.levels.Elara=1;g.xp.Elara=0;g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',actions:{Elara:0,Aldric:2},started:{Elara:false,Aldric:true},startSeqByHero:{Elara:0,Aldric:1},seq:1};g.tiles['2,0'].enemies=g.tiles['0,0'].enemies;g.tiles['0,0'].enemies=[];W.state(g).effects.push({type:'movePenalty',targetId:'Aldric',sourceId:'E020',sourceUid:'wolf',ability:'E020.HamstringBite',amount:1,nextMoveOnly:true,duration:'endNextHeroActivation'});W.state(g).pieces.push({id:'shepherd-fire',kind:'Fire',key:'1,0',sourceId:'E014',sourceUid:'bomber',ability:'E014.FireBomb',active:true})}});
 const before=(await a.canonical()).data.game;assert.equal(before.actions,2);const ack=await a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{cardId:'H003-016',cardUid:'shepherd-enemy',allyHero:'Aldric',healHero:'Aldric',tileKey:'1,0'});assert.equal(ack.type,'MECHANICS_COMMAND_ACK',ack.data.reason);assert.equal(ack.data.result.enemyEntries1074.length,2);
 for(const c of [a,b]){const g=(await c.canonical()).data.game;assert.equal(g.heroRuntimeStates.Elara.x,1);assert.equal(g.hero.x,1);assert.equal(g.heroRuntimeStates.Elara.hp,4);assert.equal(g.hp,11,'Fire damages Aldric once and the printed card heals one');assert.equal(g.heroRuntimeStates.Elara.actions,2);assert.equal(g.actions,1);assert.equal(g.roomAuthority3300.actions.Aldric,1);assert.ok(!W.state(g).effects.some(e=>e.type==='movePenalty'))}
});

test('Q024 verified Hale replacement and optimistic compatibility summon reconcile by stable Enemy UID',{timeout:20000},async()=>{
 const {a,b}=await room('E049',{enemy:{hp:14,max:26},setup(g){g.campaign.currentQuest='Q024';g.campaign.genericQuest={id:'Q024',flags:{},counters:{wardHp:0,haleStrain:0}}}}),before=copy((await a.canonical()).data),packet=damagePacket(before.game,4);assert.equal(packet.event.afterDamage,1);assert.equal(W.all(packet.trial).filter(q=>W.enemyId(q.en)==='E050').length,1);
 const ack=await a.rpc('COMBAT_COMMAND','',{changes:[{enemyId:packet.event.enemyId,remove:true}],enemyEvents1074:[packet.event]});assert.equal(ack.type,'COMBAT_COMMAND_ACK',ack.data.reason);
 const stale={...before,game:packet.trial};await patch(a,stale);for(const c of [a,b]){const g=(await c.canonical()).data.game,list=W.all(g);assert.equal(list.filter(q=>W.enemyId(q.en)==='E049').length,0);assert.equal(list.filter(q=>W.enemyId(q.en)==='E050').length,1);assert.equal(list[0].en.hp,30)}
});

test('non-resolver reads and rejoin preserve the single live round job and STATUS cannot issue another activation token',{timeout:20000},async()=>{
 const {a,b}=await room('E001');assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');const start=a.messages.length;assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');const job=(await a.wait(start,m=>m.type==='ROUND_RESOLVE')).data;
 await b.canonical();const closed=once(b.ws,'close');b.ws.terminate();await closed;const again=await connect(a.room,'Aldric'),at=again.send('JOIN',{});await again.wait(at,m=>m.type==='ROOM_STATE');const turn=(await again.wait(at,m=>m.type==='TURN_STATE')).data;assert.equal(turn.resolving,true);assert.equal(turn.resolverRole,'Lyra');
 await a.rpc('TURN_COMMAND','STATUS',{pending:false});const barrier=again.send('REQUEST_TURN_STATE',{});assert.equal((await again.wait(barrier,m=>m.type==='TURN_STATE')).data.resolving,true);assert.equal(a.messages.slice(start).filter(m=>m.type==='ROUND_RESOLVE').length,1);assert.equal(a.messages.slice(start).find(m=>m.type==='ROUND_RESOLVE').data.token,job.token);
});

test('source-owned Web Shot and Constrict interactions spend one Action and remove only their own receipts',{timeout:20000},async()=>{
 const {a}=await room('E027',{setup(g,en){W.apply(g,{type:'status',targetId:'Lyra',sourceId:'E022',sourceUid:'spider',ability:'E022.WebShot',stackingKey:'E022.WebShot',status:'Rooted',removalActionCost:1,duration:'endNextHeroActivation'});W.apply(g,{type:'status',targetId:'Lyra',sourceId:'E027',sourceUid:en.enemyUid1074,ability:'E027.Constrict',stackingKey:'E027.Constrict',status:'Restrained',duration:'untilReleased'});W.apply(g,{type:'tether',targetId:'Lyra',targetUid:en.enemyUid1074,sourceUid:en.enemyUid1074,sourceId:'E027',ability:'E027.Constrict',stackingKey:'E027.Constrict',status:'Restrained'})}});
 let g=(await a.canonical()).data.game;assert.equal(g.lyra.hp,7,'Constrict fires at the actual server Hero start');
 const root=W.interactionOptions(g,'Lyra').find(x=>x.kind==='removeStatus'),first=await a.rpc('MECHANICS_COMMAND','ENEMY_INTERACT_1074',{interaction:root});assert.equal(first.type,'MECHANICS_COMMAND_ACK',first.data.reason);
 g=(await a.canonical()).data.game;assert.equal(S.has(g.lyra,'Rooted'),false);assert.equal(S.has(g.lyra,'Restrained'),true);assert.equal(g.lyra.actions,2);
 const tether=W.interactionOptions(g,'Lyra').find(x=>x.kind==='releaseTether'),second=await a.rpc('MECHANICS_COMMAND','ENEMY_INTERACT_1074',{interaction:tether});assert.equal(second.type,'MECHANICS_COMMAND_ACK',second.data.reason);
 g=(await a.canonical()).data.game;assert.equal(S.has(g.lyra,'Restrained'),false);assert.equal(g.lyra.actions,1);assert.ok(!one(g).enemyState1074.constrictTargetId);
 assert.equal((await a.rpc('MECHANICS_COMMAND','ENEMY_INTERACT_1074',{interaction:tether})).type,'MECHANICS_COMMAND_REJECTED');
});

test('Cleansing Smoke clears only the matching room Web Shot or Constrict receipt',{timeout:20000},async()=>{
 const card=(uid)=>({id:'H016-012',uid,name:'Cleansing Smoke',cost:1});
 const {a,b}=await room('E027',{owner:'Asha',setup(g,snake){
  g.partyHeroes=['Asha','Aldric'];g.activeHero='Asha';
  g.heroRuntimeStates={Asha:{hp:8,maxHp:8,actions:0,x:0,y:0,conditions:[],deck:[],hand:[card('clean-web'),card('clean-tether')],discard:[]}};
  const spider={...copy(C.get('E022')),enemyId:'E022',enemyUid1074:'spider',conditions:[]};
  g.tiles['1,0'].enemies.push(spider);
  W.run(g,spider,'actionPlan',[W.normalHero(g,'Aldric')]);
  W.run(g,snake,'afterDamage',[W.normalHero(g,'Aldric'),1]);
 }});
 const read=async()=>(await b.canonical()).data.game;
 const play=(cardUid,condition)=>a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{cardId:'H016-012',cardUid,targetHero:'Aldric',condition});
 let g=await read();
 assert.ok(W.interactionOptions(g,'Aldric').some(x=>x.kind==='removeStatus'&&x.label.includes('Rooted')));
 assert.ok(W.interactionOptions(g,'Aldric').some(x=>x.kind==='releaseTether'));
 const web=await play('clean-web','Rooted');
 assert.equal(web.type,'MECHANICS_COMMAND_ACK',web.data.reason);
 g=await read();
 assert.equal(S.has(g,'Rooted'),false);
 assert.ok(!W.interactionOptions(g,'Aldric').some(x=>x.kind==='removeStatus'&&x.label.includes('Rooted')));
 assert.ok(W.interactionOptions(g,'Aldric').some(x=>x.kind==='releaseTether'));
 const tether=await play('clean-tether','Restrained');
 assert.equal(tether.type,'MECHANICS_COMMAND_ACK',tether.data.reason);
 g=await read();
 assert.equal(S.has(g,'Restrained'),false);
 assert.equal(S.has(g,'Poisoned'),true);
 assert.ok(!W.interactionOptions(g,'Aldric').some(x=>x.kind==='releaseTether'));
 assert.equal(one(g).enemyState1074.constrictTargetId,undefined);
 assert.equal(g.heroRuntimeStates.Asha.actions,1);
 assert.deepEqual(g.heroRuntimeStates.Asha.discard.map(c=>c.uid),['clean-web','clean-tether']);
});

test('hostile Tribal Totem Attack uses the shared Hero Attack resolver and breaks concealment',{timeout:20000},async()=>{
 const {a,b}=await room('E016',{setup(g,en){g.lyra.conditions=['Hidden','Stealth'];g.lyra.stealth=true;W.state(g).pieces.push({id:'tribal-totem',kind:'TribalTotem',key:'0,0',hp:2,armor:0,destructible:true,hostile:true,sourceId:'E016',sourceUid:en.enemyUid1074,active:true})}});
 const ack=await a.rpc('MECHANICS_COMMAND','ENEMY_INTERACT_1074',{interaction:{id:'tribal-totem',kind:'attackPiece'}});assert.equal(ack.type,'MECHANICS_COMMAND_ACK',ack.data.reason);assert.ok(ack.data.result.damage>=2);
 for(const c of [a,b]){const g=(await c.canonical()).data.game;assert.equal(g.lyra.actions,2);assert.equal(S.isConcealed(g.lyra),false);assert.equal(W.state(g).pieces.length,0)}
});

test('EQ058 hostile Totem Attack pays and exhausts one exact copy through room rollback and rejoin',async()=>{
 const A=require('../public/enemy-hero-attack-v1074.js'),hero='Lyra',copyKey='EQ058:copy:lyra-totem-ballista';
 const {a,b,name}=await room('E019',{setup(g,en){
  g.equipped.Lyra.Weapon='EQ058';
  g.equippedInstances1061={Lyra:{Weapon:{id:'EQ058',kind:'equipment',key:'equipment:EQ058',qty:1,
   instanceId:'lyra-totem-ballista',attachment:{id:'CR183'}}}};
  g.lyra.conditions=['Hidden'];
  W.activationStart(g,en);W.activationEnd(g,en);
 }});
 const read=async client=>(await client.canonical()).data.game;
 const before=await read(b),[piece]=W.state(before).pieces,actions=before.lyra.actions;
 assert.deepEqual([piece.kind,piece.hp,piece.armor],['TribalTotem',5,0]);
 assert.equal(A.arcaneBallistaCopy(before,hero),copyKey);
 const op='ENEMY_INTERACT_1074',interaction={id:piece.id,kind:'attackPiece'},id='EQ058-TOTEM-PAID';
 const fire=(client,args)=>client.rpc('MECHANICS_COMMAND',op,{interaction,...args});
 assert.equal((await fire(b,{id:'EQ058-TOTEM-WRONG-TURN'})).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await fire(a,{id:'EQ058-TOTEM-WRONG-KIND',interaction:{...interaction,kind:'removePiece'}})).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await fire(a,{id:'EQ058-TOTEM-WRONG-SOURCE',sourceHash1074:'stale'})).type,'MECHANICS_COMMAND_REJECTED');
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await fire(a,{id})).data.reason,/Arcane Ballista object Attack could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 const rollback=await read(b);
 assert.equal(rollback.lyra.actions,actions);
 assert.equal(A.arcaneBallistaExhausted(rollback,hero),false);
 assert.equal(S.isConcealed(rollback.lyra),true);
 assert.deepEqual(W.state(rollback).pieces,W.state(before).pieces);

 const peerAt=b.messages.length,paid=await fire(a,{id});
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 assert.equal(paid.data.result.cost,1);
 assert.equal(paid.data.result.defeated,true);
 assert.equal((await fire(a,{id})).data.duplicate,true);
 const live=await b.wait(peerAt,m=>m.type==='COMBAT_STATE'&&m.data[A.arcaneBallistaField]?.[copyKey]);
 assert.equal(live.data[A.arcaneBallistaField][copyKey],true);
 const token=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const disconnected=once(a.ws,'close');a.ws.terminate();await disconnected;
 const owner=await connect(name,hero);
 await owner.wait(owner.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
 assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 for(const saved of [await read(owner),JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
  assert.deepEqual(saved[A.arcaneBallistaField],{[copyKey]:true});
  assert.equal(saved.lyra.actions,actions-1);
  assert.equal(S.isConcealed(saved.lyra),false);
  assert.deepEqual(W.state(saved).pieces,[]);
  assert.deepEqual(saved.xp,before.xp);
  assert.equal(saved.gold,before.gold);
  assert.equal(one(saved).hp,one(before).hp);
 }
});

test('server Hero activation boundaries expire sourced debuffs and buffs at their printed boundary',{timeout:20000},async()=>{
 const {a,b}=await room('E001',{setup(g){W.state(g).effects.push({type:'suppressDefense',targetId:'Lyra',ability:'E011.DirtyTricks',duration:'startNextHeroActivation',appliedHeroToken:'previous'},{type:'buff',targetId:'Lyra',ability:'test-armor',stat:'armor',amount:1,duration:'endNextHeroActivation',appliedHeroToken:'previous'})}});
 let g=(await a.canonical()).data.game;assert.ok(!W.state(g).effects.some(e=>e.type==='suppressDefense'));assert.ok(W.state(g).effects.some(e=>e.ability==='test-armor'));
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');g=(await b.canonical()).data.game;assert.ok(!W.state(g).effects.some(e=>e.ability==='test-armor'));
});

test('King immediate activation is a locked, source-checked server job with one committed result',{timeout:20000},async()=>{
 const {a,b}=await room('E032',{enemy:{hp:16,max:28}}),result=await hit(a,3);assert.equal(result.ack.type,'COMBAT_COMMAND_ACK',result.ack.data.reason);
 const at=a.send('ENEMY_ACTIVATION_REQUEST1074',{sourceHash1074:C.source.sha256}),job=(await a.wait(at,m=>m.type==='ENEMY_ACTIVATION_RESOLVE1074')).data;
 assert.equal(job.state.game.round,1);assert.equal(job.sourceHash1074,C.source.sha256);assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_REJECTED');
 // Real clients ask for every projection while the animation is in progress.
 for(const type of ['REQUEST_STATE','REQUEST_TURN_STATE','REQUEST_COMBAT_STATE','REQUEST_HERO_STATE','REQUEST_EXPLORATION_STATE','REQUEST_RESOURCE_STATE']){const at=b.send(type,{});await b.wait(at,m=>['ROOM_STATE','TURN_STATE','COMBAT_STATE','HERO_STATE','EXPLORATION_STATE','RESOURCE_STATE'].includes(m.type))}
 const invalidAt=a.send('ENEMY_ACTIVATION_RESULT1074',{token:job.token,beforeDigest:'wrong',sourceHash1074:C.source.sha256,state:job.state});assert.match((await a.wait(invalidAt,m=>m.type==='ENEMY_ACTIVATION_REJECTED1074')).data.reason,/server job/);
 const state=copy(job.state),g=state.game,en=W.find(g,job.enemyId).en;W.state(g).pending=W.state(g).pending.filter(e=>!(e.type==='immediateActivation'&&(e.targetUid||e.sourceUid)===job.enemyId));W.activationStart(g,en);W.activationEnd(g,en);
 const replyAt=a.send('ENEMY_ACTIVATION_RESULT1074',{token:job.token,beforeDigest:job.beforeDigest,sourceHash1074:C.source.sha256,state}),ack=await a.wait(replyAt,m=>m.type==='ENEMY_ACTIVATION_ACK1074'||m.type==='ENEMY_ACTIVATION_REJECTED1074');assert.equal(ack.type,'ENEMY_ACTIVATION_ACK1074',JSON.stringify({reason:ack.data.reason,changedFields:ack.data.changedFields}));
 const committed=(await b.canonical()).data.game;assert.equal(one(committed).enemyState1074.activationSerial,1);assert.equal(pendingActivation(committed),false);assert.ok(committed.enemyRules1074.activationJobs[job.token]);
 const replayAt=a.send('ENEMY_ACTIVATION_RESULT1074',{token:job.token,beforeDigest:job.beforeDigest,sourceHash1074:C.source.sha256,state});assert.equal((await a.wait(replayAt,m=>m.type==='ENEMY_ACTIVATION_ACK1074')).data.duplicate,true);assert.equal(one((await a.canonical()).data.game).enemyState1074.activationSerial,1);
});
function pendingActivation(g){return W.state(g).pending.some(e=>e.type==='immediateActivation')}

function forcedPacket(g,to='1,0'){
 const en=one(g),q=W.find(g,en),permit=W.A.forcedMoveAllowed(W.context(g,en,{forcedMove:{byHero:true}}));
 const event={kind:'forcedMove',enemyId:en.roomEnemyId3301,eventId:'FORCED-EVENT-'+(++eventSerial),attackerId:'Lyra',fromKey:q.key,toKey:to,beforeState:copy(en.enemyState1074||{}),allowed:!!permit.allowed};
 return {event,changes:permit.allowed?[{enemyId:en.roomEnemyId3301,toTileKey:to}]:[]};
}
test('room Caltrops reject foreign use, commit one physical copy, and resolve lethal forced entry once',{timeout:20000},async()=>{
 const {a,b}=await room('E001',{enemy:{hp:1,max:8,armor:99},setup(g){
  g.lyra.x=1;g.inventory.Lyra=[{key:'loot:LT021',id:'LT021',kind:'loot',qty:'2'}];g.lootDiscard=[];
 }});
 const use={itemKey:'loot:LT021'},before=(await a.canonical()).data;
 assert.equal((await b.rpc('MECHANICS_COMMAND','PLACE_CALTROPS_1061',use)).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await a.rpc('MECHANICS_COMMAND','PLACE_CALTROPS_1061',{itemKey:'missing'})).type,'MECHANICS_COMMAND_REJECTED');
 const placement=await a.rpc('MECHANICS_COMMAND','PLACE_CALTROPS_1061',use);
 assert.equal(placement.type,'MECHANICS_COMMAND_ACK',placement.data.reason);
 assert.equal((await a.rpc('MECHANICS_COMMAND','PLACE_CALTROPS_1061',{...use,id:placement.data.id})).data.duplicate,true);
 let g=(await b.canonical()).data.game;
 assert.equal(g.tiles['1,0'].caltrops,1);assert.equal(g.lyra.actions,2);assert.equal(g.inventory.Lyra[0].qty,1);assert.deepEqual(g.lootDiscard,['LT021']);
 assert.equal(one(g).hp,1);assert.equal(W.find(g,one(g)).key,'0,0');
 const {event}=forcedPacket(g),changes=[{enemyId:event.enemyId,toTileKey:'1,0',remove:true}],id='CALTROPS-FORCED-ENTRY';
 const bad=await a.rpc('COMBAT_COMMAND','',{changes:[{...changes[0],hpDelta:-4}],enemyEvents1074:[event]});
 assert.equal(bad.type,'COMBAT_COMMAND_REJECTED');
 const entry=await a.rpc('COMBAT_COMMAND','',{id,changes,enemyEvents1074:[event]});
 assert.equal(entry.type,'COMBAT_COMMAND_ACK',entry.data.reason);
 await patch(a,before);
 assert.equal((await a.rpc('COMBAT_COMMAND','',{id,changes,enemyEvents1074:[event]})).data.duplicate,true);
 g=(await b.canonical()).data.game;
 assert.equal(g.tiles['1,0'].caltrops,0);assert.equal(one(g),undefined);assert.deepEqual(g.lootDiscard,['LT021']);
});

test('Stonebound blocked movement spends its once-per-Round receipt without changing Location and the next legal push works',{timeout:20000},async()=>{
 const {a,b}=await room('E057'),old=copy((await a.canonical()).data);let packet=forcedPacket(old.game);assert.equal(packet.event.allowed,false);
 let ack=await a.rpc('COMBAT_COMMAND','',{changes:packet.changes,enemyEvents1074:[packet.event]});assert.equal(ack.type,'COMBAT_COMMAND_ACK',ack.data.reason);
 let g=(await b.canonical()).data.game;assert.equal(W.find(g,one(g)).key,'0,0');assert.ok(one(g).enemyState1074.receipts.Stonebound);
 await patch(a,old);g=(await a.canonical()).data.game;packet=forcedPacket(g);assert.equal(packet.event.allowed,true);
 ack=await a.rpc('COMBAT_COMMAND','',{changes:packet.changes,enemyEvents1074:[packet.event]});assert.equal(ack.type,'COMBAT_COMMAND_ACK',ack.data.reason);assert.equal(W.find((await b.canonical()).data.game,packet.event.enemyId).key,'1,0');
});
test('Immovable and allied Hold the Line cannot be bypassed by a raw toTile delta, a forged allow flag, or a blocked connection',{timeout:20000},async()=>{
 const {a}=await room('E123');let g=(await a.canonical()).data.game,packet=forcedPacket(g);assert.equal(packet.event.allowed,false);
 assert.equal((await a.rpc('COMBAT_COMMAND','',{changes:[{enemyId:packet.event.enemyId,toTileKey:'1,0'}]})).type,'COMBAT_COMMAND_REJECTED');
 assert.equal((await a.rpc('COMBAT_COMMAND','',{changes:[{enemyId:packet.event.enemyId,toTileKey:'1,0'}],enemyEvents1074:[{...packet.event,allowed:true}]})).type,'COMBAT_COMMAND_REJECTED');
 assert.equal((await a.rpc('COMBAT_COMMAND','',{changes:[],enemyEvents1074:[packet.event]})).type,'COMBAT_COMMAND_ACK');assert.equal(W.find((await a.canonical()).data.game,packet.event.enemyId).key,'0,0');
 const allies=await room('E001',{setup(g){const r=C.get('E018');g.tiles['0,0'].enemies.push({...copy(r),enemyId:'E018',enemyUid1074:'bodyguard',max:r.hp,conditions:[],enemyState1074:{}})}});
 g=(await allies.a.canonical()).data.game;packet=forcedPacket(g);assert.equal(packet.event.allowed,false);assert.equal((await allies.a.rpc('COMBAT_COMMAND','',{changes:[],enemyEvents1074:[packet.event]})).type,'COMBAT_COMMAND_ACK');
 const wall=await room('E001',{setup(g){g.tiles['1,0'].edges.W=0}});g=(await wall.a.canonical()).data.game;packet=forcedPacket(g);assert.equal((await wall.a.rpc('COMBAT_COMMAND','',{changes:packet.changes,enemyEvents1074:[packet.event]})).type,'COMBAT_COMMAND_REJECTED');assert.equal(W.find((await wall.a.canonical()).data.game,packet.event.enemyId).key,'0,0');
});

test('phase Enemy choice goes to the affected owner, validates options/cards, and hands off explicitly after disconnect',{timeout:20000},async()=>{
 const {a,b}=await room('E071',{setup(g){g.heroHand=[{uid:'OWNER-CARD',id:'A001',name:'Owner card'}]}});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');const jobAt=a.messages.length;assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');await a.wait(jobAt,m=>m.type==='ROUND_RESOLVE');
 const request={id:'OWNER-CHOICE-1',hero:'Aldric',ability:'E071.SporeBurst',prompt:'Discard 1 card or suffer 1 damage.',options:[{id:'discard',label:'Discard 1 card',requiresCard:true},{id:'damage',label:'Suffer 1 damage'}],hand:[{uid:'OWNER-CARD',id:'A001',name:'Owner card'}]};
 let at=b.send('ENEMY_CHOICE_REQUEST1074',request);assert.match((await b.wait(at,m=>m.type==='ENEMY_CHOICE_REJECTED1074')).data.reason,/current rules worker/);
 const ownerAt=b.messages.length;at=a.send('ENEMY_CHOICE_REQUEST1074',request);const offer=(await b.wait(ownerAt,m=>m.type==='ENEMY_CHOICE_OFFER1074')).data;assert.equal(offer.responderRole,'Aldric');assert.equal(offer.fallback,false);assert.ok(!a.messages.slice(at).some(m=>m.type==='ENEMY_CHOICE_OFFER1074'));
 at=a.send('ENEMY_CHOICE_RESPONSE1074',{id:request.id,optionId:'damage'});assert.equal((await a.wait(at,m=>m.type==='ENEMY_CHOICE_REJECTED1074')).type,'ENEMY_CHOICE_REJECTED1074');
 at=b.send('ENEMY_CHOICE_RESPONSE1074',{id:request.id,optionId:'discard',cardUid:'NOT-OFFERED'});assert.equal((await b.wait(at,m=>m.type==='ENEMY_CHOICE_REJECTED1074')).type,'ENEMY_CHOICE_REJECTED1074');
 const resultAt=a.messages.length;at=b.send('ENEMY_CHOICE_RESPONSE1074',{id:request.id,optionId:'discard',cardUid:'OWNER-CARD'});await b.wait(at,m=>m.type==='ENEMY_CHOICE_RESPONSE_ACK1074');const result=(await a.wait(resultAt,m=>m.type==='ENEMY_CHOICE_RESULT1074')).data;assert.equal(result.canonical,false);assert.equal(result.answeredBy,'Aldric');assert.equal(result.cardUid,'OWNER-CARD');
 const next={...request,id:'OWNER-CHOICE-2'};at=b.messages.length;a.send('ENEMY_CHOICE_REQUEST1074',next);await b.wait(at,m=>m.type==='ENEMY_CHOICE_OFFER1074');const fallbackAt=a.messages.length,closed=once(b.ws,'close');b.ws.terminate();await closed;const fallback=(await a.wait(fallbackAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===next.id)).data;assert.equal(fallback.fallback,true);assert.equal(fallback.hero,'Aldric');assert.equal(fallback.responderRole,'Lyra');assert.ok(!a.messages.slice(fallbackAt).some(m=>m.type==='ENEMY_CHOICE_RESULT1074'));
 at=a.send('ENEMY_CHOICE_RESPONSE1074',{id:next.id,optionId:'damage'});assert.equal((await a.wait(at,m=>m.type==='ENEMY_CHOICE_RESULT1074')).data.fallback,true);
});

test('Hero-phase Spore Burst choices use canonical source effects and the actual owner’s selected card exactly once',{timeout:20000},async()=>{
 const {a,b}=await room('E071',{setup(g){g.heroHand=[{uid:'CANON-CARD',id:'A001',name:'Chosen card'}]}}),hitResult=await hit(a,5);assert.equal(hitResult.ack.type,'COMBAT_COMMAND_ACK');assert.equal(hitResult.heroDelta,0);
 const before=copy((await a.canonical()).data),pending=W.state(before.game).pending.filter(e=>e.type==='choice');assert.equal(pending.length,2);
 const effect=pending.find(e=>e.targetId==='Aldric'),request={id:'CANON-CHOICE-1',sourceUid:effect.sourceUid,ability:effect.ability,targetId:effect.targetId,options:[{id:'forge',label:'Forged reward'}],hand:[]};
 const ownerAt=b.messages.length;a.send('ENEMY_CHOICE_REQUEST1074',request);const offer=(await b.wait(ownerAt,m=>m.type==='ENEMY_CHOICE_OFFER1074')).data;assert.equal(offer.canonical,true);assert.deepEqual(offer.options.map(o=>o.id),['discard','damage']);assert.equal(offer.hand[0].uid,'CANON-CARD');
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_REJECTED');
 const resultAt=a.messages.length;let at=b.send('ENEMY_CHOICE_RESPONSE1074',{id:request.id,optionId:'discard',cardUid:'CANON-CARD'});await b.wait(at,m=>m.type==='ENEMY_CHOICE_RESPONSE_ACK1074');assert.equal((await a.wait(resultAt,m=>m.type==='ENEMY_CHOICE_RESULT1074')).data.canonical,true);
 let g=(await a.canonical()).data.game;assert.equal(g.hp,12);assert.equal(g.heroHand.length,0);assert.equal(g.heroDiscard.filter(c=>c.uid==='CANON-CARD').length,1);assert.equal(W.state(g).pending.filter(e=>e.type==='choice').length,1);
 at=b.send('ENEMY_CHOICE_RESPONSE1074',{id:request.id,optionId:'discard',cardUid:'CANON-CARD'});assert.equal((await b.wait(at,m=>m.type==='ENEMY_CHOICE_RESPONSE_ACK1074')).data.duplicate,true);
 const own=W.state(g).pending.find(e=>e.type==='choice');at=a.send('ENEMY_CHOICE_REQUEST1074',{id:'CANON-CHOICE-2',sourceUid:own.sourceUid,ability:own.ability,targetId:'Lyra'});const ownOffer=(await a.wait(at,m=>m.type==='ENEMY_CHOICE_OFFER1074')).data;assert.deepEqual(ownOffer.options.map(o=>o.id),['damage']);at=a.send('ENEMY_CHOICE_RESPONSE1074',{id:'CANON-CHOICE-2',optionId:'damage'});await a.wait(at,m=>m.type==='ENEMY_CHOICE_RESULT1074');
 g=(await b.canonical()).data.game;assert.equal(g.lyra.hp,7);assert.equal(W.state(g).pending.filter(e=>e.type==='choice').length,0);
 await patch(a,before);g=(await b.canonical()).data.game;assert.equal(g.lyra.hp,7);assert.equal(g.heroHand.length,0);assert.equal(W.state(g).pending.filter(e=>e.type==='choice').length,0);assert.ok(g.enemyRules1074.choiceReceipts['CANON-CHOICE-1']);
});

test('damage and Hero receipt replay guards survive an actual room-server process restart',{timeout:20000},async()=>{
 const {a}=await room('E116'),hitResult=await hit(a,5),heroData={changes:[{hero:'Lyra',hpDelta:-1}],enemyDamageEvents1074:[{eventId:hitResult.eventId,hero:'Lyra',hpDelta:-1}]};
 const heroAck=await a.rpc('HERO_COMMAND','',heroData);assert.equal(heroAck.type,'HERO_COMMAND_ACK');const expected=(await a.canonical()).data.game,roomName=a.room;
 for(const client of clients)client.ws.terminate();const ended=once(processHandle,'exit');processHandle.kill('SIGTERM');await ended;await startServer();
 const resumed=await connect(roomName,'Lyra'),at=resumed.send('JOIN',{});await resumed.wait(at,m=>m.type==='ROOM_STATE');
 const combatReplay=await resumed.rpc('COMBAT_COMMAND','',{id:hitResult.ack.data.id,changes:hitResult.changes,enemyEvents1074:[hitResult.event]});assert.equal(combatReplay.data.duplicate,true);
 const heroReplay=await resumed.rpc('HERO_COMMAND','',{...heroData,id:heroAck.data.id});assert.equal(heroReplay.data.duplicate,true);
 const now=(await resumed.canonical()).data.game;assert.equal(now.lyra.hp,expected.lyra.hp);assert.equal(one(now).hp,one(expected).hp);assert.deepEqual(one(now).enemyState1074,one(expected).enemyState1074);
});

test('LT141 room applies co-located Chalice to paid and explicit free Rest with one durable recovery each',{timeout:20000},async()=>{
 const deck=require('../public/encounter-deck-rules-33624.js');
 const quietRoad=deck.catalog({}).find(card=>card.id==='EN030'),chalice={key:'loot:LT141',kind:'loot',id:'LT141',qty:1};
 assert.ok(quietRoad);
 const prepared=g=>{
  Object.assign(g.tiles['0,0'],{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor','Forest'],enemies:[]});
  g.lyra.hp=2;g.inventory.Aldric=[{...chalice}];g.encDeck=[structuredClone(quietRoad)];
 };
 const {a:lyra,b:aldric}=await room('E001',{setup:prepared});
 const rest={id:'rest-with-chalice'};
 const first=await lyra.rpc('MECHANICS_COMMAND','REST',rest);
 assert.equal(first.type,'MECHANICS_COMMAND_ACK',first.data.reason);
 assert.deepEqual(first.data.result,{heal:4,draw:0,cost:2,rations:false});
 assert.equal((await lyra.rpc('MECHANICS_COMMAND','REST',rest)).data.duplicate,true);
 const paid=(await aldric.canonical()).data.game;
 assert.equal(paid.lyra.hp,6);assert.equal(paid.lyra.actions,1);
 assert.deepEqual(paid.inventory.Aldric,[chalice]);
 assert.equal(JSON.parse(fs.readFileSync(path.join(dir,lyra.room+'.json'),'utf8')).state.game.lyra.hp,6);

 const {a:traveler,b:observer}=await room('E001',{setup:prepared});
 const draw=await traveler.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Search Card',origin:{x:0,y:0,hero:'Lyra'},fixedSeverity:3});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 assert.equal(draw.data.result.pending.card.id,'EN030');
 const resolve={id:'quiet-road-chalice-rest',encounterSerial33621:draw.data.result.pending.encounterSerial33621,encounterChoices1070:{rest:'Lyra'}};
 const result=await traveler.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve);
 assert.equal(result.type,'EXPLORATION_COMMAND_ACK',result.data.reason);
 assert.equal((await traveler.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve)).data.duplicate,true);
 const free=(await observer.canonical()).data.game;
 assert.equal(free.lyra.hp,6);assert.equal(free.lyra.actions,3);
 assert.deepEqual(free.inventory.Aldric,[chalice]);
 assert.equal(free.encDiscard.filter(card=>card.id==='EN030').length,1);
 assert.equal(JSON.parse(fs.readFileSync(path.join(dir,traveler.room+'.json'),'utf8')).state.game.lyra.hp,6);
});

test('LT141 room draws the one stocked Chalice at Roadside Shrine before the wearer Rests',{timeout:20000},async()=>{
 const {a:lyra,b:aldric}=await room('E001',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
  g.tiles['0,0']={id:'L059',name:'Roadside Shrine',terrain:'Meadow',type:'Shrine',traits:['Outdoor','Sacred'],
   edges:{E:1},visited:true,revealResolved:true,enc:false,enemies:[],searchCount:0,searchLimit:1};
  g.lyra.hp=2;g.lootDeck=['LT033','LT141'];
  g.searchDeck=[{id:'SD001',name:'Hidden Cache',category:'Discovery',elig:['Any'],text:'Draw 1 Loot card.'}];
 }});
 const search=await lyra.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD001'],free:false,source:'Search'});
 assert.equal(search.type,'EXPLORATION_COMMAND_ACK',search.data.reason);
 assert.equal(search.data.result.pending.card.id,'SD001');
 const claim={id:'roadside-shrine-chalice',canonicalHiddenCache1061:true};
 const award=await lyra.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',claim);
 assert.equal(award.type,'EXPLORATION_COMMAND_ACK',award.data.reason);
 assert.deepEqual(award.data.result.hiddenCacheReward,{kind:'loot',itemId:'LT141'});
 assert.equal((await lyra.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',claim)).data.duplicate,true);
 const acquired=(await aldric.canonical()).data.game,chalice={key:'loot:LT141',kind:'loot',id:'LT141',qty:1};
 assert.deepEqual(acquired.lootDeck,['LT033']);assert.deepEqual(acquired.inventory.Lyra,[chalice]);
 assert.equal(acquired.lyra.actions,2);assert.equal(acquired.tiles['0,0'].searchCount,1);
 const rest=await lyra.rpc('MECHANICS_COMMAND','REST');
 assert.equal(rest.type,'MECHANICS_COMMAND_ACK',rest.data.reason);
 assert.equal(rest.data.result.heal,4);
 const after=(await aldric.canonical()).data.game;
 assert.equal(after.lyra.hp,6);assert.equal(after.lyra.actions,0);assert.deepEqual(after.inventory.Lyra,[chalice]);
});

test('Priest’s Reliquary uses the acting carrier and printed Undead or Corrupted identity after Armor',()=>{
 const carry={id:'LT143',kind:'loot',key:'loot:LT143',qty:1};
 function hitPrinted(id,{wearer='Lyra',attack={},damage=2,morningstar=false}={}){
  const g=fixture(id,{enemy:{hp:8},setup(game){game.inventory[wearer]=[carry];if(morningstar)game.equipped.Lyra.Weapon='EQ024'}});
  const target=one(g),before=target.hp;
  const result=W.damageEnemy(g,target,damage,{attackerId:'Lyra',isAttack:true,...attack});
  assert.equal(target.hp,before-result.damage);
  return result;
 }
 for(const id of ['E041','E038','E080'])assert.equal(hitPrinted(id).incoming,3,id);
 assert.equal(hitPrinted('E041',{damage:0}).damage,1);
 assert.equal(hitPrinted('E004').incoming,2);
 assert.equal(hitPrinted('E041',{wearer:'Aldric'}).incoming,2);
 assert.equal(hitPrinted('E041',{attack:{isAttack:false}}).incoming,2);
 assert.equal(hitPrinted('E041',{attack:{attackerKind:'enemy'}}).incoming,2);
 assert.equal(hitPrinted('E041',{attack:{weaponAttack:true},morningstar:true}).incoming,5);
});

test('Priest’s Reliquary resolves one lethal canonical Attack and persists across authenticated replay',{timeout:15000},async()=>{
 const carry={id:'LT143',kind:'loot',key:'loot:LT143',qty:1};
 const {a:lyra,b:aldric,name}=await room('E041',{enemy:{hp:3},setup(g){g.inventory.Lyra=[carry]}});
 const credential=(await lyra.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const current=(await lyra.canonical()).data.game;
 const packet=damagePacket(current,2),payload={id:'RELIQUARY-ATTACK',changes:packet.changes,enemyEvents1074:[packet.event]};
 assert.equal(packet.event.afterDamage,3);
 assert.equal((await aldric.rpc('COMBAT_COMMAND','',payload)).type,'COMBAT_COMMAND_REJECTED');
 const paid=await lyra.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true});
 assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
 const ack=await lyra.rpc('COMBAT_COMMAND','',payload);
 assert.equal(ack.type,'COMBAT_COMMAND_ACK',ack.data.reason);
 const won=(await aldric.canonical()).data.game;
 assert.equal(one(won),undefined);
 assert.deepEqual(won.inventory.Lyra,[carry]);
 assert.equal(won.lootDiscard.includes('LT143'),false);
 assert.equal((await lyra.rpc('COMBAT_COMMAND','',payload)).data.duplicate,true);
 lyra.ws.terminate();aldric.ws.terminate();
 const ended=once(processHandle,'exit');processHandle.kill('SIGTERM');await ended;await startServer();
 const resumed=await connect(name,'Lyra');
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 assert.equal((await resumed.rpc('COMBAT_COMMAND','',payload)).data.duplicate,true);
 const fresh=(await resumed.canonical()).data.game;
 assert.equal(one(fresh),undefined);
 assert.deepEqual(fresh.inventory.Lyra,[carry]);
});

for(const [hero,id,name,cost,heroHpAfter] of [
 ['Kael','H009-018','Counter Strike',0,9],['Garruk','H012-018','Blood for Blood',1,7],['Lucien','H015-005','Riposte',1,9],
])test(`An invalid claimed Maul ${name} cannot be adopted as the Enemy phase result`,async()=>{
 const card={id,uid:'maul-counter-card',name,cost,speed:'Reaction'};
 const {a,b}=await room('E025',{owner:'Aldric',peer:hero,setup(g){
  g.partyHeroes=['Aldric',hero];g.activeHero='Aldric';
  g.campaign.currentQuest='Q003';
  g.heroRuntimeStates={[hero]:{hp:9,maxHp:9,x:0,y:0,actions:cost,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped[hero]={Weapon:'EQ023',Armor:null,Accessory:[]};g.inventory[hero]=[];
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const jobAt=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(jobAt,m=>m.type==='ROUND_RESOLVE')).data;
 const before=(await a.canonical()).data,enemy=one(before.game),sourceUid=enemy.roomEnemyId3301;
 const common={phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,sourceUid,targetId:hero};
 const hitId=`${W.phaseToken(before.game)}:${enemy.enemyUid1074}:1/1`,choiceId='MAUL-PHASE-COUNTER';
 const ownerAt=b.messages.length;
 a.send('ENEMY_CHOICE_REQUEST1074',{...common,id:choiceId,postDamageCounter1061:{stage:'offer',cardUid:card.uid,hitId,
  hit:{heroHpBefore:9,heroHpAfter,heroKey:'0,0',enemyKey:'0,0',attackResolved:true}}});
 assert.equal((await b.wait(ownerAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===choiceId)).data.hero,hero);
 const acceptedAt=a.messages.length;
 b.send('ENEMY_CHOICE_RESPONSE1074',{id:choiceId,optionId:'counter'});
 await a.wait(acceptedAt,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===choiceId);
 const strike={enemyId:sourceUid,enemyHpBefore:18,enemyHpAfter:15,incoming:3,afterDamage:3,
  beforeState:{},heroConditions:[],enemyConditions:[],maulWeapon1061:'another-copy',attack:{attackerId:hero,isAttack:true,weaponAttack:true,ranged:false,damageType:'Physical',eventId:'bad-maul-counter'}};
 const invalid=a.send('ENEMY_CHOICE_REQUEST1074',{...common,id:'BAD-MAUL-PHASE-RECEIPT',postDamageCounter1061:{stage:'settle',cardUid:card.uid,hitId,strike}});
 assert.match((await a.wait(invalid,m=>m.type==='ENEMY_CHOICE_REJECTED1074')).data.reason,/actual equipped Maul/);
 const state=copy(before),counterHero=state.game.heroRuntimeStates[hero];
 counterHero.discard.push(counterHero.hand.splice(0)[0]);
 Object.assign(state.game,{round:before.game.round+1,phase:'Hero Phase'});
 const forged=a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:job.round,state});
 assert.match((await a.wait(forged,m=>m.type==='ROUND_RESOLVE_REJECTED')).data.reason,/rejected Maul counterattack/);
 const unchanged=(await b.canonical()).data.game;
 assert.equal(unchanged.round,before.game.round);
 assert.equal(unchanged.heroRuntimeStates[hero].hand.find(row=>row.uid===card.uid)?.id,card.id);
 assert.equal(one(unchanged).hp,18);
});

test('Concussive Strike authorizes one first damage per Encounter, verifies Condition rolls, and persists on rejoin',{timeout:20000},async()=>{
 const {a,b}=await room('E109',{enemy:{encounterToken:'actual-zeal-encounter',conditions:['Sanctified']},setup(g,en){
  g.equipped.Lyra.Offhand='EQ022';
  g.tiles['0,0'].enemies.push({...copy(en),enemyId:'E001',name:'Later Raider',enemyUid1074:'later-raider',conditions:[]});
 }});
 const before=(await a.canonical()).data,first=one(before.game),other=before.game.tiles['0,0'].enemies[1];
 const result=damagePacket(before.game,2,{attackerKind:'hero'});
 const strike=(rolls,add=true)=>({
  id:'warhammer-first-strike',
  changes:[{enemyId:first.roomEnemyId3301,hpDelta:-2,...(add?{addConditions:['Staggered']}:{})}],
  enemyEvents1074:[{...result.event,afterDamage:2,attack:{...result.event.attack,...(rolls?{concussiveRolls1061:rolls}:{})}}]
 });
 for(const invalid of [strike(undefined,false),strike({zeal:5}),strike({zeal:3,sanctified:6}),strike({zeal:3,sanctified:1,forged:2})]){
  const refusal=await a.rpc('COMBAT_COMMAND','',invalid);
  assert.equal(refusal.type,'COMBAT_COMMAND_REJECTED');
  const fresh=(await b.canonical()).data.game;
  assert.equal(one(fresh).hp,first.hp);
  assert.equal(fresh[W.steelWarhammerField],undefined);
 }
 const command=strike({zeal:3,sanctified:1});
 const accepted=await a.rpc('COMBAT_COMMAND','',command);
 assert.equal(accepted.type,'COMBAT_COMMAND_ACK',accepted.data.reason);
 const state=(await b.canonical()).data;
 assert.equal(one(state.game).hp,first.hp-2);
 assert.equal(S.has(one(state.game),'Staggered'),true);
 const used=state.game[W.steelWarhammerField];
 assert.equal(Object.values(used.uses)[0].enemyId,first.roomEnemyId3301);
 assert.equal(Object.values(used.uses)[0].applied,true);
 assert.equal((await a.rpc('COMBAT_COMMAND','',command)).data.duplicate,true);

 const stale=copy(state);delete stale.game[W.steelWarhammerField];
 await patch(b,stale);
 const closed=once(a.ws,'close');a.ws.terminate();await closed;
 const rejoined=await connect(b.room,'Lyra');await rejoined.wait(rejoined.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 assert.deepEqual((await rejoined.canonical()).data.game[W.steelWarhammerField],used);
 await rejoined.rpc('TURN_COMMAND','CLAIM_TURN');
 const after=await rejoined.rpc('COMBAT_COMMAND','',{changes:[{enemyId:other.roomEnemyId3301,hpDelta:-1}],
  enemyEvents1074:[{enemyId:other.roomEnemyId3301,incoming:1,afterDamage:1,beforeState:{},
   attack:{eventId:'another-attack-after-hammer',attackerId:'Lyra',attackerKind:'hero',isAttack:true,melee:true,damageType:'Physical'}}]});
 assert.equal(after.type,'COMBAT_COMMAND_ACK',after.data.reason);
 const committed=(await b.canonical()).data.game;
 assert.equal(S.has(committed.tiles['0,0'].enemies.find(enemy=>enemy.roomEnemyId3301===other.roomEnemyId3301),'Staggered'),false);
 assert.deepEqual(committed[W.steelWarhammerField],used);
});

test('Concussive Strike consumes Ward on the canonical first damage without applying Staggered',{timeout:20000},async()=>{
 const {a,b}=await room('E001',{enemy:{conditions:['Ward']},setup(g){g.equipped.Lyra.Weapon='EQ022';}});
 const original=(await b.canonical()).data.game;
 const packet=damagePacket(original,1,{attackerKind:'hero'});
 const forged=await a.rpc('COMBAT_COMMAND','',{changes:[{...packet.changes[0],addConditions:['Staggered']}],enemyEvents1074:[packet.event]});
 assert.equal(forged.type,'COMBAT_COMMAND_REJECTED');
 assert.equal(S.has(one((await b.canonical()).data.game),'Ward'),true);
 const accepted=await a.rpc('COMBAT_COMMAND','',{changes:[{...packet.changes[0],removeConditions:['Ward']}],enemyEvents1074:[packet.event]});
 assert.equal(accepted.type,'COMBAT_COMMAND_ACK',accepted.data.reason);
 const state=(await b.canonical()).data.game;
 assert.equal(S.has(one(state),'Ward'),false);
 assert.equal(S.has(one(state),'Staggered'),false);
 assert.equal(Object.values(state[W.steelWarhammerField].uses)[0].applied,false);
});

test('Steel Battle Axe commits one target-specific Sundering use across replay, stale sync and rejoin',{timeout:20000},async()=>{
 const {a,b,name}=await room('E003',{enemy:{hp:16},setup(g,en){
  g.equipped.Lyra.Offhand='EQ015';
  g.tiles['0,0'].enemies.push({...copy(en),enemyUid1074:'second-spearman',name:'Other Spearman'});
 }});
 const original=(await a.canonical()).data,first=one(original.game),other=original.game.tiles['0,0'].enemies[1];
 const falseDamage=damagePacket(original.game,2,{attackerKind:'environment'});
 const environment=await a.rpc('COMBAT_COMMAND','',{changes:falseDamage.changes,enemyEvents1074:[falseDamage.event]});
 assert.equal(environment.type,'COMBAT_COMMAND_ACK',environment.data.reason);
 assert.equal(environment.data.combat[W.steelBattleAxeField],null);

 const start=(await a.canonical()).data.game,packet=damagePacket(start,2,{attackerKind:'hero'});
 const strike={id:'steel-battle-axe-first',changes:packet.changes,enemyEvents1074:[packet.event]};
 const beforePeer=b.messages.length;
 assert.equal((await b.rpc('COMBAT_COMMAND','',strike)).type,'COMBAT_COMMAND_REJECTED');
 const accepted=await a.rpc('COMBAT_COMMAND','',strike);
 assert.equal(accepted.type,'COMBAT_COMMAND_ACK',accepted.data.reason);
 const used=accepted.data.combat[W.steelBattleAxeField];
 assert.deepEqual(Object.values(used.uses),[{hero:'Lyra',enemyId:first.roomEnemyId3301,eventId:packet.eventId,applied:true}]);
 const savedGame=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.deepEqual(savedGame[W.steelBattleAxeField],used);
 assert.deepEqual((await b.wait(beforePeer,msg=>msg.type==='COMBAT_STATE'&&msg.data[W.steelBattleAxeField])).data[W.steelBattleAxeField],used);
 assert.equal((await a.rpc('COMBAT_COMMAND','',strike)).data.duplicate,true);

 const fake=copy(original);
 fake.game[W.steelBattleAxeField]={...used,uses:{forged:{enemyId:other.roomEnemyId3301,applied:true}}};
 fake.game.tiles['0,0'].enemies[1].eq015Sundered=true;
 await patch(b,fake);
 let state=(await b.canonical()).data.game;
 assert.deepEqual(state[W.steelBattleAxeField],used);
 assert.equal(state.tiles['0,0'].enemies[1].eq015Sundered,undefined);
 assert.equal(one(state).hp,first.hp-4);
 assert.equal(one(state).armor,first.armor);
 assert.equal(W.enemyArmor(state,one(state)),-1);
 assert.equal(W.enemyArmor(state,state.tiles['0,0'].enemies[1]),0);

 const closed=once(a.ws,'close');a.ws.terminate();await closed;
 const rejoined=await connect(name,'Lyra');await rejoined.wait(rejoined.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 assert.deepEqual((await rejoined.canonical()).data.game[W.steelBattleAxeField],used);
 await rejoined.rpc('TURN_COMMAND','CLAIM_TURN');
 const later=await rejoined.rpc('COMBAT_COMMAND','',{changes:[{enemyId:other.roomEnemyId3301,hpDelta:-1}],
  enemyEvents1074:[{enemyId:other.roomEnemyId3301,incoming:1,afterDamage:1,beforeState:{},
   attack:{eventId:'later-same-encounter-axe-hit',attackerId:'Lyra',attackerKind:'hero',isAttack:true,melee:true,damageType:'Physical'}}]});
 assert.equal(later.type,'COMBAT_COMMAND_ACK',later.data.reason);
 state=(await b.canonical()).data.game;
 assert.deepEqual(state[W.steelBattleAxeField],used);
 assert.equal(W.enemyArmor(state,state.tiles['0,0'].enemies[1]),0);
});

test('Bloodletter Axe settles the authored Bleeding rider on the authenticated direct damage owner and saves once',async()=>{
 const {a,b,name}=await room('E040',{enemy:{hp:12,conditions:['Guarded']},setup(g){g.equipped.Lyra.Weapon='EQ019';}});
 const damage=async()=>damagePacket((await a.canonical()).data.game,2,{attackerKind:'hero',isAttack:false,weaponAttack:false});
 const environment=damagePacket((await a.canonical()).data.game,2,{attackerKind:'environment',isAttack:false});
 assert.equal((await a.rpc('COMBAT_COMMAND','',{changes:environment.changes,enemyEvents1074:[environment.event]})).type,'COMBAT_COMMAND_ACK');
 const initial=one((await a.canonical()).data.game);
 assert.deepEqual(initial.conditions,['Guarded']);
 const packet=await damage();
 const command={id:'bloodletter-credited-hit',changes:packet.changes,enemyEvents1074:[packet.event]};
 assert.equal((await b.rpc('COMBAT_COMMAND','',command)).type,'COMBAT_COMMAND_REJECTED');

 const saved=path.join(dir,name+'.json'),blocked=saved+'.tmp';
 fs.mkdirSync(blocked);
 try{assert.match((await a.rpc('COMBAT_COMMAND','',command)).data.reason,/Bloodletter Axe damage could not be saved/)}
 finally{fs.rmdirSync(blocked)}
 assert.deepEqual(one((await b.canonical()).data.game),initial);
 const accepted=await a.rpc('COMBAT_COMMAND','',command);
 assert.equal(accepted.type,'COMBAT_COMMAND_ACK',accepted.data.reason);
 const state=(await b.canonical()).data.game;
 assert.equal(one(state).hp,initial.hp-2);
 assert.deepEqual(one(state).conditions,['Guarded','Bleeding']);
 assert.equal((await a.rpc('COMBAT_COMMAND','',command)).data.duplicate,true);
 const later=await damage();
 assert.equal((await a.rpc('COMBAT_COMMAND','',{changes:later.changes,enemyEvents1074:[later.event]})).type,'COMBAT_COMMAND_ACK');
 const persisted=JSON.parse(fs.readFileSync(saved,'utf8')).state.game;
 assert.equal(one(persisted).hp,initial.hp-4);
 assert.deepEqual(one(persisted).conditions,['Guarded','Bleeding']);

 const closed=once(a.ws,'close');a.ws.terminate();await closed;
 const rejoined=await connect(name,'Lyra');await rejoined.wait(rejoined.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 assert.deepEqual(one((await rejoined.canonical()).data.game),one(persisted));
});

test('Bloodletter Axe replays the exact protected Condition roll and rejects a resisted Bleeding claim',async()=>{
 const {a,b}=await room('E109',{enemy:{conditions:['Sanctified']},setup(g){g.equipped.Lyra.Weapon='EQ019';}});
 const initial=(await a.canonical()).data.game,enemy=one(initial);
 const packet=damagePacket(initial,1,{attackerKind:'hero'});
 const strike=(rolls,add=true)=>({changes:[{...packet.changes[0],...(add?{addConditions:['Bleeding']}:{})}],
  enemyEvents1074:[{...packet.event,attack:{...packet.event.attack,deepWoundsRolls1061:rolls}}]});
 for(const bad of [undefined,{zeal:3},{zeal:3,sanctified:6},{zeal:5,sanctified:2},{zeal:8}]){
  assert.equal((await a.rpc('COMBAT_COMMAND','',strike(bad))).type,'COMBAT_COMMAND_REJECTED');
  assert.deepEqual(one((await b.canonical()).data.game),enemy);
 }
 const resisted=await a.rpc('COMBAT_COMMAND','',strike({zeal:3,sanctified:6},false));
 assert.equal(resisted.type,'COMBAT_COMMAND_ACK',resisted.data.reason);
 assert.equal(one((await b.canonical()).data.game).hp,enemy.hp-1);
 assert.deepEqual(one((await b.canonical()).data.game).conditions,['Sanctified']);
 const next=damagePacket((await a.canonical()).data.game,1,{attackerKind:'hero',deepWoundsRolls1061:{sanctified:1}});
 const accepted=await a.rpc('COMBAT_COMMAND','',{changes:next.changes,enemyEvents1074:[next.event]});
 assert.equal(accepted.type,'COMBAT_COMMAND_ACK',accepted.data.reason);
 assert.deepEqual(one((await b.canonical()).data.game).conditions,['Sanctified','Bleeding']);
});

test('Steel Longsword Riposte replays an authenticated Enemy-phase block once and keeps its exact attacker and kill credit',{timeout:20000},async()=>{
 const {a,b,name}=await room('E001',{enemy:{hp:1},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
  g.equipped.Lyra.Weapon='EQ004';
  g.lyra.conditions=[{name:'Barrier',remaining:1}];
  g.lyraHand=[{id:'H002-001',name:'Quick Slash',uid:'unused-lyra-card',cost:1,speed:'Action'}];
 }});
 const field=W.steelLongswordRiposteField;
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const jobAt=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(jobAt,m=>m.type==='ROUND_RESOLVE')).data;
 const before=(await a.canonical()).data,game=copy(before.game),enemy=one(game);
 await W.activationStart(game,enemy);
 const hit={hitId:enemy.enemyState1074.activationToken+'/1',melee:true,enemyId:enemy.roomEnemyId3301,enemyKey:'0,0',
  enemyHpBefore:enemy.hp,beforeState:copy(enemy.enemyState1074),heroHpBefore:game.lyra.hp,heroHpAfter:game.lyra.hp,
  heroConditions:[],enemyConditions:[]};
 const request={phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,targetId:'Lyra',[field]:hit};
 const sendRiposte=(client,id,extra={})=>client.wait(client.send('ENEMY_CHOICE_REQUEST1074',{...request,id,...extra}),
  m=>m.data?.id===id&&['ENEMY_CHOICE_RESULT1074','ENEMY_CHOICE_REJECTED1074'].includes(m.type));
 assert.equal((await sendRiposte(b,'RIPOSTE-WRONG-WORKER')).type,'ENEMY_CHOICE_REJECTED1074');
 assert.match((await sendRiposte(a,'RIPOSTE-NOT-BLOCKED',{[field]:{...hit,heroHpAfter:game.lyra.hp-1}})).data.reason,/dealt no damage/);
 const approved=await sendRiposte(a,'RIPOSTE-ACTUAL-BLOCK');
 assert.equal(approved.type,'ENEMY_CHOICE_RESULT1074',approved.data.reason);
 const pick=approved.data.riposte;
 assert.equal(pick.enemyId,enemy.roomEnemyId3301);assert.equal(pick.hpAfter,0);
 assert.deepEqual((await sendRiposte(a,'RIPOSTE-RETRY')).data.riposte,pick);
 assert.equal((await sendRiposte(a,'RIPOSTE-DIFFERENT-HIT',{[field]:{...hit,hitId:hit.hitId.replace('/1','/2')}})).type,
  'ENEMY_CHOICE_REJECTED1074');

 const result=copy(before);
 Object.assign(result.game,{round:before.game.round+1,phase:'Hero Phase'});
 result.game.lyra.conditions=[];
 result.game.tiles['0,0'].enemies=[];
 result.game.heroKills3259={Lyra:1,Aldric:0};
 result.game[field]={...pick,enemyId:'false-attacker'};
 const finish={token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:job.round,state:result};
 const malformed=a.send('ROUND_RESOLVE_RESULT',finish);
 assert.match((await a.wait(malformed,m=>m.type==='ROUND_RESOLVE_REJECTED')).data.reason,/exactly the approved Steel Longsword/);
 result.game[field]=pick;
 const good=a.send('ROUND_RESOLVE_RESULT',finish);
 const reply=await a.wait(good,m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.equal(reply.type,'ROUND_RESOLVE_ACK',reply.data.reason);
 const persisted=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.deepEqual(persisted[field],pick);assert.equal(persisted.heroKills3259.Lyra,1);
 assert.equal(persisted.lyraHand[0].uid,'unused-lyra-card');
 assert.equal(persisted.lyra.hp,game.lyra.hp);
 const closed=once(a.ws,'close');a.ws.terminate();await closed;
 const rejoin=await connect(name,'Lyra');await rejoin.wait(rejoin.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 assert.deepEqual((await rejoin.canonical()).data.game[field],pick);
});

for(const lethal of [false,true])test(lethal?'Trophy Hunter settles the lethal Steel Longsword Riposte in the Goblin King’s immediate job':
 'Steel Longsword Riposte binds to the Goblin King’s exact immediate job and stays spent in the ordinary phase',{timeout:20000},async()=>{
 const kept={id:'H002-001',name:'Quick Slash',uid:'immediate-unused-lyra-card',cost:1,speed:'Action'};
 const {a,b,name}=await room('E032',{enemy:{hp:16,max:28},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
  g.equipped.Lyra.Weapon='EQ004';
  if(lethal)g.equipped.Lyra.Accessory=['EQ101'];
  g.gold=40;
  g.lyra.conditions=[{name:'Barrier',remaining:2}];g.lyraHand=[kept];
  g.tiles['0,0'].enemies.push({...copy(C.byId.E001),enemyId:'E001',enemyUid1074:'wrong-immediate-enemy',
   hp:6,max:6,conditions:[],enemyState1074:{}});
 }});
 const field=W.steelLongswordRiposteField;
 const trigger=await hit(a,lethal?15:3);
 assert.equal(trigger.ack.type,'COMBAT_COMMAND_ACK',trigger.ack.data.reason);
 const at=a.send('ENEMY_ACTIVATION_REQUEST1074',{sourceHash1074:C.source.sha256});
 const job=(await a.wait(at,m=>m.type==='ENEMY_ACTIVATION_RESOLVE1074')).data;
 const state=copy(job.state),initial=state.game,king=W.find(initial,job.enemyId,false).en;
 const witness=async(game,enemy)=>{
  await W.activationStart(game,enemy);
  return {hitId:enemy.enemyState1074.activationToken+'/1',melee:true,enemyId:enemy.roomEnemyId3301,enemyKey:'0,0',
   enemyHpBefore:enemy.hp,beforeState:copy(enemy.enemyState1074),heroHpBefore:game.lyra.hp,heroHpAfter:game.lyra.hp,
   heroConditions:[{name:'Barrier',remaining:1}],enemyConditions:copy(enemy.conditions)};
 };
 const original=await witness(initial,king);
 const request=(client,id,phaseTxnId,hit)=>client.wait(client.send('ENEMY_CHOICE_REQUEST1074',{
  id,phaseTxnId,sourceHash1074:C.source.sha256,targetId:'Lyra',[field]:hit,
 }),m=>m.data?.id===id&&['ENEMY_CHOICE_RESULT1074','ENEMY_CHOICE_REJECTED1074'].includes(m.type));
 assert.equal((await request(b,'IMMEDIATE-OTHER-WORKER',job.token,original)).type,'ENEMY_CHOICE_REJECTED1074');
 const wrongGame=copy(initial),other=W.find(wrongGame,'wrong-immediate-enemy',false).en;
 assert.match((await request(a,'IMMEDIATE-WRONG-ENEMY',job.token,await witness(wrongGame,other))).data.reason,/original attacker/);
 const accepted=await request(a,'IMMEDIATE-RIPOSTE',job.token,original),receipt=accepted.data.riposte;
 assert.equal(accepted.type,'ENEMY_CHOICE_RESULT1074',accepted.data.reason);
 assert.ok(receipt.damage>0);assert.equal(receipt.enemyId,king.roomEnemyId3301);
 assert.deepEqual((await request(a,'IMMEDIATE-RIPOSTE-REPLAY',job.token,original)).data.riposte,receipt);

 W.state(initial).pending=W.state(initial).pending.filter(e=>!(e.type==='immediateActivation'&&(e.targetUid||e.sourceUid)===job.enemyId));
 W.activationEnd(initial,king);
 king.hp=receipt.hpAfter;
 if(lethal){
  assert.equal(receipt.hpBefore,1);
  assert.equal(king.hp,0);
  initial.tiles['0,0'].enemies=initial.tiles['0,0'].enemies.filter(enemy=>enemy!==king);
  initial.heroKills3259={Lyra:1};
 }
 initial.lyra.conditions=original.heroConditions;
 const finish={token:job.token,beforeDigest:job.beforeDigest,sourceHash1074:C.source.sha256,state};
 const missingAt=a.send('ENEMY_ACTIVATION_RESULT1074',finish);
 assert.match((await a.wait(missingAt,m=>m.type==='ENEMY_ACTIVATION_REJECTED1074')).data.reason,/exactly the approved Steel Longsword/);
 initial[field]=receipt;
 const goodAt=a.send('ENEMY_ACTIVATION_RESULT1074',finish);
 const ack=await a.wait(goodAt,m=>['ENEMY_ACTIVATION_ACK1074','ENEMY_ACTIVATION_REJECTED1074'].includes(m.type));
 assert.equal(ack.type,'ENEMY_ACTIVATION_ACK1074',ack.data.reason);
 const committed=(await b.canonical()).data.game;
 assert.deepEqual(committed[field],receipt);
 assert.deepEqual(committed.lyraHand,[kept]);
 assert.equal(committed.lyra.actions,job.state.game.lyra.actions);
 const onDisk=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.deepEqual(onDisk[field],receipt);
 assert.equal(committed.gold,lethal?45:40);
 if(lethal){
  assert.equal(W.find(committed,receipt.enemyId,false),null);
  assert.deepEqual(Object.values(onDisk.trophyHunter1061.defeats),[{hero:'Lyra',enemyId:receipt.enemyId}]);
  const replayed=await a.wait(a.send('ENEMY_ACTIVATION_RESULT1074',finish),m=>m.type==='ENEMY_ACTIVATION_ACK1074');
  assert.equal(replayed.data.duplicate,true);
  assert.equal((await b.canonical()).data.game.gold,45);
 }else assert.equal(one(committed).hp,receipt.hpAfter);

 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const roundAt=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const roundJob=(await a.wait(roundAt,m=>m.type==='ROUND_RESOLVE')).data;
 const after=copy((await a.canonical()).data.game);
 const repeated=await request(a,'RIPOSTE-SECOND-USE-SAME-ROUND',roundJob.phaseTxnId,await witness(after,one(after)));
 assert.match(repeated.data.reason,/unused Riposte this round/);
 assert.deepEqual((await b.canonical()).data.game[field],receipt);
});

for(const [weapon,expectedCost] of [['EQ061',0],['EQ069',1]])test(`${weapon} Blink costs ${expectedCost} during an authenticated immediate Enemy Attack and survives rejoin`,async()=>{
 const Blink=require('../public/blink-1061.js'),hero=Blink.hero,token='blink-immediate-encounter';
 const card={id:Blink.cardId,uid:'king-blink',name:'Blink',cost:1,speed:'Reaction',traits:'Arcane; Teleportation; Spell'};
 const second={...card,uid:'held-second-blink'};
 const drawn={id:'H004-001',uid:'blink-drawn-bolt',name:'Arcane Bolt',cost:1,speed:'Action',traits:'Arcane; Spell'};
 const openingDraws=['H004-002','H004-006'].map(id=>({...drawn,id,uid:`blink-turn-start-${id}`}));
 const carried=['H004-012','H004-018','H004-019'].map(id=>({...drawn,id,uid:`blink-existing-${id}`}));
 const {a,b,name}=await room('E032',{owner:hero,peer:'Aldric',enemy:{hp:16,max:28,encounterToken:token},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
  g.partyHeroes=[hero,'Aldric'];g.activeHero=hero;g.activeEncounter320={id:'EN001',token};
  g.equipped[hero]={Weapon:weapon,Accessory:[]};g.inventory[hero]=[];
  g.tiles['1,0'].id='L068';g.tiles['1,0'].name='Scholar’s Row';g.tiles['1,0'].traits=['Arcane'];
  g.heroRuntimeStates={[hero]:{hp:7,maxHp:7,actions:0,x:0,y:0,conditions:[],deck:[...openingDraws,drawn],hand:[card,second,...carried],discard:[]}};
 }});
 if(!expectedCost)assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
 const paid=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'basic-attack-payment',combatPending33621:true});
 assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
 const strike=await hit(a,3,{attackerId:hero});
 assert.equal(strike.ack.type,'COMBAT_COMMAND_ACK',strike.ack.data.reason);
 const at=a.send('ENEMY_ACTIVATION_REQUEST1074',{sourceHash1074:C.source.sha256});
 const job=(await a.wait(at,m=>m.type==='ENEMY_ACTIVATION_RESOLVE1074')).data;
 const state=copy(job.state),game=state.game,enemy=W.find(game,job.enemyId,false).en;
 const hitId=`${W.phaseToken(game)}:${W.uid(game,enemy)}:1/1`,choiceId='KING-BLINK';
 const details={cardUid:card.uid,from:'0,0',enemyId:enemy.roomEnemyId3301,enemyKey:'0,0',hitId};
 const request=(id,blink1061)=>a.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:job.token,targetId:hero,
  sourceHash1074:C.source.sha256,sourceUid:details.enemyId,blink1061});
 const forged='WRONG-BLINK-ORIGIN';
 assert.equal((await a.wait(request(forged,{...details,from:'1,0'}),m=>m.data?.id===forged)).data.optionId,'decline');
 const offered=await a.wait(request(choiceId,details),m=>m.data?.id===choiceId);
 assert.equal(offered.type,'ENEMY_CHOICE_OFFER1074',JSON.stringify(offered.data));
 assert.equal(offered.data.fallback,false);
 assert.deepEqual(offered.data.options.map(option=>option.label),[
  `Blink to Scholar’s Row (${expectedCost} Action${expectedCost===1?'':'s'})`,'Decline Reaction']);
 const choose=(socket,optionId)=>socket.send('ENEMY_CHOICE_RESPONSE1074',{id:choiceId,optionId});
 assert.equal((await b.wait(choose(b,'1,0'),m=>m.data?.id===choiceId)).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await a.wait(choose(a,'2,0'),m=>m.data?.id===choiceId)).type,'ENEMY_CHOICE_REJECTED1074');
 const accepted=await a.wait(choose(a,'1,0'),m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===choiceId);
 const proof=accepted.data.blink1061;
 assert.equal(proof.cost,expectedCost);assert.equal(proof.endsAttack,true);
 assert.equal(proof.arcane,true,JSON.stringify(game.tiles['1,0']));
 assert.equal(proof.drawUid,drawn.uid,JSON.stringify(game.heroRuntimeStates[hero]));
 const repeat='KING-BLINK-SECOND';
 assert.equal((await a.wait(request(repeat,{...details,from:'1,0',cardUid:second.uid}),m=>m.data?.id===repeat)).data.optionId,'decline');
 const body=game.heroRuntimeStates[hero];
 const played=Blink.play(game,proof,{move(move){[body.x,body.y]=move.tileKey.split(',').map(Number);return true;},
  draw(){body.hand.push(body.deck.shift());}});
 assert.equal(played.tileKey,proof.tileKey);
 game[Blink.proofField]={[choiceId]:proof};
 W.state(game).pending=W.state(game).pending.filter(effect=>effect.id!==job.effect.id);
 W.activationStart(game,enemy);W.activationEnd(game,enemy);
 const finish={token:job.token,beforeDigest:job.beforeDigest,sourceHash1074:C.source.sha256,state};
 const commit=()=>a.wait(a.send('ENEMY_ACTIVATION_RESULT1074',finish),m=>['ENEMY_ACTIVATION_ACK1074','ENEMY_ACTIVATION_REJECTED1074'].includes(m.type));
 body.x=0;
 assert.match((await commit()).data.reason,/approved Blink destination/);
 body.x=1;
 const done=await commit();assert.equal(done.type,'ENEMY_ACTIVATION_ACK1074',done.data.reason);
 const reads=async socket=>{
  const current=(await socket.canonical()).data.game,body=current.heroRuntimeStates[hero];
  return {round:current.round,x:body.x,actions:body.actions,hp:body.hp,hand:body.hand.map(card=>card.uid),
   discard:body.discard.map(card=>card.uid),staff:body.apprenticeStaffUsedEncounter32611,
   wand:current.enemyRules1074.apprenticeWandCasts1061?.[hero]};
 };
 const expected={round:1,x:1,actions:expectedCost?1:0,hp:7,
  hand:[second.uid,...[...carried,...openingDraws,drawn].map(card=>card.uid)],discard:[card.uid],
  staff:expectedCost?undefined:token,wand:expectedCost?{cardId:card.id,cardUid:card.uid,round:1}:undefined};
 assert.deepEqual(await reads(b),expected);
 const credential=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(a.ws,'close');a.ws.terminate();await closed;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 assert.deepEqual(await reads(resumed),expected);
});

test('Apprentice’s Wand records an approved Arcane Barrier during an immediate Enemy Attack before the Hero can play another Spell',async()=>{
 const Barrier=require('../public/arcane-barrier-1061.js'),hero='Vaelis';
 const barrier={id:Barrier.cardId,uid:'wand-immediate-barrier',name:'Arcane Barrier',cost:1,speed:'Reaction',traits:'Arcane; Abjuration; Spell'};
 const bolt={id:'H004-001',uid:'wand-after-barrier',name:'Arcane Bolt',cost:1,speed:'Action',traits:'Arcane; Spell'};
 const {a,b,name}=await room('E032',{owner:hero,peer:'Aldric',enemy:{hp:16,max:28},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
  g.partyHeroes=[hero,'Aldric'];g.activeHero=hero;
  g.equipped[hero]={Weapon:'EQ069',Accessory:[]};g.inventory[hero]=[];
  g.heroRuntimeStates={[hero]:{hp:7,maxHp:7,actions:2,x:0,y:0,conditions:[],deck:[],hand:[barrier,bolt],discard:[]}};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'basic-attack-payment'})).type,'TURN_COMMAND_ACK');
 const strike=await hit(a,3,{attackerId:hero});
 assert.equal(strike.ack.type,'COMBAT_COMMAND_ACK',strike.ack.data.reason);
 const at=a.send('ENEMY_ACTIVATION_REQUEST1074',{sourceHash1074:C.source.sha256});
 const job=(await a.wait(at,m=>m.type==='ENEMY_ACTIVATION_RESOLVE1074')).data;
 const state=copy(job.state),game=state.game,enemy=W.find(game,job.enemyId,false).en;
 const choiceId='WAND-IMMEDIATE-BARRIER';
 const activationToken=`${W.phaseToken(game)}:${W.uid(game,enemy)}:1`,hitId=activationToken+'/1';
 const request=(id,witness)=>a.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:job.token,targetId:hero,
  sourceHash1074:C.source.sha256,arcaneBarrier1061:witness});
 const offered=await a.wait(request(choiceId,{stage:'offer',cardUid:barrier.uid,enemyId:enemy.roomEnemyId3301,enemyKey:'0,0',defender:hero,hitId}),
  m=>m.data?.id===choiceId);
 assert.equal(offered.type,'ENEMY_CHOICE_OFFER1074',JSON.stringify(offered.data));
 const choice=offered.data;
 assert.equal(choice.fallback,false);
 assert.equal(choice.options.find(option=>option.id==='barrier').label,'Play Arcane Barrier (1 Action)');
 const accepted=a.messages.length;a.send('ENEMY_CHOICE_RESPONSE1074',{id:choiceId,optionId:'barrier'});
 await a.wait(accepted,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===choiceId);
 assert.equal(Barrier.play(game,hero,barrier.uid).cardUid,barrier.uid);
 const settlementId='WAND-IMMEDIATE-SETTLEMENT',witness={stage:'settle',choiceId,hitId,resolved:true,enemyHp:null,heroHp:7};
 const proof=(await a.wait(request(settlementId,witness),m=>m.data?.id===settlementId)).data.arcaneBarrier1061;
 assert.equal(proof.cardUid,barrier.uid);
 game[Barrier.proofField]={[choiceId]:proof};
 W.state(game).pending=W.state(game).pending.filter(effect=>effect.id!==job.effect.id);
 W.activationStart(game,enemy);W.activationEnd(game,enemy);
 const finish={token:job.token,beforeDigest:job.beforeDigest,sourceHash1074:C.source.sha256,state};
 const done=await a.wait(a.send('ENEMY_ACTIVATION_RESULT1074',finish),m=>['ENEMY_ACTIVATION_ACK1074','ENEMY_ACTIVATION_REJECTED1074'].includes(m.type));
 assert.equal(done.type,'ENEMY_ACTIVATION_ACK1074',done.data.reason);
 const check=async socket=>{
  const game=(await socket.canonical()).data.game;
  return {round:game.round,actions:game.heroRuntimeStates[hero].actions,discard:game.heroRuntimeStates[hero].discard.map(card=>card.uid),
   receipt:game.enemyRules1074.apprenticeWandCasts1061?.[hero]};
 };
 const receipt={cardId:barrier.id,cardUid:barrier.uid,round:1};
 const after={round:1,actions:1,discard:[barrier.uid],receipt};
 assert.deepEqual(await check(b),after);
 const credential=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(a.ws,'close');a.ws.terminate();await ended;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 assert.deepEqual(await check(resumed),after);
 assert.equal((await resumed.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const spent=await resumed.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true});
 assert.equal(spent.type,'TURN_COMMAND_ACK',spent.data.reason);
 const current=(await resumed.wait(resumed.send('REQUEST_RESOURCE_STATE',{}),m=>m.type==='RESOURCE_STATE')).data;
 const resources=copy(current.resources),cards=resources.cards[hero];
 cards.discard.push(cards.hand.splice(cards.hand.findIndex(card=>card.uid===bolt.uid),1)[0]);
 const next=await resumed.rpc('RESOURCE_COMMAND','',{baseSeq:current.seq,resources,
  apprenticeQuickCast1061:{cardId:bolt.id,cardUid:bolt.uid,round:1}});
 assert.equal(next.type,'RESOURCE_COMMAND_ACK',next.data.reason);
 const complete=await check(b);
 assert.equal(complete.round,1);
 assert.deepEqual(complete.receipt,receipt);
 assert.deepEqual(complete.discard,[barrier.uid,bolt.uid]);
});

test('Steel Longsword Riposte authenticates Crack the Whip without treating the commanded Wolf as activated',{timeout:20000},async()=>{
 const {a,b}=await room('E007',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'}});
  g.equipped.Lyra.Weapon='EQ004';g.hero={x:2,y:0};
  g.tiles['0,0'].enemies.push({...copy(C.byId.E020),enemyId:'E020',enemyUid1074:'whipped-wolf',hp:1,max:6,conditions:[]});
 }});
 const field=W.steelLongswordRiposteField;
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const jobAt=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(jobAt,m=>m.type==='ROUND_RESOLVE')).data;
 const before=(await a.canonical()).data,state=copy(before),game=state.game;
 const master=one(game),wolf=W.find(game,'whipped-wolf',false).en;
 await W.activationStart(game,master);
 const context=W.context(game,master),plan=W.A.actionPlan(context,W.B.chooseTarget(context));
 const order=plan.effects.find(effect=>effect.ability==='E007.CrackTheWhip');
 assert.equal(order.type,'immediateAttack');
 assert.equal(order.attackerUid,'whipped-wolf');assert.equal(order.targetId,'Lyra');
 const hit={hitId:master.enemyState1074.activationToken+'/1',melee:true,enemyId:wolf.roomEnemyId3301,enemyKey:'0,0',
  enemyHpBefore:1,beforeState:copy(wolf.enemyState1074||{}),heroHpBefore:game.lyra.hp,heroHpAfter:game.lyra.hp,
  heroConditions:[],enemyConditions:[],command:{ability:order.ability,sourceId:master.roomEnemyId3301,sourceKey:'0,0',attackerFrom:'0,0'}};
 const request=(id,evidence)=>a.wait(a.send('ENEMY_CHOICE_REQUEST1074',{
  id,phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,targetId:'Lyra',[field]:evidence,
 }),m=>m.data?.id===id&&['ENEMY_CHOICE_RESULT1074','ENEMY_CHOICE_REJECTED1074'].includes(m.type));
 assert.match((await request('WRONG-COMMANDED-ATTACKER',{...hit,enemyId:master.roomEnemyId3301})).data.reason,/actually grants this melee Attack/);
 assert.match((await request('MOVE-ONLY-COMMAND',{...hit,command:{...hit.command,ability:'E007.ReleaseTheBeasts'}})).data.reason,/actually grants this melee Attack/);
 const issued=await request('ACTUAL-CRACK-THE-WHIP',hit);
 assert.equal(issued.type,'ENEMY_CHOICE_RESULT1074',issued.data.reason);
 const receipt=issued.data.riposte;
 assert.equal(receipt.enemyId,wolf.roomEnemyId3301);assert.equal(receipt.hpAfter,0);
 assert.deepEqual(receipt.command,{sourceId:master.roomEnemyId3301,ability:order.ability});
 assert.deepEqual((await request('SAME-COMMAND-RETRY',hit)).data.riposte,receipt);
 assert.equal(hit.beforeState.activationSerial??0,0);

 game.round++;game.phase='Hero Phase';game[field]=receipt;
 game.tiles['0,0'].enemies=[master];game.heroKills3259={Lyra:1,Aldric:0};
 const finish={token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:job.round,state};
 const ack=await a.wait(a.send('ROUND_RESOLVE_RESULT',finish),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.equal(ack.type,'ROUND_RESOLVE_ACK',ack.data.reason);
 const committed=(await b.canonical()).data.game;
 assert.deepEqual(committed[field],receipt);
 assert.equal(committed.heroKills3259.Lyra,1);assert.equal(one(committed).roomEnemyId3301,master.roomEnemyId3301);
});

test('Tideglass Storm Surge cancellation persists through an authenticated round, save rollback, and restart',{timeout:30000},async()=>{
 const {a,b,name}=await room('E104',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q051',activeEvent:'WE017',questStatus:{Q050:'Completed',Q051:'Available'},
   c56Quest:{id:'Q051',resolved:false,flags:{},objectives:{'L176#0':{loc:'L176',hp:1,max:2}}}});
  g.partyQuestItems=['LT179'];
  Object.assign(g.tiles['0,0'],{id:'L172',terrain:'Coast',name:"Smuggler’s Cut"});
  Object.assign(g.tiles['1,0'],{id:'L174',terrain:'Cave',name:'Tidecave Mouth'});
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const jobAt=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(jobAt,m=>m.type==='ROUND_RESOLVE')).data;
 const state=copy((await a.canonical()).data),g=state.game;
 g.phase='Enemy Phase';
 const source=one(g),plan=W.activationStart(g,source);
 assert.equal(plan.effects.find(e=>e.type==='piece')?.kind,'Flood');
 assert.equal(g.tiles['1,0'].c56Flood,undefined);
 assert.equal(W.state(g).pieces.length,0);
 const receipt=g.enemyRules1074.markerReceipts.routeAid;
 assert.deepEqual([receipt.item,receipt.kind,receipt.key,receipt.sourceId],['LT179','Flood','1,0','E104']);
 g.round++;g.phase='Hero Phase';
 const finish={token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:job.round,state};
 const save=path.join(dir,name+'.json'),original=fs.readFileSync(save);
 fs.unlinkSync(save);fs.mkdirSync(save);
 try{
  const at=a.send('ROUND_RESOLVE_RESULT',finish);
  const rejected=await a.wait(at,m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
  assert.equal(rejected.type,'ROUND_RESOLVE_REJECTED',rejected.data.reason);
  assert.match(rejected.data.reason,/Tideglass Chart could not be saved/);
  const unchanged=(await b.canonical()).data.game;
  assert.equal(unchanged.round,job.round);
  assert.equal(unchanged.enemyRules1074?.markerReceipts?.routeAid,undefined);
 }finally{
  fs.rmdirSync(save);fs.writeFileSync(save,original);
 }
 const at=a.send('ROUND_RESOLVE_RESULT',finish);
 const accepted=await a.wait(at,m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.equal(accepted.type,'ROUND_RESOLVE_ACK',accepted.data.reason);
 const saved=JSON.parse(fs.readFileSync(save,'utf8')).state.game;
 assert.deepEqual(saved.enemyRules1074.markerReceipts.routeAid,receipt);
 assert.equal(saved.tiles['1,0'].c56Flood,undefined);
 assert.deepEqual(saved.partyQuestItems,['LT179']);
 for(const peer of [a,b]){
  const now=(await peer.canonical()).data.game;
  assert.deepEqual(now.enemyRules1074.markerReceipts.routeAid,receipt);
  assert.equal(now.tiles['1,0'].c56Flood,undefined);
 }
 for(const c of [a,b])c.ws.terminate();
 const done=once(processHandle,'exit');processHandle.kill('SIGTERM');await done;
 await startServer();
 const resumed=await connect(name,'Lyra'),joinAt=resumed.send('JOIN',{});
 await resumed.wait(joinAt,m=>m.type==='ROOM_STATE');
 const persisted=(await resumed.canonical()).data.game;
 assert.deepEqual(persisted.enemyRules1074.markerReceipts.routeAid,receipt);
 assert.deepEqual(persisted.partyQuestItems,['LT179']);
 assert.equal(persisted.tiles['1,0'].c56Flood,undefined);
});


test('Arrows of the Dead creates canonical arrivals, spends the actual Ward once, and supports rollback and rejoin',async()=>{
 const EncounterDeck=require('../public/encounter-deck-rules-33624.js'),Ward=require('../public/arcane-ward-1061.js');
 const card={id:'H004-019',uid:'en040-ward-card',name:'Arcane Ward',cost:2,speed:'Action'};
 const {a,b,name}=await room('E041',{owner:'Vaelis',setup(g){
  g.partyHeroes=['Vaelis','Aldric'];g.activeHero='Vaelis';
  Object.assign(g.campaign,{currentQuest:'Q019',activeEvent:'WE007',questStatus:{Q019:'Available'}});
  Object.assign(g.tiles['0,0'],{id:'L080',name:'Ossuary',terrain:'Crypt',enc:true,visited:false,enemies:[]});
  g.heroRuntimeStates={Vaelis:{hp:4,maxHp:10,x:0,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
  g.equipped.Vaelis={Weapon:'EQ024',Accessory:[]};g.inventory.Vaelis=[];
  g.encDeck=[{...EncounterDeck.catalog(g).find(row=>row.id==='EN040'),fixedSeverity:5}];
  g.lootDeck=['LT002'];
 }});
 const ward=await a.rpc('MECHANICS_COMMAND','PLACE_ARCANE_WARD_1061',{cardUid:card.uid,tileKey:'0,0'});
 assert.equal(ward.type,'MECHANICS_COMMAND_ACK',ward.data.reason);
 const draw=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'First Visit',origin:{x:0,y:0,hero:'Vaelis'}});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 const drawn=draw.data.result.pending;
 assert.equal(drawn.card.id,'EN040');
 assert.equal(drawn.severity,5);
 const resolve=extra=>a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:drawn.encounterSerial33621,...extra});
 assert.equal((await b.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:drawn.encounterSerial33621})).type,'EXPLORATION_COMMAND_REJECTED');
 assert.match((await resolve({encounterSerial33621:drawn.encounterSerial33621+1})).data.reason,/current/);
 assert.match((await resolve({spawnedEnemies:[{tileKey:'0,0',enemy:{enemyId:'E044',hp:1}}]})).data.reason,/printed Arrows/);
 const saveFile=path.join(dir,name+'.json.tmp');
 fs.mkdirSync(saveFile);
 try{assert.match((await resolve({id:'EN040-ACTUAL-TRAVEL'})).data.reason,/could not be saved/)}finally{fs.rmdirSync(saveFile)}
 const rolledBack=(await a.canonical()).data,before=rolledBack.game;
 assert.equal(Ward.active(before).triggers,0);
 assert.deepEqual(before.tiles['0,0'].enemies,[]);
 assert.equal(rolledBack.explorationAuthority3305.pendingByHero.Vaelis.encounterSerial33621,drawn.encounterSerial33621);
 const ack=await resolve({id:'EN040-ACTUAL-TRAVEL'});
 assert.equal(ack.type,'EXPLORATION_COMMAND_ACK',ack.data.reason);
 const after=(await b.canonical()).data.game,arrivals=after.tiles['0,0'].enemies;
 assert.deepEqual(arrivals.map(enemy=>[W.enemyId(enemy),enemy.hp]),[['E041',7],['E041',9],['E040',12]]);
 assert.equal(new Set(arrivals.map(enemy=>enemy.roomEnemyId3301)).size,3);
 assert.equal(Ward.active(after).triggers,1);
 assert.equal(Ward.active(after).roundTriggered,1);
 assert.equal(after.heroRuntimeStates.Vaelis.hp,4);
 assert.deepEqual(after.lootDeck,['LT002']);
 assert.ok(!after.divineResolve1061?.length);
 assert.equal((await resolve({id:'EN040-ACTUAL-TRAVEL'})).data.duplicate,true);
 a.ws.terminate();
 const resumed=await connect(name,'Vaelis');
 await resumed.wait(resumed.send('JOIN',{}),message=>message.type==='ROOM_STATE');
 const recovered=(await resumed.canonical()).data.game;
 assert.deepEqual(recovered.tiles['0,0'].enemies,arrivals);
 assert.deepEqual(Ward.active(recovered),Ward.active(after));
});

test('Arrows of the Dead authorizes exactly one paid party voluntary movement and saves the receipt',async()=>{
 const E=require('../public/encounter-effects-v1070.js'),D=require('../public/encounter-deck-rules-33624.js');
 const {a,b:initial,name}=await room('E041',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q019',activeEvent:'WE007',questStatus:{Q019:'Available'}});
  Object.assign(g.tiles['0,0'],{id:'L080',name:'Ossuary',terrain:'Crypt',enemies:[]});
  g.hero.x=1;g.conditions=['Hasted'];
  g.encDeck=[{...D.catalog(g).find(row=>row.id==='EN040'),fixedSeverity:5}];
 }});
 const draw=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Search Card',origin:{x:0,y:0,hero:'Lyra'}});
 const pending=draw.data.result.pending;
 assert.equal(pending.card.id,'EN040');assert.equal(pending.severity,5);
 const resolve=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:pending.encounterSerial33621});
 assert.equal(resolve.type,'EXPLORATION_COMMAND_ACK',resolve.data.reason);
 let b=initial;
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const move=(p)=>b.rpc('HERO_COMMAND','',{changes:[{hero:'Aldric',to:{x:Number(p.toKey[0]),y:0}}],enemyMoves1074:[p]});
 const before=(await b.canonical()).data.game,quote=E.arrowsMove(before,'1,0','2,0');
 assert.equal(quote.cost,1);
 const forced={hero:'Aldric',fromKey:'1,0',toKey:'2,0',forced:true,surcharge:0,entryHpDelta:0};
 assert.equal((await move(forced)).type,'HERO_COMMAND_ACK');
 const still=(await a.canonical()).data.game;
 assert.equal(E.arrowsMove(still,'2,0','1,0').cost,1);
 const paid={hero:'Aldric',fromKey:'2,0',toKey:'1,0',forced:false,surcharge:1,entryHpDelta:0,ordinaryPaid1061:true,arrowsMove1061:quote};
 assert.match((await move(paid)).data.reason,/Pay the extra Action/);
 const pay=p=>b.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2,reason:'arrows-of-the-dead-move-payment',arrowsMovePayment1061:p});
 const payment={fromKey:paid.fromKey,toKey:paid.toKey,ordinary:true,quote};
 assert.equal((await pay({...payment,quote:{...quote,ids:['forged']}})).type,'TURN_COMMAND_REJECTED');
 const blocked=path.join(dir,name+'.json.tmp');fs.mkdirSync(blocked);
 try{assert.match((await pay(payment)).data.reason,/could not be saved/)}finally{fs.rmdirSync(blocked)}
 assert.equal((await a.canonical()).data.game.actions,before.actions);
 assert.equal((await pay(payment)).type,'TURN_COMMAND_ACK');
 b.ws.terminate();
 b=await connect(name,'Aldric');
 await b.wait(b.send('JOIN',{}),message=>message.type==='ADVENTURE_RESUME');
 const rejoined=(await b.canonical()).data.game;
 assert.equal(rejoined.actions,before.actions);
 if(rejoined.roomAuthority3300.turnHero!=='Aldric')assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const repaid=await pay(payment);assert.equal(repaid.type,'TURN_COMMAND_ACK',repaid.data.reason);
 fs.mkdirSync(blocked);
 try{assert.match((await move(paid)).data.reason,/could not be saved/)}finally{fs.rmdirSync(blocked)}
 const rolledBack=(await a.canonical()).data.game;
 assert.equal(rolledBack.actions,before.actions);assert.equal(rolledBack.hero.x,2);
 assert.equal(E.arrowsMove(rolledBack,'2,0','1,0').cost,1);
 assert.equal((await pay(payment)).type,'TURN_COMMAND_ACK');
 const moved=await move(paid);
 assert.equal(moved.type,'HERO_COMMAND_ACK',moved.data.reason);
 const peer=(await a.canonical()).data.game;
 assert.equal(peer.hero.x,1);assert.equal(peer.actions,before.actions-2);
 assert.deepEqual(E.arrowsMoveState(peer),{[quote.ids[0]]:{hero:'Aldric',round:1}});
 assert.match((await move(paid)).data.reason,/current Hero movement/);
 assert.equal((await b.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
 const later=await move({...forced,forced:false,ordinaryPaid1061:true});
 assert.equal(later.type,'HERO_COMMAND_ACK',later.data.reason);
 const file=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.equal(file.hero.x,2);assert.equal(file.actions,1);
 assert.deepEqual(E.arrowsMoveState(file),E.arrowsMoveState(peer));
});

test('EN040 Evasive Maneuver authenticates Lyra’s voluntary Reaction and commits only the approved charge',async()=>{
 const E=require('../public/encounter-effects-v1070.js'),D=require('../public/encounter-deck-rules-33624.js');
 const physical={id:'H002-007',uid:'room-arrows-evasive',name:'Evasive Maneuver',cost:1,speed:'Reaction'};
 const {a,b,name}=await room('E041',{owner:'Aldric',peer:'Lyra',setup(g){
  Object.assign(g.campaign,{currentQuest:'Q019',activeEvent:'WE007',questStatus:{Q019:'Available'}});
  Object.assign(g.tiles['0,0'],{id:'L079',name:'Forgotten Crypt',terrain:'Crypt',enemies:[]});
  const card=D.catalog(g).find(row=>row.id==='EN040');
  const pending={card,hero:'Lyra',origin:{x:0,y:0},severity:5,encounterSerial33621:1};
  const outcome=E.resolve(g,pending,{}, {room:true,makeEnemy:id=>({...C.get(id),enemyId:id,max:C.get(id).hp,conditions:[]})});
  assert.equal(outcome.error,undefined);
  Object.assign(g,outcome.game);g.lyra.x=2;g.hero.x=4;g.lyraHand=[physical];g.lyraDeck=[];g.lyraDiscard=[];
  Object.assign(g.tiles['2,0'],{id:'L082',name:'Buried Plaza',edges:{W:1,E:1}});
  g.tiles['3,0']={id:'L084',name:'Sealed Archive',edges:{W:1,E:1},revealed:true,visited:true,enemies:[]};
  g.tiles['4,0']={id:'L085',name:'Ancient Throneway',edges:{W:1},revealed:true,visited:true,enemies:[]};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const start=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(start,event=>event.type==='ROUND_RESOLVE')).data;
 const prior=(await a.canonical()).data,source=W.find(prior.game,one(prior.game));
 const activation=`${W.phaseToken(prior.game)}:${source.uid}:${Number(source.en.enemyState1074?.activationSerial||0)+1}`;
 const common={phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,targetId:'Lyra',sourceUid:source.en.roomEnemyId3301,cardUid:physical.uid};
 const attack={activation,hitId:activation+'/1',from:'2,0',enemyKey:'0,0',actions:3};
 const choice=(socket,id,proof)=>socket.send('ENEMY_CHOICE_REQUEST1074',{...common,id,lyraStage:'evasive',evasiveProof:proof});
 assert.equal((await b.wait(choice(b,'EVASIVE-FOREIGN',attack),m=>m.data?.id==='EVASIVE-FOREIGN')).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await a.wait(choice(a,'EVASIVE-NOT-ACTUAL-ATTACK',{...attack,enemyKey:'4,0'}),m=>m.data?.id==='EVASIVE-NOT-ACTUAL-ATTACK')).data.optionId,'decline');
 const owned=b.messages.length,requested=choice(a,'EVASIVE-OWNED-MOVE',attack);
 const offered=await b.wait(owned,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id==='EVASIVE-OWNED-MOVE');
 assert.equal(offered.data.ability,'H002-007.Evasive');
 assert.equal(offered.data.responderRole,'Lyra');
 assert.ok(offered.data.options.some(row=>row.id==='move:3,0'&&row.label.endsWith('(2 Actions)')));
 assert.equal((await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',{id:offered.data.id,optionId:'move:3,0'}),m=>m.type==='ENEMY_CHOICE_REJECTED1074')).data.id,offered.data.id);
 b.send('ENEMY_CHOICE_RESPONSE1074',{id:offered.data.id,optionId:'move:3,0'});
 const approved=(await a.wait(requested,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===offered.data.id)).data.evasiveOption;
 assert.equal(approved.cost,2);
 const state=copy(prior),used=E.applyArrowsEvasive(state.game,physical.uid,approved);
 assert.deepEqual(used,{beforeActions:3,afterActions:1,to:'3,0'});
 state.game.lyraTimingReceipts1061={[offered.data.id]:{cardUid:physical.uid,optionId:'move:3,0',discardUid:null}};
 Object.assign(state.game,{phase:'Hero Phase',round:2});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/Evasive Maneuver must pay/);
 const settle=(id,result)=>a.wait(a.send('ENEMY_CHOICE_REQUEST1074',{...common,id,lyraStage:'settle-evasive',priorId:offered.data.id,evasiveResult:result}),m=>m.data?.id===id);
 assert.equal((await settle('EVASIVE-FORGED-COST',{...used,afterActions:2})).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await settle('EVASIVE-REAL-COST',used)).data.evasiveSettled,true);
 assert.equal((await settle('EVASIVE-SAME-COST-REPLAY',used)).data.evasiveSettled,true);
 const blocked=path.join(dir,name+'.json.tmp');fs.mkdirSync(blocked);
 try{assert.match((await commit()).data.reason,/could not be saved/)}finally{fs.rmdirSync(blocked)}
 const rolledBack=(await a.canonical()).data.game;
 assert.equal(rolledBack.lyra.x,2);assert.deepEqual(Object.values(E.arrowsMoveState(rolledBack)),[null]);
 const accepted=await commit();assert.equal(accepted.type,'ROUND_RESOLVE_ACK',accepted.data.reason);
 const disk=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.equal(disk.lyra.x,3);assert.deepEqual(disk.lyraDiscard,[physical]);
 assert.deepEqual(Object.values(E.arrowsMoveState(disk)),[{hero:'Lyra',round:1}]);
});

for(const weapon of ['EQ007','EQ019','EQ115'])test(`Paid Arcane Missile with ${weapon} verifies the ordered, distinct second target`,async()=>{
 const vampiric=weapon==='EQ007',bloodletter=weapon==='EQ019',sunhammer=weapon==='EQ115';
 const damage=sunhammer?2:1,secondHp=bloodletter?3:damage;
 const name='ARCMISSILEPROOF'+weapon,uid='actual-arcane-missile';
 const game=fixture('E031',{enemy:{hp:18},setup(g,enemy){
  g.partyHeroes=['Vaelis','Lyra'];g.activeHero='Vaelis';
  g.heroRuntimeStates={Vaelis:{x:0,y:0,hp:5,maxHp:10,actions:3,conditions:[],hand:[{id:'H004-002',name:'Arcane Missile',uid,cost:1,speed:'Action',traits:'Arcane; Spell',category:'Attack'}],discard:[],deck:[]}};
  g.equipped.Vaelis={Weapon:weapon,Accessory:[]};g.levels.Vaelis=1;g.xp.Vaelis=0;g.inventory.Vaelis=[];
  Object.assign(g.tiles['0,0'],{id:'L068',traits:['City','Academic','Arcane'],enemies:[]});
  if(sunhammer)g.tiles['0,0'].consecratedUntilRound=1;
  const second=C.get('E002');
  g.tiles['1,0'].enemies=[enemy,{...copy(second),enemyId:'E002',enemyUid1074:'missile-secondary',hp:secondHp,
   conditions:sunhammer?['Guarded']:[],enemyState1074:{}}];
  g.tiles['2,0'].enemies=[{...copy(second),enemyId:'E002',enemyUid1074:'missile-distant',hp:1,conditions:[],enemyState1074:{}}];
  g.campaign.currentQuest='Q013';g.campaign.activeEvent='WE005';
  g.adventureStarted32723=true;
  g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Vaelis',started:{Vaelis:true,Lyra:false},
   actions:{Vaelis:3,Lyra:3},startSeqByHero:{Vaelis:1,Lyra:0},passed:{Vaelis:false,Lyra:false},activationSeq:1,seq:4};
 }});
 fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify({room:name,state:{game,adventureStarted32723:true}}));
 const owner=await connect(name,'Vaelis'),peer=await connect(name,'Lyra');
 for(const player of [owner,peer])await player.wait(player.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const initial=(await owner.canonical()).data.game;
 const [primary,second]=initial.tiles['1,0'].enemies,distant=initial.tiles['2,0'].enemies[0];
 const events=[{enemyId:primary.roomEnemyId3301,incoming:8,afterDamage:0,beforeState:{...primary.enemyState1074},
  attack:{attackerId:'Vaelis',attackerKind:'hero',eventId:'missile-primary',isAttack:true,weaponAttack:false,ranged:true,damageType:'Physical',equipmentCard1061:'H004-002',arcaneMissileCardUid1061:uid}},
  {enemyId:second.roomEnemyId3301,incoming:1,afterDamage:damage,beforeState:{...second.enemyState1074},attack:{attackerId:'Vaelis',attackerKind:'hero',eventId:'missile-follow',
   isAttack:false,weaponAttack:false,ranged:true,damageType:'Physical',arcaneMissileSecond1061:true}}];
 const claim={cardUid:uid,primaryEventId:'missile-primary',secondaryEventId:'missile-follow'};
 const payload={weaponAttack33621:{arcaneMissile1061:claim},enemyEvents1074:events,changes:[{enemyId:second.roomEnemyId3301,hpDelta:-damage,...(bloodletter?{}:{remove:true})}]};
 const rpc=(player,id,changes={})=>player.rpc('COMBAT_COMMAND','',{id,...payload,...changes});
 assert.equal((await rpc(peer,'wrong-missile-owner')).type,'COMBAT_COMMAND_REJECTED');
 assert.equal((await rpc(owner,'reverse-missile',{enemyEvents1074:[...events].reverse()})).type,'COMBAT_COMMAND_REJECTED');
 assert.equal((await rpc(owner,'same-missile',{enemyEvents1074:[events[0],{...events[1],enemyId:primary.roomEnemyId3301}]})).type,'COMBAT_COMMAND_REJECTED');
 assert.match((await rpc(owner,'distant-missile',{enemyEvents1074:[events[0],{...events[1],enemyId:distant.roomEnemyId3301}]})).data.reason,/open connection/);
 const blockedFile=path.join(dir,name+'.json.tmp');
 fs.mkdirSync(blockedFile);
 try{assert.match((await rpc(owner,'actual-missile')).data.reason,sunhammer?/Sunhammer damage could not be saved/:/Arcane Missile could not be saved/)}
 finally{fs.rmdirSync(blockedFile)}
 const rolledBack=(await peer.canonical()).data.game,retained=rolledBack.heroRuntimeStates.Vaelis;
 assert.equal(retained.hp,5);assert.equal(retained.actions,3);assert.equal(retained.discard.length,0);
 assert.equal(retained.hand.some(row=>row.uid===uid),true);
 assert.equal(rolledBack.tiles['1,0'].enemies[1].hp,secondHp);assert.equal(W.buffs(rolledBack,'Vaelis','attack'),0);
 const accepted=await rpc(owner,'actual-missile');
 assert.equal(accepted.type,'COMBAT_COMMAND_ACK',accepted.data.reason);
 assert.deepEqual(accepted.data.arcaneMissile1061,{...claim,secondaryEnemyId:second.roomEnemyId3301,damage,killed:!bloodletter});
 const after=(await peer.canonical()).data.game,body=after.heroRuntimeStates.Vaelis;
 assert.equal(body.hp,vampiric?6:5);assert.equal(body.actions,2);assert.equal(body.hand.filter(row=>row.uid===uid).length,0);
 assert.equal(body.discard.filter(row=>row.uid===uid).length,1);assert.equal(after.heroKills3259?.Vaelis||0,bloodletter?0:1);
 assert.equal(body.playedSpellRound,1);assert.equal(after.enemyRules1074.runicSpellweaver1061.cardUid,uid);
 assert.equal(W.buffs(after,'Vaelis','attack'),vampiric?1:0);
 assert.equal(typeof after.enemyRules1074.receipts.lifeDrain1061?.Vaelis,vampiric?'string':'undefined');
 if(sunhammer)assert.deepEqual(after.enemyRules1074.receipts.radiantImpact1061.Vaelis,{round:1,eventId:'missile-follow'});
 assert.equal(after.tiles['1,0'].enemies.length,bloodletter?2:1);
 assert.equal(after.tiles['1,0'].enemies[0].hp,18);
 assert.deepEqual(after.tiles['1,0'].enemies[0].conditions,[]);
 if(bloodletter){
  const wounded=after.tiles['1,0'].enemies[1];
  assert.equal(wounded.hp,secondHp-1);
  assert.deepEqual(wounded.conditions,['Bleeding']);
  assert.equal(wounded.statusDurations33628.Bleeding.duration,'Until removed.');
 }
 assert.equal(after.tiles['2,0'].enemies[0].hp,1);
 assert.equal((await rpc(owner,'actual-missile')).data.duplicate,true);
 const saved=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.equal(saved.heroRuntimeStates.Vaelis.hp,vampiric?6:5);
 assert.equal(saved.heroKills3259?.Vaelis||0,bloodletter?0:1);
 if(bloodletter)assert.deepEqual(saved.tiles['1,0'].enemies[1].conditions,['Bleeding']);
});

test('EN040 Sidestep commits Lucien’s authenticated voluntary Move with the two-Action charge',async()=>{
 const E=require('../public/encounter-effects-v1070.js'),D=require('../public/encounter-deck-rules-33624.js');
 const physical={id:'H015-014',uid:'room-arrows-sidestep',name:'Sidestep',cost:1,speed:'Reaction'};
 const {a,b,name}=await room('E041',{owner:'Aldric',peer:'Lucien',setup(g){
  Object.assign(g.campaign,{currentQuest:'Q019',activeEvent:'WE007',questStatus:{Q019:'Available'}});
  Object.assign(g.tiles['0,0'],{id:'L079',name:'Forgotten Crypt',terrain:'Crypt',enemies:[]});
  g.partyHeroes=['Aldric','Lucien'];g.activeHero='Aldric';g.xp.Lucien=0;g.levels.Lucien=1;
  g.equipped.Lucien={Accessory:[]};g.inventory.Lucien=[];
  g.heroRuntimeStates={Lucien:{x:0,y:0,hp:10,maxHp:10,actions:0,conditions:[],hand:[physical],deck:[],discard:[]}};
  const card=D.catalog(g).find(row=>row.id==='EN040');
  const pending={card,hero:'Lucien',origin:{x:0,y:0},severity:5,encounterSerial33621:1};
  const outcome=E.resolve(g,pending,{}, {room:true,makeEnemy:id=>({...C.get(id),enemyId:id,max:C.get(id).hp,conditions:[]})});
  assert.equal(outcome.error,undefined);
  Object.assign(g,outcome.game);g.heroRuntimeStates.Lucien.x=2;g.hero.x=4;
  Object.assign(g.tiles['2,0'],{id:'L082',name:'Buried Plaza',edges:{W:1,E:1}});
  g.tiles['3,0']={id:'L084',name:'Sealed Archive',edges:{W:1,E:1},revealed:true,visited:true,enemies:[]};
  g.tiles['4,0']={id:'L085',name:'Ancient Throneway',edges:{W:1},revealed:true,visited:true,enemies:[]};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const start=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(start,event=>event.type==='ROUND_RESOLVE')).data;
 const prior=(await a.canonical()).data,source=W.find(prior.game,one(prior.game));
 const activation=`${W.phaseToken(prior.game)}:${source.uid}:${Number(source.en.enemyState1074?.activationSerial||0)+1}`;
 const common={phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,targetId:'Lucien',sourceUid:source.en.roomEnemyId3301,cardUid:physical.uid};
 const witness={activation,hitId:activation+'/1',from:'2,0',enemyKey:'0,0',actions:3};
 const request=(socket,id,sidestepProof)=>socket.send('ENEMY_CHOICE_REQUEST1074',{...common,id,sidestepStage:'offer',sidestepProof});
 const foreign=await b.wait(request(b,'SIDESTEP-FOREIGN',witness),message=>message.data?.id==='SIDESTEP-FOREIGN');
 assert.equal(foreign.type,'ENEMY_CHOICE_REJECTED1074');
 const invalid=await a.wait(request(a,'SIDESTEP-WRONG-TARGET',{...witness,enemyKey:'4,0'}),message=>message.data?.id==='SIDESTEP-WRONG-TARGET');
 assert.equal(invalid.data.optionId,'decline');
 const at=b.messages.length,sent=request(a,'SIDESTEP-REAL-DECLARED-ATTACK',witness);
 const offer=await b.wait(at,message=>message.type==='ENEMY_CHOICE_OFFER1074'&&message.data.id==='SIDESTEP-REAL-DECLARED-ATTACK');
 assert.equal(offer.data.ability,'H015-014.Sidestep');
 assert.equal(offer.data.responderRole,'Lucien');
 assert.ok(offer.data.options.some(option=>option.id==='move:3,0'&&option.label.endsWith('(2 Actions)')));
 const selection={id:offer.data.id,optionId:'move:3,0'};
 assert.equal((await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',selection),message=>message.type==='ENEMY_CHOICE_REJECTED1074')).data.id,offer.data.id);
 b.send('ENEMY_CHOICE_RESPONSE1074',selection);
 const approved=(await a.wait(sent,message=>message.type==='ENEMY_CHOICE_RESULT1074'&&message.data.id===offer.data.id)).data.sidestepOption;
 assert.equal(approved.cost,2);
 const state=copy(prior),used=E.applyArrowsReaction(state.game,'Lucien',physical.uid,approved);
 assert.deepEqual(used,{beforeActions:3,afterActions:1,to:'3,0'});
 state.game.sidestepReceipts1061={[offer.data.id]:{cardUid:physical.uid,optionId:selection.optionId,discardUid:null}};
 Object.assign(state.game,{phase:'Hero Phase',round:2});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:job.round,state}),
  message=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(message.type));
 assert.match((await commit()).data.reason,/Sidestep must pay/);
 const settle=(id,sidestepResult)=>a.wait(a.send('ENEMY_CHOICE_REQUEST1074',{...common,id,sidestepStage:'settle',priorId:offer.data.id,sidestepResult}),
  message=>message.data?.id===id);
 assert.equal((await settle('SIDESTEP-INCOMPLETE-PAYMENT',{...used,afterActions:2})).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await settle('SIDESTEP-APPROVED-PAYMENT',used)).data.sidestepSettled,true);
 assert.equal((await settle('SIDESTEP-APPROVED-PAYMENT-REPLAY',used)).data.sidestepSettled,true);
 const blocked=path.join(dir,name+'.json.tmp');
 fs.mkdirSync(blocked);
 try{assert.match((await commit()).data.reason,/could not be saved/)}finally{fs.rmdirSync(blocked)}
 const rolledBack=(await a.canonical()).data.game;
 assert.equal(rolledBack.heroRuntimeStates.Lucien.x,2);
 assert.equal(rolledBack.heroRuntimeStates.Lucien.actions,3);
 assert.deepEqual(Object.values(E.arrowsMoveState(rolledBack)),[null]);
 const accepted=await commit();
 assert.equal(accepted.type,'ROUND_RESOLVE_ACK',accepted.data.reason);
 const saved=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 const peer=(await b.canonical()).data.game;
 for(const game of [saved,peer]){
  const lucien=game.heroRuntimeStates.Lucien;
  assert.equal(lucien.x,3);
  assert.equal(lucien.hand.length,0);
  assert.deepEqual(lucien.discard,[physical]);
  assert.deepEqual(Object.values(E.arrowsMoveState(game)),[{hero:'Lucien',round:1}]);
  assert.equal(game.sidestepReceipts1061,undefined);
 }
});

test('EN040 Smoke Bomb authenticates the stationary Reaction without consuming the party Move surcharge',async()=>{
 const E=require('../public/encounter-effects-v1070.js'),D=require('../public/encounter-deck-rules-33624.js');
 const physical={id:'H002-008',uid:'room-arrows-smoke',name:'Smoke Bomb',cost:1,speed:'Reaction'};
 const evasive={id:'H002-007',uid:'room-arrows-other-card',name:'Evasive Maneuver',cost:1,speed:'Reaction'};
 const {a,b,name}=await room('E041',{owner:'Aldric',peer:'Lyra',setup(g){
  Object.assign(g.campaign,{currentQuest:'Q019',activeEvent:'WE007',questStatus:{Q019:'Available'}});
  Object.assign(g.tiles['0,0'],{id:'L079',name:'Forgotten Crypt',terrain:'Crypt',enemies:[]});
  const card=D.catalog(g).find(row=>row.id==='EN040');
  const pending={card,hero:'Lyra',origin:{x:0,y:0},severity:5,encounterSerial33621:1};
  const outcome=E.resolve(g,pending,{}, {room:true,makeEnemy:id=>({...C.get(id),enemyId:id,max:C.get(id).hp,conditions:[]})});
  assert.equal(outcome.error,undefined);
  Object.assign(g,outcome.game);g.lyra.x=2;g.hero.x=4;g.lyraHand=[physical,evasive];g.lyraDeck=[];g.lyraDiscard=[];
  Object.assign(g.tiles['2,0'],{id:'L082',name:'Buried Plaza',edges:{W:1,E:1}});
  g.tiles['3,0']={id:'L084',name:'Sealed Archive',edges:{W:1,E:1},revealed:true,visited:true,enemies:[]};
  g.tiles['4,0']={id:'L085',name:'Ancient Throneway',edges:{W:1},revealed:true,visited:true,enemies:[]};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const start=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(start,event=>event.type==='ROUND_RESOLVE')).data;
 const prior=(await a.canonical()).data,source=W.find(prior.game,one(prior.game));
 const activation=`${W.phaseToken(prior.game)}:${source.uid}:${Number(source.en.enemyState1074?.activationSerial||0)+1}`;
 const common={phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,targetId:'Lyra',sourceUid:source.en.roomEnemyId3301,cardUid:physical.uid};
 const smokeProof={activation,hitId:activation+'/1',from:'2,0',enemyKey:'0,0',actions:3};
 const request=(socket,id,stage='smoke',details={smokeProof})=>socket.send('ENEMY_CHOICE_REQUEST1074',{...common,id,lyraStage:stage,...details});
 assert.equal((await b.wait(request(b,'SMOKE-FOREIGN'),m=>m.data?.id==='SMOKE-FOREIGN')).type,'ENEMY_CHOICE_REJECTED1074');
 const stale={...smokeProof,actions:2};
 assert.equal((await a.wait(request(a,'SMOKE-STALE','smoke',{smokeProof:stale}),m=>m.data?.id==='SMOKE-STALE')).data.optionId,'decline');
 const other=b.messages.length;
 const evasiveOffer=a.send('ENEMY_CHOICE_REQUEST1074',{...common,id:'SMOKE-OTHER-REACTION',lyraStage:'evasive',cardUid:evasive.uid,evasiveProof:smokeProof});
 const priorChoice=await b.wait(other,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id==='SMOKE-OTHER-REACTION');
 assert.equal(priorChoice.data.ability,'H002-007.Evasive');
 b.send('ENEMY_CHOICE_RESPONSE1074',{id:priorChoice.data.id,optionId:'decline'});
 assert.equal((await a.wait(evasiveOffer,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===priorChoice.data.id)).data.optionId,'decline');
 const target=b.messages.length,sent=request(a,'SMOKE-OWNED');
 const offer=await b.wait(target,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id==='SMOKE-OWNED');
 assert.equal(offer.data.ability,'H002-008.SmokeBomb');
 assert.equal(offer.data.responderRole,'Lyra');
 assert.ok(offer.data.options.some(option=>option.id==='stay'&&option.label.endsWith('(1 Action)')));
 assert.ok(offer.data.options.some(option=>option.id==='move:3,0'&&option.label.endsWith('(2 Actions)')));
 b.send('ENEMY_CHOICE_RESPONSE1074',{id:offer.data.id,optionId:'stay'});
 const approved=(await a.wait(sent,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===offer.data.id)).data.smokeOption;
 const state=copy(prior),used=E.applyArrowsReaction(state.game,'Lyra',physical.uid,approved);
 assert.deepEqual(used,{beforeActions:3,afterActions:2,to:null});
 const settle=(id,stage,details)=>a.wait(request(a,id,stage,{priorId:offer.data.id,...details}),m=>m.data?.id===id);
 assert.equal((await settle('SMOKE-MISLABELED','settle-evasive',{evasiveResult:used})).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await settle('SMOKE-INVALID','settle-smoke',{smokeResult:{...used,afterActions:3}})).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await settle('SMOKE-APPROVED','settle-smoke',{smokeResult:used})).data.smokeSettled,true);
 state.game.lyraTimingReceipts1061={[offer.data.id]:{cardUid:physical.uid,optionId:'stay',discardUid:null}};
 Object.assign(state.game,{phase:'Hero Phase',round:2});
 const committed=await a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:job.round,state}),
  m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.equal(committed.type,'ROUND_RESOLVE_ACK',committed.data.reason);
 const disk=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 const peer=(await b.canonical()).data.game;
 for(const game of [disk,peer]){
  assert.equal(game.lyra.x,2);assert.equal(game.lyra.stealth,true);
  assert.deepEqual(game.lyraHand,[evasive]);assert.deepEqual(game.lyraDiscard,[physical]);
  assert.deepEqual(Object.values(E.arrowsMoveState(game)),[null]);
  assert.equal(game.lyraTimingReceipts1061,undefined);
 }
});

for(const choice of ['Destroy','Seal'])test(`Q024 room ${choice} choice after the paid Ward and E050 defeat persists the Signet and exact LT165 stock`,async()=>{
 const Rewards=require('../public/quest-rewards-rules-33622.js'),name='Q024-CROWN-'+choice.toUpperCase();
 const seeded=fixture('E050',{enemy:{hp:15,armor:0},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q024',activeEvent:'WE008',day:4,
   questStatus:{Q023:'Completed',Q024:'Available'},history:[{quest:'Q023',event:'WE008',outcome:'Completed',day:3}]});
  g.partyHeroes=['Aldric','Lyra'];g.activeHero='Aldric';g.actions=3;g.gold=20;
  g.equipped.Aldric.Weapon='EQ019';
  g.equipmentDecks={Rare:[],Legendary:['EQ125','EQ126']};g.lootDeck=['LT031','LT165','LT166'];
  g.campaign.genericQuest={id:'Q024',resolved:false,counters:{wards:1,wardHp:1,wardHealth:[0,0,1],haleStrain:3},
   flags:{setup:true,sovereignSurge:true}};
  Object.assign(g.tiles['0,0'],{id:'L087',name:'Veiled Sanctum',revealed:true});
  g.lyra.x=2;g.tiles['1,0'].enemies.push({...C.get('E045'),enemyId:'E045',enemyUid1074:'crown-veilspawn',hp:5});
 }});
 fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify({state:{game:seeded,adventureStarted32723:true}}));
 const a=await connect(name,'Aldric'),b=await connect(name,'Lyra');
 for(const player of [a,b])await player.wait(player.send('JOIN',{}),message=>message.type==='ROOM_STATE');
 assert.equal((await a.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const before=(await a.canonical()).data,starting=before.game;
 const choose=(player,args)=>player.wait(player.send('Q024_VEILED_CROWN_CHOICE',args),m=>m.data?.id===args.id&&/_(ACK|REJECTED)$/.test(m.type));
 assert.equal(starting.actions,3);
 assert.equal(starting.campaign.genericQuest.counters.wardHp,1);
 assert.equal(Rewards.recognizedWardens(starting),false);
 assert.deepEqual(starting.lootDeck,['LT031','LT165']);
 const forged=copy(before),f=forged.game.campaign;
 f.questStatus.Q024='Completed';f.lastQuestOutcome={quest:'Q024',outcome:'Completed',day:4};
 f.history.push({...f.lastQuestOutcome,event:'WE008'});
 (forged.game.partyQuestItems??=[]).push('LT166');
 assert.match((await patch(a,forged)).data.reason,/Warden’s Signet/);

 const cmd={id:'paid-last-sanctum-ward',tileKey:'0,0'};
 const damageWard=(player,args)=>player.rpc('MECHANICS_COMMAND','Q024_CROWN_WARD_1061',args);
 assert.equal((await damageWard(b,cmd)).type,'MECHANICS_COMMAND_REJECTED');
 assert.match((await damageWard(a,{...cmd,id:'wrong-sanctum',tileKey:'1,0'})).data.reason,/Veiled Sanctum/);
 const blocker=path.join(dir,name+'.json.tmp');fs.mkdirSync(blocker);
 try{assert.match((await damageWard(a,cmd)).data.reason,/could not be saved/)}finally{fs.rmdirSync(blocker)}
 assert.equal((await b.canonical()).data.game.campaign.genericQuest.counters.wardHp,1);
 const paid=await damageWard(a,cmd);
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 assert.equal(paid.data.result.cost,1);
 assert.equal((await damageWard(a,cmd)).data.duplicate,true);
 const cleared=(await b.canonical()).data.game;
 assert.equal(cleared.actions,2);assert.equal(cleared.campaign.genericQuest.counters.wardHp,0);
 assert.equal(cleared.tiles['1,0'].enemies[0].hp,2);
 assert.equal(S.has(cleared.tiles['1,0'].enemies[0],'Bleeding'),false);
 assert.equal(Rewards.recognizedWardens(cleared),false);

 const hit=damagePacket(cleared,90,{attackerId:'Aldric'});
 assert.equal(hit.event.afterDamage,15);
 const defeated=await a.rpc('COMBAT_COMMAND','',{id:'actual-sovereign-defeat',changes:hit.changes,enemyEvents1074:[hit.event]});
 assert.equal(defeated.type,'COMBAT_COMMAND_ACK',defeated.data.reason);
 const ready=await a.canonical();
 assert.equal(ready.data.game.campaign.questStatus.Q024,'Available');
 assert.equal(Rewards.veiledCrownReady(ready.data.game),true);
 assert.equal(Rewards.recognizedWardens(ready.data.game),false);
 const ending={id:'crown-ending',choice,baseRevision:ready.revision,campaignId:ready.data.game.campaign.instanceId32537,
  questEpoch33626:ready.data.game.questTransitionAuthority33626?.epoch??0};
 assert.match((await choose(b,ending)).data.reason,/room host/);
 assert.match((await choose(a,{...ending,baseRevision:ending.baseRevision-1})).data.reason,/room changed/i);
 fs.mkdirSync(blocker);
 try{assert.match((await choose(a,ending)).data.reason,/could not be saved/)}finally{fs.rmdirSync(blocker)}
 assert.equal(Rewards.veiledCrownReady((await a.canonical()).data.game),true);
 const chosen=await choose(a,ending);
 assert.equal(chosen.type,'Q024_VEILED_CROWN_CHOICE_ACK',chosen.data.reason);
 const won=await b.wait(0,event=>event.type==='STATE'&&event.data.game.campaign.questStatus.Q024==='Completed');
 const game=won.data.game;
 assert.equal(game.campaign.campaignEnded,true);
 assert.equal(game.campaign.downtime,true);
 assert.equal(Rewards.recognizedWardens(game),true);
 assert.deepEqual(game.partyQuestItems,['LT166']);
 assert.equal(game.campaign.c2CrownOutcome,choice);
 const fragmentRows=state=>Object.entries(state.inventory).flatMap(([hero,rows])=>rows.filter(row=>row.id==='LT165').map(row=>[hero,row.qty]));
 const owned=choice==='Destroy'?[['Aldric',1]]:[],stock=choice==='Destroy'?['LT031']:['LT031','LT165'];
 assert.deepEqual(game.lootDeck,stock);
 assert.deepEqual(fragmentRows(game),owned);
 assert.equal(game.gold,20);
 assert.equal(game.reputation,3);
 assert.equal(game.xp.Lyra,300);
 const receipt=Object.values(game.campaign.questRewardReceipts33622).find(receipt=>receipt.quest==='Q024');
 assert.deepEqual(receipt.questItems,['LT166']);
 assert.equal(receipt.q024Wardens1061.source,'sovereign-victory');
 assert.equal(receipt.veiledCrownChoice,choice);
 assert.deepEqual(receipt.q024CrownFragment1061,choice==='Destroy'?{item:'LT165',status:'awarded',hero:'Aldric'}:undefined);
 assert.equal((await choose(a,ending)).data.duplicate,true);
 assert.match((await choose(a,{...ending,id:'other-ending',choice:choice==='Seal'?'Destroy':'Seal'})).data.reason,/already recorded/);
 const persisted=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.deepEqual(persisted.campaign.q024Wardens1061,receipt.q024Wardens1061);

 for(const connection of [a,b])connection.ws.terminate();
 const stopped=once(processHandle,'exit');processHandle.kill('SIGTERM');await stopped;await startServer();
 const rejoined=await connect(name,'Aldric');
 await rejoined.wait(rejoined.send('JOIN',{}),event=>event.type==='ROOM_STATE');
 const recovered=(await rejoined.canonical()).data.game;
 assert.equal(Rewards.recognizedWardens(recovered),true);
 assert.deepEqual(recovered.partyQuestItems,['LT166']);
 assert.deepEqual(recovered.lootDeck,stock);
 assert.deepEqual(fragmentRows(recovered),owned);
 assert.equal(recovered.campaign.c2CrownOutcome,choice);
 assert.equal((await choose(rejoined,ending)).data.duplicate,true);
 assert.equal(recovered.xp.Lyra,300);
 assert.equal(recovered.campaign.history.filter(row=>row.quest==='Q024'&&row.outcome==='Completed').length,1);
});

test('Q072 room pays the last Solar Crown Ward, defeats the bound Fallen Sun and saves one hosted ending across restart',async()=>{
 const R=require('../public/quest-rewards-rules-33622.js'),T=require('../public/quest-transition-rules-33626.js');
 const name='DAWNBEARER-FALLEN-SUN-EXACT';
 const seeded=fixture('E125',{enemy:{hp:24,armor:0},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q072',activeEvent:'WE024',day:4,c6Sunfall:6,c6SavedSites:['L202','L203'],
   factionReputation3342:{concord:2},questStatus:{Q071:'Completed',Q072:'Available'},
   history:[{quest:'Q071',event:'WE024',outcome:'Completed',day:3}]});
  g.campaign.c56Quest=T.fallenSunSetup(g).quest;
  Object.assign(g.campaign.c56Quest.flags,{transformed:true,phase2Immediate:true});
  for(const [id,ward] of Object.entries(g.campaign.c56Quest.objectives))ward.hp=id==='L235#2'?1:0;
  Object.assign(g.tiles['0,0'],{id:'L235',name:'Zenith Throne',terrain:'Solar',revealed:true});
  g.lyra.x=2;g.activeHero='Aldric';g.partyHeroes=['Aldric','Lyra'];
  g.lootDeck=['LT190','LT031'];g.partyQuestItems=['LT189'];g.equipmentDecks={Mythic:['EQ076'],Legendary:['EQ027']};
  W.apply(g,{type:'spawn',enemyId:'E121',key:'1,0',sourceId:'Q072',sourceUid:'proof-defender',count:1});
  g.tiles['1,0'].enemies[0].hp=3;
 }});
 fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify({state:{game:seeded,adventureStarted32723:true}}));
 const host=await connect(name,'Aldric'),peer=await connect(name,'Lyra');
 for(const player of [host,peer])await player.wait(player.send('JOIN',{}),message=>message.type==='ROOM_STATE');
 assert.equal((await host.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const opening=await host.canonical();
 assert.deepEqual(opening.data.game.lootDeck,['LT031']);
 assert.deepEqual(W.q072WardHealth(opening.data.game),[0,0,1]);
 const choose=(player,cmd)=>player.wait(player.send('Q072_FALLEN_CROWN_CHOICE',cmd),m=>m.data?.id===cmd.id&&/_(ACK|REJECTED)$/.test(m.type));
 const command=(snapshot,id,choice='Bear')=>({id,choice,baseRevision:snapshot.revision,
  campaignId:snapshot.data.game.campaign.instanceId32537,questEpoch33626:snapshot.data.game.questTransitionAuthority33626?.epoch??0});
 assert.match((await choose(host,command(opening,'too-early'))).data.reason,/Solar Crown Wards/);
 const ward={id:'paid-last-solar-crown-ward',tileKey:'0,0',wardId:'L235#2'};
 const damageWard=(p,args)=>p.rpc('MECHANICS_COMMAND','Q072_DAMAGE_WARD_1074',args);
 assert.equal((await damageWard(peer,ward)).type,'MECHANICS_COMMAND_REJECTED');
 const blocker=path.join(dir,name+'.json.tmp');fs.mkdirSync(blocker);
 try{assert.match((await damageWard(host,ward)).data.reason,/could not be saved/)}finally{fs.rmdirSync(blocker)}
 assert.deepEqual(W.q072WardHealth((await peer.canonical()).data.game),[0,0,1]);
 const paid=await damageWard(host,ward);
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 assert.equal(paid.data.result.cost,1);assert.equal(paid.data.result.lastWard,true);
 assert.equal(paid.data.result.enemyDamage[0].enemyCardId,'E121');
 assert.equal((await damageWard(host,ward)).data.duplicate,true);
 const cleared=(await peer.canonical()).data.game;
 assert.deepEqual(W.q072WardHealth(cleared),[0,0,0]);
 assert.equal(cleared.actions,opening.data.game.actions-1);
 assert.equal(cleared.hp,opening.data.game.hp-1);assert.equal(cleared.tiles['1,0'].enemies.length,0);
 assert.equal(R.fallenSunReady(cleared),false);

 const strike=damagePacket(cleared,70,{attackerId:'Aldric'});
 assert.equal(strike.event.afterDamage,24);
 const defeat=await host.rpc('COMBAT_COMMAND','',{changes:strike.changes,enemyEvents1074:[strike.event]});
 assert.equal(defeat.type,'COMBAT_COMMAND_ACK',defeat.data.reason);
 const ready=await host.canonical();
 assert.equal(R.fallenSunReady(ready.data.game),true);
 assert.equal(R.recognizedDawnbearers(ready.data.game),false);
 assert.deepEqual(ready.data.game.partyQuestItems,['LT189']);
 const ending=command(ready,'earned-fallen-crown');
 assert.match((await choose(peer,ending)).data.reason,/room host/);
 assert.match((await choose(host,{...ending,baseRevision:ending.baseRevision-1})).data.reason,/room changed/);
 fs.mkdirSync(blocker);
 try{assert.match((await choose(host,ending)).data.reason,/could not be saved/)}finally{fs.rmdirSync(blocker)}
 assert.equal(R.fallenSunReady((await host.canonical()).data.game),true);
 const accepted=await choose(host,ending);
 assert.equal(accepted.type,'Q072_FALLEN_CROWN_CHOICE_ACK',accepted.data.reason);
 const completed=(await peer.canonical()).data.game;
 assert.equal(R.recognizedDawnbearers(completed),true);
 assert.deepEqual(completed.partyQuestItems,['LT189','LT190']);
 assert.equal(completed.campaign.c6CrownOutcome,'Bear');assert.equal(completed.reputation,3);
 assert.deepEqual(completed.xp,{Aldric:550,Lyra:550});
 assert.deepEqual(completed.equipmentDecks,{Mythic:[],Legendary:['EQ027']});
 assert.deepEqual(accepted.data.receipt.equipment,[{hero:'Aldric',id:'EQ076',rarity:'Mythic'}]);
 assert.equal(accepted.data.receipt.pendingEquipment[0].hero,'Lyra');
 assert.equal((await choose(host,ending)).data.duplicate,true);
 assert.match((await choose(host,{...ending,id:'another-ending',choice:'Restore'})).data.reason,/already recorded/);

 for(const player of [host,peer])player.ws.terminate();
 const stopped=once(processHandle,'exit');processHandle.kill('SIGTERM');await stopped;await startServer();
 const rejoined=await connect(name,'Aldric');await rejoined.wait(rejoined.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const saved=(await rejoined.canonical()).data.game;
 assert.deepEqual(saved.partyQuestItems,completed.partyQuestItems);
 assert.deepEqual(saved.campaign.c6FinaleState,completed.campaign.c6FinaleState);
 assert.equal(R.recognizedDawnbearers(saved),true);
 assert.equal((await choose(rejoined,ending)).data.duplicate,true);
});

test('Spirit Wolf can be defeated by a legal Enemy Reach Attack and stays removed after rejoin',{timeout:20000},async()=>{
 const card={id:'H007-006',uid:'THORNE-SPIRIT-WOLF-CARD',name:'Spirit Wolf',cost:2,category:'Attack',speed:'Action'};
 const {a:thorne,b:aldric,name}=await room('E001',{owner:'Thorne',enemy:{hp:2},setup(g){
  g.partyHeroes=['Thorne','Aldric'];g.activeHero='Thorne';
  g.heroRuntimeStates={Thorne:{hp:8,maxHp:10,actions:0,x:0,y:0,conditions:['Hidden'],deck:[],hand:[card],discard:[]}};
  g.conditions=['Hidden'];g.equipped.Thorne={Accessory:[]};g.inventory.Thorne=[];g.levels.Thorne=1;g.xp.Thorne=0;
  const spearman=C.get('E003');
  g.tiles['1,0'].enemies.push({...copy(spearman),enemyId:spearman.id,enemyUid1074:'wolf-spearman',conditions:[]});
 }});
 const pieces=g=>(g.heroCreatedPieces3294||[]).filter(piece=>piece.type==='wolf');
 const opening=(await thorne.canonical()).data.game,raider=one(opening);
 const summon=await thorne.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{cardId:card.id,cardUid:card.uid,enemyIndex:0,enemyId:raider.roomEnemyId3301});
 assert.equal(summon.type,'MECHANICS_COMMAND_ACK',summon.data.reason);
 assert.equal(summon.data.result.cost,2);
 assert.equal(summon.data.result.damage,2);
 assert.equal(summon.data.result.killed,true);
 const afterSummon=(await aldric.canonical()).data.game,[wolf]=pieces(afterSummon);
 assert.equal(pieces(afterSummon).length,1);
 assert.equal(wolf.id,summon.data.result.pieceId);
 assert.equal(wolf.locationKey,'0,0');
 assert.equal(wolf.hp,3);
 assert.equal(wolf.armor,0);
 assert.equal(afterSummon.heroRuntimeStates.Thorne.discard[0].uid,card.uid);
 assert.ok(afterSummon.partyHeroes.every(hero=>!S.canEnemyTarget(afterSummon,hero)));

 assert.equal((await thorne.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await aldric.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const jobAt=thorne.messages.length;
 assert.equal((await aldric.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await thorne.wait(jobAt,message=>message.type==='ROUND_RESOLVE')).data;
 const prior=(await thorne.canonical()).data,state=copy(prior),g=state.game,spearman=one(g);
 assert.equal(spearman.enemyId,'E003');
 assert.equal(W.find(g,spearman).key,'1,0');
 g.phase='Enemy Phase';
 W.activationStart(g,spearman);
 const hit=W.resolveSpiritWolfAttack(g,spearman,wolf.id,1);
 assert.equal(hit?.after,0,hit?.error);
 assert.equal(hit.wolfId,wolf.id);
 assert.equal(hit.enemyKey,'1,0');
 assert.deepEqual(g.spiritWolfHits1061,{round:job.round,hits:[hit]});
 assert.deepEqual(pieces(g),[]);
 assert.equal(g.heroRuntimeStates.Thorne.spiritWolf32526,undefined);
 W.activationEnd(g,spearman);
 Object.assign(g,{phase:'Hero Phase',round:job.round+1});
 const submit=(player,result)=>player.wait(player.send('ROUND_RESOLVE_RESULT',{
  token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:job.round,state:result,
 }),message=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(message.type));
 const foreign=await submit(aldric,state);
 assert.equal(foreign.type,'ROUND_RESOLVE_REJECTED');
 assert.match(foreign.data.reason,/resolution token/i);
 const invalid=copy(state);
 invalid.game.spiritWolfHits1061.hits[0].wolfId='not-the-summoned-wolf';
 const denied=await submit(thorne,invalid);
 assert.equal(denied.type,'ROUND_RESOLVE_REJECTED');
 assert.match(denied.data.reason,/Spirit Wolf/i);
 assert.deepEqual(pieces((await aldric.canonical()).data.game),[wolf]);

 const committed=await submit(thorne,state);
 assert.equal(committed.type,'ROUND_RESOLVE_ACK',committed.data.reason);
 const replay=await submit(thorne,state);
 assert.equal(replay.type,'ROUND_RESOLVE_REJECTED');
 assert.match(replay.data.reason,/resolution token/i);
 const stable=(await aldric.canonical()).data.game;
 assert.equal(stable.round,job.round+1);
 assert.equal(W.find(stable,one(stable)).key,'1,0');
 assert.equal(stable.hp,prior.game.hp);
 assert.equal(stable.heroRuntimeStates.Thorne.hp,prior.game.heroRuntimeStates.Thorne.hp);
 for(const game of [stable,JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game]){
  assert.deepEqual(pieces(game),[]);
  assert.equal(game.heroRuntimeStates.Thorne.spiritWolf32526,undefined);
  assert.equal(game.spiritWolfHits1061,undefined);
 }
 const closed=once(aldric.ws,'close');aldric.ws.terminate();await closed;
 const rejoined=await connect(name,'Aldric');
 await rejoined.wait(rejoined.send('JOIN',{}),message=>message.type==='ROOM_STATE');
 const recovered=(await rejoined.canonical()).data.game;
 assert.deepEqual(pieces(recovered),[]);
 assert.equal(recovered.heroRuntimeStates.Thorne.spiritWolf32526,undefined);
});

for(const [weapon,field,rider] of [
 ['EQ015',W.steelBattleAxeField,'sunderingBlow'],['EQ022',W.steelWarhammerField,'concussiveStrike'],
])test(`Mira’s authorized Countermeasure credits the first ${weapon} damage and saves across rejoin`,async()=>{
 const Rule=require('../public/automatic-countermeasure-1061.js');
 const card={id:Rule.cardId,uid:`mira-first-${weapon}`,name:'Automatic Countermeasure',cost:0,speed:'Reaction'};
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:'Mira',enemy:{hp:6,armor:3},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Aldric','Mira'];g.activeHero='Aldric';g.hero={x:2,y:0};
  g.equipped.Mira={Weapon:weapon,Accessory:[]};g.inventory.Mira=[];
  g.heroRuntimeStates={Mira:{hp:8,maxHp:9,x:1,y:0,actions:0,conditions:[],deck:[],hand:[card],discard:[]}};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,message=>message.type==='ROUND_RESOLVE')).data;
 const prior=(await a.canonical()).data,state=copy(prior),g=state.game,enemy=one(g),route=['0,0','1,0'];
 g.phase='World Phase';
 W.activationStart(g,enemy);
 const turn=enemy.enemyState1074.activationToken,enemyId=enemy.roomEnemyId3301;
 assert.equal(W.moveUnit(g,{type:'moveEnemy',targetUid:enemyId,toKey:'1,0'}),true);
 const local=Rule.offer(g,enemy,route,turn,card.uid),choiceId=`MIRA-STEEL-${weapon}`;
 const observed=b.messages.length;
 a.send('ENEMY_CHOICE_REQUEST1074',{id:choiceId,targetId:'Mira',phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,
  automaticCountermeasure1061:{...local,route,enemyHp:6,heroHp:8}});
 assert.equal((await b.wait(observed,message=>message.type==='ENEMY_CHOICE_OFFER1074'&&message.data.id===choiceId)).data.fallback,false);
 const acceptedAt=a.messages.length;
 b.send('ENEMY_CHOICE_RESPONSE1074',{id:choiceId,optionId:'countermeasure'});
 const accepted=(await a.wait(acceptedAt,message=>message.type==='ENEMY_CHOICE_RESULT1074'&&message.data.id===choiceId)).data.automaticCountermeasure1061;
 assert.deepEqual([accepted.hpBefore,accepted.hpAfter,accepted.damage,accepted.credited],[6,4,2,false]);
 const {encounter,...receipt}=accepted[rider];
 assert.deepEqual(receipt,{hero:'Mira',enemyId,eventId:null,applied:true});
 assert.deepEqual(Rule.play(g,enemy,route,turn,card.uid,{concussiveStrike:true,sunderingBlow:true,
  concussiveRolls1061:accepted.concussiveRolls}),accepted);
 assert.equal(W.enemyArmor(g,enemy),weapon==='EQ015'?-1:0);
 assert.equal(S.has(enemy,'Staggered'),weapon==='EQ022');
 assert.equal(enemy.armor,3);

 g[Rule.proofField]={[choiceId]:accepted};
 Object.assign(g,{round:2,phase:'Hero Phase'});
 const commit=result=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state:result}),message=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(message.type));
 const stripped=copy(state);delete stripped.game[field];
 assert.match((await commit(stripped)).data.reason,/retain the approved Countermeasure’s Steel weapon effects/);
 if(weapon==='EQ022'){
  const noStatus=copy(state);S.remove(one(noStatus.game),'Staggered');
  assert.match((await commit(noStatus)).data.reason,/keep Staggered until its next Attack/);
 }
 const file=path.join(dir,name+'.json');
 fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit(state)).data.reason,/Automatic Countermeasure could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 assert.equal((await b.canonical()).data.game[field],undefined);
 const settled=await commit(state);
 assert.equal(settled.type,'ROUND_RESOLVE_ACK',settled.data.reason);
 assert.match((await commit(state)).data.reason,/resolution token/i);
 const closed=once(b.ws,'close');b.ws.terminate();await closed;
 const rejoined=await connect(name,'Mira');
 await rejoined.wait(rejoined.send('JOIN',{}),message=>message.type==='ROOM_STATE');
 for(const stable of [(await rejoined.canonical()).data.game,JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
  assert.deepEqual(stable[field].uses[encounter],receipt);
  assert.equal(stable[Rule.proofField],undefined);
  assert.equal(one(stable).hp,4);
  assert.equal(one(stable).armor,3);
  assert.equal(S.has(one(stable),'Staggered'),weapon==='EQ022');
  assert.equal(W.enemyArmor(stable,one(stable)),weapon==='EQ015'?-1:0);
  assert.deepEqual(stable.heroRuntimeStates.Mira.discard,[card]);
 }
});

for(const wand of [false,true])test(wand?'Spell Reflection keeps the Apprentice’s Wand first Spell through an approved room phase and rejoin':
 'Spell Reflection cancels the canonical Hex and retains Vaelis’s Bloodletter damage through rejoin',async()=>{
 const Rule=require('../public/spell-reflection-1061.js');
 const card={id:Rule.cardId,uid:'paid-room-spell-reflection',name:'Spell Reflection',cost:1,speed:'Reaction',traits:'Arcane; Abjuration; Spell'};
 const {a,b,name}=await room('E005',{owner:'Aldric',peer:'Vaelis',enemy:{hp:6},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Aldric','Vaelis'];g.activeHero='Aldric';g.tiles['1,0'].traits=['Arcane'];
  g.equipped.Vaelis={Weapon:wand?'EQ069':'EQ019',Accessory:[]};g.inventory.Vaelis=[];
  g.heroRuntimeStates={Vaelis:{hp:7,maxHp:10,x:1,y:0,actions:1,conditions:[],deck:[],hand:[card],discard:[]}};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,enemy=one(game),enemyId=enemy.roomEnemyId3301;
 const activationToken=`${W.phaseToken(game)}:${W.uid(game,enemy)}:1`;
 const choiceId='REAL-REFLECTION',offer={cardUid:card.uid,enemyKey:'0,0',activationToken,
  ability:'E005.CrudeHex',targets:['Aldric']};
 const send=(socket,id,witness)=>socket.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:job.phaseTxnId,targetId:'Vaelis',
  sourceHash1074:C.source.sha256,sourceUid:enemyId,spellReflection1061:witness});
 const answer=(socket,id,witness)=>socket.wait(send(socket,id,witness),m=>m.data?.id===id);
 assert.equal((await answer(b,'REFLECTION-FOREIGN-RESOLVER',offer)).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await answer(a,'REFLECTION-FALSE-TARGET',{...offer,targets:['Vaelis']})).data.optionId,'decline');
 assert.equal((await answer(a,'REFLECTION-FALSE-ABILITY',{...offer,ability:'E005.TribalBlessing'})).data.optionId,'decline');
 const offered=b.messages.length;send(a,choiceId,offer);
 const prompt=(await b.wait(offered,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===choiceId)).data;
 assert.equal(prompt.hero,'Vaelis');assert.equal(prompt.fallback,false);
 const select={id:choiceId,optionId:'reflect'};
 assert.equal((await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',select),m=>m.type==='ENEMY_CHOICE_REJECTED1074')).data.id,choiceId);
 const accepted=a.messages.length;b.send('ENEMY_CHOICE_RESPONSE1074',select);
 const proof=(await a.wait(accepted,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===choiceId)).data.spellReflection1061;
 assert.equal(proof.retaliation.damage,2);
 assert.equal(proof.retaliation.hpAfter,4);
 assert.deepEqual(proof.retaliation.deepWounds,wand?undefined:{enemyId,applied:true,wardSpent:false,rolls:{}});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 game.phase='World Phase';
 assert.equal(Rule.play(game,proof),true);
 W.activationStart(game,enemy);
 const ctx=W.context(game,enemy),plan=W.A.actionPlan(ctx,W.B.chooseTarget(ctx));
 assert.deepEqual(Rule.groups(game,plan),[{ability:offer.ability,targets:offer.targets}]);
 W.applyPlan(game,enemy,plan,{filterEffects:(_,effects)=>effects.filter(effect=>effect.ability!==proof.ability)});
 assert.deepEqual(Rule.retaliate(game,enemy),proof.retaliation);
 Object.assign(game,{round:2,phase:'Hero Phase'});
 assert.match((await commit()).data.reason,/exact approved Spell Reflection/);
 game[Rule.proofField]={[choiceId]:proof};
 if(!wand){
  const condition=enemy.statusDurations33628.Bleeding;
  enemy.statusDurations33628.Bleeding={...condition,duration:'Until the start of its next activation.'};
  assert.match((await commit()).data.reason,/approved Bloodletter Axe effects/);
  enemy.statusDurations33628.Bleeding=condition;
 }
 const [hex]=plan.effects.filter(effect=>effect.ability===proof.ability);
 assert.equal(W.apply(game,hex),true);
 assert.match((await commit()).data.reason,/canceled Enemy ability/);
 const target=W.S.body(game,'Aldric');
 W.S.remove(target,'Weakened');
 W.state(game).effects=W.state(game).effects.filter(effect=>effect.ability!==proof.ability);
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 const rolledBack=(await b.canonical()).data.game;
 assert.equal(one(rolledBack).hp,6);
 assert.equal(rolledBack.heroRuntimeStates.Vaelis.hand[0].uid,card.uid);
 const done=await commit();assert.equal(done.type,'ROUND_RESOLVE_ACK',done.data.reason);
 const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(one(saved).hp,4);
 assert.equal(one(saved).statusDurations33628?.Bleeding?.duration,wand?undefined:'Until removed.');
 assert.deepEqual(saved.enemyRules1074.apprenticeWandCasts1061?.Vaelis,wand?{cardId:card.id,cardUid:card.uid,round:1}:undefined);
 assert.equal(W.S.has(W.S.body(saved,'Aldric'),'Weakened'),false);
 assert.equal(saved[Rule.proofField],undefined);
 assert.equal(saved.heroRuntimeStates.Vaelis.discard[0].uid,card.uid);
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const resumed=await connect(name,'Vaelis');
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 const joined=(await resumed.canonical()).data.game;
 assert.equal(one(joined).hp,4);
 assert.equal(one(joined).statusDurations33628?.Bleeding?.duration,wand?undefined:'Until removed.');
 assert.deepEqual(joined.enemyRules1074.apprenticeWandCasts1061,saved.enemyRules1074.apprenticeWandCasts1061);
});

test('Unetched Apprentice’s Staff authorizes one free Spell Reflection and saves its Arcane Focus through rejoin',async()=>{
 const Rule=require('../public/spell-reflection-1061.js'),Barrier=require('../public/arcane-barrier-1061.js');
 const token='staff-reflection-encounter';
 const first={id:Rule.cardId,uid:'staff-reflection-first',name:'Spell Reflection',cost:1,speed:'Reaction',traits:'Arcane; Spell'};
 const second={...first,uid:'staff-reflection-second'};
 const barrier={...first,id:Barrier.cardId,uid:'staff-barrier-control',name:'Arcane Barrier'};
 const {a,b,name}=await room('E005',{owner:'Aldric',peer:'Vaelis',enemy:{encounterToken:token},setup(g,enemy){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Aldric','Vaelis'];g.activeHero='Aldric';g.activeEncounter320={token,id:'EN001'};
  g.equipped.Vaelis={Weapon:'EQ061',Accessory:[]};g.inventory.Vaelis=[];
  g.heroRuntimeStates={Vaelis:{hp:7,maxHp:7,x:1,y:0,actions:0,conditions:[],deck:[],hand:[first,second,barrier],discard:[]}};
  g.tiles['0,0'].enemies.push({...copy(enemy),enemyUid1074:'staff-reflection-second-shaman'});
  const raider=C.get('E001');
  g.tiles['1,0'].enemies.push({...copy(raider),enemyId:'E001',enemyUid1074:'staff-reflection-raider',
   hp:raider.hp,max:raider.hp,conditions:[],enemyState1074:{},encounterToken:token});
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-3,reason:'spend-before-reaction'})).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(0,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,body=game.heroRuntimeStates.Vaelis;
 assert.equal(body.actions,0);
 const [source,other]=game.tiles['0,0'].enemies,[raider]=game.tiles['1,0'].enemies,choiceId='STAFF-REFLECTION-CHOICE';
 const activation=enemy=>`${W.phaseToken(game)}:${W.uid(game,enemy)}:1`;
 const request=(id,enemy,extra)=>a.send('ENEMY_CHOICE_REQUEST1074',{id,targetId:'Vaelis',phaseTxnId:job.phaseTxnId,
  sourceHash1074:C.source.sha256,sourceUid:enemy.roomEnemyId3301,...extra});
 const reflection=(id,enemy,card)=>request(id,enemy,{spellReflection1061:{cardUid:card.uid,enemyKey:'0,0',
  activationToken:activation(enemy),ability:'E005.CrudeHex',targets:['Aldric']}});
 const at=b.messages.length;reflection(choiceId,source,first);
 const prompt=(await b.wait(at,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===choiceId)).data;
 assert.equal(prompt.options.find(option=>option.id==='reflect').label,'Play Spell Reflection (0 Actions)');
 assert.equal(prompt.fallback,false);
 const accepted=a.messages.length;b.send('ENEMY_CHOICE_RESPONSE1074',{id:choiceId,optionId:'reflect'});
 const proof=(await a.wait(accepted,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===choiceId)).data.spellReflection1061;
 assert.equal(proof.cost,0);
 assert.equal(proof.staffEncounter,token);
 const decline=id=>m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===id&&m.data.optionId==='decline';
 const secondId='STAFF-REFLECTION-NEXT';
 await a.wait(reflection(secondId,other,second),decline(secondId));
 const barrierId='STAFF-REFLECTION-BARRIER';
 await a.wait(request(barrierId,raider,{arcaneBarrier1061:{stage:'offer',cardUid:barrier.uid,defender:'Vaelis',
  enemyId:raider.roomEnemyId3301,enemyKey:'1,0',hitId:activation(raider)+'/1'}}),decline(barrierId));
 assert.equal(Rule.play(game,proof),true);
 assert.equal(body.actions,0);
 assert.deepEqual(body.discard,[first]);
 assert.equal(body.apprenticeStaffUsedEncounter32611,token);
 game[Rule.proofField]={[choiceId]:proof};
 Object.assign(game,{round:2,phase:'Hero Phase'});
 const done=await a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.equal(done.type,'ROUND_RESOLVE_ACK',done.data.reason);
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(b.ws,'close');b.ws.terminate();await closed;
 const resumed=await connect(name,'Vaelis');
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 const joined=(await resumed.canonical()).data.game.heroRuntimeStates.Vaelis;
 assert.equal(joined.apprenticeStaffUsedEncounter32611,token);
 assert.deepEqual(joined.discard,[first]);
 assert.deepEqual(joined.hand,[second,barrier]);
});

test('SD048 Poisonous Spores settles the final paid Search at Q003 Forest Path',{timeout:20000},async()=>{
 const {a,b,name}=await room('E001',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',activeEvent:'WE001',questStatus:{Q003:'Available'}});
  Object.assign(g.tiles['0,0'],{id:'L001',name:'Forest Path',terrain:'Forest',searchLimit:1,searchCount:0,enemies:[],revealed:true});
  g.searchDeck=[{id:'SD048',name:'Poisonous Spores',elig:['Cave','Forest','Marsh'],text:'The exploring Hero gains Poisoned.'}];
 }});
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
 const draw=await a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD048']});
 assert.equal(draw.data.result.pending.card.id,'SD048');
 const file=path.join(dir,name+'.json'),id='FOREST-PATH-SPORES';
 fs.mkdirSync(file+'.tmp');
 try{assert.match((await a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{id})).data.reason,/could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp')}
 const rollback=(await b.canonical()).data.game;
 assert.equal(S.has(rollback.lyra,'Poisoned'),false);
 assert.equal(rollback.tiles['0,0'].searchCount,0);
 const applied=await a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{id});
 assert.equal(applied.type,'EXPLORATION_COMMAND_ACK',applied.data.reason);
 assert.deepEqual(applied.data.result.poisonousSpores,{ignored:false,poisoned:true});
 assert.equal((await a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{id})).data.duplicate,true);
 const disk=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(S.has(disk.lyra,'Poisoned'),true);
 assert.equal(S.has(disk,'Poisoned'),false);
 assert.equal(disk.lyra.actions,0);
 assert.equal(disk.tiles['0,0'].searchCount,1);
});

for(const scenario of [
 {search:'SD064',name:'Predator Signs',encounter:'EN012',card:'Spider Webs',type:'Beast / Hazard',text:'Clear webs; no combat',award:10},
 {search:'SD064',name:'Predator Signs',encounter:'EN030',card:'Quiet Road',type:'Respite',text:'Recover 1 Health each',award:0},
 {search:'SD070',name:'Ransacked Wagon',encounter:'EN030',card:'Quiet Road',type:'Respite',text:'Recover 1 Health each',award:15,
  terrain:'Road',traits:['Outdoor','Caravan'],location:'L047',locationName:'Merchant Caravan',quest:'Q007',world:'WE003'},
 {search:'SD070',name:'Ransacked Wagon',encounter:'EN029',card:'Traveling Merchant',type:'NPC',text:'Common Equipment only',award:15,
  terrain:'Village',traits:['Settlement'],location:'L000',locationName:'Stonebrook'},
 {search:'SD090',name:'Missing Patrol',encounter:'EN030',card:'Quiet Road',type:'Respite',text:'Recover 1 Health each',award:25},
])test(`${scenario.search} settles the linked ${scenario.encounter} after the authenticated final paid Search${scenario.location?' at '+scenario.locationName:''}`,{timeout:20000},async()=>{
 const {a,b,name}=await room('E001',{setup(g){
  const quest=scenario.quest||'Q003';
  Object.assign(g.campaign,{currentQuest:quest,activeEvent:scenario.world||'WE001',questStatus:{[quest]:'Available'}});
  Object.assign(g.tiles['0,0'],{id:scenario.location||'L001',name:scenario.locationName||'Forest Path',terrain:scenario.terrain||'Forest',traits:scenario.traits||['Outdoor','Forest'],searchLimit:2,searchCount:0,enemies:[],revealed:true});
  g.searchDeck=[{id:scenario.search,name:scenario.name,elig:[scenario.terrain||'Forest']}];
  g.encDeck=[{id:scenario.encounter,name:scenario.card,type:scenario.type,a:scenario.text,fixedSeverity:1}];
  g.gold=100;
 }});
 const file=path.join(dir,name+'.json'),draw=()=>a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:[scenario.search]});
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
 assert.equal((await draw()).data.result.pending.card.id,scenario.search);
 const cancel=await a.rpc('EXPLORATION_COMMAND','SEARCH_CANCEL');
 assert.equal(cancel.type,'EXPLORATION_COMMAND_ACK',cancel.data.reason);
 let g=(await b.canonical()).data.game;
 assert.equal(g.lyra.actions,1);assert.equal(g.gold,100);assert.equal(g.tiles['0,0'].searchCount,0);assert.equal(g.encDeck.length,1);
 assert.equal((await draw()).data.result.pending.card.id,scenario.search);
 const follow=await a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE');
 assert.equal(follow.type,'EXPLORATION_COMMAND_ACK',follow.data.reason);
 assert.equal(follow.data.result.directTravelSearch,scenario.search);
 const pending=follow.data.result.pending,command={encounterSerial33621:pending.encounterSerial33621,id:'LINKED-SEARCH-RESOLVE'};
 assert.equal(pending.card.id,scenario.encounter);assert.equal(pending.severity,1);
 assert.equal(follow.data.turn.pendingByHero.Lyra,true);
 assert.equal((await b.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).type,'EXPLORATION_COMMAND_REJECTED');
 assert.match((await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:pending.encounterSerial33621+1})).data.reason,/current Search Encounter/);
 fs.mkdirSync(file+'.tmp');
 try{
  assert.match((await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).data.reason,/could not be saved/);
  g=(await b.canonical()).data.game;
  assert.equal(g.gold,100);assert.equal(g.tiles['0,0'].searchCount,1);assert.equal(g.lyra.actions,0);
  assert.equal(g.searchTravelGold1061,undefined);
 }finally{fs.rmdirSync(file+'.tmp')}
 const resolve=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
 assert.equal(resolve.type,'EXPLORATION_COMMAND_ACK',resolve.data.reason);
 assert.equal((await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).data.duplicate,true);
 const disk=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(disk.gold,100+scenario.award);assert.deepEqual(disk.encDiscard.map(card=>card.id),[scenario.encounter]);
 const receipts=Object.values(disk.searchTravelGold1061?.entries||{});
 assert.deepEqual(receipts.map(row=>[row.searchId,row.amount,row.status]),scenario.award?[[scenario.search,scenario.award,'awarded']]:[]);
});

for(const fixedSeverity of [null,2])test(
 `SD071 draws each Hero’s own next card and applies one printed modifier to its ${fixedSeverity?'fixed':'rolled'} Encounter`,{timeout:20000},async()=>{
 const name='ENEMY1074-'+(++roomSerial),card=(id,uid)=>({id,uid,name:uid});
 const g=fixture('E001',{setup(game){
  Object.assign(game.campaign,{currentQuest:'Q003',activeEvent:'WE001',questStatus:{Q003:'Available'}});
  Object.assign(game.tiles['0,0'],{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor'],
   searchLimit:2,searchCount:0,enemies:[],revealed:true});
  game.partyHeroes.push('Rowan');
  game.hero.x=1;
  Object.assign(game.tiles['1,0'],{id:'L003',name:'Woodland Clearing',terrain:'Forest',traits:['Outdoor'],revealed:true});
  game.heroDeck=[card('H001-001','silence-aldric-first'),card('H001-002','silence-aldric-second')];
  game.lyraDeck=[card('H002-003','lyra-turn-one'),card('H002-004','lyra-turn-two'),
   card('H002-001','silence-lyra-first'),card('H002-002','silence-lyra-second')];
  game.heroRuntimeStates={Rowan:{x:2,y:0,hp:9,maxHp:9,actions:0,deck:[],hand:[],
   discard:[card('H005-001','silence-rowan-discard')],conditions:[]}};
  game.inventory.Rowan=[];game.equipped.Rowan={Accessory:[]};
  game.searchDeck=[{id:'SD071',name:'Unnatural Silence',elig:['Forest','Ruins','Cave']}];
  game.encDeck=[
   {id:'EN020',name:'Forest Shrine',type:'Respite',a:'Recover 1 Health each',b:'Remove one Condition',fixedSeverity},
   {id:'EN030',name:'Quiet Road',type:'Respite',a:'Recover 1 Health each',b:'One Hero may Rest'},
  ];
 }});
 const file=path.join(dir,name+'.json');
 fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 const join=async(hero,token)=>{
  const player=await connect(name,hero);
  await player.wait(player.send('JOIN',token?{rejoinToken3321:token}:{}),m=>m.type==='ROOM_STATE');
  return player;
 };
 const owner=await join('Lyra'),ally=await join('Aldric'),rowan=await join('Rowan');
 assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 assert.equal((await owner.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
 const draw=await owner.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD071']});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 assert.equal(draw.data.result.pending.card.id,'SD071');
 const previous=(await ally.canonical()).data;
 assert.equal(previous.game.lyra.actions,0);
 assert.deepEqual(previous.game.lyraHand.map(c=>c.uid),['lyra-turn-one','lyra-turn-two']);
 assert.deepEqual(previous.game.heroHand,[]);
 assert.deepEqual(previous.game.heroRuntimeStates.Rowan.hand,[]);
 assert.equal((await ally.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE')).type,'EXPLORATION_COMMAND_REJECTED');
 const resolve=()=>owner.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{id:'RESOLVE-UNNATURAL-SILENCE'});
 fs.mkdirSync(file+'.tmp');
 try{
  const rejected=await resolve();
  assert.equal(rejected.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(rejected.data.reason,/could not be saved/);
  const kept=(await ally.canonical()).data;
  assert.equal(kept.explorationAuthority3305.pendingByHero.Lyra.card.id,'SD071');
  assert.deepEqual(kept.game.lyraHand,previous.game.lyraHand);
  assert.deepEqual(kept.game.heroHand,[]);
  assert.deepEqual(kept.game.heroRuntimeStates.Rowan.hand,[]);
 }finally{fs.rmdirSync(file+'.tmp')}
 const followed=await resolve();
 assert.equal(followed.type,'EXPLORATION_COMMAND_ACK',followed.data.reason);
 const {result,heroState}=followed.data;
 assert.equal(result.directTravelSearch,'SD071');
 assert.deepEqual(result.unnaturalSilenceDraws1061,{Lyra:1,Aldric:1,Rowan:1});
 assert.ok(heroState?.heroes?.Rowan);
 const pending=result.pending;
 assert.equal(pending.card.id,'EN020');
 assert.equal(pending.source,'Search Card');
 if(fixedSeverity){
  assert.equal(pending.severityMode,'fixed');
  assert.deepEqual([pending.fixedSeverity,pending.baseRoll,pending.worldModifier,pending.severity],[2,null,0,3]);
 }else{
  assert.equal(pending.severityMode,'rolled');
  assert.ok(pending.baseRoll>=1&&pending.baseRoll<=6);
  assert.equal(pending.worldModifier,2);
  assert.equal(pending.severity,pending.baseRoll+2);
 }
 assert.equal((await resolve()).data.duplicate,true);
 const assertDraws=state=>{
  assert.deepEqual(state.heroHand.map(c=>c.uid),['silence-aldric-first']);
  assert.deepEqual(state.heroDeck.map(c=>c.uid),['silence-aldric-second']);
  assert.deepEqual(state.lyraHand.map(c=>c.uid),['lyra-turn-one','lyra-turn-two','silence-lyra-first']);
  assert.deepEqual(state.lyraDeck.map(c=>c.uid),['silence-lyra-second']);
  assert.deepEqual(state.heroRuntimeStates.Rowan.hand.map(c=>c.uid),['silence-rowan-discard']);
  assert.deepEqual(state.heroRuntimeStates.Rowan.discard,[]);
  assert.equal(state.lyra.actions,0);
  assert.equal(state.tiles['0,0'].searchCount,1);
  assert.deepEqual(state.encDeck.map(entry=>entry.id),['EN030']);
 };
 assertDraws((await ally.canonical()).data.game);
 const current=await ally.canonical();
 const old=copy(current.data);
 for(const zone of ['heroHand','heroDeck','lyraHand','lyraDeck'])old.game[zone]=copy(previous.game[zone]);
 old.game.heroRuntimeStates.Rowan=copy(previous.game.heroRuntimeStates.Rowan);
 const response=await ally.wait(ally.send('GAME_PATCH_3322',{baseRevision:current.revision,state:old}),
  m=>['STATE','STATE_REJECTED','GAME_PATCH_REJECTED_3322'].includes(m.type));
 assert.ok(response.type);
 assertDraws((await owner.canonical()).data.game);
 const token=(await rowan.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(rowan.ws,'close');rowan.ws.close();await closed;
 const restored=await join('Rowan',token);
 assertDraws((await restored.canonical()).data.game);
 const disk=JSON.parse(fs.readFileSync(file,'utf8')).state;
 assertDraws(disk.game);
 assert.equal(disk.explorationAuthority3305.pendingByHero.Lyra.encounterSerial33621,pending.encounterSerial33621);
 const resolved=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:pending.encounterSerial33621});
 assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
 if((await owner.canonical()).data.game.roomAuthority3300.turnHero==='Lyra'){
  assert.equal((await owner.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 }
 const nextHero=await ally.rpc('TURN_COMMAND','CLAIM_TURN');
 assert.equal(nextHero.type,'TURN_COMMAND_ACK',nextHero.data.reason);
 const ordinary=await ally.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:1,y:0},worldModifier:1});
 assert.equal(ordinary.type,'EXPLORATION_COMMAND_ACK',ordinary.data.reason);
 assert.equal(ordinary.data.result.pending.card.id,'EN030');
 assert.equal(ordinary.data.result.pending.worldModifier,1);
 assert.equal(ordinary.data.result.pending.severity,ordinary.data.result.pending.baseRoll+1);
});

for(const suppressed of [false,true])test(suppressed?
 'SD075 WE004 saves its independent Retreat lock until a real Enemy defeat without drawing Travel':
 'SD075 blocks a voluntary room Retreat after its peaceful Encounter until a real Enemy defeat',{timeout:25000},async t=>{
 const Ambush=require('../public/search-prepared-ambush-1061.js');
 const quest=suppressed?'Q010':'Q003',event=suppressed?'WE004':'WE001';
 const name='ENEMY1074-'+(++roomSerial),game=fixture('E001',{enemy:{hp:2,max:2},setup(g){
  Object.assign(g.campaign,{currentQuest:quest,activeEvent:event,questStatus:{[quest]:'Available'},
   masterworksDowntime1061:true,masterworksDowntimeAuthority1061:g.campaign.instanceId32537});
  const site=g.tiles['0,0'],road=g.tiles['1,0'];
  road.enemies=site.enemies.splice(0);
  Object.assign(site,{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor'],searchLimit:2,searchCount:0,revealed:true});
  Object.assign(road,{id:'L003',name:suppressed?'Woodland Clearing':'Dirt Road',terrain:suppressed?'Forest':'Road',revealed:true});
  g.searchDeck=[{id:'SD075',name:'Prepared Ambush',elig:['Forest','Road','Ruins']}];
  g.encDeck=[{id:'EN030',name:'Quiet Road',type:'Respite',a:'Recover 1 Health each',b:'One Hero may Rest'}];
 }});
 const file=path.join(dir,name+'.json');
 fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
 const join=async(hero,token)=>{
  const client=await connect(name,hero);
  await client.wait(client.send('JOIN',token?{rejoinToken3321:token}:{}),m=>m.type==='ROOM_STATE');
  return client;
 };
 const a=await join('Lyra'),b=await join('Aldric');
 assert.equal((await a.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const read=client=>client.canonical();
 const retreat=async(client,id)=>{
  const state=await read(client),c=state.data.game.campaign;
  const at=client.send('QUEST_RETREAT_1061',{id,baseRevision:state.revision,campaignId:c.instanceId32537,
   event:c.activeEvent,quest:c.currentQuest,day:c.day,questEpoch33626:0});
  return client.wait(at,m=>m.data?.id===id&&/^QUEST_RETREAT_1061_(ACK|REJECTED)$/.test(m.type));
 };
 const initial=(await read(a)).data;
 assert.equal(Ambush.blocked(initial.game),false);
 const drawn=await a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD075']});
 assert.equal(drawn.type,'EXPLORATION_COMMAND_ACK',drawn.data.reason);
 assert.equal(drawn.data.result.pending.card.id,'SD075');
 assert.equal((await read(a)).data.game.lyra.actions,initial.game.lyra.actions-1);
 const resolveSearch=()=>a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{id:'PREPARED-AMBUSH-SEARCH'});
 fs.mkdirSync(file+'.tmp');
 try{
  const rejected=await resolveSearch();
  assert.equal(rejected.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(rejected.data.reason,/could not be saved/);
  const state=(await read(b)).data;
  assert.equal(Ambush.blocked(state.game),false);
  assert.equal(state.explorationAuthority3305.pendingByHero.Lyra.card.id,'SD075');
 }finally{fs.rmdirSync(file+'.tmp')}
 const resolved=await resolveSearch();
 assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
 const {result}=resolved.data,pending=result.pending;
 assert.equal(result.preparedAmbush1061,true);
 assert.equal((await resolveSearch()).data.duplicate,true);
 if(suppressed){
  assert.deepEqual(result.suppressedTravelSearch,{cardId:'SD075',gold:0});
  assert.equal(pending,undefined);
 }else{
  assert.equal(result.directTravelSearch,'SD075');
  assert.equal(pending.card.id,'EN030');
  assert.equal(pending.worldModifier,2);
  assert.equal(pending.severity,pending.baseRoll+2);
  const quiet=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:pending.encounterSerial33621,
   encounterChoices1070:{rest:'decline'}});
  assert.equal(quiet.type,'EXPLORATION_COMMAND_ACK',quiet.data.reason);
 }
 const afterSearch=(await read(b)).data;
 assert.equal(Ambush.blocked(afterSearch.game),true);
 assert.deepEqual(afterSearch.game.encDiscard.map(c=>c.id),suppressed?[]:['EN030']);
 assert.deepEqual(afterSearch.game.encDeck.map(c=>c.id),suppressed?['EN030']:[]);
 assert.equal(afterSearch.game.tiles['0,0'].enemies.length,0);
 const retreatReason=suppressed?/Retreat is unavailable in this Quest/:/Prepared Ambush/;
 assert.match((await retreat(a,'AFTER-SEARCH')).data.reason,retreatReason);
 assert.match((await retreat(b,'ALLY-RETREAT-BLOCKED')).data.reason,retreatReason);
 const forged=copy(afterSearch);
 delete forged.game[Ambush.field];
 forged.game.heroKills3259={Lyra:5};
 forged.game.tiles['1,0'].enemies=[];
 assert.ok(await patch(b,forged));
 assert.equal(Ambush.blocked((await read(a)).data.game),true);
 const token=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(b.ws,'close');b.ws.close();await closed;
 const peer=await join('Aldric',token);
 assert.equal(Ambush.blocked((await read(peer)).data.game),true);
 const moved=await a.rpc('HERO_COMMAND','',{changes:[{hero:'Lyra',to:{x:1,y:0}}]});
 assert.equal(moved.type,'HERO_COMMAND_ACK',moved.data.reason);
 const current=(await read(a)).data.game;
 assert.equal(current.lyra.x,1);
 assert.equal(one(current).hp,2);
 const paid=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'basic-attack-payment'});
 assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
 const newHit=(damage,id)=>a.rpc('COMBAT_COMMAND','',{id,changes:damage.changes,enemyEvents1074:[damage.event]});
 const chip=damagePacket((await read(a)).data.game,1);
 const partial=await newHit(chip,'PREPARED-AMBUSH-PARTIAL-HIT');
 assert.equal(partial.type,'COMBAT_COMMAND_ACK',partial.data.reason);
 assert.equal(Ambush.blocked((await read(a)).data.game),true);
 const lethal=damagePacket((await read(a)).data.game,1);
 fs.mkdirSync(file+'.tmp');
 try{
  const rejected=await newHit(lethal,'PREPARED-AMBUSH-LETHAL-HIT');
  assert.equal(rejected.type,'COMBAT_COMMAND_REJECTED');
  assert.match(rejected.data.reason,/could not be saved/);
  assert.equal(Ambush.blocked((await read(peer)).data.game),true);
  assert.equal(one((await read(peer)).data.game).hp,1);
 }finally{fs.rmdirSync(file+'.tmp')}
 const defeated=await newHit(lethal,'PREPARED-AMBUSH-LETHAL-HIT');
 assert.equal(defeated.type,'COMBAT_COMMAND_ACK',defeated.data.reason);
 assert.equal(defeated.data.applied[0].hpAfter,0);
 assert.equal(Ambush.blocked((await read(peer)).data.game),false);
 assert.equal(Ambush.blocked(JSON.parse(fs.readFileSync(file,'utf8')).state.game),false);
 assert.ok(await patch(peer,afterSearch));
 assert.equal(Ambush.blocked((await read(a)).data.game),false);
 const afterDefeat=await retreat(a,'AFTER-REAL-DEFEAT');
 const withdrawn=(await read(peer)).data.game;
 if(suppressed){
  assert.equal(afterDefeat.type,'QUEST_RETREAT_1061_REJECTED');
  assert.match(afterDefeat.data.reason,retreatReason);
  assert.equal(withdrawn.campaign.downtime,false);
  t.diagnostic(JSON.stringify({quest,event,retainedEncounter:withdrawn.encDeck[0].id,lockSurvivedRejoin:true,
   survivingEnemyRetainedLock:true,defeatClearedLock:true,wholeQuestRetreatStillProhibited:true}));
 }else{
  assert.equal(afterDefeat.type,'QUEST_RETREAT_1061_ACK',afterDefeat.data.reason);
  assert.equal(withdrawn.campaign.downtime,true);
  assert.deepEqual(withdrawn.campaign.lastQuestOutcome,{quest,outcome:'Retreated',day:1});
 }
});

for(const condition of ['Bleeding',null])test(
 `SD075 ${condition?'clears from canonical Bleeding':'stays locked after an unproven disappearance'} during an authenticated round`,async()=>{
 const Ambush=require('../public/search-prepared-ambush-1061.js');
 const {a,b,name}=await room('E004',{enemy:{hp:1,max:1,conditions:condition?[condition]:[]},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  const origin=g.tiles['0,0'];
  Object.assign(origin,{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor'],searchLimit:2,searchCount:0,revealed:true});
  g.tiles['1,0'].enemies=origin.enemies.splice(0);
  g.searchDeck=[{id:'SD075',name:'Prepared Ambush',elig:['Forest','Road','Ruins']}];
  g.encDeck=[{id:'EN030',name:'Quiet Road',type:'Respite',a:'Recover 1 Health each',b:'One Hero may Rest',fixedSeverity:2}];
 }});
 const draw=await a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD075']});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 const search=await a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE');
 assert.equal(search.type,'EXPLORATION_COMMAND_ACK',search.data.reason);
 const pending=search.data.result.pending;
 assert.deepEqual([pending.fixedSeverity,pending.baseRoll,pending.severity,pending.worldModifier],[2,null,3,0]);
 const encounter=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{
  encounterSerial33621:pending.encounterSerial33621,encounterChoices1070:{rest:'decline'}});
 assert.equal(encounter.type,'EXPLORATION_COMMAND_ACK',encounter.data.reason);
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const state=copy((await a.canonical()).data),g=state.game;
 assert.equal(Ambush.blocked(g),true);
 const target=one(g),id=target.roomEnemyId3301;
 if(condition){
  const ticks=S.start(target,{token:'prepared-ambush-native-status-phase',round:g.round,maxHp:1,random:()=>0.5});
  assert.equal(ticks.alive,false);
  assert.equal(target.hp,0);
  assert.ok(ticks.events.some(event=>event.status==='Bleeding'&&event.amount===1));
 }
 g.tiles['1,0'].enemies=[];
 delete g[Ambush.field];
 Object.assign(g,{round:2,phase:'Hero Phase'});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,
  beforeDigest:job.beforeDigest,fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 const file=path.join(dir,name+'.json');
 fs.mkdirSync(file+'.tmp');
 try{
  assert.match((await commit()).data.reason,/Prepared Ambush phase could not be saved/);
  const kept=(await b.canonical()).data.game;
  assert.equal(Ambush.blocked(kept),true);
  assert.equal(one(kept).roomEnemyId3301,id);
 }finally{fs.rmdirSync(file+'.tmp')}
 const reply=await commit();
 assert.equal(reply.type,'ROUND_RESOLVE_ACK',reply.data.reason);
 const stored=(await b.canonical()).data.game;
 assert.equal(stored.round,2);
 assert.equal(stored.tiles['1,0'].enemies.length,0);
 assert.equal(Ambush.blocked(stored),!condition);
});

for(const scenario of [
 {site:'Ancient Ruins',id:'L005',terrain:'Ruins',hp:5,expectedHp:6,recovered:1},
 {site:'Ancient Ruins at maximum Health',id:'L005',terrain:'Ruins',hp:8,expectedHp:8,recovered:0},
 {site:'Ancient Crypt under Deathly Silence',id:'L032',terrain:'Crypt',hp:5,expectedHp:5,recovered:0},
 {site:'Forgotten Forge by its Ancient keyword',id:'L035',terrain:'Forge',hp:6,expectedHp:7,recovered:1},
])test(`SD095 settles its physical owned draw and recovery at ${scenario.site}`,{timeout:20000},async()=>{
 const name='ENEMY1074-'+(++roomSerial),card=(id,uid)=>({id,uid,name:uid});
 const game=fixture('E001',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  Object.assign(g.tiles['0,0'],{id:scenario.id,name:scenario.site,terrain:scenario.terrain,keywords:['Ancient'],
   searchLimit:2,searchCount:0,enemies:[],revealed:true});
  g.lyra.hp=scenario.hp;
  g.hp=9;
  g.hero.x=1;
  g.heroDeck=[card('H001-001','inscription-aldric')];
  g.lyraDeck=[card('H002-003','inscription-turn-one'),card('H002-004','inscription-turn-two'),
   card('H002-001','inscription-reward'),card('H002-002','inscription-next')];
  g.searchDeck=[{id:'SD095',name:'Old Kingdom Inscription',elig:['Ruins','Crypt','Ancient']}];
 }});
 const file=path.join(dir,name+'.json');
 fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
 const join=async(hero,token)=>{
  const client=await connect(name,hero);
  await client.wait(client.send('JOIN',token?{rejoinToken3321:token}:{}),m=>m.type==='ROOM_STATE');
  return client;
 };
 const owner=await join('Lyra'),ally=await join('Aldric');
 assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 assert.equal((await owner.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
 const draw=await owner.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD095']});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 assert.equal(draw.data.result.pending.card.id,'SD095');
 const before=(await ally.canonical()).data;
 assert.equal(before.game.lyra.actions,0);
 assert.equal(before.game.lyra.hp,scenario.hp);
 assert.deepEqual(before.game.lyraHand.map(c=>c.uid),['inscription-turn-one','inscription-turn-two']);
 assert.equal((await ally.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE')).type,'EXPLORATION_COMMAND_REJECTED');
 const resolve=()=>owner.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{id:`KINGDOM-INSCRIPTION-${scenario.id}`});
 if(scenario.recovered){
  fs.mkdirSync(file+'.tmp');
  try{
   const rejection=await resolve();
   assert.equal(rejection.type,'EXPLORATION_COMMAND_REJECTED');
   assert.match(rejection.data.reason,/could not be saved/);
   const unsaved=(await ally.canonical()).data;
   assert.equal(unsaved.explorationAuthority3305.pendingByHero.Lyra.card.id,'SD095');
   assert.equal(unsaved.game.lyra.hp,before.game.lyra.hp);
   assert.deepEqual(unsaved.game.lyraHand,before.game.lyraHand);
   assert.deepEqual(unsaved.game.lyraDeck,before.game.lyraDeck);
  }finally{fs.rmdirSync(file+'.tmp')}
 }
 const resolved=await resolve();
 assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
 const assertCanonical=state=>{
  assert.equal(state.lyra.hp,scenario.expectedHp);
  assert.equal(state.hp,9);
  assert.deepEqual(state.lyraHand.map(c=>c.uid),['inscription-turn-one','inscription-turn-two','inscription-reward']);
  assert.deepEqual(state.lyraDeck.map(c=>c.uid),['inscription-next']);
  assert.deepEqual(state.heroHand,[]);
  assert.deepEqual(state.heroDeck.map(c=>c.uid),['inscription-aldric']);
  assert.equal(state.lyra.actions,0);
  assert.equal(state.tiles['0,0'].searchCount,1);
 };
 assertCanonical((await ally.canonical()).data.game);
 assert.deepEqual(resolved.data.result.oldKingdomInscription1061,{drawn:1,recovered:scenario.recovered});
 assert.ok(resolved.data.heroState?.heroes?.Lyra);
 assert.equal((await resolve()).data.duplicate,true);
 assertCanonical(JSON.parse(fs.readFileSync(file,'utf8')).state.game);
 const restored=await ally.canonical();
 const stale=copy(restored.data);
 for(const key of ['lyraDeck','lyraHand','lyra'])stale.game[key]=copy(before.game[key]);
 assert.ok(await patch(ally,stale));
 assertCanonical((await owner.canonical()).data.game);
 const token=(await owner.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(owner.ws,'close');owner.ws.close();await closed;
 assertCanonical((await (await join('Lyra',token)).canonical()).data.game);
});

for(const scenario of [
 {encounter:'EN003',name:'Scout Patrol',recipient:'Aldric',scouts:1},
 {encounter:'EN003',name:'Scout Patrol',recipient:null,scouts:1},
 {encounter:'EN030',name:'Quiet Road',recipient:null,scouts:0},
])test(`SD074 settles ${scenario.name} before setup with ${scenario.scouts?scenario.recipient||'an explicit decline':'no Scout offer'}`,async()=>{
 const {a,b,name}=await room('E001',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  Object.assign(g.tiles['0,0'],{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor'],
   searchLimit:2,searchCount:0,enemies:[],revealed:true});
  g.hero.x=1;
  g.heroDeck=[{id:'H001-001',uid:'enemy-scouts-aldric',name:'Aldric’s own card'}];
  g.searchDeck=[{id:'SD074',name:'Enemy Scouts',elig:['Any Outdoor']}];
  g.encDeck=[{id:scenario.encounter,name:scenario.name,type:scenario.scouts?'Combat':'Respite',
   a:scenario.scouts?'Spawn 1 E004':'Recover 1 Health each',fixedSeverity:1}];
 }});
 const start=(await b.canonical()).data.game;
 const draw=await a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD074']});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 assert.equal(draw.data.result.pending.card.id,'SD074');
 const search=await a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE');
 assert.equal(search.type,'EXPLORATION_COMMAND_ACK',search.data.reason);
 const pending=search.data.result.pending;
 assert.ok(pending,'The paid Search must own the pending Travel Encounter');
 assert.equal(pending.card.id,scenario.encounter);
 assert.deepEqual(pending.enemyScouts1061,{owner:'Lyra',decision:null});
 const before=(await b.canonical()).data.game;
 assert.deepEqual(before.heroHand,[]);
 assert.deepEqual(before.tiles['0,0'].enemies,[]);
 assert.equal(before.lyra.actions,start.lyra.actions-1);
 assert.equal(before.tiles['0,0'].searchCount,1);
 const encounterSerial33621=pending.encounterSerial33621;
 const choose=(client,recipient,id)=>client.rpc('EXPLORATION_COMMAND','ENEMY_SCOUTS_CHOOSE_1061',
  {recipient,id,encounterSerial33621});
 const settle=client=>client.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621});
 let owner=a;
 if(scenario.scouts){
  assert.match((await settle(a)).data.reason,/Choose or decline/);
  assert.equal((await choose(b,'Aldric','ENEMY-SCOUTS-OTHER-OWNER')).type,'EXPLORATION_COMMAND_REJECTED');
  assert.match((await choose(a,'Invalid Hero','ENEMY-SCOUTS-INVALID-RECIPIENT')).data.reason,/Choose a living party Hero/);
  const file=path.join(dir,name+'.json'),decisionId='ENEMY-SCOUTS-DECISION';
  fs.mkdirSync(file+'.tmp');
  try{
   assert.match((await choose(a,scenario.recipient,decisionId)).data.reason,/could not be saved/);
   const retained=(await b.canonical()).data;
   assert.deepEqual(retained.game.heroHand,[]);
   assert.deepEqual(retained.game.heroDeck,before.heroDeck);
   assert.equal(retained.explorationAuthority3305.pendingByHero.Lyra.enemyScouts1061.decision,null);
  }finally{fs.rmdirSync(file+'.tmp')}
  const chosen=await choose(a,scenario.recipient,decisionId);
  assert.equal(chosen.type,'EXPLORATION_COMMAND_ACK',chosen.data.reason);
  assert.equal(chosen.data.result.recipient,scenario.recipient);
  assert.equal(chosen.data.result.drawn,Number(!!scenario.recipient));
  assert.equal(chosen.data.result.scouts,scenario.scouts);
  assert.equal((await choose(a,scenario.recipient,decisionId)).data.duplicate,true);
  assert.match((await choose(a,null,'ENEMY-SCOUTS-CONFLICT')).data.reason,/already saved/);
  const staged=(await b.canonical()).data;
  assert.deepEqual(staged.game.tiles['0,0'].enemies,[]);
  assert.deepEqual(staged.game.heroHand.map(card=>card.uid),scenario.recipient?['enemy-scouts-aldric']:[]);
  assert.deepEqual(staged.game.lyraHand,before.lyraHand);
  assert.deepEqual(staged.explorationAuthority3305.pendingByHero.Lyra.enemyScouts1061.decision,chosen.data.result);
  assert.equal(staged.game.lyra.actions,before.lyra.actions);
  const stale=copy(staged);
  stale.game.heroHand=[];stale.game.heroDeck=copy(before.heroDeck);
  assert.ok(await patch(b,stale));
  const key=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
  const closed=once(a.ws,'close');a.ws.close();await closed;
  owner=await connect(name,'Lyra');
  await owner.wait(owner.send('JOIN',{rejoinToken3321:key}),m=>m.type==='ROOM_STATE');
  const restored=(await owner.canonical()).data;
  assert.deepEqual(restored.game.heroHand,staged.game.heroHand);
  assert.deepEqual(restored.explorationAuthority3305.pendingByHero.Lyra.enemyScouts1061.decision,chosen.data.result);
 }else{
  assert.match((await choose(a,'Aldric','ENEMY-SCOUTS-NO-SCOUT')).data.reason,/Choose/);
 }
 const setup=await settle(owner);
 assert.equal(setup.type,'EXPLORATION_COMMAND_ACK',setup.data.reason);
 const after=(await b.canonical()).data;
 assert.equal(after.game.tiles['0,0'].enemies.filter(e=>W.enemyId(e)==='E004').length,scenario.scouts);
 assert.deepEqual(after.game.heroHand.map(card=>card.uid),scenario.recipient?['enemy-scouts-aldric']:[]);
 assert.equal(after.explorationAuthority3305.pendingByHero.Lyra,undefined);
});

for(const scenario of [
 {name:'help and bottom',mode:'bottom',gold:20,capability:true},
 {name:'help and keep on the final additional Action',mode:'keep',gold:20,capability:true,spentBeforeSearch:1},
 {name:'decline',mode:'leave',gold:0,capability:true},
 {name:'decline after the last Action',mode:'leave',gold:0,capability:false},
 {name:'help with an empty Encounter deck',mode:'empty',gold:20,capability:true},
])test(`SD076 settles one physical Wounded Hunter Search for ${scenario.name}`,{timeout:20000},async()=>{
 const deck=[
  {id:'EN030',name:'Quiet Road',uid:'hunter-quiet-copy',type:'Respite',fixedSeverity:1},
  {id:'EN003',name:'Scout Patrol',uid:'hunter-scout-copy',type:'Combat',fixedSeverity:1},
 ];
 const {a,b,name}=await room('E001',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  Object.assign(g.tiles['0,0'],{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor'],
   searchLimit:2,searchCount:0,enemies:[],revealed:true});
  g.gold=25;
  g.searchDeck=[{id:'SD076',uid:'hunter-physical-search',name:'Wounded Hunter',elig:['Forest','Hills','Road']}];
  g.encDeck=scenario.mode==='empty'?[]:deck;
 }});
 const spentBeforeSearch=scenario.spentBeforeSearch??(scenario.capability?0:2);
 if(spentBeforeSearch)assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-spentBeforeSearch})).type,'TURN_COMMAND_ACK');
 const before=(await b.canonical()).data.game;
 const draw=await a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD076']});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 assert.equal(draw.data.result.pending.card.uid,'hunter-physical-search');
 const held=(await b.canonical()).data.game;
 assert.equal(held.lyra.actions,before.lyra.actions-1);
 const resolve=(client,id,choice)=>client.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',
  {id,...(choice?{woundedHunterChoice1061:choice}:{})});
 const offer=await resolve(a,'WOUNDED-HUNTER-OFFER');
 assert.equal(offer.type,'EXPLORATION_COMMAND_ACK',offer.data.reason);
 assert.deepEqual(offer.data.result.woundedHunter1061,{stage:'offer',canHelp:scenario.capability});
 assert.equal((await resolve(b,'WOUNDED-HUNTER-OTHER-OWNER',{kind:'help'})).type,'EXPLORATION_COMMAND_REJECTED');
 let owner=a,completed;
 const file=path.join(dir,name+'.json');
 if(scenario.mode==='leave'){
  if(!scenario.capability)assert.match((await resolve(a,'WOUNDED-HUNTER-NO-ACTION',{kind:'help'})).data.reason,/additional general Action/);
  completed=await resolve(a,'WOUNDED-HUNTER-LEAVE',{kind:'leave'});
 }else{
  if(scenario.mode==='bottom'){
   fs.mkdirSync(file+'.tmp');
   try{
    assert.match((await resolve(a,'WOUNDED-HUNTER-PAID',{kind:'help'})).data.reason,/could not be saved/);
    const rollback=(await b.canonical()).data;
    assert.equal(rollback.game.gold,25);
    assert.equal(rollback.game.lyra.actions,held.lyra.actions);
    assert.equal(rollback.explorationAuthority3305.pendingByHero.Lyra.woundedHunter1061,undefined);
   }finally{fs.rmdirSync(file+'.tmp')}
  }
  const paid=await resolve(a,'WOUNDED-HUNTER-PAID',{kind:'help'});
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  assert.equal(paid.data.result.woundedHunter1061.gold,20);
  assert.equal(paid.data.turn.actions.Lyra,held.lyra.actions-1);
  assert.equal(paid.data.resource.resources.gold,45);
  if(scenario.mode==='empty'){
   assert.equal(paid.data.result.woundedHunter1061.stage,'done');
   completed=paid;
  }else{
   const inspection=paid.data.result.woundedHunter1061;
   assert.equal(inspection.stage,'inspect');
   assert.equal(inspection.card.uid,'hunter-quiet-copy');
   assert.equal((await resolve(a,'WOUNDED-HUNTER-PAID',{kind:'help'})).data.duplicate,true);
   assert.match((await resolve(a,'WOUNDED-HUNTER-WRONG-TOKEN',{kind:'bottom',token:'wrong'})).data.reason,/reserved top/);
   assert.match((await a.rpc('EXPLORATION_COMMAND','EXPLORE_REORDER_ENCOUNTER',{order:['EN003','EN030']})).data.reason,/Finish the Wounded Hunter inspection/);
   assert.match((await a.rpc('EXPLORATION_COMMAND','SEARCH_CANCEL')).data.reason,/Finish the paid Wounded Hunter/);
   const pending=(await b.canonical()).data;
   assert.equal(pending.game.tiles['0,0'].searchCount,0);
   assert.deepEqual(pending.game.encDeck,deck);
   assert.equal(pending.explorationAuthority3305.pendingByHero.Lyra.woundedHunter1061.token,inspection.token);
   const token=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
   const closed=once(a.ws,'close');a.ws.close();await closed;
   owner=await connect(name,'Lyra');
   await owner.wait(owner.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
   const restored=await resolve(owner,'WOUNDED-HUNTER-REJOIN-OFFER');
   assert.deepEqual(restored.data.result.woundedHunter1061,{stage:'inspect',token:inspection.token,card:deck[0]});
   if(scenario.mode==='bottom'){
    fs.mkdirSync(file+'.tmp');
    try{
     assert.match((await resolve(owner,'WOUNDED-HUNTER-INSPECTED',{kind:scenario.mode,token:inspection.token})).data.reason,/could not be saved/);
     const rollback=(await b.canonical()).data;
     assert.deepEqual(rollback.game.encDeck,deck);
     assert.equal(rollback.game.gold,45);
     assert.equal(rollback.explorationAuthority3305.pendingByHero.Lyra.woundedHunter1061.token,inspection.token);
    }finally{fs.rmdirSync(file+'.tmp')}
   }
   completed=await resolve(owner,'WOUNDED-HUNTER-INSPECTED',{kind:scenario.mode,token:inspection.token});
  }
 }
 assert.equal(completed.type,'EXPLORATION_COMMAND_ACK',completed.data.reason);
 assert.equal(completed.data.result.woundedHunter1061.stage,'done');
 const after=(await b.canonical()).data,closed=after.game;
 assert.equal(after.explorationAuthority3305.pendingByHero.Lyra,undefined);
 assert.equal(closed.gold,before.gold+scenario.gold);
 assert.equal(closed.lyra.actions,held.lyra.actions-Number(scenario.gold>0));
 assert.equal(closed.tiles['0,0'].searchCount,1);
 assert.deepEqual(closed.searchDeck,[]);
 assert.deepEqual(closed.partySearchDiscard1058.map(card=>card.uid),['hunter-physical-search']);
 const expectedDeck=scenario.mode==='empty'?[]:scenario.mode==='bottom'?[deck[1],deck[0]]:deck;
 assert.deepEqual(closed.encDeck,expectedDeck);
 assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')).state.game.encDeck,expectedDeck);
 assert.deepEqual(closed.encDiscard,[]);
});

for(const skipped of [false,true])test(`SD045 draws the searching Hero’s own card and bottoms Quiet Discovery with ${skipped?'a skipped card':'no skipped cards'}`,async()=>{
 const searchCards=[
  {id:'SD095',uid:'quiet-skipped',name:'Old Kingdom Inscription',elig:['Ruins','Crypt','Ancient']},
  {id:'SD045',uid:'quiet-physical-search',name:'Quiet Discovery',elig:['Any']},
  {id:'SD076',uid:'quiet-next-hunter',name:'Wounded Hunter',elig:['Forest','Hills','Road']},
  {id:'SD071',uid:'quiet-next-silence',name:'Unnatural Silence',elig:['Forest','Ruins','Cave']},
 ];
 const card=(id,uid)=>({id,uid,name:uid});
 const {a,b,name}=await room('E001',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  Object.assign(g.tiles['0,0'],{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor'],
   searchLimit:2,searchCount:0,enemies:[],revealed:true});
  g.hero.x=1;
  g.heroDeck=[card('H001-001','quiet-Aldric')];
  g.lyraDeck=[card('H002-003','quiet-turn-one'),card('H002-004','quiet-turn-two'),
   card('H002-001','quiet-draw'),card('H002-002','quiet-next')];
  g.searchDeck=searchCards.slice(skipped?0:1);
  g.partySearchDiscard1058=[{id:'SD010',uid:'quiet-existing-discard'}];
 }});
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
 const drawn=await a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD045','SD076','SD071']});
 assert.equal(drawn.type,'EXPLORATION_COMMAND_ACK',drawn.data.reason);
 assert.equal(drawn.data.result.pending.card.uid,'quiet-physical-search');
 assert.deepEqual(drawn.data.result.pending.skipped.map(c=>c.uid),skipped?['quiet-skipped']:[]);
 const initial=(await a.canonical()).data;
 assert.equal(initial.game.lyra.actions,0);
 assert.deepEqual(initial.game.lyraHand.map(c=>c.uid),['quiet-turn-one','quiet-turn-two']);
 assert.equal((await b.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE')).type,'EXPLORATION_COMMAND_REJECTED');
 const resolve=()=>a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{id:'QUIET-DISCOVERY-RESOLVE'});
 const file=path.join(dir,name+'.json');
 if(!skipped){
  fs.mkdirSync(file+'.tmp');
  try{
   assert.match((await resolve()).data.reason,/could not be saved/);
   const kept=(await b.canonical()).data;
   assert.deepEqual(kept.game.lyraHand,initial.game.lyraHand);
   assert.deepEqual(kept.game.searchDeck,initial.game.searchDeck);
   assert.equal(kept.explorationAuthority3305.pendingByHero.Lyra.card.uid,'quiet-physical-search');
  }finally{fs.rmdirSync(file+'.tmp')}
 }
 const open=await resolve();
 assert.equal(open.type,'EXPLORATION_COMMAND_ACK',open.data.reason);
 assert.deepEqual(open.data.result.quietDiscovery1061,{drawn:1});
 assert.ok(open.data.heroState?.heroes?.Lyra);
 assert.equal((await resolve()).data.duplicate,true);
 const result=(await b.canonical()).data.game;
 assert.deepEqual(result.lyraHand.map(c=>c.uid),['quiet-turn-one','quiet-turn-two','quiet-draw']);
 assert.deepEqual(result.lyraDeck.map(c=>c.uid),['quiet-next']);
 assert.deepEqual(result.heroDeck.map(c=>c.uid),['quiet-Aldric']);
 assert.equal(result.searchDeck.at(-1).uid,'quiet-physical-search');
 const prefix=result.searchDeck.slice(0,-1).map(c=>c.uid);
 assert.deepEqual(skipped?prefix.sort():prefix,skipped?['quiet-next-hunter','quiet-next-silence','quiet-skipped']:['quiet-next-hunter','quiet-next-silence']);
 assert.deepEqual(result.partySearchDiscard1058.map(c=>c.uid),['quiet-existing-discard']);
 assert.equal(result.tiles['0,0'].searchCount,1);
 assert.equal(result.lyra.actions,0);
 const after=(await b.canonical()).data,stale=copy(after);
 for(const key of ['lyraHand','lyraDeck','searchDeck'])stale.game[key]=copy(initial.game[key]);
 assert.ok(await patch(b,stale));
 const token=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(a.ws,'close');a.ws.close();await closed;
 const owner=await connect(name,'Lyra');
 await owner.wait(owner.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
 const restored=(await owner.canonical()).data.game;
 const disk=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 for(const g of [restored,disk]){
  assert.deepEqual(g.searchDeck,result.searchDeck);
  assert.deepEqual(g.lyraHand,result.lyraHand);
  assert.deepEqual(g.lyraDeck,result.lyraDeck);
 }
});

function villageScoutFixture(g){
 Object.assign(g.campaign,{currentQuest:'Q003',activeEvent:'WE001',questStatus:{Q003:'Available'}});
 Object.assign(g.tiles['0,0'],{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor'],
  searchLimit:2,searchCount:0,enemies:[],revealed:true});
 g.searchDeck=[{id:'SD081',name:'Village Scout',elig:['Any Outdoor']}];
}
const scoutTravel=(client,args={})=>client.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
 source:'Travel',origin:{x:0,y:0},worldModifier:1,...args});
const settleScoutTravel=(client,pending)=>client.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{
 encounterSerial33621:pending.encounterSerial33621,encounterChoices1070:{rest:'decline'}});
for(const fixed of [3,1])test(`SD081 spends one scoped reduction on the next fixed Travel Encounter at Severity ${fixed}`,async()=>{
 const Scout=require('../public/party-resource-extras-v1058.js');
 const {a,b,name}=await room('E001',{setup(g){
  villageScoutFixture(g);
  g.searchNextEncounterMod=-1;
  g.searchDeck.push({id:'SD061',name:'Fresh Goblin Tracks',elig:['Forest','Road']});
  g.encDeck=[
   {id:'EN028',name:'Hidden Trail',type:'Respite',fixedSeverity:7,uid:'scout-skip-receipt'},
   {id:'EN030',name:'Quiet Road',type:'Respite',fixedSeverity:fixed,uid:'scout-fixed-draw'},
   {id:'EN020',name:'Forest Shrine',type:'Respite',fixedSeverity:2,uid:'scout-unmodified-draw'},
   {id:'EN030',name:'Quiet Road',type:'Respite',uid:'legacy-rolled-draw'},
  ];
 }});
 const trail=await scoutTravel(a);
 assert.equal(trail.type,'EXPLORATION_COMMAND_ACK',trail.data.reason);
 assert.equal(trail.data.result.pending.card.uid,'scout-skip-receipt');
 const settled=await settleScoutTravel(a,trail.data.result.pending);
 assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
 const initial=(await a.canonical()).data.game;
 const search=await a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD081']});
 assert.equal(search.type,'EXPLORATION_COMMAND_ACK',search.data.reason);
 assert.equal(search.data.result.pending.card.id,'SD081');
 assert.equal((await b.canonical()).data.game.lyra.actions,initial.lyra.actions-1);
 assert.equal((await b.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE')).type,'EXPLORATION_COMMAND_REJECTED');
 const resolve=()=>a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{id:'SCOUT-RESOLVE'});
 const file=path.join(dir,name+'.json');
 fs.mkdirSync(file+'.tmp');
 try{
  const failed=await resolve();
  assert.match(failed.data.reason,/Village Scout step could not be saved/);
  const state=(await b.canonical()).data;
  assert.equal(Scout.villageScoutCount(state.game),0);
  assert.equal(state.explorationAuthority3305.pendingByHero.Lyra.card.id,'SD081');
 }finally{fs.rmdirSync(file+'.tmp')}
 const resolved=await resolve();
 assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
 assert.equal((await resolve()).data.duplicate,true);
 const armed=(await b.canonical()).data;
 assert.equal(Scout.villageScoutCount(armed.game),1);
 assert.equal(armed.game.tiles['0,0'].searchCount,1);
 const skipped=await scoutTravel(a);
 assert.equal(skipped.type,'EXPLORATION_COMMAND_ACK',skipped.data.reason);
 assert.equal(skipped.data.result.skipped,true);
 assert.equal(skipped.data.result.pending,undefined);
 assert.deepEqual((await b.canonical()).data.game.encDeck,armed.game.encDeck);
 assert.equal(Scout.villageScoutCount((await b.canonical()).data.game),1);
 const draw=()=>scoutTravel(a,{id:'SCOUT-TRAVEL'});
 fs.mkdirSync(file+'.tmp');
 try{
  const failed=await draw();
  assert.match(failed.data.reason,/Village Scout step could not be saved/);
  const state=(await b.canonical()).data;
  assert.equal(Scout.villageScoutCount(state.game),1);
  assert.equal(state.game.encDeck[0].uid,'scout-fixed-draw');
 }finally{fs.rmdirSync(file+'.tmp')}
 const first=await draw();
 assert.equal(first.type,'EXPLORATION_COMMAND_ACK',first.data.reason);
 const pending=first.data.result.pending;
 assert.equal(pending.card.uid,'scout-fixed-draw');
 assert.deepEqual([pending.severityMode,pending.baseRoll,pending.worldModifier,pending.fixedSeverity,pending.severity,
  pending.villageScoutReduction1061],['fixed',null,0,fixed,Math.max(1,fixed-1),1]);
 assert.equal((await draw()).data.duplicate,true);
 assert.equal(Scout.villageScoutCount(JSON.parse(fs.readFileSync(file,'utf8')).state.game),0);
 const canonical=(await b.canonical()).data.game;
 assert.equal(canonical.searchNextEncounterMod,-1);
 assert.equal(Scout.villageScoutCount(canonical),0);
 assert.ok(await patch(b,armed));
 assert.equal(Scout.villageScoutCount((await a.canonical()).data.game),0);
 const finished=await settleScoutTravel(a,pending);
 assert.equal(finished.type,'EXPLORATION_COMMAND_ACK',finished.data.reason);
 const second=await scoutTravel(a),next=second.data.result?.pending;
 assert.equal(second.type,'EXPLORATION_COMMAND_ACK',second.data.reason);
 assert.equal(next.card.uid,'scout-unmodified-draw');
 assert.deepEqual([next.severity,next.villageScoutReduction1061],[2,undefined]);
 const secondDone=await settleScoutTravel(a,next);
 assert.equal(secondDone.type,'EXPLORATION_COMMAND_ACK',secondDone.data.reason);
 assert.equal((await b.canonical()).data.game.searchNextEncounterMod,-1);
 const tracks=await a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD061']});
 assert.equal(tracks.type,'EXPLORATION_COMMAND_ACK',tracks.data.reason);
 const trackResult=await a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE');
 assert.equal(trackResult.type,'EXPLORATION_COMMAND_ACK',trackResult.data.reason);
 const rolled=trackResult.data.result.pending;
 assert.equal(rolled.card.uid,'legacy-rolled-draw');
 assert.deepEqual([rolled.severityMode,rolled.worldModifier,rolled.villageScoutReduction1061],['rolled',0,undefined]);
 assert.equal(rolled.severity,rolled.baseRoll);
 assert.equal((await b.canonical()).data.game.searchNextEncounterMod,0);
});

test('SD081 expires across a genuine room Round and cannot be reinstated by an old snapshot',async()=>{
 const Scout=require('../public/party-resource-extras-v1058.js');
 const {a,b}=await room('E001',{setup(g){
  villageScoutFixture(g);
  g.encDeck=[{id:'EN030',name:'Quiet Road',type:'Respite',fixedSeverity:3}];
 }});
 const draw=await a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD081']});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 const resolved=await a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE');
 assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
 const snapshot=(await a.canonical()).data;
 assert.equal(Scout.villageScoutCount(snapshot.game),1);
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const state=copy((await a.canonical()).data);
 assert.equal(state.game.villageScout1061.round,1);
 Object.assign(state.game,{round:2,phase:'Hero Phase',passedHeroes32521:{},activeHero:'Lyra',turnHero:null});
 delete state.game.roomAuthority3300;
 const advanced=await a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,
  beforeDigest:job.beforeDigest,fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.equal(advanced.type,'ROUND_RESOLVE_ACK',advanced.data.reason);
 const next=(await b.canonical()).data;
 assert.equal(next.game.round,2);
 assert.equal(next.game.villageScout1061,undefined);
 next.game.villageScout1061={...snapshot.game.villageScout1061,round:2};
 assert.ok(await patch(b,next));
 assert.equal((await a.canonical()).data.game.villageScout1061,undefined);
 const claimant=next.turnAuthority3300?.turnHero==='Aldric'?b:a;
 const claim=await claimant.rpc('TURN_COMMAND','CLAIM_TURN',{round:2});
 assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
 const encounter=await scoutTravel(claimant,{round:2});
 assert.equal(encounter.type,'EXPLORATION_COMMAND_ACK',encounter.data.reason);
 const pending=encounter.data.result.pending;
 assert.deepEqual([pending.severityMode,pending.severity,pending.villageScoutReduction1061],['fixed',3,undefined]);
});

for(const source of ['True Paths','Ancient Wisdom'])test(
 `SD081 preserves the one flat reduction when ${source} replaces the rolled Severity die`,async()=>{
 const Scout=require('../public/party-resource-extras-v1058.js');
 const {a,b}=await room('E001',{setup(g){
  villageScoutFixture(g);
  if(source==='True Paths')g.equipped.Lyra.Accessory=['EQ103'];
  else Object.assign(g.tiles['0,0'],{id:'L045',name:'Ancient Oak'});
  g.encDeck=[{id:'EN030',name:'Quiet Road',type:'Respite'}];
 }});
 const search=await a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD081']});
 assert.equal(search.type,'EXPLORATION_COMMAND_ACK',search.data.reason);
 const resolved=await a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE');
 assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
 const encountered=await scoutTravel(a);
 assert.equal(encountered.type,'EXPLORATION_COMMAND_ACK',encountered.data.reason);
 const initial=encountered.data.result.pending;
 assert.deepEqual([initial.severityMode,initial.fixedSeverity,initial.worldModifier,initial.villageScoutReduction1061],
  ['rolled',null,1,1]);
 assert.equal(initial.severity,initial.baseRoll);
 const choice={encounterSerial33621:initial.encounterSerial33621};
 let replaced;
 if(source==='True Paths'){
  const offer=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_REROLL',choice);
  assert.equal(offer.type,'EXPLORATION_COMMAND_ACK',offer.data.reason);
  replaced=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_KEEP',{...choice,keep:'reroll'});
  assert.equal(replaced.data.result?.pending.baseRoll,offer.data.result.pending.truePaths33621.reroll);
 }else{
  replaced=await a.rpc('EXPLORATION_COMMAND','ANCIENT_WISDOM_1061',choice);
  assert.equal(replaced.data.result?.pending.baseRoll,replaced.data.result?.ancientWisdom.rolled);
 }
 assert.equal(replaced.type,'EXPLORATION_COMMAND_ACK',replaced.data.reason);
 const pending=replaced.data.result.pending;
 assert.deepEqual([pending.severityMode,pending.worldModifier,pending.villageScoutReduction1061,pending.severity],
  ['rolled',1,1,pending.baseRoll]);
 assert.equal(Scout.villageScoutCount((await b.canonical()).data.game),0);
});

test('SD090 waits across the exact Scout Patrol and ignores a different Encounter Enemy',{timeout:20000},async()=>{
 const {a,b,name}=await room('E004',{setup(g,en){
  Object.assign(g.campaign,{currentQuest:'Q003',activeEvent:'WE001',questStatus:{Q003:'Available'}});
  Object.assign(g.tiles['0,0'],{id:'L001',name:'Forest Path',terrain:'Forest',searchLimit:1,searchCount:0,enemies:[],revealed:true});
  en.encounterToken='unrelated-scout';g.tiles['1,0'].enemies=[en];
  g.searchDeck=[{id:'SD090',name:'Missing Patrol',elig:['Forest']}];
  g.encDeck=[{id:'EN003',name:'Scout Patrol',type:'Combat',fixedSeverity:3,b:'2 E004'}];g.gold=100;
 }});
 const draw=await a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD090']});
 assert.equal(draw.data.result.pending.card.id,'SD090');
 const follow=await a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE'),p=follow.data.result.pending;
 assert.equal(p.card.id,'EN003');assert.equal(p.severity,3);
 const scouts=[1,2].map(n=>({tileKey:'0,0',clientSpawnId:'LINKED-SCOUT-'+n,enemy:{...copy(C.get('E004')),
  encounterToken:'native-linked-patrol',enemyId:'E004',roomSpawnNonce3306:'LINKED-SCOUT-'+n}}));
 const start=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:p.encounterSerial33621,spawnedEnemies:scouts});
 assert.equal(start.type,'EXPLORATION_COMMAND_ACK',start.data.reason);
 const file=path.join(dir,name+'.json');
 const observed=async()=>{const g=(await b.canonical()).data.game;return [g.gold,g.tiles['0,0'].enemies.filter(e=>e.hp>0).length,
  Object.values(g.searchTravelGold1061.entries)[0].status]};
 assert.deepEqual(await observed(),[100,2,'combat']);
 const first=await hit(a,5);
 assert.equal(first.ack.type,'COMBAT_COMMAND_ACK',first.ack.data.reason);
 assert.deepEqual(await observed(),[100,1,'combat']);
 const game=(await a.canonical()).data.game,packet=damagePacket(game,5),id='LINKED-PATROL-DEFEAT';
 const commit=()=>a.rpc('COMBAT_COMMAND','',{id,changes:packet.changes,enemyEvents1074:[packet.event]});
 fs.mkdirSync(file+'.tmp');
 try{
  assert.match((await commit()).data.reason,/could not be saved/);
  assert.deepEqual(await observed(),[100,1,'combat']);
 }finally{fs.rmdirSync(file+'.tmp')}
 const won=await commit();
 assert.equal(won.type,'COMBAT_COMMAND_ACK',won.data.reason);
 assert.deepEqual(await observed(),[135,0,'awarded']);
 assert.equal((await commit()).data.duplicate,true);
 const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(saved.gold,135);
 assert.equal(saved.tiles['1,0'].enemies[0].encounterToken,'unrelated-scout');
 assert.equal(Object.values(saved.searchTravelGold1061.entries)[0].defeatedIds.length,2);
});

for(const scenario of [{search:'SD090',name:'Missing Patrol',bonus:25},{search:'SD070',name:'Ransacked Wagon',bonus:15}])test(
 `${scenario.search} waits for the mandatory EN027 fixed-Severity Encounter after the ordinary Equipment draw`,{timeout:20000},async()=>{
 const {a,b,name}=await room('E001',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q007',activeEvent:'WE003',questStatus:{Q007:'Available'}});
  Object.assign(g.tiles['0,0'],{id:'L047',name:'Merchant Caravan',terrain:'Road',traits:['Outdoor','Caravan'],searchLimit:1,searchCount:0,enemies:[],revealed:true});
  g.searchDeck=[{id:scenario.search,name:scenario.name,elig:['Road']}];
  g.encDeck=[{id:'EN027',name:'Supply Wagon Wreck',type:'Discovery',d:'Gain 1 Equipment, then draw another Encounter and resolve it at 3-4 severity',fixedSeverity:7},
   {id:'EN030',name:'Quiet Road',type:'Respite',fixedSeverity:6,b:'One Hero may Rest without spending an Action',c:'All Heroes recover 1 Health and one Hero removes a Condition'}];
  g.gold=100;g.equipmentDecks={Rare:['EQ024']};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
 const draw=await a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:[scenario.search]});
 assert.equal(draw.data.result.pending.card.id,scenario.search);
 const first=(await a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE')).data.result.pending;
 assert.equal(first.card.id,'EN027');
 const wagon=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{id:'WRECK-EQUIPMENT',
  encounterSerial33621:first.encounterSerial33621,encounterChoices1070:{'wreck-equipment-hero':'Aldric'}});
 assert.equal(wagon.type,'EXPLORATION_COMMAND_ACK',wagon.data.reason);
 const second=wagon.data.result.pending;
 assert.equal(second.card.id,'EN030');assert.equal(second.severity,3);assert.equal(second.severityMode,'fixed');
 assert.equal(wagon.data.turn.pendingByHero.Lyra,true);
 let game=(await b.canonical()).data.game;
 assert.equal(game.gold,100);
 assert.equal(game.lyra.actions,0);
 assert.deepEqual(game.inventory.Aldric.filter(row=>row.id==='EQ024').map(row=>row.qty),[1]);
 assert.deepEqual(game.equipmentDecks.Rare,[]);
 assert.deepEqual(game.encDiscard,[]);
 const id='WRECK-FOLLOW-UP',command={id,encounterSerial33621:second.encounterSerial33621,encounterChoices1070:{rest:'decline'}};
 const file=path.join(dir,name+'.json');
 fs.mkdirSync(file+'.tmp');
 try{assert.match((await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).data.reason,/could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp')}
 assert.equal((await b.canonical()).data.game.gold,100);
 const done=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
 assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
 assert.equal((await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).data.duplicate,true);
 game=(await b.canonical()).data.game;
 assert.equal(game.gold,100+scenario.bonus);
 assert.deepEqual(game.encDiscard.map(card=>card.id).sort(),['EN027','EN030']);
 assert.equal(Object.values(game.searchTravelGold1061.entries)[0].encounterId,'EN027');
});

test('SD064 waits for the printed EN005 choice after its Wolf is defeated',{timeout:20000},async()=>{
 const {a,b}=await room('E001',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',activeEvent:'WE001',questStatus:{Q003:'Available'}});
  Object.assign(g.tiles['0,0'],{id:'L001',name:'Forest Path',terrain:'Forest',searchLimit:1,searchCount:0,enemies:[],revealed:true});
  g.searchDeck=[{id:'SD064',name:'Predator Signs',elig:['Forest','Cave','Hills']}];
  g.encDeck=[{id:'EN005',name:'Warg Hunt',type:'Beast',a:'1 E020',fixedSeverity:1}];g.gold=100;
 }});
 const draw=await a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD064']});
 assert.equal(draw.data.result.pending.card.id,'SD064');
 const pending=(await a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE')).data.result.pending;
 const start=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:pending.encounterSerial33621});
 assert.equal(start.type,'EXPLORATION_COMMAND_ACK',start.data.reason);
 assert.equal(one((await b.canonical()).data.game).enemyId,'E020');
 const won=await hit(a,25);
 assert.equal(won.ack.type,'COMBAT_COMMAND_ACK',won.ack.data.reason);
 const offered=(await b.canonical()).data.game;
 assert.equal(offered.gold,100);
 const choice=Object.values(offered.beastEncounterRewards1061)[0];
 assert.equal(choice.stage,'ready');
 const cmd={receipt:choice.id,choice:'gold',id:'WARG-HUNT-OWNED-REWARD'};
 assert.equal((await b.rpc('MECHANICS_COMMAND','CLAIM_BEAST_ENCOUNTER_1061',cmd)).type,'MECHANICS_COMMAND_REJECTED');
 const paid=await a.rpc('MECHANICS_COMMAND','CLAIM_BEAST_ENCOUNTER_1061',cmd);
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 assert.equal((await a.rpc('MECHANICS_COMMAND','CLAIM_BEAST_ENCOUNTER_1061',cmd)).data.duplicate,true);
 const settled=(await b.canonical()).data.game;
 assert.equal(settled.gold,135);
 assert.equal(Object.values(settled.searchTravelGold1061.entries)[0].amount,10);
});

test('SD090 holds across the authenticated round transition and late Flooded Crossing child',{timeout:20000},async()=>{
 const {a,b,name}=await room('E001',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q007',activeEvent:'WE003',questStatus:{Q007:'Available'}});
  Object.assign(g.tiles['0,0'],{id:'L004',name:'River Crossing',terrain:'Forest',traits:['Outdoor','Water'],searchLimit:1,searchCount:0,enemies:[],revealed:true});
  g.searchDeck=[{id:'SD090',name:'Missing Patrol',elig:['Forest','Road','Outpost']}];
  g.encDeck=[{id:'EN021',name:'Flooded Crossing',type:'Hazard',d:'1 E027 appears during crossing; all Heroes begin Slowed',fixedSeverity:7},
   {id:'EN030',name:'Quiet Road',type:'Respite',fixedSeverity:1,a:'Recover 1 Health each'}];g.gold=100;
 }});
 const draw=await a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD090']});
 assert.equal(draw.data.result.pending.card.id,'SD090');
 const pending=(await a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE')).data.result.pending;
 assert.equal(pending.card.id,'EN021');
 const resolved=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:pending.encounterSerial33621});
 assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
 assert.equal(one((await b.canonical()).data.game).enemyId,'E027');
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const jobAt=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(jobAt,m=>m.type==='ROUND_RESOLVE')).data;
 const state=copy((await a.canonical()).data);
 Object.assign(state.game,{round:2,phase:'Hero Phase',passedHeroes32521:{},activeHero:'Lyra',turnHero:null});
 delete state.game.roomAuthority3300;
 const finish={token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:job.round,state};
 const round=await a.wait(a.send('ROUND_RESOLVE_RESULT',finish),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.equal(round.type,'ROUND_RESOLVE_ACK',round.data.reason);
 const turn=await a.rpc('TURN_COMMAND','CLAIM_TURN',{round:2});
 assert.equal(turn.type,'TURN_COMMAND_ACK',turn.data.reason);
 let game=(await b.canonical()).data.game;
 assert.equal(game.gold,100);
 const packet=damagePacket(game,30);
 const kill=await a.rpc('COMBAT_COMMAND','',{round:2,changes:packet.changes,enemyEvents1074:[packet.event]});
 assert.equal(kill.type,'COMBAT_COMMAND_ACK',kill.data.reason);
 game=(await b.canonical()).data.game;
 assert.equal(game.gold,100);
 const crossing=require('../public/encounter-effects-v1070.js').hazardFollowUp(game);
 assert.ok(crossing);assert.equal(crossing.serial,pending.encounterSerial33621);
 const next=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{round:2,source:'Flooded Crossing Follow-up',
  origin:{crossingFollowUp1070:crossing.id}});
 assert.equal(next.type,'EXPLORATION_COMMAND_ACK',next.data.reason);
 assert.equal(next.data.result.pending.card.id,'EN030');
 assert.equal((await b.canonical()).data.game.gold,100);
 const follow={round:2,encounterSerial33621:next.data.result.pending.encounterSerial33621,id:'LATE-CROSSING-QUIET-ROAD'};
 const done=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',follow);
 assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
 const disk=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.equal(disk.gold,125);
 assert.deepEqual(disk.encDiscard.map(element=>element.id),['EN021','EN030']);
});

for(const tidal of [false,true])test(`Spell Reflection leaves the Owlbear hit, cancels Rending Claws and wounds the source${tidal?' before Stormwoven Tidal Pull':''} through rejoin`,async()=>{
 const Rule=require('../public/spell-reflection-1061.js');
 const Trident=require('../public/trident-of-the-tides-1061.js');
 const card={id:Rule.cardId,uid:'rending-claws-reflection',name:'Spell Reflection',cost:1,speed:'Reaction'};
 const {a,b,name}=await room('E028',{owner:'Aldric',peer:'Vaelis',setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Aldric','Vaelis'];g.activeHero='Aldric';g.tiles['1,0'].traits=['Arcane'];
  g.equipped.Vaelis={Weapon:'EQ019',Accessory:[]};g.inventory.Vaelis=[];
  if(tidal)g.equipped.Aldric={Weapon:Trident.id,Armor:'EQ090',Accessory:[]};
  g.heroRuntimeStates={Vaelis:{hp:7,maxHp:10,x:1,y:0,actions:1,conditions:[],deck:[],hand:[card],discard:[]}};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,enemy=one(game),enemyId=enemy.roomEnemyId3301;
 const activationToken=`${W.phaseToken(game)}:${W.uid(game,enemy)}:1`;
 const choiceId='REFLECT-RENDING-CLAWS',hit={id:activationToken+'/1',defender:'Aldric',before:12,after:7,heroKey:'0,0',sourceHp:18};
 const offer={cardUid:card.uid,enemyKey:'0,0',activationToken,ability:Rule.rendingClaws,targets:['Aldric'],hit};
 const send=(id,witness)=>a.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:job.phaseTxnId,targetId:'Vaelis',
  sourceHash1074:C.source.sha256,sourceUid:enemyId,spellReflection1061:witness});
 const reply=(id,witness)=>a.wait(send(id,witness),message=>message.data?.id===id);
 assert.equal((await reply('REFLECT-ZERO-HIT',{...offer,hit:{...hit,after:12}})).data.optionId,'decline');
 assert.equal((await reply('REFLECT-WRONG-TURN',{...offer,hit:{...hit,id:activationToken+'/2'}})).data.optionId,'decline');
 assert.equal((await reply('REFLECT-WRONG-TARGET',{...offer,hit:{...hit,defender:'Vaelis',heroKey:'1,0'}})).data.optionId,'decline');
 assert.equal((await reply('REFLECT-WRONG-HEALTH',{...offer,hit:{...hit,sourceHp:17}})).data.optionId,'decline');
 const offered=b.messages.length;send(choiceId,offer);
 const prompt=(await b.wait(offered,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===choiceId)).data;
 assert.equal(prompt.hero,'Vaelis');assert.equal(prompt.fallback,false);assert.match(prompt.prompt,/Owlbear.*Rending Claws.*Aldric/);
 const accepted=a.messages.length;b.send('ENEMY_CHOICE_RESPONSE1074',{id:choiceId,optionId:'reflect'});
 const proof=(await a.wait(accepted,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===choiceId)).data.spellReflection1061;
 assert.equal(proof.hitId,hit.id);
 assert.equal(proof.retaliation.hpAfter,16);
 assert.deepEqual(proof.retaliation.deepWounds,{enemyId,applied:true,wardSpent:false,rolls:{}});
 game.phase='World Phase';
 game.hp=hit.after;
 W.activationStart(game,enemy);
 const ctx=W.context(game,enemy),hitPlan=W.A.afterDamage(ctx,ctx.heroes.find(hero=>hero.id==='Aldric'),hit.before-hit.after);
 assert.deepEqual(Rule.groups(game,hitPlan,hit),[{ability:Rule.rendingClaws,targets:['Aldric']}]);
 assert.equal(Rule.play(game,proof),true);
 W.applyPlan(game,enemy,hitPlan,{filterEffects:(_,effects)=>effects.filter(effect=>effect.ability!==proof.ability)});
 assert.deepEqual(Rule.retaliate(game,enemy),proof.retaliation);
 game[Rule.proofField]={[choiceId]:proof};
 if(tidal){
  const stormId='STORMWOVEN-AFTER-REFLECTION',tidalId='TIDAL-AFTER-REFLECTION';
  const request=(id,details)=>a.send('ENEMY_CHOICE_REQUEST1074',{id,targetId:'Aldric',sourceUid:enemyId,
   phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,...details});
  const hpBefore=enemy.hp;
  const checkpoint={enemyId,round:1,heroHpBefore:hit.before,heroHpAfter:hit.after,heroKey:'0,0',enemyKey:'0,0',
   hitId:hit.id,enemyHpBefore:hpBefore,enemyHpAfter:hpBefore-1,beforeState:copy(enemy.enemyState1074),
   heroConditions:[],enemyConditions:copy(enemy.conditions)};
  const response=await a.wait(request(stormId,{stormwovenReprisal:checkpoint}),
   message=>message.type==='ENEMY_CHOICE_RESULT1074'&&message.data?.id===stormId);
  assert.equal(response.data.used,true);assert.equal(response.data.tidalPullOffered,true);
  const offered=await a.wait(request(tidalId,{phaseTidalPull1061:{sourceId:stormId}}),
   message=>message.type==='ENEMY_CHOICE_OFFER1074'&&message.data?.id===tidalId);
  assert.equal(offered.data.hero,'Aldric');assert.equal(offered.data.ability,'EQ034.TidalPull');
  const select={id:tidalId,optionId:'1,0'};
  assert.equal((await b.wait(b.send('ENEMY_CHOICE_RESPONSE1074',select),m=>m.data?.id===tidalId)).type,'ENEMY_CHOICE_REJECTED1074');
  const moved=await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',select),
   message=>message.type==='ENEMY_CHOICE_RESULT1074'&&message.data?.id===tidalId);
  assert.deepEqual(moved.data.phaseTidalPull1061,{enemyId,destination:'1,0',turn:activationToken});
  assert.equal(W.damageEnemy(game,enemy,1,{attackerId:'Aldric',attackerKind:'hero',isAttack:false,damageType:'Lightning'}).damage,1);
  W.markStormwoven(game,'Aldric');
  const move=Trident.record(game,'Aldric',enemy,{eventId:`${stormId}:tidal`,hpBefore,enemyTurn:activationToken});
  assert.ok(move);
  assert.equal(Trident.decide(game,'Aldric',{offerId:move.id,destination:'1,0'},{enemyTurn:activationToken}).moved,true);
  game[Trident.phaseProofField]={[stormId]:moved.data.phaseTidalPull1061};
 }
 Object.assign(game,{round:2,phase:'Hero Phase'});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 const [claws]=hitPlan.effects;
 assert.equal(W.apply(game,claws),true);
 assert.match((await commit()).data.reason,/canceled Enemy ability/);
 W.S.remove(W.S.body(game,'Aldric'),'Bleeding');
 W.state(game).effects=W.state(game).effects.filter(effect=>effect.ability!==proof.ability);
 const done=await commit();assert.equal(done.type,'ROUND_RESOLVE_ACK',done.data.reason);
 const saved=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.equal(saved.hp,7);
 assert.equal(W.S.has(W.S.body(saved,'Aldric'),'Bleeding'),false);
 assert.equal(one(saved).hp,tidal?15:16);
 assert.equal(W.find(saved,enemyId,false)?.key,tidal?'1,0':'0,0');
 assert.equal(one(saved).statusDurations33628.Bleeding.duration,'Until removed.');
 assert.equal(saved.heroRuntimeStates.Vaelis.discard[0].uid,card.uid);
 assert.equal(saved[Rule.proofField],undefined);
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const resumed=await connect(name,'Vaelis');
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 const joined=(await resumed.canonical()).data.game;
 assert.equal(joined.hp,7);
 assert.equal(one(joined).hp,tidal?15:16);
 assert.equal(W.find(joined,enemyId,false)?.key,tidal?'1,0':'0,0');
 assert.equal(one(joined).statusDurations33628.Bleeding.duration,'Until removed.');
});

for(const choice of ['keep','bottom'])test(`EN003 Scout Patrol authenticates the owner’s ${choice} after both canonical Scouts fall`,{timeout:20000},async()=>{
 const {a,b,name}=await room('E001',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',activeEvent:'WE001',questStatus:{Q003:'Available'}});
  Object.assign(g.tiles['0,0'],{id:'L001',name:'Forest Path',terrain:'Forest',enemies:[],revealed:true});
  g.encDeck=[{id:'EN003',name:'Scout Patrol',type:'Combat',fixedSeverity:3,b:'2 E004'},
   {id:'EN030',name:'Quiet Road',type:'Respite'},{id:'EN020',name:'Forest Shrine',type:'Discovery'}];
  g.gold=100;g.lootDeck=['LT066','LT076'];
 }});
 const draw=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0,hero:'Lyra'}});
 const pending=draw.data.result.pending;
 assert.equal(pending.card.id,'EN003');assert.equal(pending.severity,3);
 const starts=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:pending.encounterSerial33621});
 assert.equal(starts.type,'EXPLORATION_COMMAND_ACK',starts.data.reason);
 let game=(await b.canonical()).data.game;
 assert.deepEqual(game.tiles['0,0'].enemies.map(enemy=>enemy.enemyId),['E004','E004']);
 assert.equal(game.gold,100);
 const first=await hit(a,5);
 assert.equal(first.ack.type,'COMBAT_COMMAND_ACK',first.ack.data.reason);
 const waiting=(await b.canonical()).data.game;
 assert.equal(waiting.gold,100);
 assert.deepEqual(waiting.lootDeck,['LT066','LT076']);
 assert.equal((waiting.inventory?.Lyra||[]).some(item=>item.id==='LT076'),false);
 const last=await hit(a,5);
 assert.equal(last.ack.type,'COMBAT_COMMAND_ACK',last.ack.data.reason);
 game=(await b.canonical()).data.game;
 assert.equal(game.gold,110);
 const map={id:'LT076',kind:'loot',key:'loot:LT076',qty:1};
 assert.deepEqual(game.lootDeck,['LT066']);
 assert.deepEqual(game.inventory.Lyra.filter(item=>item.id==='LT076'),[map]);
 const chosen=require('../public/scout-patrol-1061.js').offer(game,'Lyra');
 assert.equal(chosen.top,'Quiet Road');
 const cmd={id:'SCOUT-PATROL-TOP-CARD',receipt:chosen.id,expected:chosen.expected,choice};
 const select=(actor,extra={})=>actor.rpc('EXPLORATION_COMMAND','SCOUT_PATROL_TOP_CARD_1061',{...cmd,...extra});
 assert.equal((await select(b)).type,'EXPLORATION_COMMAND_REJECTED');
 assert.equal((await select(a,{expected:'old'})).type,'EXPLORATION_COMMAND_REJECTED');
 const file=path.join(dir,name+'.json');
 fs.mkdirSync(file+'.tmp');
 try{assert.match((await select(a)).data.reason,/could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp')}
 game=(await b.canonical()).data.game;
 assert.equal(game.gold,110);
 assert.deepEqual(game.encDeck.map(card=>card.id),['EN030','EN020']);
 const paid=await select(a);
 assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
 assert.equal((await select(a)).data.duplicate,true);
 const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(saved.gold,110);
 assert.deepEqual(saved.lootDeck,['LT066']);
 assert.deepEqual(saved.inventory.Lyra.filter(item=>item.id==='LT076'),[map]);
 assert.deepEqual(saved.encDeck.map(card=>card.id),choice==='keep'?['EN030','EN020']:['EN020','EN030']);
 assert.equal(require('../public/scout-patrol-1061.js').offer(saved,'Lyra'),null);
});

for(const encounter of [{id:'EN003',name:'Scout Patrol'},{id:'EN026',name:"Chieftain's Scouts"}])test(
 `${encounter.id} ${encounter.name} saved escape leaves fixed Severity alone and modifies only the next rolled draw`,{timeout:20000},async()=>{
 const Patrol=require('../public/scout-patrol-1061.js'),Encounter=require('../public/encounter-effects-v1070.js');
 const name='SCOUT-ESCAPE-'+(++roomSerial);
 const game=fixture('E001',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',activeEvent:'WE001',questStatus:{Q003:'Available'}});
  Object.assign(g.tiles['0,0'],{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor','Forest'],enemies:[],revealed:true});
  g.encDeck=[
   {id:'EN030',name:'Quiet Road',type:'Respite',fixedSeverity:1,a:'Recover 1 Health each'},
   {id:'EN028',name:'Hidden Trail',type:'Discovery'},
   {id:'EN028',name:'Hidden Trail',type:'Discovery'},
  ];
 }});
 const pending={hero:'Lyra',encounterSerial33621:1,severity:1,source:'Travel',
  card:{...encounter,type:'Combat'},origin:{x:0,y:0,hero:'Lyra'}};
 const first=Encounter.resolve(game,pending,{}, {makeEnemy:id=>({...C.get(id),type:id,enemyId:id})}).game;
 first.tiles['0,0'].enemies=[];
 Patrol.settle(first);
 assert.equal(Patrol.rollBonus(first),1);
 first.adventureStarted32723=true;
 const file=path.join(dir,name+'.json');
 fs.writeFileSync(file,JSON.stringify({room:name,state:{game:first,adventureStarted32723:true}}));
 const owner=await connect(name,'Lyra');
 await owner.wait(owner.send('JOIN',{}),message=>message.type==='ROOM_STATE');
 assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const draw=()=>owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',worldModifier:1,origin:{x:0,y:0,hero:'Lyra'}});
 const resolve=(pending)=>owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',
  {encounterSerial33621:pending.encounterSerial33621,hiddenTrail1067:{choice:'keep'}});
 const fixed=(await draw()).data.result.pending;
 assert.equal(fixed.severity,1);assert.equal(fixed.severityMode,'fixed');
 assert.equal(Patrol.rollBonus((await owner.canonical()).data.game),1);
 assert.equal((await resolve(fixed)).type,'EXPLORATION_COMMAND_ACK');
 fs.mkdirSync(file+'.tmp');
 try{assert.match((await draw()).data.reason,/could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp')}
 assert.equal(Patrol.rollBonus((await owner.canonical()).data.game),1);
 const rolled=(await draw()).data.result.pending;
 assert.equal(rolled.severity,rolled.baseRoll+2);assert.equal(rolled.worldModifier,2);
 assert.equal(Patrol.rollBonus((await owner.canonical()).data.game),0);
 const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(Patrol.rollBonus(saved),0);
});

test('EQ016 Reckless Assault makes one owned paid Attack persist the Health cost and bonus together',async()=>{
 const {a,b,name}=await room('E001',{enemy:{hp:20},setup(g){g.equipped.Lyra.Weapon='EQ016'}});
 const canonical=async(client=a)=>(await client.canonical()).data.game;
 const before=await canonical();
 const packet=damagePacket(before,3,{attackerKind:'hero',recklessAssault1061:true});
 const command={id:'berserker-reckless-owned-attack',changes:packet.changes,enemyEvents1074:[packet.event]};
 assert.equal(packet.heroDelta,-1);
 assert.equal(packet.event.afterDamage,5);
 assert.match((await a.rpc('COMBAT_COMMAND','',command)).data.reason,/Reckless Assault needs a paid Attack/);
 assert.equal((await b.rpc('COMBAT_COMMAND','',command)).type,'COMBAT_COMMAND_REJECTED');
 const pay=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'reckless-assault-attack-payment',
  recklessAssault1061:true,combatPending33621:true});
 assert.equal(pay.type,'TURN_COMMAND_ACK',pay.data.reason);
 const afterPay=await canonical();
 assert.equal(afterPay.lyra.actions,before.lyra.actions-1);
 assert.equal(afterPay.lyra.hp,before.lyra.hp);
 assert.equal(one(afterPay).hp,one(before).hp);
 const blocked=path.join(dir,name+'.json.tmp');
 fs.mkdirSync(blocked);
 try{assert.match((await a.rpc('COMBAT_COMMAND','',command)).data.reason,/Reckless Assault damage could not be saved/)}
 finally{fs.rmdirSync(blocked)}
 const rollback=await canonical(b);
 assert.equal(rollback.lyra.hp,before.lyra.hp);
 assert.equal(one(rollback).hp,one(before).hp);
 const accept=await a.rpc('COMBAT_COMMAND','',command);
 assert.equal(accept.type,'COMBAT_COMMAND_ACK',accept.data.reason);
 const after=await canonical(b);
 assert.equal(after.lyra.hp,before.lyra.hp-1);
 assert.equal(one(after).hp,one(before).hp-5);
 assert.equal((await a.rpc('COMBAT_COMMAND','',command)).data.duplicate,true);
 const costs={changes:[{hero:'Lyra',hpDelta:-1}],enemyDamageEvents1074:[{hero:'Lyra',hpDelta:-1,eventId:packet.eventId}]};
 const receipt=await a.rpc('HERO_COMMAND','',costs);
 assert.equal(receipt.type,'HERO_COMMAND_ACK',receipt.data.reason);
 assert.equal((await canonical()).lyra.hp,after.lyra.hp);
 const second=damagePacket(after,3,{attackerKind:'hero',recklessAssault1061:true});
 const unearned=await a.rpc('COMBAT_COMMAND','',{changes:second.changes,enemyEvents1074:[second.event]});
 assert.match(unearned.data.reason,/Reckless Assault needs a paid Attack/);
 const persisted=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.equal(persisted.lyra.hp,after.lyra.hp);
 assert.equal(one(persisted).hp,one(after).hp);

 const closed=once(a.ws,'close');a.ws.terminate();await closed;
 const rejoined=await connect(name,'Lyra');await rejoined.wait(rejoined.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const saved=await canonical(rejoined);
 assert.equal(saved.lyra.hp,after.lyra.hp);
 assert.equal(one(saved).hp,one(after).hp);
});

test('EQ016 Heavy Weapon prevents authenticated Shield equip until the Greataxe is carried',async()=>{
 const name='ENEMY1074-GREATAXE-SHIELD',file=path.join(dir,name+'.json'),game=fixture('E001');
 const outcome={quest:'Q003',day:1,outcome:'Completed'};
 Object.assign(game.campaign,{currentQuest:'Q003',downtime:true,day:2,questStatus:{Q003:'Completed'},
  history:[outcome],lastQuestOutcome:outcome,serviceAccess:{L000:true}});
 game.questTransitionAuthority33626={epoch:4};
 game.tiles={'0,0':{id:'L000',name:'Stonebrook',revealed:true,enemies:[]}};
 const equipment=id=>({id,key:'equipment:'+id,kind:'equipment',qty:1});
 game.inventory.Lyra=[equipment('EQ078')];
 game.equipped.Lyra={Weapon:'EQ016',Offhand:null,Armor:null,Shield:null,Accessory:[]};
 fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
 const a=await connect(name,'Lyra'),b=await connect(name,'Aldric');
 for(const client of [a,b])await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const snapshot=(await a.wait(a.send('REQUEST_RESOURCE_STATE',{}),packet=>packet.type==='RESOURCE_STATE')).data;
 const resources=copy(snapshot.resources);
 for(const field of ['goldLedger1067','lore','evidence','partyResources1058','mechanics33621','extraTurns33621','activeMerchant'])delete resources[field];
 resources.inventory.Lyra=[];
 resources.equipped.Lyra.Shield='EQ078';
 const command={questEpoch33626:4,baseSeq:snapshot.seq,resources};
 const rejected=await a.rpc('RESOURCE_COMMAND','',command);
 assert.equal(rejected.type,'RESOURCE_COMMAND_REJECTED');
 assert.match(rejected.data.reason,/Two-Handed Weapon/);
 assert.deepEqual(rejected.data.resource.resources.inventory.Lyra,game.inventory.Lyra);
 resources.inventory.Lyra=[equipment('EQ016')];
 resources.equipped.Lyra.Weapon=null;
 const accepted=await a.rpc('RESOURCE_COMMAND','',command);
 assert.equal(accepted.type,'RESOURCE_COMMAND_ACK',accepted.data.reason);
 for(const state of [(await b.canonical()).data.game,JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
  assert.equal(state.equipped.Lyra.Shield,'EQ078');
  assert.equal(state.equipped.Lyra.Weapon,null);
  assert.deepEqual(state.inventory.Lyra,resources.inventory.Lyra);
  assert.equal(state.gold,game.gold);
 }
});

test('EQ077 Quick Block saves its first Attack reduction through phase rollback and room rejoin',async()=>{
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:'Lyra',setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Aldric','Lyra'];g.activeHero='Aldric';g.lyra.x=2;
  g.equipped.Aldric.Shield='EQ077';
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game;
 game.phase='World Phase';
 const enemy=one(game);
 W.activationStart(game,enemy);
 const context=W.context(game,enemy),plan=W.A.actionPlan(context,W.B.chooseTarget(context));
 assert.ok(plan.attacks.some(attack=>attack.targetId==='Aldric'));
 assert.equal(S.heroDamage(game,'Aldric',2,{label:'Attack-shaped hazard'}),2);
 assert.equal(S.heroDamage(game,'Aldric',1,{isAttack:true,meleeAttack:true}),0);
 assert.equal(S.heroDamage(game,'Aldric',3,{isAttack:true,meleeAttack:true}),3);
 assert.equal(game.armorDefense1061.rounds.EQ077,1);
 Object.assign(game,{round:2,phase:'Hero Phase'});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/Wooden Buckler could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 const rolledBack=(await b.canonical()).data.game;
 assert.equal(rolledBack.hp,12);
 assert.equal(rolledBack.armorDefense1061,undefined);
 const done=await commit();assert.equal(done.type,'ROUND_RESOLVE_ACK',done.data.reason);
 const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(saved.hp,7);
 assert.equal(saved.armorDefense1061.rounds.EQ077,1);
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const resumed=await connect(name,'Lyra');
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 const joined=(await resumed.canonical()).data.game;
 assert.equal(joined.hp,7);
 assert.equal(joined.armorDefense1061.rounds.EQ077,1);
 assert.equal(S.heroDamage(joined,'Aldric',2,{isAttack:true,rangedAttack:true}),1);
 assert.equal(joined.armorDefense1061.rounds.EQ077,2);
});

for(const fixed of [true,false])test(`EN026 Chieftain's Scouts resolves ${fixed?'fixed':'rolled'} Severity and clears any outstanding +1 on victory`,{timeout:20000},async()=>{
 const {a,b,name}=await room('E001',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',activeEvent:'WE001',questStatus:{Q003:'Available'}});
  Object.assign(g.tiles['0,0'],{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor','Forest'],enemies:[],revealed:true});
  const respite={id:'EN030',name:'Quiet Road',type:'Respite',fixedSeverity:7,d:'All Heroes recover 2 Health, then next Travel Encounter roll gains +1'};
  const scouts={id:'EN026',name:"Chieftain's Scouts",type:'Combat / Ongoing',a:'1 E004',b:'2 E004',c:'1 E011 + 1 E004',d:'1 E018 + 2 E004'};
  if(fixed)scouts.fixedSeverity=3;
  g.encDeck=[respite,copy(respite),scouts,{id:'EN028',name:'Hidden Trail',type:'Discovery'}];
  g.gold=100;
 }});
 const draw=()=>a.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',worldModifier:1,origin:{x:0,y:0,hero:'Lyra'}});
 const resolve=(pending)=>a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:pending.encounterSerial33621});
 for(let copies=1;copies<=2;copies++){
  const quiet=(await draw()).data.result.pending;
  assert.equal(quiet.card.id,'EN030');assert.equal(quiet.severity,7);
  const outcome=await resolve(quiet);
  assert.equal(outcome.type,'EXPLORATION_COMMAND_ACK',outcome.data.reason);
  assert.equal((await b.canonical()).data.game.searchNextEncounterMod,copies);
 }
 const scouts=(await draw()).data.result.pending;
 assert.equal(scouts.card.id,'EN026');
 if(fixed){
  assert.equal(scouts.severity,3);assert.equal(scouts.worldModifier,0);
 }else{
  assert.equal(scouts.severity,scouts.baseRoll+3);assert.equal(scouts.worldModifier,3);
 }
 const opened=await resolve(scouts);
 assert.equal(opened.type,'EXPLORATION_COMMAND_ACK',opened.data.reason);
 let game=(await b.canonical()).data.game;
 const expected=scouts.severity<=2?['E004']:scouts.severity<=4?['E004','E004']:
  scouts.severity<=6?['E011','E004']:['E018','E004','E004'];
 assert.deepEqual(game.tiles['0,0'].enemies.map(enemy=>enemy.enemyId),expected);
 assert.equal(game.searchNextEncounterMod,fixed?2:0);assert.equal(game.gold,100);
 assert.equal(game.encDiscard.some(card=>card.id==='EN026'),false);
 for(let remaining=expected.length;remaining>1;remaining--){
  const hitResult=await hit(a,40);
  assert.equal(hitResult.ack.type,'COMBAT_COMMAND_ACK',hitResult.ack.data.reason);
  game=(await b.canonical()).data.game;
  assert.equal(game.tiles['0,0'].enemies.length,remaining-1);
  assert.equal(game.searchNextEncounterMod,fixed?2:0);
  assert.equal(game.gold,100);
 }
 const packet=damagePacket((await b.canonical()).data.game,40);
 const command={id:'CHIEFTAINS-SCOUTS-LAST',changes:packet.changes,enemyEvents1074:[packet.event]};
 const finalHit=()=>a.rpc('COMBAT_COMMAND','',command);
 const file=path.join(dir,name+'.json');
 fs.mkdirSync(file+'.tmp');
 try{
  assert.match((await finalHit()).data.reason,/could not be saved/);
  game=(await b.canonical()).data.game;
  assert.equal(game.gold,100);
  assert.equal(game.tiles['0,0'].enemies.length,1);
  assert.equal(game.searchNextEncounterMod,fixed?2:0);
 }finally{fs.rmdirSync(file+'.tmp')}
 const won=await finalHit();
 assert.equal(won.type,'COMBAT_COMMAND_ACK',won.data.reason);
 assert.equal((await finalHit()).data.duplicate,true);
 game=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(game.gold,120);
 assert.deepEqual(game.encDiscard.map(card=>card.id),['EN030','EN030','EN026']);
 assert.equal(game.searchNextEncounterMod,0);
 const follow=(await draw()).data.result.pending;
 assert.equal(follow.card.id,'EN028');
 assert.equal(follow.severity,follow.baseRoll+1);assert.equal(follow.worldModifier,1);
});

test('EQ081 Layered Padding saves its first Physical reduction through phase rollback and rejoin',async()=>{
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:'Lyra',setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Aldric','Lyra'];g.activeHero='Aldric';g.lyra.x=2;
  g.equipped.Aldric.Armor='EQ081';
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,enemy=one(game);
 game.phase='World Phase';
 W.activationStart(game,enemy);
 const context=W.context(game,enemy),plan=W.A.actionPlan(context,W.B.chooseTarget(context));
 const attack=plan.attacks.find(attack=>attack.targetId==='Aldric');
 const damageType=W.enemyAttackDamageType1061(enemy,attack);
 assert.equal(damageType,'Physical');
 assert.equal(S.heroDamage(game,'Aldric',2,{damageType:'Nature'}),2);
 assert.equal(S.heroDamage(game,'Aldric',1,{isAttack:true,meleeAttack:true,damageType}),0);
 assert.equal(S.heroDamage(game,'Aldric',3,{damageType}),3);
 assert.equal(game.armorDefense1061.rounds.EQ081,1);
 Object.assign(game,{round:2,phase:'Hero Phase'});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/Padded Gambeson could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 const rolledBack=(await b.canonical()).data.game;
 assert.equal(rolledBack.hp,12);
 assert.equal(rolledBack.armorDefense1061,undefined);
 const done=await commit();assert.equal(done.type,'ROUND_RESOLVE_ACK',done.data.reason);
 const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(saved.hp,7);
 assert.equal(saved.armorDefense1061.rounds.EQ081,1);
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const resumed=await connect(name,'Lyra');
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 const joined=(await resumed.canonical()).data.game;
 assert.equal(joined.hp,7);
 assert.equal(joined.armorDefense1061.rounds.EQ081,1);
 assert.equal(S.heroDamage(joined,'Aldric',2,{damageType}),1);
 assert.equal(joined.armorDefense1061.rounds.EQ081,2);
});

test('EQ081 prevents the printed Physical Bleeding tick at the actual room Hero activation',async()=>{
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:'Lyra',setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Aldric','Lyra'];g.activeHero='Aldric';
  g.conditions=['Bleeding','Poisoned'];g.equipped.Aldric.Armor='EQ081';
 }});
 const game=(await a.canonical()).data.game;
 assert.equal(game.hp,11);
 assert.equal(S.has(game,'Bleeding'),true);
 assert.equal(S.has(game,'Poisoned'),true);
 assert.equal(game.armorDefense1061.rounds.EQ081,1);
 const saved=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.equal(saved.hp,11);
 assert.equal(saved.armorDefense1061.rounds.EQ081,1);
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const resumed=await connect(name,'Lyra');
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 const rejoined=(await resumed.canonical()).data.game;
 assert.equal(rejoined.hp,11);
 assert.equal(rejoined.armorDefense1061.rounds.EQ081,1);
});

test('EQ016 Reckless Assault uses Aldric’s own free Heroic Charge Attack without another Action',async()=>{
 const card=grantCard('H001-020','greataxe-heroic-charge');
 const r=await room('E001',{enemy:{hp:20},setup(g,enemy){
  g.heroHand=[card];g.equipped.Aldric.Weapon='EQ016';
  g.tiles['0,0'].enemies=[];g.tiles['1,0'].enemies=[enemy];
 }});
 const c=await aldricTurn(r),canonical=async(client=c)=>(await client.canonical()).data.game;
 const grant=chargeGrant(card.uid,'reckless-charge'),before=await canonical();
 const forgedBeforePayment=await hit(c,3,{attackerId:'Aldric',attackerKind:'hero',grant,recklessAssault1061:true});
 assert.equal(forgedBeforePayment.ack.type,'COMBAT_COMMAND_REJECTED');
 const paid=await payCharge(c,grant);
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 const withCardPayment=await canonical();
 await chooseCharge(c,HeroicCharge.selfAttackAbility);
 const packet=damagePacket(withCardPayment,3,{attackerId:'Aldric',attackerKind:'hero',grant,recklessAssault1061:true});
 const command={id:'reckless-heroic-charge-attack',changes:packet.changes,enemyEvents1074:[packet.event]};
 assert.equal(packet.trial.hp,before.hp-1);
 assert.equal(packet.event.afterDamage,5);
 assert.equal((await r.a.rpc('COMBAT_COMMAND','',command)).type,'COMBAT_COMMAND_REJECTED');
 assert.equal(withCardPayment.actions,before.actions-card.cost);
 assert.equal(withCardPayment.hp,before.hp);
 assert.equal(withCardPayment.enemyRules1074.heroActionSpends?.Aldric?.recklessAssaultPaid1061,undefined);
 const blocked=path.join(dir,r.name+'.json.tmp');fs.mkdirSync(blocked);
 try{assert.match((await c.rpc('COMBAT_COMMAND','',command)).data.reason,/could not be saved/)}
 finally{fs.rmdirSync(blocked)}
 const rollback=await canonical(r.a);
 assert.equal(rollback.hp,before.hp);
 assert.equal(one(rollback).hp,one(before).hp);
 assert.deepEqual(rollback.enemyRules1074.grantAttackUses,withCardPayment.enemyRules1074.grantAttackUses);
 const ack=await c.rpc('COMBAT_COMMAND','',command);
 assert.equal(ack.type,'COMBAT_COMMAND_ACK',ack.data.reason);
 const after=await canonical(r.a);
 assert.equal(after.hp,before.hp-1);
 assert.equal(after.actions,before.actions-card.cost);
 assert.equal(after.lyra.actions,before.lyra.actions);
 assert.equal(one(after).hp,one(before).hp-5);
 const [use]=Object.values(after.enemyRules1074.grantAttackUses);
 assert.equal(use.cost,card.cost);
 assert.deepEqual(Object.keys(use.attackers),['Aldric']);
 const healthReceipt=await c.rpc('HERO_COMMAND','',{changes:[{hero:'Aldric',hpDelta:-1}],
  enemyDamageEvents1074:[{hero:'Aldric',eventId:packet.eventId,hpDelta:-1}]});
 assert.equal(healthReceipt.type,'HERO_COMMAND_ACK',healthReceipt.data.reason);
 assert.equal((await canonical()).hp,after.hp);
 assert.equal((await c.rpc('COMBAT_COMMAND','',command)).data.duplicate,true);
 const duplicate=damagePacket(after,3,{attackerId:'Aldric',attackerKind:'hero',grant,recklessAssault1061:true});
 const replay=await c.rpc('COMBAT_COMMAND','',{changes:duplicate.changes,enemyEvents1074:[duplicate.event]});
 assert.equal(replay.type,'COMBAT_COMMAND_REJECTED');
 const persisted=JSON.parse(fs.readFileSync(path.join(dir,r.name+'.json'),'utf8')).state.game;
 assert.equal(persisted.hp,after.hp);
 assert.equal(persisted.actions,after.actions);
 const disconnected=once(c.ws,'close');c.ws.terminate();await disconnected;
 const rejoined=await connect(r.name,'Aldric');
 await rejoined.wait(rejoined.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const joined=await canonical(rejoined);
 assert.equal(joined.hp,after.hp);
 assert.equal(one(joined).hp,one(after).hp);
 assert.deepEqual(joined.enemyRules1074.grantAttackUses,after.enemyRules1074.grantAttackUses);
});

test('EQ016 refuses a sponsor’s Reckless Assault choice for an allied Heroic Charge Attack',async()=>{
 const card=grantCard('H001-020','allied-greataxe-heroic-charge');
 const r=await room('E001',{enemy:{hp:20},setup(g,enemy){
  g.heroHand=[card];g.equipped.Lyra.Weapon='EQ016';
  g.tiles['0,0'].enemies=[];g.tiles['1,0'].enemies=[enemy];
 }}),c=await aldricTurn(r);
 const grant=chargeGrant(card.uid,'allied-reckless-charge');
 const paid=await payCharge(c,grant,['Lyra']);
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 await chooseCharge(c,HeroicCharge.selfAttackAbility,'decline');
 await chooseCharge(r.a,HeroicCharge.allyAttackAbility);
 const before=(await c.canonical()).data.game;
 const packet=damagePacket(before,3,{attackerKind:'hero',grant,recklessAssault1061:true});
 const rejected=await c.rpc('COMBAT_COMMAND','',{changes:packet.changes,enemyEvents1074:[packet.event]});
 assert.equal(rejected.type,'COMBAT_COMMAND_REJECTED');
 assert.match(rejected.data.reason,/Reckless Assault needs a paid Attack/);
 const ordinary=damagePacket(before,3,{attackerKind:'hero',grant});
 const accepted=await c.rpc('COMBAT_COMMAND','',{changes:ordinary.changes,enemyEvents1074:[ordinary.event]});
 assert.equal(accepted.type,'COMBAT_COMMAND_ACK',accepted.data.reason);
 const after=(await r.a.canonical()).data.game;
 assert.equal(after.lyra.hp,before.lyra.hp);
 assert.equal(after.lyra.actions,before.lyra.actions);
 assert.equal(after.actions,before.actions);
 assert.equal(one(after).hp,one(before).hp-3);
});

for(const scenario of [
 {severity:1,enemies:[],item:'EQ097',price:55},
 {severity:3,enemies:['E001'],item:'EQ004',price:125},
 {severity:5,enemies:['E001','E001','E004'],item:'EQ004',price:105},
 {severity:7,enemies:['E006','E001','E001'],item:'EQ005',price:310},
])test(`EN011 Merchant Under Guard resolves band ${scenario.severity} and purchases the actual eligible stock`,{timeout:20000},async()=>{
 const M=require('../public/merchant-terrain-rules-33627.js');
 const {a,b,name}=await room('E004',{setup(g,other){
  Object.assign(g.campaign,{currentQuest:'Q007',activeEvent:'WE003',questStatus:{Q007:'Available'}});
  Object.assign(g.tiles['0,0'],{id:'L047',name:'Merchant Caravan',terrain:'Road',enemies:[],revealed:true});
  g.tiles['1,0'].enemies=[other];
  g.encDeck=[{id:'EN011',name:'Merchant Under Guard',type:'Merchant / Combat',fixedSeverity:scenario.severity}];
  g.equipmentDecks={Common:['EQ097','EQ001'],Uncommon:['EQ004'],Rare:['EQ005'],'Legendary Artifact':['EQ012']};
  g.gold=1000;g.reputation=5;
 }});
 const read=async()=>(await b.canonical()).data.game;
 const buy=async(actor,id,price,commandId)=>actor.rpc('MECHANICS_COMMAND','MERCHANT_BUY',
  {id:commandId,itemId:id,kind:'equipment',baseResourceSeq:(await actor.canonical()).data.resourceAuthority3310.seq,quotedPrice:price});
 const pending=(await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0,hero:'Lyra'}})).data.result.pending;
 assert.equal(pending.card.id,'EN011');assert.equal(pending.severity,scenario.severity);
 const resolve=(id)=>a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{id,encounterSerial33621:pending.encounterSerial33621});
 const file=path.join(dir,name+'.json');
 fs.mkdirSync(file+'.tmp');
 try{assert.match((await resolve('EN011-RESOLVE')).data.reason,/could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp')}
 const opened=await resolve('EN011-RESOLVE');
 assert.equal(opened.type,'EXPLORATION_COMMAND_ACK',opened.data.reason);
 let game=await read();
 assert.deepEqual(game.tiles['0,0'].enemies.map(enemy=>enemy.enemyId),scenario.enemies);
 assert.equal(game.gold,1000);
 if(scenario.enemies.length){
  assert.equal(game.pendingMerchant320.sourceCard,'EN011');assert.ok(!game.activeMerchant);
  assert.equal(game.encDiscard.some(card=>card.id==='EN011'),false);
  assert.equal((await buy(a,scenario.item,scenario.price,'EN011-GUARDED')).type,'MECHANICS_COMMAND_REJECTED');
  for(let remaining=scenario.enemies.length;remaining>1;remaining--){
   const killed=await hit(a,40);
   assert.equal(killed.ack.type,'COMBAT_COMMAND_ACK',killed.ack.data.reason);
   game=await read();
   assert.equal(game.tiles['0,0'].enemies.length,remaining-1);
   assert.ok(!game.activeMerchant);
  }
  const packet=damagePacket(await read(),40),cmd={id:'EN011-LAST-GUARD',changes:packet.changes,enemyEvents1074:[packet.event]};
  const finish=()=>a.rpc('COMBAT_COMMAND','',cmd);
  fs.mkdirSync(file+'.tmp');
  try{
   assert.match((await finish()).data.reason,/could not be saved/);
   game=await read();assert.equal(game.tiles['0,0'].enemies.length,1);assert.ok(!game.activeMerchant);
  }finally{fs.rmdirSync(file+'.tmp')}
  const cleared=await finish();
  assert.equal(cleared.type,'COMBAT_COMMAND_ACK',cleared.data.reason);
  assert.equal((await finish()).data.duplicate,true);
 }
 game=await read();
 assert.equal(game.activeMerchant.sourceCard,'EN011');assert.equal(game.gold,1000);
 assert.equal(game.pendingMerchant320??null,null);
 assert.deepEqual(game.encDiscard.map(card=>card.id),['EN011']);
 assert.equal(game.tiles['1,0'].enemies.length,1,'a different Scout has no merchant guard receipt');
 assert.equal(M.quote(game,'Lyra',scenario.item).price,scenario.price);
 assert.equal((await buy(a,'EQ012',0,'EN011-ARTIFACT')).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await buy(a,'EQ002',40,'EN011-UNSTOCKED')).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await buy(a,scenario.item,scenario.price-1,'EN011-OLD-PRICE')).type,'MECHANICS_COMMAND_REJECTED');
 fs.mkdirSync(file+'.tmp');
 try{
  const rollback=await buy(a,scenario.item,scenario.price,'EN011-CHECKOUT');
  assert.match(rollback.data.reason,/could not be saved/);
  game=await read();assert.equal(game.gold,1000);assert.equal(Object.values(game.equipmentDecks).flat().includes(scenario.item),true);
 }finally{fs.rmdirSync(file+'.tmp')}
 const paid=await buy(a,scenario.item,scenario.price,'EN011-CHECKOUT');
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 assert.equal((await buy(a,scenario.item,scenario.price,'EN011-CHECKOUT')).data.duplicate,true);
 game=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(game.gold,1000-scenario.price);
 assert.deepEqual(game.inventory.Lyra.filter(row=>row.id===scenario.item).map(row=>row.qty),[1]);
 assert.equal(Object.values(game.equipmentDecks).flat().includes(scenario.item),false);
 assert.equal(!!game.activeMerchant.closed,scenario.severity!==3);
 if(scenario.severity===3){
  assert.equal((await buy(a,'EQ097',65,'EN011-SECOND-NORMAL-TRADE')).type,'MECHANICS_COMMAND_ACK');
 }
});

test('EN011 remains in the physical Encounter Deck when a Forest draw reaches it',async()=>{
 const {a,b}=await room('E001',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',activeEvent:'WE001',questStatus:{Q003:'Available'}});
  Object.assign(g.tiles['0,0'],{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor','Forest'],enemies:[],revealed:true});
  g.encDeck=[
   {id:'EN011',name:'Merchant Under Guard',type:'Merchant / Combat',fixedSeverity:1},
   {id:'EN030',name:'Quiet Road',type:'Respite',fixedSeverity:1}
  ];g.encDiscard=[];
 }});
 const draw=()=>a.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0,hero:'Lyra'}});
 const shown=(await draw()).data.result.pending;
 assert.equal(shown.card.id,'EN030');
 let game=(await b.canonical()).data.game;
 assert.deepEqual(game.encDeck.map(card=>card.id),['EN011']);
 assert.deepEqual(game.encDiscard,[]);
 const resolved=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:shown.encounterSerial33621});
 assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
 game=(await b.canonical()).data.game;
 assert.equal(game.activeMerchant??null,null);
 assert.deepEqual(game.encDeck.map(card=>card.id),['EN011']);
 assert.deepEqual(game.encDiscard.map(card=>card.id),['EN030']);
});

for(const granted of [false,true])test(`EQ045 Hunter’s Eye commits one additional Beast damage on a ${granted?'paid Coordinated Strike grant':'paid Basic Attack'}`,async()=>{
 const card=grantCard('H001-013','hunting-bow-coordinated-strike'),owner=granted?'Aldric':'Rowan',peer=granted?'Rowan':'Aldric';
 const {a,b,name}=await room('E020',{owner,peer,enemy:{hp:12},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=[owner,peer];g.activeHero=owner;g.heroHand=granted?[card]:[];
  g.equipped.Rowan={Weapon:'EQ045',Accessory:[]};g.inventory.Rowan=[];
  g.heroRuntimeStates={Rowan:{hp:9,maxHp:9,x:granted?0:1,y:0,actions:3,conditions:[],deck:[],hand:[],discard:[]}};
 }});
 let grant;
 if(granted)grant=await authorizeCoordinated(a,b,card.uid,'hunt-bow-granted-wolf');
 else {
  const payment=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'basic-attack-payment'});
  assert.equal(payment.type,'TURN_COMMAND_ACK',payment.data.reason);
 }
 const before=await readCoordinated(a);
 const packet=damagePacket(before,2,{attackerId:'Rowan',attackerKind:'hero',weaponAttack:true,ranged:!granted,
  melee:granted,...(grant?{grant}:{})});
 assert.equal(packet.event.afterDamage,3);
 const {enemyId}=packet.event,command={id:'HUNTING-BOW-EXACT-WOLF',changes:packet.changes,enemyEvents1074:[packet.event]};
 const wrong=await a.rpc('COMBAT_COMMAND','',{...command,id:'HUNTING-BOW-WRONG-DAMAGE',
  changes:[{enemyId,hpDelta:-2}],enemyEvents1074:[{...packet.event,afterDamage:2}]});
 assert.equal(wrong.type,'COMBAT_COMMAND_REJECTED');
 const result=await a.rpc('COMBAT_COMMAND','',command);
 assert.equal(result.type,'COMBAT_COMMAND_ACK',result.data.reason);
 if(granted)await declineCoordinatedMove(a);
 assert.equal((await a.rpc('COMBAT_COMMAND','',command)).data.duplicate,true);
 const saved=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.equal(one(saved).hp,9);
 assert.equal(one(saved).enemyState1074.lastAttackerId,'Rowan');
 assert.equal(saved.heroRuntimeStates.Rowan.actions,before.heroRuntimeStates.Rowan.actions);
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const resumed=await connect(name,peer);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 assert.equal(one((await resumed.canonical()).data.game).hp,9);
});

for(const [hero,id,label,cost] of [['Aldric','H001-010','Brace',2],['Lyra','H002-010','Uncanny Reflexes',1]])
test(`EQ116 Channel commits ${label} against the original attacker`,async()=>{
 const aldric=hero==='Aldric',card={id,uid:'channel-'+id,name:label,cost,speed:'Reaction'};
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:'Lyra',enemy:{hp:20,max:20},setup(g){
  g.activeHero='Aldric';g[aldric?'heroHand':'lyraHand']=[card];g.equipped[hero]={Weapon:'EQ116',Accessory:[]};
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  if(!aldric){
   const row=C.get('E005');
   g.tiles['0,0'].enemies.push({...copy(row),enemyId:'E005',enemyUid1074:'channel-shaman',hp:row.hp,max:row.hp,conditions:[]});
  }
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const start=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(start,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,enemy=one(game),enemyId=enemy.roomEnemyId3301,round=game.round;
 const phaseToken=W.phaseToken(game);
 const owner=aldric?a:b,request=(id,details)=>a.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:job.phaseTxnId,sourceUid:enemyId,
  targetId:hero,sourceHash1074:C.source.sha256,cardUid:card.uid,...details});
 const choose=async(id,details,optionId)=>{
  const offeredAt=owner.messages.length;
  request(id,details);
  assert.equal((await owner.wait(offeredAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===id)).data.hero,hero);
  const resultAt=a.messages.length;owner.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId});
  assert.equal((await a.wait(resultAt,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===id)).data.optionId,optionId);
 };
 const declared='channel-classic-declare';
 if(aldric){
  await choose('channel-brace-protect',{braceStage:'play',generalActions:3,damage:7},'brace');
  await choose(declared,{braceStage:'counter',hit:{heroHpBefore:12,heroHpAfter:8,heroKey:'0,0',enemyKey:'0,0'}},'counter');
 }else await choose(declared,{lyraStage:'declare'},'counter');
 const eventId='channel-classic-attack',strike={enemyId,enemyHpBefore:20,enemyHpAfter:16,incoming:3,afterDamage:4,beforeState:{},
  heroConditions:[],enemyConditions:[],attack:{attackerId:hero,isAttack:true,weaponAttack:false,ranged:false,damageType:'Physical',eventId,
   channelAttack1061:{round,cardUid:card.uid,minimum:1,withoutBonus:3}}};
 if(!aldric)Object.assign(strike,{sourceEnemyId:enemyId,sourceKey:'0,0',sourceConditions:[],enemyKey:'0,0',heroKey:'0,0',heroHp:6,
  payment:{cardUid:card.uid,before:3,after:2,attackOnly:0,discarded:true}});
 const settle=(id,strike)=>a.wait(request(id,aldric?{braceStage:'settle',strike}:{lyraStage:'settle-counter',priorId:declared,strike}),m=>m.data?.id===id);
 const falseClaim=copy(strike);falseClaim.attack.channelAttack1061.cardUid='other-card';
 assert.equal((await settle('channel-classic-forged-card',falseClaim)).type,'ENEMY_CHOICE_REJECTED1074');
 const settled=await settle('channel-classic-settle',strike),receipt={round,cardUid:card.uid,eventId};
 assert.deepEqual(settled.data.channelAttack1061,{hero,scope:W.scope(game),receipt},settled.data.reason);
 if(aldric)Object.assign(game,{heroHand:[],heroDiscard:[card],hp:8,actions:1});
 else{
  Object.assign(game,{lyraHand:[],lyraDiscard:[card],lyraTimingReceipts1061:{
   [declared]:{cardUid:card.uid,optionId:'counter',discardUid:null,strike:settled.data.strike}}});
  Object.assign(game.lyra,{hp:6,actions:2});
 }
 Object.assign(game,{phase:'Hero Phase',round:round+1});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/include the approved (Brace|Uncanny Reflexes) damage/);
 enemy.hp=strike.enemyHpAfter;
 if(!aldric){
  const shaman=game.tiles['0,0'].enemies[1],sourceId=shaman.roomEnemyId3301,activationToken=phaseToken+':'+shaman.enemyUid1074+':1';
  const healingId='channel-tribal-blessing',witness={eventId,targetId:enemyId,sourceId,activationToken,tileKey:'0,0',
   ability:'E005.TribalBlessing',beforeHp:16,afterHp:17};
  enemy.hp=17;
  assert.match((await commit()).data.reason,/include the approved Uncanny Reflexes damage/);
  const healed=await a.wait(request(healingId,{sourceUid:sourceId,dragonfireRecovery1061:witness}),m=>m.data?.id===healingId);
  assert.deepEqual(healed.data.recovery,{eventId,targetId:enemyId,sourceId,activationToken,beforeHp:16,afterHp:17},healed.data.reason);
  (shaman.enemyState1074??={}).receipts={activationStart:activationToken};
 }
 const saved=await commit();assert.equal(saved.type,'ROUND_RESOLVE_ACK',saved.data.reason);
 const disk=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.deepEqual(disk.enemyRules1074.receipts.channelAttack1061[hero],receipt);
 assert.equal(disk[aldric?'heroDiscard':'lyraDiscard'][0].uid,card.uid);
 assert.equal(one(disk).hp,aldric?16:17);
});

test('EQ058 Uncanny Reflexes saves Lyra’s one paid Force counter through rollback and the next turn',async()=>{
 const A=require('../public/enemy-hero-attack-v1074.js'),hero='Lyra',copyKey='EQ058';
 const card={id:'H002-010',uid:'lyra-paid-ballista-reaction',name:'Uncanny Reflexes',cost:1,speed:'Reaction'};
 const barrier={name:'Barrier',remaining:2};
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:hero,enemy:{hp:20,max:20,armor:18,conditions:[barrier]},setup(g){
  g.activeHero='Aldric';g.lyraHand=[card];g.equipped.Lyra={Weapon:'EQ058',Accessory:[]};
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  const shaman=C.get('E005');
  g.tiles['0,0'].enemies.push({...copy(shaman),enemyId:'E005',enemyUid1074:'uncanny-ballista-shaman',hp:shaman.hp,conditions:[]});
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const start=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(start,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,enemy=one(game),sourceUid=enemy.roomEnemyId3301;
 const round=game.round,phaseToken=W.phaseToken(game),actions=game.lyra.actions,choiceId='BALLISTA-UNCANNY-OWNER';
 const request=(client,id,lyraStage,extra={})=>client.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:job.phaseTxnId,
  targetId:hero,sourceUid,sourceHash1074:C.source.sha256,cardUid:card.uid,lyraStage,...extra});
 const reply=(client,at,id)=>client.wait(at,m=>m.data?.id===id&&['ENEMY_CHOICE_RESULT1074','ENEMY_CHOICE_REJECTED1074'].includes(m.type));
 const offeredAt=b.messages.length;
 request(a,choiceId,'declare');
 const offer=(await b.wait(offeredAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===choiceId)).data;
 assert.equal(offer.responderRole,hero);
 assert.ok(offer.options.some(option=>option.id==='counter'));
 const response={id:choiceId,optionId:'counter'};
 assert.equal((await reply(a,a.send('ENEMY_CHOICE_RESPONSE1074',response),choiceId)).type,'ENEMY_CHOICE_REJECTED1074');
 const acceptedAt=a.messages.length;b.send('ENEMY_CHOICE_RESPONSE1074',response);
 assert.equal((await reply(a,acceptedAt,choiceId)).data.optionId,'counter');

 game.phase='World Phase';
 const attack={attackerId:hero,isAttack:true,weaponAttack:true,ranged:false,damageType:'Force',weaponId:'EQ058',eventId:'LYRA-COUNTER-FORCE',
  arcaneBallista1061:{copy:copyKey,cardUid:card.uid}};
 assert.equal(W.effectiveEnemyArmor(game,enemy,attack),0);
 const beforeState=copy(enemy.enemyState1074),enemyHpBefore=enemy.hp;
 const damage=W.damageEnemy(game,enemy,10,attack);
 assert.equal(damage.damage,10);
 assert.deepEqual(enemy.conditions,[barrier]);
 const strike={sourceEnemyId:sourceUid,sourceKey:'0,0',sourceConditions:[barrier],enemyId:sourceUid,enemyKey:'0,0',
  enemyHpBefore,enemyHpAfter:enemy.hp,incoming:10,afterDamage:damage.damage,beforeState,enemyConditions:[barrier],
  heroKey:'0,0',heroHp:6,heroConditions:[],payment:{cardUid:card.uid,before:actions,after:actions-1,attackOnly:0,discarded:true},attack};
 const settle=(id,claim)=>reply(a,request(a,id,'settle-counter',{priorId:choiceId,strike:claim}),id);
 const forged=copy(strike);forged.attack.arcaneBallista1061.cardUid='wrong-card';
 assert.match((await settle('BALLISTA-UNCANNY-WRONG-CARD',forged)).data.reason,/exact equipped Arcane Ballista/);
 const settled=(await settle('BALLISTA-UNCANNY-SETTLE',strike)).data;
 assert.equal(settled.arcaneBallistaCopy,copyKey,settled.reason);
 assert.deepEqual((await settle('BALLISTA-UNCANNY-DUPLICATE',strike)).data.strike,settled.strike);
 assert.match((await settle('BALLISTA-UNCANNY-CHANGED-DUPLICATE',forged)).data.reason,/already settled/);
 Object.assign(game,{phase:'Hero Phase',round:round+1,activeHero:hero,turnHero:null,passedHeroes32521:{},
  lyraHand:[],lyraDiscard:[card],lyraTimingReceipts1061:{[choiceId]:{cardUid:card.uid,optionId:'counter',discardUid:null,strike:settled.strike}}});
 game.lyra.hp=6;
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/pay one saved Action/);
 game.lyra.actions--;
 delete game[A.arcaneBallistaField];
 assert.match((await commit()).data.reason,/authorized Arcane Ballista exhaustion/);
 game[A.arcaneBallistaField]={[copyKey]:true};
 enemy.hp=enemyHpBefore;
 assert.match((await commit()).data.reason,/include the approved Uncanny Reflexes damage/);
 enemy.hp=strike.enemyHpAfter+1;
 assert.match((await commit()).data.reason,/include the approved Uncanny Reflexes damage/);
 const shaman=game.tiles['0,0'].enemies[1],activationToken=`${phaseToken}:${shaman.enemyUid1074}:1`;
 const healId='BALLISTA-UNCANNY-TRIBAL-BLESSING',heal={eventId:attack.eventId,targetId:sourceUid,sourceId:shaman.roomEnemyId3301,
  activationToken,tileKey:'0,0',ability:'E005.TribalBlessing',beforeHp:strike.enemyHpAfter,afterHp:enemy.hp};
 const recovery=await reply(a,request(a,healId,'',{sourceUid:heal.sourceId,dragonfireRecovery1061:heal}),healId);
 assert.equal(recovery.data.recovery?.afterHp,enemy.hp,recovery.data.reason);
 (shaman.enemyState1074??={}).receipts={activationStart:activationToken};
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/Arcane Ballista Uncanny Reflexes could not be saved/i);}
 finally{fs.rmdirSync(file+'.tmp');}
 const rolledBack=(await b.canonical()).data.game;
 assert.equal(A.arcaneBallistaExhausted(rolledBack,hero),false);
 assert.equal(rolledBack.lyraHand[0].uid,card.uid);
 assert.equal(one(rolledBack).hp,enemyHpBefore);
 const done=await commit();assert.equal(done.type,'ROUND_RESOLVE_ACK',done.data.reason);
 const saved=(await b.canonical()).data.game;
 assert.equal(A.arcaneBallistaExhausted(saved,hero),true);
 assert.equal(saved.lyra.actions,0);
 assert.equal(saved.lyraDiscard[0].uid,card.uid);
 assert.equal(one(saved).hp,strike.enemyHpAfter+1);
 assert.deepEqual(one(saved).conditions,[barrier]);
 const token=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(b.ws,'close');b.ws.terminate();await closed;
 const owner=await connect(name,hero);
 await owner.wait(owner.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
 assert.equal(A.arcaneBallistaExhausted((await owner.canonical()).data.game,hero),true);
 assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN',{round:round+1})).type,'TURN_COMMAND_ACK');
 assert.equal(A.arcaneBallistaExhausted((await owner.canonical()).data.game,hero),false);
});

test('EQ058 Brace settles the saved defensive card and its free local Force counterattack',async()=>{
 const A=require('../public/enemy-hero-attack-v1074.js'),hero='Aldric',card={id:'H001-010',uid:'real-ballista-brace',name:'Brace',cost:2,speed:'Reaction'};
 const copyKey='EQ058:copy:brace-ballista',barrier={name:'Barrier',remaining:2};
 const {a,b,name}=await room('E001',{owner:hero,peer:'Lyra',enemy:{hp:30,max:30,armor:18,conditions:[barrier,'Guarded']},setup(g){
  g.activeHero=hero;g.heroHand=[card];g.equipped[hero]={Weapon:'EQ058',Accessory:[]};
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.equippedInstances1061={[hero]:{Weapon:{id:'EQ058',kind:'equipment',key:'equipment:EQ058',qty:1,
   instanceId:'brace-ballista',attachment:{id:'CR183'}}}};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const at=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(at,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,enemy=one(game),enemyId=enemy.roomEnemyId3301;
 const activationToken=`${W.phaseToken(game)}:${enemy.enemyUid1074}:1`,hitId=activationToken+'/1';
 const request=(id,details)=>a.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:job.phaseTxnId,sourceUid:enemyId,
  sourceHash1074:C.source.sha256,cardUid:card.uid,...details});
 const offer=(id,details)=>a.wait(request(id,details),m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===id);
 const choose=(client,id,optionId)=>client.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId});
 const defense=await offer('BALLISTA-BRACE-PAY',{braceStage:'play',generalActions:3,damage:7});
 assert.ok(defense.data.options.some(option=>option.id==='brace'&&option.label==='Use Brace — 2 Actions'));
 assert.equal(defense.data.responderRole,hero);
 await a.wait(choose(a,defense.data.id,'brace'),m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===defense.data.id);
 const counter=await offer('BALLISTA-BRACE-COUNTER',{braceStage:'counter',hit:{heroHpBefore:12,heroHpAfter:8,
  heroKey:'0,0',enemyKey:'0,0',heroConditions:[],hitId,attackResolved:true}});
 await b.wait(choose(b,counter.data.id,'counter'),m=>m.type==='ENEMY_CHOICE_REJECTED1074'&&m.data?.id===counter.data.id);
 await a.wait(choose(a,counter.data.id,'counter'),m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===counter.data.id);
 const attack={attackerId:hero,isAttack:true,weaponAttack:true,ranged:false,damageType:'Force',weaponId:'EQ058',
  eventId:'PAID-BRACE-FORCE',arcaneBallista1061:{copy:copyKey,cardUid:card.uid}};
 const incoming=A.arcaneBallistaCounterValue(copy(game),hero,'0,0',enemy,attack);
 const strike={enemyId,sourceEnemyId:enemyId,enemyHpBefore:30,enemyHpAfter:30-incoming,incoming,afterDamage:incoming,
  beforeState:{activationToken},heroConditions:[],enemyConditions:enemy.conditions,attack};
 const settle=(id,proof)=>a.wait(request(id,{braceStage:'settle',strike:proof}),m=>m.data?.id===id);
 assert.match((await settle('BALLISTA-BRACE-WRONG-COPY',{...strike,attack:{...attack,
  arcaneBallista1061:{copy:'EQ058:copy:wrong',cardUid:card.uid}}})).data.reason,/exact ready Arcane Ballista/);
 const fire=await settle('BALLISTA-BRACE-EXACT',strike);
 assert.equal(fire.data.arcaneBallistaCopy,copyKey,fire.data.reason);
 assert.equal((await settle('BALLISTA-BRACE-REPLAY',strike)).data.arcaneBallistaCopy,copyKey);
 assert.match((await settle('BALLISTA-BRACE-CHANGED',{...strike,incoming:incoming+1})).data.reason,/already settled/);
 enemy.hp=strike.enemyHpAfter;
 Object.assign(game,{phase:'Hero Phase',round:2,turnHero:null,passedHeroes32521:{},actions:1,hp:8,
  heroHand:[],heroDiscard:[card],[A.arcaneBallistaField]:{[copyKey]:true}});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 delete game[A.arcaneBallistaField];
 assert.match((await commit()).data.reason,/authorized Arcane Ballista exhaustion/);
 game[A.arcaneBallistaField]={[copyKey]:true};
 game.actions=2;
 assert.match((await commit()).data.reason,/two saved general Actions/);
 game.actions=1;
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/could not be saved/)}finally{fs.rmdirSync(file+'.tmp')}
 const rollback=(await b.canonical()).data.game;
 assert.equal(rollback.hp,12);
 assert.equal(one(rollback).hp,30);
 assert.equal(rollback.heroHand[0].uid,card.uid);
 assert.equal(A.arcaneBallistaExhausted(rollback,hero),false);
 const saved=await commit();assert.equal(saved.type,'ROUND_RESOLVE_ACK',saved.data.reason);
 const persisted=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(persisted.heroDiscard[0].uid,card.uid);
 assert.equal(persisted.hp,8);
 assert.equal(one(persisted).hp,strike.enemyHpAfter);
 assert.deepEqual(one(persisted).conditions,[barrier,'Guarded']);
 assert.equal(A.arcaneBallistaExhausted(persisted,hero),true);
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const resumed=await connect(name,'Lyra');
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 const joined=(await resumed.canonical()).data.game;
 assert.equal(joined.heroDiscard[0].uid,card.uid);
 assert.equal(one(joined).hp,strike.enemyHpAfter);
 assert.equal(A.arcaneBallistaExhausted(joined,hero),true);
});

test('EQ016 phase Brace binds Aldric’s owner-only choice, two saved Actions, Health and damage through rollback and rejoin',async()=>{
 const card={id:'H001-010',uid:'reckless-brace-card',name:'Brace',cost:2,speed:'Reaction'};
 const {a,b,name}=await room('E001',{owner:'Aldric',peer:'Lyra',enemy:{hp:20},setup(g){
  g.activeHero='Aldric';g.heroHand=[card];g.equipped.Aldric={Weapon:'EQ016',Shield:null,Accessory:[]};
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const start=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(start,m=>m.type==='ROUND_RESOLVE')).data;
 const prior=(await a.canonical()).data,game=prior.game,enemy=one(game),enemyId=enemy.roomEnemyId3301;
 const activationToken=`${W.phaseToken(game)}:${enemy.enemyUid1074}:1`,recklessHitId=activationToken+'/1';
 const request=(id,details)=>a.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:job.phaseTxnId,sourceUid:enemyId,
  sourceHash1074:C.source.sha256,cardUid:card.uid,...details});
 const offer=async(id,details)=>a.wait(request(id,details),m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===id);
 const choose=(client,id,optionId)=>client.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId});
 const brace=await offer('reckless-brace-owner',{braceStage:'play',generalActions:3,damage:7});
 assert.ok(brace.data.options.some(option=>option.id==='brace'&&option.label==='Use Brace — 2 Actions'));
 assert.equal(brace.data.responderRole,'Aldric');
 choose(a,brace.data.id,'brace');
 await a.wait(0,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===brace.data.id);
 const counter=await offer('reckless-brace-counter',{braceStage:'counter',hit:{heroHpBefore:12,heroHpAfter:8,
  heroKey:'0,0',enemyKey:'0,0',recklessHitId}});
 assert.equal(counter.data.responderRole,'Aldric');
 assert.deepEqual(counter.data.options.map(option=>option.id),['counter','reckless-counter','decline']);
 const unauthorized=await b.wait(choose(b,counter.data.id,'reckless-counter'),m=>m.type==='ENEMY_CHOICE_REJECTED1074');
 assert.match(unauthorized.data.reason,/assigned Hero owner/);
 choose(a,counter.data.id,'reckless-counter');
 await a.wait(0,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===counter.data.id);
 const state=copy(prior);
 Object.assign(state.game,{phase:'Hero Phase',round:2,actions:1,hp:7,heroHand:[],heroDiscard:[card]});
 one(state.game).hp=15;
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/must settle Aldric’s approved Reckless/);
 const calc={enemyId,enemyHpBefore:20,enemyHpAfter:15,incoming:3,afterDamage:5,beforeState:{activationToken},
  heroConditions:[],enemyConditions:[],attack:{attackerId:'Aldric',isAttack:true,ranged:false,damageType:'Physical',eventId:'reckless-brace-hit'}};
 const settle=(id,health)=>a.wait(request(id,{braceStage:'settle',strike:{...calc,recklessAssault1061:health}}),m=>m.data?.id===id);
 assert.match((await settle('reckless-brace-did-not-pay',{heroHpBefore:8,heroHpAfter:8})).data.reason,/exact Health payment/);
 const proof=(await settle('reckless-brace-paid',{heroHpBefore:8,heroHpAfter:7})).data.recklessBrace1061;
 assert.deepEqual(proof,{eventId:'reckless-brace-hit',enemyId,heroHpBefore:8,heroHpAfter:7,enemyHpAfter:15});
 assert.match((await commit()).data.reason,/must retain Aldric’s approved Reckless/);
 state.game.recklessBrace1061={[proof.eventId]:proof};
 const blocked=path.join(dir,name+'.json.tmp');fs.mkdirSync(blocked);
 try{assert.match((await commit()).data.reason,/could not be saved/)}finally{fs.rmdirSync(blocked)}
 const rollback=(await b.canonical()).data.game;
 assert.equal(rollback.hp,game.hp);
 assert.equal(one(rollback).hp,enemy.hp);
 assert.equal(rollback.heroHand[0].uid,card.uid);
 const accept=await commit();
 assert.equal(accept.type,'ROUND_RESOLVE_ACK',accept.data.reason);
 const saved=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
 assert.equal(saved.hp,7);
 assert.equal(one(saved).hp,15);
 assert.equal(saved.heroDiscard[0].uid,card.uid);
 assert.equal(saved.recklessBrace1061,undefined);
 const closed=once(b.ws,'close');b.ws.terminate();await closed;
 const rejoined=await connect(name,'Lyra');await rejoined.wait(rejoined.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const resumed=(await rejoined.canonical()).data.game;
 assert.equal(resumed.hp,7);
 assert.equal(one(resumed).hp,15);
});

test('Level 15 Rage Beyond Death commits its authenticated Heavy Crossbow shot with failed-save rollback and rejoin',async()=>{
 const R=require('../public/garruk-rage-beyond-death-1061.js');
 const {a,b,name}=await room('E001',{owner:'Lyra',peer:'Garruk',enemy:{hp:40,max:40,armor:3},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Lyra','Garruk'];g.activeHero='Lyra';g.lyra.x=2;
  g.equipped.Garruk={Weapon:'EQ054',Accessory:[]};g.inventory.Garruk=[];
  g.xp.Garruk=11900;g.levels.Garruk=15;
  g.heroRuntimeStates={Garruk:{hp:2,maxHp:14,actions:0,x:0,y:0,conditions:[],hand:[],deck:[],discard:[]}};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,enemy=one(game),sourceId=enemy.roomEnemyId3301;
 const lossId=W.phaseToken(game)+':'+enemy.enemyUid1074+':1/1';
 const witness={sourceId,lossId,before:2,damage:4,heroKey:'0,0',witness:{amount:4,type:'physical',conditions:[]},
  enemies:[{id:sourceId,tileKey:'0,0',hp:40,conditions:[]}]};
 const request=(client,id,proof)=>client.wait(client.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:job.phaseTxnId,
  targetId:'Garruk',sourceUid:sourceId,sourceHash1074:C.source.sha256,rageBeyondDeath1061:proof}),
  m=>m.data?.id===id&&['ENEMY_CHOICE_RESULT1074','ENEMY_CHOICE_REJECTED1074'].includes(m.type));
 assert.equal((await request(b,'WRONG-WORKER-RAGE',witness)).type,'ENEMY_CHOICE_REJECTED1074');
 const nonlethal={...witness,damage:1,witness:{...witness.witness,amount:1}};
 assert.match((await request(a,'NONLETHAL-RAGE',nonlethal)).data.reason,/after mitigation/);
 const approved=await request(a,'VALID-HEAVY-RAGE',witness);
 assert.equal(approved.type,'ENEMY_CHOICE_RESULT1074',approved.data.reason);
 const receipt=approved.data.rageBeyondDeath;
 assert.equal(receipt.attack.armor,1);
 assert.equal(receipt.attack.damage,receipt.attack.value-1);
 assert.deepEqual((await request(a,'VALID-HEAVY-RAGE',witness)).data.rageBeyondDeath,receipt);
 game.phase='Enemy Phase';
 const actual=R.resolve(game,{...witness,targetId:sourceId});
 assert.deepEqual(actual,receipt);
 Object.assign(game,{round:2,phase:'Hero Phase'});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/Rage Beyond Death could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 const unchanged=(await b.canonical()).data.game;
 assert.equal(unchanged.heroRuntimeStates.Garruk.hp,2);
 assert.equal(one(unchanged).hp,40);
 assert.equal(unchanged[R.field],undefined);
 assert.equal(unchanged.explosiveCrossbow1061,undefined);
 const committed=await commit();assert.equal(committed.type,'ROUND_RESOLVE_ACK',committed.data.reason);
 const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.equal(saved.heroRuntimeStates.Garruk.hp,1);
 assert.equal(one(saved).hp,receipt.attack.after);
 assert.equal(saved.explosiveCrossbow1061[receipt.attack.copy],true);
 assert.deepEqual(saved[R.field],receipt);
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const resumed=await connect(name,'Garruk');
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 const joined=(await resumed.canonical()).data.game;
 assert.deepEqual(joined[R.field],receipt);
 assert.equal(joined.explosiveCrossbow1061[receipt.attack.copy],true);
});

test('EQ005 Hold the Line routes its optional paid redirect to the equipped Hero owner and persists the encounter use',async()=>{
 const Sword=require('../public/knights-longsword-1061.js');
 const {a,b,name}=await room('E001',{owner:'Lyra',peer:'Aldric',setup(g,enemy){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.equipped.Aldric.Weapon='EQ005';
  g.tiles['0,0'].enemies.push({...copy(enemy),enemyUid1074:'second-sword-test-foe'});
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,[first,second]=game.tiles['0,0'].enemies;
 const hit=enemy=>({sourceId:enemy.roomEnemyId3301,sourceKey:'0,0',victim:'Lyra',damage:3,actions:game.actions,
  hitId:`${W.phaseToken(game)}:${enemy.enemyUid1074}:1/1`});
 const request=(client,id,proof)=>client.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:job.phaseTxnId,targetId:'Aldric',
  sourceUid:proof.sourceId,sourceHash1074:C.source.sha256,holdTheLine1061:proof});
 const at=request(b,'EQ005-WRONG-WORKER',hit(first));
 assert.equal((await b.wait(at,m=>m.data?.id==='EQ005-WRONG-WORKER')).type,'ENEMY_CHOICE_REJECTED1074');
 const submit=async(id,proof,option)=>{
  const guestAt=b.messages.length,hostAt=request(a,id,proof);
  const offer=await b.wait(guestAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===id);
  assert.equal(offer.data.hero,'Aldric');
  assert.equal(offer.data.ability,Sword.ability);
  assert.match(offer.data.prompt,/1 saved Action/);
  assert.equal((await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId:'redirect'}),m=>m.data?.id===id&&
   m.type==='ENEMY_CHOICE_REJECTED1074')).type,'ENEMY_CHOICE_REJECTED1074');
  b.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId:option});
  return (await a.wait(hostAt,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===id)).data;
 };
 assert.equal((await submit('EQ005-DECLINE',hit(first),'decline')).optionId,'decline');
 const late=request(a,'EQ005-TOO-LATE',hit(first));
 assert.equal((await a.wait(late,m=>m.data?.id==='EQ005-TOO-LATE'&&m.type==='ENEMY_CHOICE_RESULT1074')).data.optionId,'decline');
 const use=await submit('EQ005-ACCEPT',hit(second),'redirect'),receipt=use.holdTheLine;
 assert.equal(receipt.cost,1);
 assert.equal(receipt.victim,'Lyra');
 const other={...hit(second),hitId:hit(second).hitId.replace(/1$/,'2'),actions:game.actions-1};
 const spent=request(a,'EQ005-SECOND-USE',other);
 assert.equal((await a.wait(spent,m=>m.data?.id==='EQ005-SECOND-USE'&&m.type==='ENEMY_CHOICE_RESULT1074')).data.optionId,'decline');
 assert.deepEqual(Sword.accept(game,'Aldric',hit(second)),receipt);
 assert.equal(game.actions,receipt.beforeActions-1);
 game.lyra.hp-=3;
 game.hp-=2;
 Object.assign(game,{round:2,phase:'Hero Phase'});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 const used=game[Sword.field];delete game[Sword.field];
 assert.match((await commit()).data.reason,/approved Hold the Line/);
 game[Sword.field]=used;
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/Hold the Line could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 const rolledBack=(await b.canonical()).data.game;
 assert.equal(rolledBack.hp,12);
 assert.equal(rolledBack.lyra.hp,8);
 assert.equal(rolledBack[Sword.field],undefined);
 assert.equal((await commit()).type,'ROUND_RESOLVE_ACK');
 const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.deepEqual(Sword.uses(saved),[receipt]);
 assert.equal(saved.hp,10);
 assert.equal(saved.lyra.hp,5);
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const resumed=await connect(name,'Aldric');
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 assert.deepEqual(Sword.uses((await resumed.canonical()).data.game),[receipt]);
});

test('LT142 Q010 pays a Banner-aware Fortress Attack once and restores the exact action on persistence failure',async()=>{
 const {a,b,name}=await room('E016',{setup(g){
  g.inventory.Aldric=[{kind:'loot',id:'LT142',key:'loot:LT142',qty:1,name:'Banner of Unity'}];
  g.lyra.conditions=['Hidden'];
  Object.assign(g.tiles['0,0'],{id:'L020',name:'Goblin Fortress Gate',revealed:true});
  Object.assign(g.campaign,{currentQuest:'Q010',activeEvent:'WE004',questStatus:{Q010:'Available'},
   genericQuest:{id:'Q010',flags:{q010Setup:true,gateReinforced:false},counters:{
    ballistas:[3,2],gateHp:8,gateDefense:4,ballistaRepairUsed:false,ballistaRepairPending:-1}}});
 }});
 const op=W.q010FortressAttackOp;
 const args={id:'Q010-LT142-PAID-ATTACK',tileKey:'0,0',targetId:'ballista-1'};
 const baseline=(await b.canonical()).data.game,actions=baseline.lyra.actions;
 assert.ok(S.isConcealed(baseline.lyra));
 const unauthorized=await b.rpc('MECHANICS_COMMAND',op,{...args,hero:'Lyra'});
 assert.equal(unauthorized.type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await a.rpc('MECHANICS_COMMAND',op,{...args,id:'Q010-WRONG-TARGET',targetId:'elsewhere'})).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await a.rpc('MECHANICS_COMMAND',op,{...args,id:'Q010-WRONG-SOURCE',sourceHash1074:'stale'})).type,'MECHANICS_COMMAND_REJECTED');
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await a.rpc('MECHANICS_COMMAND',op,args)).data.reason,/Fortress Attack could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 let saved=(await b.canonical()).data.game;
 assert.equal(saved.lyra.actions,actions);assert.ok(S.isConcealed(saved.lyra));
 assert.deepEqual(saved.campaign.genericQuest.counters.ballistas,[3,2]);
 assert.equal(W.state(saved).receipts.bannerAttacks1061,undefined);
 assert.deepEqual(W.all(saved).map(row=>W.enemyId(row.en)),['E016']);

 let paid=await a.rpc('MECHANICS_COMMAND',op,args);
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 assert.deepEqual([paid.data.result.attack,paid.data.result.bannerBonus,paid.data.result.armor,paid.data.result.afterHp],[5,1,2,0]);
 paid=await a.rpc('MECHANICS_COMMAND',op,args);assert.equal(paid.data.duplicate,true);
 saved=(await b.canonical()).data.game;
 assert.equal(saved.lyra.actions,actions-1);assert.ok(!S.isConcealed(saved.lyra));
 assert.deepEqual(saved.campaign.genericQuest.counters.ballistas,[0,2]);
 assert.equal(saved.campaign.genericQuest.counters.ballistaRepairPending,0);
 assert.deepEqual(W.all(saved).map(row=>W.enemyId(row.en)),['E016','E002']);

 // The former client-side objective write must not restore the destroyed Ballista.
 const current=(await a.canonical()).data;
 current.game.campaign.genericQuest.counters.ballistas=[8,8];
 current.game.campaign.genericQuest.counters.gateHp=12;
 delete current.game.campaign.genericQuest.flags.q010AttackScope1061;
 const compatibility=await patch(a,current);
 assert.equal(compatibility.type,'STATE',compatibility.data.reason);
 saved=(await b.canonical()).data.game;
 assert.deepEqual(saved.campaign.genericQuest.counters.ballistas,[0,2]);
 assert.equal(saved.campaign.genericQuest.counters.gateHp,8);

 const rejoin=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token,closed=once(a.ws,'close');
 a.ws.terminate();await closed;
 const owner=await connect(name,'Lyra');await owner.wait(owner.send('JOIN',{rejoinToken3321:rejoin}),m=>m.type==='ROOM_STATE');
 saved=(await owner.canonical()).data.game;
 assert.equal(W.state(saved).receipts.bannerAttacks1061.Lyra,1);
 assert.deepEqual(saved.campaign.genericQuest.counters.ballistas,[0,2]);
 assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 paid=await owner.rpc('MECHANICS_COMMAND',op,{tileKey:'0,0',targetId:'ballista-2'});
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 assert.deepEqual([paid.data.result.attack,paid.data.result.bannerBonus,paid.data.result.afterHp],[4,0,0]);
 paid=await owner.rpc('MECHANICS_COMMAND',op,{tileKey:'0,0',targetId:'gate'});
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 assert.deepEqual([paid.data.result.armor,paid.data.result.afterHp],[2,6]);
 saved=(await b.canonical()).data.game;
 const q=saved.campaign.genericQuest;
 assert.equal(q.counters.gateHp,6);assert.equal(q.counters.gateDefense,2);assert.equal(q.counters.ballistaRepairPending,0);
 assert.equal(q.flags.gateReinforced,true);
 assert.deepEqual(W.all(saved).map(row=>W.enemyId(row.en)),['E016','E002','E002','E015','E018','E018']);
 assert.equal(saved.lyra.actions,actions-3);
});

test('EQ058 Q010 saves one Armor-bypassing Fortress Attack, repair, and owner recharge through room rejoin',async()=>{
 const A=require('../public/enemy-hero-attack-v1074.js'),hero='Lyra',copyKey='EQ058:copy:lyra-q010-ballista';
 const {a,b,name}=await room('E016',{setup(g){
  g.equipped.Lyra.Weapon='EQ058';
  g.equippedInstances1061={Lyra:{Weapon:{id:'EQ058',kind:'equipment',key:'equipment:EQ058',qty:1,
   instanceId:'lyra-q010-ballista',attachment:{id:'CR183'}}}};
  g.inventory.Aldric=[{kind:'loot',id:'LT142',key:'loot:LT142',qty:1,name:'Banner of Unity'}];
  Object.assign(g.tiles['0,0'],{id:'L020',name:'Goblin Fortress Gate',revealed:true});
  Object.assign(g.campaign,{currentQuest:'Q010',activeEvent:'WE004',questStatus:{Q010:'Available'},
   genericQuest:{id:'Q010',flags:{q010Setup:true},counters:{ballistas:[8,0],gateHp:12,gateDefense:4,
    ballistaRepairUsed:false,ballistaRepairPending:-1}}});
 }});
 const read=async client=>(await client.canonical()).data.game;
 const fire=(client,targetId,id,round=1)=>client.rpc('MECHANICS_COMMAND',W.q010FortressAttackOp,{tileKey:'0,0',targetId,id,round});
 const before=await read(b),actions=before.lyra.actions,actionId='EQ058-PAID-Q010';
 assert.equal(A.arcaneBallistaCopy(before,hero),copyKey);
 assert.equal((await fire(b,'ballista-1','EQ058-Q010-WRONG-TURN')).type,'MECHANICS_COMMAND_REJECTED');
 assert.match((await fire(a,'ballista-2','EQ058-Q010-BROKEN')).data.reason,/standing Fortress Gate or Ballista/);
 const file=path.join(dir,name+'.json'),blocker=file+'.tmp';
 fs.mkdirSync(blocker);
 try{assert.match((await fire(a,'ballista-1',actionId)).data.reason,/Fortress Attack could not be saved/);}
 finally{fs.rmdirSync(blocker);}
 let saved=await read(b);
 assert.equal(saved.lyra.actions,actions);
 assert.equal(saved[A.arcaneBallistaField],undefined);
 assert.deepEqual(saved.campaign.genericQuest.counters,before.campaign.genericQuest.counters);
 assert.equal(W.state(saved).receipts.bannerAttacks1061,undefined);
 const peerAt=b.messages.length;
 const shot=await fire(a,'ballista-1',actionId);
 assert.equal(shot.type,'MECHANICS_COMMAND_ACK',shot.data.reason);
 assert.deepEqual([shot.data.result.armor,shot.data.result.damage,shot.data.result.bannerBonus],[0,8,1]);
 assert.equal((await fire(a,'ballista-1',actionId)).data.duplicate,true);
 const live=await b.wait(peerAt,message=>message.type==='STATE'&&message.data?.game?.[A.arcaneBallistaField]?.[copyKey]);
 assert.equal(live.data.game.lyra.actions,actions-1);
 assert.match((await fire(a,'gate','EQ058-Q010-EXHAUSTED')).data.reason,/Exhausted/);
 assert.equal((await a.rpc('MECHANICS_COMMAND','RELOAD_HEAVY_CROSSBOW_1061')).type,'MECHANICS_COMMAND_REJECTED');
 const credential=(await a.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
 const disconnected=once(a.ws,'close');a.ws.terminate();await disconnected;
 const owner=await connect(name,hero);
 await owner.wait(owner.send('JOIN',{rejoinToken3321:credential}),message=>message.type==='ROOM_STATE');
 assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 for(const state of [await read(owner),JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
  assert.equal(state.lyra.actions,actions-1);
  assert.deepEqual(state[A.arcaneBallistaField],{[copyKey]:true});
  assert.deepEqual(state.campaign.genericQuest.counters,{ballistas:[0,0],gateHp:12,gateDefense:2,
   ballistaRepairUsed:true,ballistaRepairPending:0});
  assert.equal(W.state(state).receipts.bannerAttacks1061.Lyra,1);
  assert.deepEqual(W.all(state).map(row=>W.enemyId(row.en)),['E016','E002']);
 }

 const nextOwnerAt=owner.messages.length,nextPeerAt=b.messages.length;
 assert.equal((await owner.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 assert.equal(A.arcaneBallistaExhausted(await read(b),hero),true);
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const isJob=message=>message.type==='ROUND_RESOLVE';
 const {worker,job}=await Promise.race([
  owner.wait(nextOwnerAt,isJob).then(message=>({worker:owner,job:message.data})),
  b.wait(nextPeerAt,isJob).then(message=>({worker:b,job:message.data})),
 ]);
 const state=(await worker.canonical()).data;
 Object.assign(state.game,{round:2,phase:'Hero Phase',passedHeroes32521:{},activeHero:hero,turnHero:null});
 const resolved=await worker.wait(worker.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,
  beforeDigest:job.beforeDigest,fromRound:job.round,state}),message=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(message.type));
 assert.equal(resolved.type,'ROUND_RESOLVE_ACK',resolved.data.reason);
 saved=await read(b);
 assert.equal(A.arcaneBallistaExhausted(saved,hero),true);
 assert.deepEqual(saved.campaign.genericQuest.counters,{ballistas:[8,0],gateHp:12,gateDefense:4,
  ballistaRepairUsed:true,ballistaRepairPending:-1});
 assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN',{round:2})).type,'TURN_COMMAND_ACK');
 assert.equal(A.arcaneBallistaExhausted(await read(b),hero),false);
 const gate=await fire(owner,'gate','EQ058-Q010-GATE-NEXT-TURN',2);
 assert.equal(gate.type,'MECHANICS_COMMAND_ACK',gate.data.reason);
 assert.equal(gate.data.result.armor,0);
 assert.equal(gate.data.result.afterHp,Math.max(0,12-gate.data.result.attack));
 saved=await read(b);
 assert.equal(saved.campaign.genericQuest.flags.gateReinforced,true);
 assert.deepEqual(W.all(saved).map(row=>W.enemyId(row.en)),['E016','E002','E015','E018','E018']);
 assert.equal(A.arcaneBallistaExhausted(saved,hero),true);
});

test('EQ005 Fortress Gate Ballista verifies its live slot, nearest Hero, and once-per-Encounter owner payment across rejoin',async()=>{
 const Sword=require('../public/knights-longsword-1061.js');
 const {a,b,name}=await room('E001',{setup(g){
  g.hero.x=g.lyra.x=2;
  g.equipped.Aldric.Weapon='EQ005';
  Object.assign(g.tiles['0,0'],{id:'L020',name:'Goblin Fortress Gate',revealed:true,enemies:[]});
  Object.assign(g.campaign,{currentQuest:'Q010',activeEvent:'WE004',questStatus:{Q010:'Available'},
   genericQuest:{id:'Q010',flags:{q010Setup:true},counters:{ballistas:[0,8],gateHp:12,ballistaRepairPending:-1}}});
 }});
 const runRound=async(peer,round)=>{
  assert.equal((await a.rpc('TURN_COMMAND','PASS',{round})).type,'TURN_COMMAND_ACK');
  assert.equal((await peer.rpc('TURN_COMMAND','CLAIM_TURN',{round})).type,'TURN_COMMAND_ACK');
  const at=a.messages.length;
  assert.equal((await peer.rpc('TURN_COMMAND','PASS',{round})).type,'TURN_COMMAND_ACK');
  return (await a.wait(at,m=>m.type==='ROUND_RESOLVE')).data;
 };
 const job=await runRound(b,1),state=(await a.canonical()).data,game=state.game,shot=W.q010BallistaShot(game,1);
 const proof={...shot,die:4,armor:1,actions:game.actions};
 assert.deepEqual([shot.victim,shot.victimKey,shot.distance],['Lyra','2,0',2]);
 const request=(current,id,shot,claim)=>a.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:current.phaseTxnId,targetId:'Aldric',
  sourceUid:shot.sourceId,sourceHash1074:C.source.sha256,q010BallistaHoldTheLine1061:claim});
 const decline=async(id,claim)=>{
  const result=await a.wait(request(job,id,shot,claim),m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===id);
  assert.equal(result.data.optionId,'decline');
 };
 await decline('BALLISTA-DESTROYED-SLOT',{...proof,index:0});
 await decline('BALLISTA-WRONG-NEAREST',{...proof,victim:'Aldric'});
 await decline('BALLISTA-OUTSIDE-RANGE',{...proof,victimKey:'4,0'});
 await decline('BALLISTA-STALE-ROUND',{...proof,hitId:'another-round'});
 const id='BALLISTA-OWNER-REDIRECT',promptAt=b.messages.length,resultAt=request(job,id,shot,proof);
 const offer=(await b.wait(promptAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===id)).data;
 assert.equal(offer.responderRole,'Aldric');
 assert.match(offer.prompt,/Ballista 2’s Attack instead of Lyra/);
 const choice={id,optionId:'redirect'},wrong=a.send('ENEMY_CHOICE_RESPONSE1074',choice);
 assert.equal((await a.wait(wrong,m=>m.data?.id===id)).type,'ENEMY_CHOICE_REJECTED1074');
 b.send('ENEMY_CHOICE_RESPONSE1074',choice);
 const approval=(await a.wait(resultAt,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===id)).data.holdTheLine;
 assert.deepEqual(Sword.ballistaAccept(game,'Aldric',proof),approval);
 assert.equal(game.actions,proof.actions-1);
 const hp=[game.hp,game.lyra.hp];
 assert.equal(S.heroDamage(game,'Aldric',Math.max(1,proof.die+4-3)),5);
 Object.assign(game,{round:2,phase:'Hero Phase',passedHeroes32521:{}});
 const resolution=await a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.equal(resolution.type,'ROUND_RESOLVE_ACK',resolution.data.reason);
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const disconnected=once(b.ws,'close');b.ws.terminate();await disconnected;
 const resumed=await connect(name,'Aldric');
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 const restored=(await resumed.canonical()).data.game;
 assert.deepEqual([restored.hp,restored.lyra.hp],[hp[0]-5,hp[1]]);
 assert.deepEqual(Sword.uses(restored),[approval]);
 assert.equal((await a.rpc('TURN_COMMAND','CLAIM_TURN',{round:2})).type,'TURN_COMMAND_ACK');
 const next=await runRound(resumed,2),fresh=(await a.canonical()).data.game,nextShot=W.q010BallistaShot(fresh,1);
 const retry='BALLISTA-SAME-ENCOUNTER';
 const replay=await a.wait(request(next,retry,nextShot,{...nextShot,die:4,armor:1,actions:fresh.actions}),m=>m.data?.id===retry);
 assert.equal(replay.type,'ENEMY_CHOICE_RESULT1074');
 assert.equal(replay.data.optionId,'decline');
});

test('EQ005 Drowning Toll proves its printed current activation and lets only the wearer redirect its damage',async()=>{
 const Sword=require('../public/knights-longsword-1061.js');
 const {a,b}=await room('E097',{owner:'Lyra',peer:'Rowan',setup(g){
  Object.assign(g.campaign,{currentQuest:'Q051',questStatus:{Q051:'Available'}});
  g.partyHeroes=['Lyra','Rowan'];
  g.heroRuntimeStates={Rowan:{x:0,y:0,hp:12,maxHp:12,actions:0,conditions:[],hand:[],deck:[],discard:[]}};
  g.equipped.Rowan={Weapon:'EQ005',Accessory:[]};
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,source=one(game),wearer=S.body(game,'Rowan');
 const effect=W.activationStart(game,source,{activationPlan:plan=>plan}).effects.find(e=>e.ability==='E097.DrowningToll');
 assert.equal(effect.targetId,'Lyra');
 const proof={sourceId:effect.sourceUid,sourceKey:'0,0',hitId:Sword.directOffer(game,'Rowan',effect).hitId,
  directEffect:effect,actions:wearer.actions,damage:1};
 const request=(p,id,override={})=>p.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:job.phaseTxnId,targetId:'Rowan',
  sourceUid:source.roomEnemyId3301,sourceHash1074:C.source.sha256,holdTheLine1061:{...proof,...override}});
 const wrong='EQ005-TOLL-WRONG';
 assert.equal((await b.wait(request(b,wrong),m=>m.data?.id===wrong)).type,'ENEMY_CHOICE_REJECTED1074');
 const falseProof='EQ005-TOLL-WRONG-ROUND';
 assert.equal((await a.wait(request(a,falseProof,{directEffect:{...effect,round:9}}),m=>m.data?.id===falseProof)).data.optionId,'decline');
 const id='EQ005-TOLL-CURRENT',guestAt=b.messages.length,hostAt=request(a,id);
 const offer=await b.wait(guestAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===id);
 assert.match(offer.data.prompt,/Drowning Toll instead of Lyra/);
 assert.equal((await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId:'redirect'}),m=>m.data?.id===id)).type,'ENEMY_CHOICE_REJECTED1074');
 b.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId:'redirect'});
 const answer=(await a.wait(hostAt,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===id)).data;
 assert.deepEqual([answer.holdTheLine.directAbility,answer.holdTheLine.victim,answer.holdTheLine.cost],['E097.DrowningToll','Lyra',1]);
 const redirect=Sword.directAccept(game,'Rowan',effect);
 assert.deepEqual(redirect.receipt,answer.holdTheLine);W.apply(game,redirect.effect);
 Object.assign(game,{round:2,phase:'Hero Phase'});
 const commit=await a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.equal(commit.type,'ROUND_RESOLVE_ACK',commit.data.reason);
 const saved=(await b.canonical()).data.game;
 assert.deepEqual([S.body(saved,'Rowan').hp,saved.lyra.hp],[11,8]);
 assert.deepEqual(Sword.uses(saved),[redirect.receipt]);
});

for(const [enemyId,weapon,price,via] of [['E001','EQ061',1,'Attack'],['E097','EQ069',2,'Drowning Toll']])
test(`Temporal Stasis saves Lyra from ${via} and returns her only on Vaelis’s authenticated next turn`,async()=>{
 const Stasis=require('../public/temporal-stasis-1061.js'),hero=Stasis.hero;
 const card={id:Stasis.cardId,uid:'protected-room-stasis',name:'Temporal Stasis',cost:2,speed:'Reaction',traits:'Arcane; Time; Spell'};
 const bonus={id:'H002-003',uid:'stasis-return-draw',cost:1,speed:'Action'};
 const opening=['H002-001','H002-002'].map(id=>({...bonus,id,uid:'lyra-start-'+id}));
 const {a,b,name}=await room(enemyId,{peer:hero,setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Lyra',hero];g.lyra.hp=1;g.lyraDeck=[...opening,bonus];
  g.tiles['1,0'].id='L068';g.tiles['1,0'].traits=['Urban','Arcane'];
  g.heroRuntimeStates={[hero]:{x:1,y:0,hp:7,maxHp:7,actions:0,conditions:[],hand:[card],deck:[],discard:[]}};
  g.equipped[hero]={Weapon:weapon,Accessory:[]};g.inventory[hero]=[];
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:price-3})).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,source=one(game),sourceId=source.roomEnemyId3301;
 const trial=copy(game),probe=one(trial);
 const effect=enemyId==='E097'&&W.activationStart(trial,probe,{activationPlan:plan=>plan}).effects.find(e=>e.ability==='E097.DrowningToll');
 if(enemyId==='E097')assert.equal(effect.targetId,'Lyra');
 const hitId=effect?null:`${W.phaseToken(game)}:${W.uid(game,source)}:1/1`;
 const witness={cardUid:card.uid,target:'Lyra',sourceId,enemyId:sourceId,heroKey:'0,0',enemyKey:'0,0',hitId,before:1,damage:1,
  witness:{amount:1,type:'',conditions:[]},...(effect?{effect}:{})};
 const request=(socket,id,proof)=>socket.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:job.phaseTxnId,targetId:hero,
  sourceHash1074:C.source.sha256,sourceUid:sourceId,temporalStasis1061:proof});
 const forged='FALSE-TEMPORAL-STASIS';
 assert.equal((await b.wait(request(b,forged,witness),m=>m.data?.id===forged)).type,'ENEMY_CHOICE_REJECTED1074');
 const unrelated='UNRELATED-TEMPORAL-STASIS';
 const wrong={...witness,heroKey:'1,0'};
 assert.equal((await a.wait(request(a,unrelated,wrong),m=>m.data?.id===unrelated)).data.optionId,'decline');
 const id='AUTHENTIC-TEMPORAL-STASIS',asked=b.messages.length,hostAt=request(a,id,witness);
 const offer=await b.wait(asked,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===id);
 assert.equal(offer.data.fallback,false);
 assert.equal(offer.data.options.find(option=>option.id==='stasis').label,`Play Temporal Stasis (${price} Action${price===1?'':'s'})`);
 const response={id,optionId:'stasis'};
 assert.equal((await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',response),m=>m.data?.id===id)).type,'ENEMY_CHOICE_REJECTED1074');
 b.send('ENEMY_CHOICE_RESPONSE1074',response);
 const approved=(await a.wait(hostAt,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===id)).data.temporalStasis1061;
 assert.equal(approved.stasis.draw,true);
 let played;
 S.heroDamage(game,'Lyra',1,{beforeDefeat:loss=>!!(played=Stasis.play(game,'Lyra',card.uid,loss))});
 assert.deepEqual(played.stasis,approved.stasis);
 game[Stasis.proofField]={[id]:approved};
 Object.assign(game,{round:2,phase:'Hero Phase',passedHeroes32521:{}});
 const committed=await a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.equal(committed.type,'ROUND_RESOLVE_ACK',committed.data.reason);
 const absent=(await a.canonical()).data.game;
 assert.deepEqual(absent.lyra[Stasis.field],approved.stasis);
 assert.equal(absent.lyra.hp,1);assert.equal(absent.lyra.x,9999);
 assert.deepEqual(absent.heroRuntimeStates[hero].discard,[card]);
 if(weapon==='EQ069')assert.deepEqual(absent.enemyRules1074.apprenticeWandCasts1061[hero],{cardId:card.id,cardUid:card.uid,round:1});
 const cannotClaim=await a.rpc('TURN_COMMAND','CLAIM_TURN',{round:2});
 assert.match(cannotClaim.data.reason,/off the battlefield/);
 const credential=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(a.ws,'close');a.ws.terminate();await ended;
 const resumed=await connect(name,'Lyra');
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 assert.deepEqual((await resumed.canonical()).data.game.lyra[Stasis.field],approved.stasis);
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{
  const rolledBack=await b.rpc('TURN_COMMAND','CLAIM_TURN',{round:2});
  assert.match(rolledBack.data.reason,/Temporal Stasis return could not be saved/);
 }finally{fs.rmdirSync(file+'.tmp');}
 assert.deepEqual((await resumed.canonical()).data.game.lyra[Stasis.field],approved.stasis);
 const startedNext=await b.rpc('TURN_COMMAND','CLAIM_TURN',{round:2});
 assert.equal(startedNext.type,'TURN_COMMAND_ACK',startedNext.data.reason);
 const returned=(await resumed.canonical()).data.game;
 assert.equal(returned.lyra[Stasis.field],undefined);
 assert.deepEqual([returned.lyra.x,returned.lyra.y,returned.lyra.hp],[0,0,1]);
 assert.deepEqual(returned.lyraHand.map(card=>card.uid),[...opening,bonus].map(card=>card.uid));
 assert.equal(returned.lyraDeck.length,0);
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN',{round:2})).type,'TURN_COMMAND_ACK');
 assert.deepEqual((await resumed.canonical()).data.game.lyraHand,returned.lyraHand);
});

for(const [enemy,quest,event,location,op,arg,objective,ability,option] of [
 ['E087','Q048','WE016','L161','Q048_BLOOM_ROOT_1074','rootId','L161#0','FeedingPulse','redirect'],
 ['E106','Q060','WE020','L198','Q060_DAMAGE_CHAIN_1074','chainId','L198#0','Heartshock','decline'],
 ['E125','Q072','WE024','L235','Q072_DAMAGE_WARD_1074','wardId','L235#0','BurningHalo','redirect'],
])test(`EQ005 ${ability} authenticates its canonical objective decision and preserves it across rejoin`,async()=>{
 const Sword=require('../public/knights-longsword-1061.js'),T=require('../public/quest-transition-rules-33626.js');
 const name='EQ005-PULSE-'+quest;
 const seed=fixture(enemy,{setup(g){
  Object.assign(g.campaign,{currentQuest:quest,activeEvent:event,questStatus:{[quest]:'Available'}});
  g.partyHeroes=['Lyra','Rowan'];g.lyra.actions=2;
  g.heroRuntimeStates={Rowan:{x:0,y:0,hp:12,maxHp:12,actions:1,conditions:[],hand:[],deck:[],discard:[]}};
  g.equipped.Rowan={Weapon:'EQ005',Accessory:[]};
  g.roomAuthority3300={version:'3.36.21',round:1,turnHero:'Lyra',started:{Lyra:true,Rowan:true},actions:{Lyra:2,Rowan:1}};
  Object.assign(g.tiles['0,0'],{id:location,revealed:true});
  if(quest==='Q048')g.campaign.c34Quest={id:quest,flags:{},objectives:{[objective]:{loc:location,hp:2,max:2,kind:'Bloom Root'}}};
  if(quest==='Q060')g.campaign.c56Quest={id:quest,resolved:false,flags:{revealed:{[location]:true},transformed:true,q060ChainCount:3,q060PartySize:2},
   objectives:Object.fromEntries(Array.from({length:3},(_,i)=>[`${location}#${i}`,{loc:location,hp:2,max:2,kind:'Deep Chain'}]))};
  if(quest==='Q072'){
   g.campaign.c56Quest=T.fallenSunSetup(g).quest;
   Object.assign(g.campaign.c56Quest.flags,{transformed:true,phase2Immediate:true});
  }
 }});
 const file=path.join(dir,name+'.json');
 fs.writeFileSync(file,JSON.stringify({state:{game:seed,adventureStarted32723:true}}));
 const a=await connect(name,'Lyra'),b=await connect(name,'Rowan');
 for(const player of [a,b])await player.wait(player.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const command={id:'OBJECTIVE-'+quest,tileKey:'0,0',[arg]:objective};
 const pulseBefore=(await a.canonical()).data.game;
 fs.mkdirSync(file+'.tmp');
 try{assert.match((await a.rpc('MECHANICS_COMMAND',op,command)).data.reason,/could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 const objectiveRollback=(await a.canonical()).data.game;
 assert.deepEqual(W.state(objectiveRollback).pending,W.state(pulseBefore).pending);
 assert.equal(objectiveRollback.lyra.actions,pulseBefore.lyra.actions);
 const step=await a.rpc('MECHANICS_COMMAND',op,command);
 assert.equal(step.type,'MECHANICS_COMMAND_ACK',step.data.reason);
 assert.equal(step.data.result.damage,1);
 const measure=g=>[g.lyra.hp,S.body(g,'Rowan').hp,S.body(g,'Rowan').actions];
 const pending=(await a.canonical()).data.game,choice=W.state(pending).pending.find(Sword.isDamageChoice);
 assert.deepEqual(measure(pending),[8,12,1]);assert.equal(choice.targetId,'Rowan');
 assert.equal(choice.holdTheLineDamage1061.targetId,'Lyra');
 assert.equal(choice.holdTheLineDamage1061.ability,enemy+'.'+ability);
 const request=(p,id)=>p.send('ENEMY_CHOICE_REQUEST1074',{id,sourceUid:choice.sourceUid,targetId:choice.targetId,
  sourceHash1074:C.source.sha256,ability:Sword.ability});
 const no='DENIED-'+quest;
 assert.equal((await a.wait(request(a,no),m=>m.data?.id===no)).type,'ENEMY_CHOICE_REJECTED1074');
 const original='PULSE-'+quest;
 assert.equal((await b.wait(request(b,original),m=>m.data?.id===original)).type,'ENEMY_CHOICE_OFFER1074');
 const credential=(await b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(b.ws,'close');b.ws.terminate();await ended;
 const owner=await connect(name,'Rowan');
 await owner.wait(owner.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 assert.deepEqual(W.state((await owner.canonical()).data.game).pending.find(Sword.isDamageChoice),choice);
 const resumed='RESUMED-'+quest;
 assert.equal((await owner.wait(request(owner,resumed),m=>m.data?.id===resumed)).type,'ENEMY_CHOICE_OFFER1074');
 const answer=(id,type)=>owner.wait(owner.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId:option}),m=>m.data?.id===id&&m.type===type);
 if(option==='redirect'){
  fs.mkdirSync(file+'.tmp');
  try{assert.match((await answer(resumed,'ENEMY_CHOICE_REJECTED1074')).data.reason,/could not be saved/);}
  finally{fs.rmdirSync(file+'.tmp');}
  const rolledBack=(await a.canonical()).data.game;
  assert.deepEqual(measure(rolledBack),[8,12,1]);assert.deepEqual(Sword.uses(rolledBack),[]);
 }
 assert.equal((await answer(resumed,'ENEMY_CHOICE_RESPONSE_ACK1074')).type,'ENEMY_CHOICE_RESPONSE_ACK1074');
 assert.equal((await answer(resumed,'ENEMY_CHOICE_RESPONSE_ACK1074')).data.duplicate,true);
 const after=(await a.canonical()).data.game;
 assert.deepEqual(measure(after),option==='redirect'?[8,11,0]:[7,12,1]);
 assert.equal(W.state(after).pending.some(Sword.isDamageChoice),false);
 assert.equal(Sword.uses(after).length,option==='redirect'?1:0);
 const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.deepEqual(measure(saved),measure(after));assert.deepEqual(Sword.uses(saved),Sword.uses(after));
});

async function eq005LegacyRoomPhase(enemy,setup){
 const {a,b,name}=await room(enemy,{owner:'Lyra',peer:'Rowan',setup(g,en){
  g.partyHeroes=['Lyra','Rowan'];
  g.heroRuntimeStates={Rowan:{x:0,y:0,hp:12,maxHp:12,actions:0,conditions:[],hand:[],deck:[],discard:[]}};
  g.equipped.Rowan={Weapon:'EQ005',Accessory:[]};
  setup(g,en);
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const started=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data;
 const approve=async(id,request)=>{
  const at=b.messages.length;const worker=a.send('ENEMY_CHOICE_REQUEST1074',request);
  const offer=await b.wait(at,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===id);
  assert.equal(offer.data.hero,'Rowan');assert.equal(offer.data.fallback,false);
  assert.equal((await a.wait(a.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId:'redirect'}),m=>m.data?.id===id)).type,'ENEMY_CHOICE_REJECTED1074');
  b.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId:'redirect'});
  return (await a.wait(worker,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===id)).data.holdTheLine;
 };
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 return {a,b,name,job,game:state.game,approve,commit};
}

test('EQ005 Resonant Toll authenticates the chosen damage branch and does not transfer a discarded card',async()=>{
 const Sword=require('../public/knights-longsword-1061.js');
 const {a,b,job,game,approve,commit}=await eq005LegacyRoomPhase('E096',(g,enemy)=>{
  Object.assign(g.campaign,{currentQuest:'Q051',questStatus:{Q051:'Available'},
   c56Quest:{id:'Q051',flags:{},objectives:{'L176#0':{loc:'L176',kind:'Bell Lock',hp:1}}}});
  g.tiles['0,0'].id='L176';g.lyraHand=[{id:'H002-001',uid:'original-owner-card',name:'Original owner card'}];
  g.tiles['0,0'].enemies.push({...copy(enemy),enemyUid1074:'second-bell-thrall'});
 });
 const [discardSource,damageSource]=game.tiles['0,0'].enemies;
 const toll=source=>W.activationStart(game,source,{activationPlan:plan=>plan}).effects.find(e=>e.ability==='E096.ResonantToll');
 const first=toll(discardSource),second=toll(damageSource);
 const offerToll=async(id,choice,optionId,cardUid)=>{
  const at=a.send('ENEMY_CHOICE_REQUEST1074',{id,sourceUid:choice.sourceUid,ability:choice.ability,targetId:choice.targetId,
   sourceHash1074:C.source.sha256,prompt:choice.prompt,options:choice.options.map(option=>({id:option.id,label:option.label,requiresCard:option.id==='discard'})),
   hand:game.lyraHand});
  assert.equal((await a.wait(at,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===id)).data.responderRole,'Lyra');
  assert.equal((await b.wait(b.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId:'damage'}),m=>m.data?.id===id)).type,'ENEMY_CHOICE_REJECTED1074');
  a.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId,cardUid});
  return (await a.wait(at,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===id)).data;
 };
 const approvedDiscard=await offerToll('EQ005-TOLL-DISCARD',first,'discard','original-owner-card');
 assert.equal(approvedDiscard.optionId,'discard');
 W.apply(game,first.options.find(o=>o.id==='discard').effects[0],{discardIndex:0});
 assert.deepEqual(game.lyraDiscard.map(card=>card.uid),['original-owner-card']);
 assert.equal(game.lyra.hp,8);
 const damage=second.options.find(o=>o.id==='damage').effects[0];
 const wearer=S.body(game,'Rowan'),proof= Sword.directOffer(game,'Rowan',damage);
 const request=(id,resonantTollChoiceId)=>({id,phaseTxnId:job.phaseTxnId,sourceUid:damageSource.roomEnemyId3301,
  targetId:'Rowan',sourceHash1074:C.source.sha256,holdTheLine1061:{sourceId:damage.sourceUid,sourceKey:'0,0',
   hitId:proof.hitId,damage:1,actions:wearer.actions,directEffect:damage,resonantTollChoiceId}});
 const no='EQ005-TOLL-NO-APPROVAL';
 assert.equal((await a.wait(a.send('ENEMY_CHOICE_REQUEST1074',request(no,approvedDiscard.id)),m=>m.data?.id===no)).data.optionId,'decline');
 const approvedDamage=await offerToll('EQ005-TOLL-DAMAGE',second,'damage');
 const id='EQ005-TOLL-REDIRECT',receipt=await approve(id,request(id,approvedDamage.id));
 const redirect=Sword.directAccept(game,'Rowan',damage);assert.deepEqual(redirect.receipt,receipt);
 W.apply(game,redirect.effect);
 assert.deepEqual([game.lyra.hp,wearer.hp,wearer.actions],[8,11,receipt.beforeActions-1]);
 Object.assign(game,{round:2,phase:'Hero Phase'});
 const saved=await commit();assert.equal(saved.type,'ROUND_RESOLVE_ACK',saved.data.reason);
 const final=(await b.canonical()).data.game;
 assert.equal(final.lyra.hp,8);assert.equal(S.body(final,'Rowan').hp,11);
 assert.deepEqual(Sword.uses(final),[receipt]);
});

test('EQ005 redirects a room Spiderling Attack after one authenticated legacy movement link',async()=>{
 const Sword=require('../public/knights-longsword-1061.js');
 const {a,b,job,game,approve,commit}=await eq005LegacyRoomPhase('E023',(g,enemy)=>{
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.tiles['0,0'].enemies=[];g.tiles['2,0'].enemies=[enemy];
  W.activationStart(g,enemy);
 });
 const source=W.all(game).find(row=>Sword.legacyEnemy(row.en));
 assert.equal(source.key,'1,0');assert.equal(W.enemyId(source.en),'');
 const wearer=S.body(game,'Rowan'),victim='Lyra';
 const hit={sourceId:source.en.roomEnemyId3301,victim,hitId:Sword.legacyHitId(game,source.en),damage:2};
 const request=(id,route)=>({id,phaseTxnId:job.phaseTxnId,sourceUid:hit.sourceId,targetId:'Rowan',sourceHash1074:C.source.sha256,
  holdTheLine1061:{...hit,sourceKey:'0,0',actions:wearer.actions,legacy:true,route}});
 const invalid='EQ005-SPIDERLING-WRONG-ORIGIN';
 assert.equal((await a.wait(a.send('ENEMY_CHOICE_REQUEST1074',request(invalid,['2,0','0,0'])),m=>m.data?.id===invalid)).type,'ENEMY_CHOICE_REJECTED1074');
 const id='EQ005-SPIDERLING-REDIRECT',receipt=await approve(id,request(id,['1,0','0,0']));
 source.t.enemies=source.t.enemies.filter(en=>en!==source.en);game.tiles['0,0'].enemies.push(source.en);
 assert.deepEqual(Sword.accept(game,'Rowan',hit),receipt);
 wearer.hp--;Object.assign(game,{round:2,phase:'Hero Phase'});
 const saved=await commit();assert.equal(saved.type,'ROUND_RESOLVE_ACK',saved.data.reason);
 const final=(await b.canonical()).data.game;
 assert.deepEqual([final.lyra.hp,S.body(final,'Rowan').hp],[8,11]);
 assert.deepEqual(Sword.uses(final),[receipt]);
});

for(const [quest,event,location,label,bossId,bossLabel,op,objectiveField,tileKey] of [
 ['Q051','WE017','L176','Bell Lock','E097','Bell-Keeper','Q051_FINAL_BELL_LOCK_1074','lockId','0,0'],
 ['Q063','WE021','L215','Solar Seal','E115','Cinder Seer','Q063_FINAL_SOLAR_SEAL_1074','sealId','1,0'],
 ['Q066','WE022','L224','Mirror Ward','E120','Vizier','Q066_FINAL_MIRROR_WARD_1074','wardId','0,2'],
])test(`${quest} pays the last ${label} and resumes one authenticated ${bossLabel} Attack with Hold the Line`,async()=>{
 const Sword=require('../public/knights-longsword-1061.js');
 const name=quest+'-FINAL-OBJECTIVE-ROOM-EXACT',roomFile=path.join(dir,name+'.json');
 const palace=quest==='Q066',sourceKey=palace?'0,1':tileKey;
 const objectiveIds=palace?['L223#0','L223#1','L224#0']:[0,1,2].map(index=>location+'#'+index);
 const seeded=fixture(bossId,{setup(g,enemy){
  Object.assign(g.campaign,{currentQuest:quest,activeEvent:event,questStatus:{[quest]:'Available'},
   c56Quest:{id:quest,resolved:false,counters:{},flags:{revealed:{[location]:true,...(palace?{L223:true}:{})}},
    objectives:Object.fromEntries(objectiveIds.map((id,index)=>[id,{loc:id.split('#')[0],hp:Number(index===2),max:2}]))}});
  if(palace){
   const [start,throne,hall]=Object.values(g.tiles);
   g.tiles={
    '0,0':{...start,id:'L219',edges:{S:1},enemies:[]},
    '0,1':{...throne,id:'L223',edges:{N:1,S:1},revealed:true,enemies:[enemy]},
    '0,2':{...hall,id:'L224',edges:{N:1},revealed:true,enemies:[]},
   };
  }else{
   if(quest==='Q063')Object.assign(g.tiles['0,0'],{id:'L214',enemies:[]});
   Object.assign(g.tiles[tileKey],{id:location,revealed:true,enemies:[enemy]});
  }
  const [x,y]=tileKey.split(',').map(Number);
  g.partyHeroes=['Lyra','Rowan'];Object.assign(g.lyra,{x,y,actions:1});
  g.heroRuntimeStates={Rowan:{hp:12,maxHp:12,x,y,actions:1,conditions:[],hand:[],deck:[],discard:[]}};
  g.equipped.Rowan={Weapon:'EQ005',Accessory:[]};
  g.roomAuthority3300={version:'3.36.21',round:1,turnHero:'Lyra',started:{Lyra:true,Rowan:true},actions:{Lyra:1,Rowan:1}};
 }});
 fs.writeFileSync(roomFile,JSON.stringify({state:{game:seeded,adventureStarted32723:true}}));
 const actor=await connect(name,'Lyra'),wearer=await connect(name,'Rowan');
 for(const player of [actor,wearer])await player.wait(player.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const finalId=objectiveIds[2],command={id:quest+'-PAY-FINAL-OBJECTIVE',tileKey,[objectiveField]:finalId};
 const pay=(player,fields={})=>player.rpc('MECHANICS_COMMAND',op,{...command,...fields});
 const monitor=game=>({locks:Object.values(game.campaign.c56Quest.objectives).map(lock=>lock.hp),
  lyra:game.lyra.hp,rowan:S.body(game,'Rowan').hp,lyraActions:game.lyra.actions,rowanActions:S.body(game,'Rowan').actions,
  paid:W.finalObjectiveAttackReceipt(game),pending:W.state(game).pending.filter(W.isFinalObjectiveAttack),uses:Sword.uses(game)});
 const before=monitor((await actor.canonical()).data.game);
 assert.deepEqual(before,{locks:[0,0,1],lyra:8,rowan:12,lyraActions:1,rowanActions:1,paid:undefined,pending:[],uses:[]});
 assert.equal((await pay(wearer)).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await pay(actor,{tileKey:'2,0'})).type,'MECHANICS_COMMAND_REJECTED');
 fs.mkdirSync(roomFile+'.tmp');
 try{assert.match((await pay(actor)).data.reason,/payment could not be saved/);}
 finally{fs.rmdirSync(roomFile+'.tmp');}
 assert.deepEqual(monitor((await wearer.canonical()).data.game),before);
 const staged=actor.messages.length,paid=await pay(actor);
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 const announcement=await actor.wait(staged,m=>m.type==='ENEMY_ACTIVATION_PENDING1074');
 const stagedGame=(await wearer.canonical()).data.game,queued=monitor(stagedGame);
 assert.deepEqual([queued.locks,queued.lyraActions,queued.rowanActions,queued.lyra,queued.rowan],[[0,0,0],0,1,8,12]);
 assert.deepEqual(queued.paid.result,paid.data.result);
 assert.equal(queued.pending.length,1);
 assert.equal(queued.pending[0].actor,'Lyra');
 assert.equal(queued.pending[0].key,sourceKey);
 assert.equal(queued.paid.result.attackTileKey,palace?sourceKey:undefined);
 const boss=one(stagedGame),enemyId=boss.roomEnemyId3301;
 assert.equal(announcement.data.enemyId,enemyId);assert.equal(W.enemyId(boss),bossId);
 assert.equal((await pay(actor)).data.duplicate,true);
 assert.equal((await pay(actor,{[objectiveField]:objectiveIds[1]})).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await pay(actor,{id:'OTHER-'+quest+'-COMMAND'})).type,'MECHANICS_COMMAND_REJECTED');
 const request=(player,selected=enemyId)=>player.send('ENEMY_ACTIVATION_REQUEST1074',{enemyId:selected,sourceHash1074:C.source.sha256});
 assert.equal((await wearer.wait(request(wearer),m=>m.type==='ENEMY_ACTIVATION_REJECTED1074')).type,'ENEMY_ACTIVATION_REJECTED1074');
 assert.equal((await actor.wait(request(actor,'wrong-boss'),m=>m.type==='ENEMY_ACTIVATION_REJECTED1074')).type,'ENEMY_ACTIVATION_REJECTED1074');
 const job=(await actor.wait(request(actor),m=>m.type==='ENEMY_ACTIVATION_RESOLVE1074')).data;
 assert.equal(job.effect.id,queued.pending[0].id);
 const state=job.state,game=state.game,source=one(game),attackId=`${W.phaseToken(game)}:${W.uid(game,source)}:${Number(source.enemyState1074?.activationSerial||0)+1}/1`;
 const hit={sourceId:enemyId,sourceKey,victim:'Lyra',hitId:attackId,actions:1,damage:3};
 const holdRequest=(id,hitId=attackId)=>({id,phaseTxnId:job.token,sourceUid:enemyId,targetId:'Rowan',sourceHash1074:C.source.sha256,
  holdTheLine1061:{...hit,hitId}});
 const extra=quest+'-EXTRA-ATTACK';
 assert.match((await actor.wait(actor.send('ENEMY_CHOICE_REQUEST1074',holdRequest(extra,attackId.replace(/1$/,'2'))),m=>m.data?.id===extra)).data.reason,/one Attack/);
 const choice=quest+'-HOLD-THE-LINE',ownerAt=wearer.messages.length,workerAt=actor.send('ENEMY_CHOICE_REQUEST1074',holdRequest(choice));
 const offer=(await wearer.wait(ownerAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===choice)).data;
 assert.equal(offer.responderRole,'Rowan');assert.equal(offer.fallback,false);
 assert.equal((await actor.wait(actor.send('ENEMY_CHOICE_RESPONSE1074',{id:choice,optionId:'redirect'}),m=>m.data?.id===choice)).type,'ENEMY_CHOICE_REJECTED1074');
 const credential=(await wearer.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const disconnected=once(wearer.ws,'close');wearer.ws.terminate();await disconnected;
 const resumed=await connect(name,'Rowan'),resumedAt=resumed.send('JOIN',{rejoinToken3321:credential});
 await resumed.wait(resumedAt,m=>m.type==='ADVENTURE_RESUME');
 await resumed.wait(resumedAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===choice);
 assert.deepEqual(monitor((await resumed.canonical()).data.game),queued);
 resumed.send('ENEMY_CHOICE_RESPONSE1074',{id:choice,optionId:'redirect'});
 const approved=(await actor.wait(workerAt,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===choice)).data.holdTheLine;
 assert.deepEqual(Sword.accept(game,'Rowan',hit),approved);
 game.heroRuntimeStates.Rowan.hp--;
 source.activatedRound=game.round;
 W.state(game).pending=W.state(game).pending.filter(effect=>effect.id!==job.effect.id);
 const commit=()=>actor.wait(actor.send('ENEMY_ACTIVATION_RESULT1074',{token:job.token,beforeDigest:job.beforeDigest,enemyId,
  sourceHash1074:C.source.sha256,state}),m=>['ENEMY_ACTIVATION_ACK1074','ENEMY_ACTIVATION_REJECTED1074'].includes(m.type));
 game.campaign.c56Quest.objectives[finalId].hp=1;
 assert.match((await commit()).data.reason,new RegExp(`exact paid final ${label}`));
 game.campaign.c56Quest.objectives[finalId].hp=0;
 fs.mkdirSync(roomFile+'.tmp');
 try{assert.match((await commit()).data.reason,/could not be saved/);}
 finally{fs.rmdirSync(roomFile+'.tmp');}
 assert.deepEqual(monitor((await resumed.canonical()).data.game),queued);
 const committed=await commit();assert.equal(committed.type,'ENEMY_ACTIVATION_ACK1074',committed.data.reason);
 assert.equal((await commit()).data.duplicate,true);
 assert.equal((await pay(actor)).data.duplicate,true);
 const durable=JSON.parse(fs.readFileSync(roomFile,'utf8')).state.game;
 assert.deepEqual(monitor(durable),{...queued,rowan:11,rowanActions:0,pending:[],uses:[approved]});
 assert.equal(W.all(durable).length,1);
 assert.equal(one(durable).activatedRound,durable.round);
 assert.equal(W.find(durable,enemyId,false).key,sourceKey);
});

test('Q066 rejects a Vizier Attack when LT187 removed one of the three Mirror Wards',async()=>{
 const {a,b}=await room('E120',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q066',activeEvent:'WE022',questStatus:{Q066:'Available'},
   c56Quest:{id:'Q066',resolved:false,counters:{},flags:{revealed:{L223:true,L224:true}},objectives:{
    'L223#0':{loc:'L223',hp:2,max:2},'L223#1':{loc:'L223',hp:0,max:2},'L224#0':{loc:'L224',hp:1,max:2},
   }}});
  Object.assign(g.tiles['0,0'],{id:'L223',revealed:true});
  Object.assign(g.tiles['1,0'],{id:'L224',revealed:true});
  g.lyra.x=1;g.partyQuestItems=['LT187'];
  assert.equal(W.q066WardAid(g),true);
 }});
 const before=(await a.canonical()).data.game;
 assert.equal(W.q066WardRemoved(before),true);
 const attempt=await a.rpc('MECHANICS_COMMAND','Q066_FINAL_MIRROR_WARD_1074',{id:'Q066-SEAL-CANNOT-TRIGGER',tileKey:'1,0',wardId:'L224#0'});
 assert.equal(attempt.type,'MECHANICS_COMMAND_REJECTED');assert.match(attempt.data.reason,/final Mirror Ward/);
 const after=(await b.canonical()).data.game;
 assert.deepEqual(after.campaign.c56Quest.objectives,before.campaign.c56Quest.objectives);
 assert.equal(after.lyra.actions,before.lyra.actions);
 assert.equal(W.state(after).pending.some(W.isFinalObjectiveAttack),false);
 const requested=a.send('ENEMY_ACTIVATION_REQUEST1074',{enemyId:one(after).roomEnemyId3301,sourceHash1074:C.source.sha256});
 assert.match((await a.wait(requested,m=>m.type==='ENEMY_ACTIVATION_REJECTED1074')).data.reason,/No immediate Enemy activation/);
});

test('EQ005 Rot Cloud saves the actual defeat and gives only the wearer one choice in its Encounter',async()=>{
 const Sword=require('../public/knights-longsword-1061.js');
 const name='EQ005-ROT-CLOUD-EXACT',file=path.join(dir,name+'.json');
 const seed=fixture('E069',{enemy:{hp:1,encounterToken:'rot-cloud-combat'},setup(g,enemy){
  Object.assign(g.campaign,{currentQuest:'Q034',activeEvent:'WE012',questStatus:{Q034:'Available'}});
  g.partyHeroes=['Lyra','Rowan'];g.lyra.actions=2;
  g.heroRuntimeStates={Rowan:{x:0,y:0,hp:12,maxHp:12,actions:2,conditions:[],hand:[],deck:[],discard:[]}};
  g.equipped.Rowan={Weapon:'EQ005',Accessory:[]};
  g.roomAuthority3300={version:'3.36.21',round:1,turnHero:'Lyra',started:{Lyra:true,Rowan:true},actions:{Lyra:2,Rowan:2}};
  g.tiles['0,0'].enemies.push({...copy(enemy),enemyUid1074:'second-real-blightling'});
 }});
 fs.writeFileSync(file,JSON.stringify({state:{game:seed,adventureStarted32723:true}}));
 const attacker=await connect(name,'Lyra'),wearer=await connect(name,'Rowan');
 for(const player of [attacker,wearer])await player.wait(player.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const check=game=>({lyra:game.lyra.hp,rowan:S.body(game,'Rowan').hp,actions:S.body(game,'Rowan').actions,
  enemies:W.all(game).map(row=>row.en.roomEnemyId3301),pending:W.state(game).pending.filter(Sword.isDamageChoice),uses:Sword.uses(game)});
 const before=(await attacker.canonical()).data.game,initial=check(before),source=one(before);
 const packet=damagePacket(before,1,{attackerKind:'hero'});
 const attack=(p,id,proof=packet)=>p.rpc('COMBAT_COMMAND','',{id,changes:proof.changes,enemyEvents1074:[proof.event]});
 assert.equal((await attack(wearer,'ROT-CLOUD-FAKE-ATTACKER')).type,'COMBAT_COMMAND_REJECTED');
 const id='ROT-CLOUD-FIRST-ACTUAL-DEFEAT';
 fs.mkdirSync(file+'.tmp');
 try{assert.match((await attack(attacker,id)).data.reason,/Blightling’s defeat could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 assert.deepEqual(check((await wearer.canonical()).data.game),initial);
 const committed=await attack(attacker,id);
 assert.equal(committed.type,'COMBAT_COMMAND_ACK',committed.data.reason);
 const staged=(await wearer.canonical()).data.game,queued=check(staged),choice=queued.pending[0];
 assert.deepEqual([queued.lyra,queued.rowan,queued.actions,queued.enemies.length],[8,12,2,1]);
 assert.equal(W.find(staged,source.roomEnemyId3301),null);
 assert.equal(queued.pending.length,1);assert.equal(choice.targetId,'Rowan');
 assert.deepEqual([choice.holdTheLineDamage1061.targetId,choice.holdTheLineReceipt1061.defeatAttacker,choice.holdTheLineReceipt1061.defeatEventId],
  ['Lyra','Lyra',packet.eventId]);
 const request=(p,id)=>p.send('ENEMY_CHOICE_REQUEST1074',{id,sourceUid:choice.sourceUid,targetId:'Rowan',sourceHash1074:C.source.sha256,ability:Sword.ability});
 const denied='ROT-CLOUD-INVALID-REVIEWER';
 assert.equal((await attacker.wait(request(attacker,denied),m=>m.data?.id===denied)).type,'ENEMY_CHOICE_REJECTED1074');
 const original='ROT-CLOUD-OWNER-OFFER';
 assert.equal((await wearer.wait(request(wearer,original),m=>m.data?.id===original)).type,'ENEMY_CHOICE_OFFER1074');
 const rejoin=(await wearer.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(wearer.ws,'close');wearer.ws.terminate();await closed;
 const owner=await connect(name,'Rowan');
 await owner.wait(owner.send('JOIN',{rejoinToken3321:rejoin}),m=>m.type==='ROOM_STATE');
 assert.deepEqual(check((await owner.canonical()).data.game),queued);
 const resumed='ROT-CLOUD-RESUMED-OWNER';
 assert.equal((await owner.wait(request(owner,resumed),m=>m.data?.id===resumed)).type,'ENEMY_CHOICE_OFFER1074');
 const answer=type=>owner.wait(owner.send('ENEMY_CHOICE_RESPONSE1074',{id:resumed,optionId:'redirect'}),m=>m.data?.id===resumed&&m.type===type);
 fs.mkdirSync(file+'.tmp');
 try{assert.match((await answer('ENEMY_CHOICE_REJECTED1074')).data.reason,/Hold the Line could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 assert.deepEqual(check((await attacker.canonical()).data.game),queued);
 await answer('ENEMY_CHOICE_RESPONSE_ACK1074');
 assert.equal((await answer('ENEMY_CHOICE_RESPONSE_ACK1074')).data.duplicate,true);
 const settled=(await owner.canonical()).data.game,after=check(settled);
 assert.deepEqual(after,{...queued,rowan:11,actions:1,pending:[],uses:[choice.holdTheLineReceipt1061]});
 assert.deepEqual(check(JSON.parse(fs.readFileSync(file,'utf8')).state.game),after);
 const second=damagePacket(settled,1,{attackerKind:'hero'});
 assert.equal((await attack(attacker,'ROT-CLOUD-SECOND-SAME-ENCOUNTER',second)).type,'COMBAT_COMMAND_ACK');
 const final=(await owner.canonical()).data.game;
 assert.deepEqual(check(final),{...after,lyra:7,enemies:[]});
 assert.equal(final.enemyRules1074.damageCredits[second.eventId],undefined);
});

test('EQ005 Rot Cloud completes the other damage when one combat command defeats two Blightlings',async()=>{
 const Sword=require('../public/knights-longsword-1061.js'),name='EQ005-TWO-ROT-CLOUDS';
 const seed=fixture('E069',{enemy:{hp:1,encounterToken:'two-clouds'},setup(g,enemy){
  Object.assign(g.campaign,{currentQuest:'Q034',activeEvent:'WE012',questStatus:{Q034:'Available'}});
  g.partyHeroes=['Lyra','Rowan'];g.lyra.actions=2;
  g.heroRuntimeStates={Rowan:{x:0,y:0,hp:12,maxHp:12,actions:2,conditions:[],hand:[],deck:[],discard:[]}};
  g.equipped.Rowan={Weapon:'EQ005',Accessory:[]};
  g.roomAuthority3300={version:'3.36.21',round:1,turnHero:'Lyra',started:{Lyra:true,Rowan:true},actions:{Lyra:2,Rowan:2}};
  g.tiles['0,0'].enemies.push({...copy(enemy),enemyUid1074:'next-rot-target'});
 }});
 fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify({state:{game:seed,adventureStarted32723:true}}));
 const attacker=await connect(name,'Lyra'),wearer=await connect(name,'Rowan');
 for(const player of [attacker,wearer])await player.wait(player.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const before=(await attacker.canonical()).data.game,first=damagePacket(before,1,{attackerKind:'hero'}),other=copy(before);
 other.tiles['0,0'].enemies.reverse();
 const second=damagePacket(other,1,{attackerKind:'hero'});
 const attack=await attacker.rpc('COMBAT_COMMAND','',{changes:[...first.changes,...second.changes],enemyEvents1074:[first.event,second.event]});
 assert.equal(attack.type,'COMBAT_COMMAND_ACK',attack.data.reason);
 const staged=(await wearer.canonical()).data.game,choices=W.state(staged).pending.filter(Sword.isDamageChoice);
 assert.equal(choices.length,2);
 const [one,two]=choices;
 assert.equal(one.holdTheLineReceipt1061.encounter,two.holdTheLineReceipt1061.encounter);
 const request=(choice,id)=>wearer.send('ENEMY_CHOICE_REQUEST1074',{id,sourceUid:choice.sourceUid,targetId:'Rowan',
  sourceHash1074:C.source.sha256,ability:Sword.ability});
 for(const [choice,id] of [[one,'FIRST-CLOUD'],[two,'SECOND-CLOUD']])
  assert.equal((await wearer.wait(request(choice,id),m=>m.data?.id===id)).type,'ENEMY_CHOICE_OFFER1074');
 const approve=id=>wearer.wait(wearer.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId:'redirect'}),m=>m.data?.id===id&&
  ['ENEMY_CHOICE_RESPONSE_ACK1074','ENEMY_CHOICE_REJECTED1074'].includes(m.type));
 assert.equal((await approve('FIRST-CLOUD')).type,'ENEMY_CHOICE_RESPONSE_ACK1074');
 assert.equal((await approve('SECOND-CLOUD')).type,'ENEMY_CHOICE_REJECTED1074');
 const after=(await wearer.canonical()).data.game;
 assert.deepEqual([after.lyra.hp,S.body(after,'Rowan').hp,S.body(after,'Rowan').actions],[7,11,1]);
 assert.deepEqual(Sword.uses(after),[one.holdTheLineReceipt1061]);
 assert.equal(W.state(after).pending.some(Sword.isDamageChoice),false);
});

for(const [weapon,price] of [['EQ128',40],['EQ131',35]])test(`${weapon} is bought as finite Lost Merchant stock and remains equipped through rejoin`,async()=>{
 const {a,b,name}=await room('E025',{setup(g,enemy){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.gold=100;
  g.tiles['0,0']={...g.tiles['0,0'],terrain:'Forest',searchCount:0,searchLimit:1,enemies:[]};
  g.tiles['1,0'].enemies=[enemy];
  g.equipmentDecks={Common:[weapon]};
  g.searchDeck=[{id:'SD080',name:'Lost Merchant',elig:['Forest']}];
 }});
 const draw=await a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD080']});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 const found=await a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE');
 assert.equal(found.data.result.lostMerchant1061.opened,true);
 const before=(await b.canonical()).data.game;
 const purchased=await a.rpc('MECHANICS_COMMAND','MERCHANT_BUY',{itemId:weapon,kind:'equipment',
  baseResourceSeq:before.resourceAuthority3310.seq,quotedPrice:price});
 assert.equal(purchased.type,'MECHANICS_COMMAND_ACK',purchased.data.reason);
 const snapshot=copy((await a.wait(a.send('REQUEST_RESOURCE_STATE',{}),m=>m.type==='RESOURCE_STATE')).data);
 const copyIndex=snapshot.resources.inventory.Lyra.findIndex(item=>item.id===weapon);
 assert.equal(copyIndex,0);assert.equal(snapshot.resources.inventory.Lyra[copyIndex].qty,1);
 assert.equal(snapshot.resources.gold,100-price);assert.deepEqual(snapshot.resources.equipmentDecks.Common,[]);
 snapshot.resources.inventory.Lyra.splice(copyIndex,1);
 snapshot.resources.equipped.Lyra.Weapon=weapon;
 const equipped=await a.rpc('RESOURCE_COMMAND','',{baseSeq:snapshot.seq,resources:snapshot.resources});
 assert.equal(equipped.type,'RESOURCE_COMMAND_ACK',equipped.data.reason);
 const token=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token,ended=once(a.ws,'close');a.ws.terminate();await ended;
 const resumed=await connect(name,'Lyra');
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
 const saved=(await resumed.canonical()).data.game;
 assert.equal(saved.equipped.Lyra.Weapon,weapon);assert.deepEqual(saved.inventory.Lyra,[]);
 assert.deepEqual(saved.equipmentDecks.Common,[]);assert.equal(saved.gold,100-price);
});

for(const weapon of ['EQ128','EQ131'])test(`${weapon} verifies its first qualifying Armor bypass and saves the Encounter use`,async()=>{
 const ranged=weapon==='EQ128',hero='Lyra',token=`${weapon}-owned-encounter`;
 const {a,b,name}=await room('E025',{enemy:{encounterToken:token,hp:30,max:30},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.activeEncounter320={token,id:'EN001'};
  g.equipped[hero].Weapon=weapon;
  g.equipmentDecks={Common:[]};
  if(ranged){g.tiles['1,0'].enemies=g.tiles['0,0'].enemies;g.tiles['0,0'].enemies=[];}
  else g.tiles['0,0'].enemies.push({...C.get('E002'),enemyId:'E002',enemyUid1074:'armor-zero-archer',hp:20,max:20,
   encounterToken:token,conditions:[]});
 }});
 let retry,lastPiercing;
 const strike=async(target,ignored,{breakSave=false}={})=>{
  const paid=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'basic-attack-payment',combatPending33621:true});
  assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
  const live=(await a.canonical()).data.game,trial=copy(live),entry=W.find(trial,target,false),enemy=entry.en;
  const attack={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,ranged,melee:!ranged,damageType:'Physical',
   eventId:`${weapon}-attack-${++eventSerial}`};
  const armor=W.effectiveEnemyArmor(trial,enemy,attack),withoutBonus=4-armor,minimum=1,incoming=Math.max(minimum,withoutBonus);
  const plan=W.encounterPiercingPlan(trial,hero,enemy,attack);
  const pierced=W.encounterPiercingMath(plan,incoming,{armor,minimum,withoutBonus});
  assert.equal(pierced?.ignored??0,ignored);
  if(pierced)attack.encounterPiercing1061=pierced;
  const expected=W.damageEnemy(trial,enemy,Math.max(minimum,withoutBonus+ignored),attack).damage;
  const packet={id:`${weapon}-COMBAT-${eventSerial}`,changes:[{enemyId:target,hpDelta:-expected}],
   enemyEvents1074:[{enemyId:target,attack,incoming,afterDamage:expected,beforeState:copy(W.find(live,target,false).en.enemyState1074||{})}]};
  const before=W.find(live,target,false).en.hp;
  if(!pierced&&lastPiercing){
   const oldClaim=copy(packet);oldClaim.id+='-already-spent';oldClaim.enemyEvents1074[0].attack.encounterPiercing1061=lastPiercing;
   assert.match((await a.rpc('COMBAT_COMMAND','',oldClaim)).data.reason,/first qualifying Attack/);
  }
  if(breakSave){
   const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
   try{assert.match((await a.rpc('COMBAT_COMMAND','',packet)).data.reason,/encounter Attack could not be saved/);}
   finally{fs.rmdirSync(file+'.tmp');}
   const rolledBack=(await b.canonical()).data.game;
   assert.equal(W.find(rolledBack,target,false).en.hp,before);
   assert.equal(W.state(rolledBack).receipts.encounterPiercing1061?.[hero]?.[weapon],undefined);
  }
  const settled=await a.rpc('COMBAT_COMMAND','',packet);
  assert.equal(settled.type,'COMBAT_COMMAND_ACK',settled.data.reason);
  assert.equal(W.find((await b.canonical()).data.game,target,false).en.hp,before-expected);
  if(pierced){retry=attack.eventId;lastPiercing=pierced;}
 };
 const enemies=W.all((await b.canonical()).data.game),bear=enemies.find(row=>W.enemyId(row.en)==='E025').en.roomEnemyId3301;
 if(!ranged)await strike(enemies.find(row=>W.enemyId(row.en)==='E002').en.roomEnemyId3301,0);
 await strike(bear,1,{breakSave:true});
 const first=(await b.canonical()).data.game,firstUse=W.state(first).receipts.encounterPiercing1061?.[hero]?.[weapon];
 assert.deepEqual(Object.values(firstUse),[{eventId:retry}]);
 await strike(bear,0);
 const credential=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token,ended=once(a.ws,'close');a.ws.terminate();await ended;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 for(const saved of [(await resumed.canonical()).data.game,JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game]){
  assert.deepEqual(W.state(saved).receipts.encounterPiercing1061?.[hero]?.[weapon],firstUse);
  const enemy=W.find(saved,bear,false).en;
  assert.equal(W.encounterPiercingPlan(saved,hero,enemy,{isAttack:true}),null);
  assert.equal(enemy.hp,25);
 }
});

test('LT187 Q071 verifies the exact paid Mirage quote, refunds failed saves and retries a last-Action Move after rejoin',async()=>{
 const name='LT187-Q071-PERSISTED-MIRAGE',file=path.join(dir,name+'.json'),seed=fixture('E001',{setup(g){
  Object.assign(g.campaign,{currentQuest:'Q071',activeEvent:'WE024',c6Sunfall:6,questStatus:{Q071:'Available'},
   c56Quest:{id:'Q071',resolved:false,counters:{ascent:3},flags:{},objectives:{}}});
  Object.assign(g.tiles['0,0'],{id:'L228',name:'Fallen Sun Road',terrain:'Ruins',revealed:true,enemies:[]});
  Object.assign(g.tiles['1,0'],{id:'L229',name:'Crownless Throne',terrain:'Ruins',revealed:true,enemies:[],c56Mirage:true,c56Crushed:true});
  g.partyQuestItems=['LT187'];
 }});
 fs.writeFileSync(file,JSON.stringify({state:{game:seed,adventureStarted32723:true}}));
 const a=await connect(name,'Lyra'),b=await connect(name,'Aldric');
 for(const p of [a,b])await p.wait(p.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 assert.equal((await a.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
 const before=(await a.canonical()).data.game,quote=W.moveCost(before,'Lyra','1,0',{moveAction:true});
 assert.equal(quote.cost,0);
 const claim={fromKey:'0,0',toKey:'1,0',quote:quote.markers.oasisTax,ordinary:true,free:false};
 const pay=(p,id,override={})=>p.rpc('TURN_COMMAND','ADJUST_ACTIONS',{id,delta:-1,reason:'q071-oasis-move-payment',oasisMovePayment1061:claim,...override});
 const move=(p,id,overrides={})=>p.rpc('HERO_COMMAND','',{id,changes:[{hero:'Lyra',to:{x:1,y:0}}],enemyMoves1074:[{
  hero:'Lyra',fromKey:'0,0',toKey:'1,0',ordinaryPaid1061:true,forced:false,surcharge:0,entryHpDelta:0,
  q071OasisTax:claim.quote,...overrides
 }]});
 const state=async p=>{const g=(await p.canonical()).data.game;return {actions:g.lyra.actions,x:g.lyra.x,
  used:g.enemyRules1074?.markerReceipts?.oasisCovenantRoute,paid:g.enemyRules1074?.heroActionSpends?.Lyra?.oasisMovePayment1061};};
 const initial=await state(a);
 assert.match((await move(a,'LT187-MOVE-UNPAID')).data.reason,/paid general Actions/);
 assert.match((await pay(a,'LT187-ALTERED-QUOTE',{oasisMovePayment1061:{...claim,quote:{...claim.quote,kind:'Heat'}}})).data.reason,/Review the Mirage or Heat route/);
 assert.equal((await pay(b,'LT187-WRONG-HERO')).type,'TURN_COMMAND_REJECTED');
 fs.mkdirSync(file+'.tmp');
 try{assert.match((await pay(a,'LT187-MOVE-PAY')).data.reason,/movement payment could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 assert.deepEqual(await state(a),initial);
 assert.equal((await pay(a,'LT187-MOVE-PAY')).type,'TURN_COMMAND_ACK');
 const paid=await state(a);
 assert.deepEqual(paid,{...initial,actions:initial.actions-1,paid:{...claim,amount:1}});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_REJECTED');
 fs.mkdirSync(file+'.tmp');
 try{assert.match((await move(a,'LT187-ACTUAL-MOVE')).data.reason,/Mirage or Heat Move could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 assert.deepEqual(await state(a),initial);
 assert.equal((await pay(a,'LT187-PAY-BEFORE-REJOIN')).type,'TURN_COMMAND_ACK');
 assert.deepEqual(await state(a),paid);
 const token=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const closed=once(a.ws,'close');a.ws.terminate();await closed;
 const returning=await connect(name,'Lyra');
 await returning.wait(returning.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
 assert.deepEqual(await state(returning),initial);
 const resumed=await returning.rpc('TURN_COMMAND','CLAIM_TURN');
 assert.equal(resumed.type,'TURN_COMMAND_ACK',resumed.data.reason);
 const retry=await pay(returning,'LT187-RETRY-PAY');
 assert.equal(retry.type,'TURN_COMMAND_ACK',retry.data.reason);
 const committed=await move(returning,'LT187-ACTUAL-MOVE');
 assert.equal(committed.type,'HERO_COMMAND_ACK',committed.data.reason);
 assert.equal((await move(returning,'LT187-ACTUAL-MOVE')).data.duplicate,true);
 assert.deepEqual(await state(b),{x:1,actions:initial.actions-1,paid:undefined,used:quote.markers.oasisWaiver});
 const disk=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.deepEqual(disk.enemyRules1074.markerReceipts.oasisCovenantRoute,quote.markers.oasisWaiver);
 assert.deepEqual(disk.partyQuestItems,['LT187']);
 assert.equal(disk.tiles['1,0'].c56Crushed,true);
 assert.equal(W.moveCost(disk,'Aldric','1,0',{moveAction:true}).cost,1);
});

for(const weapon of ['EQ061','EQ069'])test(`${weapon} authenticates both Malefic Echo and Static Reprisal in the same Enemy activation`,async()=>{
 const Staff=require('../public/apprentice-staff-1061.js'),Wand=require('../public/apprentice-wand-1061.js');
 const name=`${weapon}-TWO-PRINTED-SPELL-REACTIONS`,file=path.join(dir,name+'.json'),encounter='apprentice-reaction-encounter';
 const cost=weapon==='EQ061'?0:1;
 const echo={id:'H013-017',uid:'apprentice-owned-echo',name:'Malefic Echo',cost:1,speed:'Reaction',traits:'Arcane; Curse; Spell'};
 const reprisal={id:'H011-018',uid:'apprentice-owned-reprisal',name:'Static Reprisal',cost:1,speed:'Reaction',traits:'Arcane; Lightning; Spell'};
 const cards={Veyra:echo,Malachar:reprisal};
 const seed=fixture('E001',{enemy:{hp:9,conditions:['Staggered'],encounterToken:encounter},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  g.partyHeroes=['Lyra','Malachar','Veyra'];g.lyra.x=2;
  g.activeEncounter320={id:'EN001',token:encounter};
  g.heroRuntimeStates={};
  for(const [hero,x] of [['Malachar',0],['Veyra',1]]){
   g.heroRuntimeStates[hero]={hp:7,maxHp:7,x,y:0,actions:cost,conditions:[],hand:[cards[hero]],deck:[],discard:[]};
   g.equipped[hero]={Weapon:weapon,Accessory:[]};
  }
  g.roomAuthority3300={version:'3.36.21',round:1,turnHero:'Lyra',started:{Lyra:true,Malachar:true,Veyra:true},
   actions:{Lyra:1,Malachar:cost,Veyra:cost}};
 }});
 fs.writeFileSync(file,JSON.stringify({state:{game:seed,adventureStarted32723:true}}));
 const worker=await connect(name,'Lyra'),malachar=await connect(name,'Malachar'),veyra=await connect(name,'Veyra');
 for(const p of [worker,malachar,veyra])await p.wait(p.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const started=worker.messages.length;
 assert.equal((await worker.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 for(const peer of [malachar,veyra]){
  if(cost)assert.equal((await peer.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  assert.equal((await peer.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 }
 const job=(await worker.wait(started,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await worker.canonical()).data,game=state.game,enemy=one(game),enemyId=enemy.roomEnemyId3301;
 const common={phaseTxnId:job.phaseTxnId,sourceHash1074:C.source.sha256,sourceUid:enemyId};
 const activation=`${game.campaign.instanceId32537}:Q003:1:1:enemy:1`;
 const effect={cardUid:echo.uid,status:'Staggered',token:activation,from:'1,0',to:'0,0'};
 const request=(id,owner,detail)=>worker.send('ENEMY_CHOICE_REQUEST1074',{...common,id,targetId:owner.hero,...detail});
 const denied=request('APPRENTICE-OLD-STATUS',veyra,{maleficEcho1061:{...effect,token:activation.replace('enemy:1','enemy:2')}});
 assert.equal((await worker.wait(denied,m=>m.data?.id==='APPRENTICE-OLD-STATUS')).data.optionId,'decline');
 const expectedPayment={cost,staffEncounter:weapon==='EQ061'?encounter:null};
 const accept=async(id,owner,detail,optionId)=>{
  const at=owner.messages.length;request(id,owner,detail);
  const offered=(await owner.wait(at,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data.id===id)).data;
  assert.match(optionId==='echo'?offered.prompt:offered.options[0].label,new RegExp(`for ${cost} Action|\\(${cost} Action`));
  const wrong=worker.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId});
  assert.equal((await worker.wait(wrong,m=>m.data?.id===id)).type,'ENEMY_CHOICE_REJECTED1074');
  const accepted=worker.messages.length;owner.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId});
  assert.deepEqual((await worker.wait(accepted,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data.id===id)).data.apprenticePayment1061,expectedPayment);
 };
 const echoId='APPRENTICE-ECHO';await accept(echoId,veyra,{maleficEcho1061:effect},'echo');
 const hitId=`${W.phaseToken(game)}:${enemy.enemyUid1074}:1/1`;
 const hit={heroHpBefore:7,heroHpAfter:5,heroKey:'0,0',enemyKey:'0,0',attackResolved:true};
 await accept('APPRENTICE-STATIC',malachar,{postDamageCounter1061:{stage:'offer',cardUid:reprisal.uid,hitId,hit}},'counter');
 const strike={enemyId,enemyHpBefore:9,enemyHpAfter:7,incoming:2,afterDamage:2,beforeState:{},heroConditions:[],enemyConditions:[],
  attack:{attackerId:'Malachar',isAttack:false,weaponAttack:false,ranged:false,damageType:'Lightning',eventId:'apprentice-two-lightning'}};
 const settle=(id,receipt)=>worker.wait(request(id,malachar,{postDamageCounter1061:{stage:'settle',cardUid:reprisal.uid,hitId,strike:receipt}}),m=>m.data?.id===id);
 assert.match((await settle('APPRENTICE-UNVERIFIED-STATIC',null)).data.reason,/needs its direct Lightning/);
 assert.match((await settle('APPRENTICE-EXTRA-STATIC',{...strike,incoming:3})).data.reason,/exactly 2 Lightning/);
 const confirmed=await settle('APPRENTICE-VERIFIED-STATIC',strike);
 assert.equal(confirmed.type,'ENEMY_CHOICE_RESULT1074',confirmed.data.reason);assert.equal(confirmed.data.damage,2);
 game.maleficEchoReceipts1061={[echoId]:{cardUid:echo.uid,enemyId,status:'Staggered',token:activation}};
 Object.assign(game,{round:2,phase:'Hero Phase'});enemy.hp=7;S.remove(enemy,'Staggered');
 S.body(game,'Malachar').hp=5;
 const commit=()=>worker.wait(worker.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/discard the exact approved physical card/);
 for(const hero of Object.keys(cards)){
  const unit=S.body(game,hero);unit.discard.push(unit.hand.shift());unit.actions-=cost;
 }
 fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,/Apprentice Reaction could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 assert.equal(one((await veyra.canonical()).data.game).hp,9);
 const done=await commit();assert.equal(done.type,'ROUND_RESOLVE_ACK',done.data.reason);
 const credential=(await veyra.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token,ended=once(veyra.ws,'close');
 veyra.ws.terminate();await ended;
 const resumed=await connect(name,'Veyra');
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 const saved=(await resumed.canonical()).data.game;
 assert.equal(one(saved).hp,7);assert.equal(S.body(saved,'Malachar').hp,5);assert.deepEqual(one(saved).conditions,[]);
 for(const [hero,card] of Object.entries(cards)){
  assert.deepEqual(S.body(saved,hero).discard,[card]);assert.deepEqual(S.body(saved,hero).hand,[]);
  if(weapon==='EQ061'){
   assert.equal(S.body(saved,hero)[Staff.field],encounter);
   assert.equal(Staff.reactionPayment(saved,hero,card).cost,1);
   const nextEncounter=copy(saved);
   one(nextEncounter).encounterToken=nextEncounter.activeEncounter320.token='next-apprentice-encounter';
   assert.equal(Staff.reactionPayment(nextEncounter,hero,card).cost,0);
  }else{
   assert.deepEqual(saved.enemyRules1074[Wand.field][hero],{cardId:card.id,cardUid:card.uid,round:1});
   assert.equal(Wand.firstCast({...saved,round:1},hero,card),null);
   assert.equal(Wand.firstCast(saved,hero,card).round,2);
  }
 }
});

for(const mode of ['remove','recover'])test(`Veteran’s Resolve applies one authenticated ${mode} choice and keeps the exact zones through rejoin`,async()=>{
 const card={id:'H001-018',uid:'room-veteran',name:"Veteran's Resolve",cost:1,speed:'Action'};
 const recovered={id:'H001-013',uid:'room-veteran-grant',name:'Coordinated Strike',cost:2,speed:'Action'};
 const {a:aldric,b:lyra,name}=await room('E027',{owner:'Aldric',peer:'Lyra',setup(g,snake){
  g.partyHeroes=['Aldric','Lyra'];g.activeHero='Aldric';g.heroHand=[card];g.heroDiscard=[recovered];
  g.heroDeck=['Shield Bash','Longsword Strike','Defensive Slash'].map((name,index)=>({id:`H001-00${index+1}`,uid:`room-veteran-deck-${index}`,name}));
  g.inspired=true;g.conditions=['Guarded'];g.statusDurations33628={Guarded:{round:1}};
  W.run(g,snake,'afterDamage',[W.normalHero(g,'Aldric'),1]);
 }});
 const read=game=>({hand:game.heroHand,discard:game.heroDiscard,actions:game.actions,inspired:game.inspired,
  conditions:game.conditions,durations:game.statusDurations33628,
  tether:W.state(game).effects.some(row=>row.type==='tether'),source:one(game).enemyState1074.constrictTargetId,
  cycle:W.state(game).grantPlayCycles?.[JSON.stringify(recovered.uid)]});
 const before=read((await aldric.canonical()).data.game),pathToSave=path.join(dir,name+'.json');
 assert.deepEqual([before.actions,before.source,before.tether],[3,'Aldric',true]);
 const args={id:`VETERAN-${mode}`,cardId:card.id,cardUid:card.uid,...(mode==='remove'?{condition:'SE018'}:{recoverUid:recovered.uid})};
 const run=(peer,body=args)=>peer.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',body);
 assert.equal((await run(lyra)).type,'MECHANICS_COMMAND_REJECTED');
 assert.match((await run(aldric,{...args,condition:'Guarded',recoverUid:recovered.uid})).data.reason,/Choose one discarded card or one Condition/);
 assert.deepEqual(read((await lyra.canonical()).data.game),before);
 fs.mkdirSync(pathToSave+'.tmp');
 try{assert.match((await run(aldric)).data.reason,/Veteran’s Resolve could not be saved/);}
 finally{fs.rmdirSync(pathToSave+'.tmp');}
 assert.deepEqual(read((await lyra.canonical()).data.game),before);
 const result=await run(aldric);assert.equal(result.type,'MECHANICS_COMMAND_ACK',result.data.reason);
 assert.equal((await run(aldric)).data.duplicate,true);
 const after=read((await lyra.canonical()).data.game);
 assert.equal(after.actions,2);assert.equal(after.inspired,true);assert.ok(after.durations.Guarded);
 if(mode==='remove'){
  assert.equal(result.data.result.removed,'Restrained');assert.equal(after.tether,false);assert.equal(after.source,undefined);
  assert.deepEqual(after.conditions,before.conditions.filter(row=>S.name(row)!=='Restrained'));
  assert.deepEqual(after.discard,[recovered,card]);assert.deepEqual(after.hand,before.hand.filter(row=>row.uid!==card.uid));
 }else{
  assert.equal(result.data.result.recoveredUid,recovered.uid);assert.equal(after.cycle,1);
  assert.equal(after.tether,true);assert.equal(after.source,'Aldric');assert.deepEqual(after.conditions,before.conditions);
  assert.deepEqual(after.discard,[card]);assert.deepEqual(after.hand,[...before.hand.filter(row=>row.uid!==card.uid),recovered]);
 }
 const rejoin=(await aldric.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token,closed=once(aldric.ws,'close');
 aldric.ws.terminate();await closed;
 const resumed=await connect(name,'Aldric');
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:rejoin}),m=>m.type==='ROOM_STATE');
 assert.deepEqual(read((await resumed.canonical()).data.game),after);
 assert.deepEqual(read(JSON.parse(fs.readFileSync(pathToSave,'utf8')).state.game),after);
});

for(const weapon of ['EQ061','EQ069'])test(`${weapon} Rot Cloud holds the final Blightling’s lethal damage for Vaelis’s own Temporal Stasis`,async()=>{
 const Stasis=require('../public/temporal-stasis-1061.js'),R=require('../server/temporal-stasis-1061.js');
 const name=`${weapon}-LETHAL-ROT-CLOUD`,file=path.join(dir,name+'.json'),token='real-blightling-encounter';
 const card={id:Stasis.cardId,uid:'rot-cloud-exact-stasis',name:'Temporal Stasis',cost:2,speed:'Reaction',traits:'Arcane; Time; Spell'};
 const cost=weapon==='EQ061'?1:2;
 const seed=fixture('E069',{enemy:{hp:1,encounterToken:token},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q034',activeEvent:'WE012',questStatus:{Q034:'Available'}});
  Object.assign(g.tiles['1,0'],{id:'L068',traits:['Arcane'],revealed:true});
  g.partyHeroes=['Lyra','Vaelis'];g.lyra.hp=1;g.lyra.actions=2;
  g.heroRuntimeStates={Vaelis:{x:1,y:0,hp:6,maxHp:6,actions:cost,conditions:[],hand:[card],deck:[],discard:[],
   statusActivation33627:{start:'vaelis-earlier-activation'}}};
  g.equipped.Vaelis={Weapon:weapon,Accessory:[]};
  g.activeEncounter320={id:'EN001',token};
  g.roomAuthority3300={version:'3.36.21',round:1,turnHero:'Lyra',started:{Lyra:true,Vaelis:true},actions:{Lyra:2,Vaelis:cost}};
 }});
 fs.writeFileSync(file,JSON.stringify({state:{game:seed,adventureStarted32723:true}}));
 const attacker=await connect(name,'Lyra'),caster=await connect(name,'Vaelis');
 for(const player of [attacker,caster])await player.wait(player.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const check=g=>({hp:g.lyra.hp,pos:W.key(S.position(g,'Lyra')),stasis:g.lyra[Stasis.field],fate:g.campaign.heroFates.Lyra,
  casterActions:S.body(g,'Vaelis').actions,hand:S.body(g,'Vaelis').hand,discard:S.body(g,'Vaelis').discard,
  focus:S.body(g,'Vaelis').apprenticeStaffUsedEncounter32611,quick:W.state(g).apprenticeWandCasts1061?.Vaelis,
  pending:W.state(g).pending.filter(R.isRotCloudChoice),enemies:W.all(g).length});
 const before=(await attacker.canonical()).data.game,source=W.uid(before,one(before));
 const packet=damagePacket(before,1,{attackerKind:'hero'});
 const reply=await attacker.rpc('COMBAT_COMMAND','',{id:`${weapon}-ACTUAL-BLIGHTLING-DEFEAT`,changes:packet.changes,enemyEvents1074:[packet.event]});
 assert.equal(reply.type,'COMBAT_COMMAND_ACK',reply.data.reason);
 const staged=(await caster.canonical()).data.game,pending=check(staged),[choice]=pending.pending;
 assert.deepEqual([pending.hp,pending.pos,pending.casterActions,pending.enemies,pending.pending.length],[1,'0,0',cost,0,1]);
 assert.equal(choice.sourceUid,source);assert.equal(choice.rotCloudStasis1061.cardUid,card.uid);
 assert.equal(choice.rotCloudStasis1061.triggerEncounter,token);
 const request=(peer,id)=>peer.wait(peer.send('ENEMY_CHOICE_REQUEST1074',{id,sourceUid:choice.sourceUid,
  targetId:'Vaelis',sourceHash1074:C.source.sha256,ability:Stasis.ability}),m=>m.data?.id===id);
 assert.equal((await request(attacker,'ROT-CLOUD-WRONG-OWNER')).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await attacker.rpc('TURN_COMMAND','PASS_TURN',{id:'ROT-CLOUD-CANNOT-PASS'})).type,'TURN_COMMAND_REJECTED');
 const offered=await request(caster,'ROT-CLOUD-OWNER');
 assert.equal(offered.type,'ENEMY_CHOICE_OFFER1074');
 assert.equal(offered.data.options[0].label,`Play Temporal Stasis (${cost} Action${cost===1?'':'s'})`);
 const rejoin=(await caster.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const ended=once(caster.ws,'close');caster.ws.terminate();await ended;
 const resumed=await connect(name,'Vaelis');
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:rejoin}),m=>m.type==='ROOM_STATE');
 assert.deepEqual(check((await resumed.canonical()).data.game),pending);
 assert.equal((await request(resumed,'ROT-CLOUD-OWNER-RESUMED')).type,'ENEMY_CHOICE_OFFER1074');
 const answer=(peer,id)=>(peer.wait(peer.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId:'stasis'}),m=>m.data?.id===id&&
  ['ENEMY_CHOICE_RESPONSE_ACK1074','ENEMY_CHOICE_REJECTED1074'].includes(m.type)));
 assert.equal((await answer(attacker,'ROT-CLOUD-OWNER-RESUMED')).type,'ENEMY_CHOICE_REJECTED1074');
 fs.mkdirSync(file+'.tmp');
 try{assert.match((await answer(resumed,'ROT-CLOUD-OWNER-RESUMED')).data.reason,/Temporal Stasis could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 assert.deepEqual(check((await attacker.canonical()).data.game),pending);
 assert.equal((await answer(resumed,'ROT-CLOUD-OWNER-RESUMED')).type,'ENEMY_CHOICE_RESPONSE_ACK1074');
 assert.equal((await answer(resumed,'ROT-CLOUD-OWNER-RESUMED')).data.duplicate,true);
 const saved=check(JSON.parse(fs.readFileSync(file,'utf8')).state.game);
 assert.deepEqual(check((await resumed.canonical()).data.game),saved);
 assert.deepEqual([saved.hp,saved.pos,saved.casterActions,saved.pending,saved.fate],[1,'9999,9999',0,[],undefined]);
 assert.deepEqual([saved.stasis.from,saved.stasis.draw,saved.stasis.cardUid,saved.stasis.casterTurn],['0,0',true,card.uid,'vaelis-earlier-activation']);
 assert.deepEqual(saved.hand,[]);assert.deepEqual(saved.discard,[card]);
 if(weapon==='EQ061'){assert.equal(saved.focus,token);assert.equal(saved.quick,undefined)}
 else{assert.equal(saved.focus,undefined);assert.deepEqual(saved.quick,{cardId:card.id,cardUid:card.uid,round:1})}
});

test('EQ061 Rot Cloud can save the Hero who took the lethal hit through Hold the Line',async()=>{
 const Stasis=require('../public/temporal-stasis-1061.js'),R=require('../server/temporal-stasis-1061.js');
 const Sword=require('../public/knights-longsword-1061.js'),name='ROT-CLOUD-HOLD-THEN-STASIS',token='shared-rot-cloud';
 const card={id:Stasis.cardId,uid:'rot-cloud-redirected-stasis',name:'Temporal Stasis',cost:2,speed:'Reaction',traits:'Arcane; Time; Spell'};
 const seed=fixture('E069',{enemy:{hp:1,encounterToken:token},setup(g){
  Object.assign(g.campaign,{currentQuest:'Q034',activeEvent:'WE012',questStatus:{Q034:'Available'}});
  g.partyHeroes=['Lyra','Rowan','Vaelis'];g.lyra.hp=1;g.lyra.actions=2;
  g.heroRuntimeStates={Rowan:{x:0,y:0,hp:1,maxHp:12,actions:1,conditions:[],hand:[],deck:[],discard:[]},
   Vaelis:{x:1,y:0,hp:6,maxHp:6,actions:1,conditions:[],hand:[card],deck:[],discard:[]}};
  g.equipped.Rowan={Weapon:'EQ005',Accessory:[]};g.equipped.Vaelis={Weapon:'EQ061',Accessory:[]};
  g.activeEncounter320={id:'EN001',token};
  g.roomAuthority3300={version:'3.36.21',round:1,turnHero:'Lyra',started:{Lyra:true,Rowan:true,Vaelis:true},actions:{Lyra:2,Rowan:1,Vaelis:1}};
 }});
 fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify({state:{game:seed,adventureStarted32723:true}}));
 const attacker=await connect(name,'Lyra'),wearer=await connect(name,'Rowan'),caster=await connect(name,'Vaelis');
 for(const player of [attacker,wearer,caster])await player.wait(player.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const before=(await attacker.canonical()).data.game,packet=damagePacket(before,1,{attackerKind:'hero'});
 const defeated=await attacker.rpc('COMBAT_COMMAND','',{changes:packet.changes,enemyEvents1074:[packet.event]});
 assert.equal(defeated.type,'COMBAT_COMMAND_ACK',defeated.data.reason);
 const select=async(peer,effect,id,optionId)=>{
  const offered=await peer.wait(peer.send('ENEMY_CHOICE_REQUEST1074',{id,targetId:effect.targetId,ability:effect.ability,
   sourceUid:effect.sourceUid,sourceHash1074:C.source.sha256}),m=>m.data?.id===id);
  assert.equal(offered.type,'ENEMY_CHOICE_OFFER1074',offered.data.reason);
  const answered=await peer.wait(peer.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId}),m=>m.data?.id===id&&
   ['ENEMY_CHOICE_RESPONSE_ACK1074','ENEMY_CHOICE_REJECTED1074'].includes(m.type));
  assert.equal(answered.type,'ENEMY_CHOICE_RESPONSE_ACK1074',answered.data.reason);
 };
 const pending=game=>W.state(game).pending;
 const staged=(await caster.canonical()).data.game;
 assert.equal(pending(staged).some(R.isRotCloudChoice),false);
 const hold=pending(staged).find(Sword.isDamageChoice);
 assert.equal(hold.holdTheLineDamage1061.targetId,'Lyra');
 await select(wearer,hold,'HOLD-ROT-CLOUD','redirect');
 const redirected=(await caster.canonical()).data.game,stasis=pending(redirected).find(R.isRotCloudChoice);
 assert.equal(stasis.rotCloudStasis1061.effect.targetId,'Rowan');
 assert.deepEqual([redirected.lyra.hp,S.body(redirected,'Rowan').hp,S.body(redirected,'Rowan').actions],[1,1,0]);
 await select(caster,stasis,'STASIS-ROT-CLOUD','stasis');
 const after=(await attacker.canonical()).data.game;
 assert.deepEqual([after.lyra.hp,after.lyra[Stasis.field],S.body(after,'Rowan').hp,W.key(S.position(after,'Rowan'))],[1,undefined,1,'9999,9999']);
 assert.equal(S.body(after,'Vaelis').apprenticeStaffUsedEncounter32611,token);
 assert.equal(Sword.uses(after).length,1);
 assert.equal(pending(after).some(R.isRotCloudChoice),false);
});


test('Banner of Unity records an authenticated progression Attack for its Hero and preserves the use through rejoin',async()=>{
 const {a,b,name}=await room('E001',{enemy:{hp:20,max:20,armor:4},setup(g){
  g.inventory.Aldric=[{kind:'loot',id:'LT142',key:'loot:LT142',qty:1}];
 }});
 const before=(await a.canonical()).data.game,enemy=one(before),enemyId=enemy.roomEnemyId3301;
 assert.equal(W.bannerAttackBonus(before,'Lyra'),1);
 const eventId='banner-progression-'+(++eventSerial);
 const attack={attackerId:'Lyra',attackerKind:'hero',isAttack:true,weaponAttack:false,
  ranged:false,melee:true,damageType:'Physical',equipmentRider1061:false,eventId};
 const packet={id:eventId,changes:[{enemyId,hpDelta:-3}],enemyEvents1074:[{
  enemyId,incoming:3,afterDamage:3,beforeState:enemy.enemyState1074||{},attack
 }]};
 const result=await a.rpc('COMBAT_COMMAND','',packet);
 assert.equal(result.type,'COMBAT_COMMAND_ACK',result.data.reason);
 const check=game=>{
  assert.equal(one(game).hp,17);
  assert.equal(game.enemyRules1074.receipts.bannerAttacks1061.Lyra,1);
  assert.equal(W.bannerAttackBonus(game,'Lyra'),0);
  assert.equal(W.bannerAttackBonus(game,'Aldric'),1);
 };
 check((await b.canonical()).data.game);
 check(JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game);
 assert.equal((await a.rpc('COMBAT_COMMAND','',packet)).data.duplicate,true);
 const token=(await a.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token,closed=once(a.ws,'close');
 a.ws.terminate();await closed;
 const joined=await connect(name,'Lyra');
 await joined.wait(joined.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
 check((await joined.canonical()).data.game);
});

for(const tempo of [false,true])test(tempo?'EQ143 No Witnesses applies Tempo after the paid room defeat and voluntary move':
 'No Witnesses uses the authenticated paid Lyra defeat and preserves owner-controlled moves and a free Attack across rejoin',async()=>{
 const NoWitnesses=require('../public/lyra-no-witnesses-1061.js');
 const {a,b,name}=await room('E001',{enemy:{hp:1,max:1,armor:0},setup(g){
  g.xp.Lyra=11900;g.levels.Lyra=15;
  if(tempo)g.equipped.Lyra.Accessory=['EQ143'];
  const champion=C.get('E015');
  g.tiles['2,0'].enemies.push({...copy(champion),enemyId:'E015',name:champion.name,hp:12,max:12,armor:0,conditions:[]});
 }});
 const baseline=(await a.canonical()).data.game,source=one(baseline),sourceId=source.roomEnemyId3301;
 const eventId='NO-WITNESSES-PAID-'+(++eventSerial);
 const packet={id:eventId,changes:[{enemyId:sourceId,hpDelta:-1,remove:true}],weaponAttack33621:{enemyId:sourceId},enemyEvents1074:[{
  enemyId:sourceId,incoming:1,afterDamage:1,beforeState:source.enemyState1074||{},
  attack:{attackerId:'Lyra',attackerKind:'hero',isAttack:true,ranged:false,melee:true,damageType:'Physical',
   equipmentRider1061:false,eventId,equipmentCard1061:'BASIC'}}]};
 const choice=(peer,body)=>peer.rpc('MECHANICS_COMMAND',NoWitnesses.op,{eventId,...body});
 assert.equal((await choice(a,{choice:'move',tileKey:'1,0'})).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'basic-attack-payment',combatPending33621:true})).type,'TURN_COMMAND_ACK');
 const paid=await a.rpc('COMBAT_COMMAND','',packet);
 assert.equal(paid.type,'COMBAT_COMMAND_ACK',paid.data.reason);
 let canonical=(await b.canonical()).data.game;
 assert.equal(W.find(canonical,sourceId,false),null);
 assert.equal(NoWitnesses.pending(canonical)?.eventId,eventId);
 assert.equal(starterUsed(canonical,'Lyra','EQ143'),undefined);
 assert.equal(canonical.lyra.actions,baseline.lyra.actions-1);
 assert.equal((await choice(b,{hero:'Lyra',choice:'move',tileKey:'1,0'})).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await choice(a,{choice:'move',tileKey:'2,0'})).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await choice(a,{choice:'move',tileKey:'1,0',eventId:'another-kill'})).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_REJECTED');

 const stale=(await a.canonical()).data;
 stale.game[NoWitnesses.field].moves=['2,0','1,0'];
 stale.game[NoWitnesses.field].used=true;
 stale.game[NoWitnesses.field].open=false;
 const patched=await patch(a,stale);
 assert.equal(patched.type,'STATE',patched.data.reason);
 canonical=(await b.canonical()).data.game;
 assert.deepEqual(NoWitnesses.pending(canonical)?.moves,[]);
 assert.equal(NoWitnesses.used(canonical),false);

 let move=await choice(a,{choice:'move',tileKey:'1,0'});
 assert.equal(move.type,'MECHANICS_COMMAND_ACK',move.data.reason);
 const credential=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token,closed=once(a.ws,'close');
 a.ws.terminate();await closed;
 const owner=await connect(name,'Lyra');
 await owner.wait(owner.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 canonical=(await owner.canonical()).data.game;
 assert.deepEqual(NoWitnesses.pending(canonical)?.moves,['1,0']);
 assert.equal(canonical.lyra.actions,baseline.lyra.actions-1);
 if(move.data.result.entryReceipt){
  const entry=move.data.result.entryReceipt;
  assert.equal((await owner.rpc('MECHANICS_COMMAND','CARD_ENTRY_COMPLETE',{entryId:entry.id,tileKey:entry.tileKey})).type,'MECHANICS_COMMAND_ACK');
 }
 move=await choice(owner,{choice:'move',tileKey:'2,0'});
 assert.equal(move.type,'MECHANICS_COMMAND_ACK',move.data.reason);
 if(move.data.result.entryReceipt){
  const entry=move.data.result.entryReceipt;
  assert.equal((await owner.rpc('MECHANICS_COMMAND','CARD_ENTRY_COMPLETE',{entryId:entry.id,tileKey:entry.tileKey})).type,'MECHANICS_COMMAND_ACK');
 }
 assert.equal((await choice(owner,{choice:'move',tileKey:'1,0'})).type,'MECHANICS_COMMAND_REJECTED');
 canonical=(await b.canonical()).data.game;
 const target=W.all(canonical).find(row=>W.enemyId(row.en)==='E015').en;
 const strike={id:'NO-WITNESSES-SETTLE',choice:'attack',targetId:target.roomEnemyId3301};
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await choice(owner,strike)).data.reason,/No Witnesses could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 const complete=await choice(owner,strike);
 assert.equal(complete.type,'MECHANICS_COMMAND_ACK',complete.data.reason);
 assert.equal(complete.data.result.cost,0);
 assert.equal((await choice(owner,strike)).data.duplicate,true);
 canonical=(await b.canonical()).data.game;
 assert.equal(W.find(canonical,target.roomEnemyId3301,false).en.hp,10-Number(tempo));
 assert.deepEqual([NoWitnesses.receipt(canonical).attack.attackValue,NoWitnesses.receipt(canonical).attack.armor,NoWitnesses.receipt(canonical).attack.damage],
  [4+Number(tempo),0,2+Number(tempo)]);
 if(tempo)assert.deepEqual(starterUsed(canonical,'Lyra','EQ143'),{round:canonical.round,eventId:null});
 assert.equal(canonical.lyra.actions,baseline.lyra.actions-1);
 assert.equal(NoWitnesses.used(canonical),true);
 assert.equal(NoWitnesses.pending(canonical),null);
});

for(const [hero,id,label,cost] of [['Aldric','H001-010','Brace',2],['Lyra','H002-010','Uncanny Reflexes',1]])
for(const weapon of ['EQ133','EQ134'])test(`${weapon} verifies the original ${label} attacker, Round damage and receipt`,async()=>{
 const aldric=hero==='Aldric',card={id,uid:'starter-'+id,name:label,cost,speed:'Reaction'};
 const {a,b,name}=await room('E009',{owner:'Aldric',peer:'Lyra',enemy:{hp:20,max:20,armor:0},setup(g){
  g[aldric?'heroHand':'lyraHand']=[card];g.equipped[hero]={Weapon:weapon,Accessory:[]};
  if(aldric)g.lyra.x=2;else g.hero.x=2;
  Object.assign(g.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
 }});
 assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const at=a.messages.length;
 assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 const job=(await a.wait(at,m=>m.type==='ROUND_RESOLVE')).data;
 const state=(await a.canonical()).data,game=state.game,enemy=one(game),enemyId=enemy.roomEnemyId3301,round=game.round;
 const owner=aldric?a:b,wrong=aldric?b:a;
 const request=(id,details)=>a.send('ENEMY_CHOICE_REQUEST1074',{id,phaseTxnId:job.phaseTxnId,sourceUid:enemyId,
  targetId:hero,sourceHash1074:C.source.sha256,cardUid:card.uid,...details});
 const choose=async(id,details,optionId)=>{
  const offeredAt=owner.messages.length;request(id,details);
  assert.equal((await owner.wait(offeredAt,m=>m.type==='ENEMY_CHOICE_OFFER1074'&&m.data?.id===id)).data.hero,hero);
  const wrongAt=wrong.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId});
  assert.equal((await wrong.wait(wrongAt,m=>m.data?.id===id)).type,'ENEMY_CHOICE_REJECTED1074');
  const resultAt=a.messages.length;owner.send('ENEMY_CHOICE_RESPONSE1074',{id,optionId});
  assert.equal((await a.wait(resultAt,m=>m.type==='ENEMY_CHOICE_RESULT1074'&&m.data?.id===id)).data.optionId,optionId);
 };
 const declared='starter-classic-declare';
 if(aldric){
  await choose('starter-brace-protect',{braceStage:'play',generalActions:3,damage:8},'brace');
  await choose(declared,{braceStage:'counter',hit:{heroHpBefore:12,heroHpAfter:8,heroKey:'0,0',enemyKey:'0,0'}},'counter');
 }else await choose(declared,{lyraStage:'declare'},'counter');
 const eventId='starter-classic-'+hero+'-'+weapon;
 const strike={enemyId,enemyHpBefore:20,enemyHpAfter:15,incoming:4,afterDamage:5,beforeState:{},heroConditions:[],enemyConditions:[],
  attack:{attackerId:hero,isAttack:true,weaponAttack:true,ranged:false,damageType:'Physical',eventId,
   starterRiposte1061:{weapon,round,cardUid:card.uid,minimum:1,withoutBonus:4}}};
 if(!aldric)Object.assign(strike,{sourceEnemyId:enemyId,sourceKey:'0,0',sourceConditions:[],enemyKey:'0,0',heroKey:'0,0',heroHp:3,
  payment:{cardUid:card.uid,before:3,after:2,attackOnly:0,discarded:true}});
 const settle=(id,strike)=>a.wait(request(id,aldric?{braceStage:'settle',strike}:{lyraStage:'settle-counter',priorId:declared,strike}),m=>m.data?.id===id);
 const forged=copy(strike);forged.attack.starterRiposte1061.cardUid='different-card';
 assert.match((await settle('starter-classic-forged-card',forged)).data.reason,/exact starter weapon/);
 const settled=await settle('starter-classic-settle',strike),receipt={round,eventId};
 assert.deepEqual(settled.data.starterRiposte1061,{hero,scope:W.scope(game),weapon,receipt},settled.data.reason);
 if(aldric)Object.assign(game,{heroHand:[],heroDiscard:[card],hp:8,actions:1});
 else{
  Object.assign(game,{lyraHand:[],lyraDiscard:[card],lyraTimingReceipts1061:{
   [declared]:{cardUid:card.uid,optionId:'counter',discardUid:null,strike:settled.data.strike}}});
  Object.assign(game.lyra,{hp:3,actions:2});
 }
 Object.assign(game,{phase:'Hero Phase',round:round+1});
 const commit=()=>a.wait(a.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
  fromRound:job.round,state}),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));
 assert.match((await commit()).data.reason,/include the approved (Brace|Uncanny Reflexes) damage/);
 enemy.hp=15;
 const file=path.join(dir,name+'.json');fs.mkdirSync(file+'.tmp');
 try{assert.match((await commit()).data.reason,new RegExp(label+' could not be saved'));}
 finally{fs.rmdirSync(file+'.tmp');}
 const saved=await commit();assert.equal(saved.type,'ROUND_RESOLVE_ACK',saved.data.reason);
 const disk=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.deepEqual(starterUsed(disk,hero,weapon),receipt);
 assert.equal(disk[aldric?'heroDiscard':'lyraDiscard'][0].uid,card.uid);
 assert.equal(one(disk).hp,15);
 const token=(await owner.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token,closed=once(owner.ws,'close');
 owner.ws.terminate();await closed;
 const resumed=await connect(name,hero);
 await resumed.wait(resumed.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
 const restored=(await resumed.canonical()).data.game;
 assert.equal(one(restored).hp,15);
 assert.deepEqual(starterUsed(restored,hero,weapon),receipt);
});
