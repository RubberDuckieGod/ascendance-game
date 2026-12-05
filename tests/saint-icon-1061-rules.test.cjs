'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const M=require('../public/mechanics-rules-33621.js');
const S=require('../public/status-rules-33627.js');
const E=require('../public/encounter-effects-v1070.js');
const itemKey='loot:LT144';
const statusRow={id:'SE007'};
function fixture(){return {round:2,phase:'Hero Phase',activeHero:'Aldric',partyHeroes:['Aldric','Lyra','Rowan'],hp:12,actions:2,hero:{x:1,y:0},
  lyra:{x:1,y:0,hp:7,actions:3,conditions:['Poisoned',statusRow,'Knocked Down','Blessed','Frightened','Inspired'],inspired:true,
   statusDurations33628:{Poisoned:{duration:'Until removed.'},KnockedDown:{duration:'Until removed.'},Blessed:{duration:'Until removed.'}}},
  heroRuntimeStates:{Rowan:{x:0,y:0,hp:9,actions:3,conditions:['Vulnerable']}},gold:91,
  tiles:{'0,0':{id:'L055',revealed:true,enemies:[]},'1,0':{id:'L059',name:'Roadside Shrine',terrain:'Meadow',traits:['Sacred'],revealed:true,enemies:[]}},
  inventory:{Aldric:[{id:'LT144',key:itemKey,kind:'loot',qty:'1'}],Lyra:[],Rowan:[]},lootDeck:[],lootDiscard:['LT001'],
  campaign:{currentQuest:'Q013',activeEvent:'WE005',instanceId32537:'relic-rules',day:2,questAttempt:1,questStatus:{Q013:'Available'}},
 };}
const use=(g,targetHero='Lyra',actor='Aldric')=>M.action(g,actor,'USE_SAINT_ICON_1061',{itemKey,targetHero,commandId:'icon-use'});

test('Saint’s Icon purges every authored negative Condition from one co-located Hero, including legacy status IDs, without spending the Relic or an Action',()=>{
 const g=fixture();const before=structuredClone(g);
 assert.deepEqual(M.saintIconOptions(g,'Aldric',itemKey).targets,[{hero:'Lyra',conditions:['Poisoned','Weakened','Knocked Down','Frightened']}]);
 assert.deepEqual(g,before);
 const effect=use(g);assert.equal(effect.cost,0);assert.deepEqual(effect.removed,['Poisoned','Weakened','Knocked Down','Frightened']);
 assert.deepEqual(g.lyra.conditions,['Blessed','Inspired']);assert.deepEqual(g.heroRuntimeStates.Rowan.conditions,['Vulnerable']);
 assert.equal(g.lyra.statusDurations33628.Poisoned,undefined);assert.ok(g.lyra.statusDurations33628.Blessed);
 assert.equal(g.lyra.inspired,true);assert.equal(g.lyra.hp,7);assert.equal(g.lyra.actions,3);assert.equal(g.actions,2);
 for(const field of ['inventory','gold','lootDeck','lootDiscard'])assert.deepEqual(g[field],before[field]);
 assert.equal(M.saintIconReceipt(g).commandId,'icon-use');assert.match(use(g).error,/already been used/);
});

test('Saint’s Icon rejects a false owner, blocked activation, empty recipient, offsite or fallen target without spending the Scenario use',()=>{
 for(const [mutate,actor,target] of [
  [g=>g.inventory.Aldric=[],'Aldric','Lyra'],[g=>g.activeHero='Lyra','Aldric','Lyra'],[g=>g.lyra.hp=0,'Aldric','Lyra'],
  [g=>{},'Aldric','Rowan'],[g=>g.lyra.conditions=['Blessed'],'Aldric','Lyra'],[g=>g.conditions=['Knocked Down'],'Aldric','Lyra'],
  [g=>g.phase='World Phase','Aldric','Lyra'],[g=>g.campaign.downtime=true,'Aldric','Lyra'],
 ]){
  const g=fixture();mutate(g);const before=structuredClone(g);assert.ok(use(g,target,actor).error);assert.deepEqual(g,before);
 }
});

test('Saint’s Icon’s finite use follows the Scenario through day advance and transfer, and migrates only exact legacy evidence',()=>{
 const g=fixture();use(g);const first=M.saintIconReceipt(g);
 const later=structuredClone(g);later.campaign.day++;later.campaign.afterQuestExplore32920={active:true,quest:'Q013'};
 later.inventory={Aldric:[],Lyra:g.inventory.Aldric,Rowan:[]};later.activeHero='Lyra';later.conditions=['Poisoned'];delete later.saintIconUse1061;
 M.preserveSaintIcon(g,later);assert.deepEqual(M.saintIconReceipt(later),first);
 assert.match(use(later,'Aldric','Lyra').error,/already been used/);
 const stale=structuredClone(later);delete stale.campaign.questAttempt;stale.campaign.instanceId32537='legacy-missing';
 M.preserveSaintIcon(later,stale);assert.equal(M.saintIconReceipt(stale).commandId,first.commandId);
 const retry=structuredClone(later);M.preserveSaintIcon(later,retry,{freshAttempt:true});assert.equal(M.saintIconUsed(retry),false);
 const next=structuredClone(later);next.campaign.currentQuest='Q014';M.preserveSaintIcon(later,next,{freshAttempt:true});
 assert.equal(M.saintIconUsed(next),false);assert.equal(use(next,'Aldric','Lyra').cost,0);
 const old=fixture();old.campaign.afterQuestExplore32920={active:true,quest:'Q013'};old.relicQuest3304={saintUsed:{'WE005|Q013|1|':true}};
 const upgrade=structuredClone(old);M.preserveSaintIcon(old,upgrade);assert.equal(M.saintIconUsed(upgrade),true);
 const seed=structuredClone(upgrade);M.preserveSaintIcon(null,seed,{freshAttempt:true});assert.equal(M.saintIconUsed(seed),false);
 assert.equal(E.LOOT.LT144.rarity,'Legendary');assert.deepEqual(E.LOOT.LT144.tags,['Sacred','Pilgrim Shrine']);
 assert.equal(E.LOOT.LT144.stack,1);
});
