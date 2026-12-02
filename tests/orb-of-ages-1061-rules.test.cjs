const test=require('node:test');
const assert=require('node:assert/strict');
const rules=require('../public/mechanics-rules-33621.js');

function scenario(){
 return {campaign:{instanceId32537:'campaign',currentQuest:'Q003',day:2},partyResourceEpoch1058:6,
  inventory:{Lyra:[{kind:'loot',id:'LT150',qty:1}]},extraTurns33621:{used:{},active:{}}};
}

test('Orb of Ages preserves a legacy owner’s spent use in the same Scenario, even after Victory Exploration changes Day',()=>{
 const g=scenario();
 g.extraTurns33621.used['Aldric:LT150:campaign:Q003:2']=true;
 assert.equal(rules.orbAvailable(g,'Lyra'),false);
 g.campaign.day=3;g.campaign.afterQuestExplore32920={quest:'Q003',active:true};
 const restored=JSON.parse(JSON.stringify(g));
 assert.equal(rules.orbAvailable(restored,'Lyra'),false);
 assert.equal(rules.orbAvailable(restored,'Aldric'),false);
});

test('Orb of Ages uses the real Scenario attempt identity and preserves other extra-turn receipts',()=>{
 const g=scenario(),key=rules.orbScenarioKey(g),nightWhisper='Lyra:EQ044:campaign:Q003:2:1';
 g.extraTurns33621.used={[key]:true,[nightWhisper]:true,'Aldric:LT150:campaign:Q003:2':true};
 assert.equal(rules.orbAvailable(g,'Lyra'),false);
 const next=JSON.parse(JSON.stringify(g));
 next.partyResourceEpoch1058++;
 next.extraTurns33621.used=rules.carryExtraTurnUses(g);
 assert.notEqual(rules.orbScenarioKey(next),key);
 assert.deepEqual(next.extraTurns33621.used,{[key]:true,[nightWhisper]:true});
 assert.equal(rules.orbAvailable(next,'Lyra'),true);
 assert.equal(rules.orbAvailable(g,'Lyra'),false);
});

test('Orb of Ages rejects a passed Hero, an extra turn from another source and a missing physical Orb',()=>{
 const g=scenario();
 assert.equal(rules.orbAvailable(g,'Lyra'),true);
 g.passedHeroes32521={Lyra:true};assert.equal(rules.orbAvailable(g,'Lyra'),false);
 g.passedHeroes32521={};
 g.extraTurns33621.active.Lyra='EQ044';assert.equal(rules.orbAvailable(g,'Lyra'),false);
 delete g.extraTurns33621.active.Lyra;
 g.inventory.Lyra=[];g.partyQuestItems=['LT150'];
 assert.equal(rules.orbAvailable(g,'Lyra'),false);
});
