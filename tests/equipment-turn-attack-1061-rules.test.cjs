'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const A = require('../public/enemy-hero-attack-v1074.js');
const W = require('../public/enemy-world-v1074.js');
const S = require('../public/status-rules-33627.js');
const R = require('../public/downtime-resource-rules-33622.js');

const target = {id:'totem',kind:'TribalTotem',key:'0,0',hp:5,armor:0,hostile:true,destructible:true};
const equipment = id => ({key:`equipment:${id}`,kind:'equipment',id,qty:1});
function fixture(weapon) {
 return {
  roomAuthority3300:{turnHero:'Aldric'},phase:'Hero Phase',round:2,partyHeroes:['Aldric'],
  campaign:{currentQuest:'Q003',day:1},equipped:{Aldric:{Weapon:weapon}},
  hero:{x:0,y:0},hp:12,maxHp:12,actions:3,conditions:[],
  tiles:{'0,0':{id:'L001',enemies:[]},'1,0':{id:'L002',enemies:[]}},
 };
}
const bonus = (g) => A.resolve(g,'Aldric',target).breakdown.weapon;

test('EQ017 Executioner’s Axe reads the exact pre-hit fraction and resolves its Basic Attack damage through Barrier',()=>{
 const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,ranged:false,melee:true,
  equipmentCard1061:'BASIC',executionerBasic1061:'basic-executioner'};
 const damage=(hp,max,conditions=[],changes={})=>{
  const game=fixture('EQ017'),enemy={...W.C.get('E001'),enemyId:'E001',hp,max,conditions};
  game.tiles['0,0'].enemies.push(enemy);
  const result=W.damageEnemy(game,enemy,1,{...attack,...changes});
  return [result.damage,result.defeated,enemy.hp,S.has(enemy,'Barrier')];
 };
 assert.deepEqual(damage(2,7),[1,false,1,false]);
 assert.deepEqual(damage(2,8),[2,true,0,false]);
 assert.deepEqual(damage(4,16,[{name:'Barrier',remaining:2}]),[2,false,2,false]);
 assert.deepEqual(damage(4,15,[{name:'Barrier',remaining:2}]),[0,false,4,true]);
 for(const source of [{weaponAttack:false},{equipmentCard1061:'H004-002'},{equipmentRider1061:true},
  {isAttack:false},{grant:{cardId:'H001-020'}},{executionerBasic1061:undefined}]){
  assert.deepEqual(damage(2,8,[],source),[1,false,1,false]);
 }
});

test('EQ017 legacy context excludes the typed Basic Attack and Spells while retaining its exact Weapon card threshold',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),game=fixture('EQ017');
 const html=fs.readFileSync(require.resolve('../public/index.html'),'utf8');
 const start=html.indexOf('function equipmentAttackContext321(');
 const end=html.indexOf('function equipmentAfterDamage321(',start);
 assert.ok(start>=0&&end>start);
 const context={g:game,eqIds321:()=>['EQ017'],enemyTags321:()=>'',
  ascEnemyWorld1074:W,ascStatusRules33627:S,ascMaulOfTheMountain1061:require('../public/maul-of-the-mountain-1061.js')};
 vm.runInNewContext(html.slice(start,end),context);
 const quote=(max,card)=>context.equipmentAttackContext321('Aldric',{hp:2,max},card).post;
 const weapon={id:'H001-003',traits:'Martial',rules:'Make a basic Attack.'};
 assert.equal(quote(8,weapon),3);
 assert.equal(quote(7,weapon),0);
 assert.equal(quote(8,{id:'BASIC'}),0);
 assert.equal(quote(8,{id:'H004-002',traits:'Arcane; Spell',rules:'Make a basic Attack.'}),0);
});

test('EQ046 Deadly Aim follows accepted voluntary movement in the current Hero activation',()=>{
 const game = fixture('EQ046');
 S.heroStart(game,'Aldric',{token:'bow-1'});
 assert.equal(bonus(game),1);
 game.hero.x = 1;
 assert.equal(W.heroMoved(game,'Aldric','0,0',{forced:true}),true);
 assert.equal(bonus(game),1);
 game.hero.x = 0;
 assert.equal(W.heroMoved(game,'Aldric','1,0'),true);
 assert.equal(bonus(game),0);
 const resumed = JSON.parse(JSON.stringify(game));
 assert.equal(bonus(resumed),0);
 S.heroEnd(resumed,'Aldric',{token:'bow-1'});
 S.heroStart(resumed,'Aldric',{token:'bow-2'});
 assert.equal(resumed.round,2);
 assert.equal(bonus(resumed),1);
 assert.equal(S.heroStart(resumed,'Aldric',{token:'bow-2'}).duplicate,true);
 resumed.equipped.Aldric = {Weapon:'EQ001',Offhand:'EQ046'};
 assert.equal(S.deadlyAim(resumed,'Aldric'),0);
 resumed.equipped.Aldric = {Weapon:'EQ046'};
 resumed.conditions.push('Disarmed');
 assert.equal(bonus(resumed),0);
});

test('EQ130 Desperate Swing tests current Health only on the first committed Attack of each activation',()=>{
 const game = fixture('EQ130');
 S.heroStart(game,'Aldric',{token:'axe-1'});
 game.hp = 7;
 assert.equal(bonus(game),0);
 game.hp = 6;
 assert.equal(bonus(game),0);
 S.heroEnd(game,'Aldric',{token:'axe-1'});
 S.heroStart(game,'Aldric',{token:'axe-2'});
 assert.equal(game.round,2);
 game.roomAuthority3300.turnHero = 'Lyra';
 assert.equal(bonus(game),0);
 game.roomAuthority3300.turnHero = 'Aldric';
 const before = structuredClone(game);
 assert.equal(A.preview(game,'Aldric',target).breakdown.weapon,1);
 assert.deepEqual(game,before);
 assert.equal(bonus(game),1);
 assert.equal(bonus(JSON.parse(JSON.stringify(game))),0);
});

for(const weapon of ['EQ130','EQ016'])test(weapon+' Heavy Weapon allows a Shield while carried and rejects it while equipped',()=>{
 const game = fixture(weapon);
 game.campaign.downtime = true;
 const equipped = {Weapon:weapon,Shield:null,Accessory:[]};
 const before = {inventory:{Aldric:[equipment('EQ078')]},equipped:{Aldric:equipped},gold:0};
 const attempted = structuredClone(before);
 attempted.inventory.Aldric = [];
 attempted.equipped.Aldric.Shield = 'EQ078';
 assert.match(R.validate(game,attempted,'Aldric',before),/Two-Handed Weapon/);
 attempted.inventory.Aldric.push(equipment(weapon));
 attempted.equipped.Aldric.Weapon = null;
 assert.equal(R.inspect(game,attempted,'Aldric',before).kind,'equipment');
});

test('EQ127 Steady Aim uses only the first Attack during each unmoved Hero activation',()=>{
 const game=fixture('EQ127');
 S.heroStart(game,'Aldric',{token:'longbow-1'});
 assert.equal(bonus(game),1);
 assert.equal(bonus(game),0);
 S.heroEnd(game,'Aldric',{token:'longbow-1'});
 S.heroStart(game,'Aldric',{token:'longbow-2'});
 game.hero.x=1;
 assert.equal(W.heroMoved(game,'Aldric','0,0'),true);
 assert.equal(bonus(game),0);
 assert.equal(bonus(game),0);
 S.heroEnd(game,'Aldric',{token:'longbow-2'});
 S.heroStart(game,'Aldric',{token:'longbow-3'});
 game.hero.x=0;
 assert.equal(W.heroMoved(game,'Aldric','1,0',{forced:true}),true);
 assert.equal(game.round,2);
 assert.equal(A.preview(game,'Aldric',target).breakdown.weapon,1);
 assert.equal(bonus(JSON.parse(JSON.stringify(game))),1);
 assert.equal(bonus(game),1);
 assert.equal(bonus(game),0);
});

test('EQ001 Worn Edge uses a saved, encounter-scoped first Attack receipt',()=>{
 const game=fixture('EQ001');
 game.activeEncounter320={token:'real-first'};
 assert.equal(A.preview(game,'Aldric',target).breakdown.weapon,1);
 assert.equal(bonus(game),1);
 const resumed=JSON.parse(JSON.stringify(game));
 assert.equal(bonus(resumed),0);
 resumed.round++;
 S.heroStart(resumed,'Aldric',{token:'different-turn'});
 assert.equal(bonus(resumed),0);
 resumed.activeEncounter320={token:'real-second'};
 assert.equal(bonus(resumed),1);
 assert.equal(bonus(resumed),0);
 const legacy=fixture('EQ001');
 legacy.activeEncounter320={token:'old-room-encounter'};
 legacy.equipmentLoot33612={eq001Enc:'old-room-encounter'};
 assert.equal(bonus(legacy),0);
 legacy.activeEncounter320={token:'new-room-encounter'};
 assert.equal(bonus(legacy),1);
});

test('EQ014 Cleaving Edge is armed by a real defeat and spent on the next distinct Attack this turn',()=>{
 const game=fixture('EQ014');
 const enemy=()=>({...structuredClone(W.C.get('E001')),enemyId:'E001',hp:1,conditions:[]});
 const defeated=enemy(),later=enemy();
 game.tiles['0,0'].enemies=[defeated,later];
 S.heroStart(game,'Aldric',{token:'first-activation'});
 assert.equal(bonus(game),0);
 assert.equal(W.damageEnemy(game,defeated,3,{attackerId:'Aldric',isAttack:true},{equipmentAttackId:'first-hit'}).defeated,true);
 assert.equal(S.takeCleavingEdge(game,'Aldric','first-hit'),0,'continuing the same Attack does not spend the next-Attack bonus');
 assert.equal(A.preview(game,'Aldric',target).breakdown.weapon,1);
 assert.equal(bonus(JSON.parse(JSON.stringify(game))),1);
 assert.equal(bonus(game),1);
 assert.equal(bonus(game),0);
 assert.equal(W.damageEnemy(game,later,3,{attackerId:'Aldric',isAttack:true},{equipmentAttackId:'later-hit'}).defeated,true);
 S.heroEnd(game,'Aldric',{token:'first-activation'});
 S.heroStart(game,'Aldric',{token:'same-round-extra'});
 assert.equal(game.round,2);
 assert.equal(bonus(game),0);
 assert.equal(W.damageEnemy(game,later,3,{attackerId:'Aldric',isAttack:true}).defeated,false);
 assert.equal(bonus(game),0);
});

test('EQ056 Deadeye uses only motion during the current Hero activation',()=>{
 const game=fixture('EQ056');
 S.heroStart(game,'Aldric',{token:'sniper-1'});
 assert.equal(A.preview(game,'Aldric',target).breakdown.weapon,2);
 assert.equal(bonus(game),2);
 assert.equal(bonus(JSON.parse(JSON.stringify(game))),2);
 game.hero.x=1;assert.equal(W.heroMoved(game,'Aldric','0,0',{forced:true}),true);
 assert.equal(bonus(game),2);
 game.hero.x=0;assert.equal(W.heroMoved(game,'Aldric','1,0'),true);
 assert.equal(bonus(game),0);
 S.heroEnd(game,'Aldric',{token:'sniper-1'});S.heroStart(game,'Aldric',{token:'sniper-2'});
 assert.equal(game.round,2);assert.equal(bonus(game),2);
});

test('EQ124 Rooted Stance counts the first melee Attack, including Reach, during each stationary activation',()=>{
 const game=fixture('EQ124');
 game.tiles['0,0'].edges={E:true};game.tiles['1,0'].edges={W:true};
 assert.equal(W.oakQuarterstaffTarget(game,'Aldric','1,0'),true);
 game.tiles['0,0'].edges.E={open:false};assert.equal(W.oakQuarterstaffTarget(game,'Aldric','1,0'),false);
 game.tiles['0,0'].edges.E={fractured:true};assert.equal(W.oakQuarterstaffTarget(game,'Aldric','1,0'),false);
 game.tiles['0,0'].edges.E=true;game.tiles['1,0'].revealed=false;assert.equal(W.oakQuarterstaffTarget(game,'Aldric','1,0'),false);
 game.tiles['1,0'].revealed=true;game.tiles['1,0'].sealed=true;assert.equal(W.oakQuarterstaffTarget(game,'Aldric','1,0'),false);
 game.tiles['1,0'].sealed=false;assert.equal(W.oakQuarterstaffTarget(game,'Aldric','1,0'),true);
 S.heroStart(game,'Aldric',{token:'oak-1'});
 const rangedHere=S.meleeAttackSource({traits:'Martial; Bow',range:'Your Location'});
 const meleeReach=S.meleeAttackSource({traits:'Martial; Reach',range:'Connected Location'},true);
 assert.equal(S.takeRootedStance(game,'Aldric',rangedHere),0);
 assert.equal(S.takeRootedStance(game,'Aldric',meleeReach),1);
 assert.equal(S.takeRootedStance(game,'Aldric',true),0);
 S.heroEnd(game,'Aldric',{token:'oak-1'});S.heroStart(game,'Aldric',{token:'oak-2'});
 game.hero.x=1;assert.equal(W.heroMoved(game,'Aldric','0,0'),true);
 assert.equal(S.takeRootedStance(game,'Aldric',true),0);
 S.heroEnd(game,'Aldric',{token:'oak-2'});S.heroStart(game,'Aldric',{token:'oak-3'});
 assert.equal(S.takeRootedStance(game,'Aldric',true),1);
});

function lensCardHit({hero='Vaelis',lens=true,marker='own',listedCard=true,attack={},followUp=false,cardId}={}){
 const game=fixture('EQ001');
 game.partyHeroes.push('Vaelis','Lyra');
 game.heroRuntimeStates={Vaelis:{hp:7,maxHp:7,x:0,y:0,conditions:[]}};
 game.lyra={hp:7,maxHp:7,x:0,y:0,conditions:[]};
 game.equipped[hero]={Accessory:lens?['EQ106']:[]};
 game.inventory={[hero]:[{id:'EQ106',key:'equipment:EQ106',kind:'equipment',qty:1}]};
 const enemy={...structuredClone(W.C.get('E001')),enemyId:'E001',hp:10,enemyState1074:{}};
 game.tiles['1,0'].enemies.push(enemy);
 if(marker==='target')game.tiles['1,0'].arcaneUntilRound=2;
 if(marker==='own')game.tiles['0,0'].arcaneUntilRound=2;
 if(marker==='printed')game.tiles['0,0'].traits=['Arcane'];
 if(marker==='expired')game.tiles['0,0'].tempArcane33612UntilRound=1;
 if(marker==='ward'){
  const ward=require('../public/arcane-ward-1061.js');
  game[ward.field]={locationKey:'0,0',triggers:0};
  assert.equal(ward.restore(game)?.locationKey,'0,0');
 }
 if(marker==='unrevealed')Object.assign(game.tiles['0,0'],{arcaneUntilRound:2,revealed:false});
 const id=cardId??(hero==='Lyra'?'H002-006':'H004-002'),logs=[];
 const result=W.damageEnemy(game,enemy,followUp?1:2,{
  attackerId:hero,attackerKind:'hero',isAttack:!followUp,ranged:!followUp,weaponAttack:false,...attack,
 },{arcaneLensCard1061:listedCard?{id,uid:'actual-hand-copy',missileFollowUp:followUp}:undefined,log:line=>logs.push(line)});
 return {damage:result.damage,remaining:enemy.hp,lensLogs:logs.filter(line=>line.includes('Arcane Lens')).length};
}

test('EQ106 Arcane Focus adds one Damage to each exact paid Missile and Throwing Knife damage packet',()=>{
 assert.deepEqual(lensCardHit(),{damage:3,remaining:7,lensLogs:1});
 assert.deepEqual(lensCardHit({followUp:true}),{damage:2,remaining:8,lensLogs:1});
 assert.deepEqual(lensCardHit({hero:'Lyra'}),{damage:3,remaining:7,lensLogs:1});
 assert.deepEqual(lensCardHit({hero:'Lyra',marker:'ward'}),{damage:3,remaining:7,lensLogs:1});
});

test('EQ106 Arcane Focus uses the equipped Hero’s revealed source and excludes Basic and equipment damage',()=>{
 const unchanged={damage:2,remaining:8,lensLogs:0};
 assert.deepEqual(lensCardHit({lens:false}),unchanged);
 for(const marker of ['target','printed','expired','unrevealed'])assert.deepEqual(lensCardHit({marker}),unchanged);
 assert.deepEqual(lensCardHit({listedCard:false,attack:{weaponAttack:true}}),unchanged);
 assert.deepEqual(lensCardHit({attack:{equipmentRider1061:'other-equipment'}}),unchanged);
 assert.deepEqual(lensCardHit({attack:{attackerId:'Aldric'}}),unchanged);
});

test('EQ106 Frost Nova uses Arcane at Vaelis’s source and only applies to its exact card Attack',()=>{
 const cardId='H004-003';
 assert.deepEqual(lensCardHit({cardId}),{damage:3,remaining:7,lensLogs:1});
 for(const marker of ['target','printed','expired','unrevealed'])
  assert.deepEqual(lensCardHit({cardId,marker}),{damage:2,remaining:8,lensLogs:0});
 assert.deepEqual(lensCardHit({cardId,attack:{equipmentRider1061:'other-equipment'}}),{damage:2,remaining:8,lensLogs:0});
 assert.deepEqual(lensCardHit({cardId,followUp:true}),{damage:1,remaining:9,lensLogs:0});
});

test('EQ106 legacy equipment context omits Basic and leaves an already typed card to its own damage resolver',()=>{
 const fs=require('node:fs'),vm=require('node:vm');
 const html=fs.readFileSync(require.resolve('../public/index.html'),'utf8');
 const extract=(start,end)=>{
  const a=html.indexOf(start),b=html.indexOf(end,a);
  assert.ok(a>=0&&b>a);
  return html.slice(a,b);
 };
 const card={id:'H004-002',uid:'typed-missile'},enemy={id:'E001',hp:10},origin={traits:['Arcane']};
 let attack,handled=true,lens=true,bonus;
 const sandbox={g:{},eqIds321:()=>lens?['EQ106']:[],enemyTags321:()=>'',
  extraArcaneHere:()=>W.arcaneLocation({round:2,tiles:{'0,0':origin}},'0,0'),
  ascEnemyRuntime1074:{equipmentAttackSource:()=>attack,handles:target=>target===enemy&&handled},
  ascEnemyHeroAttack1074:{watchtowerLongbowBonus:()=>0},
  runtimeHeroAttackEnemy(hero,held,target,value){bonus=value;return false;},equipmentAfterDamage321(){}};
 const equipmentContext=extract('function equipmentAttackContext321(', 'function equipmentAfterDamage321(');
 const fallback=extract('const _runtimeHeroAttackEnemy321=', 'const _addInventory321=');
 vm.runInNewContext(equipmentContext+fallback,sandbox);
 assert.equal(sandbox.equipmentAttackContext321('Vaelis',enemy).bonus,0);
 assert.equal(sandbox.equipmentAttackContext321('Vaelis',enemy,{id:'BASIC'}).bonus,0);
 const call=(current,expected)=>{
  sandbox.runtimeHeroAttackEnemy('Vaelis',current,{en:enemy},2);
  assert.equal(bonus,expected);
 };
 call(card,2);
 origin.arcaneUntilRound=2;
 call(card,3);
 attack={attackerId:'Vaelis',arcaneLensCard1061:card};
 call(card,2);
 call({...card,uid:'other-held-copy'},3);
 call({id:'H004-003',uid:'untyped-frost-nova'},3);
 handled=false;
 call(card,3);
 lens=false;
 call(card,2);
});

test('EQ125 Guiding Light follows the same Enemy and another Hero, expires by Round and respects Attack minimum',()=>{
 const game=fixture('EQ125');
 game.partyHeroes.push('Lyra');game.lyra={hp:7,x:0,y:0};
 const enemy={...structuredClone(W.C.get('E001')),enemyId:'E001',roomEnemyId3301:'marked',hp:14,conditions:[]};
 const elsewhere={...structuredClone(W.C.get('E001')),enemyId:'E001',roomEnemyId3301:'other',hp:14,conditions:[]};
 game.tiles['0,0'].enemies=[enemy,elsewhere];
 const attack=attackerId=>({isAttack:true,attackerId,attackerKind:'hero',weaponAttack:true,damageType:'Radiant'});
 assert.equal(W.damageEnemy(game,enemy,0,attack('Aldric')).damage,0);
 assert.equal(W.guidingLightTarget(game,'Lyra',enemy,attack('Lyra')),null);
 assert.ok(W.damageEnemy(game,enemy,4,attack('Aldric')).damage>0);
 assert.ok(W.damageEnemy(game,elsewhere,3,attack('Aldric')).damage>0);
 const restored=JSON.parse(JSON.stringify(game));
 const [target,other]=restored.tiles['0,0'].enemies;
 const marked={owner:'Aldric',round:2,enemyId:'marked'};
 assert.deepEqual(W.guidingLightTarget(restored,'Lyra',target,attack('Lyra')),marked);
 assert.equal(W.guidingLightTarget(restored,'Lyra',other,attack('Lyra')),null);
 assert.equal(W.guidingLightTarget(restored,'Aldric',target,attack('Aldric')),null);
 W.damageEnemy(restored,target,1,{...attack('Lyra'),isAttack:false});
 assert.deepEqual(W.guidingLightTarget(restored,'Lyra',target,attack('Lyra')),marked);
 const floor=W.guidingLightQuote(restored,target,attack('Lyra'),1,{minimum:1,withoutBonus:-1});
 assert.equal(W.guidingLightDamage(1,floor),0);
 const damage=W.guidingLightQuote(restored,target,attack('Lyra'),3,{minimum:1,withoutBonus:3});
 assert.equal(W.guidingLightDamage(3,damage),1);
 assert.equal(W.guidingLightQuote(restored,target,attack('Lyra'),3),null);
 assert.equal(W.guidingLightQuote(restored,target,attack('Lyra'),3,{minimum:1,withoutBonus:2}),null);
 const blockedByArmor=structuredClone(restored),armored=blockedByArmor.tiles['0,0'].enemies[0];
 assert.equal(W.damageEnemyFromAttack(blockedByArmor,armored,-1,1,attack('Lyra')).damage,1);
 assert.equal(W.guidingLightTarget(blockedByArmor,'Lyra',armored,attack('Lyra')),null);
 const expired=structuredClone(restored);expired.round=3;
 assert.equal(W.guidingLightTarget(expired,'Lyra',expired.tiles['0,0'].enemies[0],attack('Lyra')),null);
 assert.equal(W.damageEnemy(restored,target,1,attack('Lyra')).damage,1);
 assert.deepEqual(W.guidingLightTarget(restored,'Lyra',target,attack('Lyra')),marked);
 assert.equal(W.damageEnemyFromAttack(restored,target,3,1,attack('Lyra')).damage,4);
 assert.equal(W.guidingLightTarget(restored,'Lyra',target,attack('Lyra')),null);
 assert.deepEqual(restored.enemyRules1074.receipts.guidingLight1061,
  {Aldric:{round:2,enemyId:'marked',usedBy:'Lyra'}});
 const old=structuredClone(restored);delete old.enemyRules1074.receipts.guidingLight1061;
 old.tiles['0,0'].enemies[0].eq125Guide33612={round:2,owner:'Aldric'};
 assert.deepEqual(W.guidingLightTarget(old,'Lyra',old.tiles['0,0'].enemies[0],attack('Lyra')),marked);
 const direct=fixture('EQ125');
 direct.partyHeroes.push('Lyra');direct.lyra={hp:8,x:0,y:0};
 direct.tiles['0,0'].enemies=[structuredClone(enemy)];
 const burned=direct.tiles['0,0'].enemies[0];
 assert.equal(W.damageEnemy(direct,burned,1,{...attack('Aldric'),isAttack:false,damageType:'Fire'}).damage,1);
 assert.deepEqual(W.guidingLightTarget(direct,'Lyra',burned,attack('Lyra')),marked);
});

test('EQ056 Heartseeker uses one paid Basic across exact Armor and renews only on a new unmoved Hero activation',()=>{
 const game=fixture('EQ056'),hero='Aldric';
 const enemy={...structuredClone(W.C.get('E059')),enemyId:'E059',conditions:[]};
 game.tiles['1,0'].enemies=[enemy];
 const attack={attackerId:hero,attackerKind:'hero',isAttack:true,weaponId:'EQ056',weaponAttack:true,
  owlbearBasic1061:true,ranged:true,melee:false,damageType:'Piercing',eventId:'heartseeker-physical-basic'};
 const plan=(options=attack)=>W.encounterPiercingPlan(game,hero,enemy,options);
 S.heroStart(game,hero,{token:'first-activation'});
 const first=plan();assert.deepEqual(first,{weapon:'EQ056',activation:'first-activation',armor:3});
 assert.equal(W.encounterPiercingMath(first,1,{remainingArmor:3,withoutBonus:-1,minimum:1}),null);
 const exact=W.encounterPiercingMath(first,8,{armor:3,withoutBonus:8,minimum:1});
 assert.equal(exact.ignored,2);
 assert.equal(W.encounterPiercingMath(first,1,{armor:1,withoutBonus:1,minimum:1}).ignored,1);
 assert.equal(plan({...attack,weaponId:'EQ048'}),null);
 assert.equal(plan({...attack,owlbearBasic1061:false}),null);
 assert.equal(plan({...attack,grant:{id:'outsider'}}),null);
 assert.equal(plan({...attack,equipmentRider1061:true}),null);
 game.conditions=['Disarmed'];assert.equal(plan(),null);game.conditions=[];
 assert.deepEqual(plan(),first,'repeated previews do not spend Heartseeker');
 assert.equal(W.damageEnemy(game,enemy,5,{...attack,encounterPiercing1061:exact}).damage,5);
 assert.equal(plan(),null);
 assert.equal(S.heartseekerActivation1061(JSON.parse(JSON.stringify(game)),hero),null);
 const stale=structuredClone(game);delete stale.statusActivation33627.heartseekerUsed1061;
 S.preserveHeartseeker1061(game,stale);
 assert.equal(S.heartseekerActivation1061(stale,hero),null);
 S.heroEnd(game,hero,{token:'first-activation'});assert.equal(plan(),null);
 S.heroStart(game,hero,{token:'same-round-extra'});
 assert.equal(game.round,2);assert.equal(plan()?.activation,'same-round-extra');
 game.hero.x=1;assert.equal(W.heroMoved(game,hero,'0,0',{forced:true}),true);
 assert.equal(plan()?.activation,'same-round-extra');
 game.hero.x=0;assert.equal(W.heroMoved(game,hero,'1,0'),true);assert.equal(plan(),null);
});
