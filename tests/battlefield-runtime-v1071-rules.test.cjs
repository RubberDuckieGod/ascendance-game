'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=require('../public/battlefield-support-v1071.js'),S=require('../public/status-rules-33627.js');

function fixture(){return {round:1,phase:'Hero Phase',activeHero:'Asha',partyHeroes:['Asha','Aldric'],hp:12,actions:3,conditions:[],hero:{x:0,y:0},levels:{Asha:1},campaign:{currentQuest:'Q003',instanceId32537:'runtime-order',day:1},
 heroRuntimeStates:{Asha:{hp:8,maxHp:8,actions:3,x:0,y:0,conditions:[],hand:[{id:'H016-009',uid:'place',name:'Place Spirit Totem',cost:1,speed:'Action'},{id:'H016-014',uid:'recall',name:'Totem Recall',cost:1,speed:'Action'}],deck:[],discard:[]}},
 tiles:{'0,0':{name:'Origin',edges:{E:true},enemies:[]},'1,0':{name:'Destination',edges:{W:true},enemies:[]}},asc329:{bone:{},totem:{},used:{},round:{},turn:{}},heroCreatedPieces3294:[]};}

function runtime(remote){
 let now=0;const timers=[],ready=[],calls=[];
 const c={g:fixture(),console,AbortController,ascBattlefieldSupport1071:R,ascStatusRules33627:S,ascStatusDefinitions33628:S.definitions,
  document:{readyState:'loading',documentElement:{dataset:{}},addEventListener(event,fn){if(event==='DOMContentLoaded')ready.push(fn)},querySelector:()=>null},
  setTimeout(fn,delay=0){timers.push({fn,at:now+delay});return timers.length},
  pLoc:null,pSearch:null,pEnc:null,mpMode:remote?'remote':'local',mpRoom:remote?'RUNTIME-ORDER':'',mpJoinReady:true,
  controlledHero:()=> 'Asha',mpCanControl:()=>true,mpConnected:()=>remote,heroDefeated:()=>false,
  ascRoomTurn33618:{state:()=>({turnHero:'Asha',resolving:false,passed:{}})},heroStatuses:()=>[],
  playHandCard:()=>({legacy:true}),playExtraCard:()=>({legacy:true}),log:()=>{},mpScheduleState:()=>{},
  runtimeHeroState:h=>S.body(c.g,h),heroPos:h=>S.position(c.g,h),heroActionCount:h=>S.body(c.g,h)?.actions||0,heroDisplayName:h=>h,partyHeroes:()=>c.g.partyHeroes,
  graphDistance:(x,y,xx,yy)=>Math.abs(x-xx)+Math.abs(y-yy),busy:()=>false,prompt:()=>null,
  render:()=>R.reconcileTotems(c.g),discardExtraCard(h,card){const b=S.body(c.g,h),i=b.hand.indexOf(card);if(i>=0)b.discard.push(...b.hand.splice(i,1))}};
 c.window=c;vm.createContext(c);
 const load=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../public',file),'utf8'),c,{filename:file});
 const until=time=>{for(let n=0;n<500;n++){timers.sort((a,b)=>a.at-b.at);if(!timers.length||timers[0].at>time){now=time;return}const timer=timers.shift();now=timer.at;timer.fn()}throw Error('Unbounded installer retry')};
 // Load the real modules in the formerly broken order: support listens at
 // DOMContentLoaded while Hero-card parity installs its manual path later.
 load('battlefield-support-runtime-v1071.js');load('hero-card-parity-33611.js');
 for(const fn of ready)fn();
 until(60);
 assert.equal(typeof c.ascHeroCardParity33611,'function','the real delayed parity installer has run');
 assert.notEqual(c.ascBattlefieldSupportRuntime1071?.ready(),true,'support may not report ready before the command dispatcher');
 c.ascMechanics33621={async command(op,args,h){calls.push({op,args:structuredClone(args),hero:h});const target=remote?structuredClone(c.g):c.g;const result=R.playTotem(target,h,{...args,turnHero:h});if(!result.error)c.g=target;return result}};
 until(90);assert.equal(c.ascBattlefieldSupportRuntime1071.ready(),true);
 return {c,calls,until};
}

for(const remote of [false,true])test((remote?'room':'solo')+': delayed Hero-card parity cannot bypass canonical Totem placement or Recall',async()=>{
 const {c,calls,until}=runtime(remote);let b=S.body(c.g,'Asha');
 const placed=await c.playExtraCard(b.hand.find(card=>card.id==='H016-009'));assert.equal(placed.error,undefined);assert.equal(calls[0].op,'PLAY_TOTEM_1071');
 const original=R.totems(c.g)[0];assert.equal(original.locationKey,'0,0');const id=original.id;
 S.body(c.g,'Asha').x=1;c.render();c.g=structuredClone(c.g);c.render();assert.equal(R.totems(c.g)[0].id,id);assert.equal(R.totems(c.g)[0].locationKey,'0,0');
 // Repeated scheduled installers must not replace the canonical card route.
 until(1500);b=S.body(c.g,'Asha');const recalled=await c.playExtraCard(b.hand.find(card=>card.id==='H016-014'));
 assert.equal(recalled.error,undefined);assert.equal(recalled.recall,true);assert.equal(calls.length,2);assert.equal(calls[1].op,'PLAY_TOTEM_1071');assert.equal(calls[1].args.pieceId,id);
 assert.equal(R.totems(c.g).length,1);assert.equal(R.totems(c.g)[0].id,id);assert.equal(R.totems(c.g)[0].locationKey,'1,0');assert.equal(S.body(c.g,'Asha').actions,1);assert.equal(S.body(c.g,'Asha').discard.length,2);
});
