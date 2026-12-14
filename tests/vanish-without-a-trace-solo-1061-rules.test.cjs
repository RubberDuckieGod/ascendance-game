'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {join}=require('node:path'),W=require('../public/enemy-world-v1074.js'),S=W.S;
const E=require('../public/encounter-effects-v1070.js');
const html=fs.readFileSync(join(__dirname,'../public/index.html'),'utf8');
const hero='Lyra',card={id:'H002-021',name:'Vanish Without a Trace',uid:'physical-vanish-without-a-trace',speed:'Reaction',cost:2},noop=()=>{};
function rulesSource(start,end){
 const from=html.indexOf(start),to=html.indexOf(end,from+start.length);
 assert.ok(from>=0&&to>from,`Locate browser source ${start}`);
 return html.slice(from,to);
}
function fixture(trigger,{choice='move:2,0',conditions=[],actions=2,mutate}={}){
 const entry=trigger==='Enemy entry',enemy={...W.C.get(entry?'E001':'E034'),enemyId:entry?'E001':'E034',roomEnemyId3301:'exact-entry-or-attack'};
 const tile=(id,name,edges,{enemies=[],traits=[]}={})=>({id,name,edges,enemies,traits,visited:true,revealed:true});
 const g={phase:'World Phase',round:4,activeHero:'Aldric',partyHeroes:['Aldric',hero],campaign:{currentQuest:entry?'Q003':'Q013',day:3},
  hero:{x:-2,y:0},hp:12,actions:0,conditions:[],lyra:{x:1,y:0,hp:8,maxHp:8,actions,conditions:[...conditions]},
  lyraHand:[{...card}],lyraDiscard:[],tiles:{
   '0,0':tile(entry?'L001':'L055',entry?'Forest Path':'Abandoned Coach House',{E:true},{enemies:entry?[]:[enemy]}),
   '1,0':tile(entry?'L003':'L053',entry?'Woodland Clearing':'Waystone Crossing',{W:true,E:true},{enemies:entry?[enemy]:[]}),
   '2,0':tile(entry?'L036':'L052',entry?"Hunter's Lodge":"King's Road",{W:true})}};
 const dialogs=[],legacy=[],log=[],visits=[];
 const sandbox={g,mpMode:'local',mpRoom:null,window:null,ascStatusRules33627:S,ascEncounterEffects1070:E,
  AbortController,setInterval,clearInterval,key:(x,y)=>`${x},${y}`,log:line=>log.push(line),
  neighbors:()=>[{x:2,y:0}],partyHeroes:()=>g.partyHeroes,lyraUncannyDeclared1061:noop,
  heroDefeated:who=>S.body(g,who).hp<=0,
  resolveLocationReveal(t,x,y,who){visits.push(['reveal',t.id,x,y,who]);t.revealResolved=true;},
  triggerFirstVisitIfEligible(t,x,y,who){visits.push([t.id,x,y,who]);},
  discardLyraCard(held){g.lyraDiscard.push(g.lyraHand.splice(g.lyraHand.indexOf(held),1)[0]);},
  enterHeroLocation(who,x,y){assert.equal(who,hero);Object.assign(g.lyra,{x,y});},
  prompt(message){legacy.push(message);return /^Vanish Without a Trace: choose/.test(message)?null:'1';},
  confirm(message){legacy.push(message);return true;},
  findE(source){
   const location=W.find(g,source,false);if(!location)return null;
   const [x,y]=location.key.split(',').map(Number);return {x,y,t:g.tiles[location.key]};
  },
  ascGameChoice:{async choose({title,message,options,cancelLabel}){
   dialogs.push({title,message,options:JSON.parse(JSON.stringify(options)),cancelLabel});
   mutate?.(g,dialogs.length);
   return Array.isArray(choice)?choice[dialogs.length-1]:choice;
  }}};
 sandbox.window=sandbox;
 const ctx=vm.createContext(sandbox);
 vm.runInContext(rulesSource('function findLyraCard(', '\n')+'\n'+
  rulesSource('function lyraConnectedChoices(', 'async function chooseFeint1061(')+
  rulesSource('async function resolveSoloLyraDeclaredReaction1061(', 'async function lyraEvasiveManeuver1061(')+
  rulesSource('async function lyraSoloSmokeBomb1061(', 'async function lyraAcrobaticEscape1061(')+
  rulesSource('async function lyraEnemyEntryReactionWindow(', 'function heroCandidates('),ctx);
 const use=async()=>entry?ctx.lyraEnemyEntryReactionWindow(enemy):(await ctx.lyraDeclaredReactionWindow(enemy,2)).ended;
 const state=()=>({actions:g.lyra.actions,at:W.key(g.lyra),hp:g.lyra.hp,hand:g.lyraHand.map(c=>c.uid),discard:g.lyraDiscard.map(c=>c.uid),
  protected:!!g.lyra.vanishUntargetable,stealth:S.isConcealed(g.lyra),targetable:S.canEnemyTarget(g,hero)});
 return {g,enemy,use,state,dialogs,legacy,log,visits};
}
for(const trigger of ['Enemy Attack','Enemy entry']){
 test(`H002-021 solo ${trigger} pays the physical copy only after choosing the named legal retreat`,async t=>{
  const f=fixture(trigger),before=f.state();
  assert.equal(await f.use(),true);
  assert.deepEqual(f.state(),{...before,actions:0,at:'2,0',hand:[],discard:[card.uid],protected:true,stealth:true,targetable:false});
  assert.equal(W.find(f.g,f.enemy,false).key,trigger==='Enemy entry'?'1,0':'0,0');
  assert.equal(f.dialogs.length,1);assert.match(f.dialogs[0].message,trigger==='Enemy entry'?/enters Lyra/:/declares an Attack against Lyra/);
  assert.equal(f.dialogs[0].title,card.name);assert.equal(f.dialogs[0].cancelLabel,'Decline Reaction');
  assert.equal(f.dialogs[0].options.find(row=>row.id==='move:2,0').label,
   `Move to ${trigger==='Enemy entry'?"Hunter's Lodge":"King's Road"} (2 Actions)`);
  assert.deepEqual(f.legacy,[]);assert.deepEqual(f.visits,[[f.g.tiles['2,0'].id,2,0,hero]]);
  t.diagnostic(JSON.stringify({trigger,before,after:f.state(),choice:f.dialogs[0],firstVisitConsumer:f.visits}));
 });
 test(`H002-021 solo ${trigger} declining or lacking a legal retreat preserves the exact copy and saved Actions`,async()=>{
  const declined=fixture(trigger,{choice:null}),before=declined.state();
  assert.equal(await declined.use(),false);assert.deepEqual(declined.state(),before);assert.equal(declined.dialogs.length,1);
  assert.deepEqual(declined.legacy,[]);assert.deepEqual(declined.visits,[]);
  const blocked=fixture(trigger);blocked.g.tiles['1,0'].edges={W:{open:true,blocked:true},E:true};
  blocked.g.tiles['2,0'].unrevealed=true;
  const held=blocked.state();
  assert.equal(await blocked.use(),false);assert.deepEqual(blocked.state(),held);assert.deepEqual(blocked.dialogs,[]);
  const rooted=fixture(trigger,{conditions:['Rooted']});assert.equal(await rooted.use(),false);assert.deepEqual(rooted.dialogs,[]);
  const attackOnly=fixture(trigger);attackOnly.g.lyra.attackOnlyActions=1;
  assert.equal(await attackOnly.use(),false);assert.deepEqual(attackOnly.state(),before);assert.deepEqual(attackOnly.dialogs,[]);
 });
}

test('H002-021 solo Vanish quotes one shared Cave-In departure and rejects a stale newly blocked route',async()=>{
 const f=fixture('Enemy Attack',{actions:3});
 Object.assign(f.g.tiles['1,0'],{id:'L018',name:'Abandoned Mine',rubbleSearch:true,rubble1058:true,
  rubbleIntroducedDifficultTerrain1058:true,traits:['Cave','Mine','Difficult Terrain']});
 assert.equal(await f.use(),true);assert.equal(f.state().actions,0);
 assert.equal(f.dialogs[0].options.find(row=>row.id==='move:2,0').label,"Move to King's Road (3 Actions)");
 assert.equal(f.g.tiles['1,0'].rubbleSearch,undefined);assert.equal(f.g.tiles['1,0'].rubble1058,undefined);
 assert.deepEqual(f.g.tiles['1,0'].traits,['Cave','Mine']);
 const stale=fixture('Enemy entry',{mutate:g=>{g.tiles['1,0'].edges.E={open:true,blocked:true};}}),before=stale.state();
 assert.equal(await stale.use(),false);assert.deepEqual(stale.state(),before);assert.deepEqual(stale.visits,[]);
});

test('H002-021 solo Vanish preserves Foggy Meadow’s named entry choice and does not expose an ordinary hosted quote',async()=>{
 const f=fixture('Enemy Attack',{choice:['move:2,0','Hidden']});
 Object.assign(f.g.tiles['2,0'],{id:'L043',name:'Foggy Meadow'});
 assert.deepEqual(E.arrowsReactionChoices(f.g,hero,card.uid,0,{includeUnvisited:true}),[]);
 assert.equal(await f.use(),true);assert.equal(f.dialogs[1].title,'Foggy Meadow');
 assert.equal(f.dialogs[1].options[0].label,'Gain Hidden');assert.equal(S.has(f.g.lyra,'Hidden'),true);
 assert.equal(f.state().protected,true);assert.equal(f.state().actions,0);
});


test('H002-021 solo Vanish settles an already revealed Weathered Map entry before First Visit',async()=>{
 const f=fixture('Enemy Attack');
 Object.assign(f.g.tiles['2,0'],{weatheredMapReveal1061:true,revealResolved:false,visited:false});
 assert.equal(await f.use(),true);
 assert.equal(f.g.tiles['2,0'].revealingHero33627,hero);
 assert.deepEqual(f.visits,[['reveal','L052',2,0,hero],['L052',2,0,hero]]);
});
