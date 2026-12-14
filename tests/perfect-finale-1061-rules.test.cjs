'use strict';

const assert=require('node:assert/strict');
const test=require('node:test');
const R=require('../public/healing-summons-rules-33627.js');
const W=require('../public/enemy-world-v1074.js');

const hero='Lucien';
const card={id:'H015-020',uid:'real-finale',name:'Perfect Finale',cost:3};
const use=(game,args={})=>R.playCard(game,hero,{cardId:card.id,cardUid:card.uid,tileKey:'1,0',...args},{commandId:'paid-finale'});
const step=(game,tileKey)=>R.continuePerfectFinale(game,hero,{finaleId:'paid-finale',tileKey});
const enemy=(id,name)=>({id,roomEnemyId3301:name,enemyUid1074:name,hp:12,maxHp:12,conditions:[]});
function setup(){
 const t=(name,edges)=>({name,id:'L002',edges,visited:true,enemies:[],traits:[]});
 const game={partyHeroes:[hero],activeHero:hero,round:2,phase:'Hero Phase',
  campaign:{instanceId32537:'same-campaign',currentQuest:'Q003',questAttempt:1,downtime:false},
  heroRuntimeStates:{[hero]:{hp:9,x:0,y:0,actions:3,conditions:[],hand:[{...card}],discard:[]}},
  tiles:{'0,0':t('Start',{E:true}),'1,0':t('First',{E:true,W:true}),
   '2,0':t('Second',{E:true,W:true}),'3,0':t('Third',{W:true})}};
 W.state(game);
 return game;
}

test('Perfect Finale leaves Actions and the held card intact when its first Move cannot be committed',()=>{
 const game=setup(),b=R.body(game,hero);
 assert.match(use(game,{tileKey:null}).error,/legal connected/);
 assert.match(use(game,{cardUid:'different-copy'}).error,/acting Hero’s hand/);
 game.tiles['0,0'].traits.push('Difficult Terrain');
 assert.match(use(game).error,/entry cost/);
 assert.equal(b.actions,3);
 assert.deepEqual(b.hand,[card]);
 assert.equal(R.perfectFinaleUsed(game),false);
 assert.equal(R.perfectFinaleReceipt(game,hero),null);
 b.actions++;
 assert.equal(use(game).cost,4);
 assert.equal(b.actions,0);
 assert.deepEqual(b.discard,[card]);
 assert.equal(R.perfectFinaleUsed(game),true);
});

test('Perfect Finale once-per-Quest receipt survives a stale snapshot and rejects a second paid play',()=>{
 const game=setup(),stale=structuredClone(game),b=R.body(game,hero);
 const first=use(game);
 assert.equal(first.cost,3);
 assert.equal(first.moved[0],hero);
 const forged=structuredClone(game);
 R.preservePerfectFinale(stale,forged);
 assert.equal(R.perfectFinaleUsed(forged),false);
 assert.equal(R.perfectFinaleReceipt(forged,hero),null);
 R.preservePerfectFinale(game,stale);
 assert.equal(R.perfectFinaleUsed(stale),true);
 assert.deepEqual(R.perfectFinaleReceipt(stale,hero),R.perfectFinaleReceipt(game,hero));
 assert.equal(step(game,null).finished,true);
 b.actions=3;
 b.hand.push(b.discard.pop());
 assert.match(use(game,{tileKey:'2,0'}).error,/already been used this Quest/);
 assert.equal(b.actions,3);
 assert.deepEqual(b.hand,[card]);
 const fresh=structuredClone(game);
 fresh.campaign.questAttempt=2;
 R.preservePerfectFinale(game,fresh,{freshAttempt:true});
 assert.equal(R.perfectFinaleUsed(fresh),false);
 assert.equal(R.perfectFinaleReceipt(fresh,hero),null);
});

test('Perfect Finale continuation binds the two actual Moves and three different Enemies to its owner',()=>{
 const game=setup(),first=game.tiles['1,0'],second=game.tiles['2,0'];
 first.enemies=[enemy('E001','first')];
 second.enemies=[enemy('E002','second'),enemy('E003','third'),enemy('E004','fourth')];
 use(game);
 const attack=enemyId=>R.perfectFinaleAttack(game,hero,{finaleId:'paid-finale',enemyId});
 assert.match(step(game,'2,0').error,/connected revealed/);
 assert.equal(attack('second'),null);
 assert.equal(R.perfectFinaleAttack(game,'Aldric',{finaleId:'paid-finale',enemyId:'first'}),null);
 assert.ok(attack('first'));
 R.recordPerfectFinaleAttack(game,hero,'paid-finale',['first','first']);
 assert.equal(attack('first'),null);
 first.enemies[0].hp=0;
 assert.equal(step(game,'2,0').tileKey,'2,0');
 for(const id of ['second','third']){
  assert.ok(attack(id));
  R.recordPerfectFinaleAttack(game,hero,'paid-finale',[id,id]);
 }
 assert.equal(attack('fourth'),null);
 assert.match(step(game,'3,0').error,/second Move/);
 assert.equal(step(game,null).finished,true);
 assert.equal(R.perfectFinaleUsed(game),true);
});

test('Fancy Footwork needs actual damage, a free connected departure and no other engaging Enemy',()=>{
 const game=setup(),b=R.body(game,hero),tile=game.tiles['1,0'];
 game.levels={Lucien:2};
 tile.enemies=[enemy('E001','target'),enemy('E002','another')];
 use(game);
 R.recordPerfectFinaleAttack(game,hero,'paid-finale',['target','target'],{damage:2});
 assert.equal(b.perfectFinale1061.footwork,undefined);
 tile.enemies[0].hp=0;
 R.recordPerfectFinaleAttack(game,hero,'paid-finale',['another','another'],{damage:0});
 assert.equal(b.perfectFinale1061.footwork,undefined);
 tile.enemies.push(enemy('E003','next'));tile.enemies[1].hp=0;
 R.recordPerfectFinaleAttack(game,hero,'paid-finale',['next','next'],{damage:2});
 const offer=b.perfectFinale1061.footwork;
 assert.ok(offer);
 assert.match(step(game,'2,0').error,/Fancy Footwork/);
 assert.match(R.continuePerfectFinale(game,hero,{finaleId:'paid-finale',footworkId:offer.id,tileKey:'3,0'}).error,/legal connected/);
 assert.equal(b.actions,0);
 assert.equal(b.x,1);
 assert.equal(b.perfectFinale1061.footwork.id,offer.id);
 const move=R.continuePerfectFinale(game,hero,{finaleId:'paid-finale',footworkId:offer.id,tileKey:'2,0'});
 assert.equal(move.tileKey,'2,0');
 assert.equal(b.actions,0);
 assert.equal(b.perfectFinale1061.steps,1);
 assert.equal(b.perfectFinale1061.entered,'1,0');
 assert.equal(game.heroAbilityRuntime3362.round['Lucien::Fancy Footwork'],game.round);
 assert.equal(R.perfectFinaleTargets(game,hero).length,0);
 assert.match(R.continuePerfectFinale(game,hero,{finaleId:'paid-finale',footworkId:offer.id,tileKey:'3,0'}).error,/current Fancy Footwork/);
});

test('EQ011 blocks only the earned Fancy Footwork move while Perfect Finale is resolving',()=>{
 const game=setup(),b=R.body(game,hero),first=game.tiles['1,0'];
 const target={...enemy('E001','target'),hp:2};
 game.levels={Lucien:2};
 game.equipped={Lucien:{Weapon:'EQ011'}};
 first.enemies=[target];
 assert.equal(use(game).cost,3);
 assert.deepEqual(b.discard,[card]);
 const selected=R.perfectFinaleAttack(game,hero,{finaleId:'paid-finale',enemyId:'target'});
 assert.equal(selected.actual.en,target);
 const hit=W.damageEnemy(game,target,2,{attackerId:hero,attackerKind:'hero',isAttack:true,melee:true});
 assert.equal(hit.damage,2);
 assert.ok(R.recordPerfectFinaleAttack(game,hero,'paid-finale',['target','target'],{damage:hit.damage}));
 assert.equal(target.hp,0);
 assert.deepEqual(b.perfectFinale1061.attacked,['target']);
 assert.equal(b.perfectFinale1061.footwork,undefined);
 assert.equal(game.heroAbilityRuntime3362?.round?.['Lucien::Fancy Footwork'],undefined);
 assert.equal(b.x,1);
 assert.equal(b.actions,0);
 assert.equal(step(game,'2,0').tileKey,'2,0');
 assert.equal(b.perfectFinale1061.steps,2);
 assert.equal(b.x,2);
 assert.equal(b.actions,0);
 assert.deepEqual(b.discard,[card]);
 assert.equal(step(game,null).finished,true);
});

test('Only an unspent equipped Halberd can claim one damage to a different visible Enemy here',()=>{
 const game=setup(),tile=game.tiles['1,0'];
 const primary=enemy('E001','target'),eligible=enemy('E002','neighbor'),hidden=enemy('E003','hidden');
 hidden.conditions.push('Hidden');
 tile.enemies=[primary,eligible,hidden];game.tiles['2,0'].enemies=[enemy('E004','distant')];
 game.equipped={Lucien:{Weapon:'EQ032'}};
 const target={id:'target',t:tile};
 const event={enemyId:'neighbor',incoming:1,attack:{attackerId:hero,isAttack:false,damageType:'Physical',finaleEquipment1061:'EQ032'}};
 const check=variant=>R.permitPerfectFinaleSweep(game,hero,target,{...event,...variant});
 assert.equal(check(),true);
 for(const variant of [
  {enemyId:'target'},{enemyId:'distant'},{enemyId:'hidden'},{incoming:2},
  {attack:{...event.attack,isAttack:true}},{attack:{...event.attack,finaleEquipment1061:'EQ018'}}
 ])assert.equal(check(variant),false);
 game.equipped.Lucien.Weapon='EQ018';
 assert.equal(check(),false);
 game.equipped.Lucien.Weapon='EQ032';
 R.markPerfectFinaleSweep(game,hero);
 assert.equal(check(),false);
});

test('Perfect Finale treats a legacy Location without traits as ordinary terrain',()=>{
 const game=setup(),b=R.body(game,hero);
 delete game.tiles['0,0'].traits;
 assert.equal(use(game).cost,3);
 assert.deepEqual([b.x,b.y,b.actions],[1,0,0]);
});

for(const [actor,cardId,name] of [['Lucien','H015-006','Passing Strike'],['Cassian','H008-002','Rapier Flourish']]){
 test(`${name} needs the spent physical card and keeps free movement separate from Heavy Swing`,()=>{
  const game=setup(),b=game.heroRuntimeStates[actor]=R.body(game,hero);
  game.activeHero=actor;game.partyHeroes=[actor];b.actions=0;
  const spent={id:cardId,uid:'physical-move-card',name,cost:1};
  b.hand=[spent];b.discard=[];
  game.equipped={[actor]:{Weapon:'EQ003'}};
  const offer=()=>R.offerAttackMoveCard1061(game,actor,cardId,spent.uid,'attack-1');
  assert.equal(offer(),null);
  b.discard.push(b.hand.pop());
  game.equipped[actor].Weapon='EQ011';
  assert.equal(offer(),null);
  assert.deepEqual(R.passiveChoices(game,actor),[]);
  game.equipped[actor].Weapon='EQ003';
  game.tiles['0,0'].enemies=[enemy('E001','living-foe')];
  assert.equal(offer(),null);
  game.tiles['0,0'].enemies=[];
  const choice=offer();assert.ok(choice);
  assert.equal(offer(),null);
  assert.match(R.resolveChoice(game,actor,{choiceId:choice.id,tileKey:'2,0'}).error,/legal connected/);
  game.equipped[actor].Weapon='EQ011';
  assert.match(R.resolveChoice(game,actor,{choiceId:choice.id,tileKey:'1,0'}).error,/legal connected/);
  game.equipped[actor].Weapon='EQ003';
  assert.equal(R.resolveChoice(game,actor,{choiceId:choice.id,tileKey:'1,0'}).cost,0);
  assert.deepEqual([b.actions,b.x,b.discard[0].uid],[0,1,spent.uid]);
  if(actor==='Lucien')assert.equal(b.nextAttackBonus,1);
  assert.match(R.resolveChoice(game,actor,{choiceId:choice.id,tileKey:'1,0'}).error,/current healing passive/);
 });
}

for(const [actor,cardId,name] of [['Lucien','H015-006','Passing Strike'],['Cassian','H008-002','Rapier Flourish']])
 test(`SD058 ${name} quotes and settles only the paid voluntary Cave-In departure`,()=>{
  const game=setup(),unit=game.heroRuntimeStates[actor]=R.body(game,hero);
  game.activeHero=actor;game.partyHeroes=[actor];unit.actions=0;
  unit.statusActivation33627={start:'cave-in-after-attack'};
  const spent={id:cardId,uid:'paid-cave-in-strike',name,cost:1};
  unit.hand=[];unit.discard=[spent];
  game.equipped={[actor]:{Weapon:'EQ003'}};
  const mine=game.tiles['0,0'];
  Object.assign(mine,{id:'L018',name:'Abandoned Mine',terrain:'Mine',traits:['Underground','Mine','Difficult Terrain'],
   rubbleSearch:true,rubble1058:1,rubbleIntroducedDifficultTerrain1058:true});
  Object.assign(game.tiles['1,0'],{id:'L026',name:'Crystal Cavern',terrain:'Cave',traits:['Underground','Crystal Cavern']});
  const offer=()=>R.offerAttackMoveCard1061(game,actor,cardId,spent.uid,'attack-with-a-rubble-departure');
  assert.equal(offer(),null);
  unit.actions=1;
  assert.deepEqual(R.attackMoveCardDestinations1061(game,actor,cardId).map(({key,cost,moveActions})=>
   [key,cost,moveActions]),[['1,0',1,2]]);
  const choice=offer();assert.ok(choice);
  const declined=structuredClone(game);
  assert.equal(R.resolveChoice(declined,actor,{choiceId:choice.id,tileKey:null}).declined,true);
  assert.equal(R.body(declined,actor).actions,1);
  assert.equal(declined.tiles['0,0'].rubbleSearch,true);
  assert.equal(R.resolveChoice(game,actor,{choiceId:choice.id,tileKey:'1,0'}).cost,1);
  assert.deepEqual([unit.actions,unit.x,unit.discard[0].uid],[0,1,spent.uid]);
  assert.equal(W.S.moveActionsUsed(game,actor),2);
  assert.deepEqual(mine.traits,['Underground','Mine']);
  for(const key of ['rubbleSearch','rubble1058','rubbleIntroducedDifficultTerrain1058'])assert.equal(mine[key],undefined);
  assert.match(R.resolveChoice(game,actor,{choiceId:choice.id,tileKey:'1,0'}).error,/current healing passive/);
 });

function addSharedRubble(game,key){
 const mine=game.tiles[key];
 Object.assign(mine,{id:'L018',name:'Abandoned Mine',terrain:'Mine',
  traits:['Underground','Mine','Difficult Terrain'],rubbleSearch:true,rubble1058:1,rubbleIntroducedDifficultTerrain1058:true});
 return mine;
}

for(const departure of ['first','second'])test(`SD058 charges and clears shared Rubble on Perfect Finale’s ${departure} paid Move`,()=>{
 const game=setup(),unit=R.body(game,hero),mine=addSharedRubble(game,departure==='first'?'0,0':'1,0');
 if(departure==='second')assert.equal(use(game).cost,3);
 const move=()=>departure==='first'?use(game):step(game,'2,0');
 assert.match(move().error,/entry cost|affordable connected/);
 assert.equal(unit.x,departure==='first'?0:1);
 assert.equal(unit.actions,departure==='first'?3:0);
 assert.equal(mine.rubbleSearch,true);
 assert.equal(mine.rubble1058,1);
 assert.deepEqual(unit.discard,departure==='first'?[]:[card]);
 unit.actions++;
 const moved=move();
 assert.equal(moved.error,undefined);
 assert.equal(unit.x,departure==='first'?1:2);
 assert.equal(unit.actions,0);
 assert.equal(R.perfectFinaleReceipt(game,hero).steps,departure==='first'?1:2);
 assert.deepEqual(unit.discard,[card]);
 assert.equal(mine.rubbleSearch,undefined);
 assert.equal(mine.rubble1058,undefined);
 assert.deepEqual(mine.traits,['Underground','Mine']);
});

test('SD058 charges for earned Fancy Footwork during Perfect Finale without spending one of the card’s two Moves',()=>{
 const game=setup(),unit=R.body(game,hero),mine=addSharedRubble(game,'1,0');
 const target=enemy('E001','present-target');
 game.levels={Lucien:2};
 unit.actions=4;
 mine.enemies.push(target);
 assert.equal(use(game).cost,3);
 assert.ok(R.perfectFinaleAttack(game,hero,{finaleId:'paid-finale',enemyId:'present-target'}));
 assert.equal(W.damageEnemy(game,target,2,{attackerId:hero,attackerKind:'hero',isAttack:true,melee:true}).damage,2);
 R.recordPerfectFinaleAttack(game,hero,'paid-finale',['present-target','present-target'],{damage:2});
 const {footwork}=R.perfectFinaleReceipt(game,hero);
 assert.ok(footwork);
 const args={finaleId:'paid-finale',footworkId:footwork.id,tileKey:'2,0'};
 const unaffordable=structuredClone(game);
 R.body(unaffordable,hero).actions=0;
 const before=structuredClone(unaffordable);
 assert.match(R.continuePerfectFinale(unaffordable,hero,args).error,/legal connected revealed Location/);
 assert.deepEqual(unaffordable,before);
 const result=R.continuePerfectFinale(game,hero,args);
 assert.equal(result.error,undefined);
 assert.equal(unit.x,2);
 assert.equal(unit.actions,0);
 assert.equal(R.perfectFinaleReceipt(game,hero).steps,1);
 assert.equal(mine.rubbleSearch,undefined);
 assert.deepEqual(mine.traits,['Underground','Mine']);
});
