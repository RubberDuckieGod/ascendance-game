'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const A=require('../public/enemy-hero-attack-v1074.js');
const H=require('../public/hero-reference-33628.js');
const S=require('../public/status-rules-33627.js');
const W=require('../public/enemy-world-v1074.js');
const piece={id:'totem',kind:'TribalTotem',key:'0,0',hp:5,armor:0,hostile:true,destructible:true};
function fixture(hero='Aldric'){
 const g={round:2,phase:'Hero Phase',activeHero:hero,partyHeroes:[hero],hero:{x:0,y:0},hp:12,maxHp:12,actions:3,conditions:[],levels:{},equipped:{},heroRuntimeStates:{},tiles:{'0,0':{id:'L001',name:'Clearing',terrain:'Forest',enemies:[],edges:{}}},campaign:{currentQuest:'Q003',day:1}};
 for(const h of Object.keys(H.table)){
  const base=H.get(h,1);g.levels[h]=1;g.equipped[h]={Weapon:null,Offhand:null,Armor:null,Shield:null,Accessory:[]};
  if(h==='Aldric')continue;
  const b={x:0,y:0,hp:base.health,maxHp:base.health,actions:3,conditions:[]};
  if(h==='Lyra')g.lyra=b;else if(h==='Seraphine')g.seraphine=b;else g.heroRuntimeStates[h]=b;
 }
 return g;
}
function b(g,h){return S.body(g,h)}

test('EQ096 Arcane Thread adds Armor for a live Arcane mark without treating map labels as marks',()=>{
 const hero='Vaelis',g=fixture(hero),ordinary=g.tiles['0,0'];
 const ritual={...ordinary,id:'L024',name:'Ritual Circle',traits:['Outdoor','Ritual Site'],keywords:['Arcane','Corrupted']};
 const portal={...ordinary,id:'L049',name:'Ancient Portal',traits:['Outdoor','Ancient Structure'],keywords:['Portal','Arcane']};
 g.tiles['1,0']=ritual;
 g.tiles['2,0']=portal;
 g.equipped[hero].Armor='EQ096';
 const printedArmor=H.get(hero,1).armor+2;
 const options={missingHeroArmor:()=>printedArmor};
 const armor=(game=g)=>W.normalHero(game,hero,options).armor;
 assert.equal(armor(),printedArmor);
 b(g,hero).x=1;
 assert.equal(armor(),printedArmor);
 b(g,hero).x=2;
 assert.equal(armor(),printedArmor);
 portal.traits.push('Arcane');
 assert.equal(armor(),printedArmor);
 portal.arcaneWard32527={triggers:0};
 assert.equal(armor(),printedArmor);
 portal.arcaneUntilRound=g.round;
 assert.equal(armor(),printedArmor+1);
 assert.equal(armor(structuredClone(g)),printedArmor+1);
 assert.equal(W.normalHero(g,hero,{heroStats:()=>({armor:printedArmor+1})}).armor,printedArmor+1);
 g.equipped[hero].Armor=null;
 assert.equal(W.runedBattlerobesArmor(g,hero),0);
 g.equipped[hero].Armor='EQ096';
 portal.revealed=false;
 assert.equal(armor(),printedArmor);
 portal.revealed=true;
 g.round++;
 assert.equal(armor(),printedArmor);
 b(g,hero).x=0;
 ordinary.tempArcane33612UntilRound=g.round+1;
 assert.equal(armor(),printedArmor+1);
 g.round++;
 assert.equal(armor(),printedArmor+1);
 g.round++;
 assert.equal(armor(),printedArmor);
});

test('EQ107 Vanguard is charged by a qualifying arrival and spent on the first Attack there',()=>{
 const g=fixture(),hero='Aldric';
 g.equipped[hero].Accessory=['EQ107'];
 g.tiles['0,0'].edges={E:true};
 g.tiles['1,0']={...g.tiles['0,0'],id:'L007',edges:{W:true,E:true},enemies:[{id:'E001',hp:8,conditions:[]}]};
 g.tiles['2,0']={...g.tiles['0,0'],id:'L006',edges:{W:true},enemies:[]};
 const enter=(x,options={vanguardMove:true})=>{
  const from=W.key(g.hero);g.hero.x=x;
  assert.equal(W.heroMoved(g,hero,from,options),true);
 };
 const attack=(targetKey='1,0')=>A.resolve(g,hero,{...piece,key:targetKey}).breakdown.weapon;
 const preview=()=>A.preview(g,hero,{...piece,key:'1,0'}).breakdown.weapon;
 assert.equal(preview(),0);
 enter(1,{forced:true,vanguardMove:true});
 assert.equal(preview(),0);
 enter(0);enter(1);
 assert.equal(preview(),2);assert.equal(preview(),2);
 // The printed opportunity follows the Location, with no Round timeout.
 g.round++;
 assert.equal(preview(),2);
 assert.equal(attack(),2);assert.equal(attack(),0);
 enter(0);enter(1);assert.equal(attack(),2);
 enter(0);enter(1);enter(2,{forced:true});
 assert.equal(attack('2,0'),0);
 enter(1,{vanguardMove:false});
 assert.equal(preview(),0);
 enter(2);assert.equal(attack('2,0'),0);
});

test('Stormcleaver spends Chain Lightning on a different local Enemy once per active turn',()=>{
 const g=fixture(),hero='Aldric',location=g.tiles['0,0'];
 g.equipped[hero].Weapon='EQ018';
 const enemy=(id,uid)=>({...W.C.get(id),enemyId:id,enemyUid1074:uid,hp:12,conditions:[]});
 const primary=enemy('E001','primary'),secondary=enemy('E002','secondary'),hidden=enemy('E004','hidden');
 hidden.conditions.push('Hidden');
 location.enemies=[primary,secondary,hidden];
 g.tiles['1,0']={...location,enemies:[enemy('E001','neighbor')]};
 const attack={attackerId:hero,attackerKind:'hero',isAttack:true,damageType:'Slashing',eventId:'first-swing'};
 assert.deepEqual(W.arcLightningTargets(g,'0,0',primary,attack,0),[]);
 assert.deepEqual(W.arcLightningTargets(g,'0,0',primary,attack,4).map(unit=>unit.enemyUid1074),['secondary']);
 assert.match(W.resolveArcLightning(g,'0,0',primary,attack,4,'neighbor').error,/different living Enemy/);
 const first=W.resolveArcLightning(g,'0,0',primary,attack,4,'secondary');
 assert.deepEqual({damage:first.damage,before:first.hpBefore,after:first.hpAfter},{damage:1,before:12,after:11});
 assert.equal(primary.hp,12);
 assert.equal(hidden.hp,12);
 assert.equal(g.tiles['1,0'].enemies[0].hp,12);
 const loaded=JSON.parse(JSON.stringify(g)),savedPrimary=loaded.tiles['0,0'].enemies[0];
 assert.equal(W.resolveArcLightning(loaded,'0,0',savedPrimary,{...attack,eventId:'second-swing'},3),null);
 loaded.roomAuthority3300={turnHero:hero,startSeqByHero:{[hero]:2}};
 assert.equal(W.resolveArcLightning(loaded,'0,0',savedPrimary,{...attack,eventId:'another-turn'},4).hpAfter,10);
 assert.equal(loaded.round,g.round);
 const old=JSON.parse(JSON.stringify(g));
 delete old.enemyRules1074.receipts.stormcleaverChain1061;
 old.equipmentLoot33612={'eq018chain:round':old.round};
 assert.deepEqual(W.arcLightningTargets(old,'0,0',old.tiles['0,0'].enemies[0],attack,4),[]);
 old.roomAuthority3300={turnHero:hero,startSeqByHero:{[hero]:2}};
 assert.equal(W.arcLightningTargets(old,'0,0',old.tiles['0,0'].enemies[0],attack,4).length,1);
});

test('EQ133 Single Combat waits for the only Enemy in the wearer’s own Location and resets next Round',()=>{
 const hero='Lucien',g=fixture(hero),local=g.tiles['0,0'];
 g.equipped[hero]=require('../public/quest-transition-rules-33626.js').starting(hero).equipment;
 const opponent={hp:20,enemyUid1074:'local-opponent'},other={hp:20,enemyUid1074:'other-opponent'},remote={hp:20,enemyUid1074:'remote-opponent'};
 local.enemies.push(opponent,other);
 g.tiles['1,0']={id:'L004',enemies:[remote],edges:{W:true}};
 const weaponBonus=(game,enemy)=>A.resolve(game,hero,piece,{enemy}).breakdown.weapon;
 assert.equal(weaponBonus(g,opponent),0,'two living Enemies prevent Single Combat');
 other.hp=0;
 assert.equal(weaponBonus(g,remote),0,'a remote target must preserve Single Combat');
 assert.equal(weaponBonus(g,opponent),1);
 const loaded=JSON.parse(JSON.stringify(g)),restored=loaded.tiles['0,0'].enemies[0];
 assert.equal(weaponBonus(loaded,restored),0);
 loaded.round++;
 assert.equal(weaponBonus(loaded,restored),1);
});

test('EQ134 Opening Cut requires an Enemy with no other on-board Hero at its Location',()=>{
 const hero='Lucien',g=fixture(hero),local=g.tiles['0,0'];
 g.equipped[hero].Weapon='EQ134';g.partyHeroes.push('Lyra');
 const first={hp:20,enemyUid1074:'guarded-opponent'},second={hp:20,enemyUid1074:'other-opponent'};
 local.enemies.push(first,second);
 const weaponBonus=(game,enemy)=>A.resolve(game,hero,piece,{enemy}).breakdown.weapon;
 assert.equal(weaponBonus(g,first),0,'an allied Hero shares the target Location');
 g.lyra.x=1;
 assert.equal(weaponBonus(g,first),1,'the other Enemy does not prevent Opening Cut');
 const loaded=JSON.parse(JSON.stringify(g));
 assert.equal(weaponBonus(loaded,loaded.tiles['0,0'].enemies[1]),0);
 loaded.round++;
 assert.equal(weaponBonus(loaded,loaded.tiles['0,0'].enemies[1]),1);
});

test('EQ143 Tempo requires a voluntary Move and melee Attack this turn and cannot rearm in the same Round',()=>{
 const hero='Lucien',g=fixture(hero),unit=b(g,hero);
 g.equipped[hero].Accessory=['EQ143'];
 g.heroAbilityRuntime3362={counters:{['turn:'+hero]:1}};
 g.tiles['1,0']={id:'L004',enemies:[],edges:{W:true}};
 g.tiles['0,0'].edges.E=true;
 const attack=()=>A.resolve(g,hero,piece).breakdown.weapon;
 const move=(x,forced=false)=>{const from=W.key(S.position(g,hero));unit.x=x;W.heroMoved(g,hero,from,{forced});};
 assert.equal(attack(),0);
 move(1,true);assert.equal(attack(),0);
 move(0);
 g.heroAbilityRuntime3362.counters['turn:'+hero]++;
 assert.equal(attack(),0,'an Extra Turn cannot spend the previous turn’s receipt');
 move(1);
 g.equipped[hero].Weapon='EQ045';assert.equal(attack(),0,'a ranged Attack preserves Tempo');
 g.equipped[hero].Weapon=null;assert.equal(attack(),1);
 move(0);assert.equal(attack(),0,'another Move does not refresh an already spent Round');
 g.round++;assert.equal(attack(),0,'a new Round still requires a Move');
 move(1);assert.equal(attack(),1);
});

test('EQ136 waits for the first damaging Hero card with printed Range, independently of EQ139',()=>{
 const hero='Malachar',g=fixture(hero);
 g.equipped[hero]=require('../public/quest-transition-rules-33626.js').starting(hero).equipment;
 const local={id:'H011-008',category:'Attack',range:'Your Location',traits:'Arcane; Fire; Spell; Evocation'};
 const ranged={id:'H011-002',category:'Attack',range:'Within 3 Connections',traits:'Arcane; Lightning; Spell; Evocation'};
 const support={id:'H011-016',category:'Support',range:'Within 3 Connections',traits:'Arcane; Lightning; Spell',
  rules:"Choose one Enemy within 3 connections. Malachar's next Attack against that Enemy this turn gains +3 Attack."};
 assert.deepEqual(W.starterSpellBonuses(g,hero,support),[]);
 assert.deepEqual(W.starterSpellBonuses(g,hero,local),['EQ139']);
 W.recordStarterAttackBonuses(g,hero,['EQ139'],'flame-wave');
 const saved=JSON.parse(JSON.stringify(g));
 assert.deepEqual(W.starterSpellBonuses(saved,hero,local),[]);
 assert.deepEqual(W.starterSpellBonuses(saved,hero,ranged),['EQ136']);
 W.recordStarterAttackBonuses(saved,hero,['EQ136'],'lightning-lance');
 assert.deepEqual(W.starterSpellBonuses(saved,hero,ranged),[]);
 saved.round++;
 assert.deepEqual(W.starterSpellBonuses(saved,hero,ranged),['EQ136','EQ139']);
});

test('EQ139 requires the Arcane trait and respects a legacy already-spent Round',()=>{
 const hero='Mordren',g=fixture(hero);
 g.equipped[hero]=require('../public/quest-transition-rules-33626.js').starting(hero).equipment;
 const equippedArcane={id:'H014-001',category:'Attack',range:'Within 2 Connections',traits:'Arcane; Shadow; Spell'};
 assert.deepEqual(W.starterSpellBonuses(g,hero,{...equippedArcane,traits:'Nature; Spell'}),[]);
 assert.deepEqual(W.starterSpellBonuses(g,hero,equippedArcane),['EQ139']);
 b(g,hero).equipmentLoot33612={'eq139:round':g.round};
 assert.deepEqual(W.starterSpellBonuses(g,hero,equippedArcane),[]);
 g.round++;
 assert.deepEqual(W.starterSpellBonuses(g,hero,equippedArcane),['EQ139']);
});

test('Prepared Bolt is spent by an actual Armor-zero Attack and remembers each Encounter across save and reload',()=>{
 const g=fixture('Lyra'),hero='Lyra',tile=g.tiles['0,0'];
 g.equipped[hero].Weapon='EQ128';
 const enemy=(id,encounterToken)=>({...W.C.get(id),enemyId:id,enemyUid1074:id+encounterToken,encounterToken,conditions:[]});
 const first=enemy('E002','encounter-a'),armored=enemy('E003','encounter-a'),elsewhere=enemy('E003','encounter-b');
 tile.enemies.push(first,armored,elsewhere);
 const attack={attackerId:hero,attackerKind:'hero',isAttack:true,eventId:'armor-zero'};
 assert.equal(W.encounterPiercingPlan(g,hero,first,attack).armor,0);
 assert.equal(W.damageEnemy(g,first,0,attack).damage,0);
 const loaded=JSON.parse(JSON.stringify(g));
 const original=W.find(loaded,armored.enemyUid1074).en,other=W.find(loaded,elsewhere.enemyUid1074).en;
 assert.equal(W.encounterPiercingPlan(loaded,hero,original,attack),null);
 const reset=W.encounterPiercingPlan(loaded,hero,other,attack);
 assert.equal(reset.armor,2);
 assert.equal(W.encounterPiercingMath(reset,1,{armor:2,withoutBonus:0,minimum:1}).ignored,1);
 W.damageEnemy(loaded,other,1,{...attack,eventId:'different-encounter'});
 assert.equal(W.encounterPiercingPlan(loaded,hero,original,attack),null);
 assert.equal(Object.keys(W.state(loaded).receipts.encounterPiercing1061[hero].EQ128).length,2);
});

test('Prepared Bolt ignores hostile Object Armor, while Crushing Weight waits for an Enemy with effective Armor 2',()=>{
 const g=fixture('Lyra'),hero='Lyra';
 g.activeEncounter320={id:'EN001',token:'object-encounter'};
 g.equipped[hero].Weapon='EQ128';
 const target={...W.C.get('E001'),enemyId:'E001',enemyUid1074:'armored-raider',hp:6,conditions:[],encounterToken:'object-encounter'};
 g.tiles['0,0'].enemies=[target];
 const obstacle={id:'hostile-totem',key:'0,0',kind:'Tribal Totem',armor:2,hp:5,hostile:true,destructible:true};
 W.state(g).pieces.push(obstacle);
 const attack={attackerId:hero,attackerKind:'hero',isAttack:true};
 const struck=W.interact(g,hero,{kind:'attackPiece',id:obstacle.id},{attackValue:()=>4,commandId:'prepared-object'});
 assert.equal(struck.damage,3);assert.equal(obstacle.hp,2);
 assert.equal(W.encounterPiercingPlan(g,hero,target,attack),null);
 g.equipped[hero].Weapon='EQ131';
 assert.equal(W.encounterPiercingPlan(g,hero,obstacle,attack,{object:true}),null);
 assert.equal(W.encounterPiercingPlan(g,hero,target,attack),null);
 target.conditions.push('Guarded');
 const crushing=W.encounterPiercingPlan(g,hero,target,attack);
 assert.equal(crushing.armor,2);
 assert.equal(W.encounterPiercingMath(crushing,2,{armor:1,withoutBonus:2,minimum:1}).ignored,0,'another ignore is not added to the same Armor');
 b(g,hero).conditions.push('Disarmed');
 assert.equal(W.encounterPiercingPlan(g,hero,target,attack),null);
});

test('portable equipment values exactly match the final deployed EQ3280 catalog, including all 144 rows',()=>{
 const src=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
 const start=src.indexOf('const EQ3280=')+'const EQ3280='.length;
 const line=src.slice(start,src.indexOf(';\n',start));
 const rows=JSON.parse(line),expected=Object.fromEntries(rows.map(r=>[r.id,{attack:r.attack||0,weapon:r.type==='Weapon',range:r.range||''}]));
 assert.deepEqual(A.equipment,expected);
 assert.equal(Object.keys(A.equipment).length,144);
});
test('all 16 Heroes use the authoritative level-specific permanent Attack and retain explicit user balance overrides',()=>{
 const expected={Aldric:1,Lyra:4,Elara:2,Vaelis:2,Rowan:3,Seraphine:3,Thorne:2,Cassian:2,Kael:2,Mira:2,Malachar:2,Garruk:2,Veyra:2,Mordren:2,Lucien:3,Asha:2};
 for(const [h,value] of Object.entries(expected)){const g=fixture(h);assert.equal(A.attackValue(g,h,piece),value,h);g.levels[h]=2;assert.equal(A.attackValue(g,h,piece),['Aldric','Vaelis','Malachar'].includes(h)?value+1:value,h+' L2')}
});
test('read-only preview does not consume next-Attack bonuses or reveal a Hidden Hero',()=>{
 const g=fixture('Lyra');g.lyra.conditions=['Hidden','Empowered','Blessed'];g.lyra.nextAttackBonus=2;
 const before=JSON.stringify(g),first=A.attackValue(g,'Lyra',piece),second=A.attackValue(g,'Lyra',piece);
 assert.equal(first,9);assert.equal(second,9);assert.equal(JSON.stringify(g),before);
});
test('resolution consumes next-Attack bonuses once and reveals even against an Object',()=>{
 const g=fixture('Lyra');g.lyra.conditions=['Hidden','Stealth','Empowered','Blessed'];g.lyra.stealth=true;g.lyra.nextAttackBonus=2;
 assert.equal(A.resolve(g,'Lyra',piece).attackValue,9);
 assert.equal(S.isConcealed(g.lyra),false);assert.equal(S.has(g.lyra,'Empowered'),false);assert.equal(g.lyra.nextAttackBonus,0);
 assert.equal(A.resolve(g,'Lyra',piece).attackValue,4);
});
test('weapon, offhand and Disarmed use the same equipment-stat inclusion rules',()=>{
 const g=fixture('Lyra');g.equipped.Lyra.Weapon='EQ037';g.equipped.Lyra.Offhand='EQ037';
 assert.equal(A.attackValue(g,'Lyra',piece),6);
 g.lyra.conditions=['Disarmed'];assert.equal(A.attackValue(g,'Lyra',piece),4);
});
test('EQ126 only uses this Hero’s voluntary Move, across another activation in the same Round',()=>{
 const g=fixture('Lyra');g.partyHeroes.push('Aldric');g.equipped.Lyra.Weapon='EQ126';
 g.tiles['1,0']={id:'L007',name:'Campsite',edges:{W:1},revealed:true,enemies:[]};
 g.tiles['0,0'].edges={E:1};
 assert.equal(A.resolve(g,'Lyra',piece).breakdown.weapon,0);
 assert.ok(W.moveUnit(g,{type:'moveHero',targetId:'Aldric',toKey:'1,0'}));
 assert.ok(W.moveUnit(g,{type:'moveHero',targetId:'Lyra',toKey:'1,0',forced:true}));
 assert.equal(A.resolve(g,'Lyra',piece).breakdown.weapon,0);
 assert.ok(W.moveUnit(g,{type:'moveHero',targetId:'Lyra',toKey:'0,0'}));
 S.heroStart(g,'Lyra',{token:'same-round-extra-activation'});
 assert.equal(g.lyra.statusActivation33627.voluntaryMove1061,false);
 assert.equal(A.preview(g,'Lyra',piece).breakdown.weapon,1);
 assert.equal(A.preview(g,'Lyra',piece).breakdown.weapon,1);
 g.lyra.conditions=['Disarmed'];
 assert.equal(A.resolve(g,'Lyra',piece).breakdown.weapon,0);
 g.lyra.conditions=[];
 assert.equal(A.resolve(g,'Lyra',piece).breakdown.weapon,1);
 const saved=JSON.parse(JSON.stringify(g));
 assert.equal(A.resolve(saved,'Lyra',piece).breakdown.weapon,0);
 saved.round++;
 assert.equal(A.resolve(saved,'Lyra',piece).breakdown.weapon,0);
 assert.ok(W.moveUnit(saved,{type:'moveHero',targetId:'Lyra',toKey:'1,0'}));
 assert.equal(A.resolve(saved,'Lyra',piece).breakdown.weapon,1);
 assert.equal(A.resolve(saved,'Lyra',piece).breakdown.weapon,0);
 assert.equal(W.roundAttackBonusDamage(1,{minimum:1,withoutBonus:0}),0);
 assert.equal(W.roundAttackBonusDamage(1,{minimum:1,withoutBonus:0},1),1);
 assert.equal(W.roundAttackBonusDamage(1,{minimum:1,withoutBonus:5}),null);
});
test('EQ123 Hex Focus uses a Harmful target once in the Round, without changing other Attack values',()=>{
 const h='Mordren',g=fixture(h);
 g.equipped[h].Weapon='EQ123';
 const enemy={hp:8,conditions:['Ward','Guarded']};
 assert.equal(A.basicDamageType(g,h),'Shadow');
 assert.equal(A.resolve(g,h,piece,{enemy}).breakdown.weapon,0);
 enemy.conditions.push({name:'Rooted'});
 assert.equal(A.resolve(g,h,piece).breakdown.weapon,0);
 assert.equal(W.hexFocusRound(g,h,enemy,{attackerKind:'hero',isAttack:false}),null);
 assert.equal(W.hexFocusRound(g,h,enemy,{attackerKind:'hero',isAttack:true,equipmentRider1061:true}),null);
 b(g,h).conditions=['Disarmed'];
 assert.equal(A.basicDamageType(g,h),'Physical');
 assert.equal(A.resolve(g,h,piece,{enemy}).breakdown.weapon,0);
 b(g,h).conditions=[];
 assert.equal(A.resolve(g,h,piece,{enemy}).breakdown.weapon,1);
 const saved=JSON.parse(JSON.stringify(g));
 S.heroStart(saved,h,{token:'same-round-hex-extra-turn'});
 assert.equal(A.resolve(saved,h,piece,{enemy}).breakdown.weapon,0);
 saved.round++;
 assert.equal(A.resolve(saved,h,piece,{enemy}).breakdown.weapon,1);
 assert.equal(A.resolve(saved,h,piece,{enemy}).breakdown.weapon,0);
});
test('EQ111 Brace follows the activating Enemy across a saved Round into the next Attack',()=>{
 const g=fixture('Aldric'),tile=g.tiles['0,0'];
 g.equipped.Aldric.Weapon='EQ111';
 g.campaign.instanceId32537='militia-spear-direct-trial';
 g.phase='World Phase';
 tile.edges={E:1};
 const row=W.C.get('E001'),raider={...row,enemyId:'E001',enemyUid1074:'militia-brace-raider',
  hp:row.hp,maxHp:row.hp,conditions:[],enemyState1074:{}};
 const other={...raider,enemyUid1074:'different-raider',enemyState1074:{}};
 g.tiles['1,0']={id:'L007',name:'Abandoned Campsite',terrain:'Forest',edges:{W:1},
  enemies:[raider,other],visited:true,revealed:true};
 W.activationStart(g,raider);
 assert.ok(W.moveUnit(g,{type:'moveEnemy',targetUid:raider.enemyUid1074,fromKey:'1,0',toKey:'0,0'}));
 W.activationEnd(g,raider);
 assert.equal(W.find(g,raider).key,'0,0');
 g.round++;g.phase='Hero Phase';
 const loaded=JSON.parse(JSON.stringify(g));
 const target=W.find(loaded,'militia-brace-raider').en;
 assert.equal(A.resolve(loaded,'Aldric',{key:'1,0'},{enemy:W.find(loaded,'different-raider').en}).breakdown.weapon,0);
 assert.equal(A.resolve(loaded,'Aldric',piece,{enemy:target}).breakdown.weapon,1);
 assert.equal(A.resolve(loaded,'Aldric',piece,{enemy:target}).breakdown.weapon,0);
});

test('EQ111 ignores forced entry outside the Enemy activation and recovers an identifiable legacy saved target',()=>{
 const g=fixture('Aldric'),tile=g.tiles['0,0'];
 g.equipped.Aldric.Weapon='EQ111';
 g.campaign.instanceId32537='militia-spear-legacy';
 tile.edges={E:1};
 const row=W.C.get('E001'),enemy={...row,enemyId:'E001',enemyUid1074:'legacy-brace-enemy',
  conditions:[],enemyState1074:{}};
 g.tiles['1,0']={id:'L007',edges:{W:1},enemies:[enemy]};
 assert.equal(W.moveUnit(g,{type:'moveEnemy',targetUid:enemy.enemyUid1074,toKey:'0,0',forced:true}),true);
 assert.equal(g[W.militiaSpearField],undefined);
 g.equipmentLoot33612={braceEnemy:structuredClone(enemy),braceRound:1};
 const saved=JSON.parse(JSON.stringify(g));
 W.preserveMilitiaSpearBrace(saved,saved);
 assert.deepEqual(saved[W.militiaSpearField].targetsByHero,{Aldric:[enemy.enemyUid1074]});
 assert.equal(saved.equipmentLoot33612.braceEnemy,undefined);
 assert.equal(W.takeMilitiaSpearBrace(saved,'Aldric',saved.tiles['0,0'].enemies[0]),1);
 assert.equal(W.takeMilitiaSpearBrace(saved,'Aldric',saved.tiles['0,0'].enemies[0]),0);
});

test('EQ111 Melee Reach extends to one open revealed connection and respects Disarmed',()=>{
 const g=fixture('Aldric'),start=g.tiles['0,0'];
 g.equipped.Aldric.Weapon='EQ111';
 start.edges={E:1};
 g.tiles['1,0']={edges:{W:1,E:1},enemies:[],revealed:true};
 g.tiles['2,0']={edges:{W:1},enemies:[],revealed:true};
 assert.equal(W.equipmentMeleeReachWeapon(g,'Aldric'),'EQ111');
 assert.equal(W.equipmentMeleeReachTarget(g,'Aldric','0,0'),true);
 assert.equal(W.equipmentMeleeReachTarget(g,'Aldric','1,0'),true);
 assert.equal(W.equipmentMeleeReachTarget(g,'Aldric','2,0'),false);
 start.edges.E={blocked:true};
 assert.equal(W.equipmentMeleeReachTarget(g,'Aldric','1,0'),false);
 start.edges.E=1;g.conditions=['Disarmed'];
 assert.equal(W.equipmentMeleeReachTarget(g,'Aldric','1,0'),false);
});

for(const weapon of ['EQ031','EQ035'])test(`${weapon} Long Reach follows up to two open revealed connections`,()=>{
 const game=fixture('Aldric'),origin=game.tiles['0,0'];
 Object.assign(origin,{revealed:true,edges:{E:1,S:1}});
 const tile=edges=>({edges,enemies:[],revealed:true});
 game.tiles['1,0']=tile({W:1,E:1,S:1});
 game.tiles['2,0']=tile({W:1,E:1});
 game.tiles['3,0']=tile({W:1});
 game.tiles['0,1']=tile({N:1,E:1});
 game.tiles['1,1']=tile({N:1,W:1});
 game.equipped.Aldric.Weapon=weapon;
 const can=(key,g=game)=>W.equipmentMeleeReachTarget(g,'Aldric',key);
 assert.equal(W.equipmentMeleeReachRange(game,'Aldric'),2);
 for(const key of ['0,0','1,0','2,0','1,1'])assert.equal(can(key),true,key);
 assert.equal(can('3,0'),false);
 for(const [key,patch] of [
  ['1,0',{revealed:false}],['1,0',{faceDown:true}],['2,0',{sealed:true}],['2,0',{gateLocked:true}],
  ['1,0',{edges:{W:1,E:{open:false}}}],['2,0',{edges:{W:{open:false}}}],
  ['1,0',{edges:{W:1,E:{blocked:true}}}],['2,0',{edges:{W:{fractured:true}}}],
  ['2,0',{edges:{E:1}}]
 ]){
  const g=structuredClone(game);
  Object.assign(g.tiles[key],patch);
  assert.equal(can('2,0',g),false,JSON.stringify(patch));
 }
 const blocked=structuredClone(game);
 blocked.blockedConnections={'1,0>2,0':true};
 assert.equal(can('2,0',blocked),false);
 game.tiles['1,0'].edges.S={open:false};
 assert.equal(can('1,1'),true,'Alternate open path');
 game.conditions=['Disarmed'];
 assert.equal(can('0,0'),false);
 assert.equal(W.equipmentMeleeReachRange(game,'Aldric'),0);
 game.conditions=[];
 for(const ordinary of ['EQ029','EQ030','EQ033','EQ111','EQ124']){
  game.equipped.Aldric.Weapon=ordinary;
  assert.equal(W.equipmentMeleeReachRange(game,'Aldric'),1);
  assert.equal(can('1,0'),true);
  assert.equal(can('2,0'),false);
 }
});

test('EQ035 Sweeping Arc deals fixed direct Damage to one distinct visible Enemy after a legal zero-damage Basic Attack',()=>{
 const g=fixture('Aldric');
 g.equipped.Aldric.Weapon='EQ035';
 g.tiles['0,0'].edges={E:1};
 const enemy=(id,uid,armor=1,conditions=[])=>({...W.C.get(id),enemyId:id,enemyUid1074:uid,hp:20,max:20,armor,conditions,enemyState1074:{}});
 const primary=enemy('E031','primary'),chosen=enemy('E001','chosen',50),hidden=enemy('E001','hidden',1,['Hidden']),
  other=enemy('E001','other'),offTile=enemy('E001','outside');
 g.tiles['0,0'].enemies=[offTile];
 g.tiles['0,0'].revealed=true;
 g.tiles['1,0']={edges:{W:1},revealed:true,enemies:[primary,chosen,hidden,other]};
 const attack={eventId:'one-basic',attackerId:'Aldric',attackerKind:'hero',weaponId:'EQ035',equipmentCard1061:'BASIC',
  isAttack:true,weaponAttack:true,equipmentBasic1061:'EQ035',melee:true,ranged:false,damageType:'Physical'};
 const select=target=>({copyId:'EQ035',targetId:target?W.arcLightningTargetId(g,target):null});
 assert.equal(W.damageEnemy(g,primary,8,attack).damage,0);
 assert.deepEqual(W.glaiveSweepingArcTargets1061(g,'1,0',primary),[chosen,other]);
 for(const badTarget of [primary,hidden,offTile])
  assert.ok(W.resolveGlaiveSweepingArc1061(g,'1,0',primary,attack,select(badTarget)).error);
 assert.equal(W.resolveGlaiveSweepingArc1061(g,'1,0',primary,attack,select(null)),null);
 assert.ok(W.resolveGlaiveSweepingArc1061(g,'1,0',primary,{...attack,grant:{byHero:'Aldric'}},select(chosen)).error);
 assert.ok(W.resolveGlaiveSweepingArc1061(g,'1,0',primary,{...attack,equipmentCard1061:'H001-003'},select(chosen)).error);
 assert.deepEqual(W.resolveGlaiveSweepingArc1061(g,'1,0',primary,attack,select(chosen)),
  {enemyId:'chosen',tileKey:'1,0',hpBefore:20,hpAfter:18,damage:2,defeated:false});
 assert.deepEqual([primary.hp,chosen.hp,hidden.hp,other.hp,offTile.hp],[20,18,20,20,20]);
});

test('EQ035 Sweeping Arc recognizes only the exact approved local Lyra Basic Attack cards in the paid-card route',()=>{
 const game=fixture('Lyra');game.equipped.Lyra.Weapon='EQ035';
 game.tiles['0,0'].edges={E:1};game.tiles['1,0']={edges:{W:1},revealed:true,enemies:[]};
 const hero='Lyra',cardUid='physical-card';
 const attack={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,weaponId:'EQ035',melee:true,ranged:false,
  equipmentCardUid1061:cardUid};
 for(const cardId of ['H002-001','H002-002','H002-003','H002-005','H002-016','H002-020']){
  const event={...attack,equipmentCard1061:cardId},proof={cardUid,cardId};
  assert.equal(W.glaiveSweepingArcCopy1061(game,'0,0',event,proof),'EQ035',cardId);
  assert.equal(W.glaiveSweepingArcCopy1061(game,'0,0',event),null);
  assert.equal(W.glaiveSweepingArcCopy1061(game,'1,0',event,proof),null,'card stays local even with Long Reach');
  assert.equal(W.glaiveSweepingArcCopy1061(game,'0,0',event,{...proof,cardUid:'replacement-card'}),null);
  assert.equal(W.glaiveSweepingArcCopy1061(game,'0,0',{...event,grant:{}},proof),null);
 }
 for(const cardId of ['H002-004','H002-006','H002-010','H010-001','H001-003'])
  assert.equal(W.glaiveSweepingArcCopy1061(game,'0,0',{...attack,equipmentCard1061:cardId},{cardUid,cardId}),null);
 game.lyra.conditions=['Disarmed'];
 assert.equal(W.glaiveSweepingArcCopy1061(game,'0,0',{...attack,equipmentCard1061:'H002-001'},{cardUid,cardId:'H002-001'}),null);
});

test('EQ035 Backstab quotes its printed pre-Attack Stealth bonus independently of concealment and Sweeping Arc',()=>{
 const Twin=require('../public/twinfang-flurry-1061.js');
 const game=fixture('Lyra'),hero='Lyra';
 game.equipped.Lyra.Weapon='EQ035';
 game.divineBlessing_Lyra=1;
 const enemy={...W.C.get('E001'),enemyId:'E001',enemyUid1074:'backstab-preview',armor:2,hp:20,conditions:['Exposed']};
 game.tiles['0,0'].enemies=[enemy];
 const target={key:'0,0',en:enemy};
 const base=A.preview(game,hero,{key:target.key}).attackValue;
 const attack={eventId:'glaive-backstab-preview',attackerId:hero,attackerKind:'hero',weaponAttack:true,isAttack:true,
  weaponId:'EQ035',melee:true,ranged:false,equipmentCard1061:'H002-002',equipmentCardUid1061:'actual-backstab'};
 for(const [name,bonus] of [['Hidden',0],['Stealth',2]]){
  const trial=structuredClone(game),unit=W.find(trial,'backstab-preview',false).en;
  trial.lyra.conditions=[name];trial.lyra.stealth=name==='Stealth';
  const quote=Twin.backstabPrimary(trial,hero,{...target,en:unit},attack);
  assert.equal(quote.attackValue,base+1+bonus);
  assert.equal(quote.damage,base+1+bonus-enemy.armor);
  assert.equal(trial.divineBlessing_Lyra,0);
 }
});

test('EQ070 applies the one Lightning rider to a chosen eligible Enemy and cannot arc again from that damage',()=>{
 const g=fixture('Aldric');
 g.equipped.Aldric.Weapon='EQ070';
 const row=W.C.get('E001');
 const unit=id=>({...row,enemyId:'E001',enemyUid1074:id,hp:10,maxHp:10,conditions:[],enemyState1074:{}});
 const primary=unit('primary'),second=unit('same-place'),other=unit('same-place-unselected'),distant=unit('distant');
 g.tiles['0,0'].enemies=[primary,second,other];
 g.tiles['1,0']={id:'L007',name:'Abandoned Campsite',terrain:'Forest',edges:{W:1},enemies:[distant]};
 const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,damageType:'Lightning'};
 const got=W.damageEnemy(g,primary,3,attack);
 assert.equal(got.damage,3);
 assert.deepEqual(W.arcLightningTargets(g,'0,0',primary,attack,got.damage),[second,other]);
 assert.ok(W.resolveArcLightning(g,'0,0',primary,attack,got.damage,distant.enemyUid1074).error);
 assert.ok(W.resolveArcLightning(g,'0,0',primary,attack,got.damage,primary.enemyUid1074).error);
 const arc=W.resolveArcLightning(g,'0,0',primary,attack,got.damage,second.enemyUid1074);
 assert.deepEqual([arc.hpBefore,arc.hpAfter,arc.damage,other.hp,distant.hp],[10,9,1,10,10]);
 assert.deepEqual(W.arcLightningTargets(g,'0,0',primary,attack,0),[]);
 assert.deepEqual(W.arcLightningTargets(g,'0,0',second,{...attack,arcLightningRider1061:true},1),[]);
 assert.deepEqual(W.arcLightningTargets(g,'0,0',primary,{...attack,damageType:'Arcane'},1),[]);
 g.conditions=['Disarmed'];
 assert.deepEqual(W.arcLightningTargets(g,'0,0',primary,attack,1),[]);
});

test('EQ116 Channel quotes the current Arcane Location and preserves a spent Round across reload',()=>{
 const hero='Vaelis',g=fixture(hero),tile=g.tiles['0,0'];
 g.equipped[hero].Weapon='EQ116';
 const card={id:'H004-001',uid:'channel-bolt-1',speed:'Action',category:'Attack'};
 const attack={attackerId:hero,isAttack:true,equipmentCard1061:card.id,eventId:'channel-bolt-hit'};
 assert.deepEqual(W.channelAttack(g,hero,card,attack),{round:2,cardUid:card.uid,bonus:1});
 assert.equal(W.channelAttack(g,hero,card,{...attack,equipmentCard1061:'BASIC'}),null);
 assert.equal(W.channelAttack(g,hero,{...card,speed:'Reaction'},attack),null);
 Object.assign(tile,{id:'L068',name:'Scholar’s Row',terrain:'Urban',traits:['Urban','Academic','Arcane']});
 assert.equal(W.channelAttack(g,hero,card,attack).bonus,1);
 tile.tempArcane33612UntilRound=g.round;
 const arcane=W.channelAttack(g,hero,card,attack);
 assert.equal(arcane.bonus,2);
 assert.equal(W.roundAttackBonusDamage(0,{minimum:0,withoutBonus:-1},0,arcane.bonus),1);
 assert.equal(W.roundAttackBonusDamage(1,{minimum:1,withoutBonus:-1},0,arcane.bonus),0);
 W.takeChannelAttack(g,hero,arcane,attack.eventId);
 const saved=JSON.parse(JSON.stringify(g));
 assert.equal(W.channelAttack(saved,hero,card,attack),null);
 saved.round++;
 saved.tiles['0,0'].traits=['Urban','Academic'];
 saved.tiles['0,0'].arcaneUntilRound=saved.round-1;
 assert.equal(W.channelAttack(saved,hero,card,attack).bonus,1);
 saved.tiles['0,0'].arcaneUntilRound=saved.round;
 assert.equal(W.channelAttack(saved,hero,card,attack).bonus,2);
 saved.equipmentAutoHit33613={roundUsed:{'Vaelis:EQ116:Channel':saved.round}};
 assert.equal(W.channelAttack(saved,hero,card,attack),null);
});

test('EQ121 Kindled Focus waits for positive Fire-card damage and stays with that cast’s eligible attacks',()=>{
 const g=fixture('Malachar');
 g.equipped.Malachar.Weapon='EQ121';
 const unit=(id,uid)=>({...W.C.get(id),enemyId:id,enemyUid1074:uid,hp:15,maxHp:15,conditions:[],enemyState1074:{}});
 const immune=unit('E061','immune'),first=unit('E001','first'),second=unit('E001','second');
 g.tiles['0,0'].enemies=[immune,first,second];
 const fire={attackerId:'Malachar',attackerKind:'hero',isAttack:true,damageType:'Fire'};
 const claim={cardUid:'physical-scorching-ray',castId:'scorching-ray-first-cast'};
 assert.equal(W.damageEnemy(g,immune,4,{...fire,kindledFocus1061:claim}).damage,0);
 assert.equal(W.kindledFocusReady(g,'Malachar'),true);
 assert.equal(W.damageEnemy(g,first,2,fire).damage,2);
 assert.equal(W.kindledFocusReady(g,'Malachar'),true);
 assert.equal(W.damageEnemy(g,first,3,{...fire,kindledFocus1061:claim}).damage,4);
 assert.equal(W.damageEnemy(g,second,3,{...fire,kindledFocus1061:claim}).damage,4);
 assert.equal(W.kindledFocusReady(g,'Malachar'),false);
 const saved=JSON.parse(JSON.stringify(g)),again={...claim,castId:'separate-recovered-cast'};
 assert.equal(W.damageEnemy(saved,W.find(saved,'second').en,3,{...fire,kindledFocus1061:again}).damage,3);
 saved.round++;
 assert.equal(W.kindledFocusReady(saved,'Malachar'),true);
 assert.equal(W.damageEnemy(saved,W.find(saved,'second').en,3,{...fire,kindledFocus1061:again}).damage,4);
});

test('EQ122 Static Focus needs a Lightning card and resets at the next Round after a saved result',()=>{
 const g=fixture('Aldric');
 g.equipped.Aldric.Weapon='EQ122';
 const primary={...W.C.get('E001'),enemyId:'E001',enemyUid1074:'static-primary',hp:10,conditions:[],enemyState1074:{}};
 const secondary={...primary,enemyUid1074:'static-neighbor',conditions:[],enemyState1074:{}};
 g.tiles['0,0'].enemies=[primary];
 const lightning={attackerId:'Aldric',attackerKind:'hero',isAttack:true,damageType:'Lightning'};
 const card={...lightning,arcLightningCardUid1061:'static-lightning-card'};
 assert.equal(W.resolveArcLightning(g,'0,0',primary,card,2),null);
 assert.equal(W.staticFocusUsed(g,'Aldric'),false);
 g.tiles['0,0'].enemies.push(secondary);
 assert.equal(W.resolveArcLightning(g,'0,0',primary,lightning,2),null);
 assert.equal(W.resolveArcLightning(g,'0,0',primary,card,0),null);
 assert.equal(W.resolveArcLightning(g,'0,0',primary,card,2).hpAfter,9);
 const saved=JSON.parse(JSON.stringify(g)),[attacker,nearby]=saved.tiles['0,0'].enemies;
 assert.equal(W.staticFocusUsed(saved,'Aldric'),true);
 assert.equal(W.resolveArcLightning(saved,'0,0',attacker,card,2),null);
 assert.equal(nearby.hp,9);
 saved.round++;
 assert.equal(W.resolveArcLightning(saved,'0,0',attacker,card,2).hpAfter,8);
});

test('EQ113 High Ground counts one Weapon Bonus from the equipped Longbow and the attacking Location',()=>{
 const g=fixture('Rowan');
 g.equipped.Rowan.Weapon='EQ113';
 const tile=g.tiles['0,0'];
 const locations=[
  {id:'L017',name:'Fallen Watchtower',traits:['Outdoor','Ruins']},
  {id:'L037',name:'Cliffside Trail',traits:['Outdoor','Cliffside']},
  {id:'L074',name:'Bell Tower Square',traits:['Urban','Plaza']},
  {id:'L176',name:'Sunken Bell Tower',traits:['Storm Coast','Bell Tower']},
 ];
 for(const location of locations){
  Object.assign(tile,location);
  assert.equal(A.preview(g,'Rowan',piece).breakdown.weapon,1,location.id);
  assert.equal(A.resolve(g,'Rowan',piece).breakdown.weapon,1,location.id);
 }
 for(const trait of ['Watchtower','Ridge','Cliff','Tower']){
  Object.assign(tile,{id:'fixture-exact-trait',name:'Test Location',traits:[trait]});
  assert.equal(A.preview(g,'Rowan',piece).breakdown.weapon,1,trait);
 }
 Object.assign(tile,{id:'fixture-exact-trait',name:'Test Location',traits:['Ridge','Tower']});
 assert.equal(A.preview(g,'Rowan',piece).breakdown.weapon,1);
 Object.assign(tile,{id:'L013',name:'Ancient Stone Bridge',traits:['Outdoor','Structure']});
 g.tiles['1,0']={...locations[0],enemies:[]};
 assert.equal(A.preview(g,'Rowan',{key:'1,0'}).breakdown.weapon,0);
 Object.assign(tile,{id:'fixture-display-only',name:'Watchtower',traits:['Outdoor']});
 assert.equal(A.preview(g,'Rowan',piece).breakdown.weapon,0);
 Object.assign(tile,locations[0]);
 g.heroRuntimeStates.Rowan.conditions=['Disarmed'];
 assert.equal(A.preview(g,'Rowan',piece).breakdown.weapon,0);
 g.heroRuntimeStates.Rowan.conditions=[];
 g.equipped.Rowan.Weapon='EQ003';
 assert.equal(A.preview(g,'Rowan',piece).breakdown.weapon,0);
});

test('Iron Dagger gives +2 on the first Attack of Quest Round 1 across Encounter changes and a JSON save',()=>{
 const g=fixture('Lyra');g.round=1;
 Object.assign(g.equipped.Lyra,{Weapon:'EQ037',Offhand:'EQ037'});
 const before=structuredClone(g);
 assert.equal(A.preview(g,'Lyra',piece).breakdown.weapon,2);
 assert.deepEqual(g,before);
 assert.equal(A.resolve(g,'Lyra',piece).breakdown.weapon,2);
 const saved=JSON.parse(JSON.stringify(g));
 saved.activeEncounter320={token:'same-round-new-fight'};
 assert.equal(A.resolve(saved,'Lyra',piece).breakdown.weapon,0);
 saved.campaign.questAttempt=2;
 assert.equal(A.resolve(saved,'Lyra',piece).breakdown.weapon,2);
 saved.round=2;
 assert.equal(A.resolve(saved,'Lyra',piece).breakdown.weapon,0);
});
test('Iron Dagger remembers a first Attack while Disarmed and works with a prior Round 1 save',()=>{
 const g=fixture('Lyra');g.round=1;g.equipped.Lyra.Weapon='EQ037';g.lyra.conditions=['Disarmed'];
 assert.equal(A.resolve(g,'Lyra',piece).breakdown.weapon,0);
 g.lyra.conditions=[];
 assert.equal(A.resolve(g,'Lyra',piece).breakdown.weapon,0);
 const older=fixture('Lyra');older.round=1;older.equipped.Lyra.Weapon='EQ037';older.lyra.quickDrawUsed=true;
 assert.equal(A.resolve(older,'Lyra',piece).breakdown.weapon,0);
 older.campaign.questAttempt=2;
 assert.equal(A.resolve(older,'Lyra',piece).breakdown.weapon,2);
});
test('Inspired legacy flags do not double-count the named Condition; shared harmful modifiers apply',()=>{
 const g=fixture('Aldric');g.equipped.Aldric.Weapon='EQ003';g.inspired=true;g.conditions=['Inspired','Weakened','Restrained','Berserk','Enraged'];
 assert.equal(A.attackValue(g,'Aldric',piece),5); // 1+2 equipment +1−1−1+2+1.
});
test('Focused cancels one existing penalty and Staggered is consumed by the committed Attack',()=>{
 const g=fixture('Aldric');g.conditions=['Weakened','Staggered','Focused'];
 assert.equal(A.attackValue(g,'Aldric',piece),0);
 A.resolve(g,'Aldric',piece);assert.equal(S.has(g,'Focused'),false);assert.equal(S.has(g,'Staggered'),false);assert.equal(S.has(g,'Weakened'),true);
});
test('Divine Blessing and Seraphine blessedAttack are consumed on one actual Attack',()=>{
 for(const hero of ['Aldric','Lyra','Seraphine']){const g=fixture(hero),base=H.get(hero,1).attack;if(hero==='Seraphine')g.seraphine.blessedAttack=2;else g['divineBlessing_'+hero]=2;
  assert.equal(A.resolve(g,hero,piece).attackValue,base+2);assert.equal(A.resolve(g,hero,piece).attackValue,base)}
});
test('next-Attack and phase buffs keep independent durations and do not multiply identical named Enemy penalties',()=>{
 const g=fixture('Rowan');g.heroRuntimeStates.Rowan.nextAttackBonus=2;g.heroRuntimeStates.Rowan.cassianAttackBuffUntilRound=3;
 g.enemyRules1074={effects:[{type:'buff',targetId:'Rowan',stat:'attack',amount:-1,stackingKey:'E050.SovereignsDecree',duration:'endNextHeroActivation'},{type:'buff',targetId:'Rowan',stat:'attack',amount:-1,stackingKey:'E050.SovereignsDecree',duration:'endNextHeroActivation'}]};
 assert.equal(A.resolve(g,'Rowan',piece).attackValue,5);assert.equal(A.resolve(g,'Rowan',piece).attackValue,3);
});
test('first-Attack weapon bonuses retain the existing equipment receipts through JSON saves',()=>{
 const g=fixture('Aldric');g.equipped.Aldric.Weapon='EQ001';
 assert.equal(A.resolve(g,'Aldric',piece).attackValue,3);const saved=JSON.parse(JSON.stringify(g));assert.equal(A.resolve(saved,'Aldric',piece).attackValue,2);
 saved.activeEncounter320={token:'new-encounter'};assert.equal(A.resolve(saved,'Aldric',piece).attackValue,3);
});
test('EQ118 Opening Cut spends only a qualifying turn’s first Attack across save and a same-Round extra turn',()=>{
 const g=fixture('Lyra');g.equipped.Lyra.Weapon='EQ118';g.lyra.conditions=['Hidden'];
 S.heroStart(g,'Lyra',{token:'nightglass-first'});
 S.remove(g.lyra,'Hidden');
 const saved=JSON.parse(JSON.stringify(g)),before=structuredClone(saved);
 assert.equal(A.preview(saved,'Lyra',piece).breakdown.weapon,3);
 assert.deepEqual(saved,before);
 assert.equal(A.resolve(saved,'Lyra',piece).breakdown.weapon,3);
 saved.lyra.conditions.push('Hidden');
 assert.equal(S.heroStart(saved,'Lyra',{token:'nightglass-first'}).duplicate,true);
 assert.equal(A.resolve(saved,'Lyra',piece).breakdown.weapon,0);
 assert.equal(S.isConcealed(saved.lyra),false);
 S.heroEnd(saved,'Lyra',{token:'nightglass-first'});
 saved.lyra.conditions.push('Hidden');
 S.heroStart(saved,'Lyra',{token:'nightglass-extra'});
 assert.equal(saved.round,g.round);
 assert.equal(A.resolve(saved,'Lyra',piece).breakdown.weapon,3);
});
test('EQ118 Opening Cut rejects an Attack when Hidden was gained after the turn started',()=>{
 const g=fixture('Lyra');g.equipped.Lyra.Weapon='EQ118';
 S.heroStart(g,'Lyra',{token:'nightglass-visible'});
 assert.equal(A.resolve(g,'Lyra',piece).breakdown.weapon,0);
 g.lyra.conditions.push('Hidden');
 assert.equal(A.resolve(g,'Lyra',piece).breakdown.weapon,0);
 g.lyra.conditions.push('Hidden');
 delete g.lyra.statusActivation33627;
 assert.equal(A.resolve(g,'Lyra',piece).breakdown.weapon,0,'old saves cannot infer start-of-turn Hidden from current state');
});
test('EQ118 Opening Cut does not count a reaction outside its Hero’s turn or grant a second swing after re-equipping',()=>{
 const g=fixture('Lyra');g.equipped.Lyra.Weapon='EQ118';g.lyra.conditions=['Hidden'];
 S.heroStart(g,'Lyra',{token:'nightglass-reaction'});
 g.roomAuthority3300={turnHero:'Aldric'};
 assert.equal(A.resolve(g,'Lyra',piece).breakdown.weapon,0);
 g.roomAuthority3300.turnHero='Lyra';
 g.equipped.Lyra.Weapon='EQ037';
 assert.equal(A.resolve(g,'Lyra',piece).breakdown.weapon,0);
 g.equipped.Lyra.Weapon='EQ118';
 assert.equal(A.resolve(g,'Lyra',piece).breakdown.weapon,0);
});
test('Garruk Bloodrage and Pain into Power use existing source receipts and do not repeat',()=>{
 const g=fixture('Garruk');g.levels.Garruk=3;g.heroRuntimeStates.Garruk.hp=6;g.heroAbilityRuntime3362={buffs:{'Garruk::Bloodrage':3}};
 assert.equal(A.resolve(g,'Garruk',piece).attackValue,6);assert.equal(A.resolve(g,'Garruk',piece).attackValue,2);
});
test('level 13+ pending and persistent buffs match their Basic Attack consumers',()=>{
 const g=fixture('Garruk');g.levels.Garruk=16;g.heroRuntimeStates.Garruk.hp=12;
 g.campaign.levelRuntime3360={quest:'Q003',hero:{Garruk:{buff:{titanUntilRound:2,bloodMomentum:2}}}};
 assert.equal(A.resolve(g,'Garruk',piece).attackValue,9);assert.equal(A.resolve(g,'Garruk',piece).attackValue,7);
 g.round=3;assert.equal(A.resolve(g,'Garruk',piece).attackValue,2);
});
test('Asha Totemic Presence is a once-per-round Attack bonus and does not move its Totem',()=>{
 const g=fixture('Aldric');g.partyHeroes.push('Asha');g.levels.Asha=2;g.asc329={totem:{'0,0':1}};
 assert.equal(A.resolve(g,'Aldric',piece).attackValue,2);assert.equal(A.resolve(g,'Aldric',piece).attackValue,1);
 assert.deepEqual(g.asc329.totem,{'0,0':1});
});
test('Banner of Unity first-Attack bonus is shared by solo/server state and survives replay',()=>{
 const g=fixture('Aldric');g.inventory={Aldric:[{id:'LT142',kind:'loot',qty:1}]};
 assert.equal(A.resolve(g,'Aldric',piece).attackValue,2);assert.equal(A.resolve(g,'Aldric',piece).attackValue,1);
});
test('Enemy-only target marks never increase damage against a hostile Object',()=>{
 const g=fixture('Garruk');g.heroRuntimeStates.Garruk.challengeTarget=piece;g.heroRuntimeStates.Garruk.challengeBonus=99;g.heroRuntimeStates.Garruk.conduitTarget=piece;g.heroRuntimeStates.Garruk.conduitBonus=99;
 assert.equal(A.attackValue(g,'Garruk',piece),2);
});
test('a validated Totem attack uses actual permanent stats, not client-supplied cached baseAttack',()=>{
 const g=fixture('Aldric');g.baseAttack=999;g.cachedAttack=999;g.equipped.Aldric.Weapon='EQ003';
 assert.equal(A.resolve(g,'Aldric',piece).attackValue,3);
});

test('Goblin Cleaver adds one to a damaging Hero Attack and respects the original damage defenses',()=>{
 const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,damageType:'Slashing'};
 for(const {id,conditions=[],equipped='EQ112',heroConditions=[],frame=attack,damage=2,expected} of [
  {id:'E001',expected:3},
  {id:'E001',conditions:['Protected'],expected:2},
  {id:'E001',conditions:['Barrier'],expected:0},
  {id:'E001',damage:0,expected:0},
  {id:'E001',equipped:null,expected:2},
  {id:'E001',heroConditions:['Disarmed'],expected:2},
  {id:'E001',frame:{...attack,isAttack:false},expected:2},
  {id:'E013',frame:{...attack,weaponAttack:false},expected:3},
  {id:'E015',expected:0},
  {id:'E020',expected:2},
 ]){
  const game=fixture();
  game.equipped.Aldric.Weapon=equipped;
  game.conditions=heroConditions;
  const enemy={workbookId:id,name:W.C.byId[id].name,hp:6,max:6,conditions};
  game.tiles['0,0'].enemies=[enemy];
  const result=W.damageEnemy(game,enemy,damage,frame);
  assert.equal(result.damage,expected);
  assert.equal(enemy.hp,6-expected);
 }
});

test('EQ140 Heat Sink reduces only the equipped Hero’s own damage once per saved Round',()=>{
 const hero='Malachar',game=fixture(hero);
 game.equipped[hero].Accessory=['EQ140'];
 assert.equal(S.heatSinkReduction1061(game,hero,2,'Veyra'),2);
 assert.equal(S.heatSinkReduction1061(game,hero,0,hero),0);
 assert.equal(S.heatSinkReduction1061(game,hero,2,hero),1);
 const loaded=JSON.parse(JSON.stringify(game));
 assert.equal(S.heatSinkReduction1061(loaded,hero,2,hero),2);
 loaded.round++;
 assert.equal(S.heatSinkReduction1061(loaded,hero,1,hero),0);
 loaded.round++;
 loaded.equipped[hero].Accessory=[];
 assert.equal(S.heatSinkReduction1061(loaded,hero,1,hero),1);
});

test('EQ016 Reckless Assault pays exactly one actual Health before adding two Damage to the selected Attack',()=>{
 const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,melee:true,recklessAssault1061:true};
 function setup({equipped='EQ016',conditions=[],hp=10,enemyConditions=[]}={}){
  const game=fixture();
  game.equipped.Aldric.Weapon=equipped;
  game.hp=hp;
  game.conditions=conditions;
  const enemy={workbookId:'E001',hp:12,max:12,conditions:enemyConditions};
  game.tiles['0,0'].enemies=[enemy];
  return {game,enemy};
 }
 for(const {settings,frame=attack,incoming=2,health=10,damage=2} of [
  {settings:{},health:9,damage:4},
  {settings:{},frame:{...attack,recklessAssault1061:undefined}},
  {settings:{conditions:['Disarmed']}},
  {settings:{equipped:null}},
  {settings:{hp:1},health:1},
  {settings:{conditions:['Protected']}},
  {settings:{},frame:{...attack,isAttack:false}},
  {settings:{},frame:{...attack,equipmentRider1061:true}},
  {settings:{enemyConditions:['Barrier']},health:9,damage:2},
 ]){
  const {game,enemy}=setup(settings);
  assert.equal(W.damageEnemy(game,enemy,incoming,frame).damage,damage);
  assert.equal(enemy.hp,12-damage);
  assert.equal(game.hp,health);
 }
 const {game,enemy}=setup();
 game.equipped.Aldric.Accessory=['EQ140'];
 assert.equal(W.damageEnemy(game,enemy,2,attack).damage,2);
 assert.equal(game.hp,10);
 assert.equal(W.damageEnemy(game,enemy,2,attack).damage,4);
 assert.equal(game.hp,9);
});

test('EQ030 Steel Spear names and optionally resolves each connected Enemy entry without paying for Aldric’s Brace card',async()=>{
 const g=fixture(),weaponCopy='steel-spear-crafted-copy',source='1,0',destination='0,0';
 g.phase='World Phase';
 g.actions=0;
 g.heroHand=[{id:'H001-010',uid:'held-brace-card'}];
 g.heroDiscard=[];
 g.equipped.Aldric.Weapon='EQ030';
 g.equippedInstances1061={Aldric:{Weapon:{id:'EQ030',instanceId:weaponCopy}}};
 g.tiles[destination].edges.E=1;
 const enemy=(uid,armor)=>({...W.C.get('E001'),name:uid,enemyId:'E001',enemyUid1074:uid,
  hp:16,max:16,armor,conditions:[],enemyState1074:{}});
 const first=enemy('First Raider',1),second=enemy('Second Raider',2),third=enemy('Third Raider',0);
 g.tiles[source]={id:'L007',name:'Camp',revealed:true,edges:{W:1},enemies:[first,second,third]};
 const choices=[],logs=[],answers=[false,true,true];
 const runtime={
  G:()=>g,W,window:null,boundObjectiveRoom:()=>false,equipmentPhaseId:()=>null,
  ascGameChoice:{async confirm(choice){choices.push(choice);return answers.shift()}},
  heroDisplayName:()=> 'Sir Aldric',crypto:{randomUUID:()=> 'local-steel-spear'},damageDepth:0,
  options:()=>({}),recordRiposteDragonfire1061(){},log(line){logs.push(line)},
 };
 runtime.window=runtime;
 const code=fs.readFileSync(path.resolve(__dirname,'../public/enemy-runtime-v1074.js'),'utf8');
 const start=code.indexOf('function confirmSteelSpearBrace1061('),end=code.indexOf('async function moveEnemy(',start);
 assert.ok(start>=0&&end>start);
 require('node:vm').runInNewContext(code.slice(start,end),runtime);
 const route=[source,destination],brace=en=>runtime.steelSpearBrace1061(en,route);
 const move=en=>W.moveUnit(g,{type:'moveEnemy',targetUid:en.enemyUid1074,fromKey:source,toKey:destination});
 await brace(first);
 assert.deepEqual(choices,[],'current origin is not an entry');
 assert.equal(move(first),true);
 assert.equal(W.steelSpearBraceEntry1061(g,'Aldric',first,[destination,destination]),null,'same tile is not an entry');
 g.tiles[source].edges.W={open:false};
 assert.equal(W.steelSpearBraceEntry1061(g,'Aldric',first,route),null,'both sides of the connection must remain open');
 g.tiles[source].edges.W=1;
 g.conditions=['Disarmed'];
 await brace(first);
 assert.deepEqual(choices,[]);
 g.conditions=['Hidden'];
 await brace(first);
 assert.deepEqual({...choices[0]},{title:'Steel Spear — Brace',message:'First Raider entered Clearing. Sir Aldric may make a free melee Attack.',
  acceptLabel:'Brace against First Raider',declineLabel:'Decline Brace',signal:undefined});
 assert.equal(first.hp,16,'decline leaves the Enemy alone');
 assert.equal(S.has(g,'Hidden'),true,'decline never reveals the wearer');

 assert.equal(move(second),true);
 assert.equal(W.steelSpearBraceEntry1061(g,'Aldric',second,route).copy,weaponCopy);
 const expected=Math.max(1,A.resolve(g,'Aldric',{key:destination},{primaryWeaponOnly:true}).attackValue-second.armor);
 await brace(second);
 assert.equal(second.hp,16-expected);
 assert.equal(S.has(g,'Hidden'),false,'a resolved Reaction Attack reveals its wearer');
 assert.equal(move(third),true);
 const expectedThird=A.resolve(g,'Aldric',{key:destination},{primaryWeaponOnly:true}).attackValue;
 await brace(third);
 assert.equal(third.hp,16-expectedThird,'same Round allows a later Enemy to trigger Brace too');
 assert.deepEqual(choices.map(c=>c.acceptLabel),['Brace against First Raider','Brace against Second Raider','Brace against Third Raider']);
 assert.deepEqual(logs,[`Steel Spear — Brace: Second Raider suffers ${expected} Damage.`,
  `Steel Spear — Brace: Third Raider suffers ${expectedThird} Damage.`]);
 assert.deepEqual(g.heroHand.map(c=>c.uid),['held-brace-card']);
 assert.deepEqual(g.heroDiscard,[]);
 assert.equal(g.actions,0);
});

test('EQ030 Steel Spear hosted modal answers a voluntary cancel as Decline Brace and aborts a stale owner prompt',async()=>{
 const fs=require('node:fs'),vm=require('node:vm');
 const source=fs.readFileSync(path.resolve(__dirname,'../public/enemy-runtime-v1074.js'),'utf8');
 const extract=(start,end)=>{
  const a=source.indexOf(start),b=source.indexOf(end,a);
  assert.ok(a>=0&&b>a);return source.slice(a,b);
 };
 const choices=[],responses=[];
 let release;
 const context={
  AbortController,mpRoom:'spear-room',choiceAnswers:new Map(),enemyChoicePickers:new Map(),
  Coordinated:{},Charge:{},unyieldingStandAbility1061:'H001.UnyieldingStand',
  phaseFreshTracksAbility1061:'L001.FreshTracks',quietRespiteAbility1061:'L003.QuietRespite',
  mpSend(type,payload){responses.push({type,...payload})},
  window:{ascGameChoice:{confirm(choice){choices.push(choice);return new Promise(resolve=>{release=resolve})}}},
 };
 vm.runInNewContext(extract('function confirmSteelSpearBrace1061(','async function steelSpearBrace1061(')+
  extract('async function answerRoomEnemyChoice1074(','function installRoom('),context);
 const offer=id=>context.answerRoomEnemyChoice1074({id,hero:'Aldric',ability:'EQ030.Brace',prompt:'An Enemy enters.',
  options:[{id:'brace',label:'Brace against Goblin Raider'},{id:'decline',label:'Decline Brace'}]},'spear-room');
 const declined=offer('named-choice');
 assert.equal(choices[0]?.title,'Steel Spear — Brace');
 assert.equal(choices[0]?.declineLabel,'Decline Brace');
 release(false);
 await declined;
 assert.deepEqual(responses,[{type:'ENEMY_CHOICE_RESPONSE1074',id:'named-choice',optionId:'decline'}]);
 const stale=offer('stale-choice');
 context.enemyChoicePickers.get('stale-choice').abort();
 release(true);
 await stale;
 assert.deepEqual(responses,[{type:'ENEMY_CHOICE_RESPONSE1074',id:'named-choice',optionId:'decline'}]);
});

test('EQ030 Steel Spear stages an actual forced move after entry and rejects stale or closed connections',()=>{
 const g=fixture(),origin='1,0',to='0,0';
 g.actions=0;g.equipped.Aldric.Weapon='EQ030';
 g.tiles[to].edges.E=1;
 const en={...W.C.get('E001'),enemyId:'E001',enemyUid1074:'spear-forced-target',hp:10,max:10,armor:0,conditions:[],enemyState1074:{}};
 g.tiles[origin]={id:'L007',name:'Camp',revealed:true,edges:{W:1},enemies:[en]};
 const entry={entryId:'legal-push',sourceHero:'Aldric',from:origin,to};
 assert.equal(W.stageSteelSpearForced1061(g,en,entry),null);
 assert.equal(W.equipmentMeleeReachTarget(g,'Aldric',origin),true);
 const closed=structuredClone(g);
 closed.tiles[origin].edges.W=false;
 assert.equal(W.equipmentMeleeReachTarget(closed,'Aldric',origin),false);
 assert.equal(W.moveUnit(closed,{type:'moveEnemy',targetUid:en.enemyUid1074,fromKey:origin,toKey:to,forced:true}),false);
 assert.equal(W.stageSteelSpearForced1061(closed,W.find(closed,en.enemyUid1074).en,entry),null);
 assert.equal(W.moveUnit(g,{type:'moveEnemy',targetUid:en.enemyUid1074,fromKey:origin,toKey:to,forced:true}),true);
 assert.ok(W.stageSteelSpearForced1061(g,en,entry));
 const pending=W.steelSpearForcedPending1061(g);
 assert.deepEqual([pending.wearer.hero,pending.wearer.copy,pending.from,pending.to],['Aldric','EQ030',origin,to]);
 const restored=structuredClone(g);
 assert.deepEqual(W.steelSpearForcedPending1061(restored),pending);
 restored.equipped.Aldric.Weapon='EQ029';
 assert.equal(W.steelSpearForcedPending1061(restored),null);
 const advanced=structuredClone(g);advanced.round++;
 assert.equal(W.steelSpearForcedPending1061(advanced),null);
 assert.match(W.resolveSteelSpearForced1061(g,'Aldric',{entryId:'different',accept:true}).error,/current Enemy entry/);
 assert.match(W.resolveSteelSpearForced1061(g,'Lyra',{entryId:entry.entryId,accept:true}).error,/wearer/);
 assert.equal(W.resolveSteelSpearForced1061(g,'Aldric',{entryId:entry.entryId,accept:false}).declined,true);
 assert.equal(en.hp,10);
 assert.equal(g.actions,0);
 assert.equal(W.steelSpearForcedPending1061(g),null);
});

test('EQ042 Shadowfang gives the equipped Basic Attack Shadow damage',()=>{
 const hero='Aldric',g=fixture(hero);
 g.equipped[hero].Weapon='EQ042';
 assert.equal(A.basicDamageType(g,hero),'Shadow');
 b(g,hero).conditions=['Disarmed'];
 assert.equal(A.basicDamageType(g,hero),'Physical');
 b(g,hero).conditions=[];
 g.equipped[hero].Offhand='EQ042';
 g.equipped[hero].Weapon='EQ002';
 assert.equal(A.basicDamageType(g,hero),'Physical');
});

function craneStanceBoard(){
 const hero='Kael',enemy={...structuredClone(W.C.get('E001')),enemyId:'E001',enemyUid1074:'local-crane-raider',
  hp:8,max:8,armor:0,conditions:[]};
 const state={round:4,phase:'Hero Phase',activeHero:hero,partyHeroes:[hero],inventory:{Kael:[]},
  heroRuntimeStates:{Kael:{x:0,y:0,hp:8,maxHp:8,actions:2,conditions:['Guarded'],connectedAttackThisTurn:true}},
  equipped:{Kael:{Weapon:null,Accessory:[]}},roomAuthority3300:{turnHero:hero},
  campaign:{currentQuest:'Q003'},tiles:{'0,0':{id:'L003',revealed:true,enemies:[enemy],edges:{}}}};
 return {state,enemy,hero,unit:state.heroRuntimeStates.Kael};
}

for(const attackDamage of [0,2])test(`H009-010 consumes the allowance on a local Attack dealing ${attackDamage} Damage`,()=>{
 const {state,enemy,hero,unit}=craneStanceBoard();
 const effect={attackerId:hero,attackerKind:'hero',damageType:'Physical',eventId:'local-crane-first'};
 const direct=W.damageEnemy(state,enemy,1,{...effect,isAttack:false});
 assert.equal(direct.damage,1);
 assert.equal(unit.connectedAttackThisTurn,true);
 const actual=W.damageEnemy(state,enemy,attackDamage,{...effect,isAttack:true,melee:true,ranged:false});
 assert.equal(actual.damage,attackDamage);
 assert.equal(unit.connectedAttackThisTurn,undefined);
 assert.equal(W.S.has(unit,'Guarded'),true);
});
