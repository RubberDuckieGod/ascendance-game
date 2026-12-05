'use strict';

const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js'),D=require('../public/downtime-rules-33622.js');
const Replay=require('../server/steel-longsword-riposte-1061.js');
const field=W.steelLongswordRiposteField;

function fixture({enemyId='E001',slot='Weapon',etched=false,hitHp=20,join=false}={}){
 const card={id:'H015-005',uid:'genuine-unused-card',speed:'Reaction',cost:1};
 const g={partyHeroes:['Aldric','Lyra'],round:2,phase:'World Phase',hp:12,maxHp:12,hero:{x:0,y:0},
  heroHand:[card],heroDiscard:[],actions:0,conditions:[],lyra:{x:0,y:0,hp:8,actions:0,conditions:[]},
  equipped:{Aldric:{[slot]:'EQ004'},Lyra:{}},equippedInstances1061:{},inventory:{Aldric:[],Lyra:[]},
  campaign:{instanceId32537:'steel-counter-fixture',currentQuest:'Q013',questAttempt:1,day:1},
  tiles:{'0,0':{id:'L011',revealed:true,edges:{E:1},enemies:[]},'1,0':{id:'L012',revealed:true,edges:{W:1},enemies:[]}}};
 const enemy={...structuredClone(W.C.byId[enemyId]),enemyId,hp:hitHp,max:hitHp,conditions:[],
  roomEnemyId3301:'actual-room-attacker',enemyUid1074:'original-attacker'};
 const other={...structuredClone(enemy),roomEnemyId3301:'other-enemy',enemyUid1074:'other'};
 g.tiles[join?'1,0':'0,0'].enemies.push(enemy);
 g.tiles['0,0'].enemies.push(other);
 if(etched){
  const tile=g.tiles['0,0'],occupants=tile.enemies;tile.enemies=[];tile.facilities=['Enchanting Table'];
  g.equipped.Aldric={Weapon:'EQ004'};
  Object.assign(g.campaign,{downtime:true,day:2,lastQuestOutcome:{quest:'Q013',day:1,outcome:'Completed'},professionMastery3280:{Enchanting:4}});
  g.phase='Hero Phase';g.gold=50;g.lootDiscard=[];g.inventory.Aldric=[{id:'LT069',kind:'loot',key:'loot:LT069',qty:2},{id:'LT064',kind:'loot',key:'loot:LT064',qty:1}];
  assert.equal(D.act(g,'Aldric','Craft').error,undefined);
  const quote=D.craftState(g,'Aldric','CR183');assert.equal(quote.error,undefined,quote.error);
  const target=quote.targets.find(row=>row.slot==='Weapon');
  const result=D.craft(g,'Aldric','CR183',{targetReference:target.reference,commandId:'riposte-exact-copy'});
  assert.equal(result.error,undefined,result.error);
  g.campaign.downtime=false;g.phase='World Phase';tile.enemies=occupants;
 }
 const token=W.phaseToken(g)+':'+enemy.enemyUid1074+':1';
 const hit={hitId:token+'/1',melee:true,heroHpBefore:12,heroHpAfter:12,enemyId:enemy.roomEnemyId3301,
  enemyKey:'0,0',enemyHpBefore:hitHp,beforeState:{activationToken:token,activationSerial:1},heroConditions:[],enemyConditions:[],
  ...(join?{route:['1,0','0,0']}:{})};
 return {g,enemy,other,hit,card};
}

test('Steel Longsword Riposte is a zero-cost melee Attack on the original blocked attacker once per Round',()=>{
 const {g,enemy,other,hit,card}=fixture();
 assert.equal(W.steelLongswordRiposte(g,'Aldric',enemy,{...hit,melee:false}),null);
 assert.equal(W.steelLongswordRiposte(g,'Aldric',enemy,{...hit,heroHpAfter:11}),null);
 assert.equal(g[field],undefined);
 g.conditions=['Disarmed'];assert.equal(W.steelLongswordRiposte(g,'Aldric',enemy,hit),null);
 g.conditions=['Stunned'];assert.equal(W.steelLongswordRiposte(g,'Aldric',enemy,hit),null);
 g.conditions=[];
 const result=W.steelLongswordRiposte(g,'Aldric',enemy,hit);
 assert.deepEqual(result.receipt.weapon,{id:'EQ004',slot:'Weapon',instanceId:null});
 assert.equal(result.receipt.enemyId,enemy.roomEnemyId3301);
 assert.equal(20-enemy.hp,result.receipt.damage);
 assert.equal(g.actions,0);assert.deepEqual(g.heroHand,[card]);assert.deepEqual(g.heroDiscard,[]);
 assert.equal(other.hp,20);
 assert.equal(W.steelLongswordRiposte(g,'Aldric',other,hit),null);
 const reload=structuredClone(g);delete reload[field];W.preserveSteelLongswordRiposte(g,reload);
 assert.deepEqual(reload[field],g[field]);
 assert.equal(W.steelLongswordRiposte(reload,'Aldric',reload.tiles['0,0'].enemies[1],hit),null);
 reload.round++;
 assert.ok(W.steelLongswordRiposte(reload,'Aldric',reload.tiles['0,0'].enemies[1],hit));
});

test('Steel Longsword Riposte replays the actual equipped CR183 Sword copy in the Weapon slot',()=>{
 const baseline=fixture(),mounted=fixture({etched:true});
 const raw=Replay.verify(baseline.g,'Aldric',baseline.hit);
 const boosted=Replay.verify(mounted.g,'Aldric',mounted.hit);
 assert.ok(!raw.error,raw.error);assert.ok(!boosted.error,boosted.error);
 assert.equal(raw.receipt.etched,false);assert.equal(boosted.receipt.etched,true);
 assert.deepEqual(boosted.receipt.weapon,{id:'EQ004',slot:'Weapon',instanceId:mounted.g.equippedInstances1061.Aldric.Weapon.instanceId});
 assert.equal(boosted.receipt.damage,raw.receipt.damage+1);
 assert.equal(mounted.enemy.hp,20);
});

test('Steel Longsword Riposte replay authenticates source turn, resolved block, range and valid entry',()=>{
 const {g,hit}=fixture({join:true});
 const valid=Replay.verify(g,'Aldric',hit);assert.ok(valid.receipt,valid.error);
 for(const replace of [{route:undefined},{heroHpAfter:11},{hitId:hit.hitId.replace(':1/1',':2/1')},
  {enemyHpBefore:999},{beforeState:{}},{enemyId:'other-enemy'},{enemyKey:'1,0'}]){
  assert.ok(Replay.verify(g,'Aldric',{...hit,...replace}).error,JSON.stringify(replace));
 }
 const illegal=fixture({slot:'Offhand'});assert.ok(Replay.verify(illegal.g,'Aldric',illegal.hit).error);
 const ranged=fixture({enemyId:'E002'});
 assert.match(Replay.verify(ranged.g,'Aldric',ranged.hit).error,/current melee turn/);
 assert.equal(g[field],undefined);
});

test('Steel Longsword Riposte retains a trusted old per-Round marker and erases submitted uses on fresh starts',()=>{
 const {g,enemy,hit}=fixture();
 g.equipmentLoot33612={'eq004:round':2};
 const restored=structuredClone(g);
 delete restored.equipmentLoot33612;
 W.preserveSteelLongswordRiposte(g,restored);
 assert.equal(W.steelLongswordRiposte(restored,'Aldric',restored.tiles['0,0'].enemies[0],hit),null);
 W.preserveSteelLongswordRiposte(null,g,{freshAttempt:true});
 assert.equal(g.equipmentLoot33612['eq004:round'],undefined);
 assert.ok(W.steelLongswordRiposte(g,'Aldric',enemy,hit));
});

test('Immediate Riposte is limited to its exact activation and shares the ordinary round use',()=>{
 const {g,enemy,other,hit}=fixture({enemyId:'E032',etched:true});
 g.phase='Hero Phase';
 assert.equal(W.steelLongswordRiposte(g,'Aldric',enemy,hit),null);
 assert.match(Replay.verify(g,'Aldric',hit,{immediateEnemyId:other.roomEnemyId3301}).error,/current melee turn/);
 const wrongSerial=hit.hitId.replace(':1/1',':2/1');
 assert.match(Replay.verify(g,'Aldric',{...hit,hitId:wrongSerial},{immediateEnemyId:enemy.roomEnemyId3301}).error,/current melee turn/);

 const replay=Replay.verify(g,'Aldric',hit,{immediateEnemyId:enemy.roomEnemyId3301});
 assert.ok(replay.receipt,replay.error);
 const immediate=W.steelLongswordRiposte(g,'Aldric',enemy,hit,{immediate:true});
 assert.deepEqual(immediate.receipt,replay.receipt);
 assert.equal(immediate.receipt.etched,true);
 assert.equal(g.actions,0);
 g.phase='World Phase';
 assert.equal(W.steelLongswordRiposte(g,'Aldric',other,hit),null);
 g.round++;
 assert.ok(W.steelLongswordRiposte(g,'Aldric',other,hit));
});
