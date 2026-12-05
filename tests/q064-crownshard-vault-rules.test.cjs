'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const test=require('node:test');
const vm=require('node:vm');
const locations=require('../public/location-quest-rules-33627.js');
const roomExplore=require('../server/scout-kit-explore-1061.js');

const campaign=fs.readFileSync(require.resolve('../public/campaign56-3350.js'),'utf8');
const cards=JSON.parse(campaign.match(/^const C56_LOCATIONS=(.*);$/m)[1]);
const tile=id=>({...structuredClone(cards.find(card=>card.id===id)),enemies:[]});

function browserExplore(game){
 const html=fs.readFileSync(require.resolve('../public/index.html'),'utf8');
 const context=vm.createContext({g:game,window:{ascLocationQuestRules33627:locations},
  DIR:['N','E','S','W'],V:{N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]},OP:{N:'S',E:'W',S:'N',W:'E'},
  key:(x,y)=>`${x},${y}`,activePos:()=>game.hero});
 vm.runInContext(html.slice(html.indexOf('function rot(e,n)'),html.indexOf('function terms(t)')),context);
 return context.legal;
}

test('Crownshard Vault attaches to either printed anchor in Q063 and Q064, in solo and room Explore',()=>{
 for(const quest of ['Q063','Q064'])for(const origin of ['L213','L215']){
  const game={campaign:{currentQuest:quest},tiles:{'0,0':tile(origin)},hero:{x:0,y:0}},vault=tile('L216');
  const solo=browserExplore(game);
  const choice=roomExplore.legalPlacements(game,'Aldric',vault).find(row=>row.x===0&&row.y===-1);
  assert.ok(choice,`${quest} must reach Crownshard Vault through ${origin}`);
  assert.ok(solo(vault).some(row=>row.x===choice.x&&row.y===choice.y&&
   Object.keys(choice.edges).every(direction=>choice.edges[direction]===row.edges[direction])));
  assert.deepEqual(roomExplore.findPlacement(game,'Aldric',vault,choice),choice);
  game.tiles['0,0'].faceDown=true;
  assert.equal(roomExplore.findPlacement(game,'Aldric',vault,choice),null);
  assert.equal(solo(vault).length,0);
 }
 const unsupported={campaign:{currentQuest:'Q064'},tiles:{'0,0':tile('L219')},hero:{x:0,y:0}};
 assert.equal(browserExplore(unsupported)(tile('L216')).length,0);
 assert.equal(roomExplore.legalPlacements(unsupported,'Aldric',tile('L216')).length,0);
});

function vaultRuntime(party){
 const game={campaign:{currentQuest:'Q064'},tiles:{'0,0':tile('L216')},hero:{x:0,y:0},hp:12,
  actions:3,round:1,phase:'Hero Phase',partyQuestItems:['LT186'],pool:[]};
 const outcomes=[];
 const context={g:game,LOCS:[],LOOT_CARDS:[],ENCS:[],ENEMY_WORKBOOK_320:{},QUEST_RUNTIME_DATA:{},WORLD_EVENTS:{},HERO_LEVEL_XP:[],
  document:{readyState:'complete',getElementById:()=>null,querySelector:()=>null},setTimeout:()=>0,
  console,log:()=>{},render:()=>{},mpScheduleState:()=>{},partyHeroes:()=>party,partyAllDefeated:()=>false,
  controlledHero:()=>'Aldric',heroPos:()=>game.hero,key:(x,y)=>`${x},${y}`,
  heroActionCount:()=>game.actions,spendHeroActions:(_hero,cost)=>{game.actions-=cost;},
  encounterEnemy320:id=>({id,hp:9,max:9}),resolveQuestAttempt:outcome=>outcomes.push(outcome)};
 context.window=context;
 vm.createContext(context);
 const end=campaign.lastIndexOf('})();');
 vm.runInContext(campaign.slice(0,end)+'globalThis.vault={initState,action,victoryReady};\n'+campaign.slice(end),context);
 context.vault.initState('Q064');
 return {game,outcomes,rules:context.vault,state:game.campaign.c56Quest};
}

test('Q064 solo spends four Actions on two Locks, spawns the second-lock defender and secures the Cache',()=>{
 const {game,outcomes,rules,state}=vaultRuntime(['Aldric']);
 assert.deepEqual(Object.values(state.objectives).map(row=>row.hp),[2,2]);
 rules.action();rules.action();
 assert.equal(game.actions,1);
 assert.equal(state.flags.vaultShortcut,true);
 assert.equal(state.flags.crownshardCache,undefined);
 assert.deepEqual(outcomes,[]);
 game.actions=3;game.round++;
 rules.action();
 assert.equal(state.flags.crownshardCache,undefined);
 rules.action();
 assert.equal(game.actions,1);
 assert.equal(state.flags.crownshardCache,true);
 assert.ok(game.tiles['0,0'].enemies.some(enemy=>enemy.enemyId==='E116'));
 assert.deepEqual(outcomes,['Completed']);
 assert.deepEqual(game.partyQuestItems,['LT186']);
});

for(const party of [['Aldric','Lyra'],['Aldric']])test(`Q064 ${party.length===1?'a saved solo layout':'a fresh party'} with three Locks secures the Cache at the last Lock`,()=>{
 const {game,outcomes,rules,state}=vaultRuntime(party);
 if(party.length===1){
  delete state.flags.oneHeroObjectiveNeed;
  state.objectives['L216#2']=structuredClone(state.objectives['L216#1']);
 }
 assert.deepEqual(Object.values(state.objectives).map(row=>row.hp),[2,2,2]);
 game.actions=2;rules.action();rules.action();
 game.actions=2;rules.action();rules.action();
 assert.equal(state.flags.crownshardCache,undefined);
 assert.equal(rules.victoryReady(),false);
 assert.ok(game.tiles['0,0'].enemies.some(enemy=>enemy.enemyId==='E116'));
 game.tiles['0,0'].enemies[0].hp=0;
 game.actions=2;rules.action();rules.action();
 assert.equal(game.actions,0);
 assert.equal(rules.victoryReady(),true);
 assert.equal(state.flags.crownshardCache,true);
 delete state.flags.crownshardCache;
 assert.equal(rules.victoryReady(),false);
 assert.deepEqual(outcomes,['Completed']);
});
