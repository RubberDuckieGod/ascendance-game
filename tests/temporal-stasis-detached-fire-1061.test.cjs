'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const W=require('../public/enemy-world-v1074.js'),Stasis=require('../public/temporal-stasis-1061.js');
const {S}=W;
const victim='Lyra',caster=Stasis.hero,token='q007-lyra-activation';
const card={id:Stasis.cardId,uid:'H004-011-0',name:'Temporal Stasis',cost:2,speed:'Reaction',traits:'Arcane; Time; Spell'};
const uid='q007-firestarter-that-placed-the-marker';

function fixture({hp=2,accept=true,hosted=false,replaceFire}={}){
 const g={round:2,phase:'Enemy Phase',partyHeroes:[victim,caster],
  campaign:{instanceId32537:'retained-fire',currentQuest:'Q007',day:1},
  activeEncounter320:{id:'EN007',token:'burning-cart'},
  lyra:{hp,maxHp:8,actions:3,x:1,y:0,conditions:[]},
  heroRuntimeStates:{Vaelis:{hp:7,maxHp:7,actions:2,x:2,y:0,conditions:[],hand:[structuredClone(card)],deck:[],discard:[]}},
  equipped:{Lyra:{},Vaelis:{}},tiles:{
   '0,0':{id:'L047',name:'Merchant Caravan',terrain:'Road',revealed:true,edges:{E:1},enemies:[]},
   '1,0':{id:'L001',name:'Forest Path',terrain:'Forest',revealed:true,edges:{W:1,E:1},enemies:[]},
   '2,0':{id:'L003',name:'Woodland Clearing',terrain:'Forest',revealed:true,edges:{W:1},enemies:[]}}};
 const source={...W.C.get('E014'),enemyId:'E014',enemyUid1074:uid,hp:6,encounterToken:'burning-cart'};
 g.tiles['0,0'].enemies.push(source);
 const fire=W.A.actionPlan(W.context(g,source),{id:victim,key:'1,0',hp});
 assert.ok(fire.effects.some(effect=>effect.ability==='E014.FireBomb'&&effect.key==='1,0'&&effect.sourceUid===uid));
 W.applyPlan(g,source,fire);
 const other={...source,enemyUid1074:'different-firestarter',roomEnemyId3301:'ROOM-DIFFERENT-FIRESTARTER'};
 g.tiles['0,0'].enemies=[other];
 assert.equal(W.find(g,uid),null);
 g.round=3;g.phase='Hero Phase';
 const prompts=[],pending=[],sourceFates=[],shadows=[];
 const context=vm.createContext({G:()=>g,W,S,pending,handles:enemy=>!!W.C.byId[W.enemyId(enemy)],
  equipmentPhaseId:()=>null,boundObjectiveRoom:()=>hosted,online:()=>hosted,
  shadowReactions:shadows,heroDisplayName:hero=>hero,heroCurrentHp:hero=>S.body(g,hero).hp,
  window:{ascTemporalStasis1061:Stasis,damageHeroBy:(hero,amount)=>S.damage(S.body(g,hero),amount)},
  options:()=>({}),sourceEffects:(enemy,kind)=>sourceFates.push({uid:W.uid(g,enemy),kind}),queueStormwoven:()=>assert.fail('No live source can retaliate'),
  log:()=>{},confirmEnemyReaction1074:async(title,description,label)=>{
   prompts.push({title,description,label});
   replaceFire?.(g);
   return accept;
  }});
 const runtime=fs.readFileSync(path.join(__dirname,'../public/enemy-runtime-v1074.js'),'utf8');
 const start=runtime.indexOf('function temporalStasisWindow1061('),end=runtime.indexOf('async function boneProtectionToll1071(',start);
 assert.ok(start>=0&&end>start);
 vm.runInContext(runtime.slice(start,end),context);
 const activate=()=>{
  S.heroStart(g,victim,{token});
  W.heroStart(g,victim,{token,damageHero:context.abilityHeroDamage1061});
 };
 const answer=async()=>{
  const event=pending.shift();
  assert.equal(event?.type,'temporalStasisDefeat1061','The real retained E014 Fire must defer the otherwise lethal hit.');
  await context.settleAbilityStasis1061(event);
 };
 return {g,other,activate,answer,prompts,pending,sourceFates};
}

for(const hp of [2,1])test(`Temporal Stasis solo exact retained Fire can save its target at ${hp} Health after E014 is gone`,async()=>{
 const {g,other,activate,answer,prompts,pending,sourceFates}=fixture({hp});
 activate();
 assert.equal(g.lyra.hp,hp,'The retained Fire cannot commit lethal damage before Vaelis can decide.');
 assert.equal(pending.length,1);
 await answer();
 assert.deepEqual(prompts,[{title:'Temporal Stasis',description:'Lyra would be defeated.',label:'Play Temporal Stasis (2 Actions)'}]);
 assert.equal(g.lyra.hp,1);
 assert.deepEqual([g.lyra.x,g.lyra.y,g.lyra.actions],[9999,9999,0]);
 assert.deepEqual(S.body(g,caster).discard,[card]);
 assert.equal(S.body(g,caster).actions,0);
 assert.deepEqual(S.body(g,caster).hand,[]);
 assert.equal(other.heroDamageRecipients1061,undefined);
 assert.equal(g.lyra[Stasis.field].from,'1,0');
 assert.equal(g.lyra[Stasis.field].cardUid,card.uid);
 assert.equal(pending.length,0);
 assert.deepEqual(sourceFates,[]);
});

test('Temporal Stasis solo retained Fire decline and changed marker or activation do not spend the card',async()=>{
 const settingsByCase=[{accept:false},{replaceFire:g=>{W.state(g).pieces[0].id='different-physical-marker'}},
  {replaceFire:g=>{g.lyra.statusActivation33627.start='different-activation'}}];
 for(const settings of settingsByCase){
  const {g,activate,answer,sourceFates}=fixture(settings);
  activate();
  await answer();
  assert.equal(g.lyra.hp,0);
  assert.equal(g.lyra[Stasis.field],undefined);
  assert.deepEqual(S.body(g,caster).hand,[card]);
  assert.equal(S.body(g,caster).actions,2);
  assert.deepEqual(sourceFates,[{uid:'different-firestarter',kind:'heroDefeat'}]);
 }
});

test('Temporal Stasis detached solo Fire guard does not create a hosted or nonlethal choice',()=>{
 for(const settings of [{hosted:true},{hp:3}]){
  const {g,activate,pending,prompts}=fixture(settings);
  activate();
  assert.equal(pending.length,0);
  assert.equal(prompts.length,0);
  assert.equal(g.lyra.hp,settings.hosted?0:1);
  assert.deepEqual(S.body(g,caster).hand,[card]);
 }
});
