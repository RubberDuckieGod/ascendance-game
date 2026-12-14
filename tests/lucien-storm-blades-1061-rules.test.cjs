'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');
const Rules=require('../public/lucien-storm-blades-1061.js');
const Maul=require('../public/maul-of-the-mountain-1061.js');
const Downtime=require('../public/downtime-rules-33622.js');
function setup(hp=1){
 const enemy=(roomEnemyId3301,health)=>({id:'E029',roomEnemyId3301,name:'Outlaw',hp:health,max:health,armor:0,conditions:[]});
 const tile=(enemies,edges,traits=[])=>({id:'L001',name:'Forest clearing',enemies,edges,traits,visited:true,revealed:true});
 return {partyHeroes:['Lucien','Aldric'],phase:'Hero Phase',activeHero:'Lucien',round:3,
  campaign:{instanceId32537:'lucien-storm',currentQuest:'Q003',downtime:false},xp:{Lucien:11900},levels:{Lucien:15},
  heroRuntimeStates:{Lucien:{hp:12,x:0,y:0,actions:3,conditions:[],hand:[],deck:[],discard:[]}},
  equipped:{Lucien:{Weapon:'EQ003',Accessory:[]}},inventory:{Lucien:[]},
  tiles:{'0,0':tile([enemy('first',hp)],{E:true}),'1,0':tile([enemy('second',1)],{W:true,E:true}),
   '2,0':tile([enemy('third',40),enemy('fourth',40)],{W:true})}};
}
const turn={turnHero:'Lucien'};
function strike(g,targetId){
 const plan=Rules.options(g,'Lucien',turn);
 return Rules.resolve(g,'Lucien',{choice:'strike',targetId,weapon:plan.weapon},turn);
}
test('Storm of Blades makes three distinct Basic Attacks and moves over actual open edges',()=>{
 const g=setup();
 const initial=Rules.options(g,'Lucien',turn);
 assert.deepEqual(initial.targets.map(x=>x.id),['first']);
 assert.equal(strike(g,'first').attack.hpAfter,0);
 assert.equal(strike(g,'second').attack.hpAfter,0);
 assert.equal(W.key(W.pos(g,'Lucien')),'1,0');
 const saved=JSON.parse(JSON.stringify(g));
 const final=strike(saved,'third');
 assert.ok(final.attack.damage>0);
 assert.equal(final.stormPending,false);
 assert.equal(W.key(W.pos(saved,'Lucien')),'2,0');
 assert.equal(W.find(saved,'fourth').en.hp,40);
 assert.equal(saved.heroRuntimeStates.Lucien.actions,3);
 assert.match(strike(saved,'fourth').error,/already been used/);
 assert.deepEqual(Rules.receipt(saved).attacks.map(hit=>hit.targetId),['first','second','third']);
});
test('Storm of Blades spends only a real Difficult Terrain surcharge and refuses a blocked or Engaged departure',()=>{
 const g=setup(40);
 g.tiles['0,0'].traits=['Difficult Terrain'];g.heroRuntimeStates.Lucien.actions=1;
 assert.equal(strike(g,'second').error.includes('different legal Enemy'),true);
 const first=W.find(g,'first').en;first.hp=1;
 strike(g,'first');
 g.tiles['1,0'].edges.W=false;
 assert.equal(strike(g,'second').error.includes('different legal Enemy'),true);
 g.tiles['1,0'].edges.W=true;
 const moved=strike(g,'second');
 assert.equal(moved.cost,1);
 assert.equal(g.heroRuntimeStates.Lucien.actions,0);
 assert.equal(W.key(W.pos(g,'Lucien')),'1,0');
});
for(const independentTerrain of [false,true])
test(`SD058 Storm of Blades pays and clears Rubble ${independentTerrain?'with independent terrain':'shared with Weak Supports'}`,()=>{
 const g=setup(),origin=g.tiles['0,0'],unit=g.heroRuntimeStates.Lucien;
 g.campaign.currentQuest='Q009';
 Object.assign(origin,{id:'L018',name:'Abandoned Mine',terrain:'Mine',rubbleSearch:true,rubble1058:1,
  rubbleIntroducedDifficultTerrain1058:!independentTerrain,traits:['Underground','Mine','Difficult Terrain'],enemies:[]});
 Object.assign(g.tiles['1,0'],{id:'L026',name:'Crystal Cavern',terrain:'Cave'});
 unit.actions=Number(independentTerrain);
 assert.match(strike(g,'second').error,/different legal Enemy/);
 assert.equal(unit.actions,Number(independentTerrain));
 assert.equal(W.key(W.pos(g,'Lucien')),'0,0');
 assert.equal(origin.rubbleSearch,true);
 assert.equal(Rules.receipt(g),null);

 unit.actions++;
 const moved=strike(g,'second');
 assert.equal(moved.cost,independentTerrain?2:1);
 assert.equal(unit.actions,0);
 assert.equal(W.key(W.pos(g,'Lucien')),'1,0');
 assert.ok(moved.attack.damage>0);
 assert.deepEqual(Rules.receipt(g).attacks.map(attack=>attack.targetId),['second']);
 assert.equal(origin.rubbleSearch,undefined);
 assert.equal(origin.rubble1058,undefined);
 assert.equal(origin.rubbleIntroducedDifficultTerrain1058,undefined);
 assert.deepEqual(origin.traits,independentTerrain?['Underground','Mine','Difficult Terrain']:['Underground','Mine']);
});

test('Storm of Blades preserves an active choice and declining consumes the completed use only once',()=>{
 const g=setup();
 assert.equal(Rules.resolve(g,'Aldric',{choice:'strike'},turn).error.includes('Level 15'),true);
 assert.equal(Rules.resolve(g,'Lucien',{choice:'finish'},turn).error.includes('no current'),true);
 strike(g,'first');
 const stale={...g,lucienStorm1061:null};
 Rules.preserve(g,stale);
 assert.equal(Rules.pending(stale).attacks.length,1);
 assert.equal(Rules.resolve(stale,'Lucien',{choice:'finish'},turn).finished,true);
 assert.equal(Rules.pending(stale),null);
 assert.match(strike(stale,'second').error,/already been used/);
});

function maulSetup(){
 const g=setup(40),hero='Lucien';
 g.equipped[hero].Weapon='EQ023';g.gold=50;
 Object.assign(g.campaign,{downtime:true,day:2,lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},
  professionMastery3280:{Enchanting:4}});
 const origin=g.tiles['0,0'],enemies=origin.enemies;
 origin.facilities=['Enchanting Table'];origin.enemies=[];
 g.inventory[hero]=[['LT069',2],['LT064',1],['LT147',1]].map(([id,qty])=>({key:'loot:'+id,kind:'loot',id,qty}));
 assert.equal(Downtime.act(g,hero,'Craft').error,undefined);
 const target=Downtime.craftState(g,hero,'CR183').targets.find(row=>row.slot==='Weapon');
 const enchanted=Downtime.craft(g,hero,'CR183',{targetReference:target.reference});
 assert.equal(enchanted.error,undefined);
 g.campaign.downtime=false;origin.enemies=enemies;
 const adjacent=g.tiles['1,0'].enemies;
 Object.assign(adjacent[0],{hp:40,max:40});
 adjacent.push(g.tiles['2,0'].enemies.shift());
 return {g,copy:enchanted.attachment.targetId};
}

test('A surviving Maul hit keeps Storm of Blades open until the Push can make the next Move legal',()=>{
 const {g,copy}=maulSetup(),hero='Lucien';
 assert.deepEqual(Rules.options(g,hero,turn).targets.map(row=>row.id),['first']);
 const first=strike(g,'first');
 assert.equal(first.stormPending,true);
 assert.equal(first.attack.weaponInstanceId,copy);
 assert.equal(first.attack.etched,true);
 const option=Maul.pending(g,hero)[0];
 assert.equal(option.target,'first');
 assert.equal(option.weapon,copy);
 assert.match(strike(g,'second').error,/Resolve the Earthbreaker choice/);
 assert.match(Rules.resolve(g,hero,{choice:'finish'},turn).error,/Resolve the Earthbreaker choice/);
 assert.equal(Maul.decide(g,hero,option.id,'1,0').moved,true);
 Rules.finishIfNoTarget(g,hero);
 assert.deepEqual(Rules.options(g,hero,turn).targets.map(row=>row.id),['second','third']);
 const second=strike(g,'second');
 assert.equal(second.stormPending,true);
 assert.equal(W.key(W.pos(g,hero)),'1,0');
 const declined=Maul.pending(g,hero)[0];
 assert.equal(Maul.decide(g,hero,declined.id,Maul.decline).declined,true);
 Rules.finishIfNoTarget(g,hero);
 assert.deepEqual(Rules.options(g,hero,turn).targets.map(row=>row.id),['third']);
 assert.equal(strike(g,'third').stormPending,false);
 assert.equal(Maul.pending(g,hero)[0].target,'third');
 assert.match(strike(g,'fourth').error,/Resolve the Earthbreaker choice/);
 assert.equal(g.heroRuntimeStates.Lucien.actions,3);
 assert.equal(g.dragonfireEmber1061.Lucien.eventId,'storm-of-blades-3-1');
});

test('Declining the only Push leaves engagement unchanged, while an immovable Enemy takes one Heavy Impact',()=>{
 const hero='Lucien',ordinary=maulSetup().g,blocked=maulSetup().g;
 const legal=strike(ordinary,'first');
 const option=Maul.pending(ordinary,hero)[0];
 assert.equal(Maul.decide(ordinary,hero,option.id,Maul.decline).declined,true);
 Rules.finishIfNoTarget(ordinary,hero);
 assert.equal(Rules.pending(ordinary,hero),null);
 assert.equal(W.find(ordinary,'first').key,'0,0');
 assert.equal(W.find(ordinary,'first').en.hp,legal.attack.hpAfter);
 W.find(blocked,'first').en.conditions=['Immovable'];
 const heavy=strike(blocked,'first');
 assert.equal(heavy.attack.damage,legal.attack.damage+1);
 assert.equal(heavy.attack.hpAfter,legal.attack.hpAfter-1);
 assert.equal(heavy.stormPending,false);
 assert.equal(Maul.pending(blocked,hero).length,0);
});

test('EQ114 Storm of Blades finishes at the second committed Attack, preserving untouched targets and Actions',()=>{
 const g=setup();
 g.equipped.Lucien.Weapon='EQ114';
 W.damageEnemy(g,W.find(g,'third').en,0,{attackerId:'Lucien',isAttack:true,eventId:'previous'});
 const capped=structuredClone(g);
 W.damageEnemy(capped,W.find(capped,'third').en,0,{attackerId:'Lucien',isAttack:true,eventId:'second'});
 const before=structuredClone(capped);
 assert.match(strike(capped,'first').error,/Slow Reload/);
 assert.deepEqual(capped,before);
 const last=strike(g,'first');
 assert.equal(last.attack.hpAfter,0);
 assert.equal(last.stormPending,false);
 assert.equal(Rules.pending(g),null);
 assert.equal(Rules.receipt(g).attacks.length,1);
 assert.equal(g.heroRuntimeStates.Lucien.actions,3);
 assert.equal(W.find(g,'second').en.hp,1);
});

test('EQ058 Storm of Blades fires a ready copy once and keeps the continuation for another Weapon',()=>{
 const A=require('../public/enemy-hero-attack-v1074.js'),hero='Lucien',barrier={name:'Barrier',remaining:2},g=setup(40);
 g.equipped[hero].Weapon='EQ058';
 const first=W.find(g,'first').en,second=W.find(g,'second').en;
 Object.assign(first,{armor:18,conditions:[barrier]});
 g.tiles['1,0'].enemies=[];g.tiles['0,0'].enemies.push(second);
 const opening=strike(g,'first');
 assert.equal(opening.attack.damageType,'Force');
 assert.equal(opening.attack.arcaneBallistaCopy,'EQ058');
 assert.equal(opening.attack.damage,9);
 assert.equal(first.hp,31);
 assert.deepEqual(first.conditions,[barrier]);
 assert.equal(A.arcaneBallistaExhausted(g,hero),true);
 assert.equal(opening.stormPending,true);
 assert.deepEqual(Rules.options(g,hero,turn).targets,[]);
 const awaitingWeapon=structuredClone(g);
 assert.match(strike(g,'second').error,/Exhausted/);
 assert.deepEqual(g,awaitingWeapon);
 g.equipped[hero].Weapon='EQ003';
 assert.equal(Rules.options(g,hero,turn).targets[0].id,'second');
 assert.equal(strike(g,'second').attack.hpAfter,0);
 assert.equal(g[A.arcaneBallistaField].EQ058,true);
 assert.deepEqual(Rules.receipt(g).attacks.map(hit=>hit.weaponId),['EQ058','EQ003']);
 assert.equal(g.heroRuntimeStates[hero].actions,3);
});

test('EQ058 Storm of Blades rejects an exhausted opening and still exhausts a prevented shot',()=>{
 const A=require('../public/enemy-hero-attack-v1074.js'),hero='Lucien',barrier={name:'Barrier',remaining:2},g=setup(40);
 g.equipped[hero].Weapon='EQ058';
 const first=W.find(g,'first').en;
 Object.assign(first,{id:'E031',armor:18,conditions:[barrier]});
 g[A.arcaneBallistaField]={EQ058:true};
 const exhausted=structuredClone(g);
 assert.match(strike(g,'first').error,/Exhausted/);
 assert.deepEqual(g,exhausted);
 assert.equal(Rules.used(g),false);
 A.readyArcaneBallista(g,hero);
 const opening=strike(g,'first');
 assert.equal(opening.attack.damage,0);
 assert.equal(opening.attack.damageType,'Force');
 assert.equal(opening.attack.arcaneBallistaCopy,'EQ058');
 assert.equal(first.hp,40);
 assert.deepEqual(first.conditions,[barrier]);
 assert.equal(A.arcaneBallistaExhausted(g,hero),true);
 assert.equal(opening.stormPending,false);
 assert.equal(Rules.receipt(g).attacks.length,1);
 assert.equal(Rules.used(g),true);
});
