'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../public/status-rules-33627.js');

const melee={isAttack:true,meleeAttack:true};
const ranged={isAttack:true,rangedAttack:true};
const receipt=game=>game.armorDefense1061?.rounds?.EQ077;
function fixture(){
 return {hp:12,round:3,phase:'World Phase',partyHeroes:['Aldric','Lyra'],hero:{x:0,y:0},conditions:[],
  lyra:{hp:8,x:0,y:0,conditions:[]},equipped:{Aldric:{Shield:'EQ077',Armor:null,Weapon:null}},
  campaign:{instanceId32537:'buckler',currentQuest:'Q003',questAttempt:'first'}};
}

test('Wooden Buckler uses one positive Attack each round and ignores non-Attack damage',()=>{
 const g=fixture(),logs=[];
 assert.equal(S.heroDamage(g,'Aldric',2,{label:'Attack of falling debris'}),2);
 assert.equal(S.heroDamage(g,'Aldric',0,melee),0);
 assert.equal(receipt(g),undefined);
 assert.equal(S.heroDamage(g,'Aldric',4,{...melee,log:line=>logs.push(line)}),3);
 assert.equal(S.heroDamage(g,'Lyra',1,melee),1);
 assert.equal(S.heroDamage(g,'Aldric',1,ranged),1);
 assert.equal(receipt(g),3);
 assert.match(logs[0],/Wooden Buckler.*Quick Block/);
 g.round++;
 assert.equal(S.heroDamage(g,'Aldric',1,ranged),0);
 assert.equal(g.hp,6);
 assert.equal(receipt(g),4);
});

test('Quick Block waits for positive damage after Parry or Scale Mail and honors defensive suppression',()=>{
 const g=fixture();
 Object.assign(g.equipped.Aldric,{Weapon:'EQ003',Armor:'EQ087'});
 assert.equal(S.heroDamage(g,'Aldric',1,ranged),0);
 assert.equal(S.heroDamage(g,'Aldric',1,melee),0);
 assert.equal(S.heroDamage(g,'Aldric',1,{...melee,armorSuppressed:true}),1);
 assert.equal(S.heroDamage(g,'Aldric',1,{...ranged,unavoidable:true}),1);
 assert.equal(receipt(g),undefined);
 assert.deepEqual(g.armorDefense1061.rounds,{EQ003:3,EQ087:3});
 assert.equal(S.heroDamage(g,'Aldric',1,ranged),0);
 assert.deepEqual(g.armorDefense1061.rounds,{EQ003:3,EQ087:3,EQ077:3});
});

test('Quick Block survives save recovery and same-round legacy migration without trusting a patch',()=>{
 const original=fixture(),generated=structuredClone(original);
 assert.equal(S.heroDamage(generated,'Aldric',1,melee),0);
 const forged=structuredClone(generated);
 S.preserveArmorDefense1061(original,forged);
 assert.equal(receipt(forged),undefined);
 const committed=structuredClone(generated);
 S.preserveArmorDefense1061(original,committed,{phaseResult:true});
 assert.equal(receipt(committed),3);
 const stale=structuredClone(original);
 S.preserveArmorDefense1061(committed,stale);
 assert.equal(receipt(stale),3);
 assert.equal(S.heroDamage(stale,'Aldric',3,melee),3);
 const legacy=fixture();
 legacy.equipmentLoot33612={'eq077:round':3};
 legacy.equipped.Aldric.Weapon='EQ003';
 assert.equal(S.heroDamage(legacy,'Aldric',1,melee),0);
 assert.equal(S.heroDamage(legacy,'Aldric',3,ranged),3);
 const migrated=structuredClone(legacy);
 S.preserveArmorDefense1061(legacy,migrated);
 assert.deepEqual(migrated.armorDefense1061.rounds,{EQ003:3,EQ077:3});
});

test('Executioner’s Opening ignores Armor before the Buckler’s flat damage reduction',()=>{
 const W=require('../public/enemy-world-v1074.js'),g=fixture();
 const killer={...W.C.get('E047'),conditions:[]};
 g.tiles={'0,0':{enemies:[killer]},'1,0':{enemies:[]}};
 g.lyra.x=1;
 const target=W.normalHero(g,'Aldric'),mods=W.attackMods(g,killer,target,melee);
 assert.equal(mods.ignoreArmor,1);
 const armor=3+1;
 const rolledAttack=killer.attack+2;
 const incoming=Math.max(1,rolledAttack-Math.max(0,armor-mods.ignoreArmor));
 assert.equal(incoming,4);
 assert.equal(S.heroDamage(g,'Aldric',incoming,melee),3);
 assert.equal(receipt(g),3);
});
