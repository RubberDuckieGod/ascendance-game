'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');
const Rules=require('../public/lucien-storm-blades-1061.js');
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
