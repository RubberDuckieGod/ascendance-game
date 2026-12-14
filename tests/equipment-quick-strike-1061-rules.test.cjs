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

const FadeAway=require('../public/shadowfang-fade-away-1061.js');
const Healing=require('../public/healing-summons-rules-33627.js');
function shadowfangHit(game,enemy,amount,eventId,attack={}){
 return W.damageEnemy(game,enemy,amount,{attackerId:'Aldric',attackerKind:'hero',isAttack:true,eventId,...attack});
}
test('EQ042 Fade Away handles positive Attack damage, exact held Weapon, and actual movement restrictions',()=>{
 const g=game();
 g.equipped.Aldric.Weapon='EQ042';
 const enemy={...foe('E001','fade-away-victim'),hp:7,max:7,activatedRound:g.round};
 g.tiles['0,0'].enemies.push(enemy);
 assert.equal(shadowfangHit(g,enemy,0,'zero').damage,0);
 assert.equal(FadeAway.offer(g,'Aldric'),null);
 assert.equal(shadowfangHit(g,enemy,2,'engaged').damage,2);
 assert.equal(FadeAway.offer(g,'Aldric'),null);
 g.equipped.Aldric.Weapon='EQ001';
 g.equipped.Aldric.Offhand='EQ042';
 g.tiles['0,0'].enemies=[];
 g.tiles['1,0'].enemies.push(enemy);
 assert.equal(shadowfangHit(g,enemy,1,'off-hand').damage,1);
 assert.equal(FadeAway.offer(g,'Aldric'),null);
 g.equipped.Aldric.Weapon='EQ042';
 assert.equal(shadowfangHit(g,enemy,1,'rider',{equipmentRider1061:true}).damage,1);
 assert.equal(FadeAway.offer(g,'Aldric'),null);
 assert.equal(shadowfangHit(g,enemy,1,'ranged-card').damage,1);
 assert.equal(FadeAway.offer(g,'Aldric')?.eventId,'ranged-card');
 assert.match(FadeAway.decide(g,'Aldric',{eventId:'ranged-card',step:0,tileKey:'2,0'}).error,/legal connected/);
 g.conditions.push('Rooted');
 assert.deepEqual(FadeAway.moves(g,'Aldric'),[]);
 assert.deepEqual(FadeAway.decide(g,'Aldric',{eventId:'ranged-card',step:0,tileKey:null}),{finished:true,cost:0});
 assert.deepEqual([g.hero.x,g.actions],[0,3]);
});

test('EQ042 Fade Away pauses at First Visit, charges only surcharges, and caps the same hit at two moves',()=>{
 const g=game();
 g.equipped.Aldric.Weapon='EQ042';
 g.tiles['0,0'].traits=['Difficult Terrain'];
 g.tiles['1,0'].visited=false;
 const enemy=foe('E001','fade-away-start');
 g.tiles['0,0'].enemies.push(enemy);
 assert.equal(shadowfangHit(g,enemy,4,'two-steps').damage,1);
 const first=FadeAway.decide(g,'Aldric',{eventId:'two-steps',step:0,tileKey:'1,0'},{commandId:'fade-entry'});
 assert.equal(first.cost,1);
 assert.equal(first.steps,1);
 assert.deepEqual([g.hero.x,g.actions],[1,2]);
 assert.deepEqual(first.entryReceipt,{id:'fade-entry',actor:'Aldric',tileKey:'1,0',round:3,shadowfang1061:true});
 assert.equal(FadeAway.offer(g,'Aldric')?.steps,1);
 assert.match(FadeAway.decide(g,'Aldric',{eventId:'two-steps',step:1,tileKey:'2,0'}).error,/legal connected/);
 assert.equal(Healing.completeEntry(g,'Aldric',{tileKey:'1,0',entryId:'fade-entry'}).completed,true);
 assert.match(FadeAway.decide(g,'Aldric',{eventId:'two-steps',step:0,tileKey:'0,0'}).error,/expired/);
 const next=FadeAway.decide(g,'Aldric',{eventId:'two-steps',step:1,tileKey:'2,0'});
 assert.equal(next.steps,2);
 assert.equal(next.cost,0);
 assert.deepEqual([g.hero.x,g.actions],[2,2]);
 assert.equal(FadeAway.offer(g,'Aldric'),null);
 assert.match(FadeAway.decide(g,'Aldric',{eventId:'two-steps',step:2,tileKey:'1,0'}).error,/expired/);
});

test('EQ042 Fade Away suppresses the Movement Reaction while counting a Heavy Armor Move',()=>{
 const g=game(),enemy=foe('E001','fade-away-reaction');
 g.equipped.Aldric={Weapon:'EQ042',Armor:'EQ091'};
 S.recordMoveActions(g,'Aldric');
 g.tiles['0,0'].enemies.push(enemy);
 const saboteur={...foe('E011'),hp:7},spearman={...foe('E003'),hp:7};
 g.tiles['1,0'].enemies.push(saboteur,spearman);
 shadowfangHit(g,enemy,4,'move-into-enemies');
 assert.equal(FadeAway.decide(g,'Aldric',{eventId:'move-into-enemies',step:0,tileKey:'1,0'}).cost,0);
 assert.equal(S.moveActionsUsed(g,'Aldric'),2);
 assert.equal(W.find(g,saboteur).key,'1,0');
 assert.equal(W.buffs(g,W.uid(g,spearman),'armor'),1);
 assert.deepEqual(FadeAway.moves(g,'Aldric'),[]);
 assert.equal(FadeAway.decide(g,'Aldric',{eventId:'move-into-enemies',step:1,tileKey:null}).finished,true);
});


test('EQ042 Strike from Darkness applies the same Attack’s +2 before defeat and Fade Away',()=>{
 const g=game(),enemy={...foe('E001','shadowfang-bonus-defeat'),hp:5,max:5};
 g.equipped.Aldric.Weapon='EQ042';
 g.tiles['0,0'].enemies.push(enemy);
 const hit=shadowfangHit(g,enemy,3,'bonus-defeat');
 assert.equal(hit.incoming,5);
 assert.equal(hit.damage,5);
 assert.equal(hit.defeated,true);
 assert.equal(FadeAway.offer(g,'Aldric')?.eventId,'bonus-defeat');
 assert.equal(FadeAway.decide(g,'Aldric',{eventId:'bonus-defeat',step:0,tileKey:'1,0'}).cost,0);
 assert.equal(g.hero.x,1);
});

test('EQ042 Strike from Darkness uses the exact current target’s actual activation and resets next Round',()=>{
 const g=game();
 g.equipped.Aldric.Weapon='EQ042';
 const earlier={...foe('E001','already-acted'),hp:7,max:7};
 const untouched={...foe('E001','not-yet-acted'),hp:7,max:7};
 g.tiles['0,0'].enemies.push(earlier,untouched);
 W.activationStart(g,earlier);
 W.activationEnd(g,earlier);
 assert.equal(shadowfangHit(g,earlier,1,'this-round').damage,1);
 assert.equal(shadowfangHit(g,untouched,1,'different-target').damage,3);
 g.round++;
 assert.equal(shadowfangHit(g,earlier,1,'next-round').damage,3);
 assert.equal(shadowfangHit(g,untouched,1,'outside-Attack',{isAttack:false}).damage,1);
 g.conditions.push('Disarmed');
 assert.equal(shadowfangHit(g,earlier,1,'disarmed').damage,1);
});

test('EQ042 Strike from Darkness remains part of an Attack that its target can negate',()=>{
 const g=game(),enemy={...foe('E061','ignores-fire'),hp:7,max:7};
 g.equipped.Aldric.Weapon='EQ042';
 g.tiles['1,0'].enemies.push(enemy);
 const hit=shadowfangHit(g,enemy,2,'fire-negated',{damageType:'Fire'});
 assert.equal(hit.incoming,4);
 assert.equal(hit.damage,0);
 assert.equal(enemy.hp,7);
 assert.equal(FadeAway.offer(g,'Aldric'),null);
});

const Flurry=require('../public/twinfang-flurry-1061.js');
test('EQ041 Flurry admits one normal free Move from the exact paid pair and preserves Movement Reactions',()=>{
 const g=game(),saboteur={...foe('E011','flurry-reaction'),hp:7};
 g.equipped.Aldric.Weapon='EQ041';
 g.actions=0;
 g.tiles['1,0'].enemies.push(saboteur);
 assert.match(Flurry.decide(g,'Aldric',{eventId:'later',tileKey:'1,0'}).error,/expired/);
 assert.equal(Flurry.arm(g,'Aldric',{firstEventId:'paid',secondEventId:'later',enemyId:'defeated'}),true);
 assert.equal(Flurry.offer(g,'Aldric').firstEventId,'paid');
 assert.match(Flurry.decide(g,'Aldric',{eventId:'paid',tileKey:'1,0'}).error,/expired/);
 assert.match(Flurry.decide(g,'Aldric',{eventId:'later',tileKey:'2,0'}).error,/legal connected/);
 assert.equal(Flurry.decide(g,'Aldric',{eventId:'later',tileKey:'1,0'}).cost,0);
 assert.equal(W.find(g,saboteur).key,'0,0');
 assert.deepEqual([g.hero.x,g.actions,S.moveActionsUsed(g,'Aldric')],[1,0,1]);
 assert.match(Flurry.decide(g,'Aldric',{eventId:'later',tileKey:'2,0'}).error,/expired/);
 assert.equal(Flurry.used(g,'Aldric'),true);
});

test('EQ041 Flurry uses the normal additional terrain Action and makes a durable First Visit receipt',()=>{
 const g=game();
 g.equipped.Aldric.Weapon='EQ041';
 g.tiles['1,0'].visited=false;
 g.tiles['0,0'].traits=['Difficult Terrain'];
 assert.equal(Flurry.arm(g,'Aldric',{firstEventId:'primary',secondEventId:'second',enemyId:'defeated'}),true);
 const result=Flurry.decide(g,'Aldric',{eventId:'second',tileKey:'1,0'},{commandId:'flurry-entry'});
 assert.equal(result.cost,1);
 assert.deepEqual(result.entryReceipt,{id:'flurry-entry',actor:'Aldric',tileKey:'1,0',round:3,twinfangFlurry1061:true});
 assert.deepEqual([g.hero.x,g.actions,S.moveActionsUsed(g,'Aldric')],[1,2,2]);
 assert.equal(Flurry.offer(g,'Aldric'),null);
 assert.equal(Flurry.pending(g,'Aldric'),true);
 assert.equal(Healing.completeEntry(g,'Aldric',{tileKey:'1,0',entryId:'flurry-entry'}).completed,true);
 assert.equal(Flurry.pending(g,'Aldric'),false);
});

test('EQ041 hosted Precision Bolt buttons use the saved receipt across an equivalent room snapshot',async()=>{
 const fs=require('node:fs'),vm=require('node:vm');
 const text=fs.readFileSync(require.resolve('../public/mechanics-runtime-33621.js'),'utf8');
 const start=text.indexOf('let cardTwinInFlight1061='),end=text.indexOf('function renderControls()',start);
 assert.ok(start>=0&&end>start);
 const receipt={receiptId:'paid-bolt',eventId:'saved-primary-hit',enemyId:'same-enemy'},buttons=[],commands=[];
 let game={receipt},rendered=0;
 const panel={},select=(accept=true)=>buttons.find(button=>button.dataset.twinfangPrecision===(accept?'accept':'decline'));
 const add=(label,handler)=>{const button={label,handler,dataset:{}};buttons.push(button);panel.lastElementChild=button;};
 const sandbox={
  window:{ascTwinfangFlurry1061:{cardOffer:state=>state.receipt,
   cardTarget:state=>state.receipt&&{en:{name:'Same Raider'}},
   cardRoute:()=>({accept:'acceptTwinfangPrecision1061',decline:'DECLINE_TWINFANG_PRECISION_1061'})}},
  remote:()=>true,boundRoom:()=>true,G:()=>game,canAct:()=>true,pLoc:null,pSearch:null,pEnc:null,mpRoom:'owned-room',mpSocket:{},
  renderControls(){},render(){rendered++;},rpc(...args){commands.push(args);return Promise.resolve({});},
  command(...args){commands.push(args);return Promise.resolve({});},
 };
 vm.runInNewContext(text.slice(start,end),sandbox);
 sandbox.renderCardTwinStrike1061('Mira',add,panel);
 assert.equal(select().label,'Twin Strike → Same Raider · 0 Actions');
 assert.equal(select(false).label,'Decline Twin Strike');
 game=structuredClone(game);
 await select().handler();
 assert.deepEqual(JSON.parse(JSON.stringify(commands.pop())),['COMBAT_COMMAND','',{
  changes:[],weaponAttack33621:{acceptTwinfangPrecision1061:receipt},
 }]);
 game={receipt:{...receipt,eventId:'another-attack'}};
 await select(false).handler();
 assert.equal(commands.length,0);
 game={receipt};
 const originalSocket=sandbox.mpSocket;
 sandbox.mpSocket={};
 await select().handler();
 assert.equal(commands.length,0);
 sandbox.mpSocket=originalSocket;
 sandbox.mpRoom='another-room';
 await select().handler();
 assert.equal(commands.length,0);
 sandbox.mpRoom='owned-room';
 await select(false).handler();
 assert.deepEqual(JSON.parse(JSON.stringify(commands.pop())),['DECLINE_TWINFANG_PRECISION_1061',{
  receiptId:receipt.receiptId,eventId:receipt.eventId,
 },'Mira']);
 assert.equal(rendered,2);
});

test('EQ041 replaces the legacy prompt only for the exact saved Precision Bolt event',()=>{
 const g=game(),hero='Mira',card={id:'H010-001',uid:'physical-bolt'};
 const enemy=foe('E031','protected-target'),other=foe('E001','different-target');
 const event={enemyId:enemy.roomEnemyId3301,afterDamage:0,attack:{eventId:'primary-hit',attackerId:hero,
  attackerKind:'hero',isAttack:true,equipmentCard1061:card.id}};
 g.partyHeroes.push(hero);
 g.heroRuntimeStates={Mira:{hp:7,actions:0,x:0,y:0,discard:[card]}};
 g.tiles['0,0'].enemies.push(enemy,other);
 g.pendingEnemyEvents1074=[event];
 assert.equal(Flurry.precisionPrimaryEvent(g,hero,card,enemy),event);
 assert.equal(Flurry.precisionPrimaryEvent(g,hero,card),event);
 assert.equal(Flurry.precisionPrimaryEvent(g,hero,card,other),null);
 assert.equal(Flurry.precisionPrimaryEvent(g,hero,{...card,uid:'other-copy'},enemy),null);
 assert.equal(Flurry.precisionPrimaryEvent(g,hero,{...card,id:'H010-009'},enemy),null);
 g.pendingEnemyEvents1074.push({...event,enemyId:other.roomEnemyId3301});
 assert.equal(Flurry.precisionPrimaryEvent(g,hero,card,enemy),null);
 g.pendingEnemyEvents1074=[event];g.tiles['0,0'].enemies.shift();g.tiles['1,0'].enemies.push(enemy);
 assert.equal(Flurry.precisionPrimaryEvent(g,hero,card,enemy),null);
});

test('EQ041 solo Quick Strike can take its saved zero-Damage hit after reload without another card draw or Action',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),attack=require('../public/enemy-hero-attack-v1074.js');
 const source=fs.readFileSync(require.resolve('../public/mechanics-runtime-33621.js'),'utf8');
 const start=source.indexOf('function localLyraCardTwin1061('),end=source.indexOf('function renderCardTwinStrike1061(',start);
 assert.ok(start>=0&&end>start);
 const original=game(),hero='Lyra',card={id:'H002-001',uid:'paid-quick-strike'};
 original.activeHero=hero;
 Object.assign(original.lyra,{x:0,actions:0,statusActivation33627:{start:'lyra-turn'}});
 original.equipped.Lyra={Weapon:'EQ041',Accessory:[]};
 original.lyraHand=[{...card,uid:'reserve-quick-strike'}];original.lyraDeck=[{id:'H002-002',uid:'in-deck'}];original.lyraDiscard=[card];
 const enemy={...structuredClone(W.C.get('E031')),enemyId:'E031',enemyUid1074:'actual-spirit',hp:3,armor:0};
 original.tiles['0,0'].enemies.push(enemy);
 const primary=W.damageEnemy(original,enemy,3,{isAttack:true,attackerId:hero,attackerKind:'hero',eventId:'original-hit'});
 assert.equal(primary.damage,0);
 const hit={enemyId:enemy.enemyUid1074,hpAfter:enemy.hp,tileAfter:'0,0',eventId:'original-hit'};
 assert.ok(Flurry.armCard(original,hero,{...hit,receiptId:'paid-roomless-card',cardUid:card.uid},hit));
 const restored=JSON.parse(JSON.stringify(original)),logs=[],deaths=[];
 const statusSource=fs.readFileSync(require.resolve('../public/status-runtime-33627.js'),'utf8');
 const statusStart=statusSource.indexOf('function syncSolo('),statusEnd=statusSource.indexOf('function enemyStart(',statusStart);
 assert.ok(statusStart>=0&&statusEnd>statusStart);
 const ledger={selected:hero,ended:{}},ends=[];
 const statusSandbox={R:S,window:{ascTwinfangFlurry1061:Flurry},G:()=>restored,online:()=>false,syncing:false,controlledHero:()=>hero,
  ledger:()=>ledger,heroStart(){},heroEnd:actor=>{ends.push(actor);ledger.ended[actor]=true;},
  breakFreeStartPending:()=>false,boneStartPending:()=>false,boneEndPending:()=>false,partyHeroes:()=>restored.partyHeroes};
 vm.runInNewContext(statusSource.slice(statusStart,statusEnd),statusSandbox);
 statusSandbox.syncSolo();
 assert.deepEqual(ends,[]);
 assert.equal(statusSandbox.beforeRoundEnd(),true);
 const sandbox={G:()=>restored,fail:error=>({error}),log:line=>logs.push(line),window:{ascEnemyWorld1074:W,ascStatusRules33627:S,
  ascEnemyRuntime1074:{handles:enemy=>!!W.C.get(enemy.enemyId),damage:(enemy,amount,source)=>W.damageEnemy(restored,enemy,amount,source).damage},
  ascEnemyHeroAttack1074:attack,recordKill32521:(actor,enemy,label)=>deaths.push({actor,id:enemy.enemyUid1074,label})}};
 vm.runInNewContext(source.slice(start,end),sandbox);
 const ready=Flurry.cardOffer(restored,hero);
 const result=sandbox.localLyraCardTwin1061(hero,Flurry,ready);
 assert.equal(result.cost,0);
 assert.equal(result.damage,3);
 assert.deepEqual(deaths,[{actor:hero,id:enemy.enemyUid1074,label:'Twin Strike'}]);
 assert.equal(restored.lyra.actions,0);
 for(const key of ['lyraHand','lyraDeck','lyraDiscard'])assert.deepEqual(restored[key],original[key]);
 assert.equal(Flurry.cardOffer(restored,hero),null);
 const flurry=Flurry.offer(restored,hero);
 assert.equal(flurry?.firstEventId,'original-hit');
 assert.equal(flurry?.secondEventId,'TWINFANG-QUICK-STRIKE:original-hit');
 statusSandbox.syncSolo();
 assert.deepEqual(ends,[]);
 assert.equal(Flurry.decide(restored,hero,{eventId:flurry.secondEventId,tileKey:'1,0'}).cost,0);
 assert.equal(restored.lyra.x,1);
 statusSandbox.syncSolo();
 assert.deepEqual(ends,[hero]);
 assert.ok(logs.some(line=>line.includes('Twin Strike')));
});

for(const prevented of [false,true])test(`EQ041 solo Expose Weakness ${prevented?'keeps Exposed absent on an Ethereal Form hit':'spends the exact Exposed bonus on its named Twin Strike'}`,()=>{
 const fs=require('node:fs'),vm=require('node:vm'),attack=require('../public/enemy-hero-attack-v1074.js');
 const source=fs.readFileSync(require.resolve('../public/mechanics-runtime-33621.js'),'utf8');
 const start=source.indexOf('function localLyraCardTwin1061('),end=source.indexOf('function renderCardTwinStrike1061(',start);
 assert.ok(start>=0&&end>start);
 const g=game(),hero='Lyra',card={id:'H002-003',uid:'paid-expose-weakness'};
 g.activeHero=hero;Object.assign(g.lyra,{x:0,actions:1,statusActivation33627:{start:'lyra-turn'}});
 g.equipped.Lyra={Weapon:'EQ041',Accessory:[]};g.lyraDiscard=[card];
 g.lyraHand=[{...card,uid:'reserve-expose-weakness'}];g.lyraDeck=[{id:'H002-002',uid:'draw-pile-backstab'}];
 const id=prevented?'E031':'E001';
 const enemy={...structuredClone(W.C.get(id)),enemyId:id,enemyUid1074:'chosen-weak-point-target',hp:24,armor:0};
 g.tiles['0,0'].enemies.push(enemy);
 const primary=W.damageEnemy(g,enemy,3,{attackerId:hero,attackerKind:'hero',isAttack:true,eventId:'weak-point-primary'});
 assert.equal(primary.damage,prevented?0:3);
 assert.equal(W.exposeWeakness1061(g,enemy,primary.damage),!prevented);
 const hit={enemyId:enemy.enemyUid1074,hpAfter:enemy.hp,tileAfter:'0,0',eventId:'weak-point-primary'};
 assert.ok(Flurry.armCard(g,hero,{...hit,receiptId:hit.eventId,cardUid:card.uid,cardId:card.id},hit));
 const restored=JSON.parse(JSON.stringify(g)),target=restored.tiles['0,0'].enemies[0];
 const sandbox={G:()=>restored,fail:error=>({error}),log(){},window:{ascEnemyWorld1074:W,ascStatusRules33627:S,
  ascEnemyRuntime1074:{handles:()=>true,damage:(en,amount,frame)=>W.damageEnemy(restored,en,amount,frame).damage},ascEnemyHeroAttack1074:attack}};
 vm.runInNewContext(source.slice(start,end),sandbox);
 const offer=Flurry.cardOffer(restored,hero);
 assert.equal(offer.cardId,card.id);
 assert.equal(S.has(target,'Exposed'),!prevented);
 const base=attack.resolve(restored,hero,{key:'0,0'},{enemy:target}).attackValue;
 const result=sandbox.localLyraCardTwin1061(hero,Flurry,offer);
 assert.equal(result.damage,base+Number(!prevented)-1);
 assert.equal(target.hp,hit.hpAfter-result.damage);
 assert.equal(S.has(target,'Exposed'),false);
 assert.equal(Object.values(target.statusDurations33628||{}).some(meta=>meta.source===card.id),false);
 assert.equal(restored.lyra.actions,1);
 for(const list of ['lyraHand','lyraDiscard','lyraDeck'])assert.deepEqual(restored[list],g[list]);
 assert.equal(Flurry.cardOffer(restored,hero),null);
 assert.equal(Flurry.used(restored,hero),true);
});

test('EQ041 Backstab prices actual Stealth once and consumes the normal next-Attack bonus only on the opening Attack',()=>{
 const hero='Lyra',g=game();g.activeHero=hero;
 Object.assign(g.lyra,{x:0,actions:1,statusActivation33627:{start:'lyra-turn'},conditions:['Stealth'],nextAttackBonus:1});
 g.equipped.Lyra={Weapon:'EQ041',Accessory:[]};
 const spirit={...structuredClone(W.C.get('E031')),enemyId:'E031',enemyUid1074:'backstab-spirit',hp:20,armor:0};
 g.tiles['0,0'].enemies.push(spirit);
 const route=Flurry.cardRoute(hero,'H002-002'),target={key:'0,0',en:spirit};
 const card={id:route.cardId,uid:'discarded-backstab'};
 g.lyraDiscard=[card];
 const attack={attackerId:hero,attackerKind:'hero',isAttack:true,melee:true,equipmentCard1061:card.id,eventId:'backstab-open'};
 const hidden=structuredClone(g);hidden.lyra.conditions=['Hidden'];
 const hiddenOnly=Flurry.backstabPrimary(hidden,hero,{...target,en:hidden.tiles['0,0'].enemies[0]},attack);
 const stealthed=Flurry.backstabPrimary(g,hero,target,attack);
 assert.equal(stealthed.attackValue-hiddenOnly.attackValue,2);
 assert.equal(stealthed.damage-hiddenOnly.damage,2);
 assert.equal(g.lyra.nextAttackBonus,0);
 assert.equal(S.isConcealed(g.lyra),false);
 assert.equal(W.damageEnemy(g,spirit,stealthed.damage,attack).damage,0);
 const hit={eventId:attack.eventId,enemyId:spirit.enemyUid1074,hpAfter:spirit.hp,tileAfter:'0,0'};
 assert.equal(Flurry.armCard(g,hero,{...hit,receiptId:hit.eventId,cardUid:card.uid,cardId:card.id},hit)?.cardId,card.id);
 const restored=JSON.parse(JSON.stringify(g)),followUp=Flurry.cardOffer(restored,hero);
 const second={...attack,eventId:route.eventPrefix+attack.eventId,equipmentCard1061:'BASIC-EQ'};
 assert.equal(Flurry.cardAttackAmount(restored,hero,Flurry.cardTarget(restored,hero),second,followUp),hiddenOnly.damage-2);
 assert.equal(S.isConcealed(restored.lyra),false);
 assert.equal(restored.lyra.actions,1);
 assert.deepEqual(restored.lyraDiscard,[card]);
});

test('EQ041 native Backstab delegates its opening modifiers once and keeps combat metadata and after-Attack hooks',()=>{
 const fs=require('node:fs'),vm=require('node:vm');
 const source=fs.readFileSync(require.resolve('../public/mechanics-runtime-33621.js'),'utf8');
 const modifiers=source.indexOf('function attackMods('),after=source.indexOf('function afterAttack(',modifiers);
 const wrapper=source.indexOf(' let legacyDepth=0;'),end=source.indexOf(' const end=window.endTurn;',wrapper);
 assert.ok(modifiers>=0&&after>modifiers&&wrapper>after&&end>wrapper);
 const g=game(),hero='Lyra',enemy={...foe('E001','backstab-raider'),hp:24,max:24,armor:0};
 g.activeHero=hero;Object.assign(g.lyra,{x:0,actions:1,conditions:['Stealth','Empowered'],statusActivation33627:{start:'lyra-turn'}});
 g.equipped.Lyra={Weapon:'EQ041',Accessory:[]};g.tiles['0,0'].enemies.push(enemy);
 const route=Flurry.cardRoute(hero,'H002-002'),afterHits=[];
 const frame={attackerId:hero,attackerKind:'hero',isAttack:true,melee:true,eventId:'actual-backstab',equipmentCard1061:route.cardId};
 const findE=target=>W.find(g,target,false),body=S.body(g,hero),state={};
 const window={lyraAttackEnemy(target){
  const primary=Flurry.backstabPrimary(g,hero,findE(target),frame);
  return W.damageEnemy(g,target,primary.damage,frame).damage;
 }};
 const sandbox={window,g,findE,S:()=>state,R:{encounter:()=>1},ascStatusRules33627:S,
  heroPos:h=>S.position(g,h),partyHeroes:()=>g.partyHeroes,heroDefeated:()=>false,eq:()=>false,
  heroHasCondition:(h,status)=>S.has(S.body(g,h),status),
  WORKBOOK_DATABASE:{'Hero Deck Cards':[{Name:'Backstab','Card ID':route.cardId,Traits:'Martial; Melee'}]},
  afterAttack:(actor,card,_,damage)=>afterHits.push({actor,cardId:card.id,damage})};
 vm.runInNewContext(source.slice(modifiers,after)+source.slice(wrapper,end),sandbox);
 assert.equal(window.lyraAttackEnemy(enemy,'Backstab',0,{card:{id:route.cardId},twinfangRoute:route}),12);
 assert.equal(enemy.hp,12);
 assert.equal(S.isConcealed(body),false);
 assert.equal(S.has(body,'Empowered'),false);
 assert.equal(g.pendingWeaponAttack33621.enemyId,enemy.roomEnemyId3301);
 assert.equal(g.pendingWeaponAttack33621.traits,'Martial; Melee');
 assert.deepEqual(afterHits,[{actor:hero,cardId:route.cardId,damage:12}]);
});

test('EQ041 Shadow Ambush needs the exact two-Action Stealth card and preserves Twin Strike after revealing',()=>{
 const g=game(),hero='Lyra',card={id:'H002-005',uid:'paid-shadow-ambush',cost:2,speed:'Action'};
 g.activeHero=hero;Object.assign(g.lyra,{x:0,actions:2,conditions:['Hidden'],statusActivation33627:{start:'lyra-turn'}});
 g.equipped.Lyra={Weapon:'EQ041',Accessory:[]};g.lyraHand=[card];g.lyraDiscard=[];
 const target={...foe('E001','ambush-target'),hp:16,max:16,armor:0};g.tiles['0,0'].enemies.push(target);
 assert.equal(Flurry.lyraCardReady(g,hero,card),false);
 g.lyra.conditions.push('Stealth');
 assert.equal(Flurry.lyraCardReady(g,hero,{...card,cost:1}),false);
 assert.equal(Flurry.lyraCardReady(g,hero,{...card,uid:'different-copy'}),false);
 assert.equal(Flurry.lyraCardReady(g,hero,card),true);
 g.lyra.actions-=2;g.lyraDiscard.push(g.lyraHand.shift());S.breakConcealment(g.lyra);
 const result=W.damageEnemy(g,target,11,{attackerId:hero,attackerKind:'hero',isAttack:true,eventId:'ambush-opening'});
 assert.equal(result.damage,11);assert.equal(result.defeated,false);
 const hit={eventId:'ambush-opening',enemyId:target.enemyUid1074,hpAfter:target.hp,tileAfter:'0,0'};
 assert.ok(Flurry.armCard(g,hero,{...hit,receiptId:'exact-ambush',cardUid:card.uid,cardId:card.id},hit));
 const restored=JSON.parse(JSON.stringify(g));
 assert.equal(S.isConcealed(restored.lyra),false);
 assert.equal(Flurry.cardOffer(restored,hero)?.cardId,card.id);
 assert.equal(Flurry.cardTarget(restored,hero)?.en.hp,5);
 assert.equal(Flurry.offer(restored,hero),null);
 assert.deepEqual(Healing.passiveChoices(restored,hero),[]);
});

test('EQ041 Death from the Shadows saves the weapon follow-up after spending the Stealth-only signature',()=>{
 const g=game(),hero='Lyra',card={id:'H002-020',uid:'signature-paid',cost:2,speed:'Action'};
 g.activeHero=hero;Object.assign(g.lyra,{x:0,actions:2,conditions:['Hidden'],statusActivation33627:{start:'lyra-turn'}});
 g.equipped.Lyra={Weapon:'EQ041',Accessory:[]};g.lyraHand=[card];g.lyraDiscard=[];
 const enemy={...foe('E001','original-defeat-target'),hp:28,max:28,armor:0,conditions:['Exposed']};
 g.tiles['0,0'].enemies.push(enemy);
 assert.equal(Flurry.lyraCardReady(g,hero,card),false);
 g.lyra.conditions.push('Stealth');
 assert.equal(Flurry.lyraCardReady(g,hero,{...card,cost:1}),false);
 assert.equal(Flurry.lyraCardReady(g,hero,{...card,uid:'not-in-hand'}),false);
 assert.equal(Flurry.lyraCardReady(g,hero,card),true);
 g.lyra.actions=0;g.lyraDiscard.push(g.lyraHand.shift());S.breakConcealment(g.lyra);
 assert.equal(W.damageEnemy(g,enemy,14,{attackerId:hero,attackerKind:'hero',isAttack:true}).damage,14);
 S.remove(enemy,'Exposed');
 const hit={eventId:'paid-signature-hit',enemyId:enemy.enemyUid1074,hpAfter:enemy.hp,tileAfter:'0,0'};
 assert.ok(Flurry.armCard(g,hero,{...hit,receiptId:'paid-signature',cardUid:card.uid,cardId:card.id},hit));
 const restored=JSON.parse(JSON.stringify(g)),offer=Flurry.cardOffer(restored,hero),route=Flurry.cardRoute(hero,offer.cardId);
 assert.equal(offer.cardUid,card.uid);
 assert.equal(S.isConcealed(restored.lyra),false);
 assert.deepEqual(Healing.passiveChoices(restored,hero),[]);
 const attack={attackerId:hero,attackerKind:'hero',isAttack:true,melee:true,equipmentCard1061:'BASIC-EQ',eventId:route.eventPrefix+hit.eventId};
 assert.equal(Flurry.cardAttackAmount(restored,hero,Flurry.cardTarget(restored,hero),attack,offer),7);
});
