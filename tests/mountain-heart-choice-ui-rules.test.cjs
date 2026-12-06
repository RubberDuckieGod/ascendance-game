'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const runtime=fs.readFileSync(require.resolve('../public/quest-transition-runtime-33626.js'),'utf8');
const campaign=fs.readFileSync(require.resolve('../public/campaign34-3340.js'),'utf8');

function element(tag){
 return {tag,children:[],attributes:{},setAttribute(key,value){this.attributes[key]=value;},
  append(...rows){this.children.push(...rows);},prepend(row){this.children.unshift(row);}};
}

function roomFixture(){
 const sent=[],logs=[];
 const game={round:3,campaign:{instanceId32537:'mountain-room'},questTransitionAuthority33626:{epoch:4}};
 const context=vm.createContext({g:game,turn:null,mpMode:'remote',mpRoom:'MOUNTAIN',mpRoomRevision:8,mpRole:'Aldric',mpJoinReady:true,
  mpConnected:()=>true,pLoc:null,pSearch:null,pEnc:null,render(){},startCampaignQuest(){},
  setTimeout:()=>1,clearTimeout(){},log:line=>logs.push(line),
  mpSend(type,data){sent.push({type,data});},
  mpHandleMessage(packet){
   if(packet.type==='TURN_STATE')context.turn=packet.data;
   if(packet.type==='ROOM_STATE'){context.g=packet.data.game;context.mpRoomRevision=packet.revision;}
  },
  ascQuestTransitionRules33626:{},ascMechanics33621:{},ascPhaseSync33625:{ready:()=>true},
  ascRoomTurn33618:{state:()=>context.turn},ascendancePartyLobby32759:()=>({players:[{hero:'Aldric',isHost:true}]}),
  ascQuestRewardRules33622:{mountainHeartReady:()=>true,mountainHeartChoices:['Seal','Harmonize','Shatter']},
  document:{readyState:'complete',createElement:element,getElementById:id=>id==='questCinematicsScript1059'?{}:null},
  finaleDecisions:{Q036:{name:'Mountain Heart',choice:'c3MountainHeartChoice',ready:'mountainHeartReady',choices:'mountainHeartChoices',
   request:'chooseMountainHeart',pending:'mountainHeartPending',attribute:'data-mountain-heart-choice'}},finaleComplete:()=>false,
 });
 context.window=context;
 vm.runInContext(runtime,context);
 const start=campaign.indexOf('function finaleRoomGuard('),end=campaign.indexOf('async function chooseFinaleOutcome(',start);
 assert.ok(start>=0&&end>start);
 vm.runInContext(campaign.slice(start,end),context);
 const receive=(type,data,revision)=>context.mpHandleMessage({type,room:context.mpRoom,from:'SERVER',revision,data});
 const read=()=>{
  const box=element('div');context.renderFinaleChoice(box,'Q036');
  const [message,options]=box.children[0].children;
  return {text:message.textContent,buttons:options?.children.map(({textContent,disabled})=>({textContent,disabled}))||[]};
 };
 return {context,game,api:context.ascQuestTransition33626,read,receive,sent,logs};
}

test('Q036 host choice waits for scoped room settlement and local prompts',()=>{
 const {context,api,read,receive,sent}=roomFixture();
 const ordinaryTurn={round:3,phase:'Hero Phase',pendingByHero:{Aldric:false}};
 const ready={campaignId:'mountain-room',questEpoch33626:4};
 assert.match(read().text,/Waiting for the room/);
 for(const turn of [ordinaryTurn,{...ordinaryTurn,mountainHeartReady1061:{...ready,questEpoch33626:3}},
  {...ordinaryTurn,mountainHeartReady1061:ready,pendingByHero:{Aldric:true}}]){
  receive('TURN_STATE',turn);
  assert.ok(read().buttons.every(button=>button.disabled));
  assert.equal(api.chooseMountainHeart('Harmonize'),false);
 }
 assert.deepEqual(sent,[]);
 receive('TURN_STATE',{...ordinaryTurn,mountainHeartReady1061:ready});
 context.pSearch={card:{id:'SD002'}};
 assert.equal(api.chooseMountainHeart('Harmonize'),false);
 context.pSearch=null;
 assert.ok(read().buttons.every(button=>!button.disabled));
 assert.equal(api.chooseMountainHeart('Harmonize'),true);
 assert.equal(sent[0].type,'Q036_MOUNTAIN_HEART_CHOICE');
 assert.equal(sent[0].data.choice,'Harmonize');
 assert.equal(sent[0].data.questEpoch33626,4);
 assert.match(read().text,/Recording the Mountain Heart/);
 context.mpRole='Lyra';
 assert.deepEqual(read(),{text:'The room host chooses the Mountain Heart outcome.',buttons:[]});
 context.mpMode='local';context.mpRoom='';context.turn=null;
 assert.equal(api.mountainHeartWaiting(),false);
 assert.ok(read().buttons.every(button=>!button.disabled));
});

test('Q036 transient rejection waits for fresh room and turn responses before picking again',()=>{
 const {game,api,read,receive,sent,logs}=roomFixture();
 const turn={round:3,phase:'Hero Phase',pendingByHero:{Aldric:false},
  mountainHeartReady1061:{campaignId:'mountain-room',questEpoch33626:4}};
 receive('TURN_STATE',turn);
 assert.equal(api.chooseMountainHeart('Harmonize'),true);
 const first=sent.at(-1).data;
 receive('Q036_MOUNTAIN_HEART_CHOICE_REJECTED',{id:first.id,
  reason:'Finish the current action and outstanding prompts before choosing.'});
 assert.equal(sent.at(-1).type,'REQUEST_STATE');
 assert.match(logs[0],/Finish the current action/);
 assert.match(read().text,/Waiting for the room/);
 receive('TURN_STATE',turn);
 assert.equal(api.chooseMountainHeart('Harmonize'),false);
 receive('ROOM_STATE',{game},9);
 assert.ok(read().buttons.every(button=>!button.disabled));
 assert.equal(sent.length,2);
 assert.equal(api.chooseMountainHeart('Shatter'),true);
 assert.equal(sent.at(-1).data.choice,'Shatter');
 assert.equal(sent.at(-1).data.baseRevision,9);
});
