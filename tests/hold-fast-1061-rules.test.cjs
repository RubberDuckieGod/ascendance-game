'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js'),S=W.S;
const R=require('../public/healing-summons-rules-33627.js');
const holdFastCard={id:'H001-014',uid:'held-hold-fast',speed:'Action',cost:2};
function fixture(){
 const hero=(x,conditions=[])=>({x,y:0,hp:8,maxHp:10,baseArmor:2,actions:2,conditions});
 const enemy=(id,uid)=>({...W.C.get(id),enemyId:id,enemyUid1074:uid});
 return {round:1,activeHero:'Aldric',phase:'Hero Phase',partyHeroes:['Aldric','Lyra','Seraphine','Mira','Asha','Garruk'],
  hero:{x:0,y:0},hp:12,baseArmor:2,actions:3,heroHand:[holdFastCard],heroDiscard:[],conditions:[],
  lyra:hero(0),seraphine:hero(0,['Inspired']),
  heroRuntimeStates:{Mira:hero(1),Asha:hero(2),Garruk:{...hero(0),hp:0}},
  tiles:{
   '0,0':{id:'L001',revealed:true,edges:{E:1},enemies:[enemy('E010','war-chief')]},
   '1,0':{id:'L003',revealed:true,edges:{W:1,E:1},enemies:[enemy('E060','dorga'),enemy('E103','chain-lash')]},
   '2,0':{id:'L004',revealed:true,edges:{W:1},enemies:[]},
  },
  campaign:{instanceId32537:'hold-fast',currentQuest:'Q003',questAttempt:1},adventureLog:[]};
}
const play=(g,args={})=>R.playCard(g,'Aldric',{cardId:holdFastCard.id,cardUid:holdFastCard.uid,...args});
test('Hold Fast pays its held 2-Action card and applies only to living allies in the original reachable Locations',()=>{
 const g=fixture();
 const before=structuredClone(g);
 assert.match(play(g,{cardUid:'different-copy'}).error,/actual Hold Fast/);
 assert.deepEqual(g,before);
 g.attackOnlyActions=2;
 assert.match(play(g).error,/2 general Action/);
 g.attackOnlyActions=0;
 const result=play(g);
 assert.equal(result.cost,2);
 assert.deepEqual(result.effects.map(e=>e.hero),['Lyra','Seraphine','Mira']);
 assert.equal(g.actions,1);
 assert.deepEqual(g.heroHand,[]);
 assert.deepEqual(g.heroDiscard,[holdFastCard]);
 for(const hero of ['Aldric','Lyra','Seraphine','Mira','Asha','Garruk']){
  const chosen=['Lyra','Seraphine','Mira'].includes(hero);
  assert.equal(W.normalHero(g,hero).armor,2+Number(chosen));
  assert.equal(S.has(S.body(g,hero),'Inspired'),chosen);
 }
 g.heroRuntimeStates.Asha.x=1;
 g.heroRuntimeStates.Mira.x=2;
 assert.equal(S.holdFastArmor1061(g,'Asha'),0);
 assert.equal(S.holdFastArmor1061(g,'Mira'),1);
 assert.match(play(g).error,/general Action|actual Hold Fast/);
});
test('Hold Fast blocks the first actual Enemy relocation per ally while invalid, ordinary and non-Enemy moves keep the ward',()=>{
 const g=fixture();
 g.hero.x=1;
 g.lyra.x=0;
 g.seraphine.x=1;
 g.heroRuntimeStates.Mira.x=0;
 g.heroRuntimeStates.Asha.x=1;
 assert.equal(play(g).cost,2);
 const [first,second]=g.tiles['1,0'].enemies,[chief]=g.tiles['0,0'].enemies;
 const before=structuredClone(g);
 g.phase='Enemy Phase';
 W.activationStart(g,first,{choices:{ReelIn:'Lyra'},activationPlan(plan){
  const effect=plan.effects.find(row=>row.type==='moveHero');
  assert.equal(effect.targetId,'Lyra');
  assert.equal(effect.ability,'E060.ReelIn');
  assert.equal(effect.toKey,'1,0');
  assert.equal(W.apply(g,{...effect,toKey:'2,0'}),false);
  assert.equal(S.holdFast1061(g).recipients.Lyra,null);
  assert.equal(W.apply(g,{...effect,fromKey:'2,0'}),false);
  assert.equal(g.lyra.x,0);
  assert.equal(S.holdFast1061(g).recipients.Lyra,null);
  assert.equal(W.apply(g,{...effect,sourceId:'Q030',ability:'Q030.ChainRelay'}),true);
  assert.equal(g.lyra.x,1);
  g.lyra.x=0;
  assert.equal(S.holdFast1061(g).recipients.Lyra,null);
  return W.applyPlan(g,first,plan);
 }});
 assert.equal(g.lyra.x,0);
 const firstBlock=S.holdFast1061(g).recipients.Lyra;
 assert.equal(firstBlock.sourceUid,W.uid(g,first));
 assert.equal(S.holdFast1061(g).recipients.Mira,null);
 assert.equal(S.holdFastArmor1061(g,'Lyra'),1);
 assert.deepEqual(W.holdFastPhase1061(before,g).blocks,[firstBlock]);
 W.activationEnd(g,first);
 const lash=W.activationStart(g,second,{choices:{ChainLash:'Lyra'}});
 assert.ok(lash.effects.some(effect=>effect.ability==='E103.ChainLash'&&effect.targetId==='Lyra'));
 assert.equal(g.lyra.x,1);
 W.activationEnd(g,second);
 assert.equal(S.holdFast1061(g).recipients.Lyra,firstBlock);
 W.activationStart(g,chief);
 const mira=W.normalHero(g,'Mira'),sourceUid=W.uid(g,chief);
 assert.equal(W.apply(g,{type:'damage',sourceId:'E010',sourceUid,targetId:'Mira',amount:1,ability:'E010.CrushingBlow'}),true);
 assert.equal(g.heroRuntimeStates.Mira.hp,mira.hp-1);
 const blow=W.run(g,chief,'afterDamage',[mira,1],{attack:{melee:true}});
 assert.ok(blow.effects.some(effect=>effect.ability==='E010.CrushingBlow'&&effect.toKey==='1,0'));
 assert.equal(g.heroRuntimeStates.Mira.x,0);
 assert.equal(S.holdFastArmor1061(g,'Mira'),1);
 const miraBlock=S.holdFast1061(g).recipients.Mira;
 assert.equal(miraBlock.ability,'E010.CrushingBlow');
 assert.deepEqual(W.holdFastPhase1061(before,g).blocks,[firstBlock,miraBlock]);
 const forged=structuredClone(g);
 forged.holdFast1061.recipients.Mira={...firstBlock,hero:'Mira',sourceUid:'fabricated'};
 assert.match(W.holdFastPhase1061(before,forged).error,/exact Enemy/);
 const stale=structuredClone(before);
 S.preserveHoldFast1061(g,stale);
 assert.deepEqual(stale.holdFast1061,g.holdFast1061);
});
test('Hold Fast continues through other activations and a World round, then expires only its Inspired source at Aldric’s start',()=>{
 const g=fixture();
 S.heroStart(g,'Aldric',{token:'current'});
 g.actions=3;
 assert.equal(play(g).cost,2);
 S.recordTemporaryApplication(g.lyra,'Inspired',{source:'parallel-grant',duration:'Until removed.',round:1,wasPresent:true});
 g.phase='World Phase';
 W.phaseEnd(g);
 g.round=2;
 g.phase='Hero Phase';
 S.heroStart(g,'Lyra',{token:'lyra-next'});
 S.heroStart(g,'Aldric',{token:'current'});
 assert.equal(S.holdFastArmor1061(g,'Mira'),1);
 assert.equal(S.has(g.heroRuntimeStates.Mira,'Inspired'),true);
 S.heroStart(g,'Aldric',{token:'aldric-next'});
 assert.equal(S.holdFast1061(g),null);
 assert.equal(S.holdFastArmor1061(g,'Mira'),0);
 assert.equal(S.has(g.heroRuntimeStates.Mira,'Inspired'),false);
 assert.equal(S.has(g.seraphine,'Inspired'),true);
 assert.equal(S.has(g.lyra,'Inspired'),true);
 assert.deepEqual(g.lyra.statusDurations33628.Inspired.sources.map(entry=>entry.source),['parallel-grant']);
});
