'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const S=require('../public/status-rules-33627.js');

function fixture(){
 return {round:3,partyHeroes:['Aldric','Lyra'],hero:{x:0,y:0},hp:9,conditions:[],
  lyra:{hp:8,x:0,y:0,conditions:[]},campaign:{instanceId32537:'armor',currentQuest:'Q003'},
  equipped:{Aldric:{Armor:'EQ087'},Lyra:{Armor:null}}};
}

test('EQ087 Scale Mail reduces the first positive ranged Attack without spending on other damage',()=>{
 const g=fixture();
 assert.equal(S.heroDamage(g,'Aldric',1,{rangedAttack:true,unavoidable:true}),1);
 assert.equal(S.heroDamage(g,'Aldric',0,{rangedAttack:true}),0);
 assert.equal(S.heroDamage(g,'Aldric',1,{rangedAttack:true,armorSuppressed:true}),1);
 assert.equal(S.heroDamage(g,'Aldric',2,{damageType:'fire'}),2);
 assert.equal(S.heroDamage(g,'Aldric',1,{rangedAttack:false}),1);
 assert.equal(S.heroDamage(g,'Lyra',1,{rangedAttack:true}),1);
 assert.equal(g.armorDefense1061,undefined);
 assert.equal(S.heroDamage(g,'Aldric',2,{rangedAttack:true}),1);
 assert.equal(S.heroDamage(g,'Aldric',1,{rangedAttack:true}),1);
 assert.equal(g.hp,2);
 g.round++;
 assert.equal(S.heroDamage(g,'Aldric',1,{rangedAttack:true}),0);
});

test('EQ087 Scale Mail keeps its accepted round receipt through compatibility and a legacy save',()=>{
 const before=fixture(),worked=structuredClone(before);
 assert.equal(S.heroDamage(worked,'Aldric',1,{rangedAttack:true}),0);
 worked.round++;
 const unsaved=structuredClone(worked);
 S.preserveScaleMail1061(before,unsaved);
 assert.equal(unsaved.armorDefense1061,undefined);
 S.preserveScaleMail1061(before,worked,{phaseResult:true});
 assert.deepEqual(worked.armorDefense1061.rounds,{EQ087:3});
 const stale=structuredClone(before);stale.round=4;
 S.preserveScaleMail1061(worked,stale);
 assert.deepEqual(stale.armorDefense1061,worked.armorDefense1061);
 const forged=structuredClone(before);
 forged.armorDefense1061={...worked.armorDefense1061,rounds:{EQ087:4}};
 S.preserveScaleMail1061(before,forged,{phaseResult:true});
 assert.equal(forged.armorDefense1061,undefined);
 const legacy=fixture();legacy.equipmentLoot33612={'eq087:round':3,other:true};
 assert.equal(S.heroDamage(legacy,'Aldric',1,{rangedAttack:true}),1);
 const reset=structuredClone(legacy);reset.campaign.currentQuest='Q004';
 S.preserveScaleMail1061(legacy,reset,{freshAttempt:true});
 assert.equal(S.heroDamage(reset,'Aldric',1,{rangedAttack:true}),0);
 assert.equal(reset.equipmentLoot33612.other,true);
});
