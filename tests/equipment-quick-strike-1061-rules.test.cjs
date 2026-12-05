'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');
const S=require('../public/status-rules-33627.js');
const Quick=require('../public/quick-strike-rules-1061.js');
const R=require('../public/party-resources-v1058.js');
const tile=(id,edges,traits=[])=>({id,name:id,edges,traits,revealed:true,visited:true,enemies:[]});
const foe=(id,uid=id)=>({id,enemyId:id,enemyUid1074:uid,roomEnemyId3301:uid,hp:1,max:1,conditions:[]});
function game(){
 return {campaign:{currentQuest:'Q003',instanceId32537:'quick-strike',questAttempt:1},phase:'Hero Phase',round:3,activeHero:'Aldric',
  partyHeroes:['Aldric','Lyra'],hero:{x:0,y:0},lyra:{x:2,y:0,hp:8,actions:3,conditions:[]},hp:12,actions:3,conditions:[],
  statusActivation33627:{start:'first-activation'},equipped:{Aldric:{Weapon:'EQ002',Accessory:[]}},
  tiles:{'0,0':tile('L000',{E:true}), '1,0':tile('L001',{W:true,E:true}), '2,0':tile('L003',{W:true})}};
}
function defeat(g,enemy,location='0,0',hero='Aldric'){
 g.tiles[location].enemies.push(enemy);
 const result=W.damageEnemy(g,enemy,10,{attackerId:hero,attackerKind:'hero',isAttack:true});
 assert.equal(result.defeated,true);
}
function take(g,enemyId,tileKey='1,0'){return Quick.decide(g,'Aldric',{enemyId,tileKey});}
test('Quick Strike requires the owner’s credited defeat, active shortsword, and no Enemy at their origin',()=>{
 const g=game(), first=foe('E001','first'), second=foe('E001','second');
 g.tiles['0,0'].enemies.push(second);
 g.conditions.push('Hidden');
 defeat(g,first);
 assert.equal(Quick.offer(g,'Aldric'),null);
 W.damageEnemy(g,second,10,{attackerId:'Aldric',attackerKind:'hero',isAttack:true});
 assert.equal(Quick.offer(g,'Aldric').enemyId,'second');
 assert.match(Quick.decide(g,'Lyra',{enemyId:'second',tileKey:'1,0'}).error,/expired/);
 assert.match(take(g,'first').error,/expired/);
 g.conditions.push('Disarmed');
 assert.match(take(g,'second').error,/expired/);
 g.equipped.Aldric.Weapon='EQ001';g.equipped.Aldric.Offhand='EQ002';g.conditions=[];
 defeat(g,foe('E001','not-active'));
 assert.equal(Quick.offer(g,'Aldric'),null);
 g.equipped.Aldric.Weapon='EQ002';g.conditions=['Disarmed'];
 defeat(g,foe('E001','no-arm'));
 g.conditions=[];
 assert.equal(Quick.offer(g,'Aldric').enemyId,'second');
 assert.equal(take(g,'second').cost,0);
});
test('Quick Strike validates open revealed routes, real movement Status and general Actions before mutating',()=>{
 const g=game();g.actions=1;g.attackOnlyActions=1;g.tiles['0,0'].traits.push('Difficult Terrain');
 defeat(g,foe('E001','surcharge'));
 assert.deepEqual(Quick.moves(g,'Aldric'),[]);
 assert.match(take(g,'surcharge').error,/additional movement costs/);
 g.actions=3;
 g.tiles['1,0'].edges.W={open:false};assert.deepEqual(Quick.moves(g,'Aldric'),[]);
 g.tiles['1,0'].edges.W=true;g.tiles['1,0'].faceDown=true;assert.deepEqual(Quick.moves(g,'Aldric'),[]);
 g.tiles['1,0'].faceDown=false;g.blockedConnections={'0,0>1,0':true};assert.deepEqual(Quick.moves(g,'Aldric'),[]);
 g.blockedConnections={};
 for(const name of ['Rooted','Frozen','Restrained','Knocked Down','Suppressed']){
  g.conditions=[name];assert.deepEqual(Quick.moves(g,'Aldric'),[],name);
 }
 g.conditions=[];
 g.encounterHazards1070={flood:{scope:R.scope(g),receipt:'flood',tokens:[{id:'overflow',kind:'flood-exit',tileKey:'0,0'}]}};
 const result=take(g,'surcharge');
 assert.equal(result.cost,2);
 assert.deepEqual([g.hero.x,g.hero.y,g.actions,g.attackOnlyActions],[1,0,1,1]);
 assert.deepEqual(g.encounterHazards1070.flood.tokens,[]);
 assert.ok(S.body(g,'Aldric').statusActivation33627.voluntaryMove1061);
});
test('Quick Strike spends one use per distinct turn, supports decline, and replays cannot move or debit',()=>{
 const g=game();defeat(g,foe('E001','declined'));
 assert.equal(Quick.decide(g,'Aldric',{enemyId:'declined',decline:true}).declined,true);
 assert.match(take(g,'declined').error,/expired/);
 g.actions=0;defeat(g,foe('E001','accepted'));
 assert.equal(take(g,'accepted').cost,0);
 assert.match(take(g,'accepted').error,/expired/);
 defeat(g,foe('E001','same-turn'),'1,0');
 assert.equal(Quick.offer(g,'Aldric'),null);
 S.heroEnd(g,'Aldric',{token:'first-activation'});
 S.heroStart(g,'Aldric',{token:'extra-activation',baseActions:3});
 defeat(g,foe('E001','extra-turn'),'1,0');
 assert.equal(take(g,'extra-turn','2,0').cost,0);
 assert.deepEqual([g.hero.x,g.round],[2,3]);
});
test('Quick Strike skips the Goblin Saboteur’s movement-triggered counter while ordinary arrival effects still resolve',()=>{
 const g=game();const saboteur={...foe('E011'),hp:7};const spearman={...foe('E003'),hp:7};
 g.tiles['1,0'].enemies.push(saboteur,spearman);
 defeat(g,foe('E001','trigger'));
 assert.equal(take(g,'trigger').cost,0);
 assert.equal(W.find(g,saboteur).key,'1,0');assert.equal(W.buffs(g,W.uid(g,spearman),'armor'),1);
 const ordinary=game();const other={...foe('E011'),hp:7};ordinary.tiles['1,0'].enemies.push(other);ordinary.hero.x=1;
 W.heroMoved(ordinary,'Aldric','0,0');assert.notEqual(W.find(ordinary,other).key,'1,0');
});

test('Quick Strike preserves the actual Foggy Meadow entry choice and does not reopen a prior entry',()=>{
 for(const choice of ['Hidden','Armor']){
  const g=game();g.tiles['1,0'].id='L043';defeat(g,foe('E001','meadow-entry'));
  assert.match(take(g,'meadow-entry').error,/Foggy Meadow/);
  assert.deepEqual([g.hero.x,g.actions],[0,3]);
  assert.equal(Quick.decide(g,'Aldric',{enemyId:'meadow-entry',tileKey:'1,0',choices:{fog:choice}}).cost,0);
  assert.equal(S.has(g,'Hidden'),choice==='Hidden');
  assert.equal(Number(g.locationArmorBuff||0),choice==='Armor'?1:0);
 }
 const g=game();g.tiles['1,0'].id='L043';g.tiles['1,0'].lastHiddenMovementStamp='3:Aldric';defeat(g,foe('E001','already-used'));
 assert.equal(take(g,'already-used').cost,0);
 assert.equal(g.locationArmorBuff,undefined);
});
test('Quick Strike becomes stale if the owner spends another Action after the defeat',()=>{
 const g=game();defeat(g,foe('E001','old-opportunity'));g.actions--;
 assert.match(take(g,'old-opportunity').error,/expired/);
 assert.deepEqual([g.hero.x,g.actions],[0,2]);
});

test('Quick Strike counts as an ordinary Heavy Armor Move Action even if the base cost is waived',()=>{
 for(const armor of ['EQ091','EQ092']){
  const blocked=game();blocked.equipped.Aldric.Armor=armor;
  S.recordMoveActions(blocked,'Aldric',2);defeat(blocked,foe('E001','after-two-moves'));
  assert.deepEqual(Quick.moves(blocked,'Aldric'),[]);
  assert.match(take(blocked,'after-two-moves').error,/eligible Quick Strike destination/);
  assert.deepEqual([blocked.hero.x,blocked.actions,S.moveActionsUsed(blocked,'Aldric')],[0,3,2]);

  const last=game();last.equipped.Aldric.Armor=armor;last.actions=0;S.recordMoveActions(last,'Aldric');
  defeat(last,foe('E001','last-move'));
  assert.equal(take(last,'last-move').cost,0);
  assert.deepEqual([last.hero.x,last.actions,S.moveActionsUsed(last,'Aldric')],[1,0,2]);

  const terrain=game();terrain.equipped.Aldric.Armor=armor;terrain.tiles['0,0'].traits=['Difficult Terrain'];
  defeat(terrain,foe('E001','terrain-move'));
  assert.equal(take(terrain,'terrain-move').cost,1);
  assert.deepEqual([terrain.hero.x,terrain.actions,S.moveActionsUsed(terrain,'Aldric')],[1,2,2]);
 }
});

test('Quick Strike pays first-Move Bulky, waives the base Action only, and applies both Armor and terrain limits',()=>{
 const Tower=require('../public/tower-shield-1061.js');
 const equip=(actions, priorMoves=0)=>{
  const g=game();
  Object.assign(g.equipped.Aldric,{Shield:'EQ079',Armor:'EQ091'});
  g.actions=actions;
  if(priorMoves)S.recordMoveActions(g,'Aldric',priorMoves);
  return g;
 };
 const blocked=equip(0);defeat(blocked,foe('E001','cannot-afford-bulky'));
 assert.deepEqual(Quick.moves(blocked,'Aldric'),[]);
 assert.deepEqual([blocked.hero.x,blocked.actions,S.moveActionsUsed(blocked,'Aldric'),Tower.cost(blocked,'Aldric')],[0,0,0,1]);

 const first=equip(1);defeat(first,foe('E001','pay-bulky'));
 assert.equal(take(first,'pay-bulky').cost,1);
 assert.deepEqual([first.hero.x,first.actions,S.moveActionsUsed(first,'Aldric'),Tower.cost(first,'Aldric')],[1,0,1,0]);

 const normal=equip(0,1);defeat(normal,foe('E001','paid-bulky-prior'));
 assert.equal(take(normal,'paid-bulky-prior').cost,0);
 assert.deepEqual([normal.hero.x,normal.actions,S.moveActionsUsed(normal,'Aldric')],[1,0,2]);

 const twoMoves=equip(3,2);defeat(twoMoves,foe('E001','heavy-limits-bulky'));
 assert.deepEqual(Quick.moves(twoMoves,'Aldric'),[]);
 assert.deepEqual([twoMoves.hero.x,twoMoves.actions,S.moveActionsUsed(twoMoves,'Aldric')],[0,3,2]);

 const terrain=equip(2);terrain.tiles['0,0'].traits.push('Difficult Terrain');
 defeat(terrain,foe('E001','pay-prep-and-bulky'));
 assert.equal(take(terrain,'pay-prep-and-bulky').cost,2);
 assert.deepEqual([terrain.hero.x,terrain.actions,S.moveActionsUsed(terrain,'Aldric'),Tower.cost(terrain,'Aldric')],[1,0,2,0]);
});
