'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const S=require('../public/status-rules-33627.js');
const W=require('../public/enemy-world-v1074.js'),A=require('../public/enemy-hero-attack-v1074.js');
const source=name=>fs.readFileSync(path.join(__dirname,'../public',name),'utf8');
const enemyRuntime=source('enemy-runtime-v1074.js');
const moveQuote=enemyRuntime.slice(enemyRuntime.indexOf('function availableMovementActions('),enemyRuntime.indexOf('function wrapMove('));

function fixture({level=15,remote=false,accept=true,moves=[],token=false,weapon=null,nextAt=2,activeHero='Lyra',spent=false,
 twoTargets=false,select=()=>null,actions=1,onEntry=()=>{},entryPending=()=>false,freeMove=true}={}){
 const starts=[0,1,2,3],enemy={name:'Goblin Raider',hp:0,armor:0};
 const next={name:'Goblin Champion',hp:12,armor:1},spare={name:'Goblin Scout',hp:9,armor:1};
 const g={phase:'Hero Phase',round:3,activeHero,partyHeroes:['Lyra','Aldric'],party:[],
  campaign:{currentQuest:'Q010'},hero:{x:0,y:0},hp:12,actions:3,conditions:[],
  equipped:{Lyra:{Weapon:weapon,Accessory:token?['EQ143']:[]}},
  lyra:{x:0,y:0,hp:8,actions,conditions:[]},tiles:Object.fromEntries(starts.map(x=>[x+',0',
   {name:'Road '+x,enemies:[...(x===0?[enemy]:[]),...(x===nextAt?[next,...(twoTargets?[spare]:[])]:[])],edges:{E:x<3,W:x>0}}]))};
 if(spent)W.recordStarterAttackBonuses(g,'Lyra',['EQ143'],'earlier-paid-attack');
 const offers=[],moveOffers=[],targets=[],visited=[],logs=[];
 const c={g,ascStatusDefinitions33628:S.definitions,ascStatusRules33627:S,
  ...(token?{ascEnemyWorld1074:W,ascEnemyHeroAttack1074:A}:{}),
  mpMode:remote?'remote':'local',mpRoom:remote?'ROOM':'',creditKill3259:null,
  q002RefreshCaptain:()=>{},q001AfterEnemyDefeat:()=>{},log:line=>logs.push(line),
  ascHealingSummonsRules33627:{divineResolve:()=>{}},isPartyHero:h=>g.partyHeroes.includes(h),
  controlledHero:()=>g.activeHero,mpCanControl:()=>true,heroMayMoveFree33621:()=>freeMove,
  pLoc:null,pSearch:null,pEnc:null,ascFirstVisitRuntime1061:{holdsEntry:(game,hero,key)=>entryPending(key)},
  heroDisplayName:h=>h,heroLevel:h=>h==='Lyra'?level:1,heroDefeated:h=>S.body(g,h).hp<=0,
  heroPos:h=>S.position(g,h),heroAttackDisplay:()=>4,effArmor:en=>en.armor,
  key:(x,y)=>x+','+y,neighbors:x=>x<3?[{x:x+1,y:0}]:[],enterHeroLocation:(h,x,y)=>{
   const from=W.key(S.position(g,h));
   Object.assign(S.position(g,h),{x,y});visited.push(x);
   if(token)W.heroMoved(g,h,from,{scoutCompass:false});
   onEntry(c,x);
  },enemiesInWeaponRange:h=>{
   assert.ok(g.heroKills3259.Lyra>0,'the paid kill is credited before the follow-up');
   const t=g.tiles[S.position(g,h).x+',0'];
   return t.enemies.filter(en=>en.hp>0).map(en=>({en,t}));
  },clearHiddenOnAttack:h=>S.breakConcealment(S.body(g,h)),livingEnemies:t=>t.enemies.filter(en=>en.hp>0),
  ascGameChoice:{confirm:offer=>{offers.push(offer);return Promise.resolve(accept)},choose:offer=>{
   if(offer.cancelLabel==='Stop Moving'){
    moveOffers.push(offer);
    const selection=moves.shift();
    return Promise.resolve(typeof selection==='function'?selection(offer):selection??null);
   }
   targets.push(offer);
   return Promise.resolve(select(offer));
  }},
  AbortController,setInterval,clearInterval,
  render:()=>{},mpScheduleState:()=>{},document:{readyState:'complete'},setTimeout:(fn,delay)=>{
   if(fn.name!=='install')return setTimeout(fn,delay);
  }};
 c.window=c;
 vm.createContext(c);
 c.ascEnemyRuntime1074={owesAldricDefeatCredit1061:()=>false,localFreeMoveQuote1061:vm.runInContext(`(function(W,S){
  const G=()=>g,online=()=>mpMode==='remote',moving=null,num=value=>Number(value)||0;
  ${moveQuote}
  return localFreeMoveQuote1061;
 })(worldRules,statusRules)`,Object.assign(c,{worldRules:W,statusRules:S}))};
 const levelCode=source('level-progression-3360.js');
 const close=levelCode.lastIndexOf('})();');
 vm.runInContext(levelCode.slice(0,close)+'window.ascLevel3360={afterLocalKill,used,localNoWitnessesPending,waitForLocalNoWitnesses};\n'+levelCode.slice(close),c);
 const html=source('index.html'),begin=html.indexOf('  function recordKill32521(');
 const end=html.indexOf('  creditKill3259=recordKill32521;',begin)+'  creditKill3259=recordKill32521;'.length;
 assert.ok(begin>=0&&end>begin);
 vm.runInContext('(function(){'+html.slice(begin,end)+'})();',c);
 return {c,g,enemy,next,spare,offers,moveOffers,targets,visited,logs,settle:()=>c.ascLevel3360.waitForLocalNoWitnesses(g)};
}

test('the actual local defeat recorder offers No Witnesses once and credits the original Hero before moving or striking',async()=>{
 const {c,g,enemy,next,offers,moveOffers,visited,settle}=fixture({moves:['1,0','2,0','3,0']});
 assert.equal(c.creditKill3259('Lyra',enemy,'Basic Attack'),true);
 assert.equal(c.ascLevel3360.localNoWitnessesPending(g,'Lyra'),true);
 assert.equal(c.ascLevel3360.used('Lyra','noWitnesses'),false);
 assert.equal(g.heroKills3259.Lyra,1);
 assert.equal(offers[0].acceptLabel,'Take No Witnesses');
 assert.equal(offers[0].declineLabel,'Decline No Witnesses');
 await settle();
 assert.equal(c.ascLevel3360.localNoWitnessesPending(g,'Lyra'),false);
 assert.deepEqual(visited,[1,2]);
 assert.deepEqual(moveOffers.map(row=>Array.from(row.options,option=>option.label)),[['Move to Road 1'],['Move to Road 2']]);
 assert.equal(g.heroKills3259.Lyra,1);
 assert.equal(next.hp,9);assert.equal(g.lyra.actions,1);
 assert.equal(c.ascLevel3360.used('Lyra','noWitnesses'),true);
 assert.equal(c.creditKill3259('Lyra',enemy,'duplicate'),false);
 const nextDefeat={name:'Another Goblin',hp:0};
 c.creditKill3259('Lyra',nextDefeat,'Basic Attack');
 assert.equal(offers.length,1);assert.equal(g.heroKills3259.Lyra,2);assert.equal(next.hp,9);
});

test('a declined offer preserves the quest use and unrelated or ineligible kills still receive ordinary credit',async()=>{
 const eligible=fixture({accept:false});
 assert.equal(eligible.c.creditKill3259('Lyra',eligible.enemy,'Basic Attack'),true);
 await eligible.settle();
 assert.equal(eligible.c.ascLevel3360.used('Lyra','noWitnesses'),false);
 assert.equal(eligible.offers.length,1);
 for(const options of [{level:14},{remote:true},{}]){
  const {c,g,enemy,next,offers}=fixture(options),hero=options.level||options.remote?'Lyra':'Aldric';
  assert.equal(c.creditKill3259(hero,enemy,'Basic Attack'),true);
  assert.equal(offers.length,0);assert.equal(g.heroKills3259[hero],1);assert.equal(next.hp,12);
 }
});

test('the chosen named Enemy receives the free Basic Attack after Lyra spends her last paid Action',async()=>{
 const {c,g,enemy,next,spare,targets,settle}=fixture({moves:['1,0','2,0'],twoTargets:true,actions:0,select:()=> '1'});
 c.creditKill3259('Lyra',enemy,'Basic Attack');
 await settle();
 assert.deepEqual(Array.from(targets[0].options,option=>option.label),['Goblin Champion','Goblin Scout']);
 assert.equal(targets[0].cancelLabel,'Skip Attack');
 assert.equal(next.hp,12);
 assert.equal(spare.hp,6);
 assert.equal(g.lyra.actions,0);
});

test('a Quest change while accepting the named offer preserves the original Quest use',async()=>{
 let accept;
 const {c,g,enemy,next,visited,settle}=fixture({accept:new Promise(resolve=>{accept=resolve}),moves:['1,0','2,0']});
 c.creditKill3259('Lyra',enemy,'Basic Attack');
 const completion=settle();
 const originalUse=g.campaign.levelRuntime3360.hero.Lyra.used;
 g.campaign.currentQuest='Q011';
 accept(true);
 await completion;
 assert.equal(originalUse.noWitnesses,undefined);
 assert.equal(c.ascLevel3360.used('Lyra','noWitnesses'),false);
 assert.deepEqual(visited,[]);
 assert.equal(next.hp,12);
});

for(const change of ['target','turn','location'])test(`No Witnesses rejects a stale ${change} while the target chooser is open`,async()=>{
 let resolve,opened;
 const ready=new Promise(r=>{opened=r});
 const {c,g,enemy,next,spare,settle}=fixture({moves:['1,0','2,0'],twoTargets:true,select:()=>new Promise(r=>{resolve=r;opened()})});
 c.creditKill3259('Lyra',enemy,'Basic Attack');
 const completion=settle();
 await ready;
 if(change==='target')g.tiles['2,0'].enemies=[next];
 if(change==='turn')g.activeHero='Aldric';
 if(change==='location')g.lyra.x=3;
 resolve('1');
 await completion;
 assert.equal(c.ascLevel3360.used('Lyra','noWitnesses'),true);
 assert.equal(next.hp,12);
 assert.equal(spare.hp,9);
 assert.equal(g.lyra.actions,1);
});

test('Stop Moving leaves the free Basic Attack at the current Location after one Move',async()=>{
 const {c,g,enemy,next,moveOffers,visited,settle}=fixture({moves:['1,0',null],nextAt:1,actions:0});
 c.creditKill3259('Lyra',enemy,'Basic Attack');
 await settle();
 assert.deepEqual(visited,[1]);
 assert.equal(moveOffers[1].cancelLabel,'Stop Moving');
 assert.equal(next.hp,9);
 assert.equal(g.lyra.actions,0);
});

test('a Hero who cannot gain a free Move can still make a Basic Attack in place',async()=>{
 const {c,g,enemy,next,moveOffers,visited,settle}=fixture({freeMove:false,nextAt:0,actions:0});
 c.creditKill3259('Lyra',enemy,'Basic Attack');
 await settle();
 assert.equal(moveOffers.length,0);
 assert.deepEqual(visited,[]);
 assert.equal(next.hp,9);
 assert.equal(g.lyra.actions,0);
});

test('the real free-movement quote omits a blocked connection and retains the in-place Basic Attack',async()=>{
 const {c,g,enemy,next,moveOffers,visited,settle}=fixture({nextAt:0,actions:0});
 g.blockedConnections={'0,0>1,0':true};
 c.creditKill3259('Lyra',enemy,'Basic Attack');
 await settle();
 assert.equal(moveOffers.length,0);
 assert.deepEqual(visited,[]);
 assert.equal(next.hp,9);
 assert.equal(g.lyra.actions,0);
});

test('No Witnesses waits for both the First Visit Encounter and its automatic arrival choice',async()=>{
 let entered,arrival=true;
 const entry=new Promise(resolve=>{entered=resolve});
 const {c,g,enemy,next,moveOffers,visited,settle}=fixture({moves:['1,0','2,0'],
  onEntry:(context,x)=>{if(x===1){context.pEnc={source:'First Visit'};entered()}},entryPending:key=>key==='1,0'&&arrival});
 c.creditKill3259('Lyra',enemy,'Basic Attack');
 const completion=settle();
 await entry;
 assert.deepEqual(visited,[1]);
 assert.equal(moveOffers.length,1);
 assert.equal(next.hp,12);
 c.pEnc=null;
 await new Promise(resolve=>setTimeout(resolve,60));
 assert.equal(moveOffers.length,1);
 assert.equal(c.ascLevel3360.localNoWitnessesPending(g,'Lyra'),true);
 arrival=false;
 await completion;
 assert.deepEqual(visited,[1,2]);
 assert.equal(next.hp,9);
});

test('the Move choice cannot use a destination that becomes unrevealed before selection',async()=>{
 let select,opened;
 const ready=new Promise(resolve=>{opened=resolve});
 const {c,g,enemy,next,visited,settle}=fixture({moves:[()=>new Promise(resolve=>{select=resolve;opened()})]});
 c.creditKill3259('Lyra',enemy,'Basic Attack');
 const completion=settle();
 await ready;
 g.tiles['1,0'].faceDown=true;
 select('1,0');
 await completion;
 assert.deepEqual(visited,[]);
 assert.equal(next.hp,12);
});


for(const [name,options,bonus] of [
 ['when Lyra moves before the melee Basic',{moves:['1,0','2,0']},1],
 ['with no Move',{moves:[null],nextAt:0},0],
 ['when Lyra fires a ranged Weapon in the same Location',{moves:['1,0','2,0'],weapon:'EQ045'},0],
 ['after the Round bonus is already spent',{moves:['1,0','2,0'],spent:true},0],
 ['outside Lyra’s active turn',{moves:['1,0','2,0'],activeHero:'Aldric'},0],
])test(`EQ143 No Witnesses settles the exact Tempo use ${name}`,async()=>{
 const {c,g,enemy,next,logs,settle}=fixture({token:true,...options});
 assert.equal(c.creditKill3259('Lyra',enemy,'Basic Attack'),true);
 await settle();
 assert.equal(g.lyra.actions,1);
 assert.equal(next.hp,9-bonus);
 assert.equal(c.ascLevel3360.used('Lyra','noWitnesses'),true);
 const receipt=g.enemyRules1074?.receipts?.starterAttackBonuses1061?.Lyra?.EQ143;
 assert.equal(receipt?.round,bonus||options.spent?3:undefined);
 if(options.spent)assert.equal(receipt.eventId,'earlier-paid-attack');
 assert.equal(logs.filter(line=>line.includes("Duelist's Token")).length,bonus);
});
