'use strict';

const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const runtime=fs.readFileSync(path.join(__dirname,'../public/enemy-runtime-v1074.js'),'utf8');
const confirmReaction=runtime.slice(runtime.indexOf('function confirmEnemyReaction1074('),runtime.indexOf('async function arcaneBarrierChoice1061('));
const select=runtime.slice(runtime.indexOf('async function chooseEnemyOption1074('),runtime.indexOf('function showEnemyReactionChoice('));
const answer=runtime.slice(runtime.indexOf('async function answerRoomEnemyChoice1074('),runtime.indexOf('function installRoom('));
const counterMelodyUI=runtime.slice(runtime.indexOf('const crudeHexAbility1061='),runtime.indexOf('async function counterCrudeHex1061('));
const counterCrudeHex=runtime.slice(runtime.indexOf('async function counterCrudeHex1061('),runtime.indexOf('async function prepareSpellReflection1061('));
const unyieldingStandUI=runtime.slice(runtime.indexOf('const unyieldingStandAbility1061='),runtime.indexOf('async function unyieldingStandRedirect1061('));
const plain=value=>JSON.parse(JSON.stringify(value));
const cards=[{uid:'H004-001-A',id:'H004-001',name:'Arcane Bolt'},{uid:'H004-001-B',id:'H004-001',name:'Arcane Bolt'}];
const toll={id:'TOLL',hero:'Vaelis',ability:'E096.ResonantToll',prompt:'Choose a card discard or damage.',
 options:[{id:'discard',label:'Discard 1 card',requiresCard:true},{id:'damage',label:'Suffer 1 damage'}],hand:cards};

function chooser(choose,confirm=()=>{throw Error('Unexpected confirmation');}){
 const sent=[],enemyChoicePickers=new Map();
 const scope={window:{ascGameChoice:{choose,confirm}},heroDisplayName:hero=>hero,choiceAnswers:new Map(),enemyChoicePickers,
  AbortController,Coordinated:{},Charge:{},mpRoom:'room',log:reason=>{throw Error(reason);},
  mpSend:(type,packet)=>{assert.equal(type,'ENEMY_CHOICE_RESPONSE1074');sent.push(plain(packet));}};
 vm.createContext(scope);
 vm.runInContext(confirmReaction+counterMelodyUI+unyieldingStandUI+select+answer,scope);
 return {scope,sent,enemyChoicePickers};
}

for(const incoming of ['same offer on refreshed state','different offer token','different room socket','different Hero','next Round'])test(
 `Healing Spring keeps the owner’s named choice valid only for its live offer after ${incoming}`,async()=>{
  const runtime=fs.readFileSync(path.join(__dirname,'../public/encounter-effects-runtime-v1070.js'),'utf8');
  const source=runtime.slice(runtime.indexOf(' function encounterChoiceCurrent('),runtime.indexOf(' async function choosePlan('))+
   runtime.slice(runtime.indexOf(' function healingSpringControls('),runtime.indexOf(' function settleSolo('));
  const privateKey='healingSpringPrivate1061';
  const offered={hero:'Aldric',card:{id:'EN064'},encounterSerial33621:9,healingSpring1061:{recipients:[
   {hero:'Rowan',done:false,[privateKey]:{token:'owned-offer',options:[
    {value:'yes',label:'Remove Poisoned'},{value:'no',label:'Keep Poisoned'}
   ]}}
  ]}};
  const state={phase:'Hero Phase',round:3,quest:'Q039'};
  const element=()=>({children:[],appendChild(child){this.children.push(child)}});
  const panel=element(),shown=[],sent=[];
  let pending=offered,inspect,answer;
  const scope={g:state,busy:false,mpRoom:'HEALING',mpRole:'Rowan',mpJoinReady:true,mpSocket:{},
   encounterOwnerButtons:new WeakMap(),
   R:{healingSpringPrivateKey:privateKey},document:{createElement:element},heroDisplayName:hero=>hero,
   boundRoom:()=>true,online:()=>true,controlledHero:()=>scope.mpRole,
   AbortController,render(){},applyEncounterAck(){},
   setInterval(check){inspect=check;return 1},clearInterval(){},
   log(message){throw Error(message)},
   window:{
    ascEnemyWorld1074:{scope:game=>game.quest},ascHazardEncounterPending1070:()=>[pending],
    ascGameChoice:{choose(options){
     shown.push(options);
     return new Promise(resolve=>{
      answer=resolve;
      options.signal.addEventListener('abort',()=>resolve(null),{once:true});
     });
    }},
    async ascExplorationCommand33615(op,payload){sent.push({op,payload:plain(payload)});return {}},
   },
  };
  vm.createContext(scope);
  vm.runInContext(source,scope);
  scope.healingSpringControls(panel,offered);
  const button=panel.children[0].children[0];
  assert.equal(button.textContent,'Choose whether to remove Poisoned');
  const responding=button.onclick();
  assert.equal(shown[0].title,'Healing Spring');
  assert.deepEqual(plain(shown[0].options.map(option=>option.label)),['Remove Poisoned','Keep Poisoned']);
  scope.g=structuredClone(state);pending=structuredClone(offered);
  if(incoming==='different offer token')pending.healingSpring1061.recipients[0][privateKey].token='new-offer';
  if(incoming==='different room socket')scope.mpSocket={};
  if(incoming==='different Hero')scope.mpRole='Aldric';
  if(incoming==='next Round')scope.g.round++;
  inspect();
  const unchanged=incoming==='same offer on refreshed state';
  assert.equal(shown[0].signal.aborted,!unchanged);
  answer('0');
  await responding;
  assert.deepEqual(sent,unchanged?[{op:'ENCOUNTER_RESOLVE',payload:{encounterSerial33621:9,
   healingSpringReply1061:{actor:'Aldric',token:'owned-offer',discard:'yes'}}}]:[]);
 });

test('Ordinary room rendering preserves its live Spring response button through a click',()=>{
 const runtime=fs.readFileSync(path.join(__dirname,'../public/encounter-effects-runtime-v1070.js'),'utf8');
 const start=runtime.includes(' const ownerHazardViews=')?' const ownerHazardViews=':' function ownerHazardUI(';
 const source=runtime.slice(runtime.indexOf(start),runtime.indexOf(' function settleSolo('));
 const createElement=()=>({children:[],dataset:{},classList:{contains:()=>false},isConnected:true,
  closest(selector){return selector==='button,.tile,.handCard,.card'?this:null;},
  appendChild(child){this.children.push(child);child.parentElement=this;},
  replaceChildren(){this.children=[];}});
 const key='healingSpringPrivate1061';
 const offered={hero:'Aldric',card:{id:'EN064',name:'Healing Spring'},encounterSerial33621:9,healingSpring1061:{recipients:[
  {hero:'Rowan',done:false,[key]:{token:'private-offer',options:[{value:'yes',label:'Remove Poisoned'},{value:'no',label:'Keep Poisoned'}]}}
 ]}};
 const host=createElement(),attack={parentElement:host};
 const panel=()=>host.children.find(node=>node.className==='hazard-owner-choice1070');
 const button=()=>panel().children[0]?.children[0];
 let offer=offered,connected=true,clickGate;
 const scope={g:{phase:'Hero Phase',round:3},busy:false,mpRoom:'HEALING',mpRole:'Rowan',mpSocket:{},mpJoinReady:true,
  R:{healingSpringPrivateKey:key},heroDisplayName:hero=>hero,online:()=>connected,
  inHeroPhase:()=>true,myTurn:()=>false,me:()=>scope.mpRole,deny(){},
  document:{createElement,querySelector:query=>query==='#attack'?attack:panel(),
   addEventListener(type,handler){if(type==='click')clickGate=handler;}},
  window:{ascHazardEncounterPending1070:()=>[offer],ascEnemyWorld1074:{scope:()=> 'Q039'}},
 };
 vm.createContext(scope);
 vm.runInContext(source,scope);
 scope.window.ascEncounterEffectsRuntime1070={ownsEncounterControl:scope.ownsEncounterControl};
 const turnRuntime=fs.readFileSync(path.join(__dirname,'../public/turn-owner-33619.js'),'utf8');
 vm.runInContext(turnRuntime.slice(turnRuntime.indexOf('  function safeControl('),turnRuntime.indexOf('  const render0=')),scope);
 const blocked=target=>{
  let intercepted=false;
  clickGate({target,preventDefault(){},stopImmediatePropagation(){intercepted=true}});
  return intercepted;
 };
 scope.ownerHazardUI();
 const original=button();
 assert.equal(original.textContent,'Choose whether to remove Poisoned');
 assert.equal(blocked(original),false);
 const ordinary=createElement();ordinary.textContent='Move to a connected Location';
 assert.equal(blocked(ordinary),true,'An off-turn named Move remains blocked.');
 const spoof=createElement();spoof.textContent=original.textContent;
 assert.equal(blocked(spoof),true,'Only the registered response control is allowed.');
 scope.g={...scope.g,gold:150};
 offer=structuredClone(offered);
 scope.ownerHazardUI();
 assert.equal(button(),original,'An unchanged authoritative offer keeps the original clickable node.');
 assert.deepEqual(Object.keys(button().dataset),[]);
 scope.busy=true;scope.ownerHazardUI();
 assert.notEqual(button(),original);
 assert.equal(button().disabled,true);
 scope.busy=false;scope.ownerHazardUI();
 const available=button();assert.equal(available.disabled,false);
 offer.healingSpring1061.recipients[0][key].token='new-offer';scope.ownerHazardUI();
 assert.notEqual(button(),available,'A new private token updates the handler.');
 assert.equal(blocked(available),true,'A detached button for an obsolete token cannot pass the turn gate.');
 assert.equal(blocked(button()),false);
 scope.mpRole='Aldric';scope.ownerHazardUI();assert.equal(button(),undefined);
 connected=false;scope.ownerHazardUI();assert.deepEqual(panel().children,[]);
});

test('Enemy decisions present named options and return the selected physical discard UID',async()=>{
 const shown=[];
 const {scope}=chooser(options=>{shown.push(plain(options));return shown.length===1?'discard':cards[1].uid;});
 const picked=plain(await scope.chooseEnemyOption1074(toll));
 assert.deepEqual(picked,{optionId:'discard',cardUid:cards[1].uid});
 assert.equal(shown[0].cancelLabel,null);
 assert.deepEqual(shown[0].options.map(({id,label})=>[id,label]),[['discard','Discard 1 card'],['damage','Suffer 1 damage']]);
 assert.deepEqual(shown[1].options.map(({id,description})=>[id,description]),
  [[cards[0].uid,'H004-001 · Copy 1 of 2'],[cards[1].uid,'H004-001 · Copy 2 of 2']]);
});

test('Enemy decisions neither assume a missing selection nor grant an offline fallback without confirmation',async()=>{
 const {scope,sent}=chooser(()=>null,options=>{assert.equal(options.declineLabel,'Keep pending');return false;});
 assert.equal(await scope.chooseEnemyOption1074(toll),null);
 await scope.answerRoomEnemyChoice1074({...toll,requireConfirmation:true,fallback:true,options:[toll.options[1]],hand:[]});
 assert.deepEqual(sent,[]);
});

test('A hosted Enemy choice shares its in-flight picker and suppresses the result after cancellation',async()=>{
 const complete=[];
 const {scope,sent,enemyChoicePickers}=chooser(({signal})=>new Promise(resolve=>{
  complete.push(resolve);
  signal.addEventListener('abort',()=>resolve(null),{once:true});
 }));
 const first=scope.answerRoomEnemyChoice1074(toll);
 await scope.answerRoomEnemyChoice1074(toll);
 assert.equal(complete.length,1);
 complete[0]('damage');
 await first;
 assert.deepEqual(sent,[{id:toll.id,optionId:'damage',cardUid:null}]);
 const pending=scope.answerRoomEnemyChoice1074({...toll,id:'TOLL-CANCELLED'});
 enemyChoicePickers.get('TOLL-CANCELLED').abort();
 await pending;
 assert.deepEqual(sent,[{id:toll.id,optionId:'damage',cardUid:null}]);
 assert.equal(enemyChoicePickers.has('TOLL-CANCELLED'),false);
});


test('Malefic Echo keeps a hosted decline explicit and drops a cancelled offer',async()=>{
 const decisions=[],requests=[];
 const {scope,sent,enemyChoicePickers}=chooser(()=>{throw Error('Unexpected chooser');},request=>{
  requests.push(request);
  return new Promise(resolve=>{
   decisions.push(resolve);
   request.signal.addEventListener('abort',()=>resolve(false),{once:true});
  });
 });
 const echo={id:'ECHO',hero:'Veyra',ability:'H013-017',maleficEcho1061:true,prompt:'Goblin Raider removed Staggered.',
  options:[{id:'echo',label:'Reapply Staggered'},{id:'decline',label:'Decline Reaction'}]};
 const first=scope.answerRoomEnemyChoice1074(echo);
 assert.equal(requests[0].title,'Malefic Echo');
 assert.equal(requests[0].acceptLabel,'Reapply Staggered');
 assert.equal(requests[0].declineLabel,'Decline Reaction');
 decisions[0](false);
 await first;
 assert.deepEqual(sent,[{id:'ECHO',optionId:'decline'}]);
 const pending=scope.answerRoomEnemyChoice1074({...echo,id:'ECHO-CANCELLED'});
 enemyChoicePickers.get('ECHO-CANCELLED').abort();
 await pending;
 assert.deepEqual(sent,[{id:'ECHO',optionId:'decline'}]);
});


for(const accept of [false,true])test(`Feint ${accept?'commits the exact duplicate copy':'keeps its held card and Action when the discard is cancelled'}`,async()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
 const source=html.slice(html.indexOf('async function chooseLyraReactionOption1061('),html.indexOf('async function lyraEvasiveManeuver1061('));
 const reaction={id:'H002-009',uid:'reaction',name:'Feint'};
 const held={id:'H002-003',uid:'already-held',name:'Held card'};
 const first={id:'H002-001',uid:'draw-a',name:'Drawn card'};
 const second={id:'H002-001',uid:'draw-b',name:'Drawn card'};
 const g={lyra:{actions:1},lyraHand:[reaction,held],lyraDeck:[first,second],lyraDiscard:[]};
 const snapshot=()=>plain([g.lyra.actions,g.lyraHand.map(card=>card.uid),g.lyraDeck.map(card=>card.uid),g.lyraDiscard.map(card=>card.uid)]);
 const opening=[1,['reaction','already-held'],['draw-a','draw-b'],[]],requests=[];
 const scope={g,mpMode:'local',mpRoom:null,findE:()=>true,log(){},
  lyraTimingCard1061:cardId=>g.lyraHand.find(card=>card.id===cardId),
  spendLyraReaction(card){
   assert.equal(card,reaction);g.lyra.actions--;
   g.lyraHand=g.lyraHand.filter(held=>held!==card);
   g.lyraDiscard.push(card);
   return true;
  },
  window:{ascGameChoice:{async choose(request){
   requests.push(plain(request));
   assert.deepEqual(snapshot(),opening);
   return requests.length===1?'draw':accept?'draw-b':null;
  }}},
 };
 vm.createContext(scope);
 vm.runInContext(source,scope);
 await scope.lyraFeintAfterAttack1061({hp:5},{before:10,after:10,damage:0});
 assert.deepEqual(requests[0].options.map(({id,label})=>[id,label]),
  [['draw','Draw 2 cards, then discard 1'],['expose','The attacking Enemy gains Exposed']]);
 assert.deepEqual(requests[1].options.map(({id,description})=>[id,description]),
  [['already-held','H002-003'],['draw-a','H002-001 · Copy 1 of 2'],['draw-b','H002-001 · Copy 2 of 2']]);
 assert.equal(requests[1].cancelLabel,'Cancel Feint');
 assert.deepEqual(snapshot(),accept?[0,['already-held','draw-a'],[],['draw-b','reaction']]:opening);
});


for(const mode of ['decline','stealth','counter','replaced game'])test(`Uncanny Reflexes preserves its declared Attack and physical card when the choice is ${mode}`,async()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
 const source=html.slice(html.indexOf('function spendLyraReaction('),html.indexOf('async function lyraUncannyAfter1061('));
 const reaction={id:'H002-010',uid:'physical-uncanny',name:'Uncanny Reflexes',cost:1,speed:'Reaction'};
 const opening={lyra:{hp:8,actions:2,attackOnlyActions:1,stealth:false},lyraHand:[reaction],lyraDiscard:[]};
 const pending=[];
 const scope={g:opening,mpMode:'local',mpRoom:null,partyHeroes:()=>['Lyra'],log(){},
  discardLyraCard(card){
   const index=scope.g.lyraHand.findIndex(held=>held.uid===card.uid);
   scope.g.lyraDiscard.push(scope.g.lyraHand.splice(index,1)[0]);
  },
  window:{ascStatusRules33627:{actionError:()=>null},ascGameChoice:{choose(options) {
   return new Promise(resolve=>pending.push({options:plain(options),resolve}));
  }}},
 };
 vm.createContext(scope);
 vm.runInContext(source,scope);
 const attack=scope.lyraUncannyDeclared1061({name:'Goblin Raider'});
 assert.deepEqual(plain(opening.lyra),{hp:8,actions:2,attackOnlyActions:1,stealth:false});
 assert.equal(opening.lyraHand[0],reaction);
 assert.deepEqual(opening.lyraDiscard,[]);
 assert.deepEqual(pending[0].options,{title:'Uncanny Reflexes',message:'Goblin Raider declares an Attack against Lyra.',
  cancelLabel:'Decline Reaction',options:[{id:'stealth',label:'Gain Stealth'},
   {id:'counter',label:'After this Attack, make a basic Attack against the attacker if legal'}]});
 if(mode==='replaced game')scope.g=structuredClone(opening);
 if(mode==='counter')opening.lyraHand[0]=structuredClone(reaction);
 pending[0].resolve(mode==='decline'?null:mode==='replaced game'?'counter':mode);
 const result=plain(await attack);
 if(mode==='decline'||mode==='replaced game'){
  assert.equal(result,null);
  assert.equal(scope.g.lyra.actions,2);
  assert.equal(scope.g.lyraHand[0].uid,reaction.uid);
  assert.deepEqual(scope.g.lyraDiscard,[]);
 }else{
  assert.deepEqual(result,{counter:mode==='counter',payment:{cardUid:reaction.uid,before:2,after:1,attackOnly:1,discarded:true}});
  assert.equal(opening.lyra.stealth,mode==='stealth');
  assert.equal(opening.lyra.hp,8);
  assert.deepEqual(opening.lyraHand,[]);
  assert.equal(opening.lyraDiscard[0].uid,reaction.uid);
 }
});

for(const [id,name,stay,stayLabel] of [
 ['H002-007','Evasive Maneuver','armor','Gain +2 Armor against this Attack (1 Action)'],
 ['H002-008','Smoke Bomb','stay','Use Smoke Bomb without moving (1 Action)'],
])for(const mode of [stay,'move','decline','closed connection','replaced game','replaced card','expired round'])test(
 `${name} keeps exact payment when the named choice is ${mode}`,async()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
 const source=html.slice(html.indexOf('function lyraTimingCard1061('),html.indexOf('async function lyraDeclaredReactionWindow('));
 const rules=require('../public/encounter-effects-v1070.js'),world=require('../public/enemy-world-v1074.js');
 const smoke=id==='H002-008';
 const card={id,uid:id+'-a',name,cost:1,speed:'Reaction'};
 const second={...card,uid:id+'-b'};
 const enemy={id:'E025',workbookId:'E025',enemyUid1074:'archer',name:'Crypt Archer',hp:8,max:8,range:1,attack:2,conditions:[]};
 const tile=(id,name,edges,enemies=[])=>({id,name,terrain:'Ruins',traits:[],edges,enemies,visited:true,revealed:true});
 const g={phase:'Enemy Phase',round:1,campaign:{currentQuest:'Q004'},partyHeroes:['Lyra'],
  lyra:{x:0,y:0,hp:8,maxHp:8,actions:2,attackOnlyActions:1,conditions:[],stealth:false},lyraHand:[card,second],lyraDiscard:[],
  tiles:{'-1,0':tile('L081','Crypt',{E:1},[enemy]),'0,0':tile('L082','Origin',{W:1,E:1}),
   '1,0':tile('L084','Sealed Archive',{W:1})}};
 const pending=[],entry=[];
 let tick,cleared=false;
 const scope={g,mpMode:'local',mpRoom:null,AbortController,key:(x,y)=>x+','+y,log(){},
  findE:()=>({x:-1,y:0,t:scope.g.tiles['-1,0']}),triggerFirstVisitIfEligible:(...args)=>entry.push(args),
  setInterval(callback){tick=callback;return 1},clearInterval(id){assert.equal(id,1);cleared=true},
  window:{ascEnemyWorld1074:world,ascEncounterEffects1070:rules,ascGameChoice:{choose(request){
   return new Promise(resolve=>{
    pending.push({request,resolve});
    request.signal.addEventListener('abort',()=>resolve(null),{once:true});
   });
  }}},
 };
 vm.createContext(scope);
 vm.runInContext(source,scope);
 const play=smoke?scope.lyraSoloSmokeBomb1061:scope.lyraEvasiveManeuver1061;
 const attack=play(enemy,card,enemy.range);
 const [{request,resolve}]=pending;
 assert.equal(request.title,name);
 assert.equal(request.message,'Crypt Archer declares an Attack against Lyra.');
 assert.equal(request.cancelLabel,'Decline Reaction');
 assert.deepEqual(plain(request.options.map(({id,label})=>({id,label}))),[
  {id:stay,label:stayLabel},
  {id:'move:-1,0',label:'Move to Crypt (1 Action)'},
  {id:'move:1,0',label:'Move to Sealed Archive (1 Action)'},
 ]);
 assert.equal(g.lyra.actions,2);
 assert.deepEqual(g.lyraHand,[card,second]);
 assert.deepEqual(g.lyraDiscard,[]);
 if(mode==='replaced game')scope.g=structuredClone(g);
 if(mode==='replaced card')g.lyraHand.shift();
 if(mode==='closed connection')delete g.tiles['0,0'].edges.E;
 if(mode==='expired round')g.round++;
 if(mode.startsWith('replaced')||mode==='expired round'){
  tick();
  assert.equal(request.signal.aborted,true);
 }
 resolve(mode===stay?stay:mode==='decline'?null:'move:1,0');
 const result=plain(await attack),live=scope.g;
 assert.equal(cleared,true);
 if(mode===stay||mode==='move'){
  const moved=mode==='move';
  assert.deepEqual(result,{ended:moved,armorBonus:!moved&&!smoke?2:0,attackPenalty:smoke?2:0,smoke});
  assert.equal(live.lyra.stealth,smoke);
  assert.equal(live.lyra.actions,1);
  assert.equal(live.lyra.attackOnlyActions,1);
  assert.equal(live.lyra.x,moved?1:0);
  assert.deepEqual(live.lyraHand,[second]);
  assert.deepEqual(live.lyraDiscard,[card]);
  assert.equal(entry.length,Number(moved));
 }else{
  assert.equal(result,null);
  assert.equal(live.lyra.actions,2);
  assert.equal(live.lyra.stealth,false);
  assert.equal(live.lyra.x,0);
  assert.deepEqual(live.lyraHand,mode==='replaced card'?[second]:[card,second]);
  assert.deepEqual(live.lyraDiscard,[]);
  assert.deepEqual(entry,[]);
 }
 assert.equal(live.lyra.hp,8);
});

test('Counter Melody offers named hosted responses and drops a canceled choice',async()=>{
 const complete=[],offers=[];
 const {scope,sent,enemyChoicePickers}=chooser(()=>{throw Error('Unexpected numbered choice')},request=>{
  offers.push(request);
  return new Promise(resolve=>{
   complete.push(resolve);
   request.signal.addEventListener('abort',()=>resolve(false),{once:true});
  });
 });
 const prompt='Goblin Shaman uses Crude Hex on Cassian. Cancel it for 1 saved Action?';
 const offer={id:'counter',ability:'H008-017.CounterMelody',hero:'Cassian',prompt};
 const accepted=scope.answerRoomEnemyChoice1074(offer);
 assert.deepEqual(plain(offers[0]),{title:'Counter Melody',message:prompt,acceptLabel:'Play Counter Melody',declineLabel:'Keep card',signal:{}});
 complete[0](true);await accepted;
 const declined=scope.answerRoomEnemyChoice1074({...offer,id:'keep'});
 complete[1](false);await declined;
 const interrupted=scope.answerRoomEnemyChoice1074({...offer,id:'canceled'});
 enemyChoicePickers.get('canceled').abort();await interrupted;
 assert.deepEqual(sent,[{id:'counter',optionId:'counter'},{id:'keep',optionId:'decline'}]);
});

test('Unyielding Stand sends the hosted target choice and drops an aborted offer',async()=>{
 const prompt='Goblin Raider targets Lyra. Redirect that Attack to Aldric?';
 const offer={id:'redirect',hero:'Aldric',ability:'H001-011.UnyieldingStand',prompt};
 let opened,complete;
 const {scope,sent,enemyChoicePickers}=chooser(()=>{throw Error('Unexpected option list');},request=>{
  opened=request;
  return new Promise(resolve=>{
   complete=resolve;
   request.signal.addEventListener('abort',()=>resolve(false),{once:true});
  });
 });
 const redirect=scope.answerRoomEnemyChoice1074(offer);
 assert.deepEqual(plain(opened),{title:'Unyielding Stand',message:prompt,acceptLabel:'Redirect to Aldric',
  declineLabel:'Keep original target',signal:{}});
 complete(true);await redirect;
 const keep=scope.answerRoomEnemyChoice1074({...offer,id:'keep'});
 complete(false);await keep;
 const replaced=scope.answerRoomEnemyChoice1074({...offer,id:'replaced'});
 enemyChoicePickers.get('replaced').abort();await replaced;
 assert.deepEqual(sent,[{id:'redirect',optionId:'redirect'},{id:'keep',optionId:'decline'}]);
 assert.equal(enemyChoicePickers.size,0);
});

for(const branch of ['plays','keeps','changes the board','Spell Reflection goes first'])test(
 `Solo Counter Melody preserves exact payment in the ${branch} branch`,async()=>{
 const W=require('../public/enemy-world-v1074.js'),hero='Cassian';
 const card={id:'H008-017',uid:'counter-melody-copy',name:'Counter Melody',cost:1,speed:'Reaction'};
 const other={id:'H008-018',uid:'standing-ovation-copy',name:'Standing Ovation',cost:1,speed:'Reaction'};
 const enemy={id:'E005',enemyUid1074:'shaman',name:'Goblin Shaman',hp:6};
 const unit={x:0,y:0,actions:3,attackOnlyActions:1,hp:8,hand:[card,other],discard:[],conditions:[]};
 const g={room:'',round:1,phase:'Enemy Phase',campaign:{currentQuest:'Q003'},partyHeroes:[hero],
  heroRuntimeStates:{[hero]:unit},tiles:{'0,0':{enemies:[enemy],edges:{}},'1,0':{enemies:[],edges:{}}}};
 const plan={effects:[{ability:'E005.CrudeHex',type:'status',status:'Weakened',targetId:hero}]};
 const offers=[],reflection=[];
 let tick,cleared=false,resolve;
 const scope={W,S:W.S,G:()=>g,mpRoom:null,mpMode:'local',boundObjectiveRoom:()=>false,heroDisplayName:h=>h,AbortController,log(){},
  setInterval(callback){tick=callback;return 1;},clearInterval(id){assert.equal(id,1);cleared=true;},
  window:{heroEnemyAbilityWindow33611(en,targets,label,opts){
   assert.equal(en,enemy);assert.deepEqual(plain(targets),[hero]);assert.equal(label,'Crude Hex');
   reflection.push(plain(opts));return {canceled:branch==='Spell Reflection goes first'};
  },ascGameChoice:{confirm(request){
   offers.push(request);return new Promise(done=>{
    resolve=done;request.signal.addEventListener('abort',()=>done(false),{once:true});
   });
  }},spendExtraReaction(who,selected){
   assert.equal(who,hero);assert.equal(selected,card);
   unit.actions--;unit.hand=unit.hand.filter(row=>row!==selected);unit.discard.push(selected);return true;
  }},
 };
 vm.createContext(scope);vm.runInContext(counterMelodyUI+counterCrudeHex,scope);
 const decision=scope.counterCrudeHex1061(g,enemy,plan,new Map());
 assert.deepEqual(reflection,[{skipVaelis:false,skipCassian:true}]);
 assert.equal(unit.actions,3);assert.deepEqual(unit.hand,[card,other]);assert.deepEqual(unit.discard,[]);
 if(branch==='Spell Reflection goes first'){
  assert.equal(await decision,true);assert.equal(offers.length,0);return;
 }
 const [offer]=offers;
 assert.equal(offer.acceptLabel,'Play Counter Melody');assert.equal(offer.declineLabel,'Keep card');
 if(branch==='changes the board'){
  unit.x=1;tick();assert.equal(offer.signal.aborted,true);
 }
 resolve(branch==='plays');
 assert.equal(await decision,branch==='plays'?plan.effects[0]:false);assert.equal(cleared,true);
 assert.equal(unit.actions,branch==='plays'?2:3);
 assert.deepEqual(unit.hand,branch==='plays'?[other]:[card,other]);
 assert.deepEqual(unit.discard,branch==='plays'?[card]:[]);
});

for(const finalChoice of ['gold','loot'])test(`EN054 ${finalChoice} uses a new reward decision after the material picker is cancelled`,async()=>{
 const script=fs.readFileSync(path.join(__dirname,'../public/encounter-effects-runtime-v1070.js'),'utf8');
 const source=script.slice(script.indexOf(' function encounterChoiceCurrent('),script.indexOf(' async function choosePlan('))+
  script.slice(script.indexOf(' async function claimBeast('),script.indexOf(' let wolfPackPicker;'));
 const sent=[],shown=[],answers=[null,'Lyra'];
 const game={phase:'Hero Phase',round:2,quest:'Q025'};
 const scope={g:game,busy:false,mpRoom:'ROOM',mpJoinReady:true,boundRoom:()=>true,online:()=>true,
  controlledHero:()=> 'Aldric',heroDisplayName:hero=>hero,render(){},log(message){throw Error(message)},
  R:{beastRewardOffers:(state,hero)=>state===game&&hero==='Aldric'?[{id:'earned-EN054',name:'Compact Roadblock',recipients:['Aldric','Lyra']}]:[]},
  window:{ascEnemyWorld1074:{scope:state=>state.quest},ascGameChoice:{choose(options){shown.push(plain(options));return Promise.resolve(answers.shift());}},
   ascMechanics33621:{command(op,args,hero){sent.push({op,args:plain(args),hero});return Promise.resolve({});}}}};
 vm.createContext(scope);vm.runInContext(source,scope);
 await scope.claimBeast('Aldric','earned-EN054','loot');
 assert.deepEqual(sent,[]);assert.equal(scope.busy,false);
 await scope.claimBeast('Aldric','earned-EN054',finalChoice);
 assert.deepEqual(sent,[{op:'CLAIM_BEAST_ENCOUNTER_1061',hero:'Aldric',args:{receipt:'earned-EN054',choice:finalChoice,
  ...(finalChoice==='loot'?{recipient:'Lyra'}:{})}}]);
 assert.equal(shown.length,finalChoice==='loot'?2:1);
 assert.deepEqual(shown[0].options,[{id:'Aldric',label:'Aldric'},{id:'Lyra',label:'Lyra'}]);
 assert.equal(shown[0].cancelLabel,'Cancel');
});
