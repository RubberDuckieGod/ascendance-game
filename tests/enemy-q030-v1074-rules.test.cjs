'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js'),C=W.C;
function fixture({prior=0,core=false,legacy=false}={}){
 const row=C.get('E060'),en={...structuredClone(row),enemyId:'E060',enemyUid1074:'dorga',hp:15,max:row.hp,conditions:[]};
 const g={round:3,phase:'Hero Phase',activeHero:'Lyra',partyHeroes:['Lyra','Aldric'],hero:{x:0,y:0},hp:20,maxHp:20,actions:3,conditions:[],lyra:{x:0,y:0,hp:20,maxHp:20,actions:3,conditions:[]},inventory:{Lyra:[],Aldric:[]},partyQuestItems:core?['LT168']:[],campaign:{currentQuest:'Q030',instanceId32537:'q030-source',c34Quest:{id:'Q030',resolved:false,counters:{},flags:{},objectives:Object.fromEntries([0,1,2].map(i=>['L109#'+i,{loc:'L109',hp:i<prior?0:1,max:2}]))}},tiles:{'0,0':{id:'L109',name:'Chain Relay',edges:{E:1,W:1,N:1},enemies:[en]},'1,0':{id:'L108',name:'East',edges:{W:1},enemies:[]},'-1,0':{id:'L107',name:'West',edges:{E:1},enemies:[]},'0,-1':{id:'L106',name:'One-sided closed route',edges:{S:0},enemies:[]}}};
 if(!legacy)W.state(g).q030={destroyed:Array.from({length:prior},(_,i)=>'L109#'+i),swings:Object.fromEntries(Array.from({length:prior},(_,i)=>[i+1,{status:'resolved'}])),coreUsed:false,historyOrigin:'explicit-fixture-history'};
 return {g,en};
}
function choose(g,hero,id){const e=W.q030Pending(g).find(e=>e.type==='choice'&&e.targetId===hero);assert.ok(e,'source-owned choice must exist');const out=W.q030ResolveChoice(g,e,id);assert.equal(out.error,undefined);return out}
test('Quests!J31 charges exactly one general Action and damages the chosen live Lock atomically',()=>{
 const {g}=fixture();g.campaign.c34Quest.objectives['L109#0'].hp=2;const out=W.q030DamageLock(g,'Lyra',{lockId:'L109#0'});assert.equal(out.damage,1);assert.equal(out.destroyed,false);assert.equal(g.lyra.actions,2);assert.equal(g.campaign.c34Quest.objectives['L109#0'].hp,1);assert.equal(W.q030Pending(g).length,0);
 for(const mutate of [g=>{g.lyra.x=1},g=>{g.lyra.actions=1;g.lyra.attackOnlyActions=1},g=>{g.lyra.conditions=['Stunned']}]){const fresh=fixture().g;mutate(fresh);const before=structuredClone(fresh);assert.ok(W.q030DamageLock(fresh,'Lyra').error);assert.deepEqual(fresh,before)}
});
test('first destroyed Lock gives each eligible Hero its own reciprocal legal forced destination with entry effects once',()=>{
 const {g}=fixture();W.apply(g,{type:'movePenalty',targetId:'Lyra',sourceId:'E020',sourceUid:'wolf',ability:'E020.HamstringBite',amount:1,nextMoveOnly:true});W.apply(g,{type:'piece',kind:'BurningTrail',id:'trail',key:'1,0',entryDamage:1,consumeOnEntry:true,sourceId:'E061',sourceUid:'golem',ability:'E061.BurningTrail'});
 assert.equal(W.q030DamageLock(g,'Lyra').relaySwingOrdinal,1);const choices=W.q030Pending(g);assert.equal(choices.length,2);for(const e of choices)assert.deepEqual(e.options.map(o=>o.id).sort(),['-1,0','1,0']);
 choose(g,'Lyra','1,0');choose(g,'Aldric','-1,0');assert.equal(g.lyra.x,1);assert.equal(g.hero.x,-1);assert.equal(g.lyra.hp,19);assert.equal(g.lyra.actions,2);assert.equal(g.actions,3);assert.equal(W.heroEffects(g,'Lyra','movePenalty').length,1);assert.equal(W.q030Pending(g).length,0);assert.equal(W.state(g).pieces.length,0);
});
test('second destroyed Lock spawns one printed E059 at L109 and cannot replay',()=>{
 const {g}=fixture({prior:1}),out=W.q030DamageLock(g,'Lyra',{lockId:'L109#1'});assert.equal(out.relaySwingOrdinal,2);assert.equal(W.all(g).filter(q=>W.enemyId(q.en)==='E059'&&q.key==='0,0').length,1);const shield=W.all(g).find(q=>W.enemyId(q.en)==='E059').en;assert.equal(shield.hp,C.get('E059').hp);assert.equal(shield.noXp1074,false);
 const before=structuredClone(g);assert.ok(W.q030DamageLock(g,'Lyra',{lockId:'L109#1'}).error);assert.deepEqual(g,before);assert.equal(W.apply(g,{type:'quest',sourceId:'Q030',sourceUid:'Q030:Lock:L109#1',event:'q030ResolveSwing',ordinal:2}),false);
});
test('third destroyed Lock releases the exact 14-Health floor and queues one durable real activation',()=>{
 const {g,en}=fixture({prior:2});assert.equal(W.damageEnemy(g,en,6,{isAttack:true,attackerId:'Lyra'}).damage,1);assert.equal(en.hp,14);assert.equal(W.q030DamageLock(g,'Lyra').relaySwingOrdinal,3);const pending=W.q030Pending(g);assert.equal(pending.length,1);assert.equal(pending[0].type,'immediateActivation');assert.equal(pending[0].targetUid,'dorga');assert.equal(W.damageEnemy(g,en,4,{isAttack:true,attackerId:'Lyra'}).damage,4);assert.equal(en.hp,10);assert.deepEqual(W.q030Pending(structuredClone(g)),pending);
});
test('LT168 cancels one entire swing, preserves the Core, and leaves later consequences active',()=>{
 const {g}=fixture({core:true});W.q030DamageLock(g,'Lyra');choose(g,'Lyra','cancel');assert.equal(W.state(g).q030.coreUsed,true);assert.equal(g.lyra.x,0);assert.equal(g.hero.x,0);assert.deepEqual(g.partyQuestItems,['LT168']);assert.equal(W.q030Pending(g).length,0);
 W.q030DamageLock(g,'Lyra');assert.equal(W.q030Pending(g).length,0);assert.equal(W.all(g).filter(q=>W.enemyId(q.en)==='E059').length,1);assert.equal(g.lyra.actions,1);
});
test('declining LT168 saves its use, and its later cancellation prevents the third immediate activation',()=>{
 const {g}=fixture({prior:1,core:true});W.q030DamageLock(g,'Lyra');choose(g,'Lyra','resolve');assert.equal(W.state(g).q030.coreUsed,false);assert.equal(W.all(g).filter(q=>W.enemyId(q.en)==='E059').length,1);W.q030DamageLock(g,'Lyra');choose(g,'Lyra','cancel');assert.equal(W.state(g).q030.coreUsed,true);assert.equal(W.q030Pending(g).length,0);assert.deepEqual(g.partyQuestItems,['LT168']);
});
test('legacy zero-Health progress is explicitly unverified and never replays historical swings',()=>{
 const {g}=fixture({prior:2,legacy:true});W.q030DamageLock(g,'Lyra');assert.equal(W.state(g).q030.historyOrigin,'migrated-unverified-zero-hp');assert.deepEqual(W.state(g).q030.migratedCompleted,['L109#0','L109#1']);assert.equal(W.all(g).filter(q=>W.enemyId(q.en)==='E059').length,0);assert.equal(W.q030Pending(g).filter(e=>e.type==='choice').length,0);assert.equal(W.q030Pending(g)[0].ordinal,3);
 const stale=structuredClone(g);stale.campaign.c34Quest.objectives['L109#2'].hp=2;stale.enemyRules1074.q030.coreUsed=true;W.preserve(g,stale);assert.equal(stale.campaign.c34Quest.objectives['L109#2'].hp,0);assert.equal(stale.enemyRules1074.q030.coreUsed,false);
});
test('a removed-before-play Lock and absent solo-scaled Lock do not count as destroyed',()=>{
 const {g}=fixture({legacy:true});delete g.campaign.c34Quest.objectives['L109#2'];Object.assign(g.campaign.c34Quest.objectives['L109#0'],{hp:0,removedBeforePlay:true});assert.equal(W.q030DamageLock(g,'Lyra').relaySwingOrdinal,1);assert.deepEqual(W.state(g).q030.destroyed,['L109#1']);
});
test('fresh Q030 setup applies the automatic solo count and LT169 removal without counting destruction',()=>{
 for(const [size,key,locks]of [[1,false,2],[1,true,1],[2,false,3],[2,true,2],[4,true,2]]){const {g}=fixture();g.partyHeroes=size===1?['Lyra']:size===4?['Lyra','Aldric','Mira','Elara']:['Lyra','Aldric'];g.heroRuntimeStates={Mira:{hp:8,x:0,y:0},Elara:{hp:8,x:0,y:0}};for(const o of Object.values(g.campaign.c34Quest.objectives))o.hp=2;g.partyQuestItems=key?['LT169']:[];const out=W.q030Setup(g,{fresh:true,finalize:true});assert.equal(out.locks,locks);assert.equal(Object.keys(g.campaign.c34Quest.objectives).length,locks);assert.ok(Object.values(g.campaign.c34Quest.objectives).every(o=>o.hp===2));assert.deepEqual(W.state(g).q030.destroyed,[]);assert.equal(W.state(g).q030.setup.finalized,true);assert.deepEqual(g.partyQuestItems,key?['LT169']:[]);assert.equal(W.q030Pending(g).length,0)}
});
test('only an explicit fresh setup can finalize a draft roster; played and legacy boards stay unchanged',()=>{
 const {g}=fixture();for(const o of Object.values(g.campaign.c34Quest.objectives))o.hp=2;g.partyHeroes=['Lyra'];assert.equal(W.q030Setup(g,{fresh:true}).locks,2);g.partyHeroes=['Lyra','Aldric'];assert.equal(W.q030Setup(g,{fresh:true,finalize:true}).locks,3);g.partyHeroes=['Lyra'];assert.equal(W.q030Setup(g,{fresh:true,finalize:true}).applied,false);assert.equal(Object.keys(g.campaign.c34Quest.objectives).length,3);
 for(const fresh of [false,true]){const prior=fixture({prior:2,legacy:true}).g,before=structuredClone(prior);assert.equal(W.q030Setup(prior,{fresh,finalize:true}).applied,false);assert.deepEqual(prior,before)}
});
test('Q030 reveal scaling uses the exact independent source counts for every party size',()=>{
 assert.deepEqual(W.q030RevealEnemies(1),[['E060',1],['E055',1]]);assert.deepEqual(W.q030RevealEnemies(2),[['E060',1],['E055',1],['E059',1]]);assert.deepEqual(W.q030RevealEnemies(3),[['E060',1],['E055',1],['E059',2]]);assert.deepEqual(W.q030RevealEnemies(4),[['E060',1],['E055',2],['E059',2]]);
});
