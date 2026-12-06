'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const test=require('node:test');
const vm=require('node:vm');
const locations=require('../public/location-quest-rules-33627.js');
const world=require('../public/enemy-world-v1074.js');
const scoutRules=require('../public/scout-kit-rules-1061.js');
const roomExplore=require('../server/scout-kit-explore-1061.js');

const campaign=fs.readFileSync(require.resolve('../public/campaign34-3340.js'),'utf8');
const cards=JSON.parse(campaign.match(/^const C34_LOCATIONS=(.*);$/m)[1]);
const tile=id=>({...structuredClone(cards.find(card=>card.id===id)),enemies:[]});
const html=fs.readFileSync(require.resolve('../public/index.html'),'utf8');
const browserPlacementRules=html.slice(html.indexOf('function rot(e,n)'),html.indexOf('function terms(t)'));

function browserExplore(game){
 const context=vm.createContext({g:game,window:{ascLocationQuestRules33627:locations},
  DIR:['N','E','S','W'],V:{N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]},OP:{N:'S',E:'W',S:'N',W:'E'},
  key:(x,y)=>`${x},${y}`,activePos:()=>game.hero});
 vm.runInContext(browserPlacementRules,context);
 return context.legal;
}

for(const origin of ['L098','L099'])test(`Q027 reaches the First Relay Vault through the revealed ${tile(origin).name}`,()=>{
 const game={campaign:{currentQuest:'Q027'},tiles:{'0,0':tile(origin)},hero:{x:0,y:0}},vault=tile('L100');
 const solo=browserExplore(game);
 const choice=roomExplore.legalPlacements(game,'Aldric',vault).find(row=>row.x===0&&row.y===-1);
 assert.ok(choice,`No compatible open connection from ${origin}`);
 assert.ok(solo(vault).some(row=>row.x===choice.x&&row.y===choice.y&&
  Object.keys(choice.edges).every(direction=>choice.edges[direction]===row.edges[direction])));
 assert.deepEqual(roomExplore.findPlacement(game,'Aldric',vault,choice),choice);
 game.tiles['0,0'].faceDown=true;
 assert.equal(roomExplore.findPlacement(game,'Aldric',vault,choice),null);
 assert.equal(solo(vault).length,0);
});

test('Q027 protects the one mandatory Vault without treating its placement restriction as the Survey Map waiver',()=>{
 const vault=tile('L100'),game={campaign:{currentQuest:'Q027'},tiles:{'0,0':tile('L096')},hero:{x:0,y:0},
  phase:'Hero Phase',round:1,partyQuestItems:['LT167'],inventory:{Aldric:[{kind:'loot',id:'LT136',qty:1}]}};
 assert.equal(browserExplore(game)(vault).length,0);
 assert.equal(roomExplore.legalPlacements(game,'Aldric',vault).length,0);
 assert.equal(scoutRules.protectedLocation(game,vault),true);
 assert.equal(scoutRules.compassAvailable(game,'Aldric',vault),false);
 assert.deepEqual(game.partyQuestItems,['LT167']);
 assert.equal(locations.q027RelayVaultRequiredConnection({...game,campaign:{currentQuest:'Q026'}},vault,0,-1,vault.edges),null);
});

test('Q027 installs the real paid approach, uses the Map once from either endpoint, and keeps the alternate connection open',()=>{
 const game={campaign:{currentQuest:'Q027',questStatus:{Q027:'Available'}},partyHeroes:['Aldric'],
  hero:{x:0,y:0},hp:12,maxHp:12,actions:2,conditions:[],phase:'Hero Phase',round:1,partyQuestItems:['LT167'],
  tiles:{
   '0,0':{...tile('L098'),edges:{N:1}},
   '0,-1':{...tile('L100'),edges:{S:1,E:1}},
   '1,-1':{...tile('L099'),edges:{W:1}},
  }};
 assert.equal(locations.revealQ027RelayApproach(game,'0,0','0,-1'),true);
 assert.equal(locations.revealQ027RelayApproach(game,'1,-1','0,-1'),false);
 assert.equal(world.openRevealedConnection(game,'0,0','0,-1'),false);
 assert.equal(world.openRevealedConnection(game,'1,-1','0,-1'),true);
 const initial=structuredClone(game);
 assert.equal(locations.q027RelayOptions(game,'Aldric').bypass,true);
 assert.deepEqual(game,initial);
 assert.ok(locations.useQ027RelayApproach(game,'Aldric',{action:'bypass',from:'0,0',to:'1,-1'}).error);
 assert.deepEqual(game,initial);

 // A Hero may have entered the Vault along its other open edge.
 game.hero.y=-1;
 const passed=locations.useQ027RelayApproach(game,'Aldric',{action:'bypass',from:'0,-1',to:'0,0'});
 assert.deepEqual(passed.moved,['Aldric']);
 assert.equal(passed.cost,1);
 assert.equal(game.actions,1);
 assert.equal(game.q027RelayApproach1061.bypassed,true);
 assert.equal(world.openRevealedConnection(game,'0,0','0,-1'),false);
 assert.deepEqual(game.partyQuestItems,['LT167']);
 const cleared=locations.useQ027RelayApproach(game,'Aldric',{action:'clear',from:'0,0',to:'0,-1'});
 assert.deepEqual(cleared,{cost:1,cleared:true,patchChanged:true});
 assert.equal(game.actions,0);
 assert.equal(world.openRevealedConnection(game,'0,0','0,-1'),true);
 assert.equal(world.openRevealedConnection(game,'0,-1','0,0'),true);
});
