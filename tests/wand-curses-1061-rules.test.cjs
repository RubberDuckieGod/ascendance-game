'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');
const S=require('../public/status-rules-33627.js');

const hit={attackerId:'Aldric',attackerKind:'hero',isAttack:true};
function fixture(enemyId='E001'){
 const target={id:enemyId,hp:12,max:12,armor:2,move:2,roomEnemyId3301:'target',conditions:[]};
 const other={id:'E001',hp:18,max:18,roomEnemyId3301:'other',conditions:[]};
 const game={round:3,phase:'Hero Phase',campaign:{currentQuest:'Q003'},partyHeroes:['Aldric','Lyra'],
  hp:10,hero:{x:0,y:0},lyra:{x:0,y:0,hp:8},equipped:{Aldric:{Weapon:'EQ073'},Lyra:{Weapon:'EQ045'}},
  tiles:{'0,0':{id:'L003',edges:{},enemies:[target,other]}}};
 return {game,target,other};
}
const choose=stat=>({chooseWandCurseHex:()=>stat});
const penalty=(game,enemy,stat)=>W.buffs(game,W.uid(game,enemy),stat);

for(const stat of W.wandCurseStats)test(`EQ073 applies only −2 ${stat} until the target completes its next activation`,()=>{
 const {game,target,other}=fixture();
 assert.deepEqual(W.damageEnemy(game,target,3,hit,choose(stat)).curseHex,{hero:'Aldric',round:3,targetId:'target',stat});
 for(const key of W.wandCurseStats)assert.equal(penalty(game,target,key),key===stat?-2:0);
 assert.equal(W.damageEnemy(game,other,2,hit,choose('attack')).curseHex,undefined);
 W.activationStart(game,other);W.activationEnd(game,other);
 assert.equal(penalty(game,target,stat),-2);
 game.round++;
 W.activationStart(game,target);
 assert.equal(penalty(game,target,stat),-2);
 W.activationEnd(game,target);
 assert.equal(penalty(game,target,stat),0);
 assert.equal(W.damageEnemy(game,other,2,hit,choose('armor')).curseHex.stat,'armor');
});

test('EQ073 excludes prevented damage and lets a lethal primary hit consume the first qualifying hit',()=>{
 const {game,target,other}=fixture('E031');
 const denied=()=>assert.fail('A nonqualifying hit must not ask for a Hex.');
 const options={chooseWandCurseHex:denied};
 assert.equal(W.damageEnemy(game,target,3,hit,options).damage,0);
 assert.equal(W.damageEnemy(game,target,3,{...hit,attackerId:'Lyra'},options).curseHex,undefined);
 assert.equal(W.damageEnemy(game,other,1,{...hit,attackerKind:'environment'},options).curseHex,undefined);
 assert.equal(W.damageEnemy(game,other,1,{...hit,equipmentRider1061:true},options).curseHex,undefined);
 assert.equal(W.damageEnemy(game,other,30,hit,options).curseHex.stat,null);
 assert.equal(W.damageEnemy(game,target,2,hit,options).curseHex,undefined);
});

test('EQ073 expiry observes a stunned Enemy completing its skipped status activation',()=>{
 const {game,target}=fixture();
 W.damageEnemy(game,target,3,hit,choose('movement'));
 target.statusEnemySerial33627=1;
 W.expireWandCurseHex(game,target);
 assert.equal(penalty(game,target,'movement'),0);
});

test('EQ073 fails an invalid claim without spending the Hex trigger',()=>{
 const {game,target}=fixture();
 assert.match(W.damageEnemy(game,target,1,hit,choose('health')).curseHex.error,/choose/i);
 assert.equal(W.damageEnemy(game,target,1,hit,choose('attack')).curseHex.stat,'attack');
});

for(const enemyId of ['E032','E114','E109'])test(`EQ073 exact source tests harmful protection on ${enemyId}`,()=>{
 const {game,target}=fixture(enemyId);
 target.conditions=['Ward'];
 const effect={type:'status',targetUid:'target',sourceHero:'Aldric',sourceId:'hero-effect',ability:'Mark',status:'Marked'};
 const enabled=enemyId!=='E109';
 assert.equal(W.apply(game,effect,{randomRoll:1}),enabled);
 if(enabled)assert.equal(S.has(target,'Ward'),true);
 assert.equal(S.has(target,'Marked'),enabled);
 const fresh=fixture(enemyId);
 fresh.target.conditions=['Ward'];
 assert.equal(W.apply(fresh.game,{...effect,sourceHero:'Lyra'},{randomRoll:1}),false);
 assert.equal(S.has(fresh.target,'Marked'),false);
});

for(const scenario of [
 {name:'a named Armor selection',choice:'armor'},
 {name:'a stale attack',choice:'armor',stale:true},
 {name:'the exact paid Arcane Bolt and a named Movement selection',choice:'movement',fromCard:true},
])
 test(`EQ073 holds the same actual ordinary strike through ${scenario.name}`,async()=>{
  const fs=require('node:fs'),vm=require('node:vm');
  const source=fs.readFileSync(require.resolve('../public/enemy-runtime-v1074.js'),'utf8');
  const {game,target,other}=fixture();
  const hero=scenario.fromCard?'Vaelis':'Aldric';
  const card=scenario.fromCard?{id:'H004-001',uid:'paid-arcane-bolt'}:null;
  if(card){
   game.partyHeroes[0]=hero;
   game.equipped[hero]={Weapon:'EQ073'};
   game.heroRuntimeStates={[hero]:{hp:10,hand:[card],discard:[]}};
  }
  const event={...hit,attackerId:hero,eventId:'exact-original-strike',equipmentCard1061:card?.id};
  const selection=[];
  const scope={G:()=>game,W,S,cardHand:h=>S.body(game,h)?.hand||[],num:Number,options:()=>({}),scheduleDrain(){},
   prompt:()=>assert.fail('The Attack used a browser prompt.'),
   window:{ascGameChoice:{choose(input){return new Promise(resolve=>selection.push({input,resolve}))}}}};
  vm.createContext(scope);
  const incoming=source.indexOf('function incoming(');
  vm.runInContext(source.slice(source.indexOf('let basicWandCapture1061='),incoming),scope);
  const defer=source.slice(source.indexOf(' const capture=basicWandCapture1061;',incoming),source.indexOf(' const consecrationCard33627=',incoming));
  vm.runInContext(`function attackOptions(gg,event){const commitCurse=true,counter=null,phaseStrike=null,heroAttack={owlbearBasic1061:!event.equipmentCard1061};${defer}
    return {chooseWandCurseHex,deferWandCurseHex};}`,scope);
  const followUp={kind:card?'wand-of-curses-card':'wand-of-curses',card,
   controller:new AbortController(),isCurrent:()=>!scenario.stale};
  const strike=scope.namedBasicWandFollowUp1061(hero,()=>{
   const result=W.damageEnemy(game,target,3,event,scope.attackOptions(game,event));
   assert.equal(result.damage,3);
   assert.equal(result.curseHex,undefined);
   const later={...event,eventId:'another-strike'};
   assert.equal(W.damageEnemy(game,other,2,later,scope.attackOptions(game,later)).curseHex,undefined);
   if(card)S.body(game,hero).discard.push(S.body(game,hero).hand.shift());
   return result.damage;
  },followUp);
  assert.equal(selection.length,1);
  assert.deepEqual(Array.from(selection[0].input.options,option=>option.label),['−2 Attack','−2 Armor','−2 Movement']);
  assert.equal(selection[0].input.cancelLabel,null);
  assert.equal(followUp.waiting,true);
  assert.equal(event.wandCurseHex1061,undefined);
  assert.equal(target.hp,9);
  assert.equal(penalty(game,target,'armor'),0);
  assert.equal(W.state(game).receipts.wandCurseHex1061,undefined);

  selection[0].resolve(scenario.choice);
  if(scenario.stale){
   assert.equal(await strike,false);
   assert.equal(followUp.abandoned,true);
   assert.equal(event.wandCurseHex1061,undefined);
   assert.equal(W.state(game).receipts.wandCurseHex1061,undefined);
  }else{
   assert.equal(await strike,3);
   assert.equal(followUp.abandoned,false);
   assert.deepEqual(JSON.parse(JSON.stringify(event.wandCurseHex1061)),
    {hero,round:3,targetId:'target',stat:scenario.choice});
   assert.equal(W.state(game).receipts.wandCurseHex1061[hero],3);
   assert.equal(target.hp,9);
   assert.equal(penalty(game,target,scenario.choice),-2);
   assert.equal(penalty(game,other,scenario.choice),0);
  }
 });
