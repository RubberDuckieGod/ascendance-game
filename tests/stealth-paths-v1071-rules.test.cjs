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

test('Q010 ballista and gate Attacks reveal and spend one Action, while an already destroyed objective does neither',()=>{
 // This inline function is executed, not checked for particular source text.
 const html=source('index.html'),begin=html.indexOf('function q010ObjectiveAttack3231('),end=html.indexOf('\nfunction q012BannerAction3231(',begin);assert.ok(begin>=0&&end>begin);
 for(const kind of ['ballista','gate','destroyed']){const g=game(),{c}=context(g),q={counters:{ballistas:kind==='ballista'?[8,8]:[0,0],gateHp:kind==='destroyed'?0:12,gateDefense:4},flags:{}};
  Object.assign(c,{q3231:()=>q,Q010_STATS_3231:{ballistaDefense:2,ballistaHp:8,gateDefense:4,gateDefenseAfterBallistas:2,gateHp:12},spawnQuestEnemies:()=>{},enemyId322:en=>en.id});
  vm.runInContext(html.slice(begin,end),c);c.q010ObjectiveAttack3231('Lyra',g.tiles['0,0']);
  assert.equal(g.lyra.actions,kind==='destroyed'?3:2);assert.equal(S.isConcealed(g.lyra),kind==='destroyed');
  if(kind==='ballista')assert.equal(q.counters.ballistas[0],4);if(kind==='gate')assert.equal(q.counters.gateHp,10);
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
