'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../public/enemy-catalog-v1074.js'),B=require('../public/enemy-behavior-v1074.js');
function board(keys=['0,0','1,0','2,0','3,0','4,0']){const out={};for(const key of keys)out[key]={id:'ROAD'+key,name:'Road',terrain:'Road',traits:[],objectives:[],edges:[]};for(const [key,t]of Object.entries(out)){const [x,y]=key.split(',').map(Number);for(const [dx,dy]of [[0,-1],[1,0],[0,1],[-1,0]]){const next=(x+dx)+','+(y+dy);if(out[next])t.edges.push({key:next,blocked:false})}}return out}
function enemy(id,key='0,0',extra={}){const r=C.get(id);return {...r,id,uid:id+'-one',key,conditions:[],state:{},...extra}}
function hero(id,key,hp=8,extra={}){return {id,key,hp,maxHp:8,attack:4,armor:1,threat:0,actions:3,range:0,conditions:[],...extra}}
function ctx(id,heroes=[],extra={}){const en=enemy(id);return {enemy:en,heroes,enemies:[en],tiles:board(),round:4,phase:'World Phase',quest:'Q003',...extra}}
function chosen(c){return B.chooseTarget(c)?.id||null}

test('catalog preserves exact v10.59 source and the changed Ability text, including Reach and mixed attacks',()=>{
 assert.equal(C.rows.length,125);assert.equal(C.source.sha256,'bfbfc744b657a74422c53830d503adf32356d1a7b4701034a4985b9e5d36eb0b');
 assert.equal(C.get('E001').behaviorText,'Target nearest Hero; move by shortest path; attack nearest; continue advancing.');
 assert.equal(C.get('E003').rangeText,'Reach (current or connected Location)');
 assert.equal(C.get('E004').attack,'1/2');
 assert.match(C.get('E020').abilities,/1 additional Action for their next voluntary Move/);
 assert.match(C.get('E022').abilities,/spend 1 Action to remove this Web Shot's Rooted/);
 assert.match(C.get('E023').abilities,/Poisoned never stacks/);
 assert.match(C.get('E027').abilities,/Constrict begins only if that application succeeds/);
 assert.equal(B.attackKind(enemy('E003'),1),'reach');assert.equal(B.isRanged(enemy('E003')),false);
 assert.equal(B.attackKind(enemy('E004'),0),'melee');assert.equal(B.attackKind(enemy('E004'),1),'ranged');
 assert.equal(B.attackKind(enemy('E079'),0),'ranged');assert.equal(C.get('E079').range,0);
});

test('E004 chooses an isolated healthy Hero over a wounded Hero sharing a Location',()=>{
 const c=ctx('E004',[hero('Wounded','1,0',1),hero('Ally','1,0'),hero('Isolated','3,0')]);assert.equal(chosen(c),'Isolated');
});
test('E010 ranks Threat, rather than Attack or distance',()=>{
 const c=ctx('E010',[hero('Strong','1,0',8,{attack:12,threat:1}),hero('Threat','2,0',8,{attack:2,threat:10})]);assert.equal(chosen(c),'Threat');
});
test('E015 challenges highest Attack in current or connected Location before a farther stronger Hero',()=>{
 const c=ctx('E015',[hero('Here','0,0',8,{attack:3}),hero('Adjacent','1,0',8,{attack:8}),hero('Far','2,0',8,{attack:20})]);assert.equal(chosen(c),'Adjacent');
});
test('E021 targets lowest Armor, rather than lowest Attack',()=>{
 const c=ctx('E021',[hero('LowAttack','1,0',8,{attack:1,armor:7}),hero('LowArmor','2,0',8,{attack:9,armor:0})]);assert.equal(chosen(c),'LowArmor');
});
for(const id of ['E025','E028'])test(id+' chooses nearest first and highest Health only on distance ties',()=>{
 const c=ctx(id,[hero('NearWounded','1,0',2),hero('FarHealthy','2,0',20,{maxHp:20})]);assert.equal(chosen(c),'NearWounded');
 c.tiles=board(['0,0','1,0','0,1']);c.heroes=[hero('Wounded','1,0',2),hero('Healthy','0,1',8)];assert.equal(chosen(c),'Healthy');
});
test('E030 targets the Location with the greatest number of Heroes, rather than the nearest lone Hero',()=>{
 const c=ctx('E030',[hero('Near','1,0'),hero('GroupA','3,0'),hero('GroupB','3,0'),hero('GroupC','3,0')]);assert.equal(B.chooseTarget(c).key,'3,0');
});

test('concealed, untargetable and dead Heroes cannot enter target or crowd counts',()=>{
 const c=ctx('E030',[hero('Dead','1,0',0),hero('Hidden','1,0',8,{conditions:['Hidden']}),hero('Stealthed','1,0',8,{conditions:[{name:'Stealthed'}]}),hero('Alias','1,0',8,{conditions:['SE102']}),hero('Flag','1,0',8,{stealth:true}),hero('Vanish','1,0',8,{vanishUntargetable:true}),hero('Blocked','1,0',8,{targetable:false}),hero('Visible','2,0')]);
 assert.equal(chosen(c),'Visible');c.heroes.pop();assert.equal(chosen(c),null);
});
test('Invisible is ignored while another legal target exists and may be chosen as the sole legal target',()=>{
 const c=ctx('E001',[hero('Invisible','1,0',8,{conditions:['Invisible']}),hero('Visible','2,0')]);assert.equal(chosen(c),'Visible');c.heroes.pop();assert.equal(chosen(c),'Invisible');
});
test('printed specialized priorities select carriers, Marked, owned Constrict, actions, Exposed, unhexed and Poisoned targets',()=>{
 const cases=[
  ['E036',{questItems:['Evidence']},'Carrier'],['E036',{evidence:['Testimony']},'EvidenceCarrier'],['E047',{conditions:['Marked']},'Marked'],['E042',{actions:5},'Active'],['E101',{conditions:['Exposed']},'Exposed'],['E121',{conditions:['Exposed']},'Exposed'],['E023',{conditions:['Poisoned']},'Poisoned']
 ];
 for(const [id,fields,name]of cases){const c=ctx(id,[hero('Near','1,0'),hero(name,'2,0',8,fields)]);assert.equal(chosen(c),name,id)}
 const hex=ctx('E017',[hero('Hexed','1,0',8,{conditions:['Weakened','Vulnerable']}),hero('Fresh','2,0')]);assert.equal(chosen(hex),'Fresh');
 const snake=ctx('E027',[hero('Other','1,0'),hero('Victim','2,0',8,{conditions:['Restrained']})]);snake.enemy.state.constrictTargetId='Victim';assert.equal(chosen(snake),'Victim');
});
test('explicit focus survives until its target is defeated, concealed, or unreachable',()=>{
 const c=ctx('E015',[hero('Focus','3,0'),hero('Alternative','2,0',8,{attack:10})]);c.enemy.state.behaviorTargetId='Focus';assert.equal(chosen(c),'Focus');
 c.heroes[0].conditions=['Hidden'];assert.equal(chosen(c),'Alternative');c.heroes[0].conditions=[];c.heroes[0].hp=0;assert.equal(chosen(c),'Alternative');
 c.heroes[0].hp=8;c.tiles['2,0'].edges=c.tiles['2,0'].edges.filter(e=>e.key!=='3,0');assert.equal(chosen(c),'Alternative');
});
test('source ties use connection distance, Health, Threat, then supplied party order',()=>{
 const c=ctx('E011',[hero('Later','2,0',8,{role:'Support',order:2}),hero('Earlier','2,0',8,{role:'Support',order:1})]);assert.equal(chosen(c),'Earlier');
 c.heroes[0].threat=5;assert.equal(chosen(c),'Later');
});

test('graph paths require reciprocal revealed edges, including direction-object compatibility',()=>{
 const c=ctx('E001',[hero('Target','4,0')]);assert.equal(B.distance(c,'0,0','4,0'),4);assert.deepEqual(B.shortestPath(c,'0,0','2,0'),['0,0','1,0','2,0']);
 c.tiles['2,0'].edges=c.tiles['2,0'].edges.filter(e=>e.key!=='1,0');assert.equal(B.distance(c,'0,0','4,0'),Infinity);assert.equal(chosen(c),null);
 const raw={tiles:{'0,0':{edges:{E:true}},'1,0':{edges:{W:true,E:true}},'2,0':{edges:{W:true},revealed:false}}};assert.deepEqual(B.neighbors(raw,'0,0'),['1,0']);assert.equal(B.distance(raw,'0,0','2,0'),Infinity);
});
test('shortest legal route can initially move away from the target on the map',()=>{
 const c=ctx('E001',[hero('Target','2,0')],{tiles:board(['0,0','0,1','1,1','2,1','2,0'])});
 assert.equal(B.distance(c,'0,0','2,0'),4);const p=B.movePlan(c);assert.deepEqual(p.path,['0,0','0,1']);assert.equal(p.movementCost,1);
});
test('ordinary movement pays terrain on leaving; permission can ignore only the first difficult departure',()=>{
 const c=ctx('E001',[hero('Target','4,0')]);c.tiles['0,0'].traits=['Difficult Terrain'];assert.equal(B.movePlan(c).destinationKey,'0,0');
 c.movement={budget:2};assert.equal(B.movePlan(c).destinationKey,'1,0');
 c.tiles['1,0'].traits=['Difficult Terrain'];c.movement={budget:2,ignoreFirstDifficult:true};assert.equal(B.movePlan(c).destinationKey,'1,0');
 c.movement={budget:2,ignoreTerrain:true};assert.equal(B.movePlan(c).destinationKey,'2,0');
});
test('path metadata consumes the first Difficult waiver only at the actual penalized departure',()=>{
 const A=require('../public/enemy-abilities-v1074.js'),c=ctx('E040',[hero('Target','4,0')]);c.tiles['1,0'].traits=['Difficult Terrain'];c.tiles['2,0'].traits=['Difficult Terrain'];c.movement={...A.movement(c),budget:3};
 const p=B.movePlan(c);assert.deepEqual(p.path,['0,0','1,0','2,0']);assert.equal(p.movementCost,2);assert.deepEqual(p.stepUses.map(s=>s.ignoredDifficult),[false,true]);
 c.enemy.key='1,0';c.enemy.state=A.unitMoved(c,c.enemy,'0,0',p.stepUses[0]).state;assert.equal(A.movement(c).ignoreFirstDifficult,true);
 c.enemy.key='2,0';c.enemy.state=A.unitMoved(c,c.enemy,'1,0',p.stepUses[1]).state;assert.equal(A.movement(c).ignoreFirstDifficult,false);c.movement={...A.movement(c),budget:1};assert.equal(B.movePlan(c).destinationKey,'2,0');
});
test('E078 waives one extra cost, retains base cost, and can reserve the same use for a later blocked connection',()=>{
 const A=require('../public/enemy-abilities-v1074.js'),c=ctx('E078',[hero('Target','4,0')]);c.tiles['0,0'].traits=['Difficult Terrain'];c.tiles['1,0'].traits=['Difficult Terrain'];c.movement={...A.movement(c),budget:2};
 let p=B.movePlan(c);assert.equal(p.destinationKey,'1,0');assert.equal(p.movementCost,1);assert.equal(p.stepUses[0].specialStep,true);assert.equal(p.stepUses[0].cost,1);
 c.tiles['1,0'].traits=[];c.tiles['1,0'].edges.find(e=>e.key==='2,0').blocked=true;c.movement.budget=3;p=B.movePlan(c);assert.deepEqual(p.path,['0,0','1,0','2,0']);assert.deepEqual(p.stepUses.map(s=>s.cost),[2,1]);assert.deepEqual(p.stepUses.map(s=>s.specialStep),[false,true]);assert.equal(p.stepUses[1].crossedBlockedConnection,true);
 c.enemy.key='2,0';c.enemy.state=A.unitMoved(c,c.enemy,'1,0',p.stepUses[1]).state;assert.equal(A.movement(c).passBlockedConnections,0);assert.equal(A.movement(c).ignoreSpecialStepExtraCost,false);
});
test('E094 gets exactly one zero-cost blocked or Flooded step and ordinary connections never consume that use',()=>{
 const A=require('../public/enemy-abilities-v1074.js'),c=ctx('E094',[hero('Target','4,0')]);c.movement={...A.movement(c),budget:2};
 let p=B.movePlan(c);assert.equal(p.destinationKey,'2,0');assert.equal(p.movementCost,2);assert.ok(p.stepUses.every(s=>!s.specialStep));
 c.tiles['1,0'].traits=['Flooded'];p=B.movePlan(c);assert.equal(p.destinationKey,'3,0');assert.equal(p.movementCost,2);assert.equal(p.stepUses.filter(s=>s.specialStep).length,1);assert.equal(p.stepUses.find(s=>s.specialStep).cost,0);
 c.tiles['1,0'].traits=[];c.tiles['0,0'].edges.find(e=>e.key==='1,0').blocked=true;c.movement.budget=0;p=B.movePlan(c);assert.equal(p.destinationKey,'1,0');assert.equal(p.movementCost,0);assert.equal(p.stepUses[0].crossedBlockedConnection,true);
 c.enemy.key='1,0';c.enemy.state=A.unitMoved(c,c.enemy,'0,0',p.stepUses[0]).state;c.movement={...A.movement(c),budget:0};assert.equal(B.movePlan(c).destinationKey,'1,0');assert.equal(c.enemy.state.specialStepUsed,true);
});
function glaiveZoneFixture1061(id='E042'){
 const W=require('../public/enemy-world-v1074.js');
 const en={...enemy(id),enemyId:id,enemyUid1074:'zone-enemy'};
 const tiles=Object.fromEntries([0,1,2,3].map(x=>[
  `${x},0`,{id:'L003',name:'Road',terrain:'Road',enemies:x===0?[en]:[],revealed:true,edges:{W:x>0,E:x<3}},
 ]));
 const g={round:4,phase:'World Phase',partyHeroes:['Aldric','Lyra','Rowan'],hero:{x:0,y:0},hp:12,conditions:[],
  lyra:{x:1,y:0,hp:8,conditions:[]},heroRuntimeStates:{Rowan:{x:3,y:0,hp:8,actions:3,conditions:[]}},
  equipped:{Lyra:{Weapon:'EQ035'}},inventory:{Lyra:[{id:'EQ035',qty:1}]},campaign:{currentQuest:'Q003'},tiles};
 return {g,en,W,plan(budget){
  const c=W.context(g,en);c.movement={...W.A.movement(c),budget};
  return W.B.movePlan(c,c.heroes.find(h=>h.id==='Rowan'));
 }};
}

test('EQ035 Zone of Control adds one Movement to the actual paid departure, even after an ordinary first step',()=>{
 const {g,plan}=glaiveZoneFixture1061();
 assert.deepEqual(plan(0).path,['0,0']);
 assert.deepEqual(plan(1).stepUses.map(s=>s.cost),[1]);
 assert.deepEqual(plan(2).path,['0,0','1,0']);
 assert.deepEqual(plan(3).stepUses.map(s=>s.cost),[1,2]);
 assert.deepEqual(plan(4).stepUses.map(s=>s.cost),[1,2,1]);
 g.lyra.x=0;
 assert.deepEqual(plan(1).path,['0,0']);
 assert.deepEqual(plan(2).stepUses.map(s=>s.cost),[2]);
 g.equipped.Lyra.Weapon=null;
 assert.deepEqual(plan(1).stepUses.map(s=>s.cost),[1],'carried only');
 g.equipped.Lyra.Weapon='EQ035';
 g.lyra.conditions=['Disarmed'];
 assert.deepEqual(plan(1).stepUses.map(s=>s.cost),[1]);
 g.lyra.conditions=[];g.lyra.hp=0;
 assert.deepEqual(plan(1).stepUses.map(s=>s.cost),[1]);
 g.lyra.hp=8;g.lyra.temporalStasis33611={};
 assert.deepEqual(plan(1).stepUses.map(s=>s.cost),[1]);
 delete g.lyra.temporalStasis33611;g.lyra.conditions=['Hidden'];
 assert.deepEqual(plan(1).path,['0,0'],'the wielder keeps the passive while Hidden');
 g.lyra.conditions=[];
 g.tiles['1,0'].edges.W={blocked:true};
 assert.deepEqual(plan(4).path,['0,0']);
 g.tiles['1,0'].edges.W={fractured:true};
 assert.deepEqual(plan(4).path,['0,0']);
 g.tiles['1,0'].edges.W=1;g.tiles['1,0'].revealed=false;
 assert.deepEqual(plan(4).path,['0,0']);
});

test('EQ035 Zone of Control preserves the Enemies’ printed special movement costs, Engagement and Forced Movement',()=>{
 const ordinary=glaiveZoneFixture1061('E001');
 ordinary.g.lyra.x=0;
 assert.deepEqual(ordinary.plan(4).path,['0,0'],'Zone of Control never grants permission to leave Engagement');
 const stag=glaiveZoneFixture1061('E078');
 stag.g.hero.x=3;stag.g.lyra.x=0;stag.g.lyra.conditions=['Hidden'];
 stag.g.tiles['0,0'].traits=['Difficult Terrain'];
 assert.deepEqual(stag.plan(1).stepUses.map(s=>[s.specialStep,s.cost]),[[true,1]]);
 const ghost=glaiveZoneFixture1061('E094');
 ghost.g.hero.x=3;ghost.g.lyra.x=0;ghost.g.lyra.conditions=['Hidden'];
 ghost.g.tiles['1,0'].c56Flood=true;
 assert.deepEqual(ghost.plan(0).stepUses.map(s=>[s.specialStep,s.cost]),[[true,0]]);
 const {g,en,W}=glaiveZoneFixture1061();
 g.lyra.x=0;en.move=0;
 const effect={type:'moveEnemy',targetUid:en.enemyUid1074,fromKey:'0,0',toKey:'1,0',forced:true};
 assert.equal(W.moveUnit(g,effect,{forcedMove:{byHero:true}}),true);
 assert.equal(W.find(g,en).key,'1,0');
});

test('Flood creates no Enemy tax, and only explicit source-defined Flood costs use a Flood waiver',()=>{
 const A=require('../public/enemy-abilities-v1074.js'),c=ctx('E088',[hero('Target','4,0')]);c.tiles['0,0'].traits=['Flooded'];c.tiles['1,0'].traits=['Flooded'];c.movement={...A.movement(c),budget:1};
 let p=B.movePlan(c);assert.equal(p.destinationKey,'1,0');assert.equal(p.movementCost,1);assert.equal(p.stepUses[0].ignoredFlood,false);
 c.movement={...A.movement(c),budget:3,connectionCost:{'0,0>1,0':{flood:1},'1,0>2,0':{flood:1}}};p=B.movePlan(c);assert.equal(p.destinationKey,'2,0');assert.deepEqual(p.stepUses.map(s=>s.cost),[1,2]);assert.deepEqual(p.stepUses.map(s=>s.ignoredFlood),[true,false]);
 c.enemy.key='1,0';c.enemy.state=A.unitMoved(c,c.enemy,'0,0',p.stepUses[0]).state;assert.equal(A.movement(c).ignoreFirstFlood,false);
});
test('a blocked or fractured connection needs an explicit permission, limited to its granted count',()=>{
 const c=ctx('E001',[hero('Target','3,0')]);c.tiles['0,0'].edges[0].fractured=true;
 assert.equal(B.distance(c,'0,0','3,0'),Infinity);assert.equal(B.movePlan(c).destinationKey,'0,0');
 c.movement={budget:3,crossBlockedOnce:true};assert.equal(B.movePlan(c).destinationKey,'3,0');assert.equal(B.movePlan(c).crossedBlockedConnections,1);
 c.tiles['1,0'].edges.find(e=>e.key==='2,0').blocked=true;assert.equal(B.chooseTarget(c),null);assert.equal(B.movePlan(c).destinationKey,'0,0');
 c.movement.passBlockedConnections=true;assert.equal(B.movePlan(c).destinationKey,'3,0');
});
test('ordinary paths stop at Hero or Bone engagement while explicit mobility can pass',()=>{
 const c=ctx('E021',[hero('Blocker','1,0',8,{armor:9}),hero('Preferred','3,0',8,{armor:0})]);c.movement={budget:3};assert.equal(chosen(c),'Preferred');assert.equal(B.movePlan(c).destinationKey,'1,0');
 c.heroes.shift();c.blockers=[{key:'1,0',hp:2,blocksMovement:true}];assert.equal(B.movePlan(c).destinationKey,'1,0');
 c.movement.ignoreEngagement=true;assert.equal(B.movePlan(c).destinationKey,'3,0');
 c.enemy.conditions=['Rooted'];assert.equal(B.movePlan(c).destinationKey,'0,0');
});
for(const status of ['Rooted','Stunned','Frozen','Restrained','Knocked Down'])test(status+' prevents voluntary movement despite bypass permissions',()=>{
 const c=ctx('E042',[hero('Target','3,0')]);c.enemy.conditions=[status];c.movement={budget:4,ignoreEngagement:true,ignoreTerrain:true};assert.equal(B.movePlan(c).destinationKey,'0,0');
});

test('E002 repositions from Engagement only to a legal firing position; E034 needs a separate permission',()=>{
 const c=ctx('E002',[hero('Target','0,0')]);assert.equal(B.movePlan(c).destinationKey,'1,0');assert.equal(B.movePlan(c).ignoreEngagement,true);
 c.enemy=enemy('E034');c.enemies=[c.enemy];assert.equal(B.movePlan(c).destinationKey,'0,0');c.movement={ignoreEngagement:true};assert.equal(B.movePlan(c).destinationKey,'1,0','printed escape requires a separate movement permission');
 c.enemy=enemy('E003');c.enemies=[c.enemy];c.movement={};assert.equal(B.movePlan(c).destinationKey,'0,0','Reach is not ranged kiting');
});
test('ranged attackers hold a legal firing position, seek range when needed, and never move through a closed edge by default',()=>{
 const c=ctx('E034',[hero('Target','2,0')]);assert.equal(B.movePlan(c).destinationKey,'0,0');c.heroes[0].key='3,0';assert.equal(B.movePlan(c).destinationKey,'1,0');
 c.tiles['0,0'].edges[0].blocked=true;assert.equal(B.movePlan(c).destinationKey,'0,0');
});

test('guardians select their own objective and do not chase a distant Hero',()=>{
 const c=ctx('E055',[hero('Distant','4,0')]);c.tiles['1,0'].objectives=[{kind:'Forge',remaining:1}];
 assert.equal(B.movePlan(c).destinationKey,'1,0');c.enemy.key='1,0';assert.equal(chosen(c),null);assert.equal(B.movePlan(c).destinationKey,'1,0');
 c.heroes.push(hero('Interactor','1,0',8,{objectiveInteraction:{kind:'Forge',round:4}}));assert.equal(chosen(c),'Interactor');
});
test('E119 Challenge chooses the highest-Attack legal Hero while remaining on its guarded objective',()=>{
 const c=ctx('E119',[hero('Interactor','0,0',8,{attack:2,objectiveInteraction:{kind:'Crown Ward',round:4}}),hero('Strong','0,0',8,{attack:9}),hero('DistantStronger','2,0',8,{attack:20})]);c.tiles['0,0'].objectives=[{kind:'Crown Ward',remaining:1}];assert.equal(chosen(c),'Strong');assert.equal(B.movePlan(c).destinationKey,'0,0');
});
test('named boss Locations override a different nearby objective; a ritual condition can release a hold',()=>{
 const c=ctx('E056',[hero('Near','1,0')]);c.tiles['3,0'].id='L100';c.tiles['1,0'].objectives=[{kind:'Relay Anchor'}];assert.equal(B.movePlan(c).destinationKey,'1,0');
 c.enemy.key='3,0';assert.equal(B.movePlan(c).destinationKey,'3,0');assert.equal(chosen(c),null);
 const ysara=ctx('E048',[hero('Far','3,0')]);ysara.tiles['0,0'].name='Black Cathedral';ysara.tiles['0,0'].objectives=[{kind:'Ritual',remaining:1}];assert.equal(B.movePlan(ysara).destinationKey,'0,0');
 ysara.tiles['0,0'].objectives[0].remaining=0;assert.equal(B.movePlan(ysara).destinationKey,'1,0');
});
test('Bodyguard returns to the War Chief and targets a Hero threatening that Leader',()=>{
 const c=ctx('E018',[hero('Near','1,0'),hero('Threat','3,0')]);const chief=enemy('E010','3,0');c.enemies.push(chief);assert.equal(chosen(c),'Threat');assert.equal(B.movePlan(c).destinationKey,'1,0');
 c.enemy.key='3,0';c.heroes=c.heroes.filter(h=>h.id!=='Threat');assert.equal(B.movePlan(c).destinationKey,'3,0');
});
test('Support selects wounded allies or the largest group without inventing an Engagement escape',()=>{
 const c=ctx('E005',[]);c.enemies.push(enemy('E001','1,0'),enemy('E002','3,0',{hp:1}));assert.equal(B.movePlan(c).destinationKey,'1,0');
 c.enemy=enemy('E008');c.enemies=[c.enemy,enemy('E001','1,0'),enemy('E002','3,0'),enemy('E004','3,0')];assert.equal(B.movePlan(c).anchorKey,'3,0');
 c.heroes=[hero('Blocking','0,0')];assert.equal(B.movePlan(c).destinationKey,'0,0');
});
test('Broodmother stays near its supplied Web Zone and Blight support recognizes live map pieces',()=>{
 const c=ctx('E023',[hero('Poisoned','4,0',8,{conditions:['Poisoned']})]);c.tiles['0,0'].pieces=[{id:'web',kind:'WebZone',active:true}];assert.equal(B.movePlan(c).anchorKey,'0,0');assert.equal(B.movePlan(c).destinationKey,'1,0');c.enemy.key='1,0';assert.equal(B.movePlan(c).destinationKey,'1,0');
 const blight=ctx('E076',[]);blight.tiles['2,0'].pieces=[{id:'patch',kind:'BlightPatch',active:true}];assert.equal(B.movePlan(blight).anchorKey,'2,0');assert.equal(B.movePlan(blight).destinationKey,'1,0');blight.tiles['2,0'].pieces[0].active=false;assert.equal(B.movePlan(blight).destinationKey,'0,0');
});
test('objective priorities use live matching records and ignore stale or unrelated interactions',()=>{
 const c=ctx('E050',[hero('Near','1,0'),hero('Ward','2,0',8,{objectiveInteraction:{kind:'Crown Ward',round:4}})]);assert.equal(chosen(c),'Ward');
 c.heroes[1].objectiveInteraction.round=3;assert.equal(chosen(c),'Near');c.heroes[1].objectiveInteraction={kind:'Bell',round:4};assert.equal(chosen(c),'Near');
});
test('Crawler joins another Crawler on an equal shortest route; creature type does not fabricate an illegal shortcut',()=>{
 const c=ctx('E051',[hero('Target','1,1')],{tiles:board(['0,0','1,0','0,1','1,1'])});c.enemies.push(enemy('E051','1,0',{uid:'crawler-two'}));assert.deepEqual(B.movePlan(c).path,['0,0','1,0','1,1']);
 c.movement={budget:1};assert.equal(B.movePlan(c).destinationKey,'1,0');
 c.tiles['0,0'].edges.find(e=>e.key==='1,0').blocked=true;assert.equal(B.movePlan(c).destinationKey,'0,1');
});

test('all125 explicit strategies execute on a mixed board, return legal plans, and do not mutate caller state',()=>{
 const keys=['0,0','1,0','2,0','0,1','1,1','2,1'];
 for(const row of C.rows){const c=ctx(row.id,[hero('Near','1,0',6,{armor:3,threat:1}),hero('Support','2,1',3,{role:'Support',range:1,armor:0,threat:5,objectiveInteraction:{kind:'Ward',round:4}})],{tiles:board(keys)});c.tiles['0,1'].objectives=[{kind:'Ward',remaining:1}];c.enemies.push(enemy('E001','0,1'));const before=structuredClone(c),s=B.strategyFor(row.id),target=B.chooseTarget(c),plan=B.movePlan(c,target);
  assert.equal(s.id,row.id);assert.equal(s.printedBehavior,row.behaviorText);assert.equal(s.source,'Enemies!P'+row.source.row);assert.ok(s.priorities.length,row.id);
  if(target)assert.ok(c.heroes.includes(target)&&B.targetable(target),row.id);
  assert.ok(c.tiles[plan.destinationKey],row.id);assert.equal(plan.path[0],c.enemy.key,row.id);assert.equal(plan.path.at(-1),plan.destinationKey,row.id);assert.ok(plan.movementCost<=row.move,row.id);
  for(let i=1;i<plan.path.length;i++)assert.ok(B.neighbors(c,plan.path[i-1]).includes(plan.path[i]),row.id+' illegal path');
  assert.deepEqual(c,before,row.id+' must not mutate');
 }
});
