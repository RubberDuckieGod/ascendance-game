'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const test=require('node:test');
const vm=require('node:vm');

const html=fs.readFileSync(require.resolve('../public/index.html'),'utf8');
function source(from,to){
 const start=html.indexOf(from),end=html.indexOf(to,start+from.length);
 assert.ok(start>=0&&end>start,from);
 return html.slice(start,end);
}
function card(id,name,cost,traits,category='Attack'){
 return {id,uid:id,name,cost,traits,speed:'Action',category};
}
function game(hero,hand){
 const body={actions:3,hand:[...hand],discard:[]},g={round:1},resolved=[];
 let fail=false;
 const context=vm.createContext({g,log:()=>{},render:()=>{},runtimeHeroState:()=>body,controlledHero:()=>hero,
  heroHasEquipped:(h,id)=>h===hero&&id==='EQ067',playExtraCard(c){
   if(fail)return false;
   const original=body.hand.find(held=>held.uid===c.uid);
   assert.ok(original);
   // The Mordren resolver invokes the real cost builder again on the priced copy.
   const cost=context.extraCardActionCost32611(hero,c,body);
   resolved.push(cost);body.actions-=cost;
   body.hand=body.hand.filter(held=>held!==original);body.discard.push(original);
   return true;
  }});
 context.window=context;
 for(const code of [source('function apprenticeStaffEncounterKey32611','function playExtraCard(c)'),
  source('// ===== 3.26.12 LEGACY MANA EQUIPMENT','</script>'),
  source('// ===== 3.27.9 ACTION-COST AUTHORITY','</script>')])vm.runInContext(code,context);
 return {g,body,resolved,cancel:()=>{fail=true},confirm:()=>{fail=false},
  quote:c=>context.extraCardActionCost32611(hero,c,body),play:c=>context.playExtraCard(c)};
}

test('EQ067 action pricing follows the Arcane trait and uses only the first successful play per Round',()=>{
 const grasp=card('H014-017','Grasping Dead',1,'Necromancy; Spell','Utility');
 const grave=card('H014-004','Grave Burst',2,'Arcane; Necromancy; Spell');
 const touch=card('H014-003','Deathly Touch',1,'Arcane; Necromancy; Spell');
 const play=game('Mordren',[grasp,grave,touch]);
 assert.equal(play.quote(grasp),1);
 assert.equal(play.play(grasp),true);
 assert.equal(play.body.archmageStaffRound32612,undefined);
 assert.equal(play.quote(grave),1);
 play.cancel();assert.equal(play.play(grave),false);play.confirm();
 assert.equal(play.body.archmageStaffRound32612,undefined);
 assert.equal(play.play(grave),true);
 assert.equal(play.body.archmageStaffRound32612,1);
 assert.equal(play.quote(touch),1);
 assert.deepEqual(play.resolved,[1,1]);
 assert.deepEqual(play.body.discard,[grasp,grave]);
 play.g.round=2;
 assert.equal(play.quote(touch),0);
 assert.equal(play.play(touch),true);
 assert.deepEqual(play.resolved,[1,1,0]);
 assert.equal(play.body.actions,1);
 assert.equal(play.body.archmageStaffRound32612,2);
});

test('EQ067 action pricing includes an Arcane card without the Spell trait',()=>{
 const plague=card('H013-019','Plague of Curses',2,'Arcane; Curse; Signature','Signature');
 const gameState=game('Vex',[plague]);
 assert.equal(gameState.quote(plague),1);
 assert.equal(gameState.play(plague),true);
 assert.deepEqual(gameState.resolved,[1]);
 assert.equal(gameState.body.archmageStaffRound32612,1);
});
