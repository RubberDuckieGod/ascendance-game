'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const rules=require('../public/mechanics-rules-33621.js');
const status=require('../public/status-rules-33627.js');
const item={id:'LT152',kind:'loot',key:'loot:LT152',qty:1};
const clean={Aldric:'Bleeding',Lyra:'Marked',Seraphine:'Slowed'};
function fixture(){
 const game={partyHeroes:['Aldric','Lyra','Seraphine','Rowan'],activeHero:'Aldric',phase:'Hero Phase',round:3,actions:2,
  hp:11,conditions:['Poisoned','Bleeding','Inspired'],hero:{x:0,y:0},
  lyra:{x:1,y:0,hp:5,actions:0,conditions:['Marked','Withered']},
  seraphine:{x:0,y:0,hp:0,actions:0,conditions:['Slowed']},
  heroRuntimeStates:{Rowan:{x:1,y:0,hp:0,actions:0,conditions:['Burning']}},
  campaign:{instanceId32537:'world-tree',currentQuest:'Q043',questAttempt:2,heroFates:{Seraphine:{status:'Downed'},Rowan:{status:'Lost'}}},
  tiles:{'0,0':{id:'L147',enemies:[],revealed:true},'1,0':{id:'L148',enemies:[],revealed:true}},
  inventory:{Aldric:[{...item}],Lyra:[],Seraphine:[],Rowan:[]},lootDiscard:[]};
 game.hp=status.maxHp(game,'Aldric')-1;
 return game;
}
const use=(game,cleanses=clean,h='Aldric')=>rules.action(game,h,'USE_WORLD_TREE_HEART_1061',{itemKey:item.key,cleanses,commandId:'heart-1'});

test('The carried Heart recovers Health across Locations and removes one chosen legal Condition per Hero',()=>{
 const game=fixture(),quote=rules.worldTreeHeartOptions(game,'Aldric',item.key);
 assert.deepEqual(quote.targets,[
  {hero:'Aldric',conditions:['Poisoned','Bleeding']},
  {hero:'Lyra',conditions:['Marked','Withered']},
  {hero:'Seraphine',conditions:['Slowed']},
 ]);
 const result=use(game);
 assert.equal(result.error,undefined);
 assert.deepEqual(result.healed,{Aldric:1,Lyra:1,Seraphine:3});
 assert.deepEqual(result.removed,clean);
 assert.deepEqual(game.conditions,['Poisoned','Inspired']);
 assert.deepEqual(game.lyra.conditions,['Withered']);
 assert.deepEqual(game.seraphine.conditions,[]);
 assert.equal(game.campaign.heroFates.Seraphine.status,'Active');
 assert.equal(game.heroRuntimeStates.Rowan.hp,0);
 assert.deepEqual(game.heroRuntimeStates.Rowan.conditions,['Burning']);
 assert.deepEqual(game.inventory.Aldric,[item]);
 assert.deepEqual(game.lootDiscard,[]);
 assert.equal(game.actions,2);
 assert.equal(game.seraphine.actions,0);
 assert.equal(rules.worldTreeHeartReceipt(game).commandId,'heart-1');
 const saved=structuredClone(game);
 assert.match(use(saved).error,/already been used/);
 assert.deepEqual(saved,game);
});

test('The Heart respects blocked recovery and specialized harmful Conditions while removing eligible others',()=>{
 const game=fixture();
 game.conditions=['Poisoned','Cursed','Inspired'];
 game.lyra.conditions=['Crippled','Frozen','Diseased','Infected','Marked'];
 game.lyra.noHealUntilRound=game.round;
 game.seraphine.conditions=['Slowed','Diseased'];
 const result=use(game,{Lyra:'Marked',Seraphine:'Slowed'});
 assert.equal(result.error,undefined);
 assert.deepEqual(result.healed,{Aldric:1,Lyra:0,Seraphine:2});
 assert.deepEqual(result.removed,{Lyra:'Marked',Seraphine:'Slowed'});
 assert.deepEqual(game.conditions,['Poisoned','Cursed','Inspired']);
 assert.deepEqual(game.lyra.conditions,['Crippled','Frozen','Diseased','Infected']);
 assert.deepEqual(game.seraphine.conditions,['Diseased']);
});

test('The Heart rejects partial or stale choices, nonowners, and interrupted or ineligible activation without committing',()=>{
 for(const [mutate,chosen] of [
  [()=>{},{Aldric:'Bleeding',Lyra:'Marked'}],
  [()=>{},{...clean,Aldric:'Inspired'}],
  [()=>{},{...clean,Rowan:'Burning'}],
  [g=>g.activeHero='Lyra',clean],
  [g=>g.phase='Enemy Phase',clean],
  [g=>g.campaign.downtime=true,clean],
  [g=>g.inventory.Aldric=[],clean],
  [g=>g.conditions.push('Stunned'),clean],
  [g=>g.lyra.conditions=['Burning'],clean],
 ]){
  const game=fixture();mutate(game);const prior=structuredClone(game);
  assert.ok(use(game,chosen).error);
  assert.deepEqual(game,prior);
 }
});

test('The Heart preserves canonical and older scenario uses and resets only for a fresh attempt',()=>{
 const game=fixture();
 assert.equal(use(game).error,undefined);
 const forged=fixture();
 rules.preserveWorldTreeHeart(forged,game);
 assert.equal(rules.worldTreeHeartUsed(game),false);
 assert.equal(use(forged).error,undefined);
 const copied=structuredClone(forged);delete copied.worldTreeHeartUse1061;
 rules.preserveWorldTreeHeart(forged,copied);
 assert.equal(rules.worldTreeHeartUsed(copied),true);
 assert.deepEqual(rules.worldTreeHeartReceipt(copied),rules.worldTreeHeartReceipt(forged));
 const legacy=fixture();
 legacy.relicUses321={'Q043:LT152':true,'Q043:LT144':true};
 const migrated=structuredClone(legacy);
 rules.preserveWorldTreeHeart(legacy,migrated);
 assert.equal(rules.worldTreeHeartUsed(migrated),true);
 assert.deepEqual(migrated.relicUses321,{'Q043:LT144':true});
 migrated.campaign.questAttempt++;
 rules.preserveWorldTreeHeart(legacy,migrated,{freshAttempt:true});
 assert.equal(rules.worldTreeHeartUsed(migrated),false);
});
