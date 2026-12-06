'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const R=require('../public/battlefield-inspector-rules-1061.js');
const World=require('../public/enemy-world-v1074.js');
const PartyResources=require('../public/party-resources-v1058.js');
const Status=require('../public/status-rules-33627.js');

function board(quest='Q003'){
 return {
  round:3,campaign:{currentQuest:quest,instanceId32537:'inspector',day:1},
  tiles:{
   '0,0':{id:'L000',name:'Stonebrook',edges:{E:true},ongoing:'A printed effect.',special:'A printed effect.'},
   '1,0':{id:'L001',name:'Forest Path',edges:{W:true}},
   '2,0':{id:'L002',name:'Unrevealed',edges:{W:true},revealed:false},
  },
 };
}

test('inspect public pieces individually, preserve stable identities through movement and saved JSON, and omit private records',()=>{
 const g=board();
 g.heroCreatedPieces3294=[
  {id:'bone-a',type:'bone',owner:'Mordren',locationKey:'0,0',hp:1,maxHp:2,armor:0,createdRound:2},
  {id:'bone-b',type:'bone',owner:'Mordren',locationKey:'0,0',hp:2,maxHp:2,armor:0,createdRound:3},
  {id:'totem-a',type:'totem',owner:'Asha',locationKey:'0,0',hp:null,armor:null,createdRound:3},
  {id:'not-visible',type:'totem',owner:'Asha',locationKey:'0,0',data:{private:true}},
  {id:'unrevealed',type:'totem',owner:'Asha',locationKey:'2,0'},
 ];
 World.apply(g,{type:'piece',kind:'Fire',id:'fire-a',sourceId:'E014',ability:'E014.FireBomb',key:'0,0',duration:'encounter'});
 World.apply(g,{type:'piece',kind:'Snare',id:'snare-hidden',sourceId:'E012',ability:'E012.SetSnare',key:'0,0',duration:'encounter',visibility:'private'});
 const before=structuredClone(g),read=R.location(g,'0,0');
 assert.deepEqual(g,before,'The inspector must never mutate the game');
 assert.deepEqual(read.pieces.map(p=>p.id),['hero:bone-a','hero:bone-b','hero:totem-a','enemy:fire-a']);
 assert.deepEqual(read.ongoing,[{label:'Ongoing Effect',text:'A printed effect.'}]);
 assert.equal(read.pieces[0].hp,1);
 assert.equal(read.pieces[0].armor,0);
 assert.equal('hp' in read.pieces[2],false);
 assert.equal('armor' in read.pieces[2],false);
 assert.match(read.pieces[3].rules,/entering or beginning activation there suffers 2 Fire damage/);
 assert.doesNotMatch(read.pieces[3].rules,/Pyromaniac/);
 assert.equal(R.location(g,'2,0'),null);
 const restored=JSON.parse(JSON.stringify(g));
 restored.heroCreatedPieces3294[0].locationKey='1,0';
 restored.heroCreatedPieces3294[1].hp=0;
 assert.deepEqual(R.location(restored,'1,0').pieces.map(p=>p.id),['hero:bone-a']);
 assert.deepEqual(R.location(restored,'0,0').pieces.map(p=>p.id),['hero:totem-a','enemy:fire-a']);
 restored.campaign.day++;
 assert.deepEqual(R.location(restored,'0,0').pieces.map(p=>p.id),['hero:totem-a']);
});

test('show only current source counters and public native hazards without duplicating their compatibility pieces',()=>{
 const g=board('Q001');
 g.campaign.activeEvent='WE014';
 g.campaign.q001={fires:2,villagers:3};
 g.tiles['0,0'].snare32526={id:'snare-a',owner:'Rowan',placedRound:2};
 g.tiles['0,0'].blightPatches33624=2;
 g.arcaneWard3259={locationKey:'0,0',triggers:1};
 g.heroCreatedPieces3294=[{id:'legacy-snare',type:'snare',locationKey:'0,0'},{id:'legacy-ward',type:'ward',locationKey:'0,0'}];
 const pieces=R.location(g,'0,0').pieces;
 assert.deepEqual(pieces.map(p=>[p.name,p.quantity]),[['Arcane Ward',1],['Snare',1],['Blight Patch',2],['Stonebrook Fire',2],['Villager',3]]);
 assert.equal(pieces[0].charges,2);
 assert.equal(pieces[1].charges,1);
 assert.match(pieces[1].rules,/gains Rooted/);
 assert.match(pieces[2].rules,/first Health recovered here each Round is reduced by 1/);
 assert.doesNotMatch(pieces[3].rules,/damage/i);
 g.arcaneWard3259.triggers=3;
 g.tiles['0,0'].snare32526.hidden=true;
 g.campaign.q001.resolved=true;
 assert.deepEqual(R.location(g,'0,0').pieces.map(p=>p.name),['Blight Patch']);
});

test('track each active Wagon by its native identity and current Supply',()=>{
 const g=board('Q002');
 g.campaign.q002={wagons:[{id:1,x:1,y:0,supply:4},{id:2,x:1,y:0,supply:2}]};
 const pieces=R.location(g,'1,0').pieces;
 assert.deepEqual(pieces.map(p=>[p.id,p.supply]),[['quest:Q002:wagon:1',4],['quest:Q002:wagon:2',2]]);
 assert.ok(pieces.every(p=>!('hp' in p)&&!('armor' in p)));
 g.campaign.q002.wagons[0].rescued=true;
 g.campaign.q002.wagons[1].supply=0;
 assert.deepEqual(R.location(g,'1,0').pieces,[]);
});

test('project active summon stats and the authority’s Consecrated Ground without inventing status immunity',()=>{
 const g=board();
 g.activeEncounter320={token:'encounter-a'};
 g.heroCreatedPieces3294=[
  {id:'turret-a',type:'turret',owner:'Mira',locationKey:'1,0',hp:2,maxHp:4,armor:1,damageBonus33628:2,data:{cardId:'H010-009',encounterToken:'encounter-a'}},
  {id:'wolf-a',type:'wolf',owner:'Thorne',locationKey:'1,0',hp:3,maxHp:3,armor:0,data:{cardId:'H007-006',encounterToken:'encounter-a'}},
 ];
 g.tiles['1,0'].consecratedAuthority33627={active:true,id:'consecration-a',owner:'Elara'};
 const pieces=R.location(g,'1,0').pieces;
 assert.deepEqual(pieces.map(p=>p.name),['Turret','Spirit Wolf','Consecrated Ground']);
 assert.match(pieces[0].rules,/deal 4 damage/);
 assert.equal(pieces[0].hp,2);
 assert.equal(pieces[1].armor,0);
 assert.equal(pieces[2].id,'consecration:consecration-a');
 assert.match(pieces[2].rules,/recover 1 additional Health/);
 assert.doesNotMatch(pieces[2].rules,/Cursed|Hexed/);
 delete g.activeEncounter320;
 const surviving=R.location(g,'1,0').pieces;
 assert.deepEqual(surviving.map(p=>p.id),['hero:turret-a','consecration:consecration-a']);
 assert.equal(surviving[0].duration,'Until defeated, removed, or adventure cleanup');
});

test('project authoritative hazards and Smoke Bomb only while their existing source is active',()=>{
 const g=board(),tile=g.tiles['0,0'],scope=PartyResources.scope(g);
 g.phase='Hero Phase';g.partyHeroes=['Aldric'];g.activeHero='Aldric';g.hp=10;
 g.statusActivation33627={start:'aldric-turn'};
 assert.equal(Status.placeSmoke(g,tile),true);
 g.encounterHazards1070={
  active:{scope,receipt:'active',source:'EN052',actor:'Aldric',tokens:[{id:'active:0',kind:'fracture',tileKey:'0,0'}]},
  private:{scope,receipt:'private',source:'EN052',private:true,tokens:[{id:'private:0',kind:'fracture',tileKey:'0,0'}]},
  old:{scope:'old',receipt:'old',source:'EN052',tokens:[{id:'old:0',kind:'fracture',tileKey:'0,0'}]},
 };
 assert.deepEqual(R.location(g,'0,0').pieces.map(p=>[p.name,p.owner]),[['Smoke Bomb','Aldric'],['Fracture','Aldric']]);
 assert.match(R.location(g,'0,0').pieces[0].duration,/end of the current Hero turn/);
 assert.match(R.location(g,'0,0').pieces[1].rules,/1 additional Action per Fracture/);
 Status.expireSmoke(g,'Aldric','aldric-turn');
 g.encounterHazards1070.active.tokens=[];
 assert.deepEqual(R.location(g,'0,0').pieces,[]);
});

test('an unknown public source shows a verification gap without projecting an unknown private record',()=>{
 const g=board();
 const store=World.state(g);
 store.pieces.push({id:'known-public-instance',kind:'Unverified effect',sourceId:'Q003',key:'0,0',visibility:'public'},
  {id:'no-public-proof',kind:'Unverified effect',sourceId:'Hidden source',key:'0,0'});
 const [piece,...other]=R.location(g,'0,0').pieces;
 assert.equal(piece.source,'Q003');
 assert.match(piece.note,/not been verified/);
 assert.equal('hp' in piece,false);
 assert.deepEqual(other,[]);
});

test('show actual revealed objective counters and independent live Chain Locks',()=>{
 const g=board();
 g.tiles['1,0'].id='L017';g.tiles['1,0'].beaconToken=true;
 g.campaign.q003={beaconLit:false};
 assert.deepEqual(R.location(g,'1,0').pieces.map(p=>p.name),['Unlit Beacon']);
 g.campaign.q003.beaconLit=true;
 assert.deepEqual(R.location(g,'1,0').pieces,[]);
 g.campaign.currentQuest='Q030';g.tiles['1,0'].id='L109';
 g.campaign.c34Quest={id:'Q030',objectives:{
  'L109#0':{loc:'L109',hp:1,max:2},'L109#1':{loc:'L109',hp:2,max:2},'L109#2':{loc:'L109',hp:0,max:2},
 }};
 assert.deepEqual(R.location(g,'1,0').pieces.map(p=>[p.id,p.hp,p.maxHp]),[['quest:Q030:L109#0',1,2],['quest:Q030:L109#1',2,2]]);
});

test('legacy field sources appear once with their exact live quantities and verification boundaries',()=>{
 const g=board(),tile=g.tiles['0,0'];
 assert.equal(R.project(null).size,0);
 tile.miraTrap=null;
 assert.deepEqual(R.location(g,'0,0').pieces,[]);
 tile.miraTrap=2;
 tile.vineTerrain32526={owner:'Thorne',triggered:{}};
 g.heroCreatedPieces3294=[{id:'shadow-trap',type:'trap',locationKey:'0,0'},{id:'shadow-vine',type:'vine',locationKey:'0,0'}];
 const entries=R.location(g,'0,0').pieces;
 assert.deepEqual(entries.map(row=>[row.name,row.quantity]),[['Mechanical Trap',2],['Vine Terrain',1]]);
 assert.match(entries[0].rules,/Printed rule:.+2 damage/);
 assert.match(entries[0].note,/trigger has not been verified/);
 assert.match(entries[1].rules,/first time each Enemy enters/);
 tile.vineTerrain32526=true;tile.worldroot3362=true;
 const worldrootEntries=R.location(g,'0,0').pieces;
 assert.deepEqual(worldrootEntries.map(row=>row.name),['Mechanical Trap','Worldroot']);
 assert.match(worldrootEntries[1].rules,/Enemy entering becomes Rooted until the end of its activation/);
 assert.equal(worldrootEntries[1].note,undefined);
 delete tile.miraTrap;delete tile.worldroot3362;delete tile.vineTerrain32526;
 assert.deepEqual(R.location(g,'0,0').pieces,[]);
});

test('native campaign route flags do not repeat public Enemy pieces or reveal private mirrors',()=>{
 const g=board('Q052'),tile=g.tiles['0,0'];
 g.campaign.activeEvent='WE018';tile.c56Flood=true;
 assert.deepEqual(R.location(g,'0,0').pieces.map(row=>row.name),['Flood Marker']);
 const store=World.state(g);
 const flood={id:'enemy-flood',kind:'Flood',key:'0,0',sourceId:'E102',visibility:'private'};
 store.pieces.push(flood);
 tile.enemyFlood1074=true;tile.enemyMarkerNative1074={Flood:false};
 assert.deepEqual(R.location(g,'0,0').pieces,[]);
 flood.visibility='public';
 assert.deepEqual(R.location(g,'0,0').pieces.map(row=>row.id),['enemy:enemy-flood']);
 tile.enemyMarkerNative1074.Flood=true;
 assert.deepEqual(R.location(g,'0,0').pieces.map(row=>row.id),['enemy:enemy-flood','route:Flood:0,0']);
});

test('inspect live late-Quest structures, aggregate Crown Wards and unknown public objective sources',()=>{
 const g=board('Q031'),tile=g.tiles['0,0'];
 tile.id='L110';
 g.campaign.c34Quest={id:'Q031',flags:{lineProgress:{L110:1}},objectives:{
  'L110#0':{loc:'L110',hp:1,max:2},
  'L110#x':{loc:'L110',hp:2,visibility:'owner'},
 }};
 assert.deepEqual(R.location(g,'0,0').pieces.map(row=>[row.name,row.hp,row.maxHp,row.armor,row.progress]),[['Assembly Line',1,2,0,1]]);
 g.campaign.currentQuest='Q024';tile.id='L087';
 g.campaign.genericQuest={id:'Q024',counters:{wards:2,wardHp:3}};
 const [wards]=R.location(g,'0,0').pieces;
 assert.deepEqual([wards.name,wards.quantity,wards.hp,wards.armor],['Crown Ward',2,3,0]);
 assert.match(wards.note,/combined Ward total/);
 g.campaign.currentQuest='Q059';
 g.campaign.c56Quest={id:'Q059',objectives:{visible:{loc:'L087',name:'Actual structure',hp:4},unseen:{loc:'L001',ownerOnly:true}}};
 const [unknown]=R.location(g,'0,0').pieces;
 assert.equal(unknown.name,'Actual structure');
 assert.equal(unknown.source,'Q059');
 assert.match(unknown.note,/not been verified/);
 assert.deepEqual(R.location(g,'1,0').pieces,[]);
 g.campaign.c56Quest.resolved=true;
 assert.deepEqual(R.location(g,'0,0').pieces,[]);
});

test('SE053 appears only on the living Hero with the actual visible Condition',()=>{
 const g=board(),tile=g.tiles['0,0'];
 g.partyHeroes=['Aldric','Lyra'];g.hero={x:0,y:0};g.hp=12;g.lyra={x:0,y:0,hp:8,conditions:[{name:'Consecrated',hidden:true}]};
 tile.consecratedAuthority33627={active:true,id:'consecration',owner:'Elara'};
 assert.deepEqual(R.location(g,'0,0').pieces.map(row=>row.name),['Consecrated Ground']);
 g.conditions=[{name:'Consecrated',source:'L063'}];
 Status.recordApplication(g,'Consecrated',{round:3});
 const before=structuredClone(g),[condition,ground]=R.location(g,'0,0').pieces;
 assert.deepEqual(g,before);
 assert.deepEqual([condition.definition,condition.source,condition.targets,condition.createdRound],['SE053','L063','Aldric',3]);
 assert.match(condition.rules,/Cannot gain Cursed or Hexed/i);
 assert.match(condition.removal,/Leave source/);
 assert.match(ground.rules,/recover 1 additional Health/);
 g.hero.x=1;
 assert.deepEqual(R.location(g,'1,0').pieces.map(row=>row.id),['status:SE053:Aldric']);
 Status.remove(g,'Consecrated');
 assert.deepEqual(R.location(g,'1,0').pieces,[]);
});
