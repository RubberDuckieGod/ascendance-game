'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {join}=require('node:path'),S=require('../public/status-rules-33627.js');
const html=fs.readFileSync(join(__dirname,'../public/index.html'),'utf8');
const card={id:'H002-021',name:'Vanish Without a Trace',uid:'physical-vanish-without-a-trace',speed:'Reaction',cost:2};
const hero='Lyra',noop=()=>{};
function rulesSource(start,end){
 const from=html.indexOf(start),to=html.indexOf(end,from+start.length);
 assert.ok(from>=0&&to>from,`Locate browser source ${start}`);
 return html.slice(from,to);
}
function sample(){
 const enemy={id:'E034',name:'Crossbow Thug',hp:6};
 const tile=(name,edges,enemies=[])=>({name,edges,enemies,visited:true,revealed:true});
 const g={phase:'Enemy Phase',round:4,activeHero:'Aldric',partyHeroes:['Aldric',hero],campaign:{},
  hero:{x:0,y:0},hp:12,actions:0,conditions:[],lyra:{x:1,y:0,hp:8,maxHp:8,actions:2,conditions:[]},lyraHand:[{...card}],
  lyraDiscard:[],seraphine:{hp:11},tiles:{'0,0':tile('Abandoned Coach House',{E:true},[enemy]),
   '1,0':tile('Waystone Crossing',{W:true,E:true}),'2,0':tile("King's Road",{W:true})}};
 const prompts=[],inputs=['1','1'],passive=()=>false;
 const sandbox={g,questResolutionEpoch3283:0,mpMode:'remote',mpRoom:'legacy-phase-worker',mpConnected:()=>true,window:null,ascStatusRules33627:S,
  key:(x,y)=>`${x},${y}`,neighbors:()=>[{x:2,y:0}],log:noop,render:noop,expireTimedExposed:noop,
  lyraUncannyDeclared1061:noop,lyraTimingCard1061:()=>null,
  discardLyraCard(held){g.lyraDiscard.push(g.lyraHand.splice(g.lyraHand.indexOf(held),1)[0]);},
  enterHeroLocation(who,x,y){assert.equal(who,hero);Object.assign(g.lyra,{x,y});},
  prompt(message){prompts.push(message);return inputs.shift();},
  confirm(message){prompts.push(message);return true;},
  findE(source){
   if(source!==enemy)return null;
   const location=Object.entries(g.tiles).find(([,tile])=>tile.enemies.includes(source));
   if(!location)return null;
   const [x,y]=location[0].split(',').map(Number);return {x,y,t:location[1]};
  },
  livingEnemies:tile=>tile.enemies.filter(source=>source.hp>0),partyAllDefeated:passive,q002EndEnemyPhase:noop,
  checkQ001Objective:noop,q001EndWorldPhase:noop,checkQ003Objective:noop,q003EndWorldPhase:noop,genericQuestEndWorldPhase:noop,
  isPartyHero:id=>g.partyHeroes.includes(id),partyHeroes:()=>g.partyHeroes,isRuntimeHero:passive,
  removeHeroCondition:noop,drawHeroCards:noop,drawLyraCards:noop,drawSeraphineCards:noop};
 sandbox.window=sandbox;
 const ctx=vm.createContext(sandbox);
 vm.runInContext(rulesSource('function findLyraCard(', '\n')+'\n'+rulesSource('function lyraConnectedChoices(', 'function lyraTimingCard1061(')+
  rulesSource('async function lyraDeclaredReactionWindow(', 'async function lyraAcrobaticEscape1061(')+
  rulesSource('async function lyraEnemyEntryReactionWindow(', 'function heroCandidates(')+
  rulesSource('async function endTurn(){','// 3.14.3 — full Hero-card implementation audit'),ctx);
 return {ctx,g,enemy,prompts};
}

for(const trigger of ['Enemy Attack','Enemy entry'])test(`H002-021 executed ${trigger} persists past Round rollover and ends at Lyra’s personal turn`,async t=>{
 const {ctx,g,enemy,prompts}=sample();
 assert.equal(S.canEnemyTarget(g,hero),true);
 if(trigger==='Enemy entry'){
  g.tiles['1,0'].enemies.push(g.tiles['0,0'].enemies.pop());
  assert.equal(await ctx.lyraEnemyEntryReactionWindow(enemy),true);
  assert.equal(g.tiles['1,0'].enemies[0],enemy,'The entering Enemy stays at the actual entry Location');
 }else assert.equal((await ctx.lyraDeclaredReactionWindow(enemy,3)).ended,true);
 assert.equal(g.lyra.actions,0);
 assert.equal(g.lyra.x,2);
 assert.equal(g.lyraHand.length,0);
 assert.equal(g.lyraDiscard[0].uid,card.uid);
 assert.equal(g.lyra.vanishUntargetable,true);
 assert.equal(S.isConcealed(g.lyra),true);
 S.breakConcealment(g.lyra);
 assert.equal(S.canEnemyTarget(g,hero),false);
 // Isolate the shipped Round worker’s rollover from further damage or Quest effects.
 for(const tile of Object.values(g.tiles))tile.enemies=[];
 await ctx.endTurn();
 assert.equal(g.phase,'Hero Phase');assert.equal(g.activeHero,'Aldric');assert.equal(g.round,5);
 const restored=JSON.parse(JSON.stringify(g));
 S.heroStart(restored,'Aldric',{token:'next-round-aldric'});
 assert.equal(restored.lyra.vanishUntargetable,true,'Vanish must retain protection before Lyra’s personal turn');
 assert.equal(S.canEnemyTarget(restored,hero),false);
 const start=S.heroStart(restored,hero,{token:'next-round-lyra'});
 assert.equal(start.duplicate,false);assert.equal(restored.lyra.vanishUntargetable,false);
 assert.equal(S.canEnemyTarget(restored,hero),true);
 t.diagnostic(JSON.stringify({trigger,copy:card.uid,promptCount:prompts.length,actionsAfterCard:0,at:restored.lyra.x,
  round:restored.round,targetProtectedDuringAldric:true,targetableAtLyraStart:S.canEnemyTarget(restored,hero)}));
});


test('H002-021 a repeated start does not clear a later Vanish and an extra personal turn does',()=>{
 const {g}=sample(),token={token:'current-lyra-turn'};
 const first=S.heroStart(g,hero,token);
 assert.equal(first.duplicate,false);
 g.lyra.vanishUntargetable=true;
 const duplicate=S.heroStart(g,hero,token);
 assert.equal(duplicate.duplicate,true);
 assert.equal(g.lyra.vanishUntargetable,true);
 assert.equal(S.canEnemyTarget(g,hero),false);
 S.heroStart(g,hero,{token:'same-round-lyra-extra-activation'});
 assert.equal(g.lyra.vanishUntargetable,false);
 assert.equal(S.canEnemyTarget(g,hero),true);
});
