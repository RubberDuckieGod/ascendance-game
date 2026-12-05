'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../public/mechanics-rules-33621.js');
const item={key:'loot:LT148',kind:'loot',id:'LT148',qty:1};
function game(){return {
 round:2,phase:'Hero Phase',activeHero:'Aldric',partyHeroes:['Aldric','Lyra','Elara','Vaelis','Kael'],partyResourceEpoch1058:1,
 hp:8,maxHp:12,actions:2,hero:{x:0,y:0},lyra:{x:0,y:0,hp:7,maxHp:8,actions:2},
 heroRuntimeStates:{Elara:{x:1,y:0,hp:1,maxHp:10},Vaelis:{x:0,y:0,hp:0,maxHp:10},Kael:{x:0,y:0,hp:0,maxHp:10}},
 campaign:{currentQuest:'Q003',instanceId32537:'worldroot',heroFates:{Vaelis:{status:'Downed'},Kael:{status:'Dead'}}},
 tiles:{'0,0':{},'1,0':{}},inventory:{Aldric:[{...item}],Lyra:[]},lootDeck:[],lootDiscard:[]
}}
const use=(g,hero='Aldric',key=item.key)=>R.action(g,hero,'USE_WORLDROOT_SEED_1061',{itemKey:key});

test('Worldroot Seed recovers up to two Health for each present Hero and keeps the card',()=>{
 const g=game();
 assert.deepEqual(use(g).healed,{Aldric:2,Lyra:1,Vaelis:2});
 assert.equal(g.heroRuntimeStates.Elara.hp,1);
 assert.equal(g.heroRuntimeStates.Kael.hp,0);
 assert.equal(g.campaign.heroFates.Vaelis.status,'Active');
 assert.equal(g.campaign.heroFates.Kael.status,'Dead');
 assert.deepEqual(g.inventory.Aldric,[item]);
 assert.equal(g.actions,2);
 assert.deepEqual(g.lootDiscard,[]);
});

test('Worldroot Seed rejects ineligible use and the real Scenario identity survives trade and save',()=>{
 const g=game(),before=structuredClone(g);
 assert.match(use(g,'Lyra').error,/own living Hero turn/);
 assert.match(use(g,'Aldric','wrong').error,/Inventory/);
 assert.deepEqual(g,before);
 assert.ok(use(g).healed);
 const reload=JSON.parse(JSON.stringify(g));
 reload.campaign.day=4;reload.round=3;reload.activeHero='Lyra';
 reload.inventory.Lyra=reload.inventory.Aldric.splice(0);
 assert.match(use(reload,'Lyra').error,/already been used/);
 const draft=structuredClone(reload);delete draft.worldrootSeedUse1061;
 R.preserveWorldrootSeed(reload,draft);
 assert.equal(R.worldrootUsed(draft),true);
 draft.partyResourceEpoch1058++;
 R.preserveWorldrootSeed(reload,draft,{freshAttempt:true});
 assert.equal(R.worldrootUsed(draft),false);
 assert.ok(use(draft,'Lyra').healed);
 const legacy=game();legacy.relicUses321={'Q003:LT148':true,'Q003:LT144':true};
 assert.match(use(legacy).error,/already been used/);
 const normalized=structuredClone(legacy);R.preserveWorldrootSeed(legacy,normalized);
 assert.equal(R.worldrootUsed(normalized),true);
 assert.deepEqual(normalized.relicUses321,{'Q003:LT144':true});
});
