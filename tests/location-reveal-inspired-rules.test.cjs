'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const rules=require('../public/location-quest-rules-33627.js');
const statuses=require('../public/status-rules-33627.js');
const mechanics=require('../public/mechanics-rules-33621.js');
const healing=require('../public/healing-summons-rules-33627.js');
const workbook=require('../audit/workbook-reference-v10.52.json');
const source=fs.readFileSync(path.join(__dirname,'../public/reveal-runtime-33615.js'),'utf8');

const locations=workbook.sheets.Locations.filter(row=>/— The revealing Hero gains Inspired until the end of their next turn\./.test(row['Reveal Effect']));
const grantSource=id=>`locationReveal:${id}`;
const duration='Until the end of your next turn.';

function fixture({room=false}={}){
 const g={round:1,phase:'Hero Phase',partyHeroes:['Aldric','Lyra'],tiles:{'0,0':{enemies:[]}},hp:12,hero:{x:0,y:0},
  lyra:{hp:8,maxHp:8,actions:3,x:0,y:0,conditions:[],statusActivation33627:{start:'current'}},
  inventory:{Lyra:[{id:'LT009',kind:'loot',qty:2}]}};
 const browser={g,ascLocationQuestRules33627:rules,resolveLocationReveal:()=>assert.fail('Inspired Reveal used the legacy resolver'),
  document:{readyState:'complete',documentElement:{dataset:{}},querySelector:()=>null},
  setTimeout:()=>{},log:()=>{},render:()=>{},mpScheduleState:()=>{},heroDisplayName:h=>h};
 if(room){browser.mpMode='remote';browser.mpRoom='REVEAL-INSPIRED'}
 browser.window=browser;
 vm.runInNewContext(source,browser);
 const reveal=row=>{
  const tile={id:row['Card ID'],name:row.Location,reveal:row['Reveal Effect']};
  browser.resolveLocationReveal(tile,0,0,'Lyra');
  return {tile,replay:()=>browser.resolveLocationReveal(tile,0,0,'Lyra')};
 };
 return {g,reveal};
}

test('all seven printed Inspired Reveals grant only the revealing Hero and do not repeat',()=>{
 assert.deepEqual(locations.map(row=>row['Card ID']),['L130','L145','L154','L166','L223','L229','L235']);
 for(const row of locations){
  const id=row['Card ID'],{g,reveal}=fixture(),{tile,replay}=reveal(row);
  assert.equal(tile.revealResolved,true,id);
  assert.equal(statuses.has(g.lyra,'Inspired'),true,id);
  assert.equal(statuses.has(g,'Inspired'),false,id);
  const initial=[{source:grantSource(id),appliedToken:'current',round:1,duration}];
  assert.deepEqual(g.lyra.statusDurations33628.Inspired.sources,initial,id);
  statuses.heroEnd(g,'Lyra',{token:'current'});
  statuses.heroStart(g,'Lyra',{token:'next'});
  replay();
  assert.deepEqual(g.lyra.statusDurations33628.Inspired.sources,initial,id);
  statuses.heroEnd(g,'Lyra',{token:'next'});
  assert.equal(statuses.has(g.lyra,'Inspired'),false,id);
  assert.equal(g.lyra.statusDurations33628.Inspired,undefined,id);
 }
});

test('a room client records the tile Reveal while the room grants its Inspired status',()=>{
 const {g,reveal}=fixture({room:true});
 assert.equal(reveal(locations[0]).tile.revealResolved,true);
 assert.equal(statuses.has(g.lyra,'Inspired'),false);
 assert.equal(rules.grantRevealInspired(g,'Lyra','L130'),true);
 assert.equal(statuses.has(g.lyra,'Inspired'),true);
 assert.equal(rules.grantRevealInspired(g,'Lyra','L021'),false);
 assert.equal(rules.grantRevealInspired(g,'Elara','L130'),false);
});

test('Inspired survives another Hero and a round boundary, then expires after the restored recipient finishes their next activation',()=>{
 const {g,reveal}=fixture();
 reveal(locations[0]);
 statuses.heroEnd(g,'Lyra',{token:'current'});
 statuses.heroStart(g,'Aldric',{token:'aldric'});
 statuses.heroEnd(g,'Aldric',{token:'aldric'});
 statuses.expireRound(g,g.round++);
 const restored=structuredClone(g);
 assert.equal(statuses.has(restored.lyra,'Inspired'),true);
 statuses.heroStart(restored,'Lyra',{token:'next-round'});
 assert.equal(statuses.has(restored.lyra,'Inspired'),true);
 statuses.heroEnd(restored,'Lyra',{token:'next-round'});
 assert.equal(statuses.has(restored.lyra,'Inspired'),false);
});

test('Reveal expiry preserves an independently refreshed Focus Tonic grant',()=>{
 const {g,reveal}=fixture();
 assert.equal(mechanics.action(g,'Lyra','FOCUS_TONIC').cost,1);
 reveal(locations[0]);
 statuses.heroEnd(g,'Lyra',{token:'current'});
 statuses.heroStart(g,'Lyra',{token:'next'});
 assert.equal(mechanics.action(g,'Lyra','FOCUS_TONIC').cost,1);
 statuses.heroEnd(g,'Lyra',{token:'next'});
 assert.equal(statuses.has(g.lyra,'Inspired'),true);
 assert.deepEqual(g.lyra.statusDurations33628.Inspired.sources.map(entry=>entry.source),['LT009']);
 statuses.heroStart(g,'Lyra',{token:'third'});
 statuses.heroEnd(g,'Lyra',{token:'third'});
 assert.equal(statuses.has(g.lyra,'Inspired'),false);
});

test('Reveal expiry preserves permanent Inspired and does not duplicate its condition',()=>{
 const {g,reveal}=fixture();
 g.lyra.conditions.push('Inspired');
 reveal(locations[0]);
 assert.equal(g.lyra.conditions.filter(c=>statuses.name(c)==='Inspired').length,1);
 statuses.heroEnd(g,'Lyra',{token:'current'});
 statuses.heroStart(g,'Lyra',{token:'next'});
 statuses.heroEnd(g,'Lyra',{token:'next'});
 assert.equal(statuses.has(g.lyra,'Inspired'),true);
 assert.equal(g.lyra.statusDurations33628.Inspired.duration,'Until removed.');
});

test('legacy flag-only Inspired and Location Inspired keep their independent expiries',()=>{
 for(const roundFirst of [false,true]){
  const {g,reveal}=fixture();
  g.lyra.inspired=true;
  reveal(locations[0]);
  statuses.heroEnd(g,'Lyra',{token:'current'});
  if(roundFirst)statuses.expireRound(g,g.round++);
  statuses.heroStart(g,'Lyra',{token:'next'});
  assert.equal(statuses.has(g.lyra,'Inspired'),true);
  statuses.heroEnd(g,'Lyra',{token:'next'});
  assert.equal(statuses.has(g.lyra,'Inspired'),!roundFirst);
  if(!roundFirst)statuses.expireRound(g,g.round);
  assert.equal(statuses.has(g.lyra,'Inspired'),false);
  assert.equal(g.lyra.inspired,false);
 }
});

test('legacy Inspired cleanup markers cannot remove Reveal or other timed sources at round end',()=>{
 for(const withTonic of [false,true]){
  const {g,reveal}=fixture();
  g.lyra.conditions.push('Inspired');
  g.rallyInspiredGranted={Lyra:true,Aldric:true};
  if(withTonic)assert.equal(mechanics.action(g,'Lyra','FOCUS_TONIC').cost,1);
  reveal(locations[0]);
  assert.deepEqual(g.rallyInspiredGranted,{Aldric:true});
  const stale=structuredClone(g);
  stale.rallyInspiredGranted.Lyra=true;
  rules.preserve(g,stale);
  assert.deepEqual(stale.rallyInspiredGranted,{Aldric:true});
  statuses.heroEnd(g,'Lyra',{token:'current'});
  statuses.expireRound(g,g.round++);
  assert.deepEqual(g.lyra.statusDurations33628.Inspired.sources.map(entry=>entry.source),
   [...(withTonic?['LT009']:[]),grantSource(locations[0]['Card ID'])]);
  statuses.heroStart(g,'Lyra',{token:'next-round'});
  statuses.heroEnd(g,'Lyra',{token:'next-round'});
  assert.equal(statuses.has(g.lyra,'Inspired'),false);
 }
});

test('an explicit Inspired removal still clears the condition and every active source',()=>{
 const {g,reveal}=fixture();
 assert.equal(mechanics.action(g,'Lyra','FOCUS_TONIC').cost,1);
 reveal(locations[0]);
 assert.equal(statuses.remove(g.lyra,'Inspired'),true);
 assert.equal(statuses.has(g.lyra,'Inspired'),false);
 assert.equal(g.lyra.inspired,false);
 assert.equal(g.lyra.statusDurations33628.Inspired,undefined);
});

test('a new Reveal Inspired grant applies Asha’s status-grant passives once',()=>{
 const {g,reveal}=fixture();
 g.partyHeroes.push('Asha');
 g.heroRuntimeStates={Asha:{hp:10,maxHp:10,x:0,y:0,conditions:[]}};
 g.levels={Asha:9};
 g.asc329={totem:{'0,0':1}};
 g.lyra.hp=1;
 const {replay}=reveal(locations[0]);
 assert.equal(g.lyra.hp,3);
 assert.equal(healing.passiveChoices(g,'Lyra').length,1);
 replay();
 assert.equal(g.lyra.hp,3);
 assert.equal(healing.passiveChoices(g,'Lyra').length,1);
});
