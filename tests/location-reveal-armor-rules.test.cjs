'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const world=require('../public/enemy-world-v1074.js');
const rules=require('../public/location-quest-rules-33627.js');
const locations=require('../audit/workbook-reference-v10.52.json').sheets.Locations;
const source=fs.readFileSync(path.join(__dirname,'../public/reveal-runtime-33615.js'),'utf8');

function fixture({room=false}={}){
 const g={round:1,partyHeroes:['Aldric','Lyra'],tiles:{},hp:12,hero:{x:0,y:0},lyra:{hp:8,x:0,y:0,statusActivation33627:{start:'lyra-first'}}};
 const browser={
  g,ascLocationQuestRules33627:rules,resolveLocationReveal:()=>assert.fail('Armor Reveal used the legacy resolver'),
  document:{readyState:'complete',documentElement:{dataset:{}},querySelector:()=>null},
  setTimeout:()=>{},log:()=>{},render:()=>{},mpScheduleState:()=>{},heroDisplayName:h=>h,
 };
 if(room){browser.mpMode='remote';browser.mpRoom='REVEAL-ARMOR'}
 browser.window=browser;
 vm.runInNewContext(source,browser);
 const reveal=row=>{
  const tile={id:row['Card ID'],name:row.Location,reveal:row['Reveal Effect']};
  browser.resolveLocationReveal(tile,0,0,'Lyra');
  browser.resolveLocationReveal(tile,0,0,'Lyra');
  assert.equal(tile.revealResolved,true);
 };
 return {g,reveal};
}

const ironhaven=locations.find(row=>row['Card ID']==='L088');

test('all printed next-turn Armor Reveals give one bonus to their recipient',()=>{
 const armorLocations=locations.filter(row=>/— The revealing Hero gains \+1 Armor until the start of their next turn\./.test(row['Reveal Effect']));
 assert.equal(armorLocations.length,21);
 for(const row of armorLocations){
  const {g,reveal}=fixture();
  reveal(row);
  assert.equal(world.buffs(g,'Lyra','armor'),1,row['Card ID']);
  assert.equal(world.buffs(g,'Aldric','armor'),0,row['Card ID']);
 }
});

test('Reveal Armor expires on the recipient’s next activation even in the same round',()=>{
 for(const nextRound of [false,true]){
  const {g,reveal}=fixture();
  world.heroStart(g,'Lyra',{token:'lyra-first'});
  reveal(ironhaven);
  world.heroStart(g,'Lyra',{token:'lyra-first'});
  world.heroStart(g,'Aldric',{token:'aldric-first'});
  world.heroEnd(g,'Lyra',{token:'lyra-first'});
  if(nextRound){world.phaseEnd(g);world.roundEnd(g);g.round++}
  assert.equal(world.buffs(g,'Lyra','armor'),1);
  world.heroStart(g,'Lyra',{token:'lyra-second'});
  assert.equal(world.buffs(g,'Lyra','armor'),0);
 }
});

test('multiplayer Armor Reveals leave the grant to the server',()=>{
 const {g,reveal}=fixture({room:true});
 reveal(ironhaven);
 assert.equal(world.buffs(g,'Lyra','armor'),0);
});
