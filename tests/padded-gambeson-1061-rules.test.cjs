'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../public/status-rules-33627.js');

const physical={damageType:'Physical'};
const physicalAttack={...physical,isAttack:true,meleeAttack:true};
const receipt=game=>game.armorDefense1061?.rounds?.EQ081;
function fixture(){
 return {hp:20,round:3,phase:'World Phase',partyHeroes:['Aldric','Lyra'],hero:{x:0,y:0},conditions:[],
  lyra:{hp:8,x:0,y:0,conditions:[]},equipped:{Aldric:{Armor:'EQ081',Shield:null,Weapon:null}},
  campaign:{instanceId32537:'gambeson',currentQuest:'Q003',questAttempt:'first'}};
}

test('Padded Gambeson uses only the first positive typed Physical damage of the round',()=>{
 const g=fixture();
 for(const damageType of [undefined,'Fire','Lightning','Nature','True']){
  assert.equal(S.heroDamage(g,'Aldric',1,{isAttack:true,damageType}),1);
  assert.equal(receipt(g),undefined);
 }
 assert.equal(S.heroDamage(g,'Aldric',0,physicalAttack),0);
 assert.equal(S.heroDamage(g,'Aldric',1,{...physical,unavoidable:true}),1);
 assert.equal(receipt(g),undefined);
 assert.equal(S.heroDamage(g,'Aldric',2,physicalAttack),1);
 assert.equal(receipt(g),3);
 assert.equal(S.heroDamage(g,'Aldric',2,physical),2);
 assert.equal(S.heroDamage(g,'Lyra',1,physical),1);
 g.round++;
 assert.equal(S.heroDamage(g,'Aldric',1,physical),0);
 assert.equal(receipt(g),4);
});

test('Layered Padding waits through personal prevention and respects the Wooden Buckler’s first Attack use',()=>{
 const g=fixture();
 g.conditions=[{name:'Barrier',remaining:2},'Protected'];
 assert.equal(S.heroDamage(g,'Aldric',3,physicalAttack),0);
 assert.equal(S.has(g,'Barrier'),false);
 assert.equal(S.has(g,'Protected'),false);
 assert.equal(receipt(g),undefined);
 g.equipped.Aldric.Shield='EQ077';
 assert.equal(S.heroDamage(g,'Aldric',1,physicalAttack),0);
 assert.deepEqual(g.armorDefense1061.rounds,{EQ077:3});
 assert.equal(S.heroDamage(g,'Aldric',1,physicalAttack),0);
 assert.deepEqual(g.armorDefense1061.rounds,{EQ077:3,EQ081:3});
 assert.equal(S.heroDamage(g,'Aldric',1,physicalAttack),1);
});

test('Layered Padding preserves its exact saved Round while stale state and other slots cannot create a use',()=>{
 const before=fixture(),worker=structuredClone(before);
 assert.equal(S.heroDamage(worker,'Aldric',1,physical),0);
 const compatibility=structuredClone(worker);
 S.preserveArmorDefense1061(before,compatibility);
 assert.equal(receipt(compatibility),undefined);
 S.preserveArmorDefense1061(before,worker,{phaseResult:true});
 assert.equal(receipt(worker),3);
 const stale=structuredClone(before);
 S.preserveArmorDefense1061(worker,stale);
 assert.equal(receipt(stale),3);
 assert.equal(S.heroDamage(stale,'Aldric',2,physical),2);
 const wrongSlot=fixture();
 wrongSlot.equipped.Aldric={Shield:'EQ081'};
 assert.equal(S.heroDamage(wrongSlot,'Aldric',1,physical),1);
 assert.equal(receipt(wrongSlot),undefined);
});

test('Enemy Attack metadata identifies ordinary Basic Attacks and preserves an explicit damage type',()=>{
 const W=require('../public/enemy-world-v1074.js'),g=fixture();
 const raider={...W.C.get('E001'),conditions:[]},stormray={...W.C.get('E101'),conditions:[]};
 g.tiles={'0,0':{enemies:[raider]},'1,0':{enemies:[]}};
 g.lyra.x=1;
 const ctx=W.context(g,raider),plan=W.A.actionPlan(ctx,W.B.chooseTarget(ctx));
 const attack=plan.attacks.find(row=>row.targetId==='Aldric');
 assert.equal(W.enemyAttackDamageType1061(raider,attack),'Physical');
 assert.equal(W.enemyAttackDamageType1061(raider,{...attack,damageType:'Fire'}),'Fire');
 assert.equal(W.enemyAttackDamageType1061(raider,{ability:'E001.AnUntypedAbility',label:'Physical Attack'}),undefined);
 assert.equal(W.enemyAttackDamageType1061(stormray,{ability:'E101.BasicAttack'}),'Lightning');
 const drake=W.C.get('E121');
 assert.equal(W.enemyAttackDamageType1061(drake,{ability:'E121.SolarBreath'}),undefined);
});

test('The authored Physical Bleeding tick spends Layered Padding before later damage in that round',()=>{
 const g=fixture(),types=[];
 g.conditions=['Bleeding','Poisoned','Burning'];
 S.setDamageInterceptor1074((unit,amount,options)=>{
  if(unit===g)types.push(options.damageType);
  return null;
 });
 try{
  const start=S.heroStart(g,'Aldric',{token:'gambeson-status-3'});
  const end=S.heroEnd(g,'Aldric',{token:'gambeson-status-3'});
  assert.deepEqual(start.events,[{status:'Bleeding',kind:'damage',amount:0},{status:'Poisoned',kind:'damage',amount:1}]);
  assert.deepEqual(end.events,[{status:'Burning',kind:'damage',amount:1}]);
  assert.deepEqual(types,['Physical','Poison','Fire']);
 }finally{S.setDamageInterceptor1074(null);}
 assert.equal(g.hp,18);
 assert.equal(receipt(g),3);
 assert.equal(S.heroDamage(g,'Aldric',1,physicalAttack),1);
 assert.equal(receipt(g),3);
});
