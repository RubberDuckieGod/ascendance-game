'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),vm=require('node:vm');

const source=readFileSync(require.resolve('../public/equipment-loot-parity-33612.js'),'utf8');
const start=source.indexOf('function equipmentFollowUpActivation1061('),end=source.indexOf('function resolveFreeBasic(',start);
assert.ok(start>=0&&end>start);

function fixture({choose,hosted=false,weapon='EQ041',hero='Aldric'}){
 const enemy={name:'First target',hp:12},other={name:'Second target',hp:12};
 const tile={name:'Cavern',enemies:[enemy,other]};
 const state={actions:2,statusActivation33627:{start:'turn-one'},equipmentLoot33612:{}};
 const game={phase:'Hero Phase',round:1,tiles:{'0,0':tile},enemyRules1074:{},equipped:{[hero]:{Weapon:weapon}}};
 if(hosted)game.roomAuthority3300={turnHero:hero,startSeqByHero:{[hero]:1}};
 let copy={instanceId:'exact-weapons'};
 const choices=[],attacks=[],confirmation=[];
 const context={AbortController,setInterval,clearInterval,G:()=>game,es:()=>({}),pos:()=>({x:0,y:0}),
  enemyTags:()=>[],encKey:()=> 'encounter',equipmentAttackRiders:()=>{},
  eq:(h,id)=>game.equipped[h].Weapon===id,
  curTile:()=>tile,enemiesInRange:()=>tile.enemies.filter(enemy=>enemy.hp>0).map(en=>({en,t:tile})),equipmentRange:()=>2,tileRef:()=>({k:'0,0'}),livingEnemies:row=>row.enemies.filter(target=>target.hp>0),
  used:()=>false,equipmentFollowupsInFlight:new Set(),mpMode:hosted?'remote':'local',mpRoom:hosted?'ROOM':null,
  ascStatusRules33627:{
   body:()=>state,wearWeapon:(g,h,id)=>g.equipped[h].Weapon===id,
   isConcealed:target=>target.hidden===true,activationToken:()=>state.statusActivation33627.start,
   actionError:()=>null
  },
  ascEquipmentInstances1061:{equippedAt:()=>copy,weaponEtchingDamage:()=>0},
  ascEnemyHeroAttack1074:require('../public/enemy-hero-attack-v1074.js'),
  ascRoomTurn33618:{canTakeNormalAction:hero=>game.roomAuthority3300?.turnHero===hero},
  ascHealingSummonsRules33627:{ordinaryFreeMoves1061:()=>[],grandReceipt:()=>null},
  ascEnemyWorld1074:{scope:()=>'quest',key:()=> '0,0',find:(g,target)=>tile.enemies.includes(target)?{key:'0,0'}:null,
   all:()=>tile.enemies.filter(enemy=>enemy.hp>0).map(en=>({en,t:tile,key:en.tileKey??'0,0'}))},
  ascGoblinbaneOil1061:{equippedWeaponAttack:(g,h,{tileKey})=>tileKey==='uncrossable'?null:{weaponId:g.equipped[h].Weapon}},
  ascEnemyRuntime1074:{retainBasicAttackFrame1061:resolve=>resolve,rapidShotPrimaryHit1061:(h,target)=>h===hero&&target===enemy},
  ascGameChoice:{async choose(choice){choices.push(choice);return choose({choice,state,enemy,other,swap:()=>{copy={instanceId:'different-weapons'}}})}},
  confirm:message=>{confirmation.push(message);return false},
  freeBasic33612:(hero,target,label,modifier,prior,typed)=>{
   if(game.pendingWeaponAttack33621)game.pendingWeaponAttack33621={enemyId:'second-enemy'};
   attacks.push({hero,enemy:target.en,prior,label,modifier,typed});target.en.hp-=3;
  }
 };
 const afterAttack=source.slice(source.indexOf('function afterExtraAttack('),source.indexOf('function installAttackPipeline('));
 const methods=vm.runInNewContext(
  `let basicWeaponFollowUp1061=null,waitingWeaponFollowUp1061=null;\n${source.slice(start,end)}\n${afterAttack}\n({chooseBasicTwinStrike1061,chooseBasicRapidShot1061,basicWeaponFollowUpKind1061,twinStrikeUsed1061,rapidShotUsed1061,runBasicWeaponFollowUp1061,afterExtraAttack});`,context);
 const use=weapon==='EQ048'?methods.chooseBasicRapidShot1061:methods.chooseBasicTwinStrike1061;
 const apply=()=>use(hero,{en:enemy,t:tile},{
  game,followUp:{isCurrent:()=>true,controller:new AbortController()}
 });
 return {methods,apply,game,state,enemy,other,tile,choices,attacks,confirmation};
}

for(const [id,name,damage] of [['H005-001',"Hunter's Shot",0],['H005-002','Quick Shot',0],['H005-003','Pinning Arrow',2]])
for(const decline of [false,true])test(`EQ048 ${name} keeps a legal ${damage?'damaging':'zero-damage'} opening and ${decline?'keeps the use on decline':'names a different target'}`,async()=>{
 const v=fixture({hero:'Rowan',weapon:'EQ048',choose:({state})=>{assert.equal(state.actions,1);return decline?null:'0'}});
 const card={id,uid:`paid-${id}`,speed:'Action',cost:1};
 const followUp={card,weaponKind:'recurve-bow',isCurrent:()=>true,controller:new AbortController()};
 assert.equal(v.methods.basicWeaponFollowUpKind1061('Rowan',card),'recurve-bow');
 await v.methods.runBasicWeaponFollowUp1061('Rowan',()=>{
  v.enemy.hp-=damage;
  v.methods.afterExtraAttack('Rowan',card,{en:v.enemy,t:v.tile},damage,false,{ranged:true});
  v.state.actions--;
 },followUp);
 assert.deepEqual(Array.from(v.choices[0].options,choice=>choice.label),['Second target']);
 assert.equal(v.choices[0].cancelLabel,'Keep first Attack');
 assert.deepEqual(v.confirmation,[]);
 assert.deepEqual([v.enemy.hp,v.other.hp,v.state.actions],[12-damage,decline?12:9,1]);
 assert.equal(v.methods.rapidShotUsed1061('Rowan'),!decline);
});

for(const hosted of [false,true])test(`EQ041 Twin Strike names the same enemy and only uses the current Weapon once per activation in ${hosted?'hosted':'solo'} Basic combat`,async()=>{
 const view=fixture({hosted,choose:()=> '0'});
 assert.equal(view.methods.basicWeaponFollowUpKind1061('Aldric'),'twinfang-blades');
 await view.apply();
 assert.equal(view.choices[0].title,'Twinfang Blades — Twin Strike');
 assert.equal(view.choices[0].cancelLabel,'Decline Twin Strike');
 assert.deepEqual(Array.from(view.choices[0].options,choice=>choice.label),['First target']);
 assert.equal(view.attacks.length,1);
 const [attack]=view.attacks;
 assert.equal(attack.enemy,view.enemy);
 assert.equal(attack.prior,view.enemy);
 assert.equal(attack.modifier,-1);
 assert.equal(attack.typed,true);
 assert.deepEqual([view.enemy.hp,view.other.hp,view.state.actions],[9,12,2]);
 assert.deepEqual(view.confirmation,[]);
 assert.equal(view.methods.basicWeaponFollowUpKind1061('Aldric'),null);
 view.state.statusActivation33627.start='extra-activation-in-the-same-round';
 assert.equal(view.methods.basicWeaponFollowUpKind1061('Aldric'),'twinfang-blades');
});

for(const change of ['decline','copy changes','target becomes Hidden'])test(`EQ041 named Twin Strike commits no follow-up when ${change}`,async()=>{
 const view=fixture({hosted:true,choose:({swap,enemy})=>{
  if(change==='decline')return null;
  if(change==='copy changes')swap();
  if(change==='target becomes Hidden')enemy.hidden=true;
  return '0';
 }});
 await view.apply();
 assert.equal(view.attacks.length,0);
 assert.equal(view.methods.twinStrikeUsed1061('Aldric'),false);
 assert.deepEqual([view.enemy.hp,view.other.hp,view.state.actions],[12,12,2]);
 assert.deepEqual(view.confirmation,[]);
});

test('EQ041 Basic offers a zero-Damage first hit only from the exact current attack frame',()=>{
 const runtime=readFileSync(require.resolve('../public/enemy-runtime-v1074.js'),'utf8');
 const receiptStart=runtime.indexOf('function twinfangPrimaryHit1061(');
 const receiptEnd=runtime.indexOf('function rapidShotPrimaryHit1061(',receiptStart);
 const branchStart=source.indexOf(" if(en.hp>0&&globalThis.ascStatusRules33627?.wearWeapon(G(),h,'EQ041')");
 const branchEnd=source.indexOf(" if(eq(h,'EQ048')",branchStart);
 assert.ok(receiptStart>=0&&receiptEnd>receiptStart&&branchStart>=0&&branchEnd>branchStart);
 const game={},hero='Aldric',frame={},enemy={hp:5},other={hp:5},weapon='actual-twinfang-copy';
 const named={hero,game},hits=new WeakMap([[enemy,{game,hero,frame,copy:weapon}]]),choices=[];
 const sandbox={G:()=>game,heroAttack:frame,twinfangPrimaries1061:hits,ascTwinfangFlurry1061:{copyId:()=>weapon},
  ascStatusRules33627:{wearWeapon:()=>true},equipmentFollowupsInFlight:new Set(),twinStrikeUsed1061:()=>false,
  basicWeaponFollowUp1061:named,chooseBasicTwinStrike1061:(actor,target,attempt)=>choices.push({actor,target,attempt})};
 vm.runInNewContext(`${runtime.slice(receiptStart,receiptEnd)}
  globalThis.window=globalThis;
  globalThis.ascEnemyRuntime1074={twinfangPrimaryHit1061};
  globalThis.handleBasic=(h,en,damage)=>{
   const q={en},c={id:'BASIC'},forBasic=true;
   ${source.slice(branchStart,branchEnd)}
  };`,sandbox);
 sandbox.handleBasic(hero,enemy,0);
 assert.equal(choices.length,1);
 assert.equal(choices[0].target.en,enemy);
 assert.equal(choices[0].attempt,named);
 sandbox.handleBasic(hero,other,0);
 sandbox.heroAttack={};
 sandbox.handleBasic(hero,enemy,0);
 assert.equal(choices.length,1);
 sandbox.handleBasic(hero,enemy,2);
 assert.equal(choices.length,2);
});

for(const hosted of [false,true])test(`EQ048 names a different Enemy and refreshes Rapid Shot on the next activation in the same Round (${hosted?'hosted':'solo'})`,async()=>{
 const choose=({choice})=>choice.options[0].id;
 const view=fixture({choose,hosted,weapon:'EQ048'});
 const paid={enemyId:'first-enemy',traits:'Ranged'};
 view.game.pendingWeaponAttack33621=paid;
 assert.equal(view.methods.basicWeaponFollowUpKind1061('Aldric'),'recurve-bow');
 await view.apply();
 assert.deepEqual(Array.from(view.choices[0].options,row=>row.label),['Second target']);
 assert.equal(view.choices[0].cancelLabel,'Keep first Attack');
 assert.equal(view.attacks[0].enemy,view.other);
 assert.equal(view.attacks[0].modifier,-1);
 assert.equal(view.game.pendingWeaponAttack33621,paid);
 assert.equal(view.state.actions,2);
 assert.equal(view.methods.basicWeaponFollowUpKind1061('Aldric'),null);
 if(hosted){
  delete view.state.equipmentLoot33612;
  view.game.enemyRules1074.heroActionSpends={Aldric:{activation:'quest:1:Aldric:1',etchedFollowups1061:{EQ048:true}}};
  assert.equal(view.methods.basicWeaponFollowUpKind1061('Aldric'),null);
  view.game.roomAuthority3300.startSeqByHero.Aldric++;
 }else{
  view.state.equipmentLoot33612=JSON.parse(JSON.stringify(view.state.equipmentLoot33612));
  assert.equal(view.methods.rapidShotUsed1061('Aldric'),true);
 }
 view.state.statusActivation33627.start='second-activation';
 assert.equal(view.game.round,1);
 assert.equal(view.methods.basicWeaponFollowUpKind1061('Aldric'),'recurve-bow');
 await view.apply();
 assert.equal(view.attacks.length,2);
 assert.equal(view.methods.rapidShotUsed1061('Aldric'),true);
});

test('EQ048 declining a named Rapid Shot keeps its use; an older solo Round receipt only binds the restored activation',async()=>{
 const view=fixture({choose:()=>null,weapon:'EQ048'});
 await view.apply();
 assert.deepEqual(view.attacks,[]);
 assert.equal(view.methods.rapidShotUsed1061('Aldric'),false);
 view.state.equipmentLoot33612['eq048:round']=1;
 assert.equal(view.methods.rapidShotUsed1061('Aldric'),true);
 assert.equal(view.state.equipmentLoot33612.eq048Turn1061,'turn-one');
 view.state.statusActivation33627.start='extra-same-round';
 assert.equal(view.methods.rapidShotUsed1061('Aldric'),false);
});

test('EQ048 named Rapid Shot removes any target outside the canonical Basic Weapon Attack range',async()=>{
 const view=fixture({choose:()=>{throw Error('Rapid Shot should not open without a legal target.')},weapon:'EQ048'});
 view.other.tileKey='uncrossable';
 await view.apply();
 assert.deepEqual(view.choices,[]);
 assert.equal(view.methods.rapidShotUsed1061('Aldric'),false);
});

test('EQ048 canonical range gains Broken High Ground and still requires a revealed unbroken path',()=>{
 const bow=require('../public/goblinbane-oil-1061.js');
 const tile=(id,edges)=>({id,edges,revealed:true,terrain:'Road'});
 const game={phase:'Hero Phase',round:1,partyHeroes:['Aldric'],hero:{x:0,y:0},hp:12,
  equipped:{Aldric:{Weapon:'EQ048'}},tiles:{'0,0':tile('L001',{E:1}),'1,0':tile('L001',{W:1,E:1}),
   '2,0':tile('L001',{W:1,E:1}),'3,0':tile('L001',{W:1})}};
 const shoot=tileKey=>bow.equippedWeaponAttack(game,'Aldric',{basic:true,tileKey})?.weaponId;
 assert.equal(shoot('2,0'),'EQ048');
 assert.equal(shoot('3,0'),undefined);
 game.tiles['0,0'].id='L017';
 assert.equal(shoot('3,0'),'EQ048');
 game.tiles['1,0'].edges.E={fractured:true};
 assert.equal(shoot('3,0'),undefined);
 game.tiles['1,0'].edges.E=1;game.tiles['2,0'].revealed=false;
 assert.equal(shoot('3,0'),undefined);
});

test('EQ048 offers its named Rapid Shot after a real prevented opening Attack only in the retained frame',()=>{
 const runtime=readFileSync(require.resolve('../public/enemy-runtime-v1074.js'),'utf8');
 const opening=runtime.slice(runtime.indexOf('function rapidShotPrimaryHit1061('),runtime.indexOf('function withEtchedEquipmentAttack('));
 const branch=source.slice(source.indexOf(" if(eq(h,'EQ048')&&ctx?.ranged"),source.indexOf('\n}\n\nfunction installAttackPipeline()'));
 const game={},hero='Aldric',frame={},enemy={hp:10},unrelated={hp:10},calls=[];
 const sandbox={G:()=>game,heroAttack:frame,recurveBowPrimaryHits1061:new WeakMap([[enemy,{game,frame,hero}]]),
  S:{wearWeapon:()=>true},eq:()=>true,equipmentFollowupsInFlight:new Set(),rapidShotUsed1061:()=>false,
  basicWeaponFollowUp1061:{hero,game},chooseBasicRapidShot1061:(actor,target)=>calls.push([actor,target.en])};
 vm.runInNewContext(`${opening}\n globalThis.ascEnemyRuntime1074={rapidShotPrimaryHit1061};
  globalThis.tryRapidShot=(h,en)=>{const q={en},ctx={ranged:true},c={id:'BASIC'},forBasic=true,damage=0;${branch}};`,sandbox);
 sandbox.tryRapidShot(hero,unrelated);
 assert.deepEqual(calls,[]);
 sandbox.tryRapidShot(hero,enemy);
 assert.deepEqual(calls,[[hero,enemy]]);
 sandbox.heroAttack={};sandbox.tryRapidShot(hero,enemy);
 assert.deepEqual(calls,[[hero,enemy]]);
});
