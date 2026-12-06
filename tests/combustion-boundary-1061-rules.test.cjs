'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const W=require('../public/enemy-world-v1074.js');

const source=fs.readFileSync(require.resolve('../public/index.html'),'utf8');
const header='const EXTRA_CARDS=';
const row=source.split('\n').find(line=>line.trimStart().startsWith(header)).trim();
const printed=JSON.parse(row.slice(header.length,-1)).Malachar.find(card=>card.id==='H011-009');
const card={...printed,uid:'physical-combustion'};
const slice=(text,start,end)=>text.slice(text.indexOf(start),text.indexOf(end,text.indexOf(start)));
const runtime=source.slice(source.indexOf('// ===== 3.29.1 COMPLETE H011-H016 HERO DECK MECHANICS ====='));
const dispatch=[
 slice(source,'function graphDistance(','function triggerFirstVisitIfEligible('),
 slice(source,'function neighbors(x,y)','function addCond('),
 slice(source,'function extraDealDirect(','function resolveArcaneMissileSecondary1061('),
 slice(runtime,' function st(h)',' function S()'),
 slice(runtime,' function locationsWithin',' function moveOne('),
 slice(runtime,' function bonusState',' function resolveAction('),
 slice(runtime,' function resolveAction',' // Persistent attack bonuses'),
 'playExtraCard(card)',
].join('\n');
const hero='Malachar';
const enemy=name=>({...W.C.get('E001'),enemyId:'E001',enemyUid1074:name,name,hp:20,max:20,armor:1,conditions:[],enemyState1074:{}});

function cast({legal=true,blocked=true,lethal=false}={}){
 const primary=enemy('Surviving primary'),neighbor=enemy('Same-site alternate'),control=enemy('Fourth connection'),
  behind=enemy('Closed connection');
 const g={phase:'Hero Phase',round:1,partyHeroes:[hero],activeHero:hero,campaign:{currentQuest:'Q003'},
  heroRuntimeStates:{[hero]:{x:0,y:0,hp:7,actions:3,hand:[card],discard:[]}},equipped:{[hero]:{Weapon:'EQ121'}},
  tiles:Object.fromEntries(Array.from({length:5},(_,x)=>[x+',0',{name:'Road '+x,edges:{W:x>0,E:x<4},enemies:[]}]))};
 const body=g.heroRuntimeStates[hero];
 if(lethal){
  primary.hp=7;
  neighbor.conditions=[{name:'Barrier',remaining:2}];
 }
 g.tiles['3,0'].enemies=legal?[primary,neighbor]:[];
 g.tiles['4,0'].enemies=[control];
 if(blocked){
  g.tiles['0,0'].edges.S={open:false};
  g.tiles['0,1']={name:'Blocked alcove',edges:{N:{open:false}},enemies:[behind]};
 }
 const prompts=[],hits=[],riders=[];
 vm.runInNewContext(dispatch,{
  card,g,playExtraCard(){},mine:c=>c?.id===card.id,controlledHero:()=>hero,
  runtimeHeroState:()=>body,heroPos:()=>body,key:(x,y)=>x+','+y,
  DIR:['N','E','S','W'],V:{N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]},OP:{N:'S',E:'W',S:'N',W:'E'},
  livingEnemies:tile=>tile.enemies.filter(en=>en.hp>0),busy:()=>false,heroDefeated:()=>false,
  extraCardActionCost32611:who=>card.cost,heroDisplayName:who=>who,ascEnemyWorld1074:W,
  window:{ascEnemyWorld1074:W,ascEnemyRuntime1074:{damage(en,incoming,attack){
   const result=W.damageEnemy(g,en,incoming,{...attack,damageType:'Physical'});
   riders.push({enemy:en.name,incoming,damage:result.damage,isAttack:attack.isAttack,cardUid:attack.equipmentCardUid1061});
   return result.damage;
  }}},
  log(){},render(){},mpScheduleState(){},confirm:()=>false,
  prompt(message){
   prompts.push(message);
   const choice=message.split(/\r?\n|\\n/).find(line=>line.includes(primary.name));
   return choice?.match(/^(\d+)\./)?.[1]??null;
  },
  discardExtraCard(who,played){body.discard.push(body.hand.splice(body.hand.indexOf(played),1)[0]);},
  runtimeHeroAttackEnemy(who,played,{en,dist},bonus){
   const incoming=4+bonus-en.armor;
   const result=W.damageEnemy(g,en,incoming,{attackerId:who,attackerKind:'hero',isAttack:true,
    damageType:'Fire',equipmentCard1061:played.id,kindledFocus1061:{cardUid:played.uid,castId:'one-combustion'}});
   hits.push({enemy:en.name,dist,bonus,incoming,damage:result.damage});
   return en.hp<=0;
  },
 });
 return {body,hits,riders,prompts,primary,neighbor,control,behind,receipt:W.kindledFocusReceipt(g,hero)};
}

test('paid Combustion reaches exactly three connections and deals no follow-up when its primary survives',()=>{
 const {body,hits,prompts,primary,neighbor,control,behind,receipt}=cast({blocked:false});
 assert.deepEqual(hits,[{enemy:primary.name,dist:3,bonus:3,incoming:6,damage:7}]);
 assert.equal(prompts.length,1);
 assert.equal(prompts[0].includes(control.name),false);
 assert.deepEqual([primary.hp,neighbor.hp,control.hp,behind.hp],[13,20,20,20]);
 assert.equal(body.actions,1);assert.deepEqual(body.hand,[]);assert.deepEqual(body.discard,[card]);
 assert.equal(receipt.cardUid,card.uid);
});

test('paid Combustion omits an Enemy behind a closed connection',()=>{
 const {prompts,behind}=cast();
 assert.equal(prompts.some(prompt=>prompt.includes(behind.name)),false);
 assert.equal(behind.hp,20);
});

test('Combustion stays in hand with its Actions when its only Enemies are behind a closed connection or out of range',()=>{
 const {body,hits,prompts,receipt}=cast({legal:false});
 assert.deepEqual(hits,[]);assert.deepEqual(prompts,[]);
 assert.equal(body.actions,3);assert.deepEqual(body.hand,[card]);assert.deepEqual(body.discard,[]);
 assert.equal(receipt,null);
});

test('Combustion’s separate two damage respects the different same-site Enemy’s Barrier after a lethal hit',()=>{
 const {primary,neighbor,body,riders}=cast({blocked:false,lethal:true});
 assert.equal(primary.hp,0);
 assert.equal(neighbor.hp,20);assert.deepEqual(neighbor.conditions,[]);
 assert.deepEqual(riders,[{enemy:neighbor.name,incoming:2,damage:0,isAttack:false,cardUid:card.uid}]);
 assert.equal(body.actions,1);assert.deepEqual(body.discard,[card]);
});
