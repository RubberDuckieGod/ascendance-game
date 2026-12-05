'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const Q=require('../public/enemy-hero-attack-v1074.js');
function fixture(){return {partyHeroes:['Aldric'],hp:10,actions:3,hero:{x:0,y:0},round:4,phase:'Hero Phase',activeHero:'Aldric',
 campaign:{currentQuest:'Q003',instanceId32537:'deep-quiver-rules'},questTransitionAuthority33626:{epoch:3},
 equipped:{Aldric:{Weapon:'EQ045',Accessory:['EQ104']}},
 tiles:{'0,0':{id:'L001',edges:{E:true},enemies:[]},'1,0':{id:'L002',edges:{W:true},enemies:[]}}};}
const bowShot={id:'H005-001',uid:'shot-card',category:'Attack',speed:'Action',traits:'Martial; Bow; Ranger',range:'Within 3 Connections'};
const arrow={tileKey:'1,0',card:bowShot};

test('Deep Quiver awards exactly one ranged Weapon Bonus on the first legal Attack, with a shared no-boost receipt for other Attacks',()=>{
 const game=fixture();
 assert.deepEqual(Q.deepQuiverPlan(game,'Aldric',arrow),{weaponId:'EQ045',cardId:'H005-001',cardUid:'shot-card'});
 assert.deepEqual(Q.deepQuiverPlan(game,'Aldric',{tileKey:'0,0',basic:true}),{weaponId:'EQ045'});
 assert.equal(Q.deepQuiverPlan(game,'Aldric',{...arrow,card:{...bowShot,traits:'Spell'}}),null);
 assert.equal(Q.deepQuiverPlan(game,'Aldric',{...arrow,tileKey:'2,0'}),null);
 assert.equal(Q.deepQuiverUsed(game,'Aldric'),false);
 assert.equal(Q.recordDeepQuiverAttack(game,'Aldric',{eventId:'spell'}),true);
 assert.equal(Q.deepQuiverPlan(game,'Aldric',arrow),null);
 assert.equal(Q.recordDeepQuiverAttack(game,'Aldric',{eventId:'second',weaponId:'EQ045'}),false);
 game.round++;
 assert.equal(Q.deepQuiverUsed(game,'Aldric'),false);
 assert.ok(Q.deepQuiverPlan(game,'Aldric',arrow));
 game.conditions=['Disarmed'];assert.equal(Q.deepQuiverPlan(game,'Aldric',arrow),null);
 game.conditions=[];game.equipped.Aldric.Weapon='EQ001';assert.equal(Q.deepQuiverPlan(game,'Aldric',arrow),null);
 game.equipped.Aldric.Weapon='EQ045';game.equipped.Aldric.Accessory=[];assert.equal(Q.deepQuiverPlan(game,'Aldric',arrow),null);
});

test('Deep Quiver shares the round across turns and stale snapshots, preserves legacy spent markers, and resets on a fresh board',()=>{
 const game=fixture();Q.recordDeepQuiverAttack(game,'Aldric',{eventId:'first',weaponId:'EQ045'});
 const next=structuredClone(game);next.activeHero='Lyra';delete next.deepQuiver1061;
 Q.preserveDeepQuiver(game,next);assert.deepEqual(next.deepQuiver1061,game.deepQuiver1061);
 Q.preserveDeepQuiver(game,next,{freshAttempt:true});assert.equal(Q.deepQuiverUsed(next,'Aldric'),false);
 const legacy=fixture();legacy.equipmentLoot33612={'eq104:round':4,other:true};
 const after=structuredClone(legacy);Q.preserveDeepQuiver(legacy,after);
 assert.equal(Q.deepQuiverUsed(after,'Aldric'),true);assert.deepEqual(after.equipmentLoot33612,{other:true});
 Q.preserveDeepQuiver(null,after,{freshAttempt:true});assert.equal(Q.deepQuiverUsed(after,'Aldric'),false);
});

test('Deep Quiver applies its Weapon Bonus before the normal Armor floor in both Basic and card Attacks',()=>{
 assert.equal(Q.deepQuiverDamage(5,1,5),6);
 assert.equal(Q.deepQuiverDamage(1,1,0),1);
 assert.equal(Q.deepQuiverDamage(1,1,1),2);
 assert.equal(Q.deepQuiverDamage(0,0,-1),0);
 assert.equal(Q.deepQuiverDamage(0,0,0),1);
 assert.equal(Q.deepQuiverDamage(2,1,7),null);
 const g=fixture(),piece={key:'1,0',id:'hostile-palisade'};
 const before=structuredClone(g);assert.equal(Q.preview(g,'Aldric',piece).breakdown.weapon,1);assert.deepEqual(g,before);
 assert.equal(Q.resolve(g,'Aldric',piece).breakdown.weapon,1);
 assert.equal(Q.resolve(g,'Aldric',piece).breakdown.weapon,0);
});

const overwatch={id:'H005-017',uid:'paid-overwatch',speed:'Reaction',category:'Attack',range:'Within 3 Connections'};
function overwatchBoard(){
 const game=fixture();game.partyHeroes=['Rowan'];game.activeHero='Rowan';
 game.heroRuntimeStates={Rowan:{x:0,y:0,hp:10,actions:2,hand:[overwatch],discard:[]}};
 game.equipped={Rowan:{Weapon:'EQ126',Accessory:['EQ104']}};
 for(let x=1;x<=4;x++)game.tiles[`${x},0`]={id:'L003',edges:{E:true,W:true},enemies:[]};
 return game;
}
function payOverwatch(game){const row=game.heroRuntimeStates.Rowan;row.actions--;row.discard.push(row.hand.shift())}

test('Deep Quiver recognizes the paid Overwatch UID and its printed range while ordinary Basic Attacks keep the equipped range',()=>{
 const game=overwatchBoard(),shot={tileKey:'3,0',basic:true,overwatchUid:overwatch.uid};
 assert.equal(Q.deepQuiverPlan(game,'Rowan',shot),null);
 payOverwatch(game);
 assert.deepEqual(Q.deepQuiverPlan(game,'Rowan',shot),{weaponId:'EQ126',cardId:'H005-017',cardUid:overwatch.uid});
 assert.equal(Q.deepQuiverPlan(game,'Rowan',{tileKey:'3,0',basic:true}),null);
 assert.equal(Q.deepQuiverPlan(game,'Rowan',{...shot,overwatchUid:'another-copy'}),null);
 const fletching=require('../public/owlbear-fletching-1061.js');
 game.inventory={Rowan:[{kind:'loot',id:'LT192',key:'loot:LT192',qty:1}]};
 assert.equal(fletching.prepare(game,'Rowan',{itemKey:'loot:LT192',weaponId:'EQ126'},{commandId:'bundle'}).cost,0);
 assert.equal(fletching.attack(game,'Rowan',{tileKey:'3,0',card:overwatch,allowOverwatch:true}),null);
 assert.equal(Q.deepQuiverPlan(game,'Rowan',{...shot,tileKey:'4,0'}),null);
 game.tiles['2,0'].edges.E=false;
 assert.equal(Q.deepQuiverPlan(game,'Rowan',shot),null);
});

test('An accepted same-Round Enemy job can preserve one actual Overwatch use from held to discard',()=>{
 const before=overwatchBoard(),after=structuredClone(before);
 payOverwatch(after);
 Q.recordDeepQuiverAttack(after,'Rowan',{eventId:'overwatch-event',weaponId:'EQ126',overwatchUid:overwatch.uid});
 const committed=structuredClone(after);Q.preserveDeepQuiver(before,committed,{phaseResult:true});
 assert.deepEqual(committed.deepQuiver1061,after.deepQuiver1061);
 const stale=structuredClone(after);Q.preserveDeepQuiver(before,stale);
 assert.equal(Q.deepQuiverUsed(stale,'Rowan'),false);
 const forged=structuredClone(before);forged.deepQuiver1061=after.deepQuiver1061;
 Q.preserveDeepQuiver(before,forged,{phaseResult:true});assert.equal(Q.deepQuiverUsed(forged,'Rowan'),false);
 const next=structuredClone(after);next.round++;Q.preserveDeepQuiver(before,next,{phaseResult:true});
 assert.equal(Q.deepQuiverUsed(next,'Rowan'),false);
});
