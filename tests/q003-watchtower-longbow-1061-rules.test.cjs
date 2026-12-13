'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const location=require('../public/location-quest-rules-33627.js');
const downtime=require('../public/downtime-rules-33622.js');

const receiptField='q003WatchtowerRestoration1061';
const item=(id,qty)=>({id,qty,key:`loot:${id}`,kind:'loot'});
function fixture(){
 return {partyHeroes:['Aldric','Rowan'],activeHero:'Rowan',round:2,phase:'Hero Phase',hero:{x:0,y:0},
  hp:12,actions:3,heroRuntimeStates:{Rowan:{x:1,y:0,hp:8,actions:3}},
  gold:80,inventory:{Aldric:[item('LT044',2),item('LT054',1),item('LT069',1)],Rowan:[]},
  equipped:{Aldric:{Accessory:[]},Rowan:{Accessory:[]}},partyQuestItems:[],
  lootDeck:['LT031'],lootDiscard:[],equipmentDecks:{Uncommon:['EQ113']},
  campaign:{currentQuest:'Q003',activeEvent:'WE001',day:1,instanceId32537:'test-cr018-beacon',
   questStatus:{Q003:'Available'},q003:{watchtowerRevealed:true,spawned:true,beaconLit:false,resolved:false},
   professionMastery3280:{Blacksmithing:2},history:[],downtime:false},
  tiles:{'0,0':{id:'L000',name:'Stonebrook',revealed:true,traits:['Settlement'],enemies:[]},
   '1,0':{id:'L017',name:'Fallen Watchtower',revealed:true,enemies:[{id:'E001',hp:5}]}}};
}
function enterDowntime(game){
 game.campaign.downtime=true;
 game.campaign.day=2;
 game.campaign.lastQuestOutcome={quest:'Q003',outcome:'Retreated',day:1};
 game.campaign.history.push(game.campaign.lastQuestOutcome);
 assert.equal(downtime.act(game,'Aldric','Craft').error,undefined);
 return game;
}

test('CR018 direct paid Q003 Beacon unlocks the exact Bowyer Bench craft before defender clearance',()=>{
 const g=fixture(),tower=g.tiles['1,0'];
 assert.equal(location.watchtowerLongbowUnlocked(g),false);
 assert.equal(location.lightBeacon(g,'Rowan','beacon-paid').cost,2);
 assert.equal(g.heroRuntimeStates.Rowan.actions,1);
 assert.equal(tower.enemies[0].hp,5);
 assert.equal(g.campaign.questStatus.Q003,'Available');
 assert.equal(location.beaconVictory(g),false);
 assert.equal(location.watchtowerLongbowUnlocked(g),true);
 assert.equal(g.campaign[receiptField],true);
 assert.match(downtime.craftState(g,'Aldric','CR018').error,/Craft during Campaign Downtime/);
 const reset=structuredClone(g);
 reset.campaign.q003={watchtowerRevealed:false,beaconLit:false};
 delete reset.tiles['1,0'];delete reset.campaign[receiptField];
 location.preserve(g,reset,{freshAttempt:true});
 enterDowntime(reset);
 assert.equal(location.watchtowerLongbowUnlocked(reset),true);
 const plan=downtime.recipe('CR018');
 assert.deepEqual([plan.profession,plan.tier,plan.tool,plan.actions,plan.gold,plan.resultId],
  ['Blacksmithing','II','Bowyer Bench',4,38,'EQ113']);
 assert.deepEqual(plan.materials.map(row=>[row.id,row.qty]),[['LT044',2],['LT054',1],['LT069',1]]);
 const craft=downtime.craft(reset,'Aldric','CR018');
 assert.equal(craft.error,undefined);
 assert.deepEqual([reset.gold,reset.actions,reset.campaign.questStatus.Q003],[42,3,'Available']);
 assert.deepEqual(reset.inventory.Aldric,[{id:'EQ113',qty:1,key:'equipment:EQ113',kind:'equipment'}]);
 assert.deepEqual(reset.lootDiscard,['LT044','LT044','LT054','LT069']);
 assert.deepEqual(reset.equipmentDecks.Uncommon,[]);
});

test('CR018 direct rejects unlit, hidden, same-name, forged and unrelated Crystal state',()=>{
 const negatives=[
  g=>{},
  g=>{g.tiles['1,0'].id='L003';g.tiles['1,0'].beaconLit=true;},
  g=>{g.tiles['1,0'].revealed=false;g.tiles['1,0'].beaconLit=true;g.campaign.q003.beaconLit=true;},
  g=>{g.campaign.q003.beaconReceipt1061={commandId:'not-a-receipt',cost:2};},
  g=>{g.partyQuestItems=['LT126'];g.campaign.restoredQuestItems1061={LT126:true};},
 ];
 for(const setup of negatives){
  const g=fixture();setup(g);enterDowntime(g);
  assert.match(downtime.craftState(g,'Aldric','CR018').error,/Unlock: Complete Q003 or light the Beacon/);
 }
 const current=fixture(),spoof=structuredClone(current);
 spoof.campaign[receiptField]=true;spoof.campaign.q003.beaconLit=true;spoof.tiles['1,0'].beaconLit=true;
 location.preserve(current,spoof);
 assert.equal(location.watchtowerLongbowUnlocked(spoof),false);
 const earned=fixture();location.lightBeacon(earned,'Rowan','earned');
 const different=fixture();different.campaign.instanceId32537='different-campaign';
 location.preserve(earned,different);
 assert.equal(location.watchtowerLongbowUnlocked(different),false);
});

test('CR018 direct accepts validated legacy Beacon progress, normal Q003 victory and the existing discount independent of Crystal availability',()=>{
 const legacy=fixture();legacy.tiles['1,0'].beaconLit=true;
 assert.equal(location.watchtowerLongbowUnlocked(legacy),true);
 assert.equal(location.rememberWatchtowerRestoration(legacy),true);
 delete legacy.tiles['1,0'];delete legacy.campaign.q003;
 assert.equal(location.watchtowerLongbowUnlocked(legacy),true);
 const paid=fixture();location.lightBeacon(paid,'Rowan','old-beacon');
 delete paid.campaign[receiptField];delete paid.campaign.q003;delete paid.tiles['1,0'];
 paid.campaign.currentQuest='Q004';
 assert.equal(location.watchtowerLongbowUnlocked(paid),true);
 const victory=fixture();victory.campaign.questStatus.Q003='Completed';
 assert.equal(location.watchtowerLongbowUnlocked(victory),true);
 for(const accounted of [false,true]){
  const g=fixture();g.fixedLootDeck=!accounted;
  if(accounted)g.partyQuestItems=['LT126'];
  assert.equal(location.watchtowerLongbowUnlocked(g),false);
  assert.equal(location.grantBeaconInstructions(g),true);
  g.heroRuntimeStates.Rowan.actions=1;
  const result=location.lightBeacon(g,'Rowan','discounted');
  assert.deepEqual([result.cost,result.item,result.beacon.crystal],[1,null,accounted?'already accounted for':'unavailable']);
  assert.equal(location.watchtowerLongbowUnlocked(g),true);
 }
});
