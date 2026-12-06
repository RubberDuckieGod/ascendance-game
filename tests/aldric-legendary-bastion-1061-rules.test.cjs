'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const R=require('../public/aldric-legendary-bastion-1061.js');
const W=require('../public/enemy-world-v1074.js');
const A=require('../public/enemy-hero-attack-v1074.js');
const S=require('../public/status-rules-33627.js');

function fixture(){
 const enemy={enemyId:'E018',enemyUid1074:'BODYGUARD',name:'Goblin Chieftain’s Bodyguard',hp:40,max:40,armor:3,conditions:[]};
 return {round:3,phase:'Hero Phase',activeHero:'Aldric',partyHeroes:['Aldric','Lyra','Rowan'],hero:{x:0,y:0},
  hp:14,actions:3,conditions:[],lyra:{x:1,y:0,hp:7,actions:0,conditions:[]},
  heroRuntimeStates:{Rowan:{x:0,y:0,hp:0,conditions:[]}},xp:{Aldric:13500},levels:{Aldric:16,Lyra:1},
  campaign:{currentQuest:'Q003',instanceId32537:'bastion-direct',day:4,downtime:false},
  inventory:{Aldric:[],Lyra:[]},equipped:{Aldric:{Weapon:'EQ054',Accessory:[]},Lyra:{Weapon:'EQ001',Accessory:[]}},
  equippedInstances1061:{Aldric:{Weapon:{id:'EQ054',instanceId:'bastion-crossbow'}}},
  tiles:{'0,0':{id:'L000',edges:{E:true},revealed:true,enemies:[enemy]},
   '1,0':{id:'L001',edges:{W:true,E:true},revealed:true,enemies:[]},
   '2,0':{id:'L004',edges:{W:true},revealed:true,enemies:[]}}};
}
const firstHit={hitId:'typed-attack/1',heroHpBefore:14,heroHpAfter:12};

test('Q021 Ritual Pulse reads the remaining Cathedral Foci and damages only the Heroes in Ysara’s Location',()=>{
 const g=fixture(),printed=W.C.get('E048'),enemy={...printed,enemyId:'E048',enemyUid1074:'YSARA',conditions:[]};
 Object.assign(g.campaign,{currentQuest:'Q021',c2Quest:{id:'Q021',counters:{focus:3},flags:{cathedralSetup:true}}});
 Object.assign(g.tiles['0,0'],{id:'L086',name:'Black Cathedral',enemies:[enemy]});
 g.phase='Enemy Phase';
 const pulse=W.activationStart(g,enemy,{activationPlan:plan=>plan}).effects.filter(effect=>effect.ability==='E048.RitualPulse');
 assert.deepEqual(pulse.map(effect=>[effect.targetId,effect.amount,effect.unavoidable]),[['Aldric',1,true]]);
 g.conditions=['Protected','Barrier'];
 W.apply(g,pulse[0]);
 assert.deepEqual([g.hp,g.lyra.hp],[13,7]);
 assert.deepEqual(g.conditions,['Protected','Barrier']);
 assert.equal(S.heroDamage(g,'Aldric',1),0);
 assert.deepEqual(g.conditions,['Barrier']);
 assert.equal(S.heroDamage(g,'Aldric',2),0);
 assert.deepEqual(g.conditions,[]);
 assert.equal(g.hp,13);
 g.campaign.c2Quest.counters.focus=0;
 assert.equal(W.activationStart(g,enemy,{activationPlan:plan=>plan}).effects.some(effect=>effect.ability==='E048.RitualPulse'),false);
});

test('Last Citadel pays one general Action, protects current other allies from Enemy movement and expires at Aldric’s next start',()=>{
 const C=R.lastCitadel,g=fixture();
 g.xp.Aldric=7699;
 assert.match(C.start(g,'Aldric').error,/Level 12/);
 g.xp.Aldric=7700;
 g.attackOnlyActions=3;
 assert.match(C.start(g,'Aldric').error,/general Action/);
 delete g.attackOnlyActions;
 assert.equal(C.start(g,'Aldric').cost,1);
 assert.equal(g.actions,2);
 assert.equal(C.armor(g,'Aldric'),0);
 assert.equal(C.armor(g,'Lyra'),0);
 g.lyra.x=0;
 assert.equal(C.armor(g,'Lyra'),3);
 assert.equal(C.armor(g,'Rowan'),0);
 assert.equal(W.buffs(g,'Lyra','armor'),0);
 const push={type:'moveHero',targetId:'Lyra',toKey:'1,0',forced:true};
 assert.equal(W.apply(g,{...push,sourceUid:W.uid(g,g.tiles['0,0'].enemies[0])}),false);
 assert.equal(W.apply(g,{...push,ability:'Undertow'}),true);
 assert.equal(g.lyra.x,1);
 assert.equal(C.armor(g,'Lyra'),0);
 g.hero.x=1;
 g.round++;
 S.heroStart(g,'Lyra',{token:'lyra-start'});
 assert.equal(C.armor(g,'Lyra'),3);
 S.heroStart(g,'Aldric',{token:'new-aldric-start'});
 assert.equal(C.armor(g,'Lyra'),0);
 assert.match(C.start(g,'Aldric').error,/already been used this Quest/);
});

test('Last Citadel records the first Poisoned Health loss, and the ally can decline without spending an Action',()=>{
 const C=R.lastCitadel,g=fixture();
 g.lyra.x=0;
 g.lyra.actions=2;
 g.lyra.conditions=['Poisoned'];
 assert.equal(C.start(g,'Aldric').cost,1);
 assert.equal(C.pending(g,'Lyra'),null);
 S.heroStart(g,'Lyra',{token:'lyra-poisoned-start'});
 assert.equal(g.lyra.hp,6);
 const pending=C.pending(g,'Lyra');
 assert.equal(pending.sourceId,'Poisoned');
 assert.deepEqual(pending.options.map(option=>option.id),['BODYGUARD']);
 assert.equal(C.answer(g,'Lyra',pending.hit.hitId,null).cost,0);
 assert.equal(g.lyra.actions,2);
 S.heroDamage(g,'Lyra',1,{damageSource1061:'Later Hazard'});
 assert.equal(C.pending(g,'Lyra'),null);
 assert.equal(C.receipt(g).hits.Lyra.sourceId,'Poisoned');
});

test('EQ114 records the triggering Last Citadel and Legendary Bastion damage without a third Attack or Action cost on Aldric’s turn',()=>{
 const citadel=R.lastCitadel;
 for(const count of [1,2]){
  const g=fixture(),enemy=g.tiles['0,0'].enemies[0];
  g.lyra.x=0;g.lyra.actions=2;g.equipped.Lyra.Weapon='EQ114';
  assert.equal(citadel.start(g,'Aldric').cost,1);
  assert.equal(R.start(g,'Aldric').cost,1);
  for(let i=0;i<count;i++)W.damageEnemy(g,enemy,0,{attackerId:'Lyra',isAttack:true,eventId:'ally-grant-'+i});
  assert.equal(S.heroDamage(g,'Lyra',1,{damageSource1061:'HERO-PHASE-HAZARD'}),1);
  const hit={hitId:'enemy-first-damage',heroHpBefore:7,heroHpAfter:6};
  const protectedGame=structuredClone(g),free=R.resolve(protectedGame,'Lyra',enemy.enemyUid1074,hit,true);
  assert.equal(!!free.attack,count===1);
  assert.equal(protectedGame.lyra.actions,2);
  if(count===1){
   const pending=citadel.pending(g,'Lyra');
   assert.equal(pending.options.length,1);
   const paid=citadel.answer(g,'Lyra',pending.hit.hitId,enemy.enemyUid1074);
   assert.equal(paid.cost,1);
   assert.ok(paid.attack.damage>0);
   assert.equal(g.lyra.actions,1);
  }else{
   assert.equal(citadel.pending(g,'Lyra'),null);
   assert.equal(citadel.receipt(g).hits.Lyra.cost,0);
   assert.equal(citadel.receipt(g).hits.Lyra.attack,undefined);
   assert.equal(enemy.hp,40);
   assert.equal(g.lyra.actions,2);
  }
 }
});

test('Legendary Bastion pays a general Action and protects living party members until Aldric actually starts',()=>{
 const g=fixture();
 assert.match(R.start(g,'Lyra').error,/Level 16 Aldric/);
 assert.match(R.start(g,'Aldric',{turnHero:'Lyra'}).error,/current Hero turn/);
 g.attackOnlyActions=3;
 assert.match(R.start(g,'Aldric').error,/general Action/);
 delete g.attackOnlyActions;
 assert.deepEqual(R.start(g,'Aldric'),{cost:1,active:true,patchChanged:true});
 assert.equal(g.actions,2);
 assert.deepEqual(g.conditions,[]);
 assert.equal(W.buffs(g,'Aldric','armor'),2);
 assert.equal(W.buffs(g,'Lyra','armor'),2);
 assert.equal(R.active(g,'Rowan'),false);
 assert.equal(W.apply(g,{type:'moveHero',targetId:'Lyra',fromKey:'1,0',toKey:'2,0',forced:true}),false);
 assert.equal(g.lyra.x,1);
 g.round=4;R.heroStart(g,'Lyra','turn-lyra');
 assert.equal(R.armor(g,'Lyra'),2);
 R.heroStart(g,'Aldric','next-turn-aldric');
 assert.equal(R.armor(g,'Lyra'),0);
 assert.match(R.start(g,'Aldric').error,/already been used this Quest/);
 assert.equal(g.actions,2);
});

test('Legacy forced Move preflight honors paid and saved Legendary Bastion before Iron Dominion',()=>{
 const script=fs.readFileSync(require.resolve('../public/level-parity-3360.js'),'utf8');
 for(const source of ['paid','legacy','none']){
  const g=fixture(),legacy={hero:{Aldric:{used:{},buff:{},round:{}}}};
  g.lyra.x=0;
  if(source==='paid')assert.equal(R.start(g,'Aldric').cost,1);
  if(source==='legacy')Object.assign(legacy.hero.Aldric.buff,{bastion:true,bastionUntilRound:g.round});
  let prompts=0,lowerCalls=0;
  const window={ascAldricLegendaryBastion1061:R,
   ascLevel3360:{state:()=>legacy,level:hero=>g.levels[hero]},
   enterHeroLocation(hero){lowerCalls++;return !R.active(g,hero);}};
  vm.runInNewContext(script,{window,g,document:{readyState:'complete'},setTimeout:(callback)=>callback(),
   heroPos:hero=>hero==='Aldric'?g.hero:g.lyra,isPartyHero:hero=>g.partyHeroes.includes(hero),
   heroDefeated:()=>false,heroDisplayName:hero=>hero,log(){},
   confirm(){prompts++;return true;},damageHeroBy(hero,amount){assert.equal(hero,'Aldric');g.hp-=amount;}});
  assert.equal(window.enterHeroLocation('Lyra',1,0,'Enemy forced Move: shove',{forced:true}),false,source);
  assert.equal(prompts,source==='none'?1:0,source);
  assert.equal(g.hp,source==='none'?13:14,source);
  assert.equal(lowerCalls,0,source);
 }
});

test('Legendary Bastion checks the original legal target, Powerful Shot and the exact equipped crossbow',()=>{
 const g=fixture(),enemy=g.tiles['0,0'].enemies[0];
 R.start(g,'Aldric');g.hp=12;
 const shot=R.resolve(g,'Aldric',enemy.enemyUid1074,firstHit,true);
 assert.equal(shot.attack.armor,1);
 assert.equal(shot.attack.damage,shot.attack.attackValue-1);
 assert.equal(enemy.hp,40-shot.attack.damage);
 assert.equal(g.actions,2);
 assert.equal(A.crossbowUnloaded(g,'Aldric'),true);
 assert.equal(shot.attack.copy,'EQ054:copy:bastion-crossbow');
 assert.equal(R.resolve(g,'Aldric',enemy.enemyUid1074,{...firstHit,hitId:'typed-attack/2'},true),null);
});

for(const citadel of [false,true])test(`LT147 ${citadel?'Last Citadel':'Legendary Bastion'} applies a separate hit from the actual reacting Hero’s carried Ember`,()=>{
 const g=fixture(),enemy=g.tiles['0,0'].enemies[0],hero=citadel?'Lyra':'Aldric';
 g.inventory[hero]=[{id:'LT147',kind:'loot',key:'loot:LT147',qty:1}];
 let shot;
 if(citadel){
  g.lyra.x=0;g.lyra.actions=2;g.lyra.conditions=['Poisoned'];g.equipped.Lyra.Weapon='EQ054';
  assert.equal(R.lastCitadel.start(g,'Aldric').cost,1);
  S.heroStart(g,'Lyra',{token:'citadel-poison'});
  const pending=R.lastCitadel.pending(g,'Lyra');
  assert.equal(pending.sourceId,'Poisoned');
  shot=R.lastCitadel.answer(g,'Lyra',pending.hit.hitId,enemy.enemyUid1074);
  assert.equal(shot.cost,1);
  assert.equal(g.lyra.actions,1);
 }else{
  assert.equal(R.start(g,'Aldric').cost,1);
  g.hp=firstHit.heroHpAfter;
  shot=R.resolve(g,'Aldric',enemy.enemyUid1074,firstHit,true);
 }
 assert.equal(g.actions,2);
 assert.equal(enemy.hp,40-shot.attack.damage-1);
 assert.equal(shot.attack.after,enemy.hp);
 assert.equal(shot.attack.dragonfire.eventId,shot.hitId);
 assert.deepEqual(g[W.dragonfireField][hero],shot.attack.dragonfire);
 assert.equal(A.crossbowUnloaded(g,hero),true);
});

test('Legendary Bastion records declined, unloaded and lethal first hits without firing again',()=>{
 for(const kind of ['declined','unloaded','lethal','unreachable']){
  const g=fixture(),enemy=g.tiles['0,0'].enemies[0];
  R.start(g,'Aldric');
  if(kind==='unloaded')g[A.explosiveCrossbowField]={'EQ054:copy:bastion-crossbow':true};
  if(kind==='unreachable')g.tiles['0,0'].revealed=false;
  const hit=kind==='lethal'?{...firstHit,heroHpAfter:0}:firstHit;
  g.hp=hit.heroHpAfter;
  assert.equal(R.resolve(g,'Aldric',enemy.enemyUid1074,hit,kind!=='declined').attack,undefined,kind);
  assert.equal(enemy.hp,40,kind);
  g.hp=7;
  assert.equal(R.resolve(g,'Aldric',enemy.enemyUid1074,{...firstHit,hitId:'typed-attack/2'},true),null,kind);
 }
});
