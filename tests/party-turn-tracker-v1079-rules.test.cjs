'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {partyTurnStatus1079:status}=require('../public/turn-owner-33619.js');
const t=()=>({round:2,phase:'Hero Phase',turnHero:'Garruk',actions:{Garruk:2,Malachar:0,Mira:1,Asha:0},started:{Garruk:true,Malachar:false,Mira:true,Asha:true},passed:{Mira:true,Asha:true},pendingByHero:{}});
test('party tracker reads each Hero independently from room authority',()=>{const s=t();assert.equal(status(s,'Garruk').text,'Acting · 2 AP');assert.equal(status(s,'Malachar').text,'Ready');assert.equal(status(s,'Mira').text,'Done · 1 held');assert.equal(status(s,'Asha').text,'Done · 0 AP')});
test('zero Actions is not Done until room confirms Pass',()=>{const s=t();s.actions.Garruk=0;assert.equal(status(s,'Garruk').text,'Finishing · 0 AP');s.pendingByHero.Garruk=true;assert.equal(status(s,'Garruk').text,'Resolving · 0 AP');s.pendingByHero.Garruk=false;s.passed.Garruk=true;s.turnHero=null;assert.equal(status(s,'Garruk').text,'Done · 0 AP')});
test('held Actions remain visible while a reaction is resolving',()=>{const s=t();s.phase='Resolving';s.resolving=true;s.pendingByHero.Mira=true;assert.equal(status(s,'Mira').text,'Reaction · 1 held');assert.equal(status(s,'Asha').text,'Done · 0 AP');assert.equal(status(s,'Malachar').kind,'phase')});
test('a previously started Hero awaiting a resumed turn is not Done',()=>{const s=t();s.turnHero=null;s.actions.Garruk=1;assert.equal(status(s,'Garruk').text,'Waiting · 1 AP')});
test('new round clears prior Done state and unknown authority is never a false Done',()=>{const s=t();s.round=3;s.turnHero=null;s.started.Mira=false;s.passed={};s.actions.Mira=0;assert.equal(status(s,'Mira').text,'Ready');assert.equal(status(null,'Mira').kind,'sync');assert.equal(status(s,'Mira',true).kind,'down')});

test('the browser off-turn click guard admits only the equipped Hero’s pending Master’s Craft button',()=>{
 const fs=require('node:fs'),vm=require('node:vm');
 const forge=require('../public/first-forge-master-craft-1061.js');
 const g={phase:'Hero Phase',partyHeroes:['Lyra','Aldric','Elara'],hp:8,equipped:{Aldric:{Weapon:'EQ028'}},
  campaign:{currentQuest:'Q003'},lyra:{hp:8},heroRuntimeStates:{Elara:{hp:8}}};
 const turn={phase:'Hero Phase',turnHero:'Lyra',serverBuild:'3.36.21',turnProtocol:'room-turn-owner-v2'};
 const pending={card:{id:'EN003'},encounterSerial33621:1};
 forge.begin(g,pending);
 let capture;
 const browser={g,mpRole:'Aldric',document:{readyState:'loading',getElementById:()=>null,
  addEventListener(type,handler,capturing){if(type==='click'){assert.equal(capturing,true);capture=handler}}},
  ascFirstForgeMasterCraft1061:forge,ascRoomTurn33618:{online:()=>true,state:()=>turn},
  setTimeout(){},setInterval(){},log(){}};
 browser.window=browser;
 vm.runInNewContext(fs.readFileSync(require.resolve('../public/turn-owner-33619.js'),'utf8'),browser);
 const attempt=(mode,label,inGroup=true)=>{
  const selector='button[data-first-forge-craft-mode]';
  const el={textContent:label,dataset:{firstForgeCraftMode:mode},classList:{contains:()=>false},
   matches:query=>query===selector&&!!mode,closest:query=>query==='#firstForgeMasterCraftChoice1061'&&inGroup};
  let prevented=false,stopped=false;
  capture({target:{closest:()=>el},preventDefault(){prevented=true},stopImmediatePropagation(){stopped=true}});
  assert.equal(prevented,stopped);
  return prevented;
 };
 assert.equal(attempt('swift','Swift Craft'),false);
 assert.equal(attempt('attack','+1 Attack'),false);
 assert.equal(attempt('swift','Swift Craft',false),true);
 assert.equal(attempt('fake','Swift Craft'),true);
 assert.equal(attempt(null,'Attack'),true);
 browser.mpRole='Elara';
 assert.equal(attempt('swift','Swift Craft'),true);
 browser.mpRole='Aldric';
 forge.choose(g,'Aldric',pending,'swift');
 assert.equal(attempt('swift','Swift Craft'),true);
});
