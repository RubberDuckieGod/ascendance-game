'use strict';

const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const runtime=fs.readFileSync(path.join(__dirname,'../public/enemy-runtime-v1074.js'),'utf8');
const confirmReaction=runtime.slice(runtime.indexOf('function confirmEnemyReaction1074('),runtime.indexOf('async function arcaneBarrierChoice1061('));
const select=runtime.slice(runtime.indexOf('async function chooseEnemyOption1074('),runtime.indexOf('function showEnemyReactionChoice('));
const answer=runtime.slice(runtime.indexOf('async function answerRoomEnemyChoice1074('),runtime.indexOf('function installRoom('));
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
 vm.runInContext(confirmReaction+select+answer,scope);
 return {scope,sent,enemyChoicePickers};
}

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
 const source=html.slice(html.indexOf('async function chooseFeint1061('),html.indexOf('async function lyraEvasiveManeuver1061('));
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
