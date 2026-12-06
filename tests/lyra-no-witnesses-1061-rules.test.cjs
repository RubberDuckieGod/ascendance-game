'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const S=require('../public/status-rules-33627.js');
const source=name=>fs.readFileSync(path.join(__dirname,'../public',name),'utf8');

function fixture({level=15,remote=false,accept=true,moves=[]}={}){
 const starts=[0,1,2,3],enemy={name:'Goblin Raider',hp:0,armor:0};
 const next={name:'Goblin Champion',hp:12,armor:1};
 const g={phase:'Hero Phase',round:3,activeHero:'Lyra',partyHeroes:['Lyra','Aldric'],party:[],
  campaign:{currentQuest:'Q010'},hero:{x:0,y:0},hp:12,actions:3,conditions:[],
  lyra:{x:0,y:0,hp:8,actions:1,conditions:[]},tiles:Object.fromEntries(starts.map(x=>[x+',0',
   {name:'Road '+x,enemies:x===0?[enemy]:x===2?[next]:[],edges:{}}]))};
 const prompts=[],visited=[],logs=[];
 const c={g,ascStatusDefinitions33628:S.definitions,ascStatusRules33627:S,
  mpMode:remote?'remote':'local',mpRoom:remote?'ROOM':'',creditKill3259:null,
  q002RefreshCaptain:()=>{},q001AfterEnemyDefeat:()=>{},log:line=>logs.push(line),
  ascHealingSummonsRules33627:{divineResolve:()=>{}},isPartyHero:h=>g.partyHeroes.includes(h),
  heroDisplayName:h=>h,heroLevel:h=>h==='Lyra'?level:1,heroDefeated:h=>S.body(g,h).hp<=0,
  heroPos:h=>S.position(g,h),heroAttackDisplay:()=>4,effArmor:en=>en.armor,
  key:(x,y)=>x+','+y,neighbors:x=>x<3?[{x:x+1,y:0}]:[],enterHeroLocation:(h,x,y)=>{
   Object.assign(S.position(g,h),{x,y});visited.push(x);
  },chooseWeaponTarget:h=>{
   assert.ok(g.heroKills3259.Lyra>0,'the paid kill is credited before the follow-up');
   const t=g.tiles[S.position(g,h).x+',0'];
   return t.enemies.includes(next)?{en:next,t}:null;
  },clearHiddenOnAttack:h=>S.breakConcealment(S.body(g,h)),livingEnemies:t=>t.enemies.filter(en=>en.hp>0),
  confirm:message=>{prompts.push(message);return accept},prompt:()=>moves.shift()??null,
  render:()=>{},mpScheduleState:()=>{},document:{readyState:'complete'},setTimeout:()=>{}};
 c.window=c;
 vm.createContext(c);
 const levelCode=source('level-progression-3360.js');
 const close=levelCode.lastIndexOf('})();');
 vm.runInContext(levelCode.slice(0,close)+'window.ascLevel3360={afterLocalKill,used};\n'+levelCode.slice(close),c);
 const html=source('index.html'),begin=html.indexOf('  function recordKill32521(');
 const end=html.indexOf('  creditKill3259=recordKill32521;',begin)+'  creditKill3259=recordKill32521;'.length;
 assert.ok(begin>=0&&end>begin);
 vm.runInContext('(function(){'+html.slice(begin,end)+'})();',c);
 return {c,g,enemy,next,prompts,visited,logs};
}

test('the actual local defeat recorder offers No Witnesses once and credits the original Hero before moving or striking',()=>{
 const {c,g,enemy,next,prompts,visited}=fixture({moves:['1','1','1']});
 assert.equal(c.creditKill3259('Lyra',enemy,'Basic Attack'),true);
 assert.deepEqual(visited,[1,2]);
 assert.equal(g.heroKills3259.Lyra,1);
 assert.equal(next.hp,9);assert.equal(g.lyra.actions,1);
 assert.equal(c.ascLevel3360.used('Lyra','noWitnesses'),true);
 assert.equal(c.creditKill3259('Lyra',enemy,'duplicate'),false);
 const nextDefeat={name:'Another Goblin',hp:0};
 c.creditKill3259('Lyra',nextDefeat,'Basic Attack');
 assert.equal(prompts.length,1);assert.equal(g.heroKills3259.Lyra,2);assert.equal(next.hp,9);
});

test('a declined offer preserves the quest use and unrelated or ineligible kills still receive ordinary credit',()=>{
 const eligible=fixture({accept:false});
 assert.equal(eligible.c.creditKill3259('Lyra',eligible.enemy,'Basic Attack'),true);
 assert.equal(eligible.c.ascLevel3360.used('Lyra','noWitnesses'),false);
 assert.equal(eligible.prompts.length,1);
 for(const options of [{level:14},{remote:true},{}]){
  const {c,g,enemy,next,prompts}=fixture(options),hero=options.level||options.remote?'Lyra':'Aldric';
  assert.equal(c.creditKill3259(hero,enemy,'Basic Attack'),true);
  assert.equal(prompts.length,0);assert.equal(g.heroKills3259[hero],1);assert.equal(next.hp,12);
 }
});
