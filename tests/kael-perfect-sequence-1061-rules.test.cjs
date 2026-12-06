'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const Attack=require('../public/enemy-hero-attack-v1074.js');
const Status=require('../public/status-rules-33627.js');
const Sequence=require('../public/kael-perfect-sequence-1061.js');
const W=require('../public/enemy-world-v1074.js');

function arena(){
 const enemy={id:'E018',roomEnemyId3301:'bodyguard',name:'Goblin Bodyguard',hp:40,armor:3,conditions:[]};
 const g={phase:'Hero Phase',round:3,activeHero:'Kael',partyHeroes:['Kael'],xp:{Kael:11900},levels:{Kael:15},
  campaign:{instanceId32537:'sequence-fixture',currentQuest:'Q004',levelRuntime3360:{quest:'Q004',round:3,
   hero:{Kael:{used:{},round:{actionTypes:['Attack','Move','Search']}}}}},
  heroRuntimeStates:{Kael:{hp:7,maxHp:9,x:0,y:0,actions:0,conditions:[],deck:[],hand:[],discard:[]}},
  roomAuthority3300:{turnHero:'Kael',startSeqByHero:{Kael:1}},
  equipped:{Kael:{Weapon:'EQ054',Accessory:[]}},equippedInstances1061:{Kael:{Weapon:{id:'EQ054',instanceId:'sequence-bow'}}},
  tiles:{'0,0':{id:'L001',revealed:true,edges:{E:true},enemies:[]},
   '1,0':{id:'L007',revealed:true,edges:{W:true,E:true},enemies:[]},
   '2,0':{id:'L001',revealed:true,edges:{W:true},enemies:[enemy]}}};
 return {g,enemy,request:{targetId:'bodyguard',copy:'EQ054:copy:sequence-bow'}};
}

test('Kael Perfect Sequence uses both Armor bypass effects and unloads only his physical Heavy Crossbow at 0 Actions',()=>{
 const {g,enemy,request}=arena();
 g[Attack.explosiveCrossbowField]={'EQ054:copy:other-bow':true};
 const result=Sequence.resolve(g,'Kael',request,{commandId:'free-strike'});
 assert.equal(result.error,undefined);
 assert.equal(result.cost,0);
 assert.deepEqual({...result.perfectSequence,scope:undefined},{scope:undefined,round:3,commandId:'free-strike',
  targetId:'bodyguard',enemyId:'bodyguard',weaponId:'EQ054',copy:request.copy,hpBefore:40,hpAfter:33,armor:0,damage:7});
 assert.equal(enemy.hp,33);
 assert.equal(g.heroRuntimeStates.Kael.actions,0);
 assert.deepEqual(g[Attack.explosiveCrossbowField],{'EQ054:copy:other-bow':true,[request.copy]:true});
 assert.equal(Sequence.used(structuredClone(g)),true);
 g.round++;
 assert.match(Sequence.resolve(g,'Kael',request).error,/already been used this Quest/);
 const later=structuredClone(g);
 later.campaign.currentQuest='Q005';
 Sequence.preserve(g,later,{freshAttempt:true});
 assert.equal(Sequence.used(later),false);
});

test('Kael Perfect Sequence requires distinct actions, the same active turn, a loaded copy and a legal target',()=>{
 const {g,enemy,request}=arena();
 assert.match(Sequence.resolve(g,'Kael',request,{turnHero:'Aldric'}).error,/current Hero turn/);
 assert.match(Sequence.resolve(g,'Kael',request,{room:true}).error,/two other different Actions/);
 assert.equal(Sequence.record(g,'Kael','Attack'),true);
 assert.equal(Sequence.record(g,'Kael','Attack'),false);
 assert.equal(Sequence.record(g,'Kael','Move'),true);
 assert.equal(Sequence.record(g,'Kael','Search'),true);
 assert.deepEqual(Sequence.types(g,true),['Attack','Move','Search']);
 g.campaign.levelRuntime3360.hero.Kael.perfectSequenceTurn1061=Status.activationToken(g,'Kael');
 g.roomAuthority3300.startSeqByHero.Kael++;
 assert.match(Sequence.resolve(g,'Kael',request,{room:true}).error,/two other different Actions/);
 assert.match(Sequence.resolve(g,'Kael',request).error,/two other different Actions/);
 delete g.campaign.levelRuntime3360.hero.Kael.perfectSequenceTurn1061;
 g.tiles['1,0'].edges.E=false;
 assert.match(Sequence.resolve(g,'Kael',request).error,/visible Enemy in range/);
 g.tiles['1,0'].edges.E=true;
 assert.match(Sequence.resolve(g,'Kael',{...request,copy:'different-bow'}).error,/equipped Heavy Crossbow changed/);
 g[Attack.explosiveCrossbowField]={[request.copy]:true};
 assert.match(Sequence.resolve(g,'Kael',request).error,/Reload the Heavy Crossbow/);
 assert.equal(Sequence.used(g),false);
 assert.equal(enemy.hp,40);
 g.campaign.levelRuntime3360.hero.Kael.used[15]=true;
 assert.equal(Sequence.used(g),true);
});

test('Kael records resolved solo Actions once and discards the prior activation’s types',()=>{
 const {g}=arena(),progression=g.campaign.levelRuntime3360.hero.Kael;
 delete g.roomAuthority3300;
 delete progression.round.actionTypes;
 assert.equal(Sequence.recordLocal(g,'Kael','Attack'),true);
 assert.equal(Sequence.recordLocal(g,'Kael','Attack'),false);
 assert.equal(Sequence.recordLocal(g,'Kael','Move'),true);
 assert.deepEqual(Sequence.types(g),['Attack','Move']);
 g.heroAbilityRuntime3362={counters:{'turn:Kael':2}};
 assert.deepEqual(Sequence.types(g),[]);
 assert.equal(Sequence.recordLocal(g,'Kael','Search'),true);
 assert.deepEqual(Sequence.types(g),['Search']);
 assert.match(Sequence.offer(g,'Kael').error,/two other different Actions/);
});

test('A legal solo Perfect Sequence Attack can finish at 0 Actions before the round advances',()=>{
 const {g,request}=arena();
 assert.equal(Sequence.pendingSoloAttack(g,'Kael'),true);
 assert.equal(Sequence.pendingSoloAttack(g,'Aldric'),false);
 g.passedHeroes32521={Kael:true};
 assert.equal(Sequence.pendingSoloAttack(g,'Kael'),false);
 g.passedHeroes32521.Kael=false;
 g[Attack.explosiveCrossbowField]={[request.copy]:true};
 assert.equal(Sequence.pendingSoloAttack(g,'Kael'),false);
 delete g[Attack.explosiveCrossbowField];
 assert.equal(Sequence.resolve(g,'Kael',request,{commandId:'last-action-repeat'}).cost,0);
 assert.equal(Sequence.pendingSoloAttack(g,'Kael'),false);
});

test('EQ114 Perfect Sequence uses its exact crossbow at one remaining Attack and leaves a capped use untouched',()=>{
 const {g,enemy}=arena(),hero='Kael';
 g.equipped.Kael.Weapon='EQ114';
 g.equippedInstances1061.Kael.Weapon.id='EQ114';
 g.tiles['1,0'].enemies.push(g.tiles['2,0'].enemies.pop());
 W.damageEnemy(g,enemy,0,{attackerId:hero,isAttack:true,eventId:'first'});
 const offer=Sequence.offer(g,hero);
 assert.equal(offer.copy,'EQ114:copy:sequence-bow');
 const request={targetId:'bodyguard',copy:offer.copy};
 const allowed=structuredClone(g);
 const result=Sequence.resolve(allowed,hero,request,{commandId:'allowed-repeat'});
 assert.ok(result.perfectSequence.damage>0);
 assert.equal(result.cost,0);
 assert.equal(result.perfectSequence.weaponId,'EQ114');
 assert.equal(W.wargHunterAttackBlocked(allowed,hero),true);
 W.damageEnemy(g,enemy,0,{attackerId:hero,isAttack:true,eventId:'second'});
 const before=structuredClone(g);
 assert.match(Sequence.offer(g,hero).error,/Slow Reload/);
 assert.match(Sequence.resolve(g,hero,request,{commandId:'third'}).error,/Slow Reload/);
 assert.deepEqual(g,before);
 assert.equal(Sequence.used(g),false);
});

for(const weaponId of ['EQ054','EQ114'])for(const openingSurvives of [false,true])test(
 `LT147 ${weaponId} Perfect Sequence ${openingSurvives?'keeps the previous Ember receipt':'adds one separate damage after the first qualifying repeat'}`,()=>{
  const {g,enemy}=arena(),hero='Kael',heavy=weaponId==='EQ054';
  const opening={id:'E001',roomEnemyId3301:'sequence-opening',name:'Opening Raider',hp:openingSurvives?30:1,conditions:[]};
  g.tiles['1,0'].enemies.push(opening);
  g.equipped.Kael.Weapon=weaponId;
  g.equippedInstances1061.Kael.Weapon.id=weaponId;
  g.inventory={Kael:[{id:'LT147',kind:'loot',qty:1}]};
  const first=W.damageEnemy(g,opening,7,{attackerId:hero,attackerKind:'hero',eventId:'opening-strike',isAttack:true,weaponAttack:true,weaponId,ranged:true});
  const earlierMark=g[W.dragonfireField]?.[hero];
  assert.equal(first.defeated,!openingSurvives);
  assert.equal(earlierMark?.eventId,openingSurvives?'opening-strike':undefined);
  if(heavy){
   assert.equal(Attack.crossbowUnloaded(g,hero),true);
   delete g[Attack.explosiveCrossbowField][weaponId+':copy:sequence-bow'];
  }else{
   g.tiles['2,0'].enemies=[];
   g.tiles['1,0'].enemies.push(enemy);
  }
  const openingHp=opening.hp,messages=[];
  const result=Sequence.resolve(g,hero,{targetId:'bodyguard',copy:weaponId+':copy:sequence-bow'},
   {commandId:'free-repeat',log:message=>messages.push(message)});
  assert.equal(result.error,undefined);
  assert.equal(result.cost,0);
  const receipt=result.perfectSequence,mark=g[W.dragonfireField]?.[hero];
  assert.equal(receipt.damage,heavy?7:4);
  assert.equal(enemy.hp,40-receipt.damage-Number(!openingSurvives));
  assert.equal(opening.hp,openingHp);
  assert.equal(mark.eventId,openingSurvives?'opening-strike':'free-repeat');
  assert.deepEqual(receipt.dragonfire,openingSurvives?undefined:mark);
  assert.equal(messages.some(message=>message.includes('1 additional damage to Goblin Bodyguard')),!openingSurvives);
  assert.equal(g.heroRuntimeStates.Kael.actions,0);
  assert.equal(Attack.crossbowUnloaded(g,hero),heavy);
  assert.equal(W.wargHunterAttackBlocked(g,hero),!heavy);
 });

test('EQ134 Perfect Sequence repeats Kael’s local Basic with the real once-per-Round Opening Cut',()=>{
 const {g,enemy}=arena(),hero='Kael';
 g.equipped.Kael.Weapon='EQ134';
 g.equippedInstances1061.Kael.Weapon={id:'EQ134',instanceId:'sequence-daggers'};
 const request={copy:'EQ134:copy:sequence-daggers',targetId:'bodyguard'};
 assert.match(Sequence.offer(g,hero).error,/visible Enemy in range/);
 g.tiles['0,0'].enemies.push(g.tiles['2,0'].enemies.pop());
 const ready=Sequence.offer(g,hero);
 assert.equal(ready.targets.length,1);
 assert.equal(ready.copy,request.copy);
 assert.match(Sequence.resolve(g,hero,{...request,copy:'another'}).error,/equipped Balanced Daggers changed/);
 const damage=[];
 for(const stopped of ['ally','spent','ready']){
  const trial=structuredClone(g);
  if(stopped==='ally'){trial.partyHeroes.push('Aldric');trial.hero={x:0,y:0};trial.hp=12;}
  if(stopped==='spent')W.recordStarterAttackBonuses(trial,hero,['EQ134'],'earlier');
  const result=Sequence.resolve(trial,hero,request,{commandId:'daggers-repeat'});
  assert.equal(result.cost,0);
  assert.equal(result.perfectSequence.weaponId,'EQ134');
  assert.equal(result.perfectSequence.armor,2);
  damage.push(result.perfectSequence.damage);
  assert.equal(result.perfectSequence.hpAfter,enemy.hp-result.perfectSequence.damage);
  assert.equal(trial.heroRuntimeStates.Kael.actions,0);
  const used=trial.enemyRules1074.receipts.starterAttackBonuses1061?.Kael?.EQ134;
  assert.deepEqual(used,stopped==='ready'?{round:3,eventId:null}:stopped==='spent'?{round:3,eventId:'earlier'}:undefined);
 }
 assert.deepEqual(damage,[damage[0],damage[0],damage[0]+1]);
});
