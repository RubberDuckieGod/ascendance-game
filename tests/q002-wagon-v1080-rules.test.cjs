'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../public/location-quest-rules-33627.js');
const make=()=>({phase:'Hero Phase',round:2,partyHeroes:['Garruk','Malachar'],heroRuntimeStates:{Garruk:{x:1,y:0,hp:8,actions:3},Malachar:{x:0,y:0,hp:7,actions:2}},campaign:{currentQuest:'Q002',activeEvent:'WE001',instanceId32537:'case',day:1,questStatus:{Q002:'Available'},history:[],q002:{caravanRevealed:true,wagons:[{id:1,x:1,y:0,supply:3,rescued:false,destroyed:false},{id:2,x:1,y:0,supply:3,rescued:false,destroyed:false}]}},tiles:{'0,0':{id:'L000',name:'Stonebrook',edges:{E:1}},'1,0':{id:'L047',name:'Merchant Caravan',edges:{W:1,E:1}},'2,0':{id:'L001',name:'Road',edges:{W:1}}}});
const cmd={wagonId:1,from:'1,0',to:'0,0'};
test('one paid move consumes one general Action, moves one Wagon and does not move the Hero',()=>{const g=make();const out=R.moveQ002Wagon(g,'Garruk',cmd);assert.equal(out.cost,1);assert.equal(g.heroRuntimeStates.Garruk.actions,2);assert.equal(g.heroRuntimeStates.Garruk.x,1);assert.equal(g.heroRuntimeStates.Malachar.actions,2);assert.deepEqual(g.campaign.q002.wagons.map(w=>[w.x,w.rescued]),[[0,true],[1,false]])});
test('no general Action, wrong owner, passed or downed cannot move a Wagon',()=>{for(const kind of ['zero','attackOnly','wrongHero','passed','downed']){const g=make(),b=g.heroRuntimeStates.Garruk;if(kind==='zero')b.actions=0;if(kind==='attackOnly')b.attackOnlyActions=3;if(kind==='passed')g.passedHeroes32521={Garruk:true};if(kind==='downed')b.hp=0;const prior=structuredClone(g),out=R.moveQ002Wagon(g,'Garruk',cmd,{turnHero:kind==='wrongHero'?'Malachar':'Garruk'});assert.ok(out.error,kind);assert.deepEqual(g,prior)}});
test('a different Location, disconnected path, blocked edge, stale source or unknown Wagon cannot be moved for free',()=>{for(const kind of ['location','path','blocked','source','id']){const g=make(),input={...cmd};if(kind==='location')g.heroRuntimeStates.Garruk.x=2;if(kind==='path')g.tiles['0,0'].edges.E=0;if(kind==='blocked')g.tiles['1,0'].edges.W={blocked:true};if(kind==='source')input.from='2,0';if(kind==='id')input.wagonId=99;const prior=structuredClone(g);assert.ok(R.moveQ002Wagon(g,'Garruk',input).error,kind);assert.deepEqual(g,prior)}});
test('a replay cannot move the same rescued Wagon or charge another Action',()=>{const g=make();assert.equal(R.moveQ002Wagon(g,'Garruk',cmd).cost,1);const prior=structuredClone(g);assert.ok(R.moveQ002Wagon(g,'Garruk',cmd).error);assert.deepEqual(g,prior)});
test('last paid Action can rescue the second Wagon and meet the victory requirements',()=>{const g=make();g.heroRuntimeStates.Garruk.actions=2;assert.equal(R.moveQ002Wagon(g,'Garruk',cmd).victory,false);const out=R.moveQ002Wagon(g,'Garruk',{...cmd,wagonId:2});assert.equal(out.victory,true);assert.equal(out.actions,0);assert.equal(R.q002Victory(g),true)});
test('both Wagons must be rescued with at least four total Supply',()=>{const g=make();g.campaign.q002.wagons[0].supply=1;g.campaign.q002.wagons[1].supply=2;R.moveQ002Wagon(g,'Garruk',cmd);assert.equal(R.moveQ002Wagon(g,'Garruk',{...cmd,wagonId:2}).victory,false)});
test('legacy patches cannot move Wagons or restore their Supply; phases require the printed Wagon raid',()=>{const g=make(),next=structuredClone(g);next.campaign.q002.wagons[0].x=0;next.campaign.q002.wagons[0].rescued=true;assert.ok(R.validateQ002Round(g,next));R.preserveQ002Wagons(g,next);assert.deepEqual(next.campaign.q002.wagons,g.campaign.q002.wagons);next.campaign.q002.wagons[0].supply=2;assert.match(R.validateQ002Round(g,next),/Goblin starting/);next.campaign.q002.wagons[0].supply=4;assert.ok(R.validateQ002Round(g,next))});
test('Aldric and a runtime Hero use their own correct Action pool',()=>{const g=make();g.partyHeroes=['Aldric','Garruk'];Object.assign(g,{hero:{x:1,y:0},hp:10,actions:1});assert.equal(R.moveQ002Wagon(g,'Aldric',cmd).actions,0);assert.equal(g.heroRuntimeStates.Garruk.actions,3)});

test('only a Goblin starting at an unattended active Wagon removes one Supply',()=>{
 const g=make(),wagons=g.campaign.q002.wagons;
 wagons[0].supply=1;
 assert.equal(R.raidQ002WagonAtStart(g,'1,0',['Humanoid','Goblin']),null);
 g.heroRuntimeStates.Garruk.x=0;
 assert.equal(R.raidQ002WagonAtStart(g,'1,0','Beast'),null);
 assert.equal(R.raidQ002WagonAtStart(g,'2,0','Humanoid; Goblin'),null);
 assert.deepEqual(R.raidQ002WagonAtStart(g,'1,0','Humanoid; Goblin'),{...wagons[0],supply:0,destroyed:true});
 assert.equal(wagons[1].supply,3);
 assert.equal(R.q002Active(g),true);
 assert.equal(R.raidQ002WagonAtStart(g,'1,0','Goblin').id,2);
 assert.equal(wagons[1].supply,2);
});


test('Q002 phase and immediate proofs allow exactly one printed raid, retain it, and protect escorted supply',()=>{
 const before=make(),enemyId='caravan-goblin',from='1,0',round=before.round;
 before.tiles[from].enemies=[{enemyId:'E001',roomEnemyId3301:enemyId,hp:6,max:6,conditions:['Stunned']}];
 const escorted=structuredClone(before);
 assert.equal(R.raidQ002WagonAtStart(escorted,from,'Goblin',{enemyId}),null);
 assert.equal(R.validateQ002Round(before,escorted),null);
 before.heroRuntimeStates.Garruk.x=0;
 assert.match(R.validateQ002Round(before,structuredClone(before)),/Goblin starting/);
 assert.match(R.validateQ002WagonRaids(before,structuredClone(before),{immediateEnemy:enemyId}),/Goblin starting/);
 const next=structuredClone(before);
 assert.equal(R.raidQ002WagonAtStart(next,from,'Humanoid; Goblin',{enemyId}).supply,2);
 assert.deepEqual(next.campaign.q002[R.q002WagonRaidField],{round,raids:[{
  enemyId,from,wagonId:1,supplyBefore:3,supplyAfter:2,
 }]});
 assert.equal(R.raidQ002WagonAtStart(next,from,'Humanoid; Goblin',{enemyId}),null);
 assert.equal(R.validateQ002WagonRaids(before,next,{immediateEnemy:enemyId}),null);
 assert.equal(R.validateQ002Round(before,next),null);
 const normalAfterImmediate=structuredClone(next);
 assert.equal(R.validateQ002Round(next,normalAfterImmediate),null);
 const fake=structuredClone(next),raid=fake.campaign.q002[R.q002WagonRaidField].raids[0];
 raid.enemyId='different-enemy';
 assert.match(R.validateQ002Round(before,fake),/Goblin starting/);
 assert.match(R.validateQ002WagonRaids(before,fake,{immediateEnemy:enemyId}),/Goblin starting/);
 const stale=structuredClone(before);
 R.preserveQ002Wagons(next,stale);
 assert.deepEqual(stale.campaign.q002,next.campaign.q002);
 const dying=structuredClone(before);
 Object.assign(dying.tiles[from].enemies[0],{hp:1,conditions:['Poisoned']});
 assert.equal(R.validateQ002WagonRaids(dying,structuredClone(dying),{immediateEnemy:enemyId}),null);
});
