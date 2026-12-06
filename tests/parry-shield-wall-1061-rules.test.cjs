'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Status=require('../public/status-rules-33627.js');
const Enemy=require('../public/enemy-behavior-v1074.js');

function fixture(){
 return {
  campaign:{instanceId32537:'parry-wall',currentQuest:'Q003',questAttempt:1},
  round:3,partyHeroes:['Aldric','Seraphine','Lyra'],hero:{x:0,y:0},hp:10,actions:2,
  seraphine:{x:0,y:0,hp:10,actions:2},lyra:{x:0,y:0,hp:8,actions:1},
  equipped:{Aldric:{Shield:'EQ078'},Seraphine:{Weapon:'EQ003'},Lyra:{}},
  inventory:{Aldric:[],Seraphine:[],Lyra:[]},
 };
}
const receipt=(g,h='Seraphine')=>Status.body(g,h).armorDefense1061?.rounds?.EQ003;
const melee={meleeAttack:true};
const ranged={rangedAttack:true};

test('EQ003 Parry reduces the first surviving positive melee Attack damage by 1 without an Action',()=>{
 const g=fixture(),unit=g.seraphine,logs=[];
 const loss=Status.heroDamage(g,'Seraphine',1,{...melee,log:msg=>logs.push(msg)},value=>Status.damage(unit,value));
 assert.equal(loss,0);assert.equal(unit.hp,10);assert.equal(receipt(g),3);assert.equal(unit.actions,2);
 assert.equal(Status.heroDamage(g,'Seraphine',3,melee),3);
 assert.equal(unit.hp,7);
 assert.deepEqual(logs,['Iron Longsword — Parry: reduced melee Attack damage by 1.']);
 g.round++;
 assert.equal(Status.heroDamage(g,'Seraphine',2,melee),1);
 assert.equal(receipt(g),4);
});

test('EQ003 preserves Parry on direct, ranged, zero, unavoidable or suppressed damage, and requires its actual usable Weapon slot',()=>{
 for(const [amount,options] of [[2,{}],[2,ranged],[0,melee],[2,{...melee,unavoidable:true}],[2,{...melee,armorSuppressed:true}]]){
  const g=fixture();
  assert.equal(Status.heroDamage(g,'Seraphine',amount,options),amount);
  assert.equal(receipt(g),undefined);
 }
 for(const stop of [
  g=>{delete g.equipped.Seraphine.Weapon;g.inventory.Seraphine.push({id:'EQ003',kind:'equipment',qty:1})},
  g=>{g.equipped.Seraphine.Offhand='EQ003';g.equipped.Seraphine.Weapon='EQ037'},
  g=>{g.seraphine.conditions=['Disarmed']},
 ]){
  const g=fixture();stop(g);
  assert.equal(Status.heroDamage(g,'Seraphine',3,melee),3);
  assert.equal(receipt(g),undefined);
 }
});

test('EQ003 survives a legacy save and authorized phase adoption, while stale state cannot erase or create its round receipt',()=>{
 const legacy=fixture();
 legacy.parryUsed_Seraphine=legacy.round;
 assert.equal(Status.heroDamage(legacy,'Seraphine',2,melee),2);
 const next=structuredClone(legacy);
 Status.preserveArmorDefense1061(legacy,next);
 assert.equal(next.parryUsed_Seraphine,undefined);
 assert.equal(receipt(next),3);
 assert.equal(Status.heroDamage(next,'Seraphine',2,melee),2);
 const baseline=fixture(),worker=structuredClone(baseline);
 Status.heroDamage(worker,'Seraphine',3,melee);
 assert.equal(receipt(worker),3);
 const forged=structuredClone(worker);
 Status.preserveArmorDefense1061(baseline,forged);
 assert.equal(receipt(forged),undefined);
 const unauthorized=structuredClone(baseline);
 unauthorized.equipped.Seraphine.Weapon='EQ001';
 const arbitrary=structuredClone(worker);
 Status.preserveArmorDefense1061(unauthorized,arbitrary,{phaseResult:true});
 assert.equal(receipt(arbitrary),undefined);
 worker.round=4;
 Status.preserveArmorDefense1061(baseline,worker,{phaseResult:true});
 assert.equal(receipt(worker),3);
 const stale=structuredClone(worker);
 delete stale.seraphine.armorDefense1061;
 Status.preserveArmorDefense1061(worker,stale);
 assert.equal(receipt(stale),3);
 const newQuest=structuredClone(worker);
 newQuest.campaign.currentQuest='Q004';
 Status.preserveArmorDefense1061(worker,newQuest,{freshAttempt:true});
 assert.equal(receipt(newQuest),undefined);
});

test('EQ078 gives one Armor to other living co-located Heroes only for an actual ranged Attack',()=>{
 const g=fixture();
 const moved=structuredClone(g);moved.hero.x=1;
 const dropped=structuredClone(g);delete dropped.equipped.Aldric.Shield;dropped.inventory.Aldric=[{id:'EQ078',kind:'equipment',qty:1}];
 const downed=structuredClone(g);downed.hp=0;
 const lost=structuredClone(g);lost.campaign.heroFates={Aldric:{status:'Lost'}};
 const multiple=structuredClone(g);multiple.equipped.Lyra.Shield='EQ078';
 const mixed={rangeText:'Melee / Ranged'};
 assert.equal(Status.shieldWallArmor1061(g,'Seraphine',{rangedAttack:Enemy.attackKind(mixed,0)==='ranged'}),0);
 assert.equal(Status.shieldWallArmor1061(g,'Seraphine',{rangedAttack:Enemy.attackKind(mixed,1)==='ranged'}),1);
 assert.equal(Status.shieldWallArmor1061(g,'Seraphine',{rangedAttack:Enemy.attackKind({rangeText:'Reach 1'},1)==='ranged'}),0);
 assert.equal(Status.shieldWallArmor1061(g,'Aldric',ranged),0);
 assert.equal(Status.shieldWallArmor1061(g,'Seraphine',{...ranged,armorSuppressed:true}),0);
 for(const noSource of [moved,dropped,downed,lost])assert.equal(Status.shieldWallArmor1061(noSource,'Seraphine',ranged),0);
 assert.equal(Status.shieldWallArmor1061(multiple,'Seraphine',ranged),1);
 assert.equal(Status.shieldWallArmor1061(multiple,'Aldric',ranged),1);
});
