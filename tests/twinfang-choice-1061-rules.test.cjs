'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),vm=require('node:vm');

const source=readFileSync(require.resolve('../public/equipment-loot-parity-33612.js'),'utf8');
const start=source.indexOf('function twinStrikeActivation1061('),end=source.indexOf('function resolveFreeBasic(',start);
assert.ok(start>=0&&end>start);

function fixture({choose,hosted=false}){
 const enemy={name:'First target',hp:12},other={name:'Second target',hp:12};
 const tile={name:'Cavern',enemies:[enemy,other]};
 const state={actions:2,statusActivation33627:{start:'turn-one'},equipmentLoot33612:{}};
 const game={phase:'Hero Phase',round:1,tiles:{'0,0':tile},enemyRules1074:{},equipped:{Aldric:{Weapon:'EQ041'}}};
 if(hosted)game.roomAuthority3300={turnHero:'Aldric',startSeqByHero:{Aldric:1}};
 let copy={instanceId:'exact-weapons'};
 const choices=[],attacks=[],confirmation=[];
 const context={AbortController,setInterval,clearInterval,G:()=>game,es:()=>({}),pos:()=>({x:0,y:0}),
  curTile:()=>tile,tileRef:()=>({k:'0,0'}),livingEnemies:row=>row.enemies.filter(target=>target.hp>0),
  used:()=>false,equipmentFollowupsInFlight:new Set(),mpMode:hosted?'remote':'local',mpRoom:hosted?'ROOM':null,
  ascStatusRules33627:{
   body:()=>state,wearWeapon:(g,h,id)=>g.equipped[h].Weapon===id,
   isConcealed:target=>target.hidden===true,activationToken:()=>state.statusActivation33627.start,
   actionError:()=>null
  },
  ascEquipmentInstances1061:{equippedAt:()=>copy},
  ascRoomTurn33618:{canTakeNormalAction:hero=>game.roomAuthority3300?.turnHero===hero},
  ascHealingSummonsRules33627:{ordinaryFreeMoves1061:()=>[]},
  ascEnemyWorld1074:{scope:()=>'quest',key:()=> '0,0',find:(g,target)=>tile.enemies.includes(target)?{key:'0,0'}:null},
  ascEnemyRuntime1074:{retainBasicAttackFrame1061:resolve=>resolve},
  ascGameChoice:{async choose(choice){choices.push(choice);return choose({choice,state,enemy,other,swap:()=>{copy={instanceId:'different-weapons'}}})}},
  confirm:message=>{confirmation.push(message);return false},
  freeBasic33612:(hero,target,label,modifier,prior,typed)=>{
   attacks.push({hero,enemy:target.en,prior,label,modifier,typed});target.en.hp-=3;
  }
 };
 const methods=vm.runInNewContext(
  `let basicWeaponFollowUp1061=null,waitingWeaponFollowUp1061=null;\n${source.slice(start,end)}\n({chooseBasicTwinStrike1061,basicWeaponFollowUpKind1061,twinStrikeUsed1061});`,context);
 const apply=()=>methods.chooseBasicTwinStrike1061('Aldric',{en:enemy,t:tile},{
  game,followUp:{isCurrent:()=>true,controller:new AbortController()}
 });
 return {methods,apply,state,enemy,other,choices,attacks,confirmation};
}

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
 const receiptEnd=runtime.indexOf('function withEtchedEquipmentAttack(',receiptStart);
 const branchStart=source.indexOf(" if(en.hp>0&&globalThis.ascStatusRules33627?.wearWeapon(G(),h,'EQ041')");
 const branchEnd=source.indexOf(" if(damage>0&&eq(h,'EQ048')",branchStart);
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
