'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../public/status-rules-33627.js');
const R=require('../public/too-angry-to-fall-1061.js');
const card=(uid='physical-card')=>({uid,id:'H012-014',name:'Too Angry to Fall',speed:'Reaction',cost:1});
const fixture=()=>({round:3,phase:'World Phase',partyHeroes:['Garruk'],
 campaign:{instanceId32537:'the-party',activeEvent:'WE001',currentQuest:'Q003',day:1,questAttempt:1},
 heroRuntimeStates:{Garruk:{hp:3,actions:2,conditions:[],hand:[card()],discard:[]}}});
const unit=game=>S.body(game,'Garruk');
function strike(g,raw,choose,extra={}){
 const {damageType='Physical',sourceId='E001',lossId='hit-1',unavoidable=false}=extra;
 return S.heroDamage(g,'Garruk',raw,{damageType,unavoidable,
  beforeDefeat:R.decideAtLethalDamage(g,{sourceId,lossId,choose})});
}
test('Too Angry to Fall only sees lethal Health after Barrier, Protected, Arcane Shield, Grounded and automatic survival',()=>{
 const g=fixture();unit(g).conditions=['Barrier'];
 const unexpected=()=>assert.fail('Nonlethal damage offered the card');
 assert.equal(strike(g,4,unexpected),2);assert.deepEqual(unit(g).conditions,[]);
 assert.equal(unit(g).hp,1);assert.equal(unit(g).actions,2);assert.equal(R.priorUse(g),null);
 unit(g).hp=3;unit(g).conditions=['Arcane Shield','Protected'];g.equipped={Garruk:{Armor:'EQ090'}};
 assert.equal(strike(g,7,unexpected,{damageType:'Lightning'}),2);assert.deepEqual(unit(g).conditions,[]);
 unit(g).hp=3;unit(g).conditions=['Resolute'];
 assert.equal(strike(g,4,unexpected),2);assert.deepEqual(unit(g).conditions,[]);
 assert.deepEqual(unit(g).hand,[card()]);assert.equal(R.priorUse(g),null);
});
test('Too Angry to Fall keeps 1 Health and consumes the exact physical card and general Action once after real mitigation',()=>{
 const g=fixture();unit(g).conditions=['Barrier'];
 assert.equal(strike(g,6,offer=>{assert.equal(offer.damage,4);assert.equal(offer.before,3);return offer.cardUid}),2);
 assert.deepEqual([unit(g).hp,unit(g).actions,unit(g).hand,unit(g).discard],[1,1,[],[card()]]);
 assert.deepEqual(R.priorUse(g),{scope:R.scope(g),hero:'Garruk',cardId:'H012-014',cardUid:'physical-card',sourceId:'E001',lossId:'hit-1',before:3,damage:4,health:1,cost:1});
 const restored=JSON.parse(JSON.stringify(g));restored.round++;
 unit(restored).hand.push(unit(restored).discard.pop());
 assert.equal(strike(restored,1,()=>assert.fail('A second use was offered')),1);
 assert.equal(unit(restored).hp,0);assert.deepEqual(unit(restored).hand,[card()]);assert.equal(unit(restored).actions,1);
});
test('Decline, unavailable general Actions, Stunned, or unavoidable damage never spend the card or its Quest use',()=>{
 const choices=[
  {setup:()=>{},choose:()=>null},
  {setup:actor=>{actor.attackOnlyActions=actor.actions},choose:()=>assert.fail('Attack-only Actions allowed a Reaction')},
  {setup:actor=>{actor.conditions=['Stunned']},choose:()=>assert.fail('Stunned Hero was offered a Reaction')},
 ];
 for(const {setup,choose} of choices){
  const g=fixture();setup(unit(g));
  assert.equal(strike(g,3,choose),3);
  assert.deepEqual([unit(g).actions,unit(g).hand,unit(g).discard,R.priorUse(g)],[2,[card()],[],null]);
 }
 const g=fixture();assert.equal(strike(g,3,()=>assert.fail('Unavoidable damage offered a Reaction'),{unavoidable:true}),3);
 assert.equal(R.priorUse(g),null);
});
test('Compatibility snapshots preserve only the accepted quest-attempt receipt and cannot forge or clear it',()=>{
 const g=fixture();const fake=structuredClone(g);fake[R.field]={scope:R.scope(fake),cardUid:'forged'};
 fake.asc329={used:{'Q003:H012-014':true,'Q003:other':true}};
 R.preserve(g,fake);assert.equal(R.priorUse(fake),null);assert.equal(fake.asc329.used['Q003:other'],true);
 strike(g,3,offer=>offer.cardUid);
 const current=structuredClone(g);delete current[R.field];R.preserve(g,current);
 assert.deepEqual(R.priorUse(current),R.priorUse(g));
 const retry=structuredClone(g);retry.campaign.questAttempt++;
 R.preserve(g,retry,{freshAttempt:true});assert.equal(R.priorUse(retry),null);
 const legacy=fixture();legacy.asc329={used:{'Q003:H012-014':true}};
 const loaded=fixture();R.preserve(legacy,loaded);
 assert.deepEqual(R.priorUse(loaded),{scope:R.scope(loaded),legacy:true});
});

test('Deferred defeat preserves mitigation and queues post-damage consequences until its one exact settlement',()=>{
 const state=fixture(), garruk=S.body(state,'Garruk');
 garruk.hp=2;garruk.conditions=['Barrier'];
 let settle,offered,events=[];
 S.heroDamage(state,'Garruk',4,{deferDefeat:(loss,commit)=>{
  offered=loss;settle=commit;return true;
 }},damage=>{
  S.damage(garruk,damage);
  S.afterHeroDamage(garruk,()=>events.push(['first',garruk.hp]));
  S.afterHeroDamage({},()=>events.push(['other',garruk.hp]));
  S.afterHeroDamage(garruk,()=>events.push(['second',garruk.hp]));
 });
 assert.equal(garruk.hp,2);
 assert.equal(S.has(garruk,'Barrier'),false);
 assert.deepEqual(events,[['other',2]]);
 assert.equal(offered.damage,2);
 assert.equal(settle(R.decideAtLethalDamage(state,{sourceId:'E001',lossId:'job-hit',choose:({cardUid})=>cardUid})),1);
 assert.deepEqual(events,[['other',2],['first',1],['second',1]]);
 assert.equal(settle(()=>{throw Error('a duplicate cannot settle again')}),undefined);
 assert.equal(garruk.discard.filter(card=>card.id==='H012-014').length,1);
});
test('A nonlethal hit runs its consequences synchronously and cannot defer defeat',()=>{
 const state=fixture(),garruk=S.body(state,'Garruk');
 garruk.hp=1;garruk.conditions=['Protected'];
 let ran=false;
 S.heroDamage(state,'Garruk',1,{deferDefeat:()=>{throw Error('Protected removes the lethal loss')}},damage=>{
  S.damage(garruk,damage);
  S.afterHeroDamage(garruk,()=>{ran=true});
 });
 assert.equal(ran,true);
 assert.equal(garruk.hp,1);
});

test('Garruk cannot reserve an Action for his damage source and spend that same Action on a Reaction',()=>{
 const state=fixture();
 assert.equal(R.withActionReserved(state,2,()=>R.option(state)),null);
 assert.equal(R.withActionReserved(state,1,()=>R.option(state))?.id,'H012-014');
 assert.throws(()=>R.withActionReserved(state,2,()=>{throw Error('Cancelled')}),/Cancelled/);
 assert.equal(R.option(state)?.id,'H012-014');
 assert.equal(unit(state).actions,2);
});
