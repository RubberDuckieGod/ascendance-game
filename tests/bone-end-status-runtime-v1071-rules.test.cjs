'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=require('../public/battlefield-support-v1071.js'),S=require('../public/status-rules-33627.js');
const M=require('../public/mechanics-rules-33621.js');
function fixture(){return {round:1,phase:'Hero Phase',hp:12,actions:3,conditions:[],hero:{x:0,y:0},levels:{},
 campaign:{currentQuest:'Q003',instanceId32537:'bone-end-runtime',day:1},tiles:{'0,0':{id:'L000',revealed:true,enemies:[]}}};}

function burningRuntime(victim,loaded,random=Math.random){
 const game=loaded??fixture(),choices=[],ends=[],draws=[];
 if(!loaded){
  game.turnHero=game.activeHero=victim;
  game.partyHeroes=['Mordren','Aldric'];game.levels.Mordren=2;
  const id=victim==='Mordren'?'H014-012':'H014-013';
  const name=id==='H014-012'?'Bone Shield':'Dead Interpose';
  game.heroRuntimeStates={Mordren:{hp:8,maxHp:8,actions:2,x:0,y:0,conditions:[],hand:[{id,uid:'held-reaction',name,cost:1,speed:'Reaction'}],deck:[],discard:[]}};
  S.body(game,victim).conditions=['Burning'];
  R.place(game,'0,0');R.place(game,'0,0');R.damage(game,R.pieces(game)[0].id,1);
 }
 const context={g:game,mpMode:'local',mpRoom:'',ascStatusRules33627:S,ascBattlefieldSupport1071:R,ascMechanicsRules33621:M,
  ascMechanics33621:{},ascPhaseSync33625:{ready:()=>true},
  ascGameChoice:{choose(options){return new Promise(resolve=>{
   choices.push({options,resolve});options.signal.addEventListener('abort',()=>resolve(null),{once:true});
  });}},
  setTimeout,setInterval,clearInterval,AbortController,Math:Object.assign(Object.create(Math),{random}),
  controlledHero:()=>context.g.activeHero,heroDisplayName:hero=>hero,heroMaxHp:hero=>S.maxHp(context.g,hero),
  partyHeroes:()=>context.g.partyHeroes,log:()=>{},mpScheduleState:()=>{},render:()=>{},handleHeroZero:()=>{},
  mpCanControl:()=>true,heroDefeated:hero=>S.body(context.g,hero).hp<=0,heroHasCondition:(hero,status)=>S.has(S.body(context.g,hero),status),
  heroPos:hero=>S.position(context.g,hero),drawCardsForHero:(hero,n)=>draws.push({hero,n}),pLoc:null,pSearch:null,pEnc:null,
  ascHeroRuntime3362:{root:()=>null},ascHeroCardParity33611:{},equipmentGrantedAttack33621:()=>{},equipmentById:()=>null,
  document:{readyState:'complete',querySelector:()=>null,getElementById:()=>true},
  passHero32521(){(context.g.passedHeroes32521??={})[victim]=true;ends.push('pass');},
  async endTurn(){ends.push('round');context.g.phase='World Phase';},
  prompt(){throw Error('The Bone Servant choice must use the game dialog.');},
 };
 context.window=context;
 const timers=[];
 context.setTimeout=handler=>timers.push(handler);
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../public/mechanics-runtime-33621.js'),'utf8'),context);
 timers.shift()();
 context.setTimeout=setTimeout;
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../public/status-runtime-33627.js'),'utf8'),context);
 return {context,choices,ends,draws};
}
const waitForChoice=()=>new Promise(resolve=>setTimeout(resolve,30));
for(const {victim,route,accept} of [
 {victim:'Mordren',route:'pass',accept:true},
 {victim:'Aldric',route:'automatic',accept:true},
 {victim:'Aldric',route:'round',accept:false},
])test(`solo ${route} holds Burning for Mordren’s named ${accept?'physical protection':'decline'}`,async()=>{
 const {context,choices,ends}=burningRuntime(victim),g=context.g;
 const target=S.body(g,victim),mordren=S.body(g,'Mordren'),health=target.hp,[wounded,selected]=R.pieces(g);
 let round;
 if(route==='pass')context.passHero32521();
 else if(route==='round')round=context.endTurn();
 else{target.actions=0;context.render();}
 assert.equal(choices.length,1);
 const [{options,resolve}]=choices;
 assert.equal(options.title,'Bone Servant protection');
 assert.match(options.options[1].label,/Bone Servant 2 \(2\/2 Health\)/);
 assert.equal(context.ascStatus33627.boneEndPending(),true);
 assert.equal(target.hp,health);
 assert.equal(mordren.actions,2);
 assert.equal(mordren.hand.length,1);
 assert.deepEqual(ends,[]);
 context.render();assert.equal(choices.length,1);
 resolve(accept?options.options[1].id:null);
 if(round)await round;
 await waitForChoice();
 assert.equal(context.ascStatus33627.boneEndPending(),false);
 assert.deepEqual(ends,route==='automatic'?[]:[route]);
 assert.equal(target.hp,accept?health:health-1);
 assert.equal(mordren.actions,accept?1:2);
 assert.deepEqual(R.pieces(g).map(piece=>piece.id),accept?[wounded.id]:[wounded.id,selected.id]);
 assert.deepEqual(mordren.discard.map(card=>card.uid),accept?['held-reaction']:[]);
 assert.equal(g.statusHeroes33627.ended[victim],true);
 assert.equal(burningRuntime(victim,structuredClone(g)).choices.length,0);
});

test('solo ignores a Bone Servant answer after the current board was replaced',async()=>{
 const {context,choices,ends}=burningRuntime('Aldric'),previous=context.g;
 context.passHero32521();
 const [{options,resolve}]=choices;
 const health=previous.hp;
 context.g=structuredClone(previous);
 resolve(options.options[1].id);
 await waitForChoice();
 assert.equal(previous.hp,health);
 assert.equal(context.g.hp,health);
 assert.equal(R.pieces(context.g).length,2);
 assert.equal(S.body(context.g,'Mordren').actions,2);
 assert.deepEqual(ends,[]);
 context.passHero32521();
 assert.equal(choices.length,2);
 choices[1].resolve(null);
 await waitForChoice();
 assert.equal(context.g.hp,health-1);
 assert.deepEqual(ends,['pass']);
});

for(const source of ['LT150','EQ044'])test(`solo ${source} settles Burning before granting the extra turn`,async()=>{
 const victim='Aldric',{context,choices,draws}=burningRuntime(victim),g=context.g;
 g.actions=1;
 const health=g.hp,[wounded,selected]=R.pieces(g),token=g.statusHeroes33627.tokens[victim];
 const night=M.encounter(g),trigger=source==='LT150'?()=>context.extraTurn33621(victim):()=>context.ascMechanics33621.localPendingExtra(victim);
 if(source==='LT150')g.inventory={[victim]:[{id:source,qty:1}]};
 else M.hero(g,victim).pendingNight=night;
 const result=trigger();
 assert.equal(choices.length,1);
 assert.equal(trigger().waitingForDamageReaction,true);
 assert.equal(g.actions,1);
 assert.equal(g.hp,health);
 assert.equal(g.statusHeroes33627.tokens[victim],token);
 assert.equal(g.extraTurns33621,undefined);
 assert.equal(M.hero(g,victim).pendingNight,source==='EQ044'?night:undefined);
 assert.deepEqual(draws,[]);
 choices[0].resolve(choices[0].options.options[1].id);
 assert.equal((await result).extraTurn,source);
 assert.equal(g.actions,3);
 assert.equal(g.hp,health);
 assert.notEqual(g.statusHeroes33627.tokens[victim],token);
 assert.deepEqual(Object.keys(g.extraTurns33621.used),[source==='LT150'?M.orbScenarioKey(g):`${victim}:EQ044:${night}`]);
 assert.equal(g.extraTurns33621.active[victim],source);
 assert.equal(M.hero(g,victim).pendingNight,undefined);
 assert.deepEqual(R.pieces(g).map(piece=>piece.id),[wounded.id]);
 assert.ok(g.boneRetired1071.includes(selected.id));
 assert.deepEqual(draws,[{hero:victim,n:2}]);
});

test('solo extra turn ignores an answer for a replaced board and retains a synchronous no-wait result',async()=>{
 const {context,choices,draws}=burningRuntime('Aldric'),previous=context.g;
 previous.inventory={Aldric:[{id:'LT150',qty:1}]};previous.actions=1;
 const result=context.extraTurn33621('Aldric');
 context.g=structuredClone(previous);
 choices[0].resolve(choices[0].options.options[1].id);
 assert.equal((await result).cancelled,true);
 assert.equal(previous.extraTurns33621,undefined);
 assert.equal(context.g.extraTurns33621,undefined);
 assert.equal(context.g.actions,1);
 assert.deepEqual(draws,[]);
 context.g.conditions=[];
 const immediate=context.extraTurn33621('Aldric');
 assert.equal(immediate.extraTurn,'LT150');
 assert.deepEqual(draws,[{hero:'Aldric',n:2}]);
});

function startTickFixture(){
 const game=fixture();
 Object.assign(game,{activeHero:'Aldric',turnHero:'Aldric',partyHeroes:['Aldric','Mordren'],
  hp:4,actions:0,conditions:['Poisoned','Bleeding'],levels:{Mordren:2}});
 game.heroRuntimeStates={Mordren:{hp:8,maxHp:8,actions:2,x:0,y:0,conditions:[],
  hand:[{id:'H014-013',uid:'one-held-dead-interpose',name:'Dead Interpose',cost:1,speed:'Reaction'}],deck:[],discard:[]}};
 R.place(game,'0,0');R.place(game,'0,0');R.damage(game,R.pieces(game)[0].id,1);
 return game;
}

for(const first of ['accept','decline'])test(`solo holds ally start damage and Actions through the named ${first} branch`,async()=>{
 const game=startTickFixture(),[wounded,healthy]=R.pieces(game);
 const {context,choices,ends}=burningRuntime('Aldric',game),mordren=S.body(game,'Mordren');
 const unchanged=()=>{
  assert.equal(game.hp,4);
  assert.equal(game.actions,0);
  assert.equal(game.statusHeroes33627.started.Aldric,undefined);
  assert.equal(mordren.actions,2);
  assert.deepEqual(mordren.hand.map(card=>card.uid),['one-held-dead-interpose']);
  assert.deepEqual(R.pieces(game).map(piece=>piece.id),[wounded.id,healthy.id]);
 };
 assert.equal(choices.length,1);
 assert.match(choices[0].options.message,/would suffer 1 Bleeding damage/);
 assert.equal(context.ascStatus33627.boneStatusPending(),true);
 unchanged();
 assert.equal(context.passHero32521(),false);
 await context.endTurn();
 assert.deepEqual(ends,[]);
 const selectHealthy=choice=>choice.options.options.find(option=>option.label.includes('2/2 Health')).id;
 choices[0].resolve(first==='accept'?selectHealthy(choices[0]):null);
 await waitForChoice();
 if(first==='decline'){
  assert.equal(choices.length,2);
  assert.match(choices[1].options.message,/would suffer 1 Poisoned damage/);
  unchanged();
  choices[1].resolve(selectHealthy(choices[1]));
  await waitForChoice();
 }else assert.equal(choices.length,1);
 assert.equal(context.ascStatus33627.boneStatusPending(),false);
 assert.equal(game.hp,3);
 assert.equal(game.actions,3);
 assert.equal(game.statusHeroes33627.started.Aldric,true);
 assert.equal(game.statusHeroes33627.serial.Aldric,1);
 assert.equal(mordren.actions,1);
 assert.deepEqual(mordren.hand,[]);
 assert.deepEqual(mordren.discard.map(card=>card.uid),['one-held-dead-interpose']);
 assert.deepEqual(R.pieces(game).map(piece=>piece.id),[wounded.id]);
 assert.equal(burningRuntime('Aldric',structuredClone(game)).choices.length,0);
});

test('solo ignores an old start tick answer when a different saved board takes control',async()=>{
 const previous=startTickFixture(),{context,choices,ends}=burningRuntime('Aldric',previous);
 choices[0].resolve(null);
 await waitForChoice();
 assert.match(choices[1].options.message,/Poisoned/);
 context.g=structuredClone(previous);
 choices[1].resolve(choices[1].options.options[1].id);
 await waitForChoice();
 for(const game of [previous,context.g]){
  assert.equal(game.hp,4);
  assert.equal(game.actions,0);
  assert.equal(R.pieces(game).length,2);
  assert.equal(S.body(game,'Mordren').actions,2);
 }
 assert.deepEqual(ends,[]);
 context.render();
 assert.match(choices[2].options.message,/Bleeding/);
 choices[2].resolve(null);
 await waitForChoice();
 assert.match(choices[3].options.message,/Poisoned/);
 choices[3].resolve(null);
 await waitForChoice();
 assert.equal(context.g.hp,2);
 assert.equal(context.g.actions,3);
 assert.equal(S.body(context.g,'Mordren').actions,2);
 assert.equal(R.pieces(context.g).length,2);
});

test('solo reuses the same Confused roll when presenting and settling two start ticks',async()=>{
 const game=startTickFixture();game.conditions.push('Confused');
 let rolls=0;
 const {choices}=burningRuntime('Aldric',game,()=>++rolls===1?0:0.95);
 choices[0].resolve(null);
 await waitForChoice();
 assert.equal(game.actions,0);
 choices[1].resolve(null);
 await waitForChoice();
 assert.equal(rolls,1);
 assert.equal(game.actions,2);
 assert.equal(game.hp,2);
});
