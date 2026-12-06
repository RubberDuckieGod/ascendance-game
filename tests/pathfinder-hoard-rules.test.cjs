'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const movement=require('../public/search-shortcut-rules-1061.js');
const world=require('../public/enemy-world-v1074.js');
const encounters=require('../public/encounter-effects-v1070.js');
const transition=require('../public/quest-transition-rules-33626.js');

const item=(id,qty=1)=>({key:'loot:'+id,kind:'loot',id,qty});

function fixture(){
 return {round:1,phase:'Hero Phase',hp:10,actions:0,hero:{x:0,y:0},partyHeroes:['Aldric'],
  inventory:{Aldric:[]},lootDeck:[],lootDiscard:[],gold:20,partyQuestItems:[],
  campaign:{currentQuest:'Q003',activeEvent:'WE001',day:1,instanceId32537:'printed-loot'},
  tiles:{'0,0':{id:'L000',name:'Stonebrook',revealed:true,edges:{E:1},enemies:[]},
   '1,0':{id:'L001',name:'Forest Path',revealed:true,edges:{W:1,E:1},enemies:[]},
   '2,0':{id:'L003',name:'Woodland Clearing',revealed:true,edges:{W:1},enemies:[]}},
 };
}

test('LT140 first voluntary Move is free at 0 Actions, a forced move preserves it, and the next Round restores it',()=>{
 const g=fixture();g.inventory.Aldric=[item('LT140')];
 assert.equal(movement.pathfinderCanMove(g,'Aldric'),true);
 assert.equal(movement.pathfinderPlan(g,'Aldric','1,0').total,0);
 assert.equal(movement.pathfinderPlan(g,'Aldric','2,0'),null);
 g.hero={x:1,y:0};world.heroMoved(g,'Aldric','0,0',{forced:true});
 assert.equal(movement.pathfinderPlan(g,'Aldric','2,0').total,0);
 g.hero={x:2,y:0};world.heroMoved(g,'Aldric','1,0');
 const restored=structuredClone(g);
 assert.equal(movement.pathfinderCanMove(restored,'Aldric'),false);
 restored.round++;
 assert.equal(movement.pathfinderPlan(restored,'Aldric','1,0').total,0);
});

test('LT140 respects movement restrictions and independent terrain costs, and considers the first voluntary Move before acquisition',()=>{
 const g=fixture();g.inventory.Aldric=[item('LT140')];
 g.tiles['0,0'].enemies=[{hp:1}];
 assert.equal(movement.pathfinderPlan(g,'Aldric','1,0'),null);
 g.tiles['0,0'].enemies=[];
 g.tiles['0,0'].traits=['Difficult Terrain'];
 assert.equal(movement.pathfinderPlan(g,'Aldric','1,0').total,1);
 assert.equal(movement.pathfinderCanMove(g,'Aldric'),false);
 g.conditions=['Rooted'];
 assert.equal(movement.pathfinderPlan(g,'Aldric','1,0'),null);
 g.conditions=[];
 g.inventory.Aldric=[];
 g.hero={x:1,y:0};world.heroMoved(g,'Aldric','0,0');
 g.inventory.Aldric=[item('LT140')];
 assert.equal(movement.pathfinderCanMove(g,'Aldric'),false);
 g.round++;g.relicQuest3304={ringUsed:{Aldric:g.round}};
 assert.equal(movement.pathfinderCanMove(g,'Aldric'),false);
});

test('SD033 Search checks exact printed Road, Forest and Hills site terms',()=>{
 for(const terrain of ['Road','Forest','Hills'])assert.equal(movement.eligible({terrain}),true);
 assert.equal(movement.eligible({terrain:'Ruins',traits:['Ruins','Outdoor'],can:['Road','Hills','Forest']}),false);
 assert.equal(movement.eligible({terrain:'Plains',keywords:['Old Road','Foothills']}),false);
 assert.equal(movement.eligible({terrain:'Ruins',keywords:['Road']}),true);
 assert.equal(movement.eligible({terrain:'Ruins',type:'Forest'}),true);
 assert.equal(movement.eligible({terrain:'Ruins',pointsOfInterest:['Hills']}),true);
 assert.equal(movement.eligible(),false);
});

for(const grant of ['SD033','LT140'])test(`SD033 expires on the owner’s completed free Move using ${grant}`,()=>{
 const g=fixture();
 g.inventory.Aldric=[item('LT140')];
 assert.equal(movement.grant(g,'Aldric'),true);
 assert.equal(movement.plan(g,'Aldric','2,0'),null);
 assert.equal(world.heroMoved(g,'Aldric','0,0',{moveGrant1061:grant}),false);
 g.hero={x:1,y:0};
 world.heroMoved(g,'Aldric','0,0',{forced:true});
 const restored=structuredClone(g);
 assert.equal(movement.available(restored,'Aldric'),true);
 const quote=grant==='LT140'?movement.pathfinderPlan:movement.plan;
 assert.equal(quote(restored,'Aldric','2,0').total,0);
 restored.hero={x:2,y:0};
 world.heroMoved(restored,'Aldric','1,0',{moveGrant1061:grant});
 assert.equal(movement.available(restored,'Aldric'),false);
 assert.equal(movement.pathfinderCanMove(restored,'Aldric'),false);
 assert.equal(restored.actions,0);
});

test('SD033 retains the current turn contract through round and activation changes',()=>{
 const g=fixture();
 g.roomAuthority3300={startSeqByHero:{Aldric:1}};
 assert.equal(movement.grant(g,'Aldric'),true);
 assert.equal(movement.available(structuredClone(g),'Aldric'),true);
 assert.equal(movement.available({...g,round:2},'Aldric'),false);
 g.roomAuthority3300.startSeqByHero.Aldric++;
 assert.equal(movement.available(g,'Aldric'),false);
});

test('LT153 uses actual available Trade Goods, retaining protected cards and unrelated supply',()=>{
 const g=fixture();g.inventory.Aldric=[item('LT153'),item('LT096',8)];
 const sealed={id:'LT106',sealed:true},active={id:'LT107',qty:2};
 g.lootDeck=[sealed,'LT031','LT096',active,'LT099'];
 assert.deepEqual(encounters.settleDragonHoard(g,'Aldric'),{hero:'Aldric',gold:500,tradeGoods:['LT107','LT107']});
 assert.deepEqual(g.lootDeck,[sealed,'LT031','LT096','LT099']);
 assert.deepEqual(g.inventory.Aldric,[item('LT153'),item('LT096',8),item('LT107',2)]);
 assert.equal(g.gold,520);
 const restored=structuredClone(g);
 assert.equal(encounters.settleDragonHoard(g,'Aldric'),null);
 assert.deepEqual(g,restored);
});

test('LT153 safely awards Gold when available Trade Goods run out',()=>{
 const g=fixture();g.inventory.Aldric=[item('LT153')];g.lootDeck=['LT031','LT096'];
 assert.deepEqual(encounters.settleDragonHoard(g,'Aldric').tradeGoods,['LT096']);
 assert.deepEqual(g.lootDeck,['LT031']);
 assert.equal(g.gold,520);
});

test('LT153 retains the legacy acquisition stamp and the canonical receipt through same-campaign replacement',()=>{
 const g=fixture();g.inventory.Aldric=[item('LT153')];g.lootDeck=['LT096','LT106'];
 g.lootAcquired321={LT153:true};
 const saved=structuredClone(g);
 assert.equal(encounters.settleDragonHoard(g,'Aldric'),null);
 assert.deepEqual(g,saved);
 const next=fixture();next.campaign.currentQuest='Q004';
 encounters.preserveDragonHoard(g,next);
 assert.equal(next.lootAcquired321.LT153,true);
 delete g.lootAcquired321;
 const receipt=encounters.settleDragonHoard(g,'Aldric');
 encounters.preserveDragonHoard(g,next);
 assert.deepEqual(next.dragonlordsHoard1061,receipt);
  assert.deepEqual(transition.canonicalResources(g,'Q004').values.dragonlordsHoard1061,receipt);
 next.campaign.instanceId32537='new-campaign';
 encounters.preserveDragonHoard(g,next);
 assert.equal(next.dragonlordsHoard1061,undefined);
 assert.equal(next.lootAcquired321.LT153,undefined);
});
