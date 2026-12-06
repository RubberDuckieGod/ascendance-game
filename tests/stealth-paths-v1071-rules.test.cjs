'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const S=require('../public/status-rules-33627.js'),B=require('../public/battlefield-support-v1071.js');
const W=require('../public/enemy-world-v1074.js');
const source=file=>fs.readFileSync(path.join(__dirname,'../public',file),'utf8');
function game(){const unit=()=>({hp:20,maxHp:20,actions:3,x:0,y:0,conditions:['Hidden','Stealthed','Guarded'],stealth:true});return {
 round:1,phase:'Hero Phase',partyHeroes:['Aldric','Lyra','Rowan','Mordren'],hero:{x:0,y:0},hp:20,maxHp:20,actions:3,conditions:['Hidden'],lyra:unit(),heroRuntimeStates:{Rowan:unit(),Mordren:unit()},
 campaign:{currentQuest:'Q052',instanceId32537:'special-paths',day:1},levels:{},asc329:{bone:{},totem:{}},heroCreatedPieces3294:[],
 tiles:{'0,0':{id:'L169',name:'Origin',edges:{E:true},enemies:[]},'1,0':{id:'L179',name:'Section',edges:{W:true},enemies:[]}}};}
function context(g){
 const logs=[],damage=[],math=Object.create(Math);math.random=()=>0;
 const c={g,Math:math,console,ascStatusRules33627:S,ascStatusDefinitions33628:S.definitions,ascBattlefieldSupport1071:B,
  LOCS:[],LOOT_CARDS:[],ENCS:[],ENEMY_WORKBOOK_320:{},QUEST_RUNTIME_DATA:{},WORLD_EVENTS:{},HERO_LEVEL_XP:[],
  document:{readyState:'complete',getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener:()=>{}},setTimeout:()=>0,
  log:s=>logs.push(s),render:()=>{},mpScheduleState:()=>{},partyHeroes:()=>g.partyHeroes,heroDefeated:h=>!S.body(g,h)||S.body(g,h).hp<=0,
  heroPos:h=>S.position(g,h),heroDisplayName:h=>h,heroLevel:()=>1,heroArmorValue:()=>0,heroStateFor:h=>S.body(g,h),
  heroAttackDisplay:h=>S.isConcealed(S.body(g,h))?6:4,heroAttackValueFor:h=>S.isConcealed(S.body(g,h))?6:4,
  clearHiddenOnAttack:h=>S.breakConcealment(S.body(g,h)),heroActionCount:h=>S.body(g,h).actions,spendHeroActions:(h,n)=>{S.body(g,h).actions-=n},
  effArmor:en=>en.armor||0,livingEnemies:t=>(t?.enemies||[]).filter(e=>e.hp>0),key:(x,y)=>x+','+y,distance:(x,y,xx,yy)=>Math.abs(x-xx)+Math.abs(y-yy),
  damageHeroBy(h,n){damage.push({hero:h,damage:n});S.body(g,h).hp=Math.max(0,S.body(g,h).hp-n)},
  findE(en){for(const [key,t]of Object.entries(g.tiles)){if(t.enemies.includes(en)){const [x,y]=key.split(',').map(Number);return {en,t,x,y}}}return null},
  neighbors(x,y){return Object.keys(g.tiles).map(k=>{const [xx,yy]=k.split(',').map(Number);return{x:xx,y:yy}}).filter(p=>Math.abs(p.x-x)+Math.abs(p.y-y)===1)},
  enemyEngagedAt:(x,y)=>g.partyHeroes.some(h=>S.canEnemyTarget(g,h)&&S.position(g,h).x===x&&S.position(g,h).y===y)||B.engaged(g,x,y),
  chooseEnemyTarget:()=>{const h=g.partyHeroes.find(h=>S.canEnemyTarget(g,h));return h?{id:h,...S.position(g,h)}:null}};
 c.window=c;vm.createContext(c);return {c,logs,damage};
}
// Expose private JS helpers only in the test VM; the production modules remain
// intact and all assertions execute their actual transitions against shared rules.
function modulePaths(c,file,names){const text=source(file),end=text.lastIndexOf('})();');assert.ok(end>=0);vm.runInContext(text.slice(0,end)+'globalThis.testPaths={'+names.join(',')+'};\n'+text.slice(end),c,{filename:file});return c.testPaths;}

test('progression direct Attacks snapshot concealment bonuses before revealing, including zero damage',()=>{
 for(const armor of [0,99]){const g=game(),{c}=context(g),R=modulePaths(c,'level-progression-3360.js',['directAttack']);const en={name:'Target',hp:20,armor},t=g.tiles['0,0'];t.enemies=[en];
  R.directAttack('Lyra',{en,t},'Progression Attack');assert.equal(en.hp,armor?20:14);assert.equal(S.isConcealed(g.lyra),false);assert.deepEqual(g.lyra.conditions,['Guarded']);}
 const g=game(),{c}=context(g),R=modulePaths(c,'level-progression-3360.js',['directAttack']);R.directAttack('Lyra',null,'No target');R.directAttack('Lyra',{en:{hp:0}},'Defeated target');assert.equal(S.isConcealed(g.lyra),true);
});

test('Banner of Unity applies before Armor on a legacy progression Attack and spends the round only on resolution',()=>{
 for(const first of ['shared','apart','stopped-by-Armor']){
  const g=game(),{c,logs}=context(g);
  c.ascEnemyWorld1074=W;
  g.inventory={Aldric:[{kind:'loot',id:'LT142',qty:1}]};
  if(first==='apart')g.lyra.x=1;
  const target={name:'Legacy target',hp:20,armor:first==='stopped-by-Armor'?99:0};
  const tile=g.tiles[first==='apart'?'1,0':'0,0'];
  tile.enemies=[target];
  const attack=modulePaths(c,'level-progression-3360.js',['directAttack']).directAttack;
  attack('Lyra',null,'Cancelled');
  assert.equal(g.enemyRules1074?.receipts?.bannerAttacks1061?.Lyra,undefined);
  attack('Lyra',{en:target,t:tile},'Legacy Attack');
  assert.equal(target.hp,first==='shared'?13:first==='apart'?14:20);
  assert.equal(g.enemyRules1074.receipts.bannerAttacks1061.Lyra,1);
  assert.equal(logs.filter(line=>line.includes('BANNER OF UNITY')).length,Number(first!=='apart'));
  g.lyra.x=0;target.armor=0;
  const hp=target.hp;
  attack('Lyra',{en:target,t:tile},'Second Attack');
  assert.equal(target.hp,hp-4);
  g.round=2;
  attack('Lyra',{en:target,t:tile},'First Attack of next Round');
  assert.equal(target.hp,hp-9);
 }
});

test('A legacy progression strike sends exact Attack metadata and damage basis through the native Enemy resolver',()=>{
 const g=game(),{c}=context(g),hits=[];
 c.ascEnemyWorld1074=W;
 c.ascStatusRules33627={...S,damage(enemy,amount,attack){
  hits.push({enemy,amount,attack});return W.damageEnemy(g,enemy,amount,attack).damage;
 }};
 g.inventory={Aldric:[{kind:'loot',id:'LT142',qty:1}]};
 const enemy={...W.C.byId.E001,enemyId:'E001',hp:20,maxHp:20,armor:4,conditions:[]};
 const tile=g.tiles['0,0'];tile.enemies=[enemy];
 const attack=modulePaths(c,'level-progression-3360.js',['directAttack']).directAttack;
 attack('Lyra',{en:enemy,t:tile},'Legacy round opener');
 assert.equal(enemy.hp,17);
 assert.equal(hits.length,1);
 assert.deepEqual(JSON.parse(JSON.stringify(hits[0].attack)),{
  attackerId:'Lyra',attackerKind:'hero',isAttack:true,weaponAttack:false,ranged:false,
  damageType:'Physical',equipmentRider1061:false,
 });
 assert.equal(hits[0].amount,3);
 assert.equal(W.bannerAttackBonus(g,'Lyra'),0);
});

test('Q010 Ballista and Gate Attacks reveal and spend one Action, while a destroyed objective does neither',()=>{
 for(const kind of ['ballista','gate','destroyed']){
  const g=game(),q={id:'Q010',counters:{ballistas:kind==='ballista'?[8,8]:[0,8],gateHp:kind==='destroyed'?0:12,gateDefense:4},flags:{q010Setup:true}};
  Object.assign(g.campaign,{currentQuest:'Q010',genericQuest:q});
  g.tiles['0,0'].id='L020';g.lyra.nextAttackBonus=2;
  const result=W.q010AttackFortress(g,'Lyra',{tileKey:'0,0',targetId:kind==='ballista'?'ballista-1':'gate'},{turnHero:'Lyra'});
  assert.equal(g.lyra.actions,kind==='destroyed'?3:2);assert.equal(S.isConcealed(g.lyra),kind==='destroyed');
  if(kind==='destroyed'){assert.match(result.error,/standing/);assert.equal(g.lyra.nextAttackBonus,2);continue}
  assert.equal(result.attack,6);assert.equal(g.lyra.nextAttackBonus,0);
  if(kind==='ballista')assert.equal(q.counters.ballistas[0],4);
  else assert.equal(q.counters.gateHp,10);
 }
});

test('Q010 Banner of Unity consumes only resolved Attacks and tracks the first Attack whether or not the bearer shares the site',()=>{
 const g=game(),q={id:'Q010',counters:{ballistas:[8,8],gateHp:12,gateDefense:4},flags:{q010Setup:true}};
 Object.assign(g.campaign,{currentQuest:'Q010',genericQuest:q});
 g.tiles['0,0'].id='L020';g.hero.x=1;g.inventory={Aldric:[{kind:'loot',id:'LT142',qty:1}]};
 const attack=(targetId,turnHero='Lyra')=>W.q010AttackFortress(g,'Lyra',{tileKey:'0,0',targetId},{turnHero});
 assert.match(attack('ballista-2','Aldric').error,/active Hero/);
 assert.match(attack('elsewhere').error,/standing/);
 assert.equal(W.state(g).receipts.bannerAttacks1061,undefined);
 assert.equal(attack('ballista-2').bannerBonus,0);
 assert.equal(W.state(g).receipts.bannerAttacks1061.Lyra,1);
 g.hero.x=0;
 assert.equal(attack('ballista-2').bannerBonus,0);
 g.round=2;
 assert.equal(attack('ballista-2').bannerBonus,1);
 assert.deepEqual(q.counters.ballistas,[8,1]);
});

test('Q010 returns only the first saved Ballista after the Enemy Phase when the Siege Engineer survives',()=>{
 for(const engineerSurvives of [true,false]){
  const before=game();
  Object.assign(before.campaign,{currentQuest:'Q010',genericQuest:{id:'Q010',flags:{
   q010Setup:true,gateReinforced:true,q010AttackScope1061:undefined},counters:{
   ballistas:[0,0],gateHp:6,gateDefense:2,ballistaRepairUsed:true,ballistaRepairPending:0}}});
  before.campaign.genericQuest.flags.q010AttackScope1061=W.scope(before);
  before.tiles['0,0'].enemies=[{enemyId:'E016',hp:engineerSurvives?1:0}];
  const after=structuredClone(before),q=after.campaign.genericQuest;
  q.counters.ballistaRepairPending=-1;
  q.counters.ballistas=[8,8];
  q.counters.gateHp=12;
  W.preserveQ010Fortress(before,after,{phaseResult:true});
  assert.deepEqual(q.counters.ballistas,[0,0]);assert.equal(q.counters.ballistaRepairPending,0);
  after.round++;
  W.preserveQ010Fortress(before,after,{phaseResult:true});
  assert.deepEqual(q.counters.ballistas,[engineerSurvives?8:0,0]);assert.equal(q.counters.ballistaRepairPending,-1);
  assert.equal(q.counters.gateDefense,engineerSurvives?4:2);
  assert.equal(q.counters.gateHp,6);assert.equal(q.flags.gateReinforced,true);
 }
});

test('Crownstorm chooses up to two visible Heroes after filtering every concealment representation',()=>{
 const g=game();S.breakConcealment(g.heroRuntimeStates.Rowan);S.breakConcealment(g.heroRuntimeStates.Mordren);
 const {c,damage}=context(g),R=modulePaths(c,'campaign2-3330.js',['c2sovereignSurge']);R.c2sovereignSurge();
 assert.deepEqual(damage,[{hero:'Rowan',damage:5},{hero:'Mordren',damage:5}]);assert.equal(g.hp,20);assert.equal(g.lyra.hp,20);
});

test('C56 immediate activation attacks a Bone Servant when every Hero is concealed, then has no Hero target',async()=>{
 const g=game(),en={id:'E106',name:'Immediate enemy',hp:30,attack:0,range:0};g.tiles['0,0'].enemies=[en];g.asc329.bone['0,0']=1;
 const {c,damage}=context(g),R=modulePaths(c,'campaign56-3350.js',['c56ImmediateActivation']);await R.c56ImmediateActivation(en);
 assert.equal(B.pieces(g)[0].hp,1);assert.equal(en.activatedRound,1);assert.equal(damage.length,0);
 B.remove(g,'0,0');await R.c56ImmediateActivation(en);assert.equal(damage.length,0);assert.equal(g.lyra.hp,20);
});

for(const mode of ['accepted','declined','exactly two damage','invalid attacker'])test(`Q051’s paid final Bell Lock resolves Brace with ${mode}`,async()=>{
 const g=game(),card={id:'H001-010',uid:'q051-physical-brace',name:'Brace',speed:'Reaction',cost:2};
 const boss={...W.C.byId.E097,enemyId:'E097',conditions:[]};
 Object.assign(g,{partyHeroes:['Aldric'],heroHand:[card],heroDiscard:[],reactionsUsed:0,actions:3,hp:12,conditions:[]});
 g.tiles={'0,0':{id:'L176',name:'Drowned Bell Vault',revealed:true,edges:{},enemies:[boss]}};
 Object.assign(g.campaign,{currentQuest:'Q051',activeEvent:'WE017',questStatus:{Q051:'Available'},c56Quest:{
  id:'Q051',flags:{revealed:{L176:true},optional:{}},counters:{},objectives:{
   'L176#0':{loc:'L176',hp:0,max:2},'L176#1':{loc:'L176',hp:0,max:2},'L176#2':{loc:'L176',hp:1,max:2},
  }}});
 const {c,damage}=context(g),tasks=[],attackWindows=[],shots=[],elements=new Map();
 const hit=mode==='exactly two damage'?2:4;
 c.Math.random=()=>hit===2?0.2:0.55;
 Object.assign(c,{ascEnemyWorld1074:W,ascEnemyAbilities1074:W.A,ascEnemyBehavior1074:W.B,ascEnemyCatalog1074:W.C,
  heroArmorValue:()=>3,aldricArmor:()=>3,heroCurrentHp:()=>g.hp,controlledHero:()=> 'Aldric',effAttack:enemy=>enemy.attack,
  partyAllDefeated:()=>false,findHandCard:name=>g.heroHand.find(row=>row.name===name),setTimeout:callback=>tasks.push(callback),
  discardHeroCard:used=>{g.heroHand=g.heroHand.filter(row=>row!==used);g.heroDiscard.push(used)},
  enemiesInWeaponRange:()=>mode==='invalid attacker'?[]:[{en:boss}],
  ascGameChoice:{confirm:async({message})=>{attackWindows.push({message,hp:g.hp,actions:g.actions,held:g.heroHand.includes(card)});return mode==='accepted'}},
  aldricCardAttack(enemy){shots.push(enemy);enemy.hp--},
  $(id){if(!elements.has(id))elements.set(id,{classList:{add(){},remove(){}}});return elements.get(id)},
 });
 c.document.readyState='loading';
 const index=source('index.html'),start=index.indexOf('async function reactionWindow('),end=index.indexOf('function allyProtectionWindow(',start);
 vm.runInContext(index.slice(start,end),c);
 vm.runInContext(source('enemy-runtime-v1074.js'),c);
 const path=modulePaths(c,'campaign56-3350.js',['action']);
 tasks.length=0;
 path.action();
 assert.equal(g.actions,2);
 assert.equal(g.campaign.c56Quest.objectives['L176#2'].hp,0);
 assert.equal(tasks.length,1);
 const resolution=tasks.shift()();
 await Promise.resolve();await Promise.resolve();await Promise.resolve();
 assert.equal(elements.get('#useReaction').textContent,'Use Brace — 2 Actions');
 elements.get('#useReaction').onclick();
 await resolution;
 assert.deepEqual(damage,[{hero:'Aldric',damage:hit}]);
 const offered=['accepted','declined'].includes(mode);
 assert.equal(attackWindows.length,Number(offered));
 if(offered){
  assert.match(attackWindows[0].message,/The Attack dealt 4 damage.*Bell-Keeper/);
  assert.deepEqual(attackWindows.map(({hp,actions,held})=>({hp,actions,held})),[{hp:8,actions:0,held:true}]);
 }
 assert.deepEqual(shots,mode==='accepted'?[boss]:[]);
 assert.equal(boss.hp,mode==='accepted'?25:26);
 assert.deepEqual(g.heroHand,[]);
 assert.deepEqual(g.heroDiscard,[card]);
});

for(const [quest,bossId,bossSite,objectiveSite,event] of [
 ['Q051','E097','L176','L176','WE017'],['Q063','E115','L215','L215','WE021'],['Q066','E120','L223','L224','WE022'],
])test(`${quest} paid solo final objective lets Aldric Interpose for Lyra and Brace on the same Attack`,async()=>{
 const g=game(),interpose={id:'H001-009',uid:'finale-interpose',name:'Interpose',speed:'Reaction',cost:1};
 const brace={id:'H001-010',uid:'finale-brace',name:'Brace',speed:'Reaction',cost:2};
 const boss={...W.C.byId[bossId],enemyId:bossId,conditions:[]},distant=bossSite!==objectiveSite,position=Number(distant);
 Object.assign(g,{activeHero:'Lyra',partyHeroes:['Aldric','Lyra'],actions:3,hp:12,conditions:[],hero:{x:position,y:0},
  heroHand:[interpose,brace],heroDiscard:[],reactionsUsed:0,tiles:{'0,0':{id:bossSite,name:bossSite,revealed:true,edges:distant?{E:true}:{},enemies:[boss]}}});
 Object.assign(g.lyra,{x:position,y:0,hp:8,conditions:[],stealth:false});
 if(distant)g.tiles['1,0']={id:objectiveSite,name:objectiveSite,revealed:true,edges:{W:true},enemies:[]};
 const objective=objectiveSite+'#2';
 Object.assign(g.campaign,{currentQuest:quest,activeEvent:event,questStatus:{[quest]:'Available'},c56Quest:{id:quest,counters:{},
  flags:{revealed:{[bossSite]:true,[objectiveSite]:true},optional:{}},objectives:Object.fromEntries([0,1,2].map(i=>
   [objectiveSite+'#'+i,{loc:objectiveSite,hp:Number(i===2),max:2}]))}});
 const {c,damage}=context(g),tasks=[],elements=new Map(),counters=[],shots=[];
 c.Math.random=()=>0.55;
 Object.assign(c,{ascEnemyWorld1074:W,ascEnemyAbilities1074:W.A,ascEnemyBehavior1074:W.B,ascEnemyCatalog1074:W.C,
  heroArmorValue:id=>id==='Aldric'?3:1,aldricArmor:()=>3,heroCurrentHp:id=>S.body(g,id).hp,
  heroCanBeEnemyTarget:id=>S.canEnemyTarget(g,id),findHandCard:name=>g.heroHand.find(row=>row.name===name),
  controlledHero:()=>g.activeHero,partyAllDefeated:()=>false,setTimeout:fn=>tasks.push(fn),effAttack:enemy=>enemy.attack,
  enemyAttackValue322:enemy=>enemy.attack,
  heroCandidates:()=>g.partyHeroes.map((id,order)=>({id,name:id,...S.position(g,id),hp:S.body(g,id).hp,threat:0,order})),
  lyraDeclaredReactionWindow:()=>({}),runtimeHeroReactionWindow:()=>({}),
  discardHeroCard(used){g.heroHand=g.heroHand.filter(row=>row!==used);g.heroDiscard.push(used)},
  enemiesInWeaponRange:()=>distant?[]:[{en:boss}],ascGameChoice:{confirm:async({message})=>{counters.push(message);return true}},
  aldricCardAttack(attacker){shots.push(attacker)},
  $(id){if(!elements.has(id))elements.set(id,{classList:{add(){},remove(){}}});return elements.get(id)},
 });
 c.document.readyState='loading';
 const index=source('index.html'),reaction=index.indexOf('async function reactionWindow('),select=index.indexOf('function chooseEnemyTarget(en,x,y){');
 vm.runInContext(index.slice(reaction,index.indexOf('function lyraConnectedChoices(',reaction))+
  index.slice(select,index.indexOf('const volatileReinforcedClaims1061=',select)),c);
 vm.runInContext(source('enemy-runtime-v1074.js'),c);
 assert.equal(c.chooseEnemyTarget(boss,0,0).id,'Lyra');
 const path=modulePaths(c,'campaign56-3350.js',['action']);tasks.length=0;path.action();
 assert.equal(g.lyra.actions,2);assert.equal(g.campaign.c56Quest.objectives[objective].hp,0);
 assert.equal(tasks.length,1);
 const resolution=tasks.shift()();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(elements.get('#useReaction')?.textContent,'Use Interpose');
 elements.get('#useReaction').onclick();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(elements.get('#useReaction')?.textContent,'Use Brace — 2 Actions');
 assert.equal(g.actions,2);assert.deepEqual(g.heroDiscard,[interpose]);
 elements.get('#useReaction').onclick();
 await resolution;
 const dealt=Math.max(1,4+boss.attack-7);
 assert.deepEqual(damage,[{hero:'Aldric',damage:dealt}]);assert.equal(g.lyra.hp,8);
 assert.equal(g.hp,12-dealt);assert.equal(g.actions,0);assert.deepEqual(g.heroDiscard,[interpose,brace]);
 assert.equal(counters.length,distant||dealt<=2?0:1);
 assert.deepEqual(shots,distant||dealt<=2?[]:[boss]);
});

for(const mode of ['accepted','exactly two damage','lethal','out of range','declined','Interpose for Seraphine'])test(`Legacy Spiderling’s actual Attack resolves Brace with ${mode}`,async()=>{
 const g=game(),card={id:'H001-010',uid:'legacy-spiderling-brace',name:'Brace',speed:'Reaction',cost:2};
 const redirect=mode==='Interpose for Seraphine',interpose={id:'H001-009',uid:'legacy-spiderling-interpose',name:'Interpose',speed:'Reaction',cost:1};
 Object.assign(g,{partyHeroes:['Aldric'],heroHand:[card],heroDiscard:[],reactionsUsed:0,actions:3,
  hp:mode==='lethal'?3:12,conditions:['Vulnerable','Cracked Armor'],seraphine:{}});
 if(redirect){
  g.partyHeroes=['Seraphine','Aldric'];g.heroHand.push(interpose);
  g.seraphine={x:0,y:0,hp:8,maxHp:8,actions:0,conditions:[]};
 }
 g.tiles['0,0'].id='L001';g.tiles['1,0'].id='L003';g.campaign.currentQuest='Q003';
 const mother={...W.C.byId.E023,enemyId:'E023',conditions:[]};
 g.tiles['1,0'].enemies=[mother];
 W.activationStart(g,mother);
 const spider=g.tiles['0,0'].enemies.find(enemy=>enemy.enemyId==='E023_SPIDERLING');
 assert.ok(spider?.summoned1074&&spider.noXp1074&&spider.noLoot1074);
 g.tiles['0,0'].enemies=[];g.tiles['1,0'].enemies=[spider];
 const {c,logs}=context(g),elements=new Map(),attackWindows=[],hits=[],shots=[];
 c.Math.random=()=>mode==='exactly two damage'?0.75:0.95;
 const noop=()=>{};
 Object.assign(c,{ascEnemyWorld1074:W,ascEnemyAbilities1074:W.A,ascEnemyBehavior1074:W.B,ascEnemyCatalog1074:W.C,
  ascStatus33627:{enemyStart:()=>({alive:true}),enemyEnd:noop},mpMode:'local',
  questResolutionEpoch3283:0,expireTimedExposed:noop,enemyStartActivation322:noop,enemyEndActivation322:noop,
  q002EnemyWagonRaid:()=>false,q001GoblinAttacksVillager:()=>false,q003EnemyRange:()=>0,q003EnemyMovePenalty:()=>0,
  hasCond:S.has,isDifficult:()=>false,extraEnemyEntryReactionWindow:noop,lyraEnemyEntryReactionWindow:()=>false,
  heroCanBeEnemyTarget:id=>S.canEnemyTarget(g,id),locationGrantsCover:()=>false,shieldWallRangedBonus:()=>0,
  enemyArmorIgnore322:()=>0,enemyAttackValue322:enemy=>enemy.attack,aldricArmor:()=>S.armorValue(g,3),seraphineArmor:()=>3,
  heroCurrentHp:hero=>S.body(g,hero).hp,controlledHero:()=> 'Aldric',effAttack:enemy=>enemy.attack,
  findHandCard:name=>g.heroHand.find(row=>row.name===name),setTimeout:callback=>callback(),
  sanctuaryReduce:(_hero,amount)=>amount,seraphineIntercession:(_hero,amount)=>amount,
  parryEnemyDamage1061:(_hero,_source,amount)=>amount,
  damageHero(target,amount){hits.push({target:target.id,amount,held:g.heroHand.includes(card)});g.hp=Math.max(0,g.hp-amount)},
  markEnemyHeroDamage:noop,
  enemyAfterDamage322(enemy){if(mode==='out of range'){
   g.tiles['0,0'].enemies=[];g.tiles['1,0'].enemies=[enemy];
  }},
  discardHeroCard:used=>{g.heroHand=g.heroHand.filter(row=>row!==used);g.heroDiscard.push(used)},
  enemiesInWeaponRange:()=>g.tiles['0,0'].enemies.map(en=>({en})),
  ascGameChoice:{confirm:async({message})=>{attackWindows.push({message,hp:g.hp,actions:g.actions,held:g.heroHand.includes(card)});return mode!=='declined'}},
  aldricCardAttack(enemy){shots.push(enemy);enemy.hp--},
  q002EndEnemyPhase:noop,checkQ001Objective:noop,q001EndWorldPhase:noop,checkQ003Objective:noop,q003EndWorldPhase:noop,
  genericQuestEndWorldPhase:noop,partyAllDefeated:()=>g.hp===0,isPartyHero:id=>g.partyHeroes.includes(id),isRuntimeHero:()=>false,
  drawHeroCards:noop,drawSeraphineCards:noop,
  $(id){if(!elements.has(id))elements.set(id,{classList:{add(){},remove(){}}});return elements.get(id)},
 });
 c.document.readyState='loading';
 const index=source('index.html'),windowStart=index.indexOf('async function reactionWindow('),windowEnd=index.indexOf('function lyraConnectedChoices(',windowStart),
  start=index.indexOf('async function endTurn()'),end=index.indexOf('// 3.14.3 — full Hero-card implementation audit',start);
 vm.runInContext(index.slice(windowStart,windowEnd)+index.slice(start,end),c);
 vm.runInContext(source('enemy-runtime-v1074.js'),c);
 c.ascEnemyRuntime1074={...c.ascEnemyRuntime1074,lavaVentRoundEnd:noop};
 assert.equal(c.ascEnemyRuntime1074.handles(spider),false);
 const resolution=c.endTurn();
 await new Promise(resolve=>setImmediate(resolve));
 if(redirect){
  assert.equal(elements.get('#useReaction').textContent,'Use Interpose');
  elements.get('#useReaction').onclick();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(g.actions,2);assert.equal(g.seraphine.hp,8);
 }
 assert.equal(elements.get('#useReaction').textContent,'Use Brace — 2 Actions');
 elements.get('#useReaction').onclick();
 await resolution;
 const dealt=mode==='exactly two damage'||redirect?2:3,offered=['accepted','declined'].includes(mode);
 assert.match(logs.join('\n'),/Spiderling moves to Origin/);
 assert.equal(attackWindows.length,Number(offered));
 if(offered){
  assert.match(attackWindows[0].message,/The Attack dealt 3 damage.*Spiderling/);
  assert.deepEqual(attackWindows.map(({hp,actions,held})=>({hp,actions,held})),[{hp:9,actions:1,held:true}]);
 }
 assert.deepEqual(hits,[{target:'Aldric',amount:dealt,held:true}]);
 assert.deepEqual(shots,mode==='accepted'?[spider]:[]);
 assert.equal(spider.hp,mode==='accepted'?1:2);
 assert.deepEqual(g.heroHand,[]);
 assert.deepEqual(g.heroDiscard,redirect?[interpose,card]:[card]);
});

for(const mode of ['direct','Interpose','Raise Shield'])test(`Q010 Brace protects Aldric against one of two real ranged Ballista Attacks via ${mode}`,async()=>{
 const g=game(),card={id:'H001-010',uid:'q010-ballista-brace',name:'Brace',speed:'Reaction',cost:2};
 const interpose={id:'H001-009',uid:'q010-ballista-interpose',name:'Interpose',speed:'Reaction',cost:1};
 const shield={id:'H001-007',uid:'q010-ballista-shield',name:'Raise Shield',speed:'Reaction',cost:1};
 const redirect=mode==='Interpose',stack=mode==='Raise Shield';
 Object.assign(g,{partyHeroes:['Aldric'],heroHand:[card],heroDiscard:[],reactionsUsed:0,actions:3,hp:12,
  conditions:[],hero:{x:1,y:0},phase:'World Phase'});
 if(redirect){
  g.partyHeroes=['Lyra','Aldric'];g.heroHand.unshift(interpose);
  Object.assign(g.lyra,{x:1,y:0,hp:12,conditions:[],stealth:false});
 }
 if(stack)g.heroHand.unshift(shield);
 g.tiles['0,0'].id='L020';
 Object.assign(g.campaign,{currentQuest:'Q010',questStatus:{Q010:'Available'},
  genericQuest:{id:'Q010',flags:{q010Setup:true},counters:{ballistas:[8,8],gateHp:12,gateDefense:4}}});
 assert.equal(W.q010BallistaShot(g,0).distance,1);
 assert.equal(W.q010BallistaShot(g,0).victim,redirect?'Lyra':'Aldric');
 const objective={tileKey:'0,0',targetId:'ballista-1'};
 assert.match(W.q010AttackFortress(g,'Aldric',objective).error,/active Hero turn/);
 assert.match(W.q010AttackFortress({...g,phase:'Hero Phase',activeHero:'Aldric'},'Aldric',objective).error,/Go to the revealed Goblin Fortress Gate/);
 const {c,damage}=context(g),elements=new Map(),attackWindows=[];
 c.Math.random=()=>0.95;
 Object.assign(c,{ascEnemyWorld1074:W,ascEnemyAbilities1074:W.A,ascEnemyBehavior1074:W.B,ascEnemyCatalog1074:W.C,
  heroArmorValue:id=>id==='Aldric'?3:1,aldricArmor:()=>3,heroCurrentHp:id=>S.body(g,id).hp,
  heroCanBeEnemyTarget:id=>S.canEnemyTarget(g,id),findHandCard:name=>g.heroHand.find(row=>row.name===name),
  questTileEntry:()=>({t:g.tiles['0,0'],x:0,y:0}),q3231:()=>g.campaign.genericQuest,
  heroCandidates:()=>g.partyHeroes.filter(id=>S.canEnemyTarget(g,id)).map(id=>({id,x:1,y:0})),
  Q010_STATS_3231:{ballistaAttack:4,ballistaRange:3},
  discardHeroCard:used=>{g.heroHand=g.heroHand.filter(row=>row!==used);g.heroDiscard.push(used)},
  confirm:prompt=>{attackWindows.push(prompt);return false},prompt:()=> '1',
  $(id){if(!elements.has(id))elements.set(id,{classList:{add(){},remove(){}}});return elements.get(id)},
 });
 c.document.readyState='loading';
 const index=source('index.html'),reaction=index.indexOf('async function reactionWindow('),
  start=index.indexOf('async function q010BallistaFire3231(');
 vm.runInContext(index.slice(reaction,index.indexOf('function lyraConnectedChoices(',reaction))+
  index.slice(start,index.indexOf('const _genericQuestEndWorldPhase3231=',start)),c);
 vm.runInContext(source('enemy-runtime-v1074.js'),c);
 const resolution=c.q010BallistaFire3231();
 await new Promise(resolve=>setImmediate(resolve));
 if(redirect||stack){
  assert.equal(elements.get('#useReaction')?.textContent,redirect?'Use Interpose':'Choose Defensive Reaction');
  elements.get('#useReaction').onclick();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(g.actions,2);
 }
 assert.equal(elements.get('#useReaction')?.textContent,'Use Brace — 2 Actions');
 assert.match(elements.get('#reactionText').innerHTML,/Fortress Gate Ballista 1.*attacking Aldric/);
 elements.get('#useReaction').onclick();
 await resolution;
 const first=redirect?3:stack?2:4;
 assert.deepEqual(damage,[{hero:'Aldric',damage:first},redirect?{hero:'Lyra',damage:9}:{hero:'Aldric',damage:7}]);
 assert.equal(g.hp,12-first-(redirect?0:7));assert.equal(g.actions,redirect||stack?0:1);assert.equal(c.heroArmorValue('Aldric'),3);
 assert.deepEqual(g.heroHand,[]);assert.deepEqual(g.heroDiscard,redirect?[interpose,card]:stack?[shield,card]:[card]);
 assert.deepEqual(g.campaign.genericQuest.counters.ballistas,[8,8]);
 assert.deepEqual(attackWindows,[]);
});

for(const mode of ['Interpose','Interpose survives','Interpose lethal','Raise Shield first','Brace first','Interpose targeting Seraphine',
 'Interpose targeting Mira','Interpose declination targeting Mira','Last Bastion damage transfer'])
test(mode==='Last Bastion damage transfer'?'Last Bastion does not make the Raise Shield target trigger legal':`Brace rechecks the same Attack after ${mode}`,async t=>{
 const gameState=game(),brace={id:'H001-010',uid:'physical-brace',name:'Brace',speed:'Reaction',cost:2};
 const interpose={id:'H001-009',uid:'physical-interpose',name:'Interpose',speed:'Reaction',cost:1};
 const shield={id:'H001-007',uid:'physical-raise-shield',name:'Raise Shield',speed:'Reaction',cost:1};
 const bastion={id:'H001-019',uid:'physical-last-bastion',name:'Last Bastion',speed:'Action',cost:2};
 const redirect=mode.startsWith('Interpose'),lethal=mode==='Interpose lethal',survives=mode==='Interpose survives';
 const otherHero=mode.includes('targeting ')?mode.split(' ').at(-1):null;
 const transfer=mode==='Last Bastion damage transfer',victim=otherHero||(redirect||transfer?'Lyra':'Aldric');
 const first=redirect?interpose:mode==='Raise Shield first'?shield:brace,second=first===brace?shield:brace;
 Object.assign(gameState,{partyHeroes:[...new Set(['Aldric',victim,'Lyra'])],actions:3,hp:lethal?3:12,reactionsUsed:0,conditions:lethal||survives?['Vulnerable']:[],
  heroHand:transfer?[shield,bastion]:[brace,redirect?interpose:shield],heroDiscard:[]});
 gameState.lyra.conditions=[];gameState.lyra.stealth=false;gameState.lyra.hp=8;
 const ally={actions:0,hp:8,maxHp:8,x:0,y:0,conditions:[],stealth:false};
 if(otherHero==='Seraphine')gameState.seraphine=ally;
 if(otherHero==='Mira')gameState.heroRuntimeStates.Mira=ally;
 if(otherHero)gameState.lastBastion=true;
 const enemy={...W.C.byId.E001,enemyId:'E001',enemyUid1074:'real-ordinary-raider',conditions:[]};
 gameState.tiles['0,0'].enemies=[enemy];
 const {c,logs}=context(gameState),elements=new Map(),windows=[],hits=[],counters=[];
 function element(id){
  if(!elements.has(id))elements.set(id,{classList:{add(){},remove(){
   if(id==='#reactionOverlay')windows.push({button:element('#useReaction').textContent,actions:gameState.actions,text:element('#reactionText').innerHTML});
  }}});
  return elements.get(id);
 }
 c.Math.random=()=>0.95;
 Object.assign(c,{W,S,B:W.B,G:()=>gameState,context:en=>W.context(gameState,en),num:value=>Number(value)||0,
  enemyAttack:null,Tower:null,options:()=>({}),ascHealingSummonsRules33627:{sanctuaryArmor:()=>0,divineShieldOffer1061:require('../public/healing-summons-rules-33627.js').divineShieldOffer1061},
  pendingAldricDefenses1061:new WeakSet(),boundObjectiveRoom:()=>false,suppressed:()=>false,locationGrantsCover:()=>false,hasCond:S.has,
  heroCanBeEnemyTarget:id=>S.canEnemyTarget(gameState,id),heroCurrentHp:id=>S.body(gameState,id).hp,
  heroTarget:id=>({id,...S.position(gameState,id)}),effAttack:en=>en.attack,enemyAttackValue322:()=>c.enemyAttack.attack,
  enemyArmorIgnore322:()=>c.enemyAttack.ignore,aldricArmor:()=>S.armorValue(gameState,3+(transfer&&gameState.lastBastion?2:0)),lyraArmor:()=>1,seraphineArmor:()=>1,
  heroArmorValue:id=>id==='Aldric'?S.armorValue(gameState,3):1,
  knightsLongswordRedirect1061:()=>null,arcaneBarrierChoice1061:()=>null,sourceEffects(){},drain(){},lavaVentAfterEnemyAttack(){},
  lyraDeclaredReactionWindow:()=>({}),lyraUncannyAfter1061(){},findHandCard:name=>gameState.heroHand.find(card=>card.name===name),
  runtimeHeroReactionWindow:()=>({}),settleShadowReactions(){},postDamageCounters1061:{},
  sanctuaryReduce:(_hero,amount)=>amount,seraphineIntercession:(_hero,amount)=>amount,
  resolvedHeroDamage(_en,_p,target,amount,meta){
   const body=S.body(gameState,target.id),before=body.hp;
   body.hp=Math.max(0,before-amount);
   hits.push({hero:target.id,amount,held:gameState.heroHand.map(card=>card.id),...(transfer?{actualTarget:meta?.actualTarget}:{})});
   return {before,after:body.hp,dealt:before-body.hp};
  },
  discardHeroCard(card){gameState.heroHand=gameState.heroHand.filter(held=>held!==card);gameState.heroDiscard.push(card)},
  braceCounter(attacker){counters.push(attacker.enemyUid1074)},$:element,prompt:()=>mode==='Brace first'?'2':'1',
  busy:()=>false,alliesAt:()=>['Lyra'],grantInspired(){},drawHeroCards(){},
 });
 const index=source('index.html'),runtime=source('enemy-runtime-v1074.js');
 for(const [input,start,next] of [[index,'const battlefieldAssessmentId1061=','function heroStatuses('],
  [index,'async function reactionWindow(','function lyraConnectedChoices('],
  [runtime,'async function divineShieldChoice1061(','async function knightsLongswordRedirect1061('],
  [runtime,'function aldricDefenseWitness1061(','async function scriptedAldricDefense1061(']])
  vm.runInContext(input.slice(input.indexOf(start),input.indexOf(next,input.indexOf(start))),c);
 if(transfer)c.playAdvancedAldric(bastion);
 const result=c.resolveAttack(enemy,{id:victim,x:0,y:0});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(windows.length,1);
 if(transfer){
  assert.equal(windows[0].button,'Use Last Bastion');
  assert.equal(gameState.actions,1);
  element('#useReaction').onclick();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(windows.length,1);
  await result;
  assert.deepEqual(hits,[{hero:'Aldric',amount:4,held:[shield.id],actualTarget:false}]);
  assert.equal(gameState.actions,1);assert.deepEqual(gameState.heroHand,[shield]);
  assert.deepEqual(gameState.heroDiscard,[bastion]);assert.equal(gameState.lyra.hp,8);
  return;
 }
 assert.equal(windows[0].button,redirect?'Use Interpose':'Choose Defensive Reaction');
 if(mode.includes('declination')){
  element('#declineReaction').onclick();
  await result;
  assert.deepEqual(hits,[{hero:otherHero,amount:8,held:[brace.id,interpose.id]}]);
  assert.equal(gameState.actions,3);
  assert.deepEqual(gameState.heroDiscard,[]);
  assert.equal(gameState.hp,12);
  assert.equal(ally.hp,0);
  return;
 }
 element('#useReaction').onclick();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(windows.length,2);
 assert.equal(windows[1].button,`Use ${second.name} — ${second.cost} Action${second.cost===1?'':'s'}`);
 assert.equal(windows[1].actions,3-first.cost);
 element('#useReaction').onclick();
 await result;
 assert.equal(windows.length,2);
 assert.deepEqual(hits,[{hero:'Aldric',amount:redirect?lethal||survives?3:2:1,held:redirect?[brace.id]:[brace.id,shield.id]}]);
 assert.deepEqual(gameState.heroDiscard,[first,second]);
 assert.equal(gameState.actions,0);assert.equal(gameState.lyra.hp,8);
 if(otherHero)assert.equal(ally.hp,8);
 assert.deepEqual(counters,survives?[enemy.enemyUid1074]:[]);
 if(lethal)assert.equal(gameState.hp,0);
 t.diagnostic(JSON.stringify({mode,spent:[first.id,second.id],windows,hits,logs}));
});

for(const [choice,expected,damage] of [
 ['aldric-first',['Aldric','Vaelis'],2],['vaelis-first',['Vaelis','Aldric'],2],
 ['aldric-only',['Aldric'],4],['vaelis-only',['Vaelis'],4],[null,[],6],
])test(`The same declared Attack honors the chosen solo defense order ${expected.join(' then ')||'with both declined'}`,async()=>{
 const Barrier=require('../public/arcane-barrier-1061.js'),g=game();
 const shield={id:'H001-007',uid:'solo-shared-shield',name:'Raise Shield',speed:'Reaction',cost:1};
 const barrier={id:Barrier.cardId,uid:'solo-shared-barrier',name:'Arcane Barrier',speed:'Reaction',cost:1};
 Object.assign(g,{phase:'World Phase',partyHeroes:['Aldric','Vaelis'],hp:12,actions:1,conditions:[],heroHand:[shield],heroDiscard:[],reactionsUsed:0});
 g.heroRuntimeStates.Vaelis={hp:7,maxHp:7,actions:1,x:0,y:0,conditions:[],hand:[barrier],discard:[]};
 const enemy={...W.C.byId.E001,enemyId:'E001',enemyUid1074:'real-declaration-raider',conditions:[]};
 g.tiles['0,0'].enemies=[enemy];
 const {c}=context(g),elements=new Map(),pickers=[],order=[],hits=[];
 function element(id){
  if(!elements.has(id))elements.set(id,{classList:{add(){},remove(){if(id==='#reactionOverlay')order.push('Aldric');}}});
  return elements.get(id);
 }
 c.Math.random=()=>0.95;
 Object.assign(c,{W,S,B:W.B,G:()=>g,context:en=>W.context(g,en),num:value=>Number(value)||0,enemyAttack:null,Tower:null,
  options:()=>({}),ascHealingSummonsRules33627:{sanctuaryArmor:()=>0,divineShieldOffer1061:require('../public/healing-summons-rules-33627.js').divineShieldOffer1061},pendingAldricDefenses1061:new WeakSet(),
  boundObjectiveRoom:()=>false,suppressed:()=>false,locationGrantsCover:()=>false,hasCond:S.has,
  heroCanBeEnemyTarget:id=>S.canEnemyTarget(g,id),heroCurrentHp:id=>S.body(g,id).hp,
  heroTarget:id=>({id,...S.position(g,id)}),effAttack:en=>en.attack,
  enemyAttackValue322:()=>c.enemyAttack.attack,enemyArmorIgnore322:()=>c.enemyAttack.ignore,
  aldricArmor:()=>3,heroArmorValue:()=>3,ascArcaneBarrier1061:Barrier,knightsLongswordRedirect1061:()=>null,
  arcaneBarrierChoice1061(game,_enemy,hero){order.push('Vaelis');return Barrier.play(game,hero,barrier.uid)},
  finishArcaneBarrier1061(){},sourceEffects(){},drain(){},lavaVentAfterEnemyAttack(){},lyraUncannyAfter1061(){},
  sanctuaryReduce:(_hero,amount)=>amount,seraphineIntercession:(_hero,amount)=>amount,
  resolvedHeroDamage(_enemy,_location,target,amount){
   hits.push({target:target.id,amount});const before=g.hp;g.hp-=amount;return {before,after:g.hp,dealt:amount};
  },findHandCard:name=>g.heroHand.find(card=>card.name===name),
  discardHeroCard(card){g.heroHand=g.heroHand.filter(held=>held!==card);g.heroDiscard.push(card)},
  $:element,ascGameChoice:{choose:async request=>{pickers.push(request);return choice;}},
 });
 const index=source('index.html'),runtime=source('enemy-runtime-v1074.js');
 for(const [input,start,end] of [[index,'async function reactionWindow(','function allyProtectionWindow('],
  [runtime,'async function divineShieldChoice1061(','async function knightsLongswordRedirect1061('],
  [runtime,'function aldricDefenseWitness1061(','async function scriptedAldricDefense1061(']])
  vm.runInContext(input.slice(input.indexOf(start),input.indexOf(end,input.indexOf(start))),c);
 const resolution=c.resolveAttack(enemy,{id:'Aldric',x:0,y:0});
 await new Promise(resolve=>setImmediate(resolve));
 if(expected.includes('Aldric')){
  assert.equal(element('#useReaction').textContent,'Use Raise Shield — 1 Action');
  if(choice==='aldric-first')assert.equal(S.body(g,'Vaelis').actions,1);
  element('#useReaction').onclick();
 }
 await resolution;
 assert.equal(pickers.length,1);
 assert.equal(pickers[0].cancelLabel,'Decline both');
 assert.deepEqual(Array.from(pickers[0].options,option=>option.label),
  ['Raise Shield first','Arcane Barrier first','Only Raise Shield','Only Arcane Barrier']);
 assert.deepEqual(order,expected);assert.deepEqual(hits,[{target:'Aldric',amount:damage}]);
 assert.deepEqual(g.heroDiscard,expected.includes('Aldric')?[shield]:[]);
 assert.deepEqual(S.body(g,'Vaelis').discard,expected.includes('Vaelis')?[barrier]:[]);
 assert.equal(g.actions,expected.includes('Aldric')?0:1);
 assert.equal(S.body(g,'Vaelis').actions,expected.includes('Vaelis')?0:1);
});

test('Q052 pressure can pass concealed Heroes, while a visible Hero or Bone Servant blocks pursuit',()=>{
 for(const blocker of ['concealed','visible','bone']){
  const g=game(),en={enemyId:'E090',name:'Drowned Corsair',hp:8,move:1,range:0};
  const section={hp:3,max:3,loc:'L179'};
  g.phase='World Phase';g.tiles['0,0'].enemies=[en];g.campaign.c56Quest={id:'Q052',objectives:{'L179#0':section}};
  if(blocker==='visible')S.breakConcealment(g);
  if(blocker==='bone')g.asc329.bone['0,0']=1;
  const target=W.q052SectionTarget(g,en);
  if(blocker==='visible'){assert.equal(target,null);continue}
  assert.equal(target.id,'L179#0');
  const plan=W.B.movePlan(W.context(g,en),target);
  assert.deepEqual(plan.path,blocker==='concealed'?['0,0','1,0']:['0,0']);
  if(blocker==='concealed'){
   assert.equal(W.moveUnit(g,{type:'moveEnemy',targetUid:W.uid(g,en),fromKey:'0,0',toKey:'1,0',breakwaterSection:true}),true);
   assert.equal(W.q052AttackSection(g,en).damage,1);
  }else assert.equal(W.q052AttackSection(g,en),null);
  assert.equal(section.hp,blocker==='concealed'?2:3);
 }
});

test('Unyielding Stand cannot redirect onto concealed or Vanish-protected Aldric',()=>{
 const g=game();g.unyielding=true;assert.equal(B.standBonus(g,'Lyra'),1);assert.equal(B.canRedirect(g,'Lyra'),false);
 S.breakConcealment(g);assert.equal(B.canRedirect(g,'Lyra'),true);g.stealth=true;assert.equal(B.canRedirect(g,'Lyra'),false);
 g.stealth=false;g.vanishUntargetable=true;assert.equal(B.canRedirect(g,'Lyra'),false);g.vanishUntargetable=false;g.hp=0;assert.equal(B.canRedirect(g,'Lyra'),false);
});
