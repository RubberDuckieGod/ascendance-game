'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const test=require('node:test');
const locations=require('../public/location-quest-rules-33627.js');
const scoutRules=require('../public/scout-kit-rules-1061.js');
const exploration=require('../server/scout-kit-explore-1061.js');

const source=fs.readFileSync(path.join(__dirname,'../public/campaign34-3340.js'),'utf8');
const cards=JSON.parse(source.match(/^const C34_LOCATIONS=(.*);$/m)[1]);
const location=id=>structuredClone(cards.find(card=>card.id===id));
function scenario(quest,site){
 return {partyHeroes:['Aldric'],hero:{x:0,y:0},hp:12,roomAuthority3300:{},phase:'Hero Phase',round:1,
  campaign:{currentQuest:quest,instanceId32537:'heartseed-test',questAttempt:1,day:1,
   c34Quest:{id:quest,flags:{},counters:{}}},tiles:{'0,0':location(site)}};
}
function drawAndPlace(game,id,x,y){
 const card=location(id),choice=exploration.legalPlacements(game,'Aldric',card).find(row=>row.x===x&&row.y===y);
 assert.ok(choice,`No legal ${id} placement at ${x},${y}`);
 const verified=exploration.findPlacement(game,'Aldric',card,choice);
 assert.deepEqual(verified,choice);
 game.tiles[`${x},${y}`]={...card,edges:choice.edges};
}

test('Q045 Green Cathedral connects through either printed approach',()=>{
 for(const origin of ['L153','L154']){
  const game=scenario('Q045',origin);
  drawAndPlace(game,'L155',0,-1);
  assert.equal(scoutRules.protectedLocation(game,location('L155')),true);
 }
 const wrong=scenario('Q045','L150');
 assert.deepEqual(exploration.legalPlacements(wrong,'Aldric',location('L155')),[]);
 assert.equal(locations.q045RequiredConnection(scenario('Q046','L153'),location('L155'),0,-1,location('L155').edges),null);
});

test('Q047 reaches Spore Cavern, reveals Bloom Gate after all three approach tiles, and enters before revealing Rootheart',()=>{
 const game=scenario('Q047','L156');
 assert.deepEqual(exploration.legalPlacements(game,'Aldric',location('L159')),[]);
 drawAndPlace(game,'L157',-1,0);
 assert.deepEqual(exploration.legalPlacements(game,'Aldric',location('L159')),[]);
 drawAndPlace(game,'L158',0,-1);
 game.tiles['0,-1'].revealed=false;
 assert.equal(locations.q047LocationAvailable(game,'L159'),false);
 game.tiles['0,-1'].revealed=true;
 game.hero.y=-1;
 drawAndPlace(game,'L159',0,-2);
 assert.equal(locations.q047LocationAvailable(game,'L160'),false);
 assert.equal(locations.q047RecordGateEntry(game,'Aldric','0,-2'),false);
 game.tiles['0,-2'].visited=true;
 assert.equal(locations.q047LocationAvailable(game,'L160'),false,'Room First Visit alone must not establish actual arrival');
 game.hero.y=-2;
 assert.equal(locations.q047RecordGateEntry(game,'Aldric','0,-2'),true);
 assert.equal(locations.q047RecordGateEntry(game,'Aldric','0,-2'),false);
 drawAndPlace(game,'L160',0,-3);
 for(const id of ['L157','L158','L159','L160'])assert.equal(scoutRules.protectedLocation(game,location(id)),true);
 assert.equal(locations.q047RouteLink(scenario('Q048','L156'),location('L156'),location('L158')),false);
});

test('Q047 preserves only the current attempt’s actual Bloom Gate arrival across snapshots and retries',()=>{
 const game=scenario('Q047','L156');
 game.tiles['0,-1']=location('L159');
 const flags=state=>state.campaign.c34Quest.flags;
 let proposed=structuredClone(game);
 flags(proposed).q047BloomGateReached='0,-1';
 locations.preserveQ047Gate(game,proposed);
 assert.deepEqual(flags(proposed),{});
 proposed=structuredClone(game);
 proposed.hero.y=-1;
 locations.preserveQ047Gate(game,proposed,{phaseResult:true});
 assert.deepEqual(flags(proposed),{q047BloomGateReached:'0,-1'});
 const saved=JSON.parse(JSON.stringify(proposed));
 saved.hero.y=0;
 assert.equal(locations.q047LocationAvailable(saved,'L160'),true);
 const stale=structuredClone(game);
 locations.preserveQ047Gate(saved,stale);
 assert.equal(locations.q047LocationAvailable(stale,'L160'),true);
 locations.preserveQ047Gate(saved,stale,{freshAttempt:true});
 assert.equal(locations.q047LocationAvailable(stale,'L160'),false);
});
