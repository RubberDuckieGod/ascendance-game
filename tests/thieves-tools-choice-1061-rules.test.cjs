const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
const start = html.indexOf('async function thievesToolsResolve(');
const end = html.indexOf('function chooseTwinBladesTargets(', start);
assert.ok(start >= 0 && end > start);
const resolveCard = html.slice(start, end);

function fixture({stealth = false, hosted = false, deckSize = 5} = {}) {
 const card = {id:'H002-018', uid:'tools-copy', name:"Thieves' Tools", cost:1};
 const cards = [
  {id:'H002-001',uid:'strike-1',name:'Quick Strike'},
  {id:'H002-001',uid:'strike-2',name:'Quick Strike'},
  {id:'H002-003',uid:'dagger',name:'Dagger Flurry'},
  {id:'H002-004',uid:'blades',name:'Twin Blades'},
  {id:'H002-005',uid:'footwork',name:'Footwork'},
 ];
 const game = {phase:'Hero Phase',round:1,scope:'campaign-quest',activation:2,lyra:{actions:2,x:0,y:0,stealth},
  lyraHand:[card],lyraDeck:cards.slice(0,deckSize),lyraDiscard:[]};
 const turn = {turnHero:'Lyra',activationSeq:2,passed:{}};
 const effects = {syncs:0,renders:0};
 const choices = [];
 const context = vm.createContext({
  g:game,mpMode:hosted?'remote':'local',mpRoom:hosted?'room':'',mpSocket:hosted?{}:null,mpJoinReady:true,
  window:{
   ascPartyResources1058:{scope:g=>g.scope},
   ascStatusRules33627:{activationToken:g=>g.activation},
   ascRoomTurn33618:{state:()=>turn},
   ascGameChoice:{choose:spec=>new Promise(resolve=>{
    choices.push({...spec,resolve});
    spec.signal.addEventListener('abort',()=>resolve(null),{once:true});
   })},
  },
  AbortController,
  setInterval:monitor=>{effects.monitor=monitor;return 1},
  clearInterval:()=>{delete effects.monitor},
  legacyHandChoicePending1061:false,
  mpConnected:()=>hosted,
  controlledHero:()=>turn.turnHero,
  mpCanControl:()=>true,
  heroDefeated:()=>false,
  lyraStealth:()=>context.g.lyra.stealth,
  busy:()=>false,
  log:()=>{},
  discardLyraCard:held=>{const {lyraHand,lyraDiscard}=context.g;lyraDiscard.push(...lyraHand.splice(lyraHand.indexOf(held),1))},
  render:()=>effects.renders++,
  mpScheduleState:()=>effects.syncs++,
 });
 vm.runInContext(resolveCard,context);
 const snapshot=()=>JSON.parse(JSON.stringify(context.g));
 return {card,game,turn,context,effects,choices,snapshot,play:()=>context.thievesToolsResolve(card)};
}

const optionIds = choice => Array.from(choice.options,option=>option.id);
const uids = cards => cards.map(card=>card.uid);

test('Thieves’ Tools selects a physical named copy and orders the other inspected cards before payment', async () => {
 const {card,game,choices,effects,snapshot,play}=fixture();
 const initial=snapshot(),pending=play();
 assert.deepEqual(snapshot(),initial);
 assert.deepEqual(optionIds(choices[0]),['0','1','2']);
 assert.equal(choices[0].options[1].label,'Quick Strike');
 assert.equal(choices[0].options[1].description,'Deck position 2');
 assert.equal(await play(),false);
 choices[0].resolve('1');
 await new Promise(setImmediate);
 assert.deepEqual(optionIds(choices[1]),['0','2','keep-order']);
 assert.deepEqual(snapshot(),initial);
 choices[1].resolve('2');
 assert.equal(await pending,true);
 assert.deepEqual(uids(game.lyraDeck),['dagger','strike-1','blades','footwork']);
 assert.deepEqual(uids(game.lyraHand),['strike-2']);
 assert.equal(game.lyraDiscard[0],card);
 assert.equal(game.lyra.actions,1);
 assert.deepEqual(effects,{syncs:1,renders:1});
});

test('Stealth inspects four cards and keeps remaining order only after the explicit choice', async () => {
 const {game,choices,play}=fixture({stealth:true});
 const pending=play();
 assert.deepEqual(optionIds(choices[0]),['0','1','2','3']);
 choices[0].resolve('3');
 await new Promise(setImmediate);
 choices[1].resolve('2');
 await new Promise(setImmediate);
 assert.deepEqual(optionIds(choices[2]),['0','1','keep-order']);
 choices[2].resolve('keep-order');
 assert.equal(await pending,true);
 assert.deepEqual(uids(game.lyraDeck),['dagger','strike-1','strike-2','footwork']);
 assert.deepEqual(uids(game.lyraHand),['blades']);
});

for(const stage of ['selection','order']){
 test(`Keep Card during ${stage} changes no card zone or Action`, async () => {
  const {choices,effects,play,snapshot}=fixture();
  const initial=snapshot(),pending=play();
  if(stage==='order'){choices[0].resolve('1');await new Promise(setImmediate)}
  assert.equal(choices.at(-1).cancelLabel,'Keep Card');
  choices.at(-1).resolve(null);
  assert.equal(await pending,false);
  assert.deepEqual(snapshot(),initial);
  assert.deepEqual(effects,{syncs:0,renders:0});
 });
}

test('a shorter deck is inspected without refilling from discard', async () => {
 const {game,choices,play}=fixture({deckSize:1});
 game.lyraDiscard.push({id:'H002-004',uid:'old-discard'});
 const pending=play();
 assert.deepEqual(optionIds(choices[0]),['0']);
 choices[0].resolve('0');
 assert.equal(await pending,true);
 assert.equal(choices.length,1);
 assert.deepEqual(uids(game.lyraDeck),[]);
 assert.deepEqual(uids(game.lyraHand),['strike-1']);
 assert.deepEqual(uids(game.lyraDiscard),['old-discard','tools-copy']);
});

test('an empty deck does not open a chooser or pay', async () => {
 const {choices,play,snapshot}=fixture({deckSize:0});
 const initial=snapshot();
 assert.equal(await play(),false);
 assert.deepEqual(choices,[]);
 assert.deepEqual(snapshot(),initial);
});

test('a same-turn hosted snapshot uses the same deck and held copies from the rehydrated zones', async () => {
 const {game,context,choices,play}=fixture({hosted:true});
 const pending=play();
 choices[0].resolve('1');
 await new Promise(setImmediate);
 context.g=structuredClone(game);
 choices[1].resolve('2');
 assert.equal(await pending,true);
 assert.deepEqual(uids(context.g.lyraDeck),['dagger','strike-1','blades','footwork']);
 assert.deepEqual(uids(context.g.lyraHand),['strike-2']);
 assert.deepEqual(uids(context.g.lyraDiscard),['tools-copy']);
 assert.equal(context.g.lyra.actions,1);
 assert.deepEqual(uids(game.lyraHand),['tools-copy']);
});

for(const changed of ['owner','activation','location','scope','deck','held','stealth']){
 test(`stale ${changed} closes the chooser without spending the card or Action`, async () => {
  const {game,context,turn,choices,effects,play,snapshot}=fixture({hosted:true});
  const pending=play();
  if(changed==='owner')turn.turnHero='Aldric';
  if(changed==='activation')turn.activationSeq++;
  if(changed==='location')game.lyra.x++;
  if(changed==='scope')game.scope='next-quest';
  if(changed==='deck')game.lyraDeck.reverse();
  if(changed==='held')game.lyraHand[0]={...game.lyraHand[0],uid:'another-copy'};
  if(changed==='stealth')game.lyra.stealth=true;
  const updated=snapshot();
  effects.monitor();
  assert.equal(choices[0].signal.aborted,true);
  assert.equal(await pending,false);
  assert.deepEqual(snapshot(),updated);
  assert.equal(context.legacyHandChoicePending1061,false);
  assert.deepEqual(effects,{syncs:0,renders:0});
 });
}
