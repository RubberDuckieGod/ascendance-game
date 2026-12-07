'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm');
const Cloak=require('../public/cloak-vanish-1061.js'),World=require('../public/enemy-world-v1074.js');
const Move=require('../public/quick-strike-rules-1061.js');
const Status=require('../public/status-rules-33627.js'),copies=require('../public/equipment-instances-1061.js');
const runtime=fs.readFileSync(require.resolve('../public/enemy-runtime-v1074.js'),'utf8');
const cloakRuntime=runtime.slice(runtime.indexOf('async function ordinarySoloCloakVanish1061('),runtime.indexOf('async function legendaryBastionRetaliation1061('));
function setup(){
 const enemy={workbookId:'E001',roomEnemyId3301:'Goblin',encounterToken:'first-travel',hp:6};
 const tile=(id,name,edges)=>({id,name,edges,revealed:true,visited:true,enemies:[]});
 const game={partyHeroes:['Aldric','Lyra'],phase:'World Phase',round:2,hp:12,hero:{x:1,y:0},actions:1,conditions:[],
  lyra:{hp:6,x:0,y:0,actions:2,conditions:[]},equipped:{Lyra:{Accessory:['EQ108']},Aldric:{Accessory:[]}},
  [copies.field]:{Lyra:{'Accessory:0':{id:'EQ108',instanceId:'physical-cloak'}}},
  campaign:{currentQuest:'Q001',activeEvent:'WE001',instanceId32537:'cloak-solo',day:1},
  tiles:{'0,0':{...tile('L000','Origin',{N:1,E:1,S:1,W:1}),enemies:[enemy]},
   '0,-1':tile('L001','Forest Path',{S:1}),'-1,0':tile('L002','Ancient Pine',{E:1}),
   '0,1':{...tile('L003','Unrevealed Glen',{N:1}),revealed:false},'1,0':{...tile('L004','Sealed Track',{W:1}),sealed:true}},
  blockedConnections:{'0,0>-1,0':true}};
 return {game,enemy};
}
function local(game,select,enemy){
 const pick=[],messages=[],visits=[],processed=[];
 const ctx={G:()=>game,S:Status,W:World,log:line=>messages.push(line),heroDisplayName:hero=>hero,options:opts=>opts,
  triggerFirstVisitIfEligible:(tile,x,y,hero)=>visits.push([tile.id,x,y,hero]),
  heroCurrentHp:hero=>Status.body(game,hero).hp,enemyAttack:{en:enemy,targetId:'Lyra',meta:{melee:true}},
  settleCloseGuardAttack1061:()=>{},boneProtectionWindow1071:(_g,_e,_h,amount)=>amount,
  temporalStasisWindow1061:()=>null,damageHero:(target,amount)=>{Status.body(game,target.id).hp-=amount},
  suppressed:()=>false,settleShadowReactions:()=>{},boundObjectiveRoom:()=>false,online:()=>false,
  lyraAcrobaticEscape1061:()=>false,queueStormwoven:()=>false,markEnemyHeroDamage:()=>{},handles:()=>true,
  standFirmEnemyDamage1061:()=>false,enemyAfterDamage322:(_e,_p,_t,_d,context)=>processed.push(context?.vanishManaged1061),
  legendaryBastionRetaliation1061:()=>{},lastCitadelReaction1061:()=>{},
  window:{ascCloakVanish1061:Cloak,ascQuickStrike1061:Move,ascBattlefieldSupport1071:{noteHoldLineAttack:()=>{}},
   ascHealingSummonsRules33627:{aegisFloor:()=>0},ascGameChoice:{choose:async options=>{
   pick.push(JSON.parse(JSON.stringify(options)));return select;
  }}}};
 vm.runInNewContext(cloakRuntime,ctx);
 return {finish:ctx.ordinarySoloCloakVanish1061,applyDamage:ctx.resolvedHeroDamage,pick,messages,visits,processed};
}

test('EQ108 typed solo damage offers Stay and only the connected named destination, keeping Hidden through the actual Move',async()=>{
 const {game,enemy}=setup(),routine=local(game,'0,-1',enemy);
 assert.equal(Cloak.copyId(game,'Lyra'),'physical-cloak');
 assert.equal(Cloak.offer(game,'Aldric',enemy,12,11),null);
 assert.equal(Status.canEnemyTarget(game,'Lyra'),true);
 game.lyra.hp=8;
 const hit=await routine.applyDamage(enemy,{x:0,y:0},{id:'Lyra'},2);
 assert.equal(hit.dealt,2);
 assert.deepEqual(routine.processed,[true]);
 assert.deepEqual(routine.pick.map(picker=>picker.options),[[{id:'stay',label:'Stay here'},{id:'0,-1',label:'Forest Path'}]]);
 assert.deepEqual([game.lyra.x,game.lyra.y,game.lyra.actions],[0,-1,2]);
 assert.equal(Status.has(game.lyra,'Hidden'),true);
 assert.equal(Status.canEnemyTarget(game,'Lyra'),false);
 assert.equal(game.lyra.statusDurations33628.Hidden.source,'equipment:EQ108');
 assert.deepEqual(routine.visits,[['L001',0,-1,'Lyra']]);
 const copy=JSON.parse(JSON.stringify(game));
 Status.breakConcealment(copy.lyra);copy.lyra.hp=5;
 assert.equal(Cloak.begin(copy,'Lyra',enemy,6,5),null);
 assert.ok(Cloak.begin(copy,'Lyra',{...enemy,encounterToken:'second-travel'},6,5));
 assert.equal(Status.has(copy.lyra,'Hidden'),true);
});

test('EQ108 grants Hidden without moving when staying, a movement status blocks the route, or a Scenario stops movement',async()=>{
 for(const restriction of ['stay','Rooted','Scenario','closed edge']){
  const {game,enemy}=setup();
  if(restriction==='Rooted')game.lyra.conditions.push('Rooted');
  if(restriction==='Scenario')game.lyra.locationMovementEndedRound=game.round;
  if(restriction==='closed edge')game.tiles['0,-1'].edges.S={open:false};
  const routine=local(game,'stay');
  await routine.finish(game,enemy,'Lyra',8,6);
  assert.equal(Status.has(game.lyra,'Hidden'),true,restriction);
  assert.equal(game.lyra.actions,2,restriction);
  assert.deepEqual([game.lyra.x,game.lyra.y],[0,0],restriction);
  assert.equal(routine.pick.length,Number(restriction==='stay'),restriction);
  assert.ok(Cloak.spent(game,'Lyra',enemy));
 }
});

test('EQ108 zero, stale and defeated damage do not spend the physical Cloak and an old same-Encounter use is respected',()=>{
 const {game,enemy}=setup();
 assert.equal(Cloak.begin(game,'Lyra',enemy,6,6),null);
 assert.equal(Cloak.begin(game,'Lyra',enemy,8,5),null);
 assert.equal(Cloak.begin(game,'Lyra',enemy,6,0),null);
 assert.equal(game[Cloak.field],undefined);
 game.lyra.equipmentLoot33612={'eq108:enc':'Q001:1:0'};
 assert.equal(Cloak.begin(game,'Lyra',enemy,8,6),null);
 game.activeEncounter320={token:'fresh'};
 assert.ok(Cloak.begin(game,'Lyra',enemy,8,6));
 assert.equal(Cloak.begin(game,'Lyra',enemy,8,6),null);
});

function poisonedActivation(health,conditions,{livingEnemy=true}={}){
 const {game,enemy}=setup();
 game.phase='Hero Phase';
 game.activeEncounter320={id:'EN005',token:enemy.encounterToken};
 if(!livingEnemy)enemy.hp=0;
 Object.assign(game.lyra,{hp:health,maxHp:10,conditions});
 return {game,enemy};
}
function startWithCloak(game,{token='poison-turn',preventPoison=false}={}){
 const observations=[],uses=[];
 const out=Status.heroStart(game,'Lyra',{token,baseActions:3,maxHp:10,
  beforeStatusDamage:(status,value)=>preventPoison&&status==='Poisoned'?0:value,
  afterStatusDamage:(status,before,after)=>{
   if(Cloak.blockedPoisonedVanish(game,'Lyra',status,before,after))uses.push({status,before,after});
   observations.push({status,before,after});
  },
 });
 return {out,observations,uses};
}

test('EQ108 blocked normal Poisoned start uses the exact surviving hit before recovery and preserves the Action grant',()=>{
 const {game,enemy}=poisonedActivation(6,['Poisoned','Regenerating','Rooted']);
 const settled=startWithCloak(game);
 assert.deepEqual(settled.observations,[{status:'Poisoned',before:6,after:5}]);
 assert.deepEqual(settled.uses,settled.observations);
 assert.deepEqual(settled.out.events.map(event=>[event.status,event.kind,event.amount]),[
  ['Poisoned','damage',1],['Regenerating','heal',1],
 ]);
 assert.equal(game.lyra.hp,6);
 assert.equal(settled.out.actions,3);
 assert.deepEqual([game.lyra.x,game.lyra.y],[0,0]);
 assert.ok(Status.has(game.lyra,'Hidden'));
 assert.ok(Cloak.spent(game,'Lyra',enemy));
 const loaded=JSON.parse(JSON.stringify(game));
 Status.breakConcealment(loaded.lyra);
 const next=startWithCloak(loaded,{token:'later-poison-turn'});
 assert.equal(next.observations.length,1);
 assert.deepEqual(next.uses,[]);
 assert.ok(!Status.has(loaded.lyra,'Hidden'));
});

test('EQ108 blocked Poisoned ignores earlier Bleeding, prevention, defeat, and stale or unavailable Encounter scope',()=>{
 const ordered=poisonedActivation(6,['Bleeding','Poisoned','Regenerating','Rooted']).game;
 const started=startWithCloak(ordered);
 assert.deepEqual(started.observations,[{status:'Bleeding',before:6,after:5},{status:'Poisoned',before:5,after:4}]);
 assert.deepEqual(started.uses,[{status:'Poisoned',before:5,after:4}]);
 assert.equal(ordered.lyra.hp,5);

 const protectedGame=poisonedActivation(6,['Bleeding','Poisoned','Regenerating','Rooted']).game;
 const protectedResult=startWithCloak(protectedGame,{preventPoison:true});
 assert.deepEqual(protectedResult.observations,[{status:'Bleeding',before:6,after:5}]);
 assert.deepEqual(protectedResult.uses,[]);
 assert.equal(protectedGame[Cloak.field],undefined);

 for(const missing of ['no token','empty token','lethal','unworn','legal move']){
  const conditions=['Poisoned',...(missing!=='legal move'?['Rooted']:[])];
  const {game}=poisonedActivation(missing==='lethal'?1:6,conditions,{livingEnemy:missing!=='empty token'});
  if(missing==='no token')delete game.activeEncounter320;
  if(missing==='unworn')game.equipped.Lyra.Accessory=[];
  assert.deepEqual(startWithCloak(game).uses,[],missing);
  assert.equal(game[Cloak.field],undefined,missing);
 }
});
