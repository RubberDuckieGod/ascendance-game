'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const W=require('../public/enemy-world-v1074.js'),C=require('../public/enemy-catalog-v1074.js');
const Skewer=require('../public/dragon-lance-skewer-1061.js');
const hero='Aldric';
const ordinary=(id,name,edges)=>({id,name,edges,revealed:true,visited:true,traits:[],enemies:[]});
function fixture({hosted=false,actions=0}={}){
 const game={round:2,phase:'Hero Phase',activeHero:hero,partyHeroes:[hero,'Lyra'],hero:{x:0,y:0},
  hp:12,maxHp:12,actions,conditions:[],statusActivation33627:{start:'Aldric-1'},
  lyra:{x:0,y:0,hp:8,maxHp:8,actions:3,conditions:[],statusActivation33627:{start:'Lyra-1'}},
  equipped:{Aldric:{Weapon:'EQ033'},Lyra:{}},campaign:{currentQuest:'Q003',instanceId32537:'skewer-fixture'},
  tiles:{'0,0':ordinary('L003','Forest Path',{E:true,N:true}),'1,0':ordinary('L009','Ancient Ruins',{W:true,E:true}),
   '2,0':ordinary('L012','Goblin Cave',{W:true}),'0,-1':ordinary('L007','Hill Pass',{S:true})}};
 game.tiles['0,-1'].revealed=false;
 if(hosted)game.roomAuthority3300={turnHero:hero,round:2,started:{Aldric:true,Lyra:true},startSeqByHero:{Aldric:1,Lyra:1}};
 return game;
}
const weaponAttack=(eventId,overrides={})=>({eventId,attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,
 weaponId:'EQ033',ranged:false,melee:true,damageType:'Physical',...overrides});
function hit(game,eventId,{at='0,0',hp=1,attack={},damage=3,attackId=eventId}={}){
 const enemyId='target-'+eventId,row=structuredClone(C.get('E001'));
 const enemy={...row,enemyId:'E001',hp,max:hp,conditions:[],roomEnemyId3301:enemyId};
 game.tiles[at].enemies.push(enemy);
 const frame=weaponAttack(eventId,attack),result=W.damageEnemy(game,enemy,damage,frame,{recordSkewer1061:false});
 return {result,enemy,offer:Skewer.offer(game,frame,result,{attackId,enemyId,hpBefore:hp})};
}

test('EQ033 Skewer only opens on a Dragon Lance Attack that defeats an Enemy',()=>{
 for(const attack of [{isAttack:false},{weaponAttack:false},{weaponId:'EQ007'},{attackerKind:'environment'},
  {attackerId:'Lyra'},{equipmentRider1061:true}]){
  const game=fixture(),h=hit(game,'ineligible',{attack});
  assert.equal(h.result.defeated,true);assert.equal(h.offer,null);
 }
 const game=fixture(),h=hit(game,'survives',{hp:8,damage:1});
 assert.equal(h.enemy.hp,7);assert.equal(h.offer,null);
 const separate=fixture();separate.conditions=['Disarmed'];
 assert.equal(hit(separate,'disarmed').offer,null);
 const secondary=fixture(),indirect=weaponAttack('indirect');
 assert.equal(Skewer.offer(secondary,indirect,{defeated:true,damage:2,actual:1},{enemyId:'rider-only',hpBefore:2}),null);
 const legal=hit(fixture(),'uncharged');
 assert.equal(legal.result.defeated,true);
 assert.deepEqual(legal.offer.destinations,[{tileKey:'1,0',name:'Ancient Ruins',cost:0}]);
});

test('EQ033 Skewer waives the base Action and only accepts the owning Hero and one connected revealed step',()=>{
 const game=fixture(),{offer}=hit(game,'first');
 const before=structuredClone(game);
 for(const [who,tileKey] of [['Lyra','1,0'],[hero,'2,0'],[hero,'0,-1'],[hero,undefined]]){
  assert.ok(Skewer.answer(game,who,{offerId:offer.id,tileKey}).error);assert.deepEqual(game,before);
 }
 const result=Skewer.answer(game,hero,{offerId:offer.id,tileKey:'1,0'});
 assert.deepEqual([result.cost,result.moved,result.tileKey,W.key(game.hero),game.actions],[0,[hero],'1,0','1,0',0]);
 assert.deepEqual(result.enemyEntries1074,[{hero,fromKey:'0,0',toKey:'1,0'}]);
 assert.equal(W.S.moveActionsUsed(game,hero),1);
 assert.equal(Skewer.pending(game,hero),null);
 assert.ok(Skewer.answer(game,hero,{offerId:offer.id,tileKey:'2,0'}).error);
 assert.equal(hit(game,'second',{at:'1,0'}).offer,null);
});

test('EQ033 Skewer decline preserves the turn use and closes all target events of that Attack',()=>{
 const game=fixture(),{offer}=hit(game,'area-1',{attackId:'area-attack'});
 assert.equal(offer.id,'area-attack');
 assert.deepEqual(Skewer.answer(game,hero,{offerId:offer.id,tileKey:null}),
  {declined:true,offerId:offer.id,cost:0,moved:[]});
 assert.equal(hit(game,'area-2',{attackId:'area-attack'}).offer,null);
 assert.equal(hit(game,'separate-attack').offer.id,'separate-attack');
});

test('EQ033 Skewer expires a choice if the attacker leaves its immediate origin',()=>{
 const game=fixture(),{offer}=hit(game,'old-attack');
 game.hero.x=1;
 assert.equal(Skewer.pending(game,hero),null);
 assert.ok(Skewer.answer(game,hero,{offerId:offer.id,tileKey:'2,0'}).error);
 Skewer.expire(game);
 assert.equal(hit(game,'repeat-event',{at:'1,0',attackId:offer.attackId}).offer,null);
 assert.equal(hit(game,'new-attack',{at:'1,0'}).offer.id,'new-attack');
});

test('EQ033 Skewer keeps Difficult Terrain, Rubble and general Action costs separate from the waived base',()=>{
 const game=fixture({actions:3}),origin=game.tiles['0,0'];
 origin.traits=['Difficult Terrain'];origin.rubbleSearch=true;
 const {offer}=hit(game,'terrain');
 assert.equal(offer.destinations[0].cost,2);
 game.attackOnlyActions=2;
 const before=structuredClone(game);
 assert.ok(Skewer.answer(game,hero,{offerId:offer.id,tileKey:'1,0'}).error);assert.deepEqual(game,before);
 game.attackOnlyActions=1;
 const result=Skewer.answer(game,hero,{offerId:offer.id,tileKey:'1,0'});
 assert.equal(result.cost,2);assert.equal(game.actions,1);assert.equal(game.attackOnlyActions,1);
 assert.equal(W.S.moveActionsUsed(game,hero),3);
 assert.equal(origin.rubbleSearch,undefined);assert.deepEqual(origin.traits,['Difficult Terrain']);
});

test('EQ033 Skewer rechecks engagement, a blocked connection and Foggy Meadow at the choice',()=>{
 const game=fixture(),{offer}=hit(game,'recheck'),dest=game.tiles['1,0'];
 dest.id='L043';dest.name='Foggy Meadow';dest.visited=false;dest.enc='Beast';
 assert.match(Skewer.answer(game,hero,{offerId:offer.id,tileKey:'1,0'}).error,/entry effect/);
 const args={offerId:offer.id,tileKey:'1,0',entryChoices:{Aldric:{fog:'Armor'}}};
 game.blockedConnections={'0,0>1,0':true};
 assert.ok(Skewer.answer(game,hero,args).error);delete game.blockedConnections;
 const living={hp:5};game.tiles['0,0'].enemies.push(living);
 assert.ok(Skewer.answer(game,hero,args).error);living.hp=0;
 const result=Skewer.answer(game,hero,args,{commandId:'fog-skewer'});
 assert.deepEqual(result.entryReceipt,{id:'fog-skewer-entry',actor:hero,tileKey:'1,0',round:2,firstVisit1063:true});
 assert.equal(game.locationArmorBuff,1);assert.equal(game.actions,0);
});

test('EQ033 Skewer keeps canonical save/rejoin receipt and opens a separate use on an ally’s Hero turn',()=>{
 const game=fixture({hosted:true}),{offer}=hit(game,'first');
 const loaded=JSON.parse(JSON.stringify(game));
 assert.deepEqual(Skewer.pending(loaded,hero),offer);
 const forged=structuredClone(loaded);forged[Skewer.field].Aldric.pending.id='fabricated';
 Skewer.preserve(game,forged);
 assert.deepEqual(Skewer.pending(forged,hero),offer);
 assert.equal(Skewer.answer(forged,hero,{offerId:offer.id,tileKey:'1,0'}).cost,0);
 assert.equal(hit(forged,'same-turn',{at:'1,0'}).offer,null);
 forged.roomAuthority3300.turnHero='Lyra';forged.passedHeroes32521={Aldric:true};
 Skewer.expire(forged);assert.equal(forged[Skewer.field],undefined);
 const allyTurn=hit(forged,'other-turn',{at:'1,0'}).offer;
 assert.equal(allyTurn.hero,hero);assert.equal(Skewer.currentTurn(forged).owner,'Lyra');
 assert.equal(Skewer.answer(forged,hero,{offerId:allyTurn.id,tileKey:'2,0'}).cost,0);
 assert.equal(W.S.moveActionsUsed(forged,hero,'Lyra'),1);
 assert.equal(hit(forged,'same-ally-turn',{at:'2,0'}).offer,null);
 forged.roomAuthority3300.turnHero=null;forged.phase='Enemy Phase';
 assert.equal(Skewer.pending(forged,hero),null);
 assert.equal(hit(forged,'enemy-phase',{at:'2,0'}).offer,null);
});


test('EQ033 Skewer preserves its exact dormant owner through socket release and reclaim',()=>{
 const game=fixture({hosted:true}),{offer}=hit(game,'disconnect-at-zero');
 const released=structuredClone(game);released.roomAuthority3300.turnHero=null;
 delete released[Skewer.field];
 Skewer.preserve(game,released);
 assert.deepEqual(released[Skewer.field],game[Skewer.field]);
 assert.equal(Skewer.pending(released,hero),null);
 assert.ok(Skewer.answer(released,hero,{offerId:offer.id,tileKey:'1,0'}).error);
 const rejoin=JSON.parse(JSON.stringify(released));rejoin.roomAuthority3300.turnHero=hero;
 Skewer.preserve(released,rejoin);assert.deepEqual(Skewer.pending(rejoin,hero),offer);
 for(const expire of [
  game=>{game.roomAuthority3300.turnHero='Lyra'},
  game=>{game.roomAuthority3300.startSeqByHero[hero]++},
  game=>{game.roomAuthority3300.started[hero]=false},
  game=>{game.roomAuthority3300.passed={[hero]:true}},
  game=>{game.statusActivation33627.end=game.statusActivation33627.start},
  game=>{game.round++;game.roomAuthority3300.round++},
  game=>{game.partyHeroes=['Lyra']},
 ]){
  const changed=structuredClone(released);expire(changed);
  Skewer.preserve(released,changed);
  assert.equal(changed[Skewer.field],undefined);
 }
 assert.equal(Skewer.answer(rejoin,hero,{offerId:offer.id,tileKey:'1,0'}).cost,0);
 const used=structuredClone(rejoin);used.roomAuthority3300.turnHero=null;
 Skewer.preserve(rejoin,used);assert.deepEqual(used[Skewer.field],rejoin[Skewer.field]);
 used.roomAuthority3300.turnHero=hero;
 assert.equal(hit(used,'second-after-reclaim',{at:'1,0'}).offer,null);
});

test('EQ033 Skewer recognizes a legacy same-turn Foggy Meadow entry',()=>{
 const game=fixture(),{offer}=hit(game,'legacy-fog');
 Object.assign(game.tiles['1,0'],{id:'L043',lastHiddenMovementStamp:`${game.round}:${hero}`});
 const result=Skewer.answer(game,hero,{offerId:offer.id,tileKey:'1,0'});
 assert.equal(result.cost,0);assert.equal(game.locationArmorBuff,undefined);
});


test('EQ033 Skewer honors SE032 Suppressed at both trigger and confirmation',()=>{
 const game=fixture(),blocked=fixture();blocked.conditions=['Suppressed'];
 assert.equal(hit(blocked,'suppressed-before-trigger').offer,null);
 const {offer}=hit(game,'suppressed-after-trigger');
 game.conditions=['Suppressed'];
 const before=structuredClone(game);
 assert.deepEqual(Skewer.pending(game,hero).destinations,[]);
 assert.match(Skewer.answer(game,hero,{offerId:offer.id,tileKey:'1,0'}).error,/legal connected Move/);
 assert.deepEqual(game,before);
 assert.equal(Skewer.answer(game,hero,{offerId:offer.id,tileKey:null}).declined,true);
});

function activateRaider(game,enemyId,{at='0,0',hp=1}={}){
 const enemy={...structuredClone(C.get('E001')),enemyId:'E001',hp,max:hp,conditions:[],roomEnemyId3301:enemyId};
 game.tiles[at].enemies.push(enemy);
 W.activationStart(game,enemy);
 return {enemy,activationToken:enemy.enemyState1074.activationToken};
}

test('EQ033 Enemy-turn Skewer keeps one paid crossing per physical activation and serializes it through rollover',()=>{
 const game=fixture({actions:2});game.phase='Enemy Phase';
 game.tiles['0,0'].traits=['Difficult Terrain'];
 const {enemy,activationToken}=activateRaider(game,'activating-raider');
 const turn=Skewer.enemyTurn(game,activationToken),attack=weaponAttack('brace-kill');
 const hit=W.damageEnemy(game,enemy,1,attack,{skewerActivationToken:activationToken});
 assert.equal(hit.actual,1);
 assert.equal(Skewer.pending(game,hero),null);
 const offer=Skewer.pending(game,hero,turn);
 assert.deepEqual(offer.destinations,[{tileKey:'1,0',name:'Ancient Ruins',cost:1}]);
 const saved=JSON.parse(JSON.stringify(game)),args={offerId:offer.id,tileKey:'1,0'};
 for(const [actor,token] of [['Lyra',activationToken],[hero,activationToken+'/1'],[hero,activationToken+'0']]){
  const before=structuredClone(saved);
  assert.ok(Skewer.answer(saved,actor,args,{activationToken:token}).error);
  assert.deepEqual(saved,before);
 }
 const blocked=structuredClone(saved);blocked.conditions=['Suppressed'];
 assert.equal(Skewer.pending(blocked,hero,turn).destinations.length,0);
 assert.ok(Skewer.answer(blocked,hero,args,{activationToken}).error);
 assert.equal(Skewer.answer(game,hero,args,{activationToken}).cost,1);
 assert.equal(game.actions,1);
 assert.equal(W.key(game.hero),'1,0');
 assert.equal(Skewer.offer(game,weaponAttack('second-hit'),hit,{hpBefore:1,enemyId:'second-foe',activationToken}),null);
 W.activationEnd(game,enemy);
 const second=activateRaider(game,'next-raider',{at:'1,0'});
 W.damageEnemy(game,second.enemy,1,weaponAttack('next-brace'),{skewerActivationToken:second.activationToken});
 const nextTurn=Skewer.enemyTurn(game,second.activationToken);
 assert.equal(Skewer.pending(game,hero,nextTurn).id,'next-brace');
 assert.equal(Skewer.receipt(game,hero,turn).used.attackId,'brace-kill');
 const after=structuredClone(game);after.round++;after.phase='Hero Phase';
 Skewer.expire(after);
 assert.equal(after[Skewer.enemyField].activations[activationToken][hero].used.attackId,'brace-kill');
 assert.equal(after[Skewer.enemyField].activations[second.activationToken][hero].pending,undefined);
 assert.equal(Skewer.enemyTurn(after,activationToken),null);
 assert.ok(Skewer.answer(after,hero,args,{activationToken}).error);
 after.round++;
 Skewer.expire(after);
 assert.equal(after[Skewer.enemyField],undefined);
});

test('EQ033 Skewer during an immediate Enemy activation does not borrow or increment Hero-turn Charge',()=>{
 const game=fixture(),{enemy,activationToken}=activateRaider(game,'immediate-raider',{hp:8});
 W.S.recordEquipmentMove(game,hero,true);W.S.recordEquipmentMove(game,hero,true);
 assert.equal(W.S.equipmentLocationsMoved1061(game,hero),2);
 W.damageEnemy(game,enemy,1,weaponAttack('immediate-nonlethal'),{skewerActivationToken:activationToken});
 assert.equal(enemy.hp,7);
 assert.equal(Skewer.pending(game,hero),null);
 game.statusActivation33627.equipmentLocationsMoved1061=1;
 W.damageEnemy(game,enemy,7,weaponAttack('immediate-kill'),{skewerActivationToken:activationToken});
 const turn=Skewer.enemyTurn(game,activationToken),offer=Skewer.pending(game,hero,turn);
 assert.equal(Skewer.answer(game,hero,{offerId:offer.id,tileKey:'1,0'},{activationToken}).cost,0);
 assert.equal(W.S.equipmentLocationsMoved1061(game,hero),1);
 assert.equal(W.S.moveActionsUsed(game,hero),1);
 assert.equal(Skewer.receipt(game,hero),null);
});
