'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),R=require('../public/status-rules-33627.js');
test('Protected reduces precisely the next positive damage and expires',()=>{
 const b={hp:8,conditions:['Protected']};assert.equal(R.damage(b,0),0);assert.equal(R.has(b,'Protected'),true);assert.equal(R.damage(b,3),2);assert.equal(b.hp,6);assert.equal(R.has(b,'Protected'),false);assert.equal(R.damage(b,3),3);
});
test('Barrier depletes two damage across hits, retaining its remainder in serialized Condition state',()=>{
 const b={hp:8,conditions:['Barrier']};assert.equal(R.damage(b,1),0);assert.deepEqual(b.conditions,[{name:'Barrier',remaining:1}]);const saved=JSON.parse(JSON.stringify(b));assert.equal(R.damage(saved,3),2);assert.equal(saved.hp,6);assert.equal(R.has(saved,'Barrier'),false);assert.equal(R.damage(saved,1),1);
});
test('Resolute prevents the first actual defeat, including fatal status damage, and never revives the already defeated',()=>{
 const b={hp:2,conditions:['Resolute']};assert.equal(R.damage(b,1),1);assert.equal(R.has(b,'Resolute'),true);assert.equal(R.damage(b,4),0);assert.equal(b.hp,1);assert.equal(R.has(b,'Resolute'),false);assert.equal(R.damage(b,2),1);assert.equal(b.hp,0);
 const c={hp:1,conditions:['Resolute','Poisoned']};R.start(c,{token:'one'});assert.equal(c.hp,1);assert.equal(R.has(c,'Resolute'),false);
 const dead={hp:0,conditions:['Resolute']};assert.equal(R.damage(dead,3),0);assert.equal(dead.hp,0);
});
test('typed elemental protections and Electrified follow their printed triggers',()=>{
 const b={hp:10,conditions:['Fireproof','Arcane Shield']};assert.equal(R.damage(b,1,{damageType:'Fire'}),0);assert.equal(R.has(b,'Arcane Shield'),true);assert.equal(R.damage(b,4,{damageType:'Cold'}),2);assert.equal(R.has(b,'Arcane Shield'),false);
 const e={hp:6,conditions:['Electrified']};assert.equal(R.damage(e,1,{damageType:'Physical'}),1);assert.equal(R.has(e,'Electrified'),true);assert.equal(R.damage(e,1,{damageType:'Lightning'}),2);assert.equal(R.has(e,'Electrified'),false);
 const fire={hp:6,conditions:['Burning','Fireproof']};R.end(fire,{token:'one'});assert.equal(fire.hp,6);assert.equal(R.has(fire,'Burning'),true);
});


test('Knight’s Plate reduces one allied damage event per round after prevention and persists the exact use',()=>{
 const game={partyHeroes:['Aldric','Lyra'],hero:{x:0,y:0},hp:18,conditions:['Barrier'],round:4,
  lyra:{x:0,y:0,hp:8,conditions:[]},equipped:{Lyra:{Armor:'EQ092'}},campaign:{instanceId32537:'protector',currentQuest:'Q003'}};
 const options={game,hero:'Aldric'};
 assert.equal(R.damage(game,2,options),0);
 assert.equal(R.armorDefenseReady1061(game,'Lyra','EQ092'),true);
 assert.equal(R.damage(game,3,options),2);
 assert.equal(game.hp,16);
 assert.equal(game.lyra.armorDefense1061.rounds.EQ092,4);
 assert.equal(R.damage(game,2,options),2);
 const saved=structuredClone(game);
 R.preserveArmorDefense1061(game,saved);
 assert.equal(R.damage(saved,2,{game:saved,hero:'Aldric'}),2);
 saved.round++;
 assert.equal(R.damage(saved,2,{game:saved,hero:'Aldric',unavoidable:true}),2);
 assert.equal(R.armorDefenseReady1061(saved,'Lyra','EQ092'),true);
 saved.lyra.x=1;
 assert.equal(R.damage(saved,2,{game:saved,hero:'Aldric'}),2);
 saved.lyra.x=0;
 assert.equal(R.damage(saved.lyra,2,{game:saved,hero:'Lyra'}),2);
 assert.equal(R.directHeroDamage1061(saved,'Aldric',2),1);
 assert.equal(saved.lyra.armorDefense1061.rounds.EQ092,5);
});

test('EQ135 guards the first positive Magical or elemental damage and shares its existing Round use',()=>{
 const hero='Veyra',logs=[];
 const makeBody=()=>({hp:24,maxHp:24,x:0,y:0,conditions:[]});
 const game={partyHeroes:[hero,'Mordren'],equipped:{Veyra:{Armor:'EQ135'},Mordren:{Armor:'EQ135'}},
  heroRuntimeStates:{Veyra:makeBody(),Mordren:makeBody()},round:3,
  campaign:{instanceId32537:'fire-bomb-spellguard',currentQuest:'Q003',questAttempt:'one'}};
 const effect={sourceId:'E014',ability:'E014.FireBomb'};
 const options={damageType:'Fire',enemyEffect1061:effect,log:line=>logs.push(line)};
 const hit=(state,amount=2,extra={})=>R.heroDamage(state,hero,amount,{...options,...extra});
 assert.equal(hit(game,2,{damageType:undefined}),2);
 assert.equal(hit(game,2,{damageType:'Physical'}),2);
 assert.equal(hit(game,0),0);
 assert.equal(hit(game,2,{unavoidable:true}),2);
 assert.equal(hit(game,2,{preventDamage:false}),2);
 const unit=game.heroRuntimeStates.Veyra;
 unit.conditions=['Fireproof'];
 assert.equal(hit(game,1),0);
 assert.equal(R.magicalArmorUsed1061(game,hero,'EQ135'),false);
 assert.equal(hit(game,3),1,'Fireproof and Spellguard each prevent one');
 assert.equal(hit(game,3,{damageType:'Arcane'}),3,'another qualifying damage type shares the same use');
 assert.equal(R.heroDamage(game,'Mordren',2,{...options,damageType:'Lightning'}),1);
 assert.deepEqual(logs,Array(2).fill("Initiate's Robes — Spellguard: damage reduced by 1."));
 const saved=structuredClone(game);
 delete saved.heroRuntimeStates.Veyra.armorDefense1061;
 R.preserveArmorDefense1061(game,saved);
 assert.equal(R.magicalArmorUsed1061(saved,hero,'EQ135'),true);
 assert.equal(hit(saved,3),2);
 saved.round++;
 saved.heroRuntimeStates.Veyra.equipmentLoot33612={'eq135:round':saved.round};
 assert.equal(hit(saved,3),2,'typed damage recognizes the old same-Round guard');
 saved.round++;
 assert.equal(R.magicalArmorUsed1061(saved,hero,'EQ135'),false);
 assert.equal(hit(saved,3,{damageType:'Cold'}),2);
 saved.round++;
 assert.equal(hit(saved,1,{damageType:'Magical',enemyEffect1061:undefined}),0);
 assert.equal(R.magicalArmorUsed1061(saved,hero,'EQ135'),true);
});

test('EQ096 reduces the first eligible damage by two and keeps its spent use after reload',()=>{
 const hero='Veyra';
 const game={partyHeroes:[hero],equipped:{Veyra:{Armor:'EQ096'}},round:3,
  heroRuntimeStates:{Veyra:{hp:20,maxHp:20,x:0,y:0,conditions:[]}}};
 const hit=(state,damageType,amount=3,extra={})=>R.heroDamage(state,hero,amount,{damageType,...extra});
 assert.equal(hit(game,'Physical'),3);
 assert.equal(hit(game,'Fire',2,{unavoidable:true}),2);
 assert.equal(R.magicalArmorUsed1061(game,hero,'EQ096'),false);
 const spirit={enemyEffect1061:{sourceId:'E031',ability:'E031.NaturesWrath'}};
 assert.equal(hit(game,'Nature',3,spirit),1);
 assert.equal(R.magicalArmorUsed1061(game,hero,'EQ096'),true);
 const saved=structuredClone(game);
 delete saved.heroRuntimeStates.Veyra.armorDefense1061;
 R.preserveArmorDefense1061(game,saved);
 assert.equal(hit(saved,'Arcane',2),2);
 saved.round++;
 assert.equal(hit(saved,'Lightning',1),0);
 assert.equal(R.magicalArmorUsed1061(saved,hero,'EQ096'),true);
});
