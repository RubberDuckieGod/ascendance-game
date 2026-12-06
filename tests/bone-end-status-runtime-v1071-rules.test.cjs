'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=require('../public/battlefield-support-v1071.js'),S=require('../public/status-rules-33627.js');
function fixture(){return {round:1,phase:'Hero Phase',hp:12,actions:3,conditions:[],hero:{x:0,y:0},levels:{},
 campaign:{currentQuest:'Q003',instanceId32537:'bone-end-runtime',day:1},tiles:{'0,0':{id:'L000',revealed:true,enemies:[]}}};}

function burningRuntime(victim,loaded){
 const game=loaded??fixture(),choices=[],ends=[];
 if(!loaded){
  game.turnHero=game.activeHero=victim;
  game.partyHeroes=['Mordren','Aldric'];game.levels.Mordren=2;
  const id=victim==='Mordren'?'H014-012':'H014-013';
  const name=id==='H014-012'?'Bone Shield':'Dead Interpose';
  game.heroRuntimeStates={Mordren:{hp:8,maxHp:8,actions:2,x:0,y:0,conditions:[],hand:[{id,uid:'held-reaction',name,cost:1,speed:'Reaction'}],deck:[],discard:[]}};
  S.body(game,victim).conditions=['Burning'];
  R.place(game,'0,0');R.place(game,'0,0');R.damage(game,R.pieces(game)[0].id,1);
 }
 const context={g:game,mpMode:'local',mpRoom:'',ascStatusRules33627:S,ascBattlefieldSupport1071:R,
  ascMechanics33621:{},ascPhaseSync33625:{ready:()=>true},
  ascGameChoice:{choose(options){return new Promise(resolve=>{
   choices.push({options,resolve});options.signal.addEventListener('abort',()=>resolve(null),{once:true});
  });}},
  setTimeout,setInterval,clearInterval,AbortController,
  controlledHero:()=>victim,heroDisplayName:hero=>hero,heroMaxHp:hero=>S.maxHp(context.g,hero),
  partyHeroes:()=>context.g.partyHeroes,log:()=>{},mpScheduleState:()=>{},render:()=>{},handleHeroZero:()=>{},
  passHero32521(){(context.g.passedHeroes32521??={})[victim]=true;ends.push('pass');},
  async endTurn(){ends.push('round');context.g.phase='World Phase';},
  prompt(){throw Error('The end-of-turn choice must use the game dialog.');},
 };
 context.window=context;
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../public/status-runtime-33627.js'),'utf8'),context);
 return {context,choices,ends};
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
