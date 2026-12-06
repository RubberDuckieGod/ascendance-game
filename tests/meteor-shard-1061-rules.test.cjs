'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const S=require('../public/status-rules-33627.js');
const W=require('../public/enemy-world-v1074.js');

const source=fs.readFileSync(require.resolve('../public/index.html'),'utf8');
const header='const HERO_RUNTIME_CARDS=';
const row=source.split('\n').find(line=>line.trimStart().startsWith(header)).trim();
const printed=JSON.parse(row.slice(header.length,-1)).Vaelis.find(card=>card.id==='H004-006');
const card={...printed,uid:'physical-meteor-shard'};
const actor='Vaelis';
const take=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));
const dispatch=[
 take(' const _runtimeHeroAttackEnemy32532=',' const _aldricCardAttack32532='),
 'const performAttack=runtimeHeroAttackEnemy;',
 'runtimeHeroAttackEnemy=(h,c,q,b,i)=>withCard(c,()=>performAttack(h,c,q,b,i));',
 take('function caveCardRange','function moveDamagedEnemyPrompt'),
 take('function extraAttackOnce','const _playExtraCard317'),
 take('const _playExtraCard317','// 3.19.0 — Search Deck Mechanics Audit'),
 'playExtraCard(card)',
].join('\n');

function cast({arcane=true,neighbor=true}={}){
 const enemy=(name,id='E001')=>({...W.C.get(id),enemyId:id,enemyUid1074:name,name,hp:20,armor:1,conditions:[],enemyState1074:{}});
 const local=enemy('Local'),distant=enemy('Distant');
 const fireproof=enemy('Fireproof','E061');
 const legal=[fireproof,enemy('First eligible'),enemy('Second eligible'),enemy('Unselected')];
 const body={x:0,y:0,hp:8,actions:3,playedSpellRound:1,hand:[card],discard:[]};
 const tiles={
  '0,0':{name:'Vaelis Location',edges:{E:true},enemies:[local],traits:arcane?['Arcane']:[]},
  '1,0':{name:'Connected Location',edges:{W:true,E:true},enemies:neighbor?legal:[]},
  '2,0':{name:'Distant Location',edges:{W:true},enemies:[distant]},
 };
 const g={tiles,phase:'Hero Phase',round:1,partyHeroes:[actor],activeHero:actor,
  heroRuntimeStates:{[actor]:body},equipped:{[actor]:{Weapon:'EQ121'}}};
 const selections=[],hits=[];
 let activeCard;
 vm.runInNewContext(dispatch,{
  card,g,playExtraCard(){},controlledHero:()=>actor,runtimeHeroState:()=>body,
  key:(x,y)=>x+','+y,graphDistance:(x,y,tx,ty)=>Math.abs(tx-x)+Math.abs(ty-y),
  livingEnemies:tile=>tile.enemies.filter(en=>en.hp>0),
  extraTileForHero:()=>tiles['0,0'],extraArcaneHere:()=>tiles['0,0'].traits.includes('Arcane'),ascEnemyWorld1074:W,
  heroPos:()=>body,
  hasCond:S.has,busy:()=>false,vaelisArcaneConduitApplied3279:Symbol('discount'),window:{},
  log(){},render(){},mpScheduleState(){},clearHiddenOnAttack(){},q001AfterEnemyDefeat(){},
  heroDisplayName:who=>who,markedBonus32532:()=>0,extraAttack:()=>3,effArmor:en=>en.armor,
  bonusText32532:()=>'',extraAttackParts32532:()=>[],
  runtimeHeroAttackEnemy(){throw Error('Expected the current expanded-Hero Attack resolver.');},
  withCard(played,resolve){activeCard=played;try{return resolve();}finally{activeCard=null;}},
  discardExtraCard(who,played){body.discard.push(body.hand.splice(body.hand.indexOf(played),1)[0]);},
  prompt(message){selections.push(message);return message.includes('choose Location')?'2':'1';},
  addCond(en,status,sourceId){
   const wasPresent=S.has(en,status);
   if(!wasPresent)en.conditions.push(status);
   if(S.printedAttackStatus(sourceId)===status)S.recordPrintedAttackStatus(en,sourceId,{round:g.round,wasPresent});
   else S.recordApplication(en,status,{round:g.round});
  },
  ascStatusRules33627:{...S,damage(en,incoming){
   const attack={attackerId:actor,attackerKind:'hero',isAttack:true,damageType:'Fire',
    equipmentCard1061:activeCard.id,kindledFocus1061:{cardUid:activeCard.uid,castId:'meteor-cast'}};
   const result=W.damageEnemy(g,en,incoming,attack);
   hits.push([en.name,result.damage,W.kindledFocusReceipt(g,actor)?.cardUid]);
   return result.damage;
  }},
 });
 return {body,local,distant,legal,selections,hits};
}

test('paid Meteor Shard excludes its own Location and a distant Location and selects up to three Enemies in one connected Location',()=>{
 const {body,local,distant,legal,selections,hits}=cast();
 assert.equal(selections.some(message=>message.includes('choose Location')),false);
 assert.deepEqual(hits,[['Fireproof',0,undefined],['First eligible',3,card.uid],['Second eligible',3,card.uid]]);
 assert.equal(local.hp,20);assert.equal(distant.hp,20);assert.equal(legal[3].hp,20);
 assert.equal(body.actions,1);assert.equal(body.hand.length,0);assert.deepEqual(body.discard,[card]);
 const empty=cast({neighbor:false});
 assert.deepEqual(empty.hits,[]);assert.equal(empty.body.actions,3);assert.deepEqual(empty.body.hand,[card]);
});

test('paid Arcane Meteor Shard damage consumes its Burning at the next start and ordinary Burning retains its end trigger',()=>{
 const {legal}=cast();
 const [immune,first,second,unselected]=legal;
 assert.equal(S.has(immune,'Burning'),false);
 assert.equal(S.has(unselected,'Burning'),false);
 for(const enemy of [first,second]){
  assert.equal(S.has(enemy,'Burning'),true);
  const saved=JSON.parse(JSON.stringify(enemy)),before=saved.hp;
  const step={token:'next-enemy-activation'};
  assert.deepEqual(S.start(saved,step).events,[{status:'Burning',kind:'damage',amount:1},{status:'Burning',kind:'remove'}]);
  assert.equal(saved.hp,before-1);assert.equal(S.has(saved,'Burning'),false);
  assert.equal(S.start(saved,step).duplicate,true);
  S.end(saved,step);S.end(saved,{token:'later-enemy-activation'});
  assert.equal(saved.hp,before-1);
 }
 const {legal:ordinary}=cast({arcane:false});
 assert.equal(ordinary.some(en=>S.has(en,'Burning')),false);
 const stock={hp:4,conditions:['Burning']},step={token:'regular'};
 S.start(stock,step);assert.equal(stock.hp,4);
 S.end(stock,step);assert.equal(stock.hp,3);assert.equal(S.has(stock,'Burning'),true);
});
