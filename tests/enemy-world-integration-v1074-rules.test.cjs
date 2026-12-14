'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js'),C=require('../public/enemy-catalog-v1074.js');
const crafting=require('../public/downtime-rules-33622.js');
function fixture(id,quest='Q024'){
 const r=C.get(id),enemy={...structuredClone(r),enemyId:id,hp:r.hp,max:r.hp,conditions:[],roomEnemyId3301:'source'};
 const g={round:1,phase:'Hero Phase',activeHero:'Aldric',partyHeroes:['Aldric','Lyra'],hero:{x:0,y:0},hp:40,maxHp:40,actions:3,conditions:[],lyra:{x:1,y:0,hp:40,maxHp:40,actions:3,conditions:[]},campaign:{currentQuest:quest,instanceId32537:'q024',genericQuest:{id:quest,counters:{wardHp:6,haleStrain:1},flags:{haleStrainRound:1}}},tiles:{'0,0':{id:'L087',name:'Veiled Sanctum',enemies:[enemy],edges:{E:true}},'1,0':{id:'L086',name:'Black Cathedral',enemies:[],edges:{W:true}}}};
 return {g,enemy};
}


test('WE001 gives only the first actual Goblin activation each Round one Movement and retains the use through reload',()=>{
 const {g,enemy}=fixture('E001','Q003');
 g.campaign.activeEvent='WE001';g.phase='World Phase';g.round=3;
 assert.equal(enemy.move,1);
 assert.equal(W.goblinRaidsMovement(g,enemy),0);
 W.activationStart(g,enemy);
 assert.equal(W.goblinRaidsMovement(g,enemy),1);
 assert.equal(enemy.move,1);
 W.activationEnd(g,enemy);
 const restored=JSON.parse(JSON.stringify(g)),raider=restored.tiles['0,0'].enemies[0];
 W.activationStart(restored,raider);
 assert.equal(W.goblinRaidsMovement(restored,raider),0);
 W.activationEnd(restored,raider);
 restored.round=4;
 W.activationStart(restored,raider);
 assert.equal(W.goblinRaidsMovement(restored,raider),1);
 assert.equal(raider.move,1);
 W.activationEnd(restored,raider);
});

test('WE001 first-activation Movement respects Goblin traits, existing activation receipts, and Time Stop',()=>{
 const beast=fixture('E020','Q003');
 beast.g.campaign.activeEvent='WE001';beast.g.phase='World Phase';
 W.activationStart(beast.g,beast.enemy);
 assert.equal(W.goblinRaidsMovement(beast.g,beast.enemy),0);
 W.activationEnd(beast.g,beast.enemy);

 const goblin=fixture('E001','Q003');
 goblin.g.campaign.activeEvent='WE001';goblin.g.phase='World Phase';
 goblin.g.timeStop32525={round:goblin.g.round};
 W.activationStart(goblin.g,goblin.enemy);
 assert.equal(W.goblinRaidsMovement(goblin.g,goblin.enemy),0);
 W.activationEnd(goblin.g,goblin.enemy);
 delete goblin.g.timeStop32525;
 delete goblin.enemy.enemyState1074.we001GoblinMovement1074;
 W.activationStart(goblin.g,goblin.enemy);
 assert.equal(W.goblinRaidsMovement(goblin.g,goblin.enemy),0);
 W.activationEnd(goblin.g,goblin.enemy);
 goblin.g.round++;
 goblin.g.campaign.activeEvent='WE002';
 W.activationStart(goblin.g,goblin.enemy);
 assert.equal(W.goblinRaidsMovement(goblin.g,goblin.enemy),0);
 W.activationEnd(goblin.g,goblin.enemy);
});

test('WE001 legacy fallback recognizes the printed Goblin trait in saved arrays and semicolon text',()=>{
 const {g}=fixture('E001','Q003');
 g.campaign.activeEvent='WE001';g.phase='World Phase';
 for(const traits of [['Humanoid','Goblin'],'Humanoid; Goblin']){
  const enemy={name:'Untyped saved Enemy',hp:6,move:1,traits};
  W.beginGoblinRaidsMovement(g,enemy);
  assert.equal(W.goblinRaidsMovement(g,enemy),1);
  W.beginGoblinRaidsMovement(g,enemy);
  assert.equal(W.goblinRaidsMovement(g,enemy),0);
  assert.equal(enemy.move,1);
 }
});

test('EQ033 Charge counts actual voluntary connected crossings and resets with the current turn',()=>{
 const {g,enemy}=fixture('E001','Q003'),hero='Aldric',S=W.S;
 g.equipped={[hero]:{Weapon:'EQ033'}};
 g.tiles['0,0'].id='L003';g.tiles['1,0'].id='L001';
 S.heroStart(g,hero,{token:'lance-turn',baseActions:3});
 const move=(x,options)=>{
  const from=W.key(g.hero);
  g.hero.x=x;
  assert.equal(W.heroMoved(g,hero,from,options),true);
  return S.equipmentLocationsMoved1061(g,hero);
 };
 assert.equal(move(1,{teleport1061:true}),0);
 assert.equal(move(0,{forced:true}),0);
 assert.equal(move(1),1);
 assert.equal(move(0),2);
 const attack={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,weaponId:'EQ033',
  damageType:'Physical',equipmentCard1061:'H001-003',eventId:'lance-martial'};
 assert.equal(W.damageEnemy(g,enemy,1,attack).damage,3);
 g.activeHero='Lyra';S.heroStart(g,'Lyra',{token:'next-hero-turn',baseActions:3});
 assert.equal(S.equipmentLocationsMoved1061(g,hero),0);
 assert.equal(move(1),1);
 assert.equal(move(0),2);
 g.round++;g.activeHero=hero;S.heroStart(g,hero,{token:'next-aldric-turn',baseActions:3});
 assert.equal(S.equipmentLocationsMoved1061(g,hero),0);
});

test('EQ120 Starfall marks an empty in-range Location, preserves other Arcane sources, and renews on a new Encounter',()=>{
 const {g,enemy}=fixture('E001','Q003'),staff=W.starfallStaff1061;
 g.equipped={Aldric:{Weapon:'EQ120'},Lyra:{}};
 g.activeEncounter320={token:'original-starfall-encounter'};
 g.tiles['0,0'].arcaneUntilRound=3;
 const start=structuredClone(g),claim={...staff.ready(g,'Aldric'),tileKey:'1,0'};
 assert.deepEqual(staff.choices(g,'Aldric').map(({tileKey,count})=>[tileKey,count]),[['0,0',1],['1,0',0]]);
 assert.match(staff.cast(g,'Aldric',{...claim,tileKey:'2,0'},{roll:2}).error,/in-range/);
 assert.deepEqual(g,start);
 const result=staff.cast(g,'Aldric',claim,{roll:2,commandId:'empty-starfall'});
 assert.deepEqual(result.starfall,{tileKey:'1,0',roll:2,bonus:6,throughRound:2});
 assert.deepEqual(result.enemyDamage,[]);
 assert.equal(g.actions,start.actions);
 assert.equal(enemy.hp,start.tiles['0,0'].enemies[0].hp);
 assert.equal(W.arcaneLocation(g,'1,0'),true);
 assert.equal(staff.ready(g,'Aldric'),null);
 const transferred=structuredClone(g);
 delete transferred.equipped.Aldric.Weapon;transferred.equipped.Lyra.Weapon='EQ120';
 assert.equal(staff.ready(transferred,'Lyra'),null);
 const next=structuredClone(g);next.round=2;
 next.tiles['1,0'].tempArcane33612UntilRound=10;delete next.starfallStaff1061;
 staff.preserve(g,next);
 assert.equal(next.tiles['1,0'].tempArcane33612UntilRound,2);
 assert.equal(staff.ready(next,'Aldric'),null);
 const expired=structuredClone(next);expired.round=3;
 staff.preserve(next,expired);
 assert.equal(W.arcaneLocation(expired,'1,0'),false);
 assert.equal(W.arcaneLocation(expired,'0,0'),true);
 assert.equal(staff.ready(expired,'Aldric'),null);
 expired.activeEncounter320.token='next-starfall-encounter';
 assert.equal(staff.ready(expired,'Aldric').encounter,'next-starfall-encounter');
 expired.conditions=['Disarmed'];
 assert.equal(staff.ready(expired,'Aldric'),null);
});

test('EQ120 Starfall follows an open, revealed route and rejects a blocked or concealed Location',()=>{
 const {g}=fixture('E001','Q003'),staff=W.starfallStaff1061;
 g.equipped={Aldric:{Weapon:'EQ120'}};
 g.tiles['1,0'].edges.E=1;
 g.tiles['2,0']={name:'Long range Location',revealed:true,edges:{W:1},enemies:[]};
 const targets=()=>staff.choices(g,'Aldric').map(({tileKey})=>tileKey);
 assert.deepEqual(targets(),['0,0','1,0','2,0']);
 g.blockedConnections={'1,0>2,0':true};
 assert.deepEqual(targets(),['0,0','1,0']);
 delete g.blockedConnections;
 g.tiles['1,0'].faceDown=true;
 assert.deepEqual(targets(),['0,0']);
 g.tiles['1,0'].faceDown=false;
 g.tiles['1,0'].edges.E={open:false};
 assert.deepEqual(targets(),['0,0','1,0']);
});

test('EQ020 Earthshatter is fixed local Physical damage with separate survivor Status and one Encounter use',()=>{
 const {g,enemy}=fixture('E001','Q003'),ability=W.earthshatter1061;
 const add=(id,hp,conditions=[])=>({...structuredClone(enemy),roomEnemyId3301:id,hp,max:hp,armor:20,conditions});
 enemy.hp=9;enemy.max=9;enemy.armor=20;enemy.conditions=['Hidden'];enemy.encounterToken='earthshatter-first';
 const fallen=add('fallen',3),guarded=add('warded',8,['Ward']),shielded=add('shielded',9,[{name:'Barrier',remaining:2}]);
 const adjacent=add('adjacent',10);
 g.tiles['0,0'].enemies.push(fallen,guarded,shielded);
 g.tiles['1,0'].enemies=[adjacent];
 g.activeEncounter320={token:'earthshatter-first'};
 g.equipped={Aldric:{Weapon:'EQ020'},Lyra:{}};
 const ready=ability.ready(g,'Aldric'),before=structuredClone(g);
 assert.deepEqual(ready.targets,['source','fallen','warded','shielded']);
 assert.match(ability.cast(g,'Aldric',{...ready,targets:['adjacent']}).error,/current Worldsplitter/);
 assert.deepEqual(g,before);
 const accepted=ability.cast(g,'Aldric',ready,{commandId:'earthshatter',d6:()=>1});
 assert.deepEqual(accepted.earthshatter,{tileKey:'0,0'});
 assert.deepEqual(accepted.enemyDamage.map(({hpAfter,removed})=>[hpAfter,removed]),
  [[5,false],[0,true],[4,false],[7,false]]);
 assert.equal(W.S.has(enemy,'Knocked Down'),true);
 assert.equal(W.S.has(shielded,'Knocked Down'),true);
 assert.equal(W.S.has(guarded,'Ward'),false);
 assert.equal(W.S.has(guarded,'Knocked Down'),false);
 assert.equal(W.S.has(fallen,'Knocked Down'),false);
 assert.equal(adjacent.hp,10);
 assert.equal(g.actions,before.actions);
 const reloaded=structuredClone(g);reloaded.round++;
 delete reloaded.earthshatter1061;
 ability.preserve(g,reloaded);
 assert.equal(ability.ready(reloaded,'Aldric'),null);
 reloaded.equipped.Aldric={};reloaded.equipped.Lyra={Weapon:'EQ020'};
 assert.equal(ability.ready(reloaded,'Lyra'),null);
 reloaded.activeEncounter320={token:'earthshatter-next'};
 reloaded.tiles['1,0'].enemies[0].encounterToken='earthshatter-next';
 assert.ok(ability.ready(reloaded,'Lyra'));
 reloaded.tiles['1,0'].enemies=[];
 assert.equal(ability.ready(reloaded,'Lyra'),null);
});

test('EQ051 Falling Star hits every Enemy on one legal Location for fixed Radiant damage once per Encounter',()=>{
 const {g,enemy}=fixture('E001','Q003'),ability=W.fallingStarLongbow1061;
 const copy=(id,hp,conditions=[])=>({...structuredClone(enemy),roomEnemyId3301:id,hp,max:hp,armor:20,conditions,
  encounterToken:'falling-star-first'});
 const hidden=copy('bow-hidden',9,['Hidden']),fallen=copy('bow-fallen',3),
  shielded=copy('bow-barrier',9,[{name:'Barrier',remaining:2}]);
 g.equipped={Aldric:{Weapon:'EQ051'},Lyra:{}};
 g.activeEncounter320={token:'falling-star-first'};
 g.tiles['1,0'].edges.E=1;
 g.tiles['2,0']={name:'Far Road',revealed:true,edges:{W:1,E:1},enemies:[hidden,fallen,shielded]};
 g.tiles['3,0']={name:'Farther Road',revealed:true,edges:{W:1},enemies:[]};
 const ready=ability.ready(g,'Aldric'),selected=ability.choices(g,'Aldric').find(row=>row.tileKey==='2,0');
 const command={...ready,...selected};
 const keys=()=>ability.choices(g,'Aldric').map(row=>row.tileKey);
 assert.deepEqual(keys(),['0,0','1,0','2,0']);
 g.blockedConnections={'1,0>2,0':true};
 assert.deepEqual(keys(),['0,0','1,0']);
 assert.match(ability.cast(g,'Aldric',command).error,/in-range Location/);
 delete g.blockedConnections;
 g.tiles['1,0'].faceDown=true;
 assert.deepEqual(keys(),['0,0']);
 g.tiles['1,0'].faceDown=false;
 const before=structuredClone(g);
 assert.match(ability.cast(g,'Aldric',{...command,targets:['bow-fallen']}).error,/current Starfall Longbow/);
 assert.deepEqual(g,before);
 assert.equal(ability.ready(g,'Lyra'),null);
 const result=ability.cast(g,'Aldric',command,{commandId:'first-falling-star'});
 assert.deepEqual(result.fallingStar,{tileKey:'2,0'});
 assert.deepEqual(result.enemyDamage.map(({hpAfter,removed})=>[hpAfter,removed]),[[5,false],[0,true],[7,false]]);
 assert.equal(enemy.hp,before.tiles['0,0'].enemies[0].hp);
 assert.equal(g.actions,before.actions);
 assert.equal(ability.ready(g,'Aldric'),null);
 const rejoined=structuredClone(g);rejoined.round++;
 delete rejoined.fallingStarLongbow1061;ability.preserve(g,rejoined);
 rejoined.equipped={Aldric:{},Lyra:{Weapon:'EQ051'}};
 assert.equal(ability.ready(rejoined,'Lyra'),null);
 rejoined.activeEncounter320.token='falling-star-next';
 for(const target of rejoined.tiles['2,0'].enemies)target.encounterToken='falling-star-next';
 assert.ok(ability.ready(rejoined,'Lyra'));
 rejoined.lyra.equipmentLoot33612={eq051Enc:'falling-star-next'};
 assert.equal(ability.ready(rejoined,'Lyra'),null);
});

test('EQ051 Celestial Aim waives authored ranged visibility penalties only for an equipped Weapon Attack',()=>{
 const L=require('../public/lighting-loot-rules-1061.js'),{g}=fixture('E001','Q003');
 const woods={id:'L002'},cave={id:'L012'},fog={id:'L043'},ruins={id:'L005'},open={id:'L003'};
 const options={weaponAttack:true};
 assert.equal(L.denseWoodsPenalty(g,'Aldric',woods,open,options),-1);
 for(const terrain of [cave,fog])assert.equal(L.attackRange(g,'Aldric',2,terrain,ruins,options),1);
 g.equipped={Aldric:{Weapon:'EQ051'},Lyra:{}};
 assert.equal(L.denseWoodsPenalty(g,'Aldric',woods,open,options),0);
 assert.equal(L.denseWoodsPenalty(g,'Aldric',woods,open),-1);
 for(const terrain of [cave,fog]){
  assert.equal(L.attackRange(g,'Aldric',2,terrain,ruins,options),2);
  assert.equal(L.attackRange(g,'Aldric',2,terrain,ruins),1);
 }
 g.conditions=['Disarmed'];
 assert.equal(L.denseWoodsPenalty(g,'Aldric',woods,open,options),-1);
 assert.equal(L.attackRange(g,'Aldric',2,cave,ruins,options),1);
});

test('EQ110 Ascendant Ward adds one to its distinct printed Armor without doubling an already-resolved Hero stat',()=>{
 const {g,enemy}=fixture('E011','Q003');
 g.partyHeroes=['Lyra','Mira'];g.activeHero='Lyra';
 Object.assign(g.lyra,{x:0,hp:8,maxHp:8});
 g.heroRuntimeStates={Mira:{x:0,y:0,hp:9,maxHp:9,conditions:[]}};
 g.equipped={Lyra:{Accessory:[]},Mira:{Accessory:[]}};
 const baseline={Lyra:1,Mira:2};
 const options={missingHeroArmor:hero=>baseline[hero]+Number(g.equipped[hero].Accessory.includes('EQ110'))};
 const exposed=game=>W.B.chooseTarget(W.context(game,game.tiles['0,0'].enemies[0],options)).id;
 assert.equal(exposed(g),'Lyra');
 g.equipped.Lyra.Accessory=['EQ110'];
 assert.equal(W.ascendantWardArmor1061(g,'Lyra'),1);
 assert.equal(W.normalHero(g,'Lyra',options).armor,3);
 assert.equal(W.normalHero(g,'Lyra',{heroStats:()=>({armor:3})}).armor,3);
 assert.equal(W.normalHero(g,'Mira',options).armor,2);
 assert.equal(W.B.chooseTarget(W.context(g,enemy,options)).id,'Mira');
 assert.equal(exposed(JSON.parse(JSON.stringify(g))),'Mira');
 g.equipped.Lyra.Accessory=[];
 g.inventory={Lyra:[{id:'EQ110',kind:'equipment',qty:1}]};
 assert.equal(W.ascendantWardArmor1061(g,'Lyra'),0);
 assert.equal(exposed(g),'Lyra');
});

test('EQ117 Hold Formation requires the equipped usable Warblade and another Hero present at the wearer’s Location',()=>{
 const {g,enemy}=fixture('E011','Q003');
 g.baseArmor=3;
 g.equipped={Aldric:{Weapon:null},Lyra:{}};
 g.inventory={Aldric:[{id:'EQ117',key:'equipment:EQ117',kind:'equipment',qty:1}]};
 const armor=()=>W.context(g,enemy).heroes.find(row=>row.id==='Aldric').armor;
 g.lyra.x=0;
 assert.equal(armor(),3,'A carried Warblade gives no Armor.');
 g.equipped.Aldric.Weapon='EQ117';
 assert.equal(armor(),4);
 assert.equal(W.captainsWarbladeArmor1061(g,'Lyra'),0);
 assert.equal(W.normalHero(g,'Aldric',{heroStats:()=>({armor:4})}).armor,4);
 g.lyra.x=1;
 assert.equal(armor(),3);
 g.lyra.x=0;
 g.conditions=['Disarmed'];
 assert.equal(armor(),3);
 g.conditions=[];
 g.lyra.temporalStasis33611={};
 assert.equal(armor(),3);
 delete g.lyra.temporalStasis33611;
 g.lyra.hp=0;
 g.campaign.heroFates={Lyra:{status:'Downed'}};
 assert.equal(armor(),4,'A Downed figure remains at its Location.');
 g.campaign.heroFates.Lyra.status='Lost';
 assert.equal(armor(),3,'A lost figure no longer occupies its last coordinates.');
});

test('EQ026 Judgment checks effective Armor 3, while Protector’s Oath only protects a local ally of its ready wielder',()=>{
 const {g,enemy}=fixture('E037','Q003'),S=W.S;
 const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true};
 g.equipped={Aldric:{Weapon:'EQ026'},Lyra:{}};
 assert.equal(W.effectiveEnemyArmor(g,enemy,attack),2);
 enemy.conditions.push('Guarded');
 assert.equal(W.effectiveEnemyArmor(g,enemy),3);
 assert.equal(W.effectiveEnemyArmor(g,enemy,attack),0);
 assert.equal(W.effectiveEnemyArmor(g,enemy,{...attack,equipmentRider1061:true}),3);
 assert.equal(W.effectiveEnemyArmor(g,enemy,{...attack,attackerId:'Lyra'}),3);
 g.conditions=['Disarmed'];
 assert.equal(W.effectiveEnemyArmor(g,enemy,attack),3);
 g.conditions=[];
 assert.equal(W.normalHero(g,'Aldric').armor,0);
 assert.equal(W.normalHero(g,'Lyra').armor,0);
 g.lyra.x=0;
 assert.equal(W.normalHero(g,'Lyra').armor,1);
 assert.equal(W.normalHero(g,'Lyra',{heroStats:()=>({armor:5})}).armor,5);
 g.conditions.push({id:'SE019'});
 assert.equal(W.normalHero(g,'Lyra').armor,0);
 S.remove(g,'Disarmed');
 assert.equal(W.normalHero(g,'Lyra').armor,1);
 g.conditions.push({id:'SE013'});
 assert.equal(W.normalHero(g,'Lyra').armor,0);
 S.remove(g,'Exhausted');
 assert.equal(W.normalHero(g,'Lyra').armor,1);
 g.lyra.temporalStasis33611={};
 assert.equal(W.normalHero(g,'Lyra').armor,0);
 delete g.lyra.temporalStasis33611;
 assert.equal(W.normalHero(g,'Lyra').armor,1);
 g.equipmentLoot33612={exhausted:true};
 assert.equal(W.normalHero(g,'Lyra').armor,0);
});

test('SD005 Weathered Map grants Blanketing Fog after the real forced Crushing Blow, until Lyra starts her next turn',()=>{
 const {g,enemy}=fixture('E010','Q005');
 g.phase='World Phase';
 g.round=3;
 g.hero.x=-2;
 g.lyra.x=0;
 g.lyra.statusActivation33627={start:'lyra-round-3'};
 Object.assign(g.tiles['0,0'],{id:'L003',name:'Woodland Clearing'});
 const meadow=g.tiles['1,0'];
 Object.assign(meadow,{id:'L043',name:'Foggy Meadow',weatheredMapReveal1061:true,revealResolved:false,visited:false});
 const armor=game=>W.heroEffects(game,'Lyra').filter(effect=>effect.stackingKey==='locationReveal:L043');
 assert.deepEqual(armor(g),[]);
 const prior=structuredClone(g);
 W.run(g,enemy,'afterDamage',[W.normalHero(g,'Lyra'),1],{attack:{melee:true,range:0}});
 assert.equal(W.key(W.S.position(g,'Lyra')),'1,0');
 assert.equal(meadow.weatheredMapReveal1061,undefined);
 assert.equal(meadow.revealResolved,true);
 assert.deepEqual(meadow.firstReveal33627,{location:'L043',hero:'Lyra',round:3,weatheredMap1061:true});
 assert.equal(meadow.visited,false);
 assert.deepEqual(armor(g).map(effect=>[effect.stat,effect.amount,effect.appliedHeroToken]),[['armor',1,'lyra-round-3']]);
 assert.equal(W.heroEffects(g,'Aldric').length,0);
 assert.equal(W.heroMoved(g,'Lyra','0,0',{forced:true}),true);
 assert.equal(armor(g).length,1);

 const restored=JSON.parse(JSON.stringify(g));
 W.heroStart(restored,'Aldric',{token:'aldric-round-4'});
 assert.equal(armor(restored).length,1);
 W.heroStart(restored,'Lyra',{token:'lyra-round-4'});
 assert.equal(armor(restored).length,0);
 assert.deepEqual(restored.tiles['1,0'].firstReveal33627,meadow.firstReveal33627);

 for(const [phase,tile] of [['Hero Phase','L043'],['World Phase','L005']]){
  const hold=structuredClone(prior);
  hold.phase=phase;hold.tiles['1,0'].id=tile;
  W.run(hold,hold.tiles['0,0'].enemies[0],'afterDamage',[W.normalHero(hold,'Lyra'),1],{attack:{melee:true,range:0}});
  const entered=hold.tiles['1,0'];
  assert.equal(W.key(W.S.position(hold,'Lyra')),'1,0');
  assert.equal(entered.weatheredMapReveal1061,true);
  assert.equal(entered.revealResolved,false);
  assert.equal(entered.revealingHero33627,'Lyra');
  assert.deepEqual(armor(hold),[]);
 }
});

test('EQ084 Fade Away belongs to its wearer and ends on a new Attack or Enemy entry',()=>{
 const own=(eventId,isAttack=true)=>({attackerId:'Aldric',attackerKind:'hero',isAttack,eventId,damageType:'Physical'});
 const marked={name:'Hidden',sourceId:'EQ084'};
 const raid=(uid,hp=12)=>({...C.get('E001'),enemyId:'E001',roomEnemyId3301:uid,hp,max:hp,conditions:[]});
 const {g,enemy}=fixture('E001','Q003');
 g.equipped={Aldric:{Armor:'EQ084'}};
 assert.equal(W.damageEnemy(g,enemy,1,own('not-lethal')).shadowleatherFade,undefined);
 assert.equal(W.damageEnemy(g,enemy,10,{...own('another-hero'),attackerId:'Lyra'}).shadowleatherFade,undefined);
 assert.equal(W.S.has(g,'Hidden'),false);
 const victim=raid('own-victim',1);
 g.tiles['0,0'].enemies.push(victim);
 assert.equal(W.damageEnemy(g,victim,1,own('own-lethal',false)).shadowleatherFade,true);
 assert.deepEqual(g.conditions,[marked]);
 assert.equal(W.S.canEnemyTarget(g,'Aldric'),false);
 const saved=structuredClone(g);saved.round++;
 assert.deepEqual(saved.conditions,[marked]);
 const ranged=raid('ranged-attack');
 saved.tiles['1,0'].enemies.push(ranged);
 W.damageEnemy(saved,ranged,4,own('next-attack'));
 assert.equal(W.S.has(saved,'Hidden'),false);
 const entrance=raid('entering-enemy');
 g.tiles['0,0'].enemies=[];g.tiles['1,0'].enemies=[entrance];g.lyra.x=0;
 assert.equal(W.moveUnit(g,{type:'moveEnemy',targetUid:entrance.roomEnemyId3301,toKey:'0,0'}),true);
 assert.equal(W.S.has(g,'Hidden'),false);
 g.tiles['0,0'].enemies=[];g.conditions=['Hidden'];
 W.apply(g,{type:'spawn',enemyId:'E001',key:'0,0',count:1});
 assert.deepEqual(g.conditions,['Hidden']);
 g.tiles['0,0'].enemies=[];g.conditions=[marked];
 W.apply(g,{type:'spawn',enemyId:'E001',key:'0,0',count:1});
 assert.equal(W.S.has(g,'Hidden'),false);
});

test('EQ115 Radiant Impact uses the first positive Enemy damage and retains its spent Round through reload',()=>{
 const {g,enemy:spirit}=fixture('E031','Q003');
 g.equipped={Aldric:{Weapon:'EQ115'}};
 const plain={...C.get('E001'),enemyId:'E001',roomEnemyId3301:'plain',hp:20,max:20,conditions:[]};
 const guarded={...structuredClone(plain),roomEnemyId3301:'guarded',conditions:['Guarded'],
  statusDurations33628:{Guarded:{source:'test-guard',duration:'Until removed'}}};
 g.tiles['0,0'].enemies.push(plain,guarded);
 const strike=(game,target,id,value=4)=>{
  const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,damageType:'Radiant',eventId:id};
  return W.damageEnemy(game,target,value-W.effectiveEnemyArmor(game,target,attack),attack);
 };
 const use=game=>game.enemyRules1074?.receipts?.radiantImpact1061?.Aldric;
 assert.equal(strike(g,spirit,'prevented').damage,0);
 assert.equal(use(g),undefined);
 assert.equal(strike(g,plain,'ordinary-first').damage,3);
 assert.deepEqual(use(g),{round:1,eventId:'ordinary-first'});
 assert.equal(strike(g,guarded,'later-guarded').damage,2);
 assert.equal(W.S.has(guarded,'Guarded'),true);

 const restored=JSON.parse(JSON.stringify(g)),target=W.find(restored,'guarded').en;
 assert.equal(strike(restored,target,'same-round-restored').damage,2);
 assert.equal(W.S.has(target,'Guarded'),true);
 assert.deepEqual(use(restored),use(g));
 restored.round++;
 assert.equal(strike(restored,target,'new-round').damage,2);
 assert.equal(W.S.has(target,'Guarded'),false);
 assert.equal(target.statusDurations33628.Guarded,undefined);
 assert.equal(strike(restored,target,'after-removal').damage,3);
 assert.deepEqual(use(restored),{round:2,eventId:'new-round'});

 restored.round++;
 const lethal=W.find(restored,'plain').en;
 lethal.hp=1;
 assert.equal(strike(restored,lethal,'first-defeat').defeated,true);
 target.conditions.push('Guarded');
 assert.equal(strike(restored,target,'after-defeat').damage,2);
 assert.equal(W.S.has(target,'Guarded'),true);
 assert.deepEqual(use(restored),{round:3,eventId:'first-defeat'});
});

test('EQ115 Consecrated Blow applies to the wearer’s damage until the creating Hero’s next turn',()=>{
 const {g,enemy}=fixture('E001','Q003'),H=require('../public/healing-summons-rules-33627.js');
 g.partyHeroes.push('Elara');
 g.heroRuntimeStates={Elara:{x:0,y:0,hp:12,maxHp:12,actions:3,conditions:[],hand:[],discard:[],deck:[],statusActivation33627:{start:'elara-first'}}};
 g.equipped={Elara:{Weapon:'EQ115'},Aldric:{Weapon:'EQ003'}};
 g.tiles['0,0'].traits=['Sacred'];
 enemy.hp=enemy.max=30;
 const at=attackerId=>({attackerId,attackerKind:'hero',isAttack:false,damageType:'Radiant'});
 const ground={...at('Elara'),isAttack:true,weaponAttack:true,eventId:'create-ground'};
 const created=W.damageEnemy(g,enemy,2,ground,{consecrationCard33627:'H003-004'});
 assert.equal(created.damage,2);
 assert.equal(created.consecrated,true);
 assert.equal(H.consecrated(g,'0,0'),true);
 assert.equal(W.damageEnemy(g,enemy,2,at('Elara')).damage,3);
 assert.equal(W.damageEnemy(g,enemy,2,at('Aldric')).damage,2);
 assert.equal(W.damageEnemy(g,enemy,2,{...at('Elara'),attackerKind:'environment'}).damage,2);
 g.heroRuntimeStates.Elara.conditions.push('Disarmed');
 assert.equal(W.damageEnemy(g,enemy,2,at('Elara')).damage,2);
 W.S.remove(g.heroRuntimeStates.Elara,'Disarmed');
 g.heroRuntimeStates.Elara.x=1;
 assert.equal(W.damageEnemy(g,enemy,2,at('Elara')).damage,2);
 g.heroRuntimeStates.Elara.x=0;
 assert.equal(H.expireOnHeroStart(g,'Aldric',{token:'aldric-next'}).expired,0);
 assert.equal(W.damageEnemy(g,enemy,2,at('Elara')).damage,3);
 assert.equal(H.expireOnHeroStart(g,'Elara',{token:'elara-next'}).expired,1);
 assert.equal(H.consecrated(g,'0,0'),false);
 assert.equal(W.damageEnemy(g,enemy,2,at('Elara')).damage,2);
});

test('Arcane Ballista ignores Armor and Barrier, keeps other reduction, and readies the exact stored copy on its next activation',()=>{
 const A=require('../public/enemy-hero-attack-v1074.js'),S=W.S,{g,enemy}=fixture('E004','Q003');
 g.equipped={Aldric:{Weapon:'EQ058'},Lyra:{Weapon:'EQ058'}};
 g.equippedInstances1061={Aldric:{Weapon:{id:'EQ058',instanceId:'first-ballista'}},Lyra:{Weapon:{id:'EQ058',instanceId:'other-ballista'}}};
 enemy.hp=30;enemy.armor=105;enemy.conditions=[{name:'Barrier',remaining:2},'Protected','Arcane Shield'];
 const shot={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,weaponId:'EQ058',damageType:'Force'};
 const spell={...shot,weaponId:undefined,weaponAttack:false,damageType:'Arcane'};
 assert.equal(W.effectiveEnemyArmor(g,enemy,shot),0);
 assert.ok(W.effectiveEnemyArmor(g,enemy,spell)>=105);
 assert.equal(W.damageEnemy(g,enemy,6,shot).damage,5);
 assert.deepEqual(enemy.conditions,[{name:'Barrier',remaining:2},'Arcane Shield']);
 assert.equal(A.arcaneBallistaExhausted(g,'Aldric'),true);
 assert.equal(A.arcaneBallistaExhausted(g,'Lyra'),false);
 assert.match(W.damageEnemy(g,enemy,6,shot).error,/Exhausted/);
 assert.equal(W.damageEnemy(g,enemy,6,{...spell,isAttack:false}).damage,2);
 assert.equal(A.arcaneBallistaExhausted(g,'Aldric'),true);
 const saved=structuredClone(g);
 W.heroStart(saved,'Lyra',{token:'lyra-first-start'});
 assert.equal(A.arcaneBallistaExhausted(saved,'Aldric'),true);
 saved.inventory={Aldric:[{kind:'equipment',id:'EQ058',instanceId:'first-ballista'}]};
 delete saved.equipped.Aldric.Weapon;delete saved.equippedInstances1061.Aldric.Weapon;
 W.heroStart(saved,'Aldric',{token:'aldric-next-start'});
 assert.equal(saved[A.arcaneBallistaField],undefined);
});

for(const spent of [false,true])test(`EQ058 E019 Totem ${spent?'rejects an Exhausted copy':'exhausts the copy after the paid Attack'}`,()=>{
 const A=require('../public/enemy-hero-attack-v1074.js'),hero='Aldric',{g,enemy}=fixture('E019','Q003');
 g.equipped={[hero]:{Weapon:'EQ058'}};
 g.equippedInstances1061={[hero]:{Weapon:{id:'EQ058',instanceId:'aldric-totem-ballista'}}};
 W.activationStart(g,enemy);
 W.activationEnd(g,enemy);
 const [piece]=W.state(g).pieces;
 assert.deepEqual([piece.kind,piece.hp,piece.armor,piece.hostile,piece.destructible],['TribalTotem',5,0,true,true]);
 if(spent)A.exhaustArcaneBallista(g,hero);
 const before=structuredClone(g),choice={kind:'attackPiece',id:piece.id};
 const outcome=W.interact(g,hero,choice,{attackValue:(hero,piece)=>A.resolve(g,hero,piece).attackValue});
 if(spent){
  assert.match(outcome.error,/Exhausted/);
  assert.deepEqual(g,before);
  return;
 }
 assert.equal(outcome.cost,1);
 assert.equal(outcome.defeated,true);
 assert.equal(g.actions,before.actions-1);
 assert.equal(W.state(g).pieces.length,0);
 assert.deepEqual(g[A.arcaneBallistaField],{'EQ058:copy:aldric-totem-ballista':true});
});

test('EQ058 hostile piece Attack bypasses modeled Armor only when the Hero fires that Weapon',()=>{
 const A=require('../public/enemy-hero-attack-v1074.js'),hero='Aldric',{g,enemy}=fixture('E019','Q003');
 g.equipped={[hero]:{Weapon:'EQ058'}};
 W.activationStart(g,enemy);
 W.activationEnd(g,enemy);
 const [piece]=W.state(g).pieces,choice={kind:'attackPiece',id:piece.id};
 piece.armor=2;
 const ordinary=structuredClone(g);
 ordinary.conditions.push('Disarmed');
 const before=structuredClone(g);
 assert.match(W.interact(g,hero,choice,{attackValue:()=>NaN}).error,/Attack value is unavailable/);
 assert.deepEqual(g,before);
 assert.equal(W.interact(ordinary,hero,choice,{attackValue:()=>4}).damage,2);
 assert.equal(W.state(ordinary).pieces[0].hp,3);
 assert.equal(ordinary[A.arcaneBallistaField],undefined);
 assert.equal(W.interact(g,hero,choice,{attackValue:()=>4}).damage,4);
 assert.equal(piece.hp,1);
 assert.equal(piece.armor,2);
 assert.equal(A.arcaneBallistaExhausted(g,hero),true);
});

const volatileHero1061='Malachar';
const fortressGate1061={tileKey:'0,0',targetId:'gate'};
function volatileFortress1061({armor=null,accessory=[],health=7}={}){
 const {g}=fixture('E016','Q010'),hero=volatileHero1061;
 const card={id:'H011-015',uid:'physical-volatile-1',name:'Volatile Magic',cost:1,speed:'Action',category:'Support'};
 const unit={hp:health,maxHp:7,x:0,y:0,actions:3,conditions:[],hand:[card],deck:[],discard:[]};
 Object.assign(g,{activeHero:hero,partyHeroes:[hero],levels:{[hero]:1},heroRuntimeStates:{[hero]:unit},
  equipped:{[hero]:{Weapon:'EQ121',Armor:armor,Accessory:accessory}}});
 g.tiles['0,0'].id='L020';
 g.campaign.genericQuest={id:'Q010',flags:{q010Setup:true},counters:{ballistas:[8,8],gateHp:12,gateDefense:4}};
 W.S.heroStart(g,hero,{token:'fortress-test-start'});
 return {g,hero,unit};
}
function payVolatileFortress1061(g,hero,unit){
 assert.ok(W.S.armVolatileMagic1061(g,hero));
 unit.actions--;
 unit.discard.push(unit.hand.shift());
}
test('H011-015 Q010 Fortress Gate pays +3 Attack and one post-hit recoil on the same accepted Attack',()=>{
 const {g,hero,unit}=volatileFortress1061();
 payVolatileFortress1061(g,hero,unit);
 const before=structuredClone(g);
 assert.match(W.q010AttackFortress(g,hero,{...fortressGate1061,targetId:'missing'}).error,/standing Fortress/);
 assert.deepEqual(g,before);
 const messages=[];
 const attack=W.q010AttackFortress(g,hero,fortressGate1061,{log:line=>messages.push(line)});
 assert.deepEqual([attack.attack,attack.damage,attack.afterHp,unit.hp,unit.actions],[7,3,9,6,1]);
 assert.deepEqual(unit.discard.map(card=>card.uid),['physical-volatile-1']);
 assert.equal(unit.volatileMagic1061,undefined);
 assert.equal(unit.nextAttackBonus,0);
 assert.match(messages[0],/attacks Fortress Gate/);
 assert.match(messages.at(-1),/Volatile Magic.*1 damage/);
 const normal=W.q010AttackFortress(g,hero,fortressGate1061);
 assert.deepEqual([normal.attack,normal.damage,normal.afterHp,unit.hp,unit.actions],[4,1,8,6,0]);
});
test('CR183 direct etched Fortress attacks add one damage after Armor and its minimum',()=>{
 const {g,hero,unit}=volatileFortress1061();
 const fortress=g.tiles['0,0'],campaign=structuredClone(g.campaign),weapon=g.equipped[hero].Weapon;
 g.gold=50;
 g.inventory={[hero]:[['LT069',2],['LT064',1]].map(([id,qty])=>({id,qty,kind:'loot',key:'loot:'+id}))};
 g.tiles['0,0']={id:'L129',name:'Spirit Court',revealed:true,enemies:[],facilities:['Enchanting Table']};
 Object.assign(g.campaign,{currentQuest:'Q037',activeEvent:'WE013',day:2,downtime:true,
  professionMastery3280:{Enchanting:4},factionReputation3342:{spiritCourt:1},
  lastQuestOutcome:{quest:'Q037',day:1,outcome:'Completed'}});
 assert.equal(crafting.act(g,hero,'Craft').error,undefined);
 const quote=crafting.craftState(g,hero,'CR183'),target=quote.targets?.find(row=>row.slot==='Weapon');
 assert.ok(target,quote.error);
 const paid=crafting.craft(g,hero,'CR183',{targetReference:target.reference,commandId:'fortress-rune-craft'});
 assert.equal(paid.error,undefined,paid.error);
 assert.deepEqual([g.gold,unit.actions,g.lootDiscard],[0,3,['LT069','LT069','LT064']]);
 const instanceId=g.equippedInstances1061[hero].Weapon.instanceId;
 g.tiles['0,0']=fortress;
 Object.assign(g.campaign,campaign,{downtime:false});
 const unetched=structuredClone(g);
 delete unetched.equippedInstances1061[hero].Weapon;
 const base=W.q010AttackFortress(unetched,hero,fortressGate1061);
 assert.deepEqual([base.attack,base.armor,base.damage,base.afterHp],[4,4,1,11]);
 assert.equal(base.etchedWeapon1061,undefined);
 const etched=W.q010AttackFortress(g,hero,fortressGate1061);
 assert.deepEqual([etched.attack,etched.armor,etched.damage,etched.afterHp,unit.actions],[4,4,2,10,2]);
 assert.deepEqual(etched.etchedWeapon1061,{weaponId:weapon,instanceId,slot:'Weapon'});
 const ballista=W.q010AttackFortress(g,hero,{...fortressGate1061,targetId:'ballista-2'});
 assert.deepEqual([ballista.attack,ballista.armor,ballista.damage,ballista.afterHp,unit.actions],[4,2,3,5,1]);
 assert.deepEqual(ballista.etchedWeapon1061,etched.etchedWeapon1061);
 const disarmed=structuredClone(g);
 W.S.body(disarmed,hero).conditions=['Disarmed'];
 const final=W.q010AttackFortress(disarmed,hero,{...fortressGate1061,targetId:'ballista-1'});
 assert.equal(final.damage,1);
 assert.equal(final.etchedWeapon1061,undefined);
});

for(const heatSink of [false,true])test(`H011-015 Q010 recoil respects ${heatSink?'Heat Sink before Reinforced':'Reinforced'}`,()=>{
 const {g,hero,unit}=volatileFortress1061({armor:'EQ083',accessory:heatSink?['EQ140']:[]});
 payVolatileFortress1061(g,hero,unit);
 const hit=W.q010AttackFortress(g,hero,fortressGate1061);
 assert.deepEqual([hit.attack,hit.afterHp,unit.hp,unit.actions],[7,9,7,1]);
 assert.equal(unit.armorDefense1061?.rounds.EQ083,heatSink?undefined:g.round);
 assert.equal(unit.equipmentLoot33612?.['eq140:round'],heatSink?g.round:undefined);
 assert.equal(unit.volatileMagic1061,undefined);
});
test('H011-015 Q010 lethal recoil preserves the Fortress hit and ends Malachar’s remaining Actions',()=>{
 const {g,hero,unit}=volatileFortress1061({health:1});
 payVolatileFortress1061(g,hero,unit);
 const hit=W.q010AttackFortress(g,hero,fortressGate1061);
 assert.deepEqual([hit.afterHp,unit.hp,unit.actions],[9,0,0]);
 assert.equal(g.campaign.heroFates[hero].status,'Lost');
 assert.equal(unit.volatileMagic1061,undefined);
});

for(const targetId of ['gate','ballista-1'])test(`EQ058 Q010 ${targetId} uses the equipped Ballista and skips only Armor`,()=>{
 const A=require('../public/enemy-hero-attack-v1074.js'),{g,enemy}=fixture('E016','Q010');
 Object.assign(g.tiles['0,0'],{id:'L020',name:'Goblin Fortress Gate',revealed:true});
 g.equipped={Aldric:{Weapon:'EQ058'}};
 g.equippedInstances1061={Aldric:{Weapon:{id:'EQ058',instanceId:'fortress-ballista'}}};
 g.campaign.genericQuest={id:'Q010',flags:{q010Setup:true},counters:{
  ballistas:[8,8],gateHp:12,gateDefense:4,ballistaRepairUsed:false,ballistaRepairPending:-1}};
 enemy.conditions.push('Guarded');
 const target=W.q010FortressTargets(g).find(row=>row.id===targetId);
 const {attackValue}=A.preview(g,'Aldric',{key:'0,0'});
 const args={tileKey:'0,0',targetId};
 const disarmed=structuredClone(g);disarmed.conditions.push('Disarmed');
 const ordinary=W.q010AttackFortress(disarmed,'Aldric',args);
 assert.equal(ordinary.armor,target.armor);
 assert.equal(ordinary.damage,Math.min(target.hp,Math.max(1,ordinary.attack-target.armor)));
 assert.equal(A.arcaneBallistaExhausted(disarmed,'Aldric'),false);

 const result=W.q010AttackFortress(g,'Aldric',args);
 assert.equal(result.armor,0);
 assert.equal(result.damage,Math.min(target.hp,Math.max(1,attackValue)));
 assert.deepEqual(g[A.arcaneBallistaField],{'EQ058:copy:fortress-ballista':true});
 assert.equal(g.actions,2);
 assert.equal(W.S.has(enemy,'Guarded'),true);
 const snapshot=structuredClone(g);
 assert.match(W.q010AttackFortress(g,'Aldric',{...args,targetId:targetId==='gate'?'ballista-2':'gate'}).error,/Exhausted/);
 assert.deepEqual(g,snapshot);
});

test('EQ058 Coordinated Strike offers a ready Ballista only against an Enemy at the ally’s Location',()=>{
 const A=require('../public/enemy-hero-attack-v1074.js'),Coordinated=require('../public/coordinated-strike-1061.js');
 const {g,enemy}=fixture('E001','Q003'),ally='Lyra',card={id:Coordinated.cardId,uid:'coord-physical-card'};
 g.heroHand=[card];g.lyra.x=2;g.lyra.actions=0;
 g.equipped={Lyra:{Weapon:'EQ058'}};
 g.equippedInstances1061={Lyra:{Weapon:{id:'EQ058',instanceId:'coordinated-test-ballista'}}};
 g.tiles['2,0']={id:'L004',edges:{W:true},enemies:[enemy]};
 g.tiles['1,0'].edges.E=true;
 g.tiles['0,0'].enemies=[];
 g.tiles['1,0'].enemies=[{...structuredClone(enemy),roomEnemyId3301:'nonlocal'}];
 const args={id:'paid-coordination',cardUid:card.uid,ally},turn={turnHero:'Aldric'};
 A.exhaustArcaneBallista(g,ally);
 assert.deepEqual(Coordinated.eligibleAllies(g),[]);
 assert.match(Coordinated.start(g,'Aldric',args,turn).error,/eligible allied Hero/);
 assert.equal(g.actions,3);
 assert.deepEqual(g.heroHand,[card]);
 W.heroStart(g,ally,{token:'next-lyra-activation'});
 g.tiles['1,0'].edges.E=false;
 assert.deepEqual(Coordinated.eligibleAllies(g),[]);
 g.tiles['1,0'].edges.E=true;
 assert.deepEqual(Coordinated.eligibleAllies(g),[ally]);
 assert.deepEqual(Coordinated.start(g,'Aldric',args,turn),{ally,cost:2,offered:true});
 const choice=W.state(g).pending.find(Coordinated.isChoice);
 assert.deepEqual(choice.options.map(entry=>entry.id),['source','decline']);
 assert.equal(Coordinated.answer(g,choice,'nonlocal'),false);
 assert.equal(g.actions,1);
 assert.equal(g.lyra.actions,0);
 const declined=structuredClone(g),decline=W.state(declined).pending.find(Coordinated.isChoice);
 assert.equal(Coordinated.answer(declined,decline,'decline'),true);
 assert.equal(Coordinated.current(declined),null);
 assert.equal(A.arcaneBallistaExhausted(declined,ally),false);
 const unavailable=structuredClone(g),stale=W.state(unavailable).pending.find(Coordinated.isChoice);
 A.exhaustArcaneBallista(unavailable,ally);
 assert.equal(Coordinated.answer(unavailable,stale,'source'),false);
 assert.equal(Coordinated.answer(g,choice,'source'),true);
 assert.deepEqual(A.arcaneBallistaPlan(g,ally,{basic:true,tileKey:'2,0'}),{copy:'EQ058:copy:coordinated-test-ballista'});
 assert.equal(Coordinated.current(g).enemyId,'source');
});

for(const wearer of ['Aldric','Lyra'])test(`EQ058 Heroic Charge moves and Inspires ${wearer} while their Exhausted Ballista cannot fire`,()=>{
 const A=require('../public/enemy-hero-attack-v1074.js'),Charge=require('../public/heroic-charge-1061.js');
 const {g,enemy}=fixture('E001','Q003'),card={id:Charge.cardId,uid:'heroic-charge-printed-card'};
 g.lyra.x=0;g.lyra.actions=0;g.heroHand=[card];
 g.tiles['0,0'].enemies=[];g.tiles['1,0'].enemies=[enemy];
 g.equipped={[wearer]:{Weapon:'EQ058'}};
 A.exhaustArcaneBallista(g,wearer);
 const paid=Charge.start(g,'Aldric',{id:'charge-eq058-move',cardUid:card.uid,allies:['Lyra'],destination:'1,0'},{turnHero:'Aldric'});
 assert.equal(paid.cost,2);
 for(const hero of ['Aldric','Lyra']){
  assert.equal(W.key(W.S.position(g,hero)),'1,0');
  const unit=W.S.body(g,hero);
  assert.ok(W.S.has(unit,'Inspired')||unit.inspired);
  assert.equal(unit.actions,hero==='Aldric'?1:0);
 }
 const charge=Charge.current(g),chooser=wearer==='Aldric'?'Lyra':'Aldric';
 const choice=W.state(g).pending.find(Charge.isChoice);
 assert.equal(choice.targetId,chooser);
 assert.deepEqual(Charge.targets(g,charge,wearer),[]);
 assert.deepEqual(choice.options.map(option=>option.id),['source','decline']);
 assert.equal(Charge.answer(g,choice,'decline'),true);
 assert.equal(Charge.current(g),null);
 assert.equal(A.arcaneBallistaExhausted(g,wearer),true);
 assert.equal(enemy.hp,C.get('E001').hp);
});

test('Fortress Plate adds exactly one Armor against two living Enemies sharing the wearer’s Location',()=>{
 const {g,enemy}=fixture('E010','Q003');
 g.equipped={Aldric:{Armor:'EQ093'}};
 g.baseArmor=5;
 const spare={...C.get('E003'),enemyId:'E003',roomEnemyId3301:'spearman',conditions:[]};
 const armor=()=>W.context(g,enemy).heroes.find(hero=>hero.id==='Aldric').armor;
 g.tiles['1,0'].enemies.push(spare);
 assert.equal(armor(),5);
 g.tiles['1,0'].enemies.pop();
 g.tiles['0,0'].enemies.push(spare);
 assert.equal(armor(),6);
 assert.equal(W.context(g,enemy).heroes.find(hero=>hero.id==='Lyra').armor,0);
 // Load the normal equipment Armor adapter without a browser process.
 const vm=require('node:vm'),fs=require('node:fs');
 const browser={g,ascEnemyWorld1074:W,equipmentArmor:()=>5,heroHasEquipped:(hero,id)=>g.equipped?.[hero]?.Armor===id,useConsumable(){},runtimeHeroAttackEnemy(){},
  document:{readyState:'complete',documentElement:{dataset:{}},querySelector:()=>null},
  setTimeout(callback,delay){if(delay===60)callback()},setInterval(){}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../public/equipment-loot-parity-33612.js'),'utf8'),browser);
 assert.equal(browser.equipmentArmor('Aldric'),6);
 assert.equal(W.normalHero(g,'Aldric',{heroStats:()=>({armor:browser.equipmentArmor('Aldric')})}).armor,6);
 g.tiles['0,0'].enemies.push({...C.get('E002'),enemyId:'E002',roomEnemyId3301:'archer',conditions:[]});
 assert.equal(browser.equipmentArmor('Aldric'),6);
 g.tiles['0,0'].enemies.pop();
 g.equipped.Aldric.Armor=null;
 assert.equal(armor(),5);
 g.equipped.Aldric.Armor='EQ093';
 spare.hp=0;
 assert.equal(armor(),5);
 assert.equal(browser.equipmentArmor('Aldric'),5);
});

test('Fortress Plate blocks the printed Push and Pull effects during direct Enemy resolution',()=>{
 for(const {id,ability,pull} of [
  {id:'E010',ability:'CrushingBlow'},{id:'E024',ability:'BoarCharge'},{id:'E032',ability:'CrushingCommand'},
  {id:'E060',ability:'ReelIn',pull:true},{id:'E103',ability:'ChainLash',pull:true},
 ]){
  for(const armor of ['EQ093',null]){
   const {g,enemy}=fixture(id,'Q003');
   g.partyHeroes=['Aldric'];
   g.equipped={Aldric:{Armor:armor}};
   const logs=[];
   const options={log:line=>logs.push(line)};
   let plan;
   if(!pull){
    const target=W.normalHero(g,'Aldric');
    if(id==='E024')enemy.enemyState1074={moved:2};
    W.apply(g,{type:'damage',targetId:'Aldric',sourceUid:W.uid(g,enemy),amount:1,ability},options);
    assert.equal(g.hp,39);
    plan=W.run(g,enemy,'afterDamage',[target,1],options);
   }else{
    g.tiles['0,0'].enemies.pop();
    g.tiles['1,0'].enemies.push(enemy);
    plan=W.activationStart(g,enemy,options);
   }
   const effect=plan.effects.find(row=>row.ability===`${id}.${ability}`&&row.type==='moveHero');
   assert.equal(effect?.toKey,'1,0');
   assert.equal(g.hero.x,armor?0:1);
   assert.equal(logs.some(line=>line.includes('Immovable')),!!armor);
  }
 }
 const {g,enemy}=fixture('E125','Q003');
 g.equipped={Aldric:{Armor:'EQ093'}};
 assert.equal(W.apply(g,{type:'moveHero',targetId:'Aldric',fromKey:'0,0',toKey:'1,0',forced:true,
  sourceId:'E125',sourceUid:W.uid(g,enemy),ability:'E125.SolarGravity'}),true);
 assert.equal(g.hero.x,1);
});

test('EQ027 Earthquake damages the revealed open connected group and spends one Encounter use',()=>{
 const {g,enemy}=fixture('E001','Q003'),hero='Aldric',ability=W.earthquake1061;
 g.equipped={Aldric:{Weapon:'EQ027'},Lyra:{}};
 g.activeEncounter320={token:'earthquake-first'};
 enemy.encounterToken='earthquake-first';
 enemy.hp=9;
 enemy.armor=13;
 const add=(id,hp,conditions=[])=>({...structuredClone(enemy),roomEnemyId3301:id,hp,max:hp,conditions});
 const adjacent=add('adjacent',8,['Ward']),fallen=add('fallen',2);
 const distant=add('distant',12),blocked=add('blocked',13),hidden=add('unrevealed',14);
 g.tiles['1,0'].enemies=[adjacent,fallen];
 g.tiles['1,0'].edges.E=true;
 g.tiles['2,0']={id:'L007',edges:{W:true},enemies:[distant]};
 g.tiles['0,0'].edges.N={blocked:true};
 g.tiles['0,-1']={id:'L004',edges:{S:true},enemies:[blocked]};
 g.tiles['0,0'].edges.S=true;
 g.tiles['0,1']={id:'L008',edges:{N:true},revealed:false,enemies:[hidden]};
 const ready=ability.ready(g,hero),before=structuredClone(g);
 assert.deepEqual(ready.targets,['source','adjacent','fallen']);
 assert.match(ability.cast(g,hero,{...ready,targets:[...ready.targets,'distant']}).error,/in-range Enemies/);
 assert.deepEqual(g,before);
 const used=ability.cast(g,hero,ready,{commandId:'quake',d6:()=>1});
 assert.deepEqual(used.earthquake,{tileKey:'0,0'});
 assert.deepEqual(used.enemyDamage.map(({tileBefore,hpAfter,removed})=>[tileBefore,hpAfter,removed]),
  [['0,0',6,false],['1,0',5,false],['1,0',0,true]]);
 assert.equal(W.S.has(enemy,'Knocked Down'),true);
 assert.equal(W.S.has(adjacent,'Ward'),false);
 assert.equal(W.S.has(adjacent,'Knocked Down'),false);
 assert.equal(W.S.has(fallen,'Knocked Down'),false);
 assert.deepEqual([distant.hp,blocked.hp,hidden.hp],[12,13,14]);
 assert.equal(g.actions,before.actions);
 assert.equal(ability.ready(g,hero),null);
 const saved=structuredClone(g);
 delete saved.earthquake1061;
 ability.preserve(g,saved);
 assert.equal(ability.ready(saved,hero),null);
 saved.equipped={Aldric:{},Lyra:{Weapon:'EQ027'}};
 assert.equal(ability.ready(saved,'Lyra'),null);
 saved.activeEncounter320.token='earthquake-next';
 for(const {en} of W.all(saved))en.encounterToken='earthquake-next';
 assert.ok(ability.ready(saved,'Lyra'));
});

test('EQ027 Unstoppable prevents actual Boar Charge and Reel In while wielded, including Knocked Down',()=>{
 for(const [id,ability] of [['E024','BoarCharge'],['E060','ReelIn']]){
  for(const wielded of ['equipped','disarmed','unequipped']){
   const {g,enemy}=fixture(id,'Q003'),hero='Aldric',logs=[];
   g.partyHeroes=[hero];
   g.equipped={[hero]:{Weapon:wielded==='unequipped'?'EQ008':'EQ027'}};
   if(wielded==='disarmed')g.conditions=['Disarmed'];
   const options={log:line=>logs.push(line)};
   const damage={type:'damage',targetId:hero,sourceUid:W.uid(g,enemy),amount:1,ability};
   let plan;
   if(id==='E024'){
    enemy.enemyState1074={moved:2};
    W.apply(g,damage,options);
    plan=W.run(g,enemy,'afterDamage',[W.normalHero(g,hero),1],options);
    assert.equal(g.hp,39);
   }else{
    g.tiles['0,0'].enemies=[];
    g.tiles['1,0'].enemies=[enemy];
    plan=W.activationStart(g,enemy,options);
   }
   assert.ok(plan.effects.some(row=>row.ability===id+'.'+ability&&row.type==='moveHero'));
   assert.equal(g.hero.x,wielded==='equipped'?0:1);
   assert.equal(logs.some(line=>line.includes('Unstoppable')),wielded==='equipped');
   const status=W.apply(g,{type:'status',targetId:hero,status:'Knocked Down',sourceUid:W.uid(g,enemy),ability},options);
   assert.equal(status,wielded!=='equipped');
   assert.equal(W.S.has(g,'Knocked Down'),wielded!=='equipped');
  }
 }
 const {g,enemy}=fixture('E125','Q003');
 g.equipped={Aldric:{Weapon:'EQ027'}};
 assert.equal(W.apply(g,{type:'moveHero',targetId:'Aldric',fromKey:'0,0',toKey:'1,0',forced:true,
  sourceId:'E125',sourceUid:W.uid(g,enemy),ability:'E125.SolarGravity'}),true);
 assert.equal(g.hero.x,1);
});

test('EQ027 leaves Savage Pounce damage intact while preventing the Dire Wolf’s Knocked Down',()=>{
 for(const weapon of ['EQ027','EQ008']){
  const {g,enemy}=fixture('E021','Q004'),hero='Aldric';
  g.equipped={[hero]:{Weapon:weapon}};
  enemy.enemyState1074={moved:2};
  const sourceUid=W.uid(g,enemy),ability='E021.SavagePounce';
  assert.equal(W.apply(g,{type:'damage',targetId:hero,sourceUid,amount:2,ability}),true);
  const plan=W.run(g,enemy,'afterDamage',[W.normalHero(g,hero),2]);
  assert.ok(plan.effects.some(effect=>effect.status==='Knocked Down'&&effect.ability===ability));
  assert.equal(g.hp,38);
  assert.equal(W.S.has(g,'Knocked Down'),weapon!=='EQ027');
 }
});

test('Warg-Hunter Crossbow applies Beast Bolt only to the wearer’s Attack against a printed Beast',()=>{
 const {g,enemy}=fixture('E029','Q003');
 g.equipped={Aldric:{Weapon:'EQ114'}};
 const named={...C.get('E001'),enemyId:'E001',name:'Pretend Beast',traits:'Beast',conditions:[]};
 const printedTrait={...C.get('E013'),enemyId:'E013',conditions:[]};
 g.tiles['0,0'].enemies.push(named,printedTrait);
 for(const target of [enemy,named,printedTrait]){
  const frame={attackerId:'Aldric',attackerKind:'hero',isAttack:true};
  const base=W.enemyArmor(g,target,{...frame,isAttack:false});
  assert.equal(W.enemyArmor(g,target,frame),base-Number(target!==named));
  assert.equal(W.enemyArmor(g,target,{...frame,equipmentRider1061:true}),base);
  assert.equal(W.enemyArmor(g,target,{...frame,attackerId:'Lyra'}),base);
 }
});

test('Warg-Hunter Crossbow counts resolved Attack frames and resets on the wearer’s actual next turn',()=>{
 const {g,enemy}=fixture('E029','Q003');
 g.equipped={Aldric:{Weapon:'EQ114'}};
 const second={...C.get('E001'),enemyId:'E001',roomEnemyId3301:'secondary',conditions:[]};
 g.tiles['0,0'].enemies.push(second);
 const fire=(game,target,frameId,amount=1,extra={})=>W.damageEnemy(game,target,amount,
  {attackerId:'Aldric',attackerKind:'hero',isAttack:true,...extra},{wargHunterAttackId:frameId});
 fire(g,enemy,'first');
 fire(g,second,'first');
 assert.equal(W.wargHunterAttackBlocked(g,'Aldric'),false);
 fire(g,enemy,'direct-rider',1,{isAttack:false,equipmentRider1061:true});
 assert.equal(W.wargHunterAttackBlocked(g,'Aldric'),false);
 assert.equal(fire(g,enemy,'second',0).damage,0);
 assert.equal(W.wargHunterAttackBlocked(g,'Aldric'),true);
 const saved=JSON.parse(JSON.stringify(g)),target=saved.tiles['0,0'].enemies[0];
 const before=JSON.stringify(saved);
 assert.equal(fire(saved,target,'third').error,W.wargHunterSlowReload);
 assert.equal(JSON.stringify(saved),before);
 saved.activeHero='Lyra';
 assert.equal(W.wargHunterAttackBlocked(saved,'Aldric'),false);
 saved.activeHero='Aldric';
 assert.equal(W.wargHunterAttackBlocked(saved,'Aldric'),true);
 saved.heroAbilityRuntime3362={counters:{'turn:Aldric':2}};
 W.S.heroStart(saved,'Aldric',{token:W.S.activationToken(saved,'Aldric')});
 assert.equal(W.wargHunterAttackBlocked(saved,'Aldric'),false);
 assert.equal(fire(saved,target,'next-turn').damage,1);
});

test('EQ114 follows the current Hero turn for an allied Attack and keeps Enemy activations separate',()=>{
 const {g,enemy}=fixture('E001','Q003');
 g.equipped={Aldric:{Weapon:'EQ114'}};
 g.activeHero='Lyra';
 const strike=id=>W.damageEnemy(g,enemy,0,{attackerId:'Aldric',attackerKind:'hero',isAttack:true,eventId:id});
 assert.equal(strike('ally-grant-1').error,undefined);
 assert.equal(strike('ally-grant-2').error,undefined);
 assert.equal(strike('ally-grant-3').error,W.wargHunterSlowReload);
 const allyTurn=g.enemyRules1074.receipts.wargHunter1061.Aldric.turn;
 assert.equal(allyTurn,W.S.activationToken(g,'Lyra'));
 g.phase='Enemy Phase';
 assert.equal(strike('enemy-activation-reaction').error,undefined);
 assert.equal(g.enemyRules1074.receipts.wargHunter1061.Aldric.turn,allyTurn);
 g.phase='Hero Phase';g.activeHero='Aldric';
 assert.equal(strike('new-owner-turn').error,undefined);
 assert.equal(g.enemyRules1074.receipts.wargHunter1061.Aldric.turn,W.S.activationToken(g,'Aldric'));
 assert.deepEqual(g.enemyRules1074.receipts.wargHunter1061.Aldric.attacks,['new-owner-turn']);
});

test('EQ088 applies −1 Attack to Common, Elite and Boss Goblins targeting the wearer without changing Armor',()=>{
 for(const enemyId of ['E001','E006','E010','E020']){
  const {g,enemy}=fixture(enemyId,'Q003');
  const printedGoblin=enemyId!=='E020';
  enemy.name=printedGoblin?'Unknown Masked Attacker':'Goblin Decoy';
  enemy.traits=printedGoblin?'Beast':'Goblin';
  const modifier=hero=>W.attackMods(g,enemy,hero,{preview:true,isAttack:true}).attackBonus;
  const wearer=modifier('Aldric'),ally=modifier('Lyra');
  const armor=W.normalHero(g,'Aldric').armor;
  g.equipped={Aldric:{Armor:'EQ088'}};
  assert.equal(modifier('Aldric'),wearer-Number(printedGoblin),enemyId);
  assert.equal(modifier('Lyra'),ally,enemyId);
  assert.equal(W.normalHero(g,'Aldric').armor,armor,enemyId);
 }
});

test('EQ088 Stand Firm blocks the typed Common Goblin Push while preserving Pull and other Enemy movement',()=>{
 for(const {id,kind,variant,equipped=true,blocked=false} of [
  {id:'E001',kind:'Push',blocked:true},
  {id:'E001',kind:'Push',equipped:false},
  {id:'E001',kind:'Push',variant:'Elite'},
  {id:'E001',kind:'Pull'},
  {id:'E001',kind:'Move'},
  {id:'E006',kind:'Push'},
  {id:'E020',kind:'Push'},
 ]){
  for(const method of [W.apply,W.moveUnit]){
   const {g,enemy}=fixture(id,'Q003'),log=[];
   if(variant)enemy.variant1074=variant;
   g.equipped={Aldric:{Armor:equipped?'EQ088':null}};
   const sourceUid=W.uid(g,enemy);
   const result=method(g,{type:'moveHero',targetId:'Aldric',fromKey:'0,0',toKey:'1,0',forced:true,
    sourceId:id,sourceUid,ability:`${id}.${kind}`},{log:line=>log.push(line)});
   assert.equal(result,!blocked);
   assert.equal(g.hero.x,blocked?0:1);
   assert.equal(log.some(line=>line.includes('Stand Firm')),blocked);
  }
 }
});

test('campaign defeat receipts count printed Goblins and feed recipe requirements without replay',()=>{
 const {g,enemy}=fixture('E001','Q003');
 const newEnemy=(id,uid,extra={})=>({...C.get(id),enemyId:id,roomEnemyId3301:uid,conditions:[],...extra});
 const sameName=newEnemy('E001','second'),captain=newEnemy('E006','captain'),wolf=newEnemy('E020','wolf');
 const summon=newEnemy('E001','summon',{summoned1074:true,noLoot1074:true});
 g.tiles['0,0'].enemies.push(sameName,captain,wolf,summon);
 const kill=target=>assert.equal(W.damageEnemy(g,target,target.hp,{attackerId:'Aldric',isAttack:true}).defeated,true);
 kill(enemy);
 kill(sameName);
 kill(summon);
 kill(wolf);
 assert.equal(W.recordCraftingDefeat(g,enemy),false);
 assert.equal(g.campaign.goblinDefeatCount,2);
 assert.deepEqual(g.campaign.defeatedEnemyNames,['Goblin Raider','Wolf']);

 const candidate=targetCount=>({
  ...g,campaign:{...g.campaign,downtime:true,masterworksDowntime1061:true,masterworksDowntimeAuthority1061:'q024',
   professionMastery3280:{Blacksmithing:2},lastQuestOutcome:{quest:'Q003',outcome:'Completed',day:1},
   downtimeActivityToken3252:'Q003:1:Completed',downtimeActivities3252:{Aldric:{type:'Craft'}},goblinDefeatCount:targetCount},
  tiles:{'0,0':{id:'L088',name:'Ironhaven',revealed:true,enemies:[]}},gold:100,lootDeck:[],lootDiscard:[],equipmentDecks:{Uncommon:['EQ101','EQ079']},
  inventory:{Aldric:[['LT072',3],['LT049',1],['LT073',1]].map(([id,qty])=>({key:'loot:'+id,kind:'loot',id,qty}))},
 });
 assert.match(crafting.craftState(candidate(g.campaign.goblinDefeatCount),'Aldric','CR052').error,/Defeat at least 3 Goblins/);
 kill(captain);
 assert.equal(g.campaign.goblinDefeatCount,3);
 assert.deepEqual(g.campaign.defeatedEnemyNames,['Goblin Raider','Wolf','Goblin Captain']);
 const ready=candidate(g.campaign.goblinDefeatCount);
 const result=crafting.craft(ready,'Aldric','CR052');
 assert.equal(result.goldSpent,55);
 assert.deepEqual(ready.lootDiscard,['LT072','LT072','LT072','LT049','LT073']);
 assert.deepEqual(ready.equipmentDecks.Uncommon,['EQ079']);
 assert.deepEqual(ready.inventory.Aldric,[{key:'equipment:EQ101',kind:'equipment',id:'EQ101',qty:1}]);
});
test('Trophy Hunter awards the equipped owner once per printed Goblin Encounter across save and stale merge',()=>{
 const {g,enemy}=fixture('E001','Q003');
 Object.assign(g,{gold:40,equipped:{Aldric:{Accessory:['EQ101']},Lyra:{Accessory:[]}}});
 const first=enemy.encounterToken='first-travel';
 const addEnemy=(id,uid,extra={})=>{
  const target={...C.get(id),enemyId:id,roomEnemyId3301:uid,conditions:[],encounterToken:first,...extra};
  g.tiles['0,0'].enemies.push(target);
  return target;
 };
 const lethal=(target,attackerId='Aldric',attackerKind='hero')=>{
  assert.equal(W.damageEnemy(g,target,target.hp,{attackerId,attackerKind,isAttack:true}).defeated,true);
 };
 lethal(addEnemy('E020','wolf',{name:'Governor Goblin',type:'Goblin'}));
 lethal(addEnemy('E003','lyra-target'),'Lyra');
 lethal(addEnemy('E003','hazard-target'),'Aldric','environment');
 lethal(addEnemy('E023','summon',{summoned1074:true,noLoot1074:true}));
 assert.equal(g.gold,40);
 lethal(enemy);
 assert.equal(g.gold,45);
 const used=JSON.parse(JSON.stringify(g));
 assert.deepEqual(Object.values(used.trophyHunter1061.defeats),[{hero:'Aldric',enemyId:'source'}]);
 const stale=structuredClone(used);
 delete stale.trophyHunter1061;
 W.preserveTrophyHunter(used,stale);
 assert.deepEqual(stale.trophyHunter1061,used.trophyHunter1061);
 lethal(addEnemy('E003','second'));
 assert.equal(g.gold,45);
 lethal(addEnemy('E003','new-travel',{encounterToken:'second-travel',summoned1074:true}));
 assert.equal(g.gold,50);
 assert.equal(Object.keys(g.trophyHunter1061.defeats).length,2);
});
test('Holy Strike augments one Blessed Morningstar weapon hit against a printed Undead target before defenses',()=>{
 const {g,enemy}=fixture('E041','Q013');
 g.equipped={Aldric:{Weapon:'EQ024'}};
 enemy.conditions=[{name:'Barrier',remaining:2}];
 const hp=enemy.hp;
 // Ordinary Armor was already subtracted by the weapon attack.
 const attack={attackerId:'Aldric',isAttack:true,weaponAttack:true};
 const first=W.damageEnemy(g,enemy,3,attack);
 assert.equal(first.incoming,5);
 assert.equal(first.damage,3);
 assert.equal(enemy.hp,hp-3);
 assert.equal(enemy.conditions.length,0);
 assert.equal(W.damageEnemy(g,enemy,3,attack).damage,5);
});
test('Holy Strike uses the printed type or trait and requires a living armed attacker with a Morningstar weapon hit',()=>{
 const weaponHit={attackerId:'Aldric',isAttack:true,weaponAttack:true};
 for(const {label,id='E041',hands={Weapon:'EQ024'},attack=weaponHit,conditions=[],amount=2,bonus=0} of [
  {label:'Drowned with Undead trait',id:'E088',bonus:2},
  {label:'Drowned Spirit without Undead trait',id:'E094'},
  {label:'nonqualifying Goblin',id:'E001'},
  {label:'different main Weapon',hands:{Weapon:'EQ021'}},
  {label:'spare Offhand',hands:{Weapon:'EQ021',Offhand:'EQ024'}},
  {label:'disarmed Hero',conditions:['Disarmed']},
  {label:'spell Attack',attack:{...weaponHit,weaponAttack:false,damageType:'Arcane'}},
  {label:'direct damage',attack:{...weaponHit,isAttack:false}},
  {label:'unattributed damage',attack:{...weaponHit,attackerId:null}},
  {label:'zero damage before enemy defenses',amount:0},
 ]){
  const {g,enemy}=fixture(id,'Q013');
  g.equipped={Aldric:hands};
  g.conditions=conditions;
  assert.equal(W.damageEnemy(g,enemy,amount,attack).incoming,amount+bonus,label);
 }
});
test('Steel Dagger adds damage once on the Weapon hit only with a living allied Hero at the target',()=>{
 const attack={attackerId:'Lyra',isAttack:true,weaponAttack:true};
 for(const {label,hands={Weapon:'EQ038'},allyX=0,allyHp=12,health=8,conditions=[],hit=attack,amount=3,bonus=0} of [
  {label:'main Weapon, living ally',bonus:2},
  {label:'Armor absorbed the base Weapon damage',amount:0,bonus:2},
  {label:'Offhand, living ally',hands:{Weapon:'EQ037',Offhand:'EQ038'},bonus:2},
  {label:'ally at a different Location',allyX:1},
  {label:'Downed Hero at the target',allyHp:0},
  {label:'carried Dagger',hands:{Weapon:'EQ037'}},
  {label:'Disarmed attacker',conditions:['Disarmed']},
  {label:'Downed attacker',health:0},
  {label:'spell Attack',hit:{...attack,weaponAttack:false,damageType:'Arcane'}},
  {label:'direct damage',hit:{...attack,isAttack:false}},
  {label:'separate equipment damage',hit:{...attack,equipmentRider1061:true}},
 ]){
  const {g,enemy}=fixture('E001','Q003');
  g.equipped={Lyra:hands};g.inventory={Lyra:label==='carried Dagger'?[{id:'EQ038',kind:'equipment',qty:1}]:[]};
  Object.assign(g.hero,{x:allyX});g.hp=allyHp;
  Object.assign(g.lyra,{x:0,hp:health,conditions});
  Object.assign(enemy,{hp:40,max:40,conditions:[{name:'Barrier',remaining:1}]});
  const resolved=W.damageEnemy(g,enemy,amount,hit);
  const damage=Math.max(0,amount+bonus-1);
  assert.equal(resolved.incoming,amount+bonus,label);
  assert.equal(resolved.damage,damage,label);
  assert.equal(enemy.hp,40-damage,label);
 }
});
test('Ancient Ward reduces only Undead and Demonic Enemy attacks made from Forgotten Shrine',()=>{
 for(const {id,type,penalty} of [
  {id:'E040',penalty:1},
  {id:'E088',penalty:1},
  {id:'E001',penalty:0},
  {id:'E040',type:'Demonic',penalty:1},
 ]){
  const {g,enemy}=fixture(id,'Q003');
  if(type){
   delete enemy.id;
   delete enemy.enemyId;
   enemy.name='Demonic test Enemy';
   enemy.type=type;
   enemy.traits=[];
  }
  const attackBonus=()=>W.attackMods(g,enemy,'Aldric',{preview:true}).attackBonus;
  const baseline=attackBonus();
  g.tiles['0,0'].id='L011';
  assert.equal(attackBonus(),baseline-penalty,`${type||id} at the shrine`);
  g.tiles['0,0'].enemies.pop();
  g.tiles['1,0'].enemies.push(enemy);
  assert.equal(attackBonus(),baseline,`${type||id} away from the shrine`);
 }
});
test('Cave Entrance reduces Ranged Attack Range in either direction and preserves Reach and True Sight',()=>{
 const {g,enemy}=fixture('E002','Q009');
 g.tiles['0,0'].id='L012';
 const range=(from,to,d)=>{const ctx=W.context(g,enemy);return W.B.attackRange(ctx,ctx.enemy,from,to,d,2)};
 assert.equal(range('0,0','1,0',1),1);
 assert.equal(range('1,0','0,0',1),1);
 assert.equal(range('0,0','0,0',0),1);
 assert.equal(W.B.locationRangedRange(0,g.tiles['0,0'],g.tiles['1,0']),0);
 enemy.conditions.push('True Sight');
 assert.equal(range('0,0','1,0',1),2);
 const reach=fixture('E003','Q009');
 reach.g.tiles['0,0'].id='L012';
 const ctx=W.context(reach.g,reach.enemy);
 assert.equal(W.B.attackRange(ctx,ctx.enemy,'0,0','1,0',1,1),1);
});
test('Echoing Sounds follows the first revealed Enemy for its Round and cannot transfer or reset on reconnect',()=>{
 const {g,enemy}=fixture('E002','Q009'),other={...structuredClone(enemy),roomEnemyId3301:'second'};
 const entrance=g.tiles['0,0'];entrance.id='L012';entrance.revealed=false;
 assert.equal(W.caveEnemyRevealed(g,entrance,enemy),false);
 entrance.revealed=true;entrance.enemies.push(other);
 const echoDelta=(game,en)=>{const withoutEcho=structuredClone(game);delete withoutEcho.enemyRules1074?.caveEcho1061;return W.attackMods(game,en,'Aldric',{preview:true}).attackBonus-W.attackMods(withoutEcho,W.find(withoutEcho,en.roomEnemyId3301).en,'Aldric',{preview:true}).attackBonus};
 assert.equal(W.caveEnemyRevealed(g,entrance,enemy),true);
 assert.equal(W.caveEnemyRevealed(g,entrance,other),false);
 assert.equal(echoDelta(g,enemy),1);
 assert.equal(echoDelta(g,other),0);
 entrance.enemies.shift();g.tiles['1,0'].enemies.push(enemy);
 const saved=structuredClone(g),restored=W.find(saved,'source').en;
 assert.equal(echoDelta(saved,restored),1);
 saved.round++;
 assert.equal(echoDelta(saved,restored),0);
 assert.equal(W.caveEnemyRevealed(saved,saved.tiles['0,0'],W.find(saved,'second').en),false);
});
test('Crown Strain shares the existing start-of-Round Quest receipt and never increments twice',()=>{
 const {g,enemy}=fixture('E049');W.phaseStart(g);assert.equal(g.campaign.genericQuest.counters.haleStrain,1);assert.equal(enemy.enemyState1074.crownStrain,1);
 g.round=2;W.phaseStart(g);assert.equal(g.campaign.genericQuest.counters.haleStrain,2);assert.equal(g.campaign.genericQuest.flags.haleStrainRound,2);W.phaseStart(g);assert.equal(g.campaign.genericQuest.counters.haleStrain,2);
});
test('Hale transforms at the printed half-Health threshold while preserving Crown Wards',()=>{
 const {g,enemy}=fixture('E049');const out=W.damageEnemy(g,enemy,99,{isAttack:true,attackerId:'Aldric',eventId:'hale'});assert.equal(out.damage,13);assert.equal(out.defeated,false);
 assert.equal(W.all(g).some(x=>W.enemyId(x.en)==='E049'),false);const sovereign=W.all(g).find(x=>W.enemyId(x.en)==='E050');assert.ok(sovereign);assert.equal(sovereign.en.hp,30);assert.equal(sovereign.en.noXp1074,false);assert.equal(g.campaign.genericQuest.counters.wardHp,6);
});
test('Q024 binds the new Sovereign when a real Hale is pushed out of the Veiled Sanctum',()=>{
 const {g,enemy}=fixture('E049');
 const {campaign,tiles}=g;
 campaign.activeEvent='WE008';
 campaign.questStatus={Q024:'Available'};
 Object.assign(campaign.genericQuest.counters,{wardHp:0,wards:0,wardHealth:[0,0,0]});
 tiles['0,0'].revealed=true;
 tiles['1,0'].revealed=true;
 assert.equal(W.moveUnit(g,{type:'moveEnemy',targetUid:'source',fromKey:'0,0',toKey:'1,0',forced:true},
  {forcedMove:{byHero:true}}),true);
 const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true};
 assert.equal(W.damageEnemy(g,enemy,99,attack).defeated,false);
 assert.equal(tiles['0,0'].enemies.length,0);
 const [sovereign]=tiles['1,0'].enemies;
 assert.equal(W.enemyId(sovereign),'E050');
 assert.deepEqual(campaign.genericQuest.flags.q024Sovereign1061,{uid:W.uid(g,sovereign),site:'0,0'});
 assert.equal(W.damageEnemy(g,sovereign,99,attack).defeated,true);
 assert.equal(W.q024SovereignVictory(g),true);
});
test('Q024 half-Health floor queues one real Sovereign activation, durable through serialization',()=>{
 const {g,enemy}=fixture('E050');const out=W.damageEnemy(g,enemy,99,{isAttack:true,attackerId:'Aldric',eventId:'surge'});assert.equal(out.damage,15);assert.equal(enemy.hp,15);assert.equal(g.campaign.genericQuest.flags.sovereignSurge,true);
 assert.equal(W.state(g).pending.filter(e=>e.type==='immediateActivation').length,1);const saved=structuredClone(g),again=W.find(saved,'source').en;W.damageEnemy(saved,again,9,{isAttack:true,attackerId:'Aldric',eventId:'again'});assert.equal(again.hp,15);assert.equal(W.state(saved).pending.filter(e=>e.type==='immediateActivation').length,1);
 saved.campaign.genericQuest.counters.wardHp=0;W.damageEnemy(saved,again,99,{isAttack:true,attackerId:'Aldric',eventId:'final'});assert.equal(again.hp,0);
});
test('Q036 keeps the authored Wards, transforms Kharvek once, and queues one Heartforged activation after damage',()=>{
 for(const wardsRemain of [false,true]){
  const {g,enemy}=fixture('E067','Q036');
  g.partyHeroes.push('Seraphine','Rowan');
  g.seraphine={x:0,y:0,hp:11};
  g.heroRuntimeStates={Rowan:{x:0,y:0,hp:9}};
  g.tiles['0,0'].id='L124';
  const quest=g.campaign.c34Quest={id:'Q036',flags:{transformed:false},objectives:{'L124#0':{loc:'L124',hp:wardsRemain?1:0,max:2}}};
  const attack={isAttack:true,attackerId:'Aldric',eventId:'forge-lord'};
  const hit=W.damageEnemy(g,enemy,99,attack);
  assert.equal(hit.damage,14);assert.equal(hit.defeated,false);
  assert.equal(quest.flags.transformed,true);
  assert.deepEqual(g.tiles['0,0'].enemies.map(e=>[W.enemyId(e),e.hp]),[['E068',36],['E063',14]]);
  assert.equal(quest.objectives['L124#0'].hp,wardsRemain?1:0);
  W.damageEnemy(g,enemy,9,attack);
  assert.equal(g.tiles['0,0'].enemies.length,2);
  const king=g.tiles['0,0'].enemies[0],id=W.uid(g,king);
  W.damageEnemy(g,king,wardsRemain?99:18,{...attack,eventId:'king'});
  assert.equal(king.hp,18);
  const saved=structuredClone(g),reloaded=W.find(saved,id).en;
  assert.equal(saved.campaign.c34Quest.flags.heartforgedSurge,true);
  W.damageEnemy(saved,reloaded,1,{...attack,eventId:'repeat'});
  assert.equal(reloaded.hp,wardsRemain?18:17);
  assert.equal(W.state(saved).pending.filter(e=>e.type==='immediateActivation'&&e.targetUid===id).length,1);
 }
});
function hollowBloom(id='E086',rootHealth=1){
 const {g,enemy}=fixture(id,'Q048');
 g.tiles['0,0'].id='L161';
 const quest=g.campaign.c34Quest={id:'Q048',flags:{transformed:id==='E087'},objectives:{'L161#0':{loc:'L161',hp:rootHealth,max:2}}};
 return {g,enemy,quest};
}
test('Q048 transforms E086 at 15 Health, honors the E087 Root floor, and resumes its once-only activation',()=>{
 for(const rootsRemain of [false,true])for(const fourHeroes of [false,true]){
  const {g,enemy,quest}=hollowBloom('E086',rootsRemain?1:0);
  if(fourHeroes){
   g.partyHeroes.push('Seraphine','Rowan');
   g.seraphine={x:0,y:0,hp:11};
   g.heroRuntimeStates={Rowan:{x:0,y:0,hp:9}};
  }
  const attack={isAttack:true,attackerId:'Aldric'};
  W.damageEnemy(g,enemy,14,attack);
  assert.equal(enemy.hp,16);
  assert.equal(quest.flags.transformed,false);
  const handoff=W.damageEnemy(g,enemy,100,attack);
  assert.equal(handoff.damage,1);
  assert.equal(handoff.defeated,false);
  assert.equal(quest.flags.transformed,true);
  assert.deepEqual(g.tiles['0,0'].enemies.map(e=>[W.enemyId(e),e.hp]),fourHeroes?[['E087',40],['E080',19]]:[['E087',40]]);
  assert.equal(W.damageEnemy(g,enemy,100,attack).damage,0);
  assert.equal(quest.objectives['L161#0'].hp,Number(rootsRemain));

  const bloom=g.tiles['0,0'].enemies[0],uid=W.uid(g,bloom);
  W.damageEnemy(g,bloom,rootsRemain?100:20,attack);
  assert.equal(bloom.hp,20);
  assert.equal(quest.flags.hollowBloomSurge,true);
  assert.equal(quest.flags.hollowBloomDefeated,undefined);
  const resumed=structuredClone(g),resumedQuest=resumed.campaign.c34Quest,resumedBoss=W.find(resumed,uid).en;
  const surge=()=>W.state(resumed).pending.filter(e=>e.ability==='Q048.HollowBloomSurge'&&e.type==='immediateActivation'&&e.targetUid===uid);
  W.damageEnemy(resumed,resumedBoss,1,attack);
  assert.equal(resumedBoss.hp,rootsRemain?20:19);
  assert.equal(surge().length,1);
  resumedQuest.objectives['L161#0'].hp=0;
  assert.equal(W.damageEnemy(resumed,resumedBoss,100,attack).defeated,true);
  assert.equal(resumedQuest.flags.hollowBloomDefeated,true);
  assert.equal(surge().length,1);
 }
});
test('Q048 Root strikes spend general Actions, pulse once per round, and cut all Blighted or Plant Enemies once',()=>{
 const {g,enemy,quest}=hollowBloom('E087',2);
 enemy.hp=23;
 const colossus={enemyId:'E082',hp:12,max:12,conditions:[],roomEnemyId3301:'plant'};
 const herald={enemyId:'E085',hp:2,max:2,conditions:[],roomEnemyId3301:'blighted'};
 const raider={enemyId:'E001',hp:6,max:6,conditions:[],roomEnemyId3301:'unaffected'};
 g.tiles['1,0'].enemies.push(colossus,herald,raider);
 const args={tileKey:'0,0',rootId:'L161#0'};
 const before=structuredClone(g);
 assert.match(W.resolveQ048Root(g,'Lyra',args).error,/active living Hero/);
 assert.match(W.resolveQ048Root(g,'Aldric',{...args,rootId:'fake'}).error,/existing Bloom Root/);
 assert.deepEqual(g,before);
 g.attackOnlyActions=3;
 assert.match(W.resolveQ048Root(g,'Aldric',args).error,/1 general Action/);
 g.attackOnlyActions=0;
 const first=W.resolveQ048Root(g,'Aldric',args);
 assert.equal(first.lastRoot,false);
 assert.equal(first.afterHp,1);
 assert.equal(g.hp,39);
 assert.equal(g.actions,2);
 const final=W.resolveQ048Root(g,'Aldric',args);
 assert.equal(final.lastRoot,true);
 assert.equal(g.hp,39,'Feeding Pulse fires once in the round');
 assert.equal(g.actions,1);
 assert.equal(quest.flags.bloomRootsSevered,true);
 assert.equal(enemy.hp,20);
 assert.equal(colossus.hp,11,'Thorn Carapace reduces 3 incoming damage');
 assert.deepEqual(g.tiles['1,0'].enemies,[colossus,raider]);
 assert.deepEqual(final.enemyDamage.map(row=>[row.enemyId,row.damage,row.removed]),[['source',3,false],['plant',1,false],['blighted',2,true]]);
 assert.equal(W.state(g).pending.filter(e=>e.ability==='Q048.HollowBloomSurge').length,1);
 assert.match(W.resolveQ048Root(g,'Aldric',args).error,/Health remaining/);
 assert.equal(g.actions,1);
});
test('Q048 handles legacy Maelor duplicates before and after the phase handoff',()=>{
 const first=hollowBloom();
 const extra={...structuredClone(first.enemy),roomEnemyId3301:'extra-maelor'};
 first.g.tiles['1,0'].enemies.push(extra);
 W.damageEnemy(first.g,first.enemy,15);
 assert.deepEqual(W.all(first.g).map(row=>W.enemyId(row.en)),['E087']);
 assert.equal(W.damageEnemy(first.g,extra,50).damage,0);

 const resumed=hollowBloom('E087');
 const leftover={...structuredClone(extra)};
 resumed.g.tiles['1,0'].enemies.push(leftover);
 W.damageEnemy(resumed.g,leftover,50);
 assert.equal(leftover.hp,15,'live Roots still protect every Maelor copy');
 resumed.quest.objectives['L161#0'].hp=0;
 assert.equal(W.damageEnemy(resumed.g,leftover,50).defeated,true);
 assert.deepEqual(W.all(resumed.g).map(row=>W.enemyId(row.en)),['E087']);
 assert.equal(resumed.quest.flags.hollowBloomDefeated,undefined);
});
test('Q048 Heartseed Core is optional, belongs to the party, and its receipt survives stale snapshots',()=>{
 const {g,enemy,quest}=hollowBloom('E087');
 const stale=structuredClone(g);
 g.lyra.hp=39;
 g.partyQuestItems=['LT177'];
 assert.match(W.q048RecoveryEligibility(g,'Lyra').reason,/Destroy every Bloom Root/);
 W.resolveQ048Root(g,'Aldric',{tileKey:'0,0',rootId:'L161#0'});
 const previousActions=g.lyra.actions;
 assert.equal(W.q048RecoveryEligibility(g,'Lyra').ok,true);
 assert.deepEqual(W.recoverQ048Trinket(g,'Lyra'),{cost:0,hero:'Lyra',recovered:1,patchChanged:true});
 assert.equal(g.lyra.hp,40);
 assert.equal(g.lyra.actions,previousActions);
 assert.deepEqual(g.partyQuestItems,['LT177']);
 assert.match(W.recoverQ048Trinket(g,'Aldric').error,/already used/);
 W.damageEnemy(g,enemy,999,{isAttack:true,attackerId:'Aldric'});
 assert.equal(quest.flags.hollowBloomDefeated,true);
 W.preserve(g,stale);
 assert.deepEqual(stale.campaign.c34Quest.objectives,quest.objectives);
 assert.deepEqual(stale.campaign.c34Quest.flags,quest.flags);
});
test('actual Hero attacks persist the attacker preference even when a defense prevents all damage',()=>{
 const {g,enemy}=fixture('E032','Q003');W.damageEnemy(g,enemy,0,{isAttack:true,attackerId:'Lyra',eventId:'zero'});assert.equal(enemy.enemyState1074.lastAttackerId,'Lyra');
 W.damageEnemy(g,enemy,0,{isAttack:false,attackerId:'Aldric',eventId:'hazard'});assert.equal(enemy.enemyState1074.lastAttackerId,'Lyra');
});

test('Shepherd validates the allied Hero surcharge before spending its card, then consumes exactly one Hamstring',()=>{
 const R=require('../public/healing-summons-rules-33627.js'),{g,enemy}=fixture('E020','Q003');
 g.partyHeroes=['Elara','Lyra'];g.lyra.x=0;g.lyra.actions=0;g.heroRuntimeStates={Elara:{x:0,y:0,hp:8,maxHp:10,actions:2,conditions:[],hand:[{id:'H003-016',uid:'shepherd',name:'Shepherd the Faithful'}],discard:[]}};
 W.run(g,enemy,'afterDamage',[W.normalHero(g,'Lyra'),1]);g.tiles['0,0'].enemies=[];
 const args={cardId:'H003-016',cardUid:'shepherd',allyHero:'Lyra',healHero:'Elara',tileKey:'1,0'},before=structuredClone(g),blocked=R.playCard(g,'Elara',args);assert.match(blocked.error,/Lyra needs 1 additional Action/);assert.deepEqual(g,before);
 g.lyra.actions=1;const played=R.playCard(g,'Elara',args);assert.equal(played.error,undefined);assert.equal(g.heroRuntimeStates.Elara.actions,1);assert.equal(g.lyra.actions,0);assert.equal(g.lyra.x,1);assert.equal(W.heroEffects(g,'Lyra','movePenalty').length,0);assert.deepEqual(played.enemyEntries1074.map(e=>e.hero),['Elara','Lyra']);
});
test('card-granted movement respects Suppressing Bolt and triggers Burning Trail entry once',()=>{
 const R=require('../public/healing-summons-rules-33627.js'),{g}=fixture('E061','Q003');g.tiles['0,0'].enemies=[];g.partyHeroes=['Mira'];g.heroRuntimeStates={Mira:{x:0,y:0,hp:8,maxHp:10,actions:3,conditions:[],hand:[{id:'H010-015',uid:'grapple',name:'Grapple Launcher'}],discard:[]}};
 W.apply(g,{type:'suppressFreeMove',targetId:'Mira',sourceId:'E058',sourceUid:'bolt',ability:'E058.SuppressingBolt',duration:'endNextHeroActivation'});
 const args={cardId:'H010-015',cardUid:'grapple',tileKey:'1,0'};assert.match(R.playCard(g,'Mira',args).error,/prevents a free Move/);assert.equal(g.heroRuntimeStates.Mira.actions,3);
 W.state(g).effects=[];W.apply(g,{type:'piece',kind:'BurningTrail',key:'1,0',entryDamage:1,consumeOnEntry:true,sourceId:'E061',sourceUid:'flame',ability:'E061.BurningTrail',duration:'round'});const out=R.playCard(g,'Mira',args);assert.equal(out.error,undefined);assert.equal(g.heroRuntimeStates.Mira.hp,7);assert.equal(W.state(g).pieces.length,0);assert.equal(out.enemyEntries1074.length,1);
});

test('Versatile Grip adds one to the same two-handed melee damage before defenses',()=>{
 const hit={attackerId:'Aldric',isAttack:true,weaponAttack:true,melee:true};
 for(const {hands={Weapon:'EQ009'},attack=hit,conditions=[],remote=false,bonus=0,grip=null} of [
  {bonus:1,grip:'two-handed'},
  {hands:{Weapon:'EQ009',Shield:'EQ078'},grip:'shield'},
  {hands:{Weapon:'EQ009',Offhand:'EQ037'}},
  {hands:{Weapon:'EQ009'},attack:{...hit,ranged:true},grip:'two-handed'},
  {hands:{Weapon:'EQ009'},attack:{...hit,weaponAttack:false},grip:'two-handed'},
  {hands:{Weapon:'EQ009'},attack:{...hit,equipmentRider1061:true},grip:'two-handed'},
  {hands:{Weapon:'EQ009'},remote:true,grip:'two-handed'},
  {hands:{Weapon:'EQ009'},conditions:['Disarmed']},
 ]){
  const {g,enemy}=fixture('E001','Q003');
  g.equipped={Aldric:hands};
  g.conditions=conditions;
  enemy.conditions=[{name:'Barrier',remaining:2}];
  if(remote){g.tiles['0,0'].enemies=[];g.tiles['1,0'].enemies.push(enemy)}
  assert.equal(W.defenderSwordGrip(g,'Aldric'),grip);
  const result=W.damageEnemy(g,enemy,2,attack);
  assert.equal(result.incoming,2+bonus);
  assert.equal(result.damage,bonus);
 }
});

test('Precise Strike uses the true turn and counts every living Enemy in the exact wielder Location',()=>{
 const {g,enemy}=fixture('E001','Q003');
 const hero='Aldric',attack={attackerId:hero,isAttack:true,weaponAttack:true};
 g.equipped={Aldric:{Weapon:'EQ010'}};
 g.roomAuthority3300={turnHero:hero,startSeqByHero:{Aldric:1}};
 const other={...enemy,roomEnemyId3301:'another',conditions:['Hidden']};
 g.tiles['1,0'].enemies=[other];
 assert.equal(W.preciseStrikeTurn(g,other,attack),null);
 g.tiles['0,0'].enemies.push(other);
 g.tiles['1,0'].enemies=[];
 assert.equal(W.preciseStrikeTurn(g,enemy,attack),null);
 other.hp=0;
 assert.equal(W.preciseStrikeTurn(g,enemy,{...attack,weaponAttack:false}),null);
 assert.equal(W.preciseStrikeTurn(g,enemy,{...attack,equipmentRider1061:true}),null);
 g.conditions=['Disarmed'];
 assert.equal(W.preciseStrikeTurn(g,enemy,attack),null);
 g.conditions=[];
 const first=W.preciseStrikeTurn(g,enemy,attack);
 assert.match(first,/:Aldric:1$/);
 assert.equal(W.preciseStrikeDamage(1,1,-4),1);
 assert.equal(W.preciseStrikeDamage(1,1,1),2);
 assert.equal(W.preciseStrikeDamage(0,0,0),1);
 assert.equal(W.preciseStrikeDamage(1,0,0),null);
 W.recordPreciseStrike(g,hero,first);
 const save=structuredClone(g);
 save[W.preciseStrikeField][hero]='untrusted value';
 W.preservePreciseStrike(g,save);
 assert.equal(save[W.preciseStrikeField][hero],first);
 const savedEnemy=save.tiles['0,0'].enemies[0];
 assert.equal(W.preciseStrikeTurn(save,savedEnemy,attack),null);
 save.roomAuthority3300.startSeqByHero.Aldric=2;
 assert.equal(save.round,g.round);
 assert.match(W.preciseStrikeTurn(save,savedEnemy,attack),/:Aldric:2$/);
 W.preservePreciseStrike(g,save,{freshAttempt:true});
 assert.equal(save[W.preciseStrikeField],undefined);
});

function spiritWolfFixture(id='E002'){
 const {g,enemy}=fixture(id,'Q003');
 const wolf={id:'wolf-thorne',type:'wolf',owner:'Thorne',locationKey:'1,0',hp:3,maxHp:3,armor:0,data:{}};
 g.phase='Enemy Phase';
 g.partyHeroes=['Aldric','Thorne'];
 g.heroRuntimeStates={Thorne:{x:1,y:0,hp:0,maxHp:10,conditions:[],spiritWolf32526:{x:1,y:0,hp:3}}};
 g.conditions=['Hidden'];
 g.heroCreatedPieces3294=[wolf];
 return {g,enemy,wolf};
}
test('Spirit Wolf adds a legal ordinary target without changing printed Hero or replacement choices',()=>{
 const {g,enemy,wolf}=spiritWolfFixture();
 const attacks=()=>{const ctx=W.context(g,enemy);return W.A.actionPlan(ctx,W.B.chooseTarget(ctx)).attacks};
 assert.deepEqual(attacks().map(attack=>[attack.targetId,attack.targetKind]),[[wolf.id,'spiritWolf']]);
 assert.equal(W.context(g,enemy).heroes.some(hero=>hero.id===wolf.id),false);
 assert.deepEqual(W.context(g,enemy).blockers,[]);
 g.conditions=[];
 assert.deepEqual(attacks().map(attack=>attack.targetId),['Aldric']);
 g.conditions=['Invisible'];
 assert.deepEqual(attacks().map(attack=>attack.targetId),[wolf.id]);
 g.tiles['1,0'].edges={};
 assert.deepEqual(attacks().map(attack=>attack.targetId),['Aldric']);
 g.conditions=['Hidden'];
 assert.deepEqual(attacks(),[]);
 g.tiles['1,0'].edges={W:true};
 g.tiles['1,0'].faceDown=true;
 assert.deepEqual(attacks(),[]);
 delete g.tiles['1,0'].faceDown;
 wolf.data.encounterToken='expired-encounter';
 assert.deepEqual(attacks(),[]);

 const alternate=spiritWolfFixture('E016');
 alternate.wolf.locationKey='0,0';
 const ctx=W.context(alternate.g,alternate.enemy);
 const plan=W.A.actionPlan(ctx,W.B.chooseTarget(ctx));
 assert.equal(plan.replaceBasic,true);
 assert.deepEqual(plan.attacks,[]);
 assert.ok(plan.effects.some(effect=>effect.kind==='Barricade'));

 const ambush=spiritWolfFixture('E033');
 ambush.wolf.locationKey='0,0';
 const ambushContext=W.context(ambush.g,ambush.enemy);
 const mods=W.A.attackMods(ambushContext,ambushContext.spiritWolf);
 assert.ok(!(mods.abilities||[]).includes('E033.CheapShot'));

 const archer=spiritWolfFixture('E041');
 archer.g.tiles['1,0'].terrain='Open Ground';
 const archerContext=W.context(archer.g,archer.enemy);
 assert.ok(!(W.A.attackMods(archerContext,archerContext.spiritWolf).abilities||[]).includes('E041.Deadeye'));

 const alongsideBone=spiritWolfFixture('E003');
 alongsideBone.g.partyHeroes.push('Mordren');
 alongsideBone.g.heroRuntimeStates.Mordren={x:0,y:0,hp:8,conditions:['Hidden']};
 alongsideBone.g.asc329={bone:{'0,0':1}};
 W.activationStart(alongsideBone.g,alongsideBone.enemy);
 assert.equal(W.resolveSpiritWolfAttack(alongsideBone.g,alongsideBone.enemy,alongsideBone.wolf.id,1),null);
 assert.equal(alongsideBone.wolf.hp,3);
});
test('Spirit Wolf attack applies exact Health and removes its token without changing either Hero',()=>{
 const {g,enemy,wolf}=spiritWolfFixture();
 enemy.conditions=['Weakened'];
 const initial=structuredClone(g);
 W.activationStart(g,enemy);
 const first=W.resolveSpiritWolfAttack(g,enemy,wolf.id,1);
 assert.equal(first.attack,1);
 assert.deepEqual([first.enemyId,first.enemyKey,first.wolfKey,first.before,first.after],['source','0,0','1,0',3,1]);
 assert.equal(wolf.hp,1);
 assert.deepEqual(g.heroRuntimeStates.Thorne.spiritWolf32526,{x:1,y:0,hp:1,pieceId33627:wolf.id});
 W.activationEnd(g,enemy);
 assert.deepEqual(W.spiritWolfPhase(initial,g),{id:wolf.id,before:3,after:1});
 const visible=structuredClone(initial);
 visible.conditions=[];
 const visibleResult=structuredClone(g);
 visibleResult.conditions=[];
 assert.ok(W.spiritWolfPhase(visible,visibleResult).error);
 const unearned=structuredClone(g);
 unearned.spiritWolfHits1061.hits[0].after=0;
 assert.ok(W.spiritWolfPhase(initial,unearned).error);

 g.round++;
 const nextRound=structuredClone(g);
 W.activationStart(g,enemy);
 const final=W.resolveSpiritWolfAttack(g,enemy,wolf.id,1);
 W.activationEnd(g,enemy);
 assert.deepEqual([final.before,final.after],[1,0]);
 assert.deepEqual(W.spiritWolfPhase(nextRound,g),{id:wolf.id,before:1,after:0});
 assert.deepEqual(g.heroCreatedPieces3294,[]);
 assert.equal(g.heroRuntimeStates.Thorne.spiritWolf32526,undefined);
 assert.equal(g.heroRuntimeStates.Thorne.hp,0);
 assert.equal(g.hp,initial.hp);
 assert.equal(W.resolveSpiritWolfAttack(g,enemy,wolf.id,6),null);
});

test('Spirit Wolf takes Scorching Heat from its remaining Health after the Enemy Attack',()=>{
 const {g,enemy,wolf}=spiritWolfFixture();
 g.tiles['1,0'].id='L033';
 enemy.conditions=['Weakened'];
 const starting=structuredClone(g);
 W.activationStart(g,enemy);
 assert.equal(W.resolveSpiritWolfAttack(g,enemy,wolf.id,1).after,1);
 W.activationEnd(g,enemy);
 assert.equal(W.phaseEnd(g),true);
 const heat=W.lavaVentRoundEnd(g);
 assert.deepEqual(heat.wolf,{id:wolf.id,locationKey:'1,0',before:1,after:0});
 const attack=W.spiritWolfPhase(starting,g);
 assert.deepEqual(attack,{id:wolf.id,before:3,after:1});
 assert.equal(W.lavaVentRoundError(starting,g,{spiritWolf:attack}),null);
 const H=require('../public/healing-summons-rules-33627.js');
 H.preserveCanonical(starting,g,{phaseResult:true,spiritWolf:attack});
 assert.deepEqual(g.heroCreatedPieces3294,[]);
 assert.equal(g.heroRuntimeStates.Thorne.spiritWolf32526,undefined);
});

test('EQ028 Forgefire adds one typed Fire point on an equipped Hero Attack',()=>{
 const actor='Aldric',attack={attackerId:actor,attackerKind:'hero',isAttack:true,weaponAttack:true,damageType:'Physical'};
 const damage=(id,{equipped=true,disarmed=false,targetStatus=[],attackPatch={}}={})=>{
  const {g,enemy}=fixture(id,'Q003');
  g.equipped={Aldric:{Weapon:equipped?'EQ028':'EQ003'}};
  g.inventory={Aldric:equipped?[]:[{id:'EQ028',kind:'equipment',key:'equipment:EQ028',qty:1}]};
  if(disarmed)g.conditions.push('Disarmed');
  enemy.conditions=targetStatus;
  const before=enemy.hp;
  const result=W.damageEnemy(g,enemy,2,{...attack,...attackPatch});
  return {damage:before-enemy.hp,reported:result.damage,fire:enemy.enemyState1074?.fireSinceActivation===true};
 };
 assert.deepEqual(damage('E001'),{damage:3,reported:3,fire:true});
 assert.deepEqual(damage('E001',{targetStatus:['Fireproof']}),{damage:2,reported:2,fire:false});
 assert.deepEqual(damage('E061'),{damage:2,reported:2,fire:false});
 assert.deepEqual(damage('E001',{equipped:false}),{damage:2,reported:2,fire:false});
 assert.deepEqual(damage('E001',{disarmed:true}),{damage:2,reported:2,fire:false});
 assert.deepEqual(damage('E001',{attackPatch:{isAttack:false}}),{damage:2,reported:2,fire:false});
 assert.deepEqual(damage('E001',{attackPatch:{equipmentRider1061:true}}),{damage:2,reported:2,fire:false});
});

function furnaceEntryFixture(pressure,conditions=[]){
 const {gameRuntime}=require('./ironspine-survey-fixture.cjs'),runtime=gameRuntime();
 runtime.init('Q031',['Aldric']);
 const authored=id=>({...structuredClone(runtime.LOCS.find(tile=>tile.id===id)),revealed:true,visited:true,enemies:[]});
 const {g}=fixture('E001','Q031');
 Object.assign(g.campaign,{activeEvent:'WE011',c3Instability:pressure});
 Object.assign(g,{hp:8,maxHp:12,conditions,hero:{x:0,y:0},lyra:{x:0,y:0,hp:8,maxHp:8,actions:3,conditions:[]},
  tiles:{'0,0':authored('L109'),'0,-1':authored('L110'),'1,0':authored('L111'),'1,-1':authored('L114'),
   '0,1':authored('L106')}});
 return g;
}

function furnaceMove(g,hero,x,y,options={}){
 const position=W.S.position(g,hero),from=W.key(position);
 Object.assign(position,{x,y});
 return W.heroMoved(g,hero,from,options);
}

test('WE011 uses one qualifying physical Forge or Magma entry per Round across Heroes and saves the entry',()=>{
 const g=furnaceEntryFixture(3);
 assert.equal(W.heroMoved(g,'Aldric','0,0'),false);
 assert.equal(g.enemyRules1074?.receipts.forgeHeat1061,undefined);
 furnaceMove(g,'Aldric',0,-1);
 assert.equal(g.hp,7);
 assert.deepEqual(W.state(g).receipts.forgeHeat1061,{round:1,hero:'Aldric',fromKey:'0,0',to:'0,-1',
  pressure:3,unavoidable:false,damage:1});
 const loaded=JSON.parse(JSON.stringify(g));
 furnaceMove(loaded,'Lyra',1,0);
 assert.equal(loaded.lyra.hp,8);
 assert.equal(W.state(loaded).receipts.forgeHeat1061.hero,'Aldric');
 loaded.round=2;
 furnaceMove(loaded,'Lyra',1,-1,{forced:true});
 assert.equal(loaded.lyra.hp,7);
 assert.deepEqual(W.state(loaded).receipts.forgeHeat1061,{round:2,hero:'Lyra',fromKey:'1,0',to:'1,-1',
  pressure:3,unavoidable:false,damage:1});
});

test('WE011 respects Guarded before unavoidable pressure and resolves Magma Heat before other entry damage',()=>{
 for(const pressure of [3,5,6,7]){
  const g=furnaceEntryFixture(pressure,['Guarded','Protected']);
  g.hero={x:1,y:0};
  W.state(g).pieces.push({id:'printed-fire',kind:'Fire',key:'1,-1',sourceId:'E014',sourceUid:'burner',
   ability:'E014.FireBomb',active:true});
  const messages=[];
  furnaceMove(g,'Aldric',1,-1,{log:message=>messages.push(message)});
  const receipt=W.state(g).receipts.forgeHeat1061;
  assert.equal(receipt.damage,pressure>=6?1:0);
  assert.equal(receipt.unavoidable,pressure>=6);
  assert.match(messages[0],/^Forge Heat: Aldric /);
  assert.ok(W.S.has(g,'Guarded'));
  assert.equal(g.hp,pressure>=6?6:7,'Fire follows Heat and may use the remaining Protected');
  assert.equal(W.S.has(g,'Protected'),false);
 }
});

test('WE011 skips calm entry, Cavern alone and other events while L111 retains its printed high-pressure Burst',()=>{
 for(const [event,pressure,x,y,damage] of [
  ['WE011',2,0,-1,0],['WE011',7,0,1,0],['WE010',7,0,-1,0],['WE011',8,0,-1,0],['WE011',8,1,0,1],
 ]){
  const g=furnaceEntryFixture(pressure,['Guarded']);
  g.campaign.activeEvent=event;
  furnaceMove(g,'Aldric',x,y);
  assert.equal(g.hp,8-damage);
  assert.equal(W.state(g).receipts.forgeHeat1061?.damage,damage||undefined);
 }
});

test('LT170 cancels actual Forge Heat after recorded Q032 and preserves the separate odd-Node protection',()=>{
 const g=furnaceEntryFixture(7,['Guarded']);
 Object.assign(g.campaign,{currentQuest:'Q033',questStatus:{Q032:'Completed'},c34Quest:{
  id:'Q033',flags:{},objectives:{'L115#0':{loc:'L115',hp:1}},
 }});
 g.partyQuestItems=[{id:'LT170',qty:1}];
 g.tiles['0,-1']={...g.tiles['0,-1'],id:'L115',name:'Worldforge Antechamber'};
 furnaceMove(g,'Aldric',0,-1);
 const receipts=W.state(g).receipts;
 assert.equal(g.hp,8);
 assert.equal(receipts.forgeHeat1061.unavoidable,true);
 assert.equal(receipts.forgeHeat1061.damage,0);
 assert.deepEqual(receipts.forgeHeatRegulator1061,{round:1,hero:'Aldric',to:'0,-1',item:'LT170',prevented:1});
 assert.equal(g.campaign.c34Quest.flags.regulatorSurgeRound,undefined);
 const surge=W.resolveQ033Node(g,'Aldric');
 assert.equal(surge.prevented,true);
 assert.equal(g.campaign.c34Quest.flags.regulatorSurgeRound,1);
 assert.equal(g.hp,8);
 assert.deepEqual(g.partyQuestItems,[{id:'LT170',qty:1}]);
 assert.equal(receipts.forgeHeatRegulator1061.round,1);
});

test('LT170 Forge Heat checks real completion, finite custody and priority over optional prevention',()=>{
 for(const [record,item,condition,remaining,used] of [
  ['history','LT170',null,8,true],['completed',{id:'LT170',qty:0},null,7,false],
  ['failed','LT170',null,7,false],['missing','LT170',null,7,false],
  ['completed','LT170','Guarded',8,false],['completed','LT170','Protected',8,true],
 ]){
  const g=furnaceEntryFixture(5,condition?[condition]:[]);
  g.partyQuestItems=[item];
  g.campaign.questStatus={Q032:{completed:'Completed',failed:'Failed'}[record]};
  if(record==='history')g.campaign.history=[{quest:'Q032',outcome:'Completed'}];
  const reconstructed=JSON.parse(JSON.stringify(g));
  furnaceMove(reconstructed,'Aldric',0,-1);
  assert.equal(reconstructed.hp,remaining,record+' '+condition);
  assert.equal(Boolean(W.state(reconstructed).receipts.forgeHeatRegulator1061),used);
  assert.deepEqual(reconstructed.partyQuestItems,[item]);
  if(condition==='Protected')assert.ok(W.S.has(reconstructed,'Protected'));
 }
});

test('EQ031 Phalanx grants exactly one Armor to each living colocated member of a Pike and Spear pair',()=>{
 const {g,enemy}=fixture('E011','Q003');
 g.baseArmor=3;
 Object.assign(g.lyra,{x:0,baseArmor:1});
 g.equipped={Aldric:{Weapon:'EQ031'},Lyra:{Weapon:'EQ029'}};
 const armor=game=>W.context(game,game.tiles['0,0'].enemies[0]).heroes.map(hero=>hero.armor);
 for(const spear of ['EQ029','EQ030','EQ036','EQ111','EQ132']){
  g.equipped.Lyra.Weapon=spear;
  assert.deepEqual(armor(g),[4,2],spear);
 }
 assert.equal(W.normalHero(g,'Aldric',{heroStats:()=>({armor:4})}).armor,4);
 assert.equal(W.normalHero(g,'Lyra',{heroStats:()=>({armor:2})}).armor,2);
 g.equipped.Lyra.Weapon='EQ029';
 assert.deepEqual(armor(JSON.parse(JSON.stringify(g))),[4,2]);
 g.lyra.x=1;
 assert.deepEqual(armor(g),[3,1]);
 g.lyra.x=0;
 g.conditions=['Disarmed'];
 assert.deepEqual(armor(g),[3,1]);
 g.conditions=[];
 for(const state of [{conditions:['Disarmed']},{conditions:[],temporalStasis33611:{}},{conditions:[],hp:0}]){
  const altered=structuredClone(g);
  Object.assign(altered.lyra,state);
  assert.deepEqual(['Aldric','Lyra'].map(hero=>W.normalHero(altered,hero).armor),[3,1]);
 }
 g.equipped.Lyra.Weapon='EQ003';
 g.inventory={Lyra:[{id:'EQ029',key:'equipment:EQ029',kind:'equipment',qty:1}]};
 assert.deepEqual(armor(g),[3,1]);
 g.equipped.Lyra.Weapon='EQ117';
 assert.equal(W.pikePhalanxArmor1061(g,'Aldric'),0);
 assert.equal(W.pikePhalanxArmor1061(g,'Lyra'),0);
 assert.deepEqual(armor(g),[3,2],'Only the Warblade wearer receives its independent Hold Formation Armor.');
 assert.equal(enemy.hp,C.get('E011').hp);
});

for(const quick of [false,true])test(`EQ049 ${quick?'Quick Shot':'Hunter’s Shot'} and Basic Attacks share the same Chain Shot and Static Charge ledgers`,()=>{
 const hero='Rowan',copyId='EQ049',tile='0,0';
 const {g,enemy}=fixture('E001','Q003');
 g.partyHeroes=[hero];g.activeHero=hero;g.equipped={[hero]:{Weapon:'EQ049'}};
 g.heroRuntimeStates={[hero]:{x:0,y:0,hp:8,maxHp:8,actions:3,conditions:[],hand:[],deck:[],discard:[]}};
 enemy.hp=25;enemy.max=25;
 const other={...structuredClone(enemy),roomEnemyId3301:'other'};
 g.tiles[tile].enemies.push(other);
 const start=token=>{
  W.S.heroStart(g,hero,{token,baseActions:3});
  W.heroStart(g,hero,{token});
 };
 const frame={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,weaponId:'EQ049',damageType:'Piercing'};
 const basic={...frame,equipmentCard1061:'BASIC',stormBowBasic1061:{copyId,attackId:'basic'}};
 const cardUid=quick?'held-quick-shot':'held-hunters-shot',proof={copyId,cardUid};
 const shot={...frame,equipmentCard1061:quick?'H005-002':'H005-001',equipmentCardUid1061:cardUid,
  ...(quick?{stormBowCard1061:proof}:{stormBowHunterShot1061:proof})};
 start('opening-shot-turn');
 assert.equal(W.stormBowCardReady1061(g,shot),true);
 assert.equal(W.stormBowCardReady1061(g,{...shot,equipmentCardUid1061:'wrong-copy'}),false);
 if(quick)assert.equal(W.stormBowCardReady1061(g,{...shot,stormBowHunterShot1061:proof}),false);
 const first=W.damageEnemy(g,enemy,3,{...shot,eventId:'opening-card'});
 assert.equal(first.stormBowStaticCharge1061,undefined);
 assert.equal(W.resolveArcLightning(g,tile,enemy,shot,first.damage,'other').damage,1);
 const sameTurn=W.damageEnemy(g,enemy,3,{...basic,eventId:'same-turn-basic'});
 assert.equal(sameTurn.stormBowStaticCharge1061,undefined);
 assert.equal(W.resolveArcLightning(g,tile,enemy,basic,sameTurn.damage),null);
 assert.equal(other.hp,24);
 start('next-actual-turn');
 const next=W.damageEnemy(g,enemy,3,{...basic,eventId:'next-turn-basic'});
 assert.deepEqual(next.stormBowStaticCharge1061,{applied:true});
 assert.equal(W.S.has(enemy,'Staggered'),true);
 assert.equal(W.S.has(other,'Staggered'),false);
 assert.equal(W.resolveArcLightning(g,tile,enemy,basic,next.damage,'other').damage,1);
 assert.equal(W.resolveArcLightning(g,tile,enemy,shot,next.damage),null);
 assert.equal(other.hp,23);
});

test('EQ049 Static Charge distinguishes a legal zero-damage hit, Chain Shot, and consecutive physical targets',()=>{
 const hero='Aldric',copyId='storm-bow-direct';
 const {g,enemy}=fixture('E011','Q003');
 g.equipped={[hero]:{Weapon:'EQ049'}};
 g.equippedInstances1061={[hero]:{Weapon:{id:'EQ049',instanceId:copyId}}};
 enemy.conditions=['Barrier','Ward'];enemy.hp=25;enemy.max=25;
 const other={...structuredClone(enemy),conditions:[],roomEnemyId3301:'different-figure-same-name'};
 g.tiles['0,0'].enemies.push(other);
 const start=token=>{
  W.S.heroStart(g,hero,{token,baseActions:3});
  W.heroStart(g,hero,{token});
 };
 const source={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,weaponId:'EQ049',
  equipmentCard1061:'BASIC',stormBowBasic1061:{attackId:'physical-bow-basic',copyId},damageType:'Piercing'};
 const hit=(target,eventId)=>W.damageEnemy(g,target,1,{...source,eventId});
 start('normal-turn');
 const prevented=hit(enemy,'first-paid-basic');
 assert.equal(prevented.damage,0);
 assert.equal(prevented.stormBowStaticCharge1061,undefined);
 const bothPrevented=hit(enemy,'same-turn-paid-basic');
 assert.equal(bothPrevented.damage,0);
 assert.equal(W.S.has(enemy,'Ward'),true);
 assert.equal(W.S.has(enemy,'Staggered'),false);
 assert.equal(hit(enemy,'third-same-turn').damage,1);
 const rider=W.resolveArcLightning(g,'0,0',enemy,{...source,eventId:'third-same-turn'},1,other.roomEnemyId3301);
 assert.equal(rider.damage,1);
 assert.deepEqual(g.enemyRules1074.receipts.stormBowStatic1061[hero].hits,[{copyId,enemyId:'source'}]);
 start('orb-extra-turn');
 assert.equal(g.round,1);
 assert.equal(hit(other,'real-hit-other').stormBowStaticCharge1061,undefined);
 assert.equal(W.S.has(other,'Staggered'),false);
 const warded=hit(enemy,'next-turn-warded');
 assert.deepEqual(warded.stormBowStaticCharge1061,{applied:false});
 assert.equal(W.S.has(enemy,'Ward'),false);
 assert.deepEqual(hit(enemy,'next-turn-ward-spent').stormBowStaticCharge1061,{applied:true});
 assert.equal(W.S.has(enemy,'Staggered'),true);
 W.S.remove(enemy,'Staggered');
 start('turn-without-an-attack');
 start('turn-after-gap');
 assert.equal(hit(enemy,'after-gap').stormBowStaticCharge1061,undefined);
 assert.equal(W.S.has(enemy,'Staggered'),false);
});
test('EQ049 Chain Shot sends one separate Lightning damage to a different visible Enemy, once per activation',()=>{
 const hero='Aldric',tile='0,0',copyId='physical-storm-bow';
 const {g,enemy}=fixture('E001','Q003');
 g.equipped={[hero]:{Weapon:'EQ049'}};
 g.equippedInstances1061={[hero]:{Weapon:{id:'EQ049',instanceId:copyId}}};
 const second={...structuredClone(enemy),roomEnemyId3301:'other',hp:9,armor:12};
 const hidden={...structuredClone(second),roomEnemyId3301:'hidden',conditions:['Hidden']};
 const distant={...structuredClone(second),roomEnemyId3301:'distant'};
 g.tiles[tile].enemies.push(second,hidden);
 g.tiles['1,0'].enemies.push(distant);
 const form={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,weaponId:'EQ049',
  equipmentCard1061:'BASIC',stormBowBasic1061:{attackId:'actual-paid-basic',copyId},eventId:'primary',damageType:'Piercing'};
 const hit=(damage,target='other',attack=form)=>W.resolveArcLightning(g,tile,enemy,attack,damage,target);
 W.S.heroStart(g,hero,{token:'first-storm-bow-turn',baseActions:3});
 assert.deepEqual(W.arcLightningTargets(g,tile,enemy,form,4),[second]);
 g.equipmentLoot33612={'eq049chain:round':1};
 assert.deepEqual(W.arcLightningTargets(g,tile,enemy,form,4),[]);
 delete g.equipmentLoot33612;
 assert.equal(W.resolveArcLightning(g,tile,enemy,form,0),null);
 assert.match(hit(4,'distant').error,/different living Enemy/);
 assert.match(hit(4,'hidden').error,/different living Enemy/);
 assert.match(hit(4,undefined,{...form,grant:{byHero:'Lyra'}}).error,/different living Enemy/);
 assert.equal(g.enemyRules1074.receipts.stormBowChain1061,undefined);
 const logs=[],actual=W.damageEnemy(g,enemy,3,form);
 const chained=W.resolveArcLightning(g,tile,enemy,form,actual.primaryDamage??actual.damage,'other',{log:entry=>logs.push(entry)});
 assert.deepEqual(chained,{enemyId:'other',tileKey:tile,hpBefore:9,hpAfter:8,damage:1,defeated:false});
 assert.match(logs.join('\n'),/Storm Bow — Chain Shot: .* suffers 1 Lightning Damage\./);
 assert.equal(distant.hp,9);
 const use=g.enemyRules1074.receipts.stormBowChain1061[hero].turn;
 assert.equal(g.equipmentLoot33612['eq049chain:round'],1);
 assert.match(hit(3).error,/different living Enemy/);
 assert.equal(second.hp,8);
 W.S.heroStart(g,hero,{token:'second-storm-bow-turn',baseActions:3,extraTurn:true});
 assert.equal(g.round,1);
 assert.equal(hit(3).damage,1);
 assert.notEqual(g.enemyRules1074.receipts.stormBowChain1061[hero].turn,use);
});

test('H005-002 Quick Shot applies the normal Armor minimum before prevention',()=>{
 const {g,enemy}=fixture('E018','Q012');
 const hero='Rowan';
 g.partyHeroes=[hero];
 g.activeHero=hero;
 g.heroRuntimeStates={[hero]:{x:0,y:0,hp:9,conditions:[]}};
 g.equipped={[hero]:{Weapon:'EQ045'}};
 const site=g.tiles['1,0'];
 site.id='L021';
 g.tiles['0,0'].enemies=[];
 const king=C.get('E032');
 site.enemies=[enemy,{...king,enemyId:king.id,conditions:[]}];
 const attack={attackerId:hero,attackerKind:'hero',isAttack:true,ranged:true,weaponAttack:true,
  equipmentCard1061:'H005-002',damageType:'Piercing'};
 const stats=require('../public/hero-reference-33628.js');
 const gear=require('../public/enemy-hero-attack-v1074.js');
 const value=stats.get(hero).attack+gear.equipment.EQ045.attack-1;
 const armor=W.effectiveEnemyArmor(g,enemy,attack);
 assert.equal(value,4);
 assert.equal(armor,4);
 const incoming=value-armor;
 assert.equal(W.damageEnemy(g,enemy,incoming,{...attack,isAttack:false}).damage,0);
 assert.equal(W.damageEnemy(g,enemy,incoming,attack).damage,1);
 assert.equal(enemy.hp,C.get('E018').hp-1);
 enemy.conditions=['Barrier'];
 assert.equal(W.damageEnemy(g,enemy,incoming,attack).damage,0);
 assert.equal(enemy.hp,C.get('E018').hp-1);
});

test('H005-002 Quick Shot finds only visible Enemies across open, revealed connections',()=>{
 const {g,enemy}=fixture('E001','Q003');
 const hero='Rowan';
 g.partyHeroes=[hero];g.activeHero=hero;
 g.heroRuntimeStates={[hero]:{x:0,y:0,hp:9,conditions:[]}};
 const hidden={...enemy,name:'Hidden Raider',conditions:['Hidden']};
 const stealthed={...enemy,name:'Stealthed Raider',conditions:['Stealth']};
 const distant={...enemy,name:'Third open connection'};
 const blocked={...enemy,name:'Blocked Raider'};
 const closed={...enemy,name:'Closed Raider'};
 const fourth={...enemy,name:'Fourth open connection'};
 const unrevealed={...enemy,name:'Raider behind an unrevealed Location'};
 const light={...enemy,name:'Raider inside Dense Fog'};
 g.tiles={
  '0,0':{id:'L001',edges:{E:1,N:1,S:{open:false}},enemies:[hidden,stealthed]},
  '0,-1':{id:'L001',edges:{S:1,N:1},enemies:[]},
  '0,-2':{id:'L001',edges:{S:1},enemies:[blocked]},
  '0,1':{id:'L001',edges:{N:1,S:1},enemies:[closed]},
  '0,2':{id:'L001',edges:{N:1,S:1},revealed:false,enemies:[]},
  '0,3':{id:'L001',edges:{N:1},enemies:[unrevealed]},
  '1,0':{id:'L001',edges:{W:1,E:1},enemies:[enemy]},
  '2,0':{id:'L001',edges:{W:1,E:1,S:1},enemies:[]},
  '3,0':{id:'L001',edges:{W:1,E:1},enemies:[distant]},
  '4,0':{id:'L001',edges:{W:1},enemies:[fourth]},
  '2,1':{id:'L043',edges:{N:1},enemies:[light]},
 };
 g.blockedConnections={'0,-1>0,-2':true};
 const targets=()=>W.quickShotTargets1061(g,hero).map(({en,key,dist})=>[en.name,key,dist]);
 assert.deepEqual(targets(),[[enemy.name,'1,0',1],[distant.name,'3,0',3]]);
 g.tiles['0,0'].edges.S.open=true;
 delete g.blockedConnections['0,-1>0,-2'];
 assert.equal(targets().some(([name,key,dist])=>name===closed.name&&key==='0,1'&&dist===1),true);
 assert.equal(targets().some(([name,key,dist])=>name===blocked.name&&key==='0,-2'&&dist===2),true);
 assert.equal(targets().some(([name])=>name===unrevealed.name),false);
 assert.deepEqual(W.quickShotTargets1061(g,'Aldric'),[]);
});

test('H011-015 repeated named copies grant one +3 and retain separately named next-Attack bonuses',()=>{
 const {g,hero,unit}=volatileFortress1061();
 unit.hand.push({...unit.hand[0],uid:'physical-volatile-2'});
 unit.nextAttackBonus=2; // A separately named pending effect is already active.
 payVolatileFortress1061(g,hero,unit);
 payVolatileFortress1061(g,hero,unit);
 assert.equal(unit.nextAttackBonus,5);
 assert.equal(unit.volatileMagic1061.bonus,3);
 const hit=W.q010AttackFortress(g,hero,fortressGate1061);
 assert.deepEqual([hit.attack,hit.damage,unit.hp,unit.actions],[9,5,6,0]);
 assert.deepEqual(unit.discard.map(card=>card.uid),['physical-volatile-1','physical-volatile-2']);
});

test('H011-015 legacy double receipts normalize on quote, preserved save, and accepted Attack',()=>{
 const {g,hero,unit}=volatileFortress1061();
 payVolatileFortress1061(g,hero,unit);
 unit.volatileMagic1061.bonus=6;
 unit.nextAttackBonus=8;
 const attackRules=require('../public/enemy-hero-attack-v1074.js');
 assert.equal(attackRules.preview(g,hero,{key:'0,0'}).attackValue,9);
 assert.equal(unit.nextAttackBonus,8);
 const reopened=structuredClone(g),reopenedUnit=W.S.body(reopened,hero);
 W.S.preserveVolatileMagic1061(g,reopened);
 assert.equal(reopenedUnit.nextAttackBonus,5);
 assert.equal(reopenedUnit.volatileMagic1061.bonus,3);
 const hit=W.q010AttackFortress(g,hero,fortressGate1061);
 assert.deepEqual([hit.attack,hit.damage,unit.hp,unit.actions],[9,5,6,1]);
 assert.equal(unit.volatileMagic1061,undefined);
});

test('H011-015 consumes the pending bonus and recoil only when the actual hostile Tribal Totem Attack succeeds',()=>{
 const {g,hero,unit}=volatileFortress1061();
 const {enemy}=fixture('E019','Q012');
 Object.assign(g.campaign,{currentQuest:'Q012',genericQuest:undefined});
 Object.assign(g.tiles['0,0'],{id:'L021',revealed:true,enemies:[enemy]});
 W.activationStart(g,enemy);
 W.activationEnd(g,enemy);
 const [piece]=W.state(g).pieces;
 assert.deepEqual([piece.kind,piece.hp,piece.armor],['TribalTotem',5,0]);
 payVolatileFortress1061(g,hero,unit);
 const before=structuredClone(g);
 const action={kind:'attackPiece',id:piece.id};
 assert.match(W.interact(g,hero,action,{attackValue:()=>NaN}).error,/Attack value is unavailable/);
 assert.deepEqual(g,before);
 const fletching=require('../public/owlbear-fletching-1061.js');
 const result=W.interact(g,hero,action,{attackValue:(h,target)=>fletching.resolvePieceAttack(g,h,target).value});
 assert.deepEqual([result.cost,result.damage,result.defeated,unit.hp,unit.actions],[1,7,true,6,1]);
 assert.deepEqual(W.state(g).pieces,[]);
 assert.equal(unit.volatileMagic1061,undefined);
 assert.equal(unit.nextAttackBonus,0);
});

function sickenedGroveFixture(size,blight){
 const {g}=fixture('E069','Q037');
 const roster=['Aldric','Lyra','Rowan','Garruk'];
 Object.assign(g,{partyHeroes:roster.slice(0,size),heroRuntimeStates:{
  Rowan:{x:0,y:0,hp:9,conditions:[]},Garruk:{x:0,y:0,hp:12,conditions:[]},
 }});
 Object.assign(g.campaign,{activeEvent:'WE013',c4Blight:blight,c34Quest:{id:'Q037',resolved:false,flags:{},counters:{},objectives:{}}});
 Object.assign(g.tiles['0,0'],{id:'L133',name:'Moss Road',terrain:'Forest',enemies:[],revealed:true});
 Object.assign(g.tiles['1,0'],{id:'L134',name:'Sickened Grove',terrain:'Grove',enemies:[],revealed:true});
 return g;
}
test('Q037 Sickened Grove reveals exact rosters and gives each E069 the printed high-Blight Health',()=>{
 const rosters=[['E069','E070'],['E069','E069','E070'],['E069','E069','E070','E069'],['E069','E069','E070','E071']];
 for(const [index,roster] of rosters.entries())for(const blight of [5,6,8]){
  const g=sickenedGroveFixture(index+1,blight);
  const result=W.q037RevealGrove(g,'1,0');
  assert.equal(result.changed,true);
  const enemies=g.tiles['1,0'].enemies;
  assert.deepEqual(enemies.map(en=>en.enemyId),roster);
  assert.deepEqual(enemies.map(en=>[en.hp,en.max]),roster.map(id=>Array(2).fill(C.get(id).hp+Number(id==='E069'&&blight>=6))));
  assert.equal(!!g.campaign.c34Quest.flags.highGroupApplied,blight>=6);
  assert.equal(W.q037RevealGrove(g,'1,0').changed,false);
  const old=JSON.parse(JSON.stringify(g));
  delete old.campaign.c34Quest.flags.revealed;
  W.preserve(g,old);
  assert.equal(W.q037RevealGrove(old,'1,0').changed,false);
 }
});
test('Q037 Sickened Grove and EN062 honor the same first high-Blight group in both orders',()=>{
 const E=require('../public/encounter-effects-v1070.js'),D=require('../public/encounter-deck-rules-33624.js');
 const setupPack=g=>{
  const card=D.catalog(g).find(c=>c.id==='EN062');
  const result=E.resolve(g,{card,hero:'Aldric',origin:{x:0,y:0},severity:2,encounterSerial33621:7},{},{
   makeEnemy:id=>{const row=C.get(id);return {...structuredClone(row),enemyId:id,max:row.hp,conditions:[]};},
  });
  assert.ok(result.game,result.error);
  return result.game;
 };
 const first=sickenedGroveFixture(2,6);
 W.q037RevealGrove(first,'1,0');
 assert.deepEqual(setupPack(first).tiles['0,0'].enemies.map(en=>[en.hp,en.max]),[[11,11]]);
 const rotated=setupPack(sickenedGroveFixture(2,6));
 assert.deepEqual(rotated.tiles['0,0'].enemies.map(en=>[en.hp,en.max]),[[12,12]]);
 W.q037RevealGrove(rotated,'1,0');
 assert.deepEqual(rotated.tiles['1,0'].enemies.map(en=>[en.hp,en.max]),[[9,9],[9,9],[11,11]]);
 const legacy=sickenedGroveFixture(2,7);
 legacy.campaign.c34Quest.flags={revealed:{L134:true},highGroupApplied:true};
 assert.equal(W.q037RevealGrove(legacy,'1,0').changed,false);
 assert.deepEqual(legacy.tiles['1,0'].enemies,[]);
 const hidden=sickenedGroveFixture(2,7);
 hidden.tiles['1,0'].revealed=false;
 assert.equal(W.q037RevealGrove(hidden,'1,0').changed,false);
});

function dragonkillerFixture(){
 const {g,enemy}=fixture('E070','Q039');
 const other={...structuredClone(C.get('E072')),enemyId:'E072',roomEnemyId3301:'other',conditions:[]};
 g.tiles['2,0']={id:'L136',name:'Rootway Crossing',edges:{W:true},enemies:[enemy,other]};
 g.tiles['0,0'].enemies=[];g.tiles['1,0'].edges.E=true;g.lyra.x=0;
 g.equipped={Aldric:{Weapon:'EQ059'}};
 g.activeEncounter320={token:'Q039-crossbow-test'};
 const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,weaponId:'EQ059',
  equipmentCard1061:'BASIC',ranged:true,melee:false,damageType:'Piercing'};
 return {g,enemy,other,attack};
}
test('EQ059 Crippling Shot expires at the target’s upcoming activation end, and a distinct Encounter renews it',()=>{
 const {g,enemy,other,attack}=dragonkillerFixture();
 const hit=W.damageEnemy(g,enemy,2,attack);
 assert.equal(hit.damage,2);
 const tile=game=>W.find(game,'source',false).en;
 const saved=structuredClone(g),target=tile(saved),bystander=W.find(saved,'other',false).en;
 assert.equal(target.move,3);assert.equal(W.context(saved,target).enemy.move,0);
 assert.equal(W.S.has(target,'Rooted'),false);
 const move={type:'moveEnemy',targetUid:'source',toKey:'1,0'};
 assert.equal(W.moveUnit(saved,move),false);
 assert.equal(W.moveUnit(saved,{...move,forced:true}),true);
 assert.equal(W.context(saved,target).enemy.move,0);
 saved.phase='Enemy Phase';
 W.activationStart(saved,bystander);W.activationEnd(saved,bystander);
 assert.equal(W.context(saved,target).enemy.move,0);
 W.activationStart(saved,target);
 assert.equal(W.context(saved,target).enemy.move,0);
 W.activationEnd(saved,target);
 assert.equal(W.context(saved,target).enemy.move,3);
 assert.equal(W.moveUnit(saved,{...move,toKey:'2,0'}),true);
 saved.phase='Hero Phase';
 assert.equal(W.damageEnemy(saved,bystander,2,attack).damage,5);
 assert.equal(W.context(saved,bystander).enemy.move,other.move);
 saved.activeEncounter320={token:'Q039-different-crossbow-encounter'};
 assert.equal(W.damageEnemy(saved,bystander,2,attack).damage,5);
 assert.equal(W.context(saved,bystander).enemy.move,0);
});

test('EQ059 blocked, separate ability and Disarmed hits cannot spend or add the Crossbow effects',()=>{
 const {g,enemy,other,attack}=dragonkillerFixture();
 enemy.conditions=['Protected'];
 assert.equal(W.damageEnemy(g,enemy,1,attack).damage,0);
 assert.equal(W.context(g,enemy).enemy.move,3);
 assert.equal(W.damageEnemy(g,other,2,{...attack,isAttack:false,equipmentRider1061:true}).damage,2);
 assert.equal(W.context(g,other).enemy.move,1);
 g.conditions=['Disarmed'];
 assert.equal(W.damageEnemy(g,other,2,attack).damage,2);
 assert.equal(W.context(g,other).enemy.move,1);
 W.S.remove(g,'Disarmed');
 assert.equal(W.damageEnemy(g,other,2,attack).damage,5);
 assert.equal(W.context(g,other).enemy.move,0);
});
