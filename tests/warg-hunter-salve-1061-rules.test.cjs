'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const salve=require('../public/warg-hunter-salve-1061.js');
const status=require('../public/status-rules-33627.js');
const world=require('../public/enemy-world-v1074.js');

const item={id:'LT194',kind:'loot',key:'loot:LT194',qty:1};
const use=(g,h='Aldric')=>salve.use(g,h,{itemKey:item.key},{turnHero:'Aldric',commandId:'salve-use'});
function fixture(){
 const warg={id:'E029',name:'Warg',hp:18,roomEnemyId3301:'warg-1',conditions:[]};
 const wolf={id:'E021',name:'Dire Wolf',hp:16,roomEnemyId3301:'wolf-1',conditions:[]};
 return {campaign:{instanceId32537:'salve-test',currentQuest:'Q004',day:1},round:1,phase:'Hero Phase',
  activeHero:'Aldric',partyHeroes:['Aldric','Lyra'],actions:2,hp:12,hero:{x:0,y:0},conditions:[],
  lyra:{x:0,y:0,hp:8,actions:1,conditions:[]},tiles:{'0,0':{id:'L003',terrain:'Forest',enemies:[warg,wolf]}},
  inventory:{Aldric:[{...item}],Lyra:[]},lootDeck:[],lootDiscard:[]};
}

test('Warg-Hunter Salve uses the owned crafted-only copy immediately without an Action and waits across Rounds',()=>{
 const g=fixture(),before=structuredClone(g);
 assert.match(use(g,'Lyra').error,/Hero’s turn/);
 assert.deepEqual(g,before);
 assert.equal(use(g).cost,0);
 assert.deepEqual(g.inventory.Aldric,[]);
 assert.deepEqual(g.lootDiscard,['LT194']);
 assert.equal(g.actions,2);
 assert.equal(salve.definition.copies,0);
 assert.equal(salve.definition.craftedOnly,true);
 g.inventory.Aldric.push({...item});
 assert.match(use(g).error,/already protecting/);
 assert.deepEqual(g.inventory.Aldric,[item]);
 const turn=structuredClone(g);turn.round++;turn.activeHero='Lyra';
 salve.preserve(g,turn);
 assert.deepEqual(salve.prepared(turn,'Aldric'),salve.prepared(g,'Aldric'));
 const closed=structuredClone(turn);closed.campaign.downtime=true;
 salve.preserve(turn,closed);
 assert.equal(salve.prepared(closed,'Aldric'),null);
 assert.equal(closed[salve.field],undefined);
 assert.deepEqual(closed.lootDiscard,['LT194']);
});

test('CR177 direct rejects Salve use from a record-only legacy save',()=>{
 const g=fixture();
 g.inventory.Aldric=[];
 g.lootDiscard=['LT087','LT055','LT085'];
 g.craftedSpecials=[{recipeId:'CR177',resultId:'Consumable',name:'Warg-Hunter Salve',owner:'Aldric',at:'2026-01-01T00:00:00.000Z'}];
 const restored=JSON.parse(JSON.stringify(g));
 assert.match(use(restored).error,/no longer in your Inventory/);
 assert.deepEqual(restored,g);
});

test('Salve uses one actual damaging Warg Attack after prevention and leaves other sources and allies alone',()=>{
 const g=fixture(),[warg,wolf]=g.tiles['0,0'].enemies;
 assert.equal(use(g).error,undefined);
 g.phase='World Phase';
 const strike=(enemy,hero,damage)=>status.heroDamage(g,hero,damage,{wargSalve:n=>salve.reduce(g,hero,enemy,n)});
 assert.equal(status.heroDamage(g,'Aldric',1),1);
 assert.equal(strike(wolf,'Aldric',2),2);
 assert.equal(strike(warg,'Lyra',2),2);
 g.conditions=['Protected'];
 assert.equal(strike(warg,'Aldric',1),0);
 assert.ok(salve.prepared(g,'Aldric'));
 assert.equal(strike(warg,'Aldric',5),3);
 assert.equal(salve.prepared(g,'Aldric'),null);
 assert.equal(strike(warg,'Aldric',2),2);
 assert.equal(g.hp,4);
 assert.deepEqual(g.lootDiscard,['LT194']);
});

test('Salve phase settlement keeps the canonical preparation unless a matching Warg activation used it',()=>{
 const g=fixture();assert.equal(use(g).error,undefined);
 const unrelated=structuredClone(g);delete unrelated[salve.field];
 assert.equal(salve.phaseError(g,unrelated),null);
 assert.deepEqual(unrelated[salve.field],g[salve.field]);
 const state=structuredClone(g),[warg]=state.tiles['0,0'].enemies;
 world.activationStart(state,warg);
 const receipt=salve.reduce(state,'Aldric',warg,1);
 world.run(state,warg,'afterAttack',[world.normalHero(state,'Aldric')],{attack:{damage:0}});
 state[salve.usedField]={Aldric:receipt};
 const incorrect=structuredClone(state);incorrect[salve.usedField].Aldric.enemyId='wolf-1';
 assert.match(salve.phaseError(g,incorrect),/current Warg Attack/);
 assert.equal(salve.phaseError(g,state),null);
 assert.equal(state[salve.usedField],undefined);
 assert.equal(state[salve.field],undefined);
 assert.deepEqual(state.lootDiscard,['LT194']);
});
