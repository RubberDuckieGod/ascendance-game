'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');

function fixture(solo=false){
 const ids=solo?['L181#0','L181#1']:['L181#0','L181#1','L182#0'];
 return {
  phase:'Hero Phase',round:3,activeHero:'Aldric',hp:12,actions:3,conditions:[],hero:{x:0,y:0},
  heroHand:[],heroDeck:[{id:'H001-001',uid:'draw-card'}],heroDiscard:[],
  partyHeroes:solo?['Aldric']:['Aldric','Lyra'],lyra:{hp:7,actions:3,x:0,y:1},partyQuestItems:[],
  campaign:{currentQuest:'Q053',activeEvent:'WE018',day:2,questStatus:{Q053:'Available'},c5Doomtide:3,
   c56Quest:{id:'Q053',resolved:false,objectives:Object.fromEntries(ids.map(id=>[id,{loc:id.split('#')[0],max:1,hp:1}]))}},
  tiles:{'0,0':{id:'L181',revealed:true,enemies:[]},'0,1':{id:'L182',revealed:true,enemies:[]},
   '1,0':{id:'L178',revealed:true,enemies:[{enemyId:'E094',roomEnemyId3301:'pacifiable-ghost',hp:12},{enemyId:'E094',hp:11}]}},
 };
}
function resolve(g,anchorId){return W.resolveQ053Anchor(g,'Aldric',{tileKey:W.key(g.hero),anchorId})}

test('Q053 pays the printed Anchors, draws once, pacifies one Ghost and waits for the final placed Anchor',()=>{
 const g=fixture();
 assert.match(resolve(g,'L182#0').error,/your current Location/);
 g.tiles['0,0'].enemies.push({enemyId:'E094',hp:1});
 assert.match(resolve(g,'L181#0').error,/Clear this Location/);
 g.tiles['0,0'].enemies=[];
 g.attackOnlyActions=3;
 assert.match(resolve(g,'L181#0').error,/1 general Action/);
 g.attackOnlyActions=0;
 const first=resolve(g,'L181#0');
 assert.equal(first.drawn,1);
 assert.equal(first.ordinal,1);
 assert.equal(g.heroHand[0].uid,'draw-card');
 assert.equal(g.actions,2);
 assert.match(resolve(g,'L181#0').error,/already been resolved/);
 const messages=[];
 const second=W.resolveQ053Anchor(g,'Aldric',{tileKey:'0,0',anchorId:'L181#1'},{log:message=>messages.push(message)});
 assert.equal(second.ordinal,2);
 assert.equal(second.pacified,'pacifiable-ghost');
 assert.deepEqual(g.tiles['1,0'].enemies.map(e=>e.hp),[11]);
 assert.ok(messages.some(message=>/Pennant appears/.test(message)));
 assert.equal(g.actions,1);
 assert.deepEqual(g.partyQuestItems,[]);
 assert.equal(W.q053Victory(g),false);
 g.hero.y=1;
 const last=resolve(g,'L182#0');
 assert.equal(last.completed,true);
 assert.equal(g.actions,0);
 assert.equal(g.campaign.c5Doomtide,3,'settle Doomtide once with the Quest reward');
});

test('Q053 a two-Anchor solo save reaches reward eligibility on its second paid Anchor',()=>{
 const g=fixture(true);
 assert.equal(resolve(g,'L181#0').completed,false);
 assert.equal(resolve(g,'L181#1').completed,true);
 assert.equal(W.q053Victory(g),true);
});

test('Q053 room snapshots and Enemy Phase submissions cannot replace the paid Anchor Actions',()=>{
 const g=fixture(),draft=structuredClone(g);
 for(const anchor of Object.values(draft.campaign.c56Quest.objectives))anchor.hp=0;
 draft.campaign.c56Quest.resolved=true;
 assert.match(W.q053ValidatePhase(g,draft),/paid Hero Action/);
 W.preserve(g,draft);
 assert.equal(W.q053ValidatePhase(g,draft),null);
 assert.equal(W.q053Victory(draft),false);
});
