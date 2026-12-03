'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const whetstone=require('../public/whetstone-rules-1061.js');
const mechanics=require('../public/mechanics-rules-33621.js');
const firstVisit=require('../public/first-visit-rules-v1061.js');
const objectAttack=require('../public/enemy-hero-attack-v1074.js');

function fixture(){
 return {
  round:3,phase:'Hero Phase',activeHero:'Aldric',partyHeroes:['Aldric','Lyra'],
  campaign:{currentQuest:'Q003',questStatus:{Q003:'Available'},instanceId32537:'whetstone-test'},
  hero:{x:0,y:0},hp:7,actions:2,conditions:[],heroHand:[],heroDeck:[],heroDiscard:[],
  lyra:{x:0,y:0,hp:8,actions:2,conditions:[]},
  statusActivation33627:{start:'Aldric-turn-one'},
  equipped:{Aldric:{Weapon:'EQ046'},Lyra:{Weapon:'EQ001'}},
  inventory:{Aldric:[{key:'loot:LT028',id:'LT028',kind:'loot',qty:'2'}],Lyra:[]},
  tiles:{'0,0':{id:'L010',name:'Old Watchfire',edges:{E:true},enemies:[]}},lootDiscard:[]
 };
}
const key='loot:LT028';
const spend=(g,args={})=>mechanics.action(g,'Aldric','USE_WHETSTONE_1061',{itemKey:key,weaponId:'EQ046',...args});
const value=(g,options={},hero='Aldric')=>whetstone.bonus(g,hero,{weaponId:'EQ046',...options});

test('Whetstone requires its exact equipped Weapon and discards one accepted use',()=>{
 const g=fixture();
 g.equipped.Aldric.Weapon=null;
 const unarmed=structuredClone(g);
 assert.ok(spend(g).error);
 assert.deepEqual(g,unarmed);
 g.equipped.Aldric.Weapon='EQ046';
 const ready=structuredClone(g);
 for(const args of [{itemKey:'missing'},{weaponId:'EQ001'},{turnHero:'Lyra'}])assert.ok(spend(g,args).error);
 assert.deepEqual(g,ready);
 assert.equal(spend(g).cost,1);
 assert.equal(g.actions,1);
 assert.equal(g.inventory.Aldric[0].qty,1);
 assert.deepEqual(g.lootDiscard,['LT028']);
 const sharpened=structuredClone(g);
 assert.ok(spend(g).error);
 assert.equal(value(g,{},'Lyra'),0);
 assert.equal(value(g,{weaponId:null,consume:true}),0);
 assert.equal(value(g,{weaponId:'EQ001',consume:true}),0);
 assert.equal(value(g),1);
 assert.deepEqual(g,sharpened);
 assert.equal(value(g,{consume:true}),1);
 assert.equal(value(g,{consume:true}),0);
});

test('Whetstone stays with its physical Weapon and expires before a new same-round turn',()=>{
 const g=fixture();
 g.equippedInstances1061={Aldric:{Weapon:{id:'EQ046',instanceId:'first-bow'}}};
 g.freeConsumable32526=true;
 g.whetstoneBonus=3;
 assert.equal(spend(g).cost,0);
 assert.equal(g.freeConsumable32526,false);
 assert.equal(g.actions,2);
 const restored=JSON.parse(JSON.stringify(g));
 assert.equal(value(restored),1);
 restored.equippedInstances1061.Aldric.Weapon.instanceId='second-bow';
 assert.equal(value(restored,{consume:true}),0);
 const incoming=structuredClone(restored);
 whetstone.preserve(g,incoming);
 assert.equal(incoming[whetstone.field],undefined);
 assert.equal(incoming.whetstoneBonus,3);
 g.statusActivation33627.end='Aldric-turn-one';
 assert.equal(value(g),0);
 g.statusActivation33627.start='Aldric-turn-two';
 assert.equal(value(g),0);
 assert.equal(g.round,3);
 assert.equal(whetstone.expire(g,'Aldric'),true);
 assert.equal(g.whetstoneBonus,3);
});

test('First Visit Whetstone shares the exact Weapon bonus and preserves the Action waiver',()=>{
 const g=fixture();
 g.actions=0;
 g.freeConsumable32526=true;
 const step=(action,extra)=>firstVisit.execute(g,'Aldric',{feature:'L010',action,...extra},{turnHero:'Aldric',requireActive:true});
 assert.equal(firstVisit.entry(g,'0,0','Aldric'),true);
 const options=step('choose',{option:0,target:'Aldric'}).pending.options;
 const index=options.findIndex(label=>label.includes('Sharpen Longbow'));
 assert.ok(index>=0);
 assert.equal(step('pick',{indices:[index]}).resolved,true);
 assert.equal(g.actions,0);
 assert.equal(g.freeConsumable32526,true);
 assert.deepEqual(g.lootDiscard,['LT028']);
 assert.equal(value(g,{consume:true}),1);
 assert.equal(value(g,{consume:true}),0);
});

test('Whetstone survives a paused room turn and ignores forged snapshot grants',()=>{
 const canonical=fixture();
 delete canonical.statusActivation33627;
 canonical.roomAuthority3300={version:'3.36.21',round:3,turnHero:'Aldric',started:{Aldric:true},startSeqByHero:{Aldric:1}};
 assert.equal(spend(canonical).cost,1);
 canonical.roomAuthority3300.turnHero=null;
 assert.equal(value(canonical),0);
 const incoming=structuredClone(canonical);
 incoming[whetstone.field]={Aldric:{weaponId:'EQ001'},Lyra:{weaponId:'EQ001'}};
 whetstone.preserve(canonical,incoming);
 assert.deepEqual(incoming[whetstone.field],canonical[whetstone.field]);
 incoming.roomAuthority3300.turnHero='Aldric';
 assert.equal(value(incoming),1);
 incoming.roomAuthority3300.startSeqByHero.Aldric++;
 assert.equal(value(incoming,{consume:true}),0);
});

test('Whetstone object attack preview preserves its bonus until the committed weapon attack',()=>{
 const g=fixture(),target={key:'0,0'};
 g.whetstoneBonus=3;
 const base=objectAttack.preview(g,'Aldric',target).attackValue;
 assert.equal(spend(g).cost,1);
 const before=structuredClone(g);
 assert.equal(objectAttack.preview(g,'Aldric',target).attackValue,base+1);
 assert.deepEqual(g,before);
 assert.equal(objectAttack.resolve(g,'Aldric',target).attackValue,base+1);
 assert.equal(value(g),0);
 assert.equal(objectAttack.resolve(g,'Aldric',target).attackValue,base-3);
});
