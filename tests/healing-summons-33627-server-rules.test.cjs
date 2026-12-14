'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net'),{spawn}=require('node:child_process'),{once}=require('node:events'),WebSocket=require('ws');
const clone=x=>structuredClone(x);
function fixture({beaconOfHope=false,lightAscendance=false,meditate=false,craneStance=false,animalSpeech=false,entry=false,prayer=false,passage=false,wings=false,lostChild=false,en009=0,rally=false,consecrating=false,movementCard=null,communion=false,travelingMerchant=null,symbolSearch=null,spiritWalk=false,bless=false,worldrootSymbol=false,caveInMovement=false,blockedCaveExit=false,rocketCaveLeg=null,wingsCave=false,vaultCave=false}={}){
 const card=(id,uid)=>({id,uid,name:id==='H003-016'?'Shepherd the Faithful':'Prayer of Restoration',cost:1,category:id==='H003-016'?'Movement':'Support',speed:'Action'});
 const g={round:1,phase:'Hero Phase',activeHero:'Elara',partyHeroes:['Elara','Aldric'],hero:{x:0,y:0},hp:5,actions:0,conditions:[],inspired:false,heroDeck:[{id:'H001-001',uid:'aldric-entry-draw',name:'Audit draw'}],heroHand:[{id:'H001-002',uid:'aldric-initial',name:'Audit initial'}],heroDiscard:[],heroRuntimeStates:{Elara:{hp:5,maxHp:10,actions:3,x:0,y:0,conditions:[],deck:[1,2,3].map(n=>({id:'H003-001',uid:'elara-draw-'+n,name:'Audit draw '+n})),hand:prayer?[card('H003-013','prayer-1'),card('H003-013','prayer-2')]:[card('H003-016','shepherd')],discard:[]}},equipped:{Elara:{Weapon:null,Armor:null,Accessory:['EQ142']},Aldric:{Weapon:'EQ003',Armor:'EQ086',Shield:'EQ078',Accessory:[]}},inventory:{Elara:[],Aldric:[]},partyQuestItems:[],lootDeck:[],lootDiscard:[],equipmentDecks:{Common:['EQ001']},gold:100,reputation:0,xp:{Elara:500,Aldric:0},levels:{Elara:3,Aldric:1},heroKills3259:{Elara:0,Aldric:0},tiles:{'0,0':{id:'L001',name:'Origin',terrain:'Road',traits:['Outdoor'],edges:{E:true},visited:true,revealResolved:true,enc:false,enemies:[],searchLimit:1,searchCount:0},'1,0':{id:'L003',name:'Destination',terrain:'Road',traits:['Outdoor'],edges:{W:true},visited:!entry,revealResolved:true,enc:entry,enemies:[],searchLimit:1,searchCount:0}},pool:[],searchDeck:[],encDeck:[{id:'EN029',name:'Traveling Merchant',type:'Merchant',a:'Buy/sell Common Equipment',b:'Buy/sell Common or Uncommon Equipment',c:'Buy/sell up to Rare Equipment; one Item is free',d:'Buy/sell any non-Unique Equipment; one purchase costs 25 Gold less',reward:'Merchant access'}],encDiscard:[],campaign:{currentQuest:'Q002',activeEvent:'WE001',instanceId32537:'HEALING-SERVER-33627',day:1,downtime:false,questStatus:{Q002:'Available'},history:[],heroFates:{},q002:{resolved:false,wagons:[]}}};
 if(travelingMerchant){
  g.gold=1200;
  g.lootDeck=['LT001',{id:'LT001',qty:1,sealed:true},'LT003'];
  g.equipmentDecks={Common:['EQ001','EQ097'],Uncommon:['EQ004'],Rare:['EQ005'],Epic:['EQ011']};
  g.encDeck[0].fixedSeverity=travelingMerchant.severity;
 }
 if(beaconOfHope){
  g.activeHero='Seraphine';g.partyHeroes=['Seraphine','Aldric'];
  g.seraphine={x:0,y:0,hp:6,maxHp:11,conditions:['Guarded'],actions:3,oathboundRound:g.round};
  g.seraphineHand=[{id:'H006-020',uid:'beacon-exact',name:'Beacon of Hope',cost:3,category:'Signature',speed:'Action'}];
  g.seraphineDeck=[];g.seraphineDiscard=[];
  g.equipped.Seraphine={Accessory:[]};g.inventory.Seraphine=[];g.levels.Seraphine=1;
  g.hp=0;g.actions=0;g.conditions=['Guarded','Bleeding','Poisoned'];
  (g.campaign.heroFates??={}).Aldric={status:'Downed',quest:g.campaign.currentQuest,day:g.campaign.day};
 }
 if(lightAscendance){
  const actor=g.heroRuntimeStates.Elara;
  actor.hand=[{id:'H003-021',uid:'exact-light',name:'Light of Ascendance',cost:2,category:'Signature',speed:'Action'}];
  actor.conditions=['Poisoned'];
  g.conditions=lightAscendance==='single'?['Bleeding']:['Guarded','Bleeding'];
  if(lightAscendance==='downed'){
   g.hp=0;g.actions=0;
   (g.campaign.heroFates??={}).Aldric={status:'Downed',quest:g.campaign.currentQuest,day:g.campaign.day};
  }
 }
 if(communion){
  const actor=g.heroRuntimeStates.Elara;
  actor.hand=[{id:'H003-014',uid:'exact-communion',name:'Divine Communion',cost:2,category:'Support',speed:'Action'}];
  actor.supportInnateRound=1;actor.conditions=['Poisoned'];
  g.conditions=['Bleeding','Burning'];g.tiles['0,0'].consecratedUntilRound=2;
 }
 if(bless){
  const actor=g.heroRuntimeStates.Elara;
  actor.hand=[1,2].map(copy=>({...card('H003-012',`authored-bless-${copy}`),name:'Bless'}));
  actor.deck=['H003-001','H003-002','H003-003','H003-004','H003-005'].map(id=>({id,uid:id+'-0'}));
  g.tiles['0,0'].consecratedUntilRound=1;
  g.equipped.Elara.Accessory=[];
  for(const [hero,x] of [['Thorne',0],['Rowan',1]]){
   g.partyHeroes.push(hero);g.heroRuntimeStates[hero]={hp:5,maxHp:10,actions:0,x,y:0,conditions:[],deck:[],hand:[],discard:[]};
   g.inventory[hero]=[];g.equipped[hero]={Accessory:[]};g.levels[hero]=1;g.xp[hero]=0;
  }
 }
 if(passage){g.partyHeroes.push('Asha');g.heroRuntimeStates.Asha={hp:10,maxHp:10,actions:0,x:0,y:0,conditions:[],deck:[],hand:[],discard:[]};g.equipped.Asha={Accessory:[]};g.inventory.Asha=[];g.levels.Asha=5;g.asc329={totem:{'1,0':1}}}
 if(worldrootSymbol){
  g.partyHeroes.push('Thorne');
  g.heroRuntimeStates.Thorne={hp:10,maxHp:10,actions:0,x:1,y:0,conditions:[],deck:[],hand:[],discard:[]};
  g.equipped.Elara.Accessory=worldrootSymbol==='Elara'?['EQ142']:[];
  g.equipped.Thorne={Accessory:worldrootSymbol==='Thorne'?['EQ142']:[]};
  g.inventory.Thorne=[];
  g.levels.Thorne=12;
  Object.assign(g.tiles['1,0'],{worldroot3362:true,vineTerrain32526:true});
 }
 if(prayer){g.partyHeroes.push('Seraphine');g.seraphine={hp:11,maxHp:11,actions:0,x:0,y:0,conditions:[],oathboundRound:0};g.seraphineDeck=[];g.seraphineHand=[];g.seraphineDiscard=[];g.equipped.Seraphine={Accessory:[]};g.inventory.Seraphine=[];g.levels.Seraphine=1}
 if(symbolSearch){
  const source=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8');
  const searches=JSON.parse(source.match(/^const SEARCH=(.+);$/m)[1]);
  g.searchDeck=[searches.find(card=>card.id===symbolSearch)];
  g.actions=3;
  g.inventory.Elara=[{kind:'equipment',id:'EQ142',qty:1}];
  g.campaign.currentQuest='Q003';
  g.campaign.questStatus={Q003:'Available'};
  const looseStones=symbolSearch==='SD047';
  Object.assign(g.tiles['1,0'],looseStones?{id:'L009',name:'Rocky Pass',terrain:'Hills',traits:['Outdoor','Rocky','Difficult Terrain']}:
   {id:'L005',name:'Ancient Ruins',terrain:'Ruins',traits:['Outdoor','Ruins']});
 }
 if(wings){g.partyHeroes=['Garruk','Elara'];g.heroRuntimeStates.Garruk={hp:5,maxHp:12,x:1,y:0,actions:0,conditions:[],deck:[{id:'H012-001',uid:'garruk-a',name:'Audit card'},{id:'H012-002',uid:'garruk-b',name:'Audit card'}],hand:[],discard:[]};g.equipped.Garruk={Accessory:[]};g.inventory.Garruk=[];g.levels.Garruk=1;g.xp.Garruk=0;g.heroRuntimeStates.Elara.hand=[{id:'H003-017',uid:'wings',name:'Wings of Mercy',cost:2,category:'Movement',speed:'Action'}];g.equipped.Elara={Accessory:[]};}
 if(en009){
  Object.assign(g.tiles['1,0'],{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor','Forest']});
  const card=require('../public/encounter-deck-rules-33624.js').catalog(g).find(row=>row.id==='EN009');g.encDeck=[{...card,fixedSeverity:en009}];
 }
 if(movementCard==='H010-015'||movementCard==='H010-016'){
  g.partyHeroes=['Mira','Aldric'];g.activeHero='Mira';g.equipped.Mira={Accessory:[]};g.inventory.Mira=[];g.levels.Mira=1;
  const name=movementCard==='H010-015'?'Grapple Launcher':'Rocket Boots';
  g.heroRuntimeStates.Mira={x:0,y:0,hp:5,maxHp:9,actions:3,conditions:[],discard:[],
   hand:[{id:movementCard,uid:'exact-movement',name,cost:1,speed:'Action',category:'Movement'}],
   deck:[{id:'H010-001',uid:'opening-precision-bolt',name:'Precision Bolt',cost:1,speed:'Action',category:'Attack'},
    {id:'H010-002',uid:'opening-repeating-shot'}]};
 }else if(movementCard){
  const wings=movementCard==='H003-017';
  g.heroRuntimeStates.Elara.hand=[{id:movementCard,uid:'exact-movement',name:wings?'Wings of Mercy':'Guided Path',cost:wings?2:1,category:'Movement',speed:'Action'}];
  g.levels.Elara=1;g.equipped.Elara.Accessory=[];
  if(wings){g.hero.x=1;g.conditions=['Bleeding','Poisoned'];}
 }
 if(caveInMovement||rocketCaveLeg||wingsCave||vaultCave){
  Object.assign(g.campaign,{currentQuest:'Q009',activeEvent:'WE003',questStatus:{Q009:'Available'}});
  Object.assign(g.tiles['0,0'],{id:'L018',name:'Abandoned Mine',terrain:'Mine',
   traits:['Underground','Mine','Difficult Terrain'],rubble1058:true,rubbleIntroducedDifficultTerrain1058:true});
  Object.assign(g.tiles['1,0'],{id:'L026',name:'Crystal Cavern',terrain:'Cave',traits:['Underground','Crystal Cavern']});
  if(blockedCaveExit)g.tiles['0,0'].edges.E={open:true,blocked:true};
  g.searchDeck=[{id:'SD058',uid:'physical-cave-in',name:'Cave-In',elig:['Cave','Mine'],
   text:'Place a Rubble marker on this Location. The next Hero to Move out of this Location must use 1 additional Move Action; then remove the marker.'}];
  if(vaultCave){
   Object.assign(g.campaign,{currentQuest:'Q010',activeEvent:'WE004',questStatus:{Q010:'Available'}});
   g.partyHeroes=['Lucien','Aldric'];g.activeHero='Lucien';g.equipped.Lucien={Accessory:[]};
   g.inventory.Lucien=[];g.levels.Lucien=1;
   g.heroRuntimeStates.Lucien={x:0,y:0,hp:8,maxHp:9,actions:3,conditions:[],discard:[],
    hand:[{id:'H015-012',uid:'exact-vault',name:'Vault',cost:1,speed:'Action',category:'Movement'}],
    deck:[{id:'H015-011',uid:'opening-fancy-footwork',name:'Fancy Footwork',speed:'Action',category:'Movement',cost:1}]};
   const mines=g.tiles['1,0'];
   Object.assign(g.tiles['0,0'].edges,{N:true,W:true});
   // Rotate printed Goblin Mines to open both existing links.
   Object.assign(mines,{id:'L031',name:'Goblin Mines',terrain:'Mine',traits:['Underground','Goblin Mine'],edges:{N:true,W:true,E:true},visited:false});
   g.tiles['2,0']={...clone(mines),id:'L012',name:'Cave Entrance',terrain:'Cave',traits:['Outdoor','Cave Entrance'],edges:{N:true,W:true}};
  }
  if(wingsCave){
   g.partyHeroes=['Aldric','Elara','Rowan'];g.activeHero='Aldric';g.hero.x=0;g.actions=3;
   g.heroRuntimeStates.Rowan={x:1,y:0,hp:3,maxHp:9,actions:3,conditions:['Burning','Poisoned'],hand:[],deck:[],discard:[]};
   g.equipped.Rowan={Accessory:[]};g.inventory.Rowan=[];g.levels.Rowan=1;
  }
  if(rocketCaveLeg==='first'){
   const cavern=g.tiles['1,0'];cavern.edges.E=true;
   g.tiles['2,0']={...clone(cavern),id:'L034',name:'Echoing Chamber',traits:['Underground','Echoing Chamber'],edges:{W:true}};
  }
  if(rocketCaveLeg==='second'){
   const mine=g.tiles['0,0'],cavern=g.tiles['1,0'];mine.edges.W=true;
   cavern.enemies=[{id:'E001',name:'Goblin Raider',hp:12,maxHp:12,armor:0,conditions:[]}];
   const entrance={...clone(cavern),id:'L012',name:'Cave Entrance',traits:['Outdoor','Cave Entrance'],edges:{E:true},enemies:[]};
   g.tiles={'0,0':entrance,'1,0':mine,'2,0':cavern};
   g.activeHero='Aldric';g.partyHeroes=['Aldric','Mira'];g.hero.x=1;g.actions=3;
  }
 }
 if(lostChild){g.encDeck=[{id:'EN019',name:'Lost Child',type:'Story',a:'Return child: +1 Reputation',b:'Search: spend 1 Action next quest to gain +1 Reputation and 10 Gold',c:'1 E020 threatens child; defeat it for +1 Reputation',d:'1 E021 + 1 E020; rescue for +2 Reputation',reward:'Reputation and Gold as listed'}];}
 if(rally){
  g.equipped.Elara.Accessory=['EQ109'];g.levels.Elara=1;
  g.hp=0;g.campaign.heroFates.Aldric={status:'Downed',quest:'Q002',day:1};
  g.tiles['1,0'].enemies=[{id:'E001',name:'Goblin Scout',hp:6,maxHp:6}];
  const roadAmbush=require('../public/encounter-deck-rules-33624.js').catalog(g).find(card=>card.id==='EN002');
  g.encDeck.push({...roadAmbush,fixedSeverity:1});
 }
 if(consecrating){
  g.levels.Elara=1;
  g.equipped.Elara.Accessory=['EQ105'];
  g.heroRuntimeStates.Elara.hand=[{id:'H003-004',uid:'held-consecrated-blow',name:'Consecrated Blow',cost:1,category:'Attack',speed:'Action'}];
  g.tiles['1,0'].enemies=[{id:'E001',name:'Goblin Raider',hp:6,maxHp:6,armor:0,conditions:[]}];
 }
 if(spiritWalk){
  g.partyHeroes=['Asha','Aldric'];g.activeHero='Asha';g.levels.Asha=1;
  g.inventory.Asha=[];g.equipped.Asha={Accessory:[]};
  g.heroRuntimeStates.Asha={hp:8,maxHp:9,x:0,y:0,actions:3,conditions:[],discard:[],
   hand:[{id:'H016-013',uid:'physical-spirit-walk',name:'Spirit Walk',cost:1,speed:'Action',category:'Movement'}],
   deck:[{id:'H016-001',uid:'start-1'},{id:'H016-002',uid:'start-2'},{id:'H016-010',uid:'totem-draw'}]};
  g.asc329={totem:{'1,0':1}};
 }
 if(meditate){
  g.activeHero='Kael';g.partyHeroes=['Kael','Aldric'];g.levels.Kael=1;
  g.inventory.Kael=[];g.equipped.Kael={Accessory:[]};
  const card={id:'H009-012',name:'Meditate',cost:1,category:'Support',speed:'Action'};
  g.heroRuntimeStates.Kael={hp:4,maxHp:10,x:0,y:0,actions:0,conditions:['Rooted','Hexed','Guarded'],
   hand:[{...card,uid:'meditate-first'},{...card,uid:'meditate-second'}],deck:[],discard:[]};
  if(meditate==='inner-focus')g.heroRuntimeStates.Kael.hand.unshift({
   id:'H009-013',name:'Inner Focus',uid:'inner-focus-print',cost:1,category:'Support',speed:'Action'
  });
 }
 if(craneStance){
  g.activeHero='Kael';g.partyHeroes=['Kael','Aldric'];g.levels.Kael=1;
  g.inventory.Kael=[];g.equipped.Kael={Accessory:[]};
  const card={id:'H009-010',name:'Crane Stance',cost:1,category:'Support',speed:'Action'};
  g.heroRuntimeStates.Kael={hp:8,maxHp:10,x:0,y:0,actions:0,conditions:[],
   hand:[{...card,uid:'crane-first'},{...card,uid:'crane-second'}],deck:[],discard:[]};
 }
 if(animalSpeech)animalSpeechFixture(g,animalSpeech);
 return g;
}
function animalSpeechFixture(game,variant){
 const hero='Thorne',ally=variant==='maestro'?'Cassian':'Aldric';
 game.activeHero=hero;game.partyHeroes=[hero,ally];game.levels[hero]=1;
 game.equipped[hero]={Accessory:[]};game.inventory[hero]=[];
 game.heroRuntimeStates[hero]={hp:8,maxHp:10,actions:0,x:0,y:0,conditions:variant==='maestro'?['Inspired']:[],deck:[],discard:[],
  hand:[{id:'H007-011',uid:'animal-speech-exact',name:'Animal Speech',cost:1,category:'Utility',speed:'Action'}]};
 game.pool=[['L004','River Crossing'],['L005','Ancient Ruins'],['L006','Goblin Lookout'],['L007','Abandoned Campsite']]
  .map(([id,name])=>({...game.tiles['0,0'],id,name}));
 game.searchDeck=[{id:'SD001',name:'Hidden Cache'},{id:'SD002',name:'Forgotten Supplies'}];
 if(variant==='maestro'){
  game.levels.Cassian=5;game.xp.Cassian=1400;
  game.equipped.Cassian={Accessory:[]};game.inventory.Cassian=[];
  game.heroRuntimeStates.Cassian={hp:8,maxHp:9,actions:0,x:0,y:0,conditions:[],hand:[],discard:[],
   deck:[{id:'H008-001',name:'Rapier Thrust',uid:'maestro-top'},{id:'H008-002',name:'Rapier Flourish',uid:'maestro-next'}]};
 }
}
function rousingVerseFixture(g,kind){
  g.activeHero='Cassian';g.partyHeroes=['Cassian','Aldric'];g.levels.Cassian=3;g.xp.Cassian=500;
  g.inventory.Cassian=[];g.equipped.Cassian={Accessory:[]};
  g.heroRuntimeStates.Cassian={hp:5,maxHp:9,actions:3,x:0,y:0,conditions:[],deck:[],discard:[],
   hand:['song-one','song-two'].map(uid=>({id:'H008-012',uid,name:'Song of Rest',cost:1,category:'Support',speed:'Action'}))};
  g.heroDeck=['draw-first','draw-second','deck-bottom'].map(uid=>({id:'H001-001',uid,name:'Aldric’s card'}));
  if(kind==='distracting-tune'){
   g.levels.Cassian=1;g.xp.Cassian=0;
   g.heroRuntimeStates.Cassian.hand=[0,1].map(copy=>({id:'H008-010',uid:`H008-010-${copy}`,name:'Distracting Tune',cost:1,category:'Support',speed:'Action'}));
   const goblin=(name,conditions=[])=>({id:'E001',name,hp:7,maxHp:7,conditions});
   g.tiles['0,0'].enemies=[goblin('First'),goblin('Second'),goblin('Concealed',['Hidden'])];
   g.tiles['1,0'].enemies=[goblin('Adjacent')];
  }
  if(kind==='inspiring-ballad'||kind==='inspiring-ballad-independent'){
   g.levels.Cassian=1;g.xp.Cassian=0;
   g.heroRuntimeStates.Cassian.hand=['ballad-first','ballad-second'].map(uid=>({id:'H008-009',uid,
    name:'Inspiring Ballad',cost:1,category:'Support',speed:'Action'}));
   g.partyHeroes.push('Elara');g.heroRuntimeStates.Elara.x=1;
   if(kind==='inspiring-ballad-independent'){
    g.conditions=['Inspired'];g.inspired=true;
    require('../public/status-rules-33627.js').recordApplication(g,'Inspired',{source:'existing-inspiration'});
   }
  }
}
function arcaneIntellectFixture(g,{arcane=false,printed=false,marked=false,adjacent=false,weapon='EQ069',level=1,timeStop=false,encounter=false,maestro=0,staffEcho=false,echoSplash=false}={}){
 g.activeHero='Vaelis';g.partyHeroes=['Vaelis','Aldric'];g.levels.Vaelis=level;
 if(level===14)g.xp.Vaelis=10400;
 if(level===16)g.xp.Vaelis=13500;
 g.equipped.Vaelis={Weapon:weapon,Accessory:[]};g.inventory.Vaelis=[];
 if(weapon==='EQ067')g.equippedInstances1061={Vaelis:{Weapon:{id:weapon,instanceId:'held-intellect-archmage-staff'}}};
 g.heroRuntimeStates.Vaelis={hp:7,maxHp:9,actions:3,x:0,y:0,conditions:[],deck:[],discard:[],
  hand:['intellect-one','intellect-two'].map(uid=>({id:'H004-012',uid,name:'Arcane Intellect',cost:1,category:'Support',
   speed:'Action',traits:'Arcane; Divination; Spell'}))};
 g.hero.x=adjacent?1:0;
 g.heroHand=[{id:'H001-001',uid:'aldric-old',name:'Shield Bash'}];
 g.heroDeck=[['H001-002','draw-top','Longsword Strike'],['H001-003','draw-next','Defensive Slash'],
  ['H001-004','deck-bottom','Pommel Strike']].map(([id,uid,name])=>({id,uid,name}));
 Object.assign(g.tiles['0,0'],printed?
  {id:'L068',name:'Scholar’s Row',terrain:'Urban',traits:['Urban','Academic','Arcane'],keywords:['Arcane','Investigation']}:
  {id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor','Forest'],keywords:['Open Ground']});
 if(marked)g.tiles['0,0'].arcaneUntilRound=g.round;
 if(arcane){
  g.heroRuntimeStates.Vaelis.hand.push({id:'H004-019',uid:'intellect-ward',name:'Arcane Ward',cost:2,speed:'Action'});
  g.heroRuntimeStates.Vaelis.deck=['H004-001','H004-004','H004-002','H004-006','H004-007','H004-008']
   .map(id=>({id,uid:`vaelis-draw-${id}`,name:id}));
 }
 if(timeStop)g.heroRuntimeStates.Vaelis.hand.push({id:'H004-020',uid:'intellect-time-stop',name:'Time Stop',
  cost:3,speed:'Action',category:'Signature',traits:'Arcane; Time; Legendary Spell'});
 if(encounter){
  g.activeEncounter320={id:'EN001',token:'arcane-intellect-equipment-encounter'};
  g.tiles['1,0'].enemies=[{id:'E001',name:'Goblin Raider',hp:7,maxHp:7,conditions:[],encounterToken:g.activeEncounter320.token}];
  g.heroDeck.push({id:'H001-005',uid:'extra-printed-draw',name:'Driving Assault'});
 }
 if(staffEcho){
  g.heroRuntimeStates.Vaelis.hand[1]={id:'H004-002',uid:'staff-missile',name:'Arcane Missile',cost:1,
   category:'Attack',speed:'Action',traits:'Arcane; Spell'};
  g.tiles['1,0'].enemies[0].hp=12;
  g.tiles['1,0'].enemies[0].maxHp=12;
  g.tiles['1,0'].enemies[0].armor=0;
  if(echoSplash)g.tiles['1,0'].enemies.push({id:'E002',name:'Goblin Archer',hp:8,maxHp:8,armor:0,conditions:[],
   encounterToken:g.activeEncounter320.token});
 }
 if(maestro){
  g.partyHeroes=['Vaelis','Cassian'];g.levels.Cassian=maestro;g.xp.Cassian=maestro===5?1400:2000;
  g.equipped.Cassian={Accessory:[]};g.inventory.Cassian=[];
  g.heroRuntimeStates.Vaelis.conditions=['Inspired'];
  const row=n=>({id:`H008-00${n}`,uid:`maestro-intellect-${n}`,name:`Cassian card ${n}`});
  g.heroRuntimeStates.Cassian={x:0,y:0,hp:9,maxHp:9,actions:3,conditions:[],hand:[row(1)],
   deck:[2,3,4,5,6,7].map(row),discard:[]};
 }
}
function scoutAheadFixture(game,variant){
 const card=(id,uid,name)=>({id,uid,name,cost:1,speed:'Action'});
 game.activeHero='Lyra';game.partyHeroes=['Lyra','Aldric'];game.levels.Lyra=1;
 game.equipped.Lyra={Accessory:[]};game.inventory.Lyra=[];
 game.lyra={x:0,y:0,hp:8,actions:0,conditions:[]};
 game.lyraHand=[card('H002-012','first-scout-ahead','Scout Ahead'),card('H002-012','played-scout-ahead','Scout Ahead')];
 game.lyraDeck=[card('H002-001','opening-draw-one','Quick Strike'),card('H002-002','opening-draw-two','Backstab'),
  card('H002-014','scout-top','Shadow Signal'),card('H002-017','scout-next','Wall Runner'),
  card('H002-003','remaining','Expose Weakness')];
 game.lyraDiscard=[];
 if(['reveal','both','both-blocked'].includes(variant)){
  const html=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8');
  const locations=require('node:vm').runInNewContext(html.match(/^const LOCS=(\[[\s\S]+?^\])/m)[1]);
  const site=id=>clone(locations.find(tile=>tile.id===id));
  game.campaign.currentQuest='Q003';
  game.campaign.questStatus={Q003:'Available'};
  game.tiles={'0,0':{...site('L001'),enemies:[],visited:true,revealed:true,revealResolved:true,edges:{N:true,S:true}}};
  game.pool=[site('L013'),site('L002'),site('L043')];
  if(variant!=='reveal')game.lyra.conditions=['Stealth'];
  if(variant==='both-blocked')game.tiles['0,0'].edges={};
 }
}
function eagleEyeFixture(g,variant){
 g.activeHero='Rowan';g.partyHeroes=['Rowan','Aldric'];g.levels.Rowan=1;
 g.equipped.Rowan={Accessory:[]};g.inventory.Rowan=[];
 g.heroRuntimeStates.Rowan={hp:7,maxHp:9,actions:3,x:0,y:0,conditions:[],deck:[],discard:[],
  hand:['eagle-one','eagle-two'].map(uid=>({id:'H005-012',uid,name:'Eagle Eye',cost:1,category:'Support',speed:'Action'}))};
 g.pool=[['L004','River Crossing'],['L005','Ancient Ruins'],['L006','Goblin Lookout'],['L007','Abandoned Campsite']]
  .map(([id,name])=>({...g.tiles['0,0'],id,name}));
 g.searchDeck=[{id:'SD001',name:'Hidden Cache'},{id:'SD002',name:'Forgotten Supplies'}];
 if(variant==='maestro'||variant==='maestro-seven'){
  const levelSeven=variant==='maestro-seven';
  g.partyHeroes=['Rowan','Cassian'];g.levels.Cassian=levelSeven?7:5;g.xp.Cassian=levelSeven?2700:1400;
  g.heroRuntimeStates.Rowan.conditions=['Inspired'];
  g.equipped.Cassian={Accessory:[]};g.inventory.Cassian=[];
  g.heroRuntimeStates.Cassian={hp:6,maxHp:9,actions:3,x:0,y:0,conditions:[],hand:[],discard:[],
   deck:[{id:'H008-001',uid:'maestro-draw-top'},{id:'H008-002',uid:'maestro-draw-next'}]};
 }
}
function purificationFixture(g,enemyHazards=false){
 const elara=g.heroRuntimeStates.Elara,tile=g.tiles['0,0'];
 elara.hand=[
  {id:'H003-019',uid:'exact-rite',name:'Rite of Purification',cost:1,speed:'Action',category:'Utility'},
  {id:'H003-018',uid:'exact-holy',name:'Holy Insight',cost:1,speed:'Action',category:'Utility'},
 ];
 elara.deck=['H003-001','H003-002','H003-003','H003-004','H003-005','H003-006']
  .map(id=>({id,uid:`purification-deck-${id}`,name:id}));
 Object.assign(tile,{traps:2,miraTrap:1,consecratedUntilRound:2});
 if(enemyHazards){
  const W=require('../public/enemy-world-v1074.js');
  const firestarter={id:'E014',name:'Goblin Firestarter',hp:6,maxHp:6,enemyUid1074:'rite-firestarter'};
  const trapper={id:'E012',name:'Goblin Trapper',hp:6,maxHp:6,enemyUid1074:'rite-trapper'};
  tile.enemies=[firestarter,trapper];
  elara.conditions=['Burning'];elara.hp=8;
  const target=W.normalHero(g,'Elara');
  for(const key of ['0,0','1,0'])W.run(g,firestarter,'actionPlan',[target],{choices:{FireBomb:key}});
  W.run(g,trapper,'actionPlan',[target],{choices:{SetSnare:'0,0'}});
 }
}
async function port(){return new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})})}
async function server(dir,p){const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'..'),env:{...process.env,PORT:String(p),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let log='';for(const s of[child.stdout,child.stderr])s.on('data',d=>log=(log+d).slice(-9000));for(let n=0;n<150;n++){if(child.exitCode!==null)throw Error(log);try{if((await fetch(`http://127.0.0.1:${p}/health`)).ok)return {child,log:()=>log}}catch(_){}await new Promise(r=>setTimeout(r,40))}child.kill();throw Error(log||'Isolated server did not start')}
async function stop(host){if(host?.child.exitCode===null&&host.child.signalCode===null){const ended=once(host.child,'exit');host.child.kill('SIGTERM');await ended}}
async function client(p,room,hero){const ws=new WebSocket(`ws://127.0.0.1:${p}/ws`),messages=[];ws.on('message',raw=>messages.push(JSON.parse(String(raw))));await once(ws,'open');return {ws,messages,send(type,data){const at=messages.length;ws.send(JSON.stringify({type,room,from:hero,data}));return at},async wait(at,predicate){for(let n=0;n<350;n++){const found=messages.slice(at).find(predicate);if(found)return found;await new Promise(r=>setTimeout(r,10))}throw Error('Missing reply; got '+messages.slice(at).map(m=>m.type+':'+(m.data?.reason||'')).join(','))},async rpc(type,op,args={}){const id=args.id||`HEAL-WS-${Date.now()}-${Math.random()}`,at=this.send(type,{hero,round:1,op,...args,id});return this.wait(at,m=>m.data?.id===id&&/_(ACK|REJECTED)$/.test(m.type))},async canonical(){const at=this.send('REQUEST_STATE',{});return this.wait(at,m=>m.type==='ROOM_STATE')},async turn(){const at=this.send('REQUEST_TURN_STATE',{});return (await this.wait(at,m=>m.type==='TURN_STATE')).data},close(){ws.close()}}}
async function room(options={}){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-heal-server-33627-')),p=await port(),name='HEALING-LOCAL',clients=[];let host;try{host=await server(dir,p);const game=fixture(options);if(options.wallRunner)setupWallRunner1061(game,options.wallRunner);if(options.dashingAssault)setupDashingAssault1061(game);if(options.warpath)setupWarpath1061(game,options.warpath);if(options.dancingFootwork)setupDancingFootwork1061(game,options.dancingFootwork);if(options.miraShot)miraShotFixture(game);if(options.mechanicalTrap)mechanicalTrapFixture(game);if(options.engagementCard)engagementCardFixture1061(game,options.engagementCard);if(options.seraphineSupport)seraphineSupportFixture1061(game,options.seraphineSupport==='downed');if(options.rousingVerse)rousingVerseFixture(game,options.rousingVerse);if(options.eagleEye)eagleEyeFixture(game,options.eagleEye);if(options.scoutAhead)scoutAheadFixture(game,options.scoutAhead);if(options.rowanScoutAhead)rowanScoutAheadFixture(game,options.rowanScoutAhead);if(options.spiritMark)spiritMarkFixture(game);if(options.veyraTotem)veyraTotemFixture(game);if(options.purification)purificationFixture(game,options.purification==='enemy-hazards');if(options.arcaneIntellect)arcaneIntellectFixture(game,options.arcaneIntellect);const a=await client(p,name,game.activeHero);clients.push(a);let at=a.send('NEW_GAME_JOIN',{game});await a.wait(at,m=>m.type==='PARTY_LOBBY');const b=await client(p,name,game.partyHeroes[1]);clients.push(b);at=b.send('JOIN',{});await b.wait(at,m=>m.type==='PARTY_LOBBY');a.send('LOBBY_READY',{ready:true});b.send('LOBBY_READY',{ready:true});await a.wait(0,m=>m.type==='PARTY_LOBBY'&&m.data.players.length===2&&m.data.players.every(p=>p.ready));at=a.send('START_ADVENTURE',{});await a.wait(at,m=>m.type==='ADVENTURE_START');const claimed=await a.rpc('TURN_COMMAND','CLAIM_TURN');assert.equal(claimed.type,'TURN_COMMAND_ACK');return {a,b,dir,name,p,host,close:async()=>{for(const c of clients)c.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true})}}}catch(e){for(const c of clients)c.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true});throw e}}
const shepherd={cardId:'H003-016',cardUid:'shepherd',allyHero:'Aldric',healHero:'Aldric',tileKey:'1,0'};
const uids=rows=>(rows||[]).map(c=>c.uid);

test('H009-012 hosted Meditate heals only Kael, cleanses the named harmful Status and spends the exact copy', {timeout:20000},async()=>{
 const r=await room({meditate:true}),R=require('../public/healing-summons-rules-33627.js'),file=path.join(r.dir,r.name+'.json');
 const packet='MECHANICS_COMMAND',op='PLAY_HEAL_SUMMON',state=async player=>(await player.canonical()).data.game;
 const play={id:'kael-meditate-once',cardId:'H009-012',cardUid:'meditate-second',condition:'Hexed'};
 const inspect=game=>{
  const kael=R.body(game,'Kael');
  return {hp:kael.hp,actions:kael.actions,conditions:kael.conditions,aldricHp:game.hp,
   hand:uids(kael.hand),discard:uids(kael.discard)};
 };
 const deny=async(player,choice,reason)=>{
  const response=await player.rpc(packet,op,choice);
  assert.equal(response.type,'MECHANICS_COMMAND_REJECTED');
  assert.match(response.data.reason,reason);
 };
 let resumed;
 try{
  const before=inspect(await state(r.a));
  assert.deepEqual(before.hand,['meditate-first','meditate-second']);
  await deny(r.b,{...play,hero:'Kael'},/your own Hero|your Hero|own Hero|control/i);
  await deny(r.a,{...play,cardUid:'wrong'},/actual Meditate/);
  await deny(r.a,{...play,targetHero:'Aldric'},/only affects Kael/);
  await deny(r.a,{...play,condition:'Guarded'},/current harmful Status/);
  await deny(r.a,{...play,condition:null},/current harmful Status/);
  fs.mkdirSync(file+'.tmp');
  try{await deny(r.a,play,/could not be saved/)}finally{fs.rmdirSync(file+'.tmp')}
  assert.deepEqual(inspect(await state(r.b)),before);
  const committed=await r.a.rpc(packet,op,play);
  assert.equal(committed.type,'MECHANICS_COMMAND_ACK',committed.data.reason);
  assert.deepEqual([committed.data.result.cardUid,committed.data.result.healed,committed.data.result.removed],
   ['meditate-second',2,'Hexed']);
  assert.equal((await r.a.rpc(packet,op,play)).data.duplicate,true);
  const expected={...before,hp:before.hp+2,actions:before.actions-1,conditions:before.conditions.filter(row=>row!=='Hexed'),
   hand:['meditate-first'],discard:['meditate-second']};
  assert.deepEqual(inspect(await state(r.b)),expected);
  assert.deepEqual(inspect(JSON.parse(fs.readFileSync(file,'utf8')).state.game),expected);
  const rejoinToken3321=r.a.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.token;
  await new Promise(resolve=>{r.a.ws.once('close',resolve);r.a.close()});
  resumed=await client(Number(new URL(r.b.ws.url).port),r.name,'Kael');
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321}),message=>message.type==='ROOM_STATE');
  assert.deepEqual(inspect(await state(resumed)),expected);
 }finally{resumed?.close();await r.close()}
});

test('H003-019 hosted Rite of Purification spends its exact card, removes one named Trap, and shares protected Holy Insight', {timeout:20000},async()=>{
 const R=require('../public/healing-summons-rules-33627.js'),r=await room({purification:true}),file=path.join(r.dir,r.name+'.json');
 let resumed;
 try{
  const initial=await r.a.canonical(),before=initial.data.game;
  const read=async()=>(await r.a.canonical()).data.game;
  const site=R.holyInsightContext1061(before,'Elara');
  assert.equal(before.tiles['0,0'].traps,2);
  const packet='MECHANICS_COMMAND',op='PLAY_HEAL_SUMMON';
  const args={id:'rite-one',cardId:'H003-019',cardUid:'exact-rite',...site,purificationChoices:[{id:'traps'},{id:'insight'}]};
  const unauthorized=await r.b.rpc(packet,op,{...args,hero:'Elara'});
  assert.equal(unauthorized.type,'MECHANICS_COMMAND_REJECTED');
  const duplicateBenefit=await r.a.rpc(packet,op,{...args,purificationChoices:[{id:'insight'},{id:'insight'}]});
  assert.equal(duplicateBenefit.type,'MECHANICS_COMMAND_REJECTED');
  const forged=clone(initial.data);forged.game.objectiveInsight=999;forged.game.objectiveInsight1061={scope:site.insightScope,balance:777};
  await r.a.wait(r.a.send('GAME_PATCH_3322',{baseRevision:initial.revision,state:forged}),m=>m.type==='STATE');
  assert.equal((await read()).objectiveInsight,undefined);
  fs.mkdirSync(file+'.tmp');
  try{
   const denied=await r.a.rpc(packet,op,args);
   assert.equal(denied.type,'MECHANICS_COMMAND_REJECTED');assert.match(denied.data.reason,/saved/);
   const current=await read();assert.equal(current.tiles['0,0'].traps,2);assert.equal(current.objectiveInsight,undefined);
  }finally{fs.rmdirSync(file+'.tmp')}
  const rite=await r.a.rpc(packet,op,args);
  assert.equal(rite.type,'MECHANICS_COMMAND_ACK',rite.data.reason);
  assert.deepEqual(rite.data.result.purification,[{id:'traps',category:'hazard'},{id:'insight',category:'insight',insight:2,total:2}]);
  assert.equal((await r.a.rpc(packet,op,args)).data.duplicate,true);
  const holy=await r.a.rpc(packet,op,{id:'holy-second',cardId:'H003-018',cardUid:'exact-holy',...site,insightChoice:'insight'});
  assert.equal(holy.type,'MECHANICS_COMMAND_ACK',holy.data.reason);assert.equal(holy.data.result.holyInsight.total,4);
  const latest=await r.a.canonical(),stale=clone(latest.data);
  stale.game.objectiveInsight=333;stale.game.objectiveInsight1061.balance=500;
  stale.game.tiles['0,0'].traps=2;
  await r.a.wait(r.a.send('GAME_PATCH_3322',{baseRevision:latest.revision,state:stale}),m=>m.type==='STATE');
  const state=await read(),persisted=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  assert.equal(state.objectiveInsight,4);assert.equal(state.tiles['0,0'].traps,1);
  assert.equal(state.tiles['0,0'].miraTrap,1);
  assert.equal(R.body(state,'Elara').actions,R.body(before,'Elara').actions-2);
  assert.deepEqual(uids(R.body(state,'Elara').discard),['exact-rite','exact-holy']);
  assert.deepEqual(persisted.objectiveInsight1061,{scope:site.insightScope,balance:4});
  const rejoinToken3321=r.b.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.token;
  await new Promise(resolve=>{r.b.ws.once('close',resolve);r.b.close()});
  resumed=await client(Number(new URL(r.a.ws.url).port),r.name,'Aldric');
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321}),m=>m.type==='ROOM_STATE');
  const canonical=(await resumed.canonical()).data.game;
  assert.equal(canonical.objectiveInsight,4);assert.equal(canonical.tiles['0,0'].traps,1);
 }finally{resumed?.close();await r.close()}
});

test('H003-019 hosted Rite of Purification extinguishes only the selected Fire Bomb and preserves Burning', {timeout:20000},async t=>{
 const R=require('../public/healing-summons-rules-33627.js'),W=require('../public/enemy-world-v1074.js');
 const r=await room({purification:'enemy-hazards'}),file=path.join(r.dir,r.name+'.json');
 let resumed;
 try{
  const before=(await r.a.canonical()).data.game,site=R.purificationOptions1061(before,'Elara');
  const readPieces=game=>game.enemyRules1074.pieces.map(({id,kind,key,ability})=>({id,kind,key,ability}));
  const pieces=readPieces(before),fire=pieces.find(row=>row.kind==='Fire'&&row.key==='0,0');
  const other=pieces.find(row=>row.kind==='Fire'&&row.key==='1,0'),snare=pieces.find(row=>row.kind==='Snare');
  assert.equal(fire?.ability,'E014.FireBomb');assert.equal(other?.ability,'E014.FireBomb');assert.equal(snare?.ability,'E012.SetSnare');
  assert.ok(W.S.has(R.body(before,'Elara'),'Burning'));
  assert.equal(site.options.find(option=>option.pieceId===fire.id).label,'Remove Fire Token');
  assert.equal(site.options.find(option=>option.pieceId===snare.id).label,'Remove Goblin Snare');
  assert.ok(!site.options.some(option=>option.pieceId===other.id));
  const packet='MECHANICS_COMMAND',op='PLAY_HEAL_SUMMON';
  const command={id:'rite-fire-specific',cardId:'H003-019',cardUid:'exact-rite',tileKey:site.tileKey,insightScope:site.insightScope,
   purificationChoices:[{id:`enemy:${fire.id}`},{id:'insight'}]};
  for(const purificationChoices of [[{id:`enemy:${other.id}`}],[{id:`enemy:${fire.id}`},{id:`enemy:${snare.id}`}]])
   assert.equal((await r.a.rpc(packet,op,{...command,purificationChoices})).type,'MECHANICS_COMMAND_REJECTED');
  assert.equal((await r.b.rpc(packet,op,{...command,hero:'Elara'})).type,'MECHANICS_COMMAND_REJECTED');
  fs.mkdirSync(file+'.tmp');
  try{
   const failed=await r.a.rpc(packet,op,command);
   assert.equal(failed.type,'MECHANICS_COMMAND_REJECTED');assert.match(failed.data.reason,/could not be saved/);
   const canonical=(await r.b.canonical()).data.game;
   assert.deepEqual(readPieces(canonical),pieces);
   assert.deepEqual(R.body(canonical,'Elara'),R.body(before,'Elara'));
  }finally{fs.rmdirSync(file+'.tmp')}
  const accepted=await r.a.rpc(packet,op,command);
  assert.equal(accepted.type,'MECHANICS_COMMAND_ACK',accepted.data.reason);
  assert.deepEqual(accepted.data.result.purification,[{id:`enemy:${fire.id}`,category:'hazard'},
   {id:'insight',category:'insight',insight:2,total:2}]);
  assert.equal(accepted.data.result.enemyChanged1074,true);
  assert.equal((await r.a.rpc(packet,op,command)).data.duplicate,true);
  const verify=game=>{
   assert.deepEqual(readPieces(game),[other,snare]);
   assert.deepEqual(game.tiles['0,0'].traps,before.tiles['0,0'].traps);
   assert.equal(game.objectiveInsight,2);
   const actor=R.body(game,'Elara'),prior=R.body(before,'Elara');
   assert.equal(actor.hp,prior.hp);assert.equal(actor.actions,prior.actions-1);
   assert.deepEqual(actor.conditions,prior.conditions);
   assert.deepEqual(uids(actor.hand),uids(prior.hand).filter(uid=>uid!=='exact-rite'));
   assert.deepEqual(uids(actor.discard),[...uids(prior.discard),'exact-rite']);
  };
  verify((await r.b.canonical()).data.game);verify(JSON.parse(fs.readFileSync(file,'utf8')).state.game);
  const rejoinToken3321=r.b.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.token;
  await new Promise(resolve=>{r.b.ws.once('close',resolve);r.b.close()});
  resumed=await client(Number(new URL(r.a.ws.url).port),r.name,'Aldric');
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321}),m=>m.type==='ROOM_STATE');
  verify((await resumed.canonical()).data.game);
  t.diagnostic(JSON.stringify({removed:fire,remaining:[other,snare],burning:true,card:'exact-rite',actions:1,rollback:true,rejoin:true}));
 }finally{resumed?.close();await r.close()}
});


test('H007-011 hosted Animal Speech pays one card, resumes private inspection, and discards only one of the top two', {timeout:20000},async()=>{
 const r=await room({animalSpeech:true}),R=require('../public/healing-summons-rules-33627.js'),file=path.join(r.dir,r.name+'.json');
 const packet='EXPLORATION_COMMAND',game=async player=>(await player.canonical()).data.game;
 const start={id:'animal-speech-first',cardUid:'animal-speech-exact'};
 const reject=async(player,op,args,reason)=>{
  const response=await player.rpc(packet,op,args);
  assert.equal(response.type,'EXPLORATION_COMMAND_REJECTED');assert.match(response.data.reason,reason);
 };
 let resumed,restarted;
 try{
  const before=await game(r.a);
  const reduced=await r.a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:1-R.body(before,'Thorne').actions});
  assert.equal(reduced.type,'TURN_COMMAND_ACK',reduced.data.reason);
  await reject(r.b,R.animalSpeechStart1061,{...start,hero:'Thorne'},/connected Thorne/);
  await reject(r.a,R.animalSpeechStart1061,{...start,cardUid:'wrong'},/held Animal Speech/);
  fs.mkdirSync(file+'.tmp');
  try{await reject(r.a,R.animalSpeechStart1061,start,/could not be saved/)}finally{fs.rmdirSync(file+'.tmp')}
  assert.deepEqual(uids(R.body(await game(r.a),'Thorne').hand),[start.cardUid]);
  const paid=await r.a.rpc(packet,R.animalSpeechStart1061,start);
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  assert.deepEqual(paid.data.result,{awaitingChoice:true});
  assert.equal((await r.a.rpc(packet,R.animalSpeechStart1061,start)).data.duplicate,true);
  const current=await game(r.a),offer=R.currentAnimalSpeech1061(current)[R.animalSpeechPrivate1061];
  assert.deepEqual(offer.options.map(row=>row.id),['L004','L005']);
  assert.deepEqual(Object.keys(offer).sort(),['options','token']);
  assert.equal(R.currentAnimalSpeech1061(await game(r.b))[R.animalSpeechPrivate1061],undefined);
  assert.deepEqual(current.pool,before.pool);
  assert.deepEqual(current.searchDeck,before.searchDeck);
  assert.equal(R.body(current,'Thorne').actions,0);
  assert.deepEqual(uids(R.body(current,'Thorne').discard),[]);
  assert.equal((await r.a.turn()).pendingByHero.Thorne,true);
  assert.equal((await r.a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_REJECTED');
  const choice={id:'animal-speech-answer',token:offer.token,discardIndex:0};
  await reject(r.b,R.animalSpeechReply1061,{...choice,hero:'Thorne'},/connected Thorne/);
  await reject(r.a,R.animalSpeechReply1061,{...choice,discardIndex:2},/discard one/);

  const rejoinToken3321=r.a.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.token;
  await stop(r.host);
  const newPort=await port();restarted=await server(r.dir,newPort);
  resumed=await client(newPort,r.name,'Thorne');
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321}),message=>message.type==='ROOM_STATE'&&
   R.currentAnimalSpeech1061(message.data.game)?.[R.animalSpeechPrivate1061]);
  assert.deepEqual(R.currentAnimalSpeech1061(await game(resumed))[R.animalSpeechPrivate1061],offer);
  fs.mkdirSync(file+'.tmp');
  try{await reject(resumed,R.animalSpeechReply1061,choice,/could not be saved/)}finally{fs.rmdirSync(file+'.tmp')}
  assert.deepEqual((await game(resumed)).pool,before.pool);
  const settled=await resumed.rpc(packet,R.animalSpeechReply1061,choice);
  assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
  assert.equal((await resumed.rpc(packet,R.animalSpeechReply1061,choice)).data.duplicate,true);
  await reject(resumed,R.animalSpeechReply1061,{...choice,discardIndex:1},/different choice/);
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  for(const state of [saved,await game(resumed)]){
   assert.equal(R.currentAnimalSpeech1061(state),null);
   assert.deepEqual(state.pool.map(row=>row.id),['L005','L006','L007']);
   assert.deepEqual(state.explorationDiscard3304.map(row=>row.id),['L004']);
   assert.deepEqual(state.searchDeck,before.searchDeck);
   assert.deepEqual(state.tiles,before.tiles);
   assert.deepEqual(uids(R.body(state,'Thorne').discard),[start.cardUid]);
  }
  assert.equal((await resumed.turn()).passed.Thorne,true);
 }finally{resumed?.close();await stop(restarted);await r.close()}
});

test('H007-011 Animal Speech can keep both cards in order and then offers Cassian his own earned Maestro choice', {timeout:20000},async()=>{
 const r=await room({animalSpeech:'maestro'}),R=require('../public/healing-summons-rules-33627.js');
 const packet='EXPLORATION_COMMAND',game=async player=>(await player.canonical()).data.game;
 try{
  const before=await game(r.a);
  const paid=await r.a.rpc(packet,R.animalSpeechStart1061,{cardUid:'animal-speech-exact'});
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  const draft=R.currentAnimalSpeech1061(await game(r.a))[R.animalSpeechPrivate1061];
  assert.ok(draft);
  assert.equal(R.currentAnimalSpeech1061(await game(r.b)).maestro,undefined);
  const keep=await r.a.rpc(packet,R.animalSpeechReply1061,{token:draft.token,discardIndex:null});
  assert.deepEqual(keep.data.result,{discarded:false,awaitingMaestro:true});
  const offer=R.currentAnimalSpeech1061(await game(r.b)).maestro;
  const denied=await r.a.rpc(packet,R.animalSpeechMaestro1061,{hero:'Cassian',token:offer.token,accept:true});
  assert.equal(denied.type,'EXPLORATION_COMMAND_REJECTED');
  const answer={id:'animal-speech-maestro',token:offer.token,accept:true};
  assert.deepEqual((await r.b.rpc(packet,R.animalSpeechMaestro1061,answer)).data.result,{cardsDrawn:1});
  assert.equal((await r.b.rpc(packet,R.animalSpeechMaestro1061,answer)).data.duplicate,true);
  const state=await game(r.a);
  assert.equal(R.currentAnimalSpeech1061(state),null);
  assert.deepEqual(state.pool,before.pool);
  assert.deepEqual(state.explorationDiscard3304||[],[]);
  assert.deepEqual(state.searchDeck,before.searchDeck);
  assert.deepEqual(uids(R.body(state,'Cassian').hand),['maestro-top']);
  assert.equal(R.body(state,'Thorne').actions,R.body(before,'Thorne').actions-1);
 }finally{await r.close()}
});

test('H005-012 hosted Eagle Eye pays the exact card, reconnects to its private order, and touches only the top three Exploration cards', {timeout:20000},async()=>{
 const R=require('../public/healing-summons-rules-33627.js'),r=await room({eagleEye:true}),file=path.join(r.dir,r.name+'.json');
 let resumed;
 try{
  const game=async client=>(await client.canonical()).data.game;
  const before=await game(r.a),start={id:'eagle-start',cardUid:'eagle-two'},packet='EXPLORATION_COMMAND';
  const reject=async(client,op,args,reason)=>{
   const denied=await client.rpc(packet,op,args);
   assert.equal(denied.type,'EXPLORATION_COMMAND_REJECTED');assert.match(denied.data.reason,reason);
  };
  assert.equal((await r.a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:1-R.body(before,'Rowan').actions})).type,'TURN_COMMAND_ACK');
  await reject(r.b,R.eagleEyeStart1061,{...start,hero:'Rowan'},/connected Rowan/);
  await reject(r.a,R.eagleEyeStart1061,{...start,cardUid:'wrong-copy'},/held Eagle Eye/);
  fs.mkdirSync(file+'.tmp');
  try{await reject(r.a,R.eagleEyeStart1061,start,/could not be saved/)}finally{fs.rmdirSync(file+'.tmp')}
  assert.deepEqual(uids(R.body(await game(r.a),'Rowan').hand),['eagle-one','eagle-two']);
  const started=await r.a.rpc(packet,R.eagleEyeStart1061,start);
  assert.equal(started.type,'EXPLORATION_COMMAND_ACK',started.data.reason);
  assert.deepEqual(started.data.result,{awaitingOrder:true});
  assert.equal((await r.a.rpc(packet,R.eagleEyeStart1061,start)).data.duplicate,true);
  const paid=await game(r.a),picked=R.currentEagleEye1061(paid)[R.eagleEyePrivateKey1061];
  assert.deepEqual(picked.options.map(row=>row.id),['L004','L005','L006']);
  assert.equal(Object.hasOwn(picked,'claim'),false);
  assert.equal(R.currentEagleEye1061(await game(r.b))[R.eagleEyePrivateKey1061],undefined);
  assert.equal(R.body(paid,'Rowan').actions,0);
  assert.deepEqual(uids(R.body(paid,'Rowan').hand),['eagle-one']);
  assert.deepEqual(uids(R.body(paid,'Rowan').discard),['eagle-two']);
  assert.deepEqual(paid.pool,before.pool);
  assert.equal((await r.a.turn()).pendingByHero.Rowan,true);
  assert.equal((await r.a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_REJECTED');
  const reply={id:'eagle-order',token:picked.token,order:[2,0,1]};
  await reject(r.b,R.eagleEyeOrder1061,reply,/connected Rowan/);
  await reject(r.a,R.eagleEyeOrder1061,{...reply,order:[1,1,2]},/complete new order/);
  const rejoinToken3321=r.a.messages.find(m=>m.type==='REJOIN_CREDENTIAL').data.token;
  await new Promise(resolve=>{r.a.ws.once('close',resolve);r.a.close()});
  resumed=await client(Number(new URL(r.b.ws.url).port),r.name,'Rowan');
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321}),m=>m.type==='ROOM_STATE');
  assert.deepEqual(R.currentEagleEye1061(await game(resumed))[R.eagleEyePrivateKey1061],picked);
  fs.mkdirSync(file+'.tmp');
  try{await reject(resumed,R.eagleEyeOrder1061,reply,/could not be saved/)}finally{fs.rmdirSync(file+'.tmp')}
  assert.deepEqual((await game(resumed)).pool,before.pool);
  const settled=await resumed.rpc(packet,R.eagleEyeOrder1061,reply);
  assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
  assert.equal((await resumed.rpc(packet,R.eagleEyeOrder1061,reply)).data.duplicate,true);
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  for(const current of [saved,await game(r.b)]){
   assert.equal(R.currentEagleEye1061(current),null);
   assert.deepEqual(current.pool.map(row=>row.id),['L006','L004','L005','L007']);
   assert.deepEqual(current.searchDeck,before.searchDeck);
   assert.deepEqual(uids(R.body(current,'Rowan').discard),['eagle-two']);
  }
  assert.equal((await resumed.turn()).passed.Rowan,true);
 }finally{resumed?.close();await r.close()}
});

test('H005-012 hosted Eagle Eye offers the earned Maestro draw only after its order and only once this round', {timeout:20000},async()=>{
 const R=require('../public/healing-summons-rules-33627.js'),r=await room({eagleEye:'maestro'});
 try{
  const read=async client=>(await client.canonical()).data.game;
  const before=await read(r.a),hero='Cassian',type='EXPLORATION_COMMAND';
  assert.deepEqual(uids(R.body(before,hero).deck),['maestro-draw-top','maestro-draw-next']);
  for(const cardUid of ['eagle-two','eagle-one']){
   const start=await r.a.rpc(type,R.eagleEyeStart1061,{cardUid});
   assert.equal(start.type,'EXPLORATION_COMMAND_ACK',start.data.reason);
   const looking=R.currentEagleEye1061(await read(r.a)),shown=looking[R.eagleEyePrivateKey1061];
   assert.equal(looking.maestro,undefined);
   const premature=await r.b.rpc(type,R.eagleEyeMaestroOp1061,{token:shown.token,accept:true});
   assert.equal(premature.type,'EXPLORATION_COMMAND_REJECTED');
   const ordered=await r.a.rpc(type,R.eagleEyeOrder1061,{token:shown.token,order:[1,2,0]});
   assert.equal(ordered.type,'EXPLORATION_COMMAND_ACK',ordered.data.reason);
   const open=await read(r.b),offer=R.currentEagleEye1061(open)?.maestro;
   if(cardUid==='eagle-one'){assert.equal(offer,undefined);break}
   assert.equal(ordered.data.result.awaitingMaestro,true);
   assert.equal(offer.token,shown.token);
   assert.deepEqual(R.body(open,hero).hand,[]);
   const wrong=await r.a.rpc(type,R.eagleEyeMaestroOp1061,{token:offer.token,accept:true});
   assert.equal(wrong.type,'EXPLORATION_COMMAND_REJECTED');assert.match(wrong.data.reason,/connected Cassian/);
   const accepted={id:'maestro-eagle-accept',token:offer.token,accept:true};
   const answer=await r.b.rpc(type,R.eagleEyeMaestroOp1061,accepted);
   assert.equal(answer.type,'EXPLORATION_COMMAND_ACK',answer.data.reason);
   assert.deepEqual(answer.data.result,{cardsDrawn:1});
   assert.equal((await r.b.rpc(type,R.eagleEyeMaestroOp1061,accepted)).data.duplicate,true);
  }
  const after=await read(r.b);
  assert.equal(R.currentEagleEye1061(after),null);
  assert.deepEqual(uids(R.body(after,'Rowan').discard),['eagle-two','eagle-one']);
  assert.deepEqual(uids(R.body(after,hero).hand),['maestro-draw-top']);
  assert.deepEqual(uids(R.body(after,hero).deck),['maestro-draw-next']);
  assert.equal(R.body(after,hero).actions,R.body(before,hero).actions);
  assert.equal(after.heroAbilityRuntime3362.round['Cassian::Maestro Draw'],after.round);
 }finally{await r.close()}
});

test('H005-012 hosted Eagle Eye privately settles its paid Exploration order with level 7 Cassian', {timeout:20000},async()=>{
 const R=require('../public/healing-summons-rules-33627.js'),r=await room({eagleEye:'maestro-seven'});
 const read=async player=>(await player.canonical()).data.game;
 const packet='EXPLORATION_COMMAND',cardUid='eagle-two';
 let resumed;
 try{
  const before=await read(r.a),start={id:'eagle-seven-start',cardUid};
  assert.equal(before.levels.Cassian,7);
  assert.equal(R.body(before,'Cassian').x,R.body(before,'Rowan').x);
  assert.equal(R.body(before,'Cassian').y,R.body(before,'Rowan').y);
  assert.ok(R.body(before,'Rowan').conditions.some(status=>(status.name??status)==='Inspired'));
  assert.deepEqual(uids(R.body(before,'Rowan').hand),['eagle-one','eagle-two']);
  assert.equal((await r.b.rpc(packet,R.eagleEyeStart1061,{...start,hero:'Rowan'})).type,'EXPLORATION_COMMAND_REJECTED');
  const started=await r.a.rpc(packet,R.eagleEyeStart1061,start);
  assert.equal(started.type,'EXPLORATION_COMMAND_ACK',started.data.reason);
  assert.equal((await r.a.rpc(packet,R.eagleEyeStart1061,start)).data.duplicate,true);
  const paid=await read(r.a),pending=R.currentEagleEye1061(paid),order=pending[R.eagleEyePrivateKey1061];
  assert.deepEqual(order.options.map(row=>row.id),['L004','L005','L006']);
  assert.equal(pending.maestro,undefined);
  assert.equal(R.currentEagleEye1061(await read(r.b))[R.eagleEyePrivateKey1061],undefined);
  assert.deepEqual(paid.pool,before.pool);
  assert.deepEqual(R.body(paid,'Cassian').deck,R.body(before,'Cassian').deck);
  assert.equal(R.body(paid,'Rowan').actions,R.body(before,'Rowan').actions-1);
  assert.deepEqual(uids(R.body(paid,'Rowan').hand),['eagle-one']);
  assert.deepEqual(uids(R.body(paid,'Rowan').discard),[cardUid]);
  const reply={id:'eagle-seven-order',token:order.token,order:[2,0,1]};
  const denied=await r.b.rpc(packet,R.eagleEyeOrder1061,reply);
  assert.equal(denied.type,'EXPLORATION_COMMAND_REJECTED');
  const ordered=await r.a.rpc(packet,R.eagleEyeOrder1061,reply);
  assert.equal(ordered.type,'EXPLORATION_COMMAND_ACK',ordered.data.reason);
  assert.equal((await r.a.rpc(packet,R.eagleEyeOrder1061,reply)).data.duplicate,true);
  const saved=JSON.parse(fs.readFileSync(path.join(r.dir,r.name+'.json'),'utf8')).state.game;
  for(const view of [saved,await read(r.b)]){
   assert.equal(R.currentEagleEye1061(view)?.[R.eagleEyePrivateKey1061],undefined);
   assert.deepEqual(view.pool,[before.pool[2],before.pool[0],before.pool[1],...before.pool.slice(3)]);
   assert.deepEqual(view.searchDeck,before.searchDeck);
   assert.deepEqual(R.body(view,'Cassian').deck,R.body(before,'Cassian').deck);
   assert.deepEqual(uids(R.body(view,'Rowan').discard),[cardUid]);
   assert.deepEqual(R.eagleEyeBenefits1061(view),[{id:'maestro'},{id:'encore',recipients:['Cassian']}]);
  }
  const encore={id:'eagle-seven-encore',token:order.token,accept:true,benefit:'encore',recipient:'Cassian'};
  assert.equal((await r.a.rpc(packet,R.eagleEyeMaestroOp1061,encore)).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await r.b.rpc(packet,R.eagleEyeMaestroOp1061,{...encore,recipient:'Rowan'})).type,'EXPLORATION_COMMAND_REJECTED');
  const file=path.join(r.dir,r.name+'.json');
  fs.mkdirSync(file+'.tmp');
  try{
   const failed=await r.b.rpc(packet,R.eagleEyeMaestroOp1061,encore);
   assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');assert.match(failed.data.reason,/could not be saved/);
  }finally{fs.rmdirSync(file+'.tmp')}
  assert.deepEqual(R.eagleEyeBenefits1061(await read(r.b)),[{id:'maestro'},{id:'encore',recipients:['Cassian']}]);
  const inspired=await r.b.rpc(packet,R.eagleEyeMaestroOp1061,encore);
  assert.equal(inspired.type,'EXPLORATION_COMMAND_ACK',inspired.data.reason);
  assert.deepEqual(inspired.data.result,{recipient:'Cassian',inspired:true,awaitingMaestro:true});
  assert.equal((await r.b.rpc(packet,R.eagleEyeMaestroOp1061,encore)).data.duplicate,true);
  const peer=await read(r.a),unit=R.body(peer,'Cassian');
  assert.equal(unit.statusDurations33628.Inspired.duration,'Until the end of your next turn.');
  assert.deepEqual(unit.deck,R.body(before,'Cassian').deck);
  assert.deepEqual(R.eagleEyeBenefits1061(peer),[{id:'maestro'}]);
  const rejoinToken3321=r.b.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.token;
  r.b.close();await once(r.b.ws,'close');
  resumed=await client(r.p,r.name,'Cassian');
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321}),message=>message.type==='ROOM_STATE');
  assert.deepEqual(R.currentEagleEye1061(await read(resumed)).maestro,R.currentEagleEye1061(peer).maestro);
  const maestro=await resumed.rpc(packet,R.eagleEyeMaestroOp1061,{id:'eagle-seven-maestro',token:order.token,accept:true});
  assert.equal(maestro.type,'EXPLORATION_COMMAND_ACK',maestro.data.reason);
  assert.deepEqual(maestro.data.result,{cardsDrawn:1});
  const done=await read(r.a);
  assert.equal(R.currentEagleEye1061(done),null);
  assert.deepEqual(uids(R.body(done,'Cassian').hand),['maestro-draw-top']);
  assert.equal(R.body(done,'Cassian').actions,R.body(before,'Cassian').actions);
  assert.equal(done.eagleEyeEncoreUsed1061,done.round);
  assert.equal(done.eagleEyeMaestroUsed1061,done.round);
  const next=await r.a.rpc(packet,R.eagleEyeStart1061,{id:'new-eagle',cardUid:'eagle-one'});
  assert.equal(next.type,'EXPLORATION_COMMAND_ACK',next.data.reason);
  const nextOrder=R.currentEagleEye1061(await read(r.a))[R.eagleEyePrivateKey1061];
  const final=await r.a.rpc(packet,R.eagleEyeOrder1061,{id:'new-order',token:nextOrder.token,order:[0,1,2]});
  assert.deepEqual(final.data.result,{ordered:true});
  assert.equal(R.currentEagleEye1061(await read(r.a)),null);
 }finally{resumed?.close();await r.close()}
});

test('H004-012 hosted Arcane Intellect binds exact payment and persists the recipient’s own exact discard', {timeout:20000},async()=>{
 const R=require('../public/healing-summons-rules-33627.js'),r=await room({arcaneIntellect:{}});
 const file=path.join(r.dir,r.name+'.json');
 let resumed;
 try{
  const before=(await r.b.canonical()).data.game;
  assert.deepEqual(uids(before.heroDeck),['draw-top','draw-next','deck-bottom']);
  const castOp=R.arcaneIntellectCastOp1061,discardOp=R.arcaneIntellectDiscardOp1061;
  const cast={id:'cast-intellect',cardUid:'intellect-two',recipient:'Aldric'};
  const reject=async(player,op,args,reason)=>{
   const denied=await player.rpc('MECHANICS_COMMAND',op,args);
   assert.equal(denied.type,'MECHANICS_COMMAND_REJECTED');assert.match(denied.data.reason,reason);
  };
  await reject(r.b,castOp,{...cast,hero:'Vaelis'},/authenticated/);
  await reject(r.a,castOp,{...cast,cardUid:'not-held'},/held paid/);
  await reject(r.a,castOp,{...cast,recipient:'Lyra'},/living Hero/);
  const down=await r.a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:1-R.body(before,'Vaelis').actions});
  assert.equal(down.type,'TURN_COMMAND_ACK',down.data.reason);
  fs.mkdirSync(file+'.tmp');
  try{
   await reject(r.a,castOp,cast,/saved/);
   const unchanged=(await r.b.canonical()).data.game;
   assert.equal(R.body(unchanged,'Vaelis').actions,1);
   assert.deepEqual(uids(R.body(unchanged,'Vaelis').hand),uids(R.body(before,'Vaelis').hand));
   assert.deepEqual(uids(unchanged.heroDeck),uids(before.heroDeck));
  }finally{fs.rmdirSync(file+'.tmp')}
  const paid=await r.a.rpc('MECHANICS_COMMAND',castOp,cast);
  assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
  assert.deepEqual(paid.data.result,{cardsDrawn:2,awaitingDiscard:true});
  assert.equal((await r.a.rpc('MECHANICS_COMMAND',castOp,cast)).data.duplicate,true);
  const drawn=(await r.b.canonical()).data.game,offer=R.currentArcaneIntellect1061(drawn);
  assert.deepEqual([offer.recipient,offer.cardUid],['Aldric','intellect-two']);
  assert.equal(R.body(drawn,'Vaelis').actions,0);
  assert.deepEqual(uids(R.body(drawn,'Vaelis').hand),['intellect-one']);
  assert.deepEqual(uids(R.body(drawn,'Vaelis').discard),['intellect-two']);
  assert.deepEqual(uids(drawn.heroHand),['aldric-old','draw-top','draw-next']);
  assert.deepEqual(uids(drawn.heroDeck),['deck-bottom']);
  assert.equal(drawn.enemyRules1074.apprenticeWandCasts1061.Vaelis.cardUid,'intellect-two');
  assert.equal(drawn.enemyRules1074.runicSpellweaver1061.cardUid,'intellect-two');
  assert.equal((await r.a.turn()).pendingByHero.Vaelis,true);
  assert.equal((await r.a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_REJECTED');
  const answer={id:'discard-from-aldric',offerId:offer.id,discardUid:'draw-next'};
  await reject(r.a,discardOp,answer,/chosen Hero/);
  await reject(r.b,discardOp,{...answer,discardUid:'intellect-one'},/exact card/);
  const rejoinToken3321=r.b.messages.find(m=>m.type==='REJOIN_CREDENTIAL').data.token;
  await new Promise(resolve=>{r.b.ws.once('close',resolve);r.b.close()});
  resumed=await client(Number(new URL(r.a.ws.url).port),r.name,'Aldric');
  const rejoin=resumed.send('JOIN',{rejoinToken3321});
  await resumed.wait(rejoin,m=>m.type==='ROOM_STATE');
  assert.deepEqual(R.currentArcaneIntellect1061((await resumed.canonical()).data.game),offer);
  fs.mkdirSync(file+'.tmp');
  try{await reject(resumed,discardOp,answer,/saved/)}finally{fs.rmdirSync(file+'.tmp')}
  assert.deepEqual(uids((await resumed.canonical()).data.game.heroHand),uids(drawn.heroHand));
  const settled=await resumed.rpc('MECHANICS_COMMAND',discardOp,answer);
  assert.equal(settled.type,'MECHANICS_COMMAND_ACK',settled.data.reason);
  assert.deepEqual(settled.data.result,{discarded:'draw-next'});
  assert.equal((await resumed.rpc('MECHANICS_COMMAND',discardOp,answer)).data.duplicate,true);
  const persisted=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  assert.equal(R.currentArcaneIntellect1061(persisted),null);
  assert.deepEqual(uids(persisted.heroHand),['aldric-old','draw-top']);
  assert.deepEqual(uids(persisted.heroDiscard),['draw-next']);
  assert.equal((await r.a.turn()).passed.Vaelis,true);
 }finally{resumed?.close();await r.close()}
});

test('H004-012 hosted Arcane Intellect requires co-location and skips the discard at Arcane Locations', {timeout:20000},async()=>{
 const R=require('../public/healing-summons-rules-33627.js'),Ward=require('../public/arcane-ward-1061.js');
 const W=require('../public/enemy-world-v1074.js'),r=await room({arcaneIntellect:{arcane:true,adjacent:true,weapon:'EQ001'}});
 try{
  const ordinary=(await r.b.canonical()).data.game;
  assert.equal(W.arcaneLocation(ordinary,'0,0'),false);
  const marked=await r.a.rpc('MECHANICS_COMMAND',Ward.op,{cardUid:'intellect-ward',tileKey:'0,0'});
  assert.equal(marked.type,'MECHANICS_COMMAND_ACK',marked.data.reason);
  assert.equal(marked.data.result.cost,2);
  const before=R.body((await r.b.canonical()).data.game,'Vaelis');
  assert.ok(before.deck.length>=2,'the saved Arcane deck has two physical draws left after the turn starts');
  const op=R.arcaneIntellectCastOp1061,args={id:'arcane-intellect-self',cardUid:'intellect-two',recipient:'Aldric'};
  const denied=await r.a.rpc('MECHANICS_COMMAND',op,args);
  assert.equal(denied.type,'MECHANICS_COMMAND_REJECTED');assert.match(denied.data.reason,/living Hero/);
  const cast=await r.a.rpc('MECHANICS_COMMAND',op,{...args,recipient:'Vaelis'});
  assert.equal(cast.type,'MECHANICS_COMMAND_ACK',cast.data.reason);
  assert.deepEqual(cast.data.result,{cardsDrawn:2,waived:true});
  const canonical=(await r.b.canonical()).data.game;
  assert.equal(R.currentArcaneIntellect1061(canonical),null);
  assert.deepEqual(uids(R.body(canonical,'Vaelis').hand),[...uids(before.hand).filter(uid=>uid!==args.cardUid),...uids(before.deck.slice(0,2))]);
  assert.deepEqual(uids(R.body(canonical,'Vaelis').discard),['intellect-ward','intellect-two']);
  assert.deepEqual(uids(canonical.heroDeck),['draw-top','draw-next','deck-bottom']);
  assert.equal((await r.a.turn()).pendingByHero.Vaelis,false);
 }finally{await r.close()}
});

test('H004-012 hosted Vaelis can reconnect to his own discard after paying the last Action', {timeout:20000},async()=>{
 const R=require('../public/healing-summons-rules-33627.js'),r=await room({arcaneIntellect:{}});
 let resumed;
 try{
  const read=async()=>(await r.b.canonical()).data.game;
  const before=await read(),actor='Vaelis';
  assert.equal((await r.a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:1-R.body(before,actor).actions})).type,'TURN_COMMAND_ACK');
  const cast=await r.a.rpc('MECHANICS_COMMAND',R.arcaneIntellectCastOp1061,{id:'self-intellect-start',cardUid:'intellect-two',recipient:actor});
  assert.equal(cast.type,'MECHANICS_COMMAND_ACK',cast.data.reason);
  const committed=await read(),offer=R.currentArcaneIntellect1061(committed);
  assert.equal(offer?.recipient,actor);
  assert.deepEqual(uids(R.body(committed,actor).hand),['intellect-one']);
  const rejoinToken3321=r.a.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.token;
  await new Promise(resolve=>{r.a.ws.once('close',resolve);r.a.close()});
  assert.equal((await r.b.turn()).turnHero,actor);
  resumed=await client(Number(new URL(r.b.ws.url).port),r.name,actor);
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321}),message=>message.type==='ROOM_STATE');
  assert.deepEqual(R.currentArcaneIntellect1061(await read()),offer);
  const choice={id:'self-intellect-discard',offerId:offer.id,discardUid:'intellect-one'};
  const answer=await resumed.rpc('MECHANICS_COMMAND',R.arcaneIntellectDiscardOp1061,choice);
  assert.equal(answer.type,'MECHANICS_COMMAND_ACK',answer.data.reason);
  const settled=await read();
  assert.equal(R.currentArcaneIntellect1061(settled),null);
  assert.deepEqual(uids(R.body(settled,actor).discard),['intellect-two','intellect-one']);
  assert.equal((await resumed.turn()).passed[actor],true);
 }finally{resumed?.close();await r.close()}
});

test('H004-012 hosted Scholar’s Row keeps the ally discard until it has an active Arcane mark', {timeout:20000},async()=>{
 const R=require('../public/healing-summons-rules-33627.js'),r=await room({arcaneIntellect:{printed:true}});
 try{
  const before=(await r.b.canonical()).data.game;
  assert.equal(before.tiles['0,0'].id,'L068');assert.equal(before.arcaneWard3259,undefined);
  assert.equal(require('../public/enemy-world-v1074.js').arcaneLocation(before,'0,0'),false);
  const cast=await r.a.rpc('MECHANICS_COMMAND',R.arcaneIntellectCastOp1061,{
   id:'arcane-intellect-authored-location',cardUid:'intellect-two',recipient:'Aldric'});
  assert.equal(cast.type,'MECHANICS_COMMAND_ACK',cast.data.reason);
  assert.deepEqual(cast.data.result,{cardsDrawn:2,awaitingDiscard:true});
  const saved=(await r.b.canonical()).data.game;
  assert.equal(R.body(saved,'Vaelis').actions,R.body(before,'Vaelis').actions-1);
  assert.deepEqual(uids(R.body(saved,'Vaelis').discard),['intellect-two']);
  assert.deepEqual(uids(saved.heroHand),['aldric-old','draw-top','draw-next']);
  assert.deepEqual(uids(saved.heroDeck),['deck-bottom']);
  const offer=R.currentArcaneIntellect1061(saved);
  assert.equal(offer?.recipient,'Aldric');
  const answer=await r.b.rpc('MECHANICS_COMMAND',R.arcaneIntellectDiscardOp1061,{offerId:offer.id,discardUid:'draw-top'});
  assert.equal(answer.type,'MECHANICS_COMMAND_ACK',answer.data.reason);
  assert.deepEqual(uids((await r.b.canonical()).data.game.heroDiscard),['draw-top']);
 }finally{await r.close()}
});

test('H004-012 spends an actual Time Stop offer at 0 Actions and preserves the ally’s own discard',{timeout:20000},async()=>{
 const R=require('../public/healing-summons-rules-33627.js'),r=await room({arcaneIntellect:{timeStop:true}});
 const file=path.join(r.dir,r.name+'.json'),op=R.arcaneIntellectCastOp1061;
 try{
  const read=async()=>(await r.b.canonical()).data.game;
  const before=await read(),start={id:'arcane-intellect-after-time-stop',cardUid:'intellect-two',recipient:'Aldric'};
  const denied=await r.a.rpc('MECHANICS_COMMAND',op,{...start,timeStopOfferId:'forged-offer'});
  assert.equal(denied.type,'MECHANICS_COMMAND_REJECTED');assert.match(denied.data.reason,/current Time Stop/);
  assert.equal((await r.a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:2-R.body(before,'Vaelis').actions})).type,'TURN_COMMAND_ACK');
  const stop=await r.a.rpc('MECHANICS_COMMAND','RUNIC_TIME_STOP_START_1061',{cardUid:'intellect-time-stop'});
  assert.equal(stop.type,'MECHANICS_COMMAND_ACK',stop.data.reason);assert.equal(stop.data.result.cost,2);
  const stopped=await read(),offer=stopped.runicTimeStopOffer1061;
  assert.equal(R.body(stopped,'Vaelis').actions,0);assert.ok(offer?.id);
  assert.equal(R.timeStopArcaneIntellect1061(stopped,R.body(stopped,'Vaelis').hand.find(card=>card.uid===start.cardUid)),offer.id);
  assert.equal((await r.a.rpc('MECHANICS_COMMAND',op,start)).type,'MECHANICS_COMMAND_REJECTED');
  const command={...start,timeStopOfferId:offer.id};
  assert.equal((await r.b.rpc('MECHANICS_COMMAND',op,command)).type,'MECHANICS_COMMAND_REJECTED');
  fs.mkdirSync(file+'.tmp');
  try{
   assert.match((await r.a.rpc('MECHANICS_COMMAND',op,command)).data.reason,/could not be saved/);
   assert.deepEqual((await read()).runicTimeStopOffer1061,offer);
   assert.deepEqual(uids((await read()).heroHand),['aldric-old']);
  }finally{fs.rmdirSync(file+'.tmp')}
  const result=await r.a.rpc('MECHANICS_COMMAND',op,command);
  assert.equal(result.type,'MECHANICS_COMMAND_ACK',result.data.reason);
  assert.deepEqual(result.data.result,{cardsDrawn:2,awaitingDiscard:true,timeStop:true,cost:0});
  assert.equal((await r.a.rpc('MECHANICS_COMMAND',op,command)).data.duplicate,true);
  const saved=await read(),discard=R.currentArcaneIntellect1061(saved);
  assert.equal(saved.runicTimeStopOffer1061,undefined);
  assert.equal(R.body(saved,'Vaelis').actions,0);
  assert.deepEqual(uids(R.body(saved,'Vaelis').hand),['intellect-one']);
  assert.deepEqual(uids(R.body(saved,'Vaelis').discard),['intellect-time-stop','intellect-two']);
  assert.deepEqual(uids(saved.heroHand),['aldric-old','draw-top','draw-next']);
  assert.equal(discard.recipient,'Aldric');
  const answer={offerId:discard.id,discardUid:'draw-top'};
  assert.equal((await r.a.rpc('MECHANICS_COMMAND',R.arcaneIntellectDiscardOp1061,answer)).type,'MECHANICS_COMMAND_REJECTED');
  assert.equal((await r.b.rpc('MECHANICS_COMMAND',R.arcaneIntellectDiscardOp1061,answer)).type,'MECHANICS_COMMAND_ACK');
  const settled=await read();
  assert.deepEqual(uids(settled.heroHand),['aldric-old','draw-next']);
  assert.deepEqual(uids(settled.heroDiscard),['draw-top']);
  assert.equal((await r.a.turn()).passed.Vaelis,true);
 }finally{await r.close()}
});

for(const [weapon,field,bodyField] of [['EQ061','runicApprenticeCasts1061','apprenticeStaffUsedEncounter32611'],
 ['EQ074','runicWandCasts1061','wandTimeEncounter32612']])test(
 `H004-012 ${weapon} prices only the first Arcane card in the current Encounter at zero`,{timeout:20000},async()=>{
 const R=require('../public/healing-summons-rules-33627.js'),r=await room({arcaneIntellect:{weapon,encounter:true,printed:true,marked:true}});
 try{
  const read=async()=>(await r.b.canonical()).data.game,before=await read(),token=before.activeEncounter320?.token;
  assert.equal(token,'arcane-intellect-equipment-encounter');
  const cast=(cardUid)=>r.a.rpc('MECHANICS_COMMAND',R.arcaneIntellectCastOp1061,{id:weapon+':'+cardUid,cardUid,recipient:'Aldric'});
  const first=await cast('intellect-one');
  assert.equal(first.type,'MECHANICS_COMMAND_ACK',first.data.reason);
  assert.deepEqual(first.data.result,{cardsDrawn:2,waived:true,cost:0});
  const afterFirst=await read(),receipt={cardId:'H004-012',cardUid:'intellect-one',encounter:token,attack:false};
  assert.equal(R.body(afterFirst,'Vaelis').actions,R.body(before,'Vaelis').actions);
  assert.equal(R.body(afterFirst,'Vaelis')[bodyField],token);
  assert.deepEqual(afterFirst.enemyRules1074[field].Vaelis,receipt);
  assert.deepEqual(uids(afterFirst.heroHand),['aldric-old','draw-top','draw-next']);
  assert.equal((await cast('intellect-one')).data.duplicate,true);
  const second=await cast('intellect-two');
  assert.equal(second.type,'MECHANICS_COMMAND_ACK',second.data.reason);
  assert.deepEqual(second.data.result,{cardsDrawn:2,waived:true});
  const settled=await read();
  assert.equal(R.body(settled,'Vaelis').actions,R.body(before,'Vaelis').actions-1);
  assert.deepEqual(uids(R.body(settled,'Vaelis').hand),[]);
  assert.deepEqual(uids(R.body(settled,'Vaelis').discard),['intellect-one','intellect-two']);
  assert.deepEqual(uids(settled.heroHand),['aldric-old','draw-top','draw-next','deck-bottom','extra-printed-draw']);
  assert.deepEqual(settled.enemyRules1074[field].Vaelis,receipt);
 }finally{await r.close()}
});

test('H004-012 Archmage’s Staff prices the first actual Arcane card at zero outside an Encounter and saves its Round use',{timeout:20000},async()=>{
 const R=require('../public/healing-summons-rules-33627.js'),r=await room({arcaneIntellect:{weapon:'EQ067'}});
 const file=path.join(r.dir,r.name+'.json'),actor='Vaelis';
 let resumed;
 try{
  const read=async()=>(await r.b.canonical()).data.game;
  const starting=await read();
  assert.equal((await r.a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:1-R.body(starting,actor).actions})).type,'TURN_COMMAND_ACK');
  const request={id:'archmage-first-intellect',cardUid:'intellect-one',recipient:'Aldric'};
  const cast=(client,args)=>client.rpc('MECHANICS_COMMAND',R.arcaneIntellectCastOp1061,args);
  const before=await read();
  assert.equal(before.activeEncounter320??null,null);
  assert.equal(before.equippedInstances1061.Vaelis.Weapon.instanceId,'held-intellect-archmage-staff');
  assert.equal((await cast(r.b,request)).type,'MECHANICS_COMMAND_REJECTED');
  assert.match((await cast(r.a,{...request,cardUid:'wrong-copy'})).data.reason,/exact held paid Arcane Intellect/);
  fs.mkdirSync(file+'.tmp');
  try{
   assert.match((await cast(r.a,request)).data.reason,/Arcane Intellect choice could not be saved/);
   assert.deepEqual(await read(),before);
  }finally{fs.rmdirSync(file+'.tmp')}
  const first=await cast(r.a,request);
  assert.equal(first.type,'MECHANICS_COMMAND_ACK',first.data.reason);
  assert.deepEqual(first.data.result,{cardsDrawn:2,awaitingDiscard:true,cost:0});
  const afterFirst=await read(),body=R.body(afterFirst,actor),offer=R.currentArcaneIntellect1061(afterFirst);
  assert.equal(body.actions,1);
  assert.equal(body.archmageStaffRound32612,afterFirst.round);
  assert.deepEqual(uids(body.hand),['intellect-two']);
  assert.deepEqual(uids(body.discard),['intellect-one']);
  assert.equal(offer.recipient,'Aldric');
  assert.ok(afterFirst.adventureLog.some(line=>line.includes('Arcane Mastery: Arcane Intellect costs one fewer Action.')));
  const token=r.a.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.token;
  await new Promise(resolve=>{r.a.ws.once('close',resolve);r.a.close()});
  resumed=await client(Number(new URL(r.b.ws.url).port),r.name,actor);
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
  assert.equal(R.body((await resumed.canonical()).data.game,actor).archmageStaffRound32612,afterFirst.round);
  assert.equal((await cast(resumed,request)).data.duplicate,true);
  const answer={id:'archmage-intellect-discard',offerId:offer.id,discardUid:'draw-top'};
  assert.equal((await resumed.rpc('MECHANICS_COMMAND',R.arcaneIntellectDiscardOp1061,answer)).type,'MECHANICS_COMMAND_REJECTED');
  assert.equal((await r.b.rpc('MECHANICS_COMMAND',R.arcaneIntellectDiscardOp1061,answer)).type,'MECHANICS_COMMAND_ACK');
  const second=await cast(resumed,{id:'archmage-second-intellect',cardUid:'intellect-two',recipient:'Aldric'});
  assert.equal(second.type,'MECHANICS_COMMAND_ACK',second.data.reason);
  const settled=await read(),spent=R.body(settled,actor),disk=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  assert.equal(spent.actions,0);
  assert.equal(spent.archmageStaffRound32612,settled.round);
  assert.deepEqual(uids(spent.discard),['intellect-one','intellect-two']);
  assert.equal(R.currentArcaneIntellect1061(settled).recipient,'Aldric');
  assert.equal(R.body(disk,actor).archmageStaffRound32612,settled.round);
 }finally{resumed?.close();await r.close()}
});

test('H004-012 Archmage’s Staff uses the next Action if the paid Arcane Ward already used Arcane Mastery',{timeout:20000},async()=>{
 const R=require('../public/healing-summons-rules-33627.js'),Ward=require('../public/arcane-ward-1061.js');
 const r=await room({arcaneIntellect:{weapon:'EQ067',arcane:true}});
 try{
  const before=(await r.b.canonical()).data.game;
  const place=await r.a.rpc('MECHANICS_COMMAND',Ward.op,{cardUid:'intellect-ward',tileKey:'0,0'});
  assert.equal(place.type,'MECHANICS_COMMAND_ACK',place.data.reason);
  assert.equal(place.data.result.cost,1);
  const afterWard=(await r.b.canonical()).data.game;
  assert.equal(R.body(afterWard,'Vaelis').archmageStaffRound32612,before.round);
  const paid=await r.a.rpc('MECHANICS_COMMAND',R.arcaneIntellectCastOp1061,{cardUid:'intellect-one',recipient:'Aldric'});
  assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
  assert.deepEqual(paid.data.result,{cardsDrawn:2,waived:true});
  const settled=(await r.b.canonical()).data.game;
  assert.equal(R.body(settled,'Vaelis').actions,R.body(before,'Vaelis').actions-2);
  assert.equal(R.body(settled,'Vaelis').archmageStaffRound32612,before.round);
  assert.deepEqual(uids(R.body(settled,'Vaelis').discard),['intellect-ward','intellect-one']);
  assert.equal(R.currentArcaneIntellect1061(settled),null);
 }finally{await r.close()}
});

test('H004-012 Archmage’s Staff keeps the Encounter Spell Echo route separate',{timeout:20000},async()=>{
 const R=require('../public/healing-summons-rules-33627.js'),r=await room({arcaneIntellect:{weapon:'EQ067',encounter:true}});
 try{
  const before=(await r.b.canonical()).data.game;
  const cast=await r.a.rpc('MECHANICS_COMMAND',R.arcaneIntellectCastOp1061,{cardUid:'intellect-one',recipient:'Aldric'});
  assert.equal(cast.type,'MECHANICS_COMMAND_REJECTED',cast.data.reason);
  assert.match(cast.data.reason,/exact held paid Arcane Intellect/);
  assert.deepEqual((await r.b.canonical()).data.game,before);
 }finally{await r.close()}
});

for(const [waiver,splash=false] of [[false],[true],[true,true]])test(
 `H004-012 Spell Echo follows ${splash?'the Arcane waiver into the optional Arcane Missile hit':waiver?'the Arcane waiver and Cassian’s declined Maestro':'the owned discard and Cassian’s accepted Maestro'}`,{timeout:20000},async()=>{
 const R=require('../public/healing-summons-rules-33627.js'),Echo=require('../public/archmage-spell-echo-1061.js');
 const r=await room({arcaneIntellect:{weapon:'EQ067',encounter:true,staffEcho:true,maestro:6,marked:waiver,echoSplash:splash}});
 const file=path.join(r.dir,r.name+'.json'),hero='Vaelis',bard='Cassian';
 let resumed;
 try{
  const read=async()=>(await r.a.canonical()).data.game;
  const before=await read();
  const castCommand={id:'open-cast',cardUid:'intellect-one',recipient:bard};
  const cast=await r.a.rpc('MECHANICS_COMMAND',R.arcaneIntellectCastOp1061,castCommand);
  assert.equal(cast.type,'MECHANICS_COMMAND_ACK',cast.data.reason);
  assert.equal(cast.data.result.cost,0);
  assert.equal((await r.a.rpc('MECHANICS_COMMAND',R.arcaneIntellectCastOp1061,castCommand)).data.duplicate,true);
  let middle=await read();
  assert.equal(Echo.offer(middle,hero),null);
  if(!waiver){
   assert.equal(R.currentArcaneIntellectMaestro1061(middle),null);
   const discard=R.currentArcaneIntellect1061(middle),card=R.body(middle,bard).hand.at(-1);
   const command={id:'owned-recipient-discard',offerId:discard.id,discardUid:card.uid};
   assert.equal((await r.a.rpc('MECHANICS_COMMAND',R.arcaneIntellectDiscardOp1061,command)).type,'MECHANICS_COMMAND_REJECTED');
   assert.equal((await r.b.rpc('MECHANICS_COMMAND',R.arcaneIntellectDiscardOp1061,command)).type,'MECHANICS_COMMAND_ACK');
   middle=await read();
  }
  const maestro=R.currentArcaneIntellectMaestro1061(middle);
  assert.ok(maestro);
  assert.equal(Echo.offer(middle,hero),null);
  const maestroReply={id:'owned-maestro',offerId:maestro.id,accept:!waiver};
  assert.equal((await r.a.rpc('MECHANICS_COMMAND',R.arcaneIntellectMaestroOp1061,maestroReply)).type,'MECHANICS_COMMAND_REJECTED');
  const paid=await r.b.rpc('MECHANICS_COMMAND',R.arcaneIntellectMaestroOp1061,maestroReply);
  assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
  assert.equal(paid.data.result.awaitingSpellEcho,true);
  middle=await read();
  assert.equal(R.currentArcaneIntellectMaestro1061(middle),null);
  assert.equal(R.body(middle,bard).hand.length,R.body(before,bard).hand.length+2);
  const offer=Echo.offer(middle,hero),enemy=middle.tiles['1,0'].enemies[0];
  assert.equal(offer.sourceUid,'intellect-one');
  assert.equal(offer.sourceId,'H004-012');
  assert.deepEqual(Echo.cards(middle,hero).map(card=>card.uid),['staff-missile']);
  const [enemyId,eventId]=[enemy.roomEnemyId3301,'staff-echo-missile-hit'];
  const packet={
   id:'staff-echo-missile',
   sourceHash1074:require('../public/enemy-world-v1074.js').C.source.sha256,
   weaponAttack33621:{arcaneMissile1061:{cardUid:'staff-missile',primaryEventId:eventId,spellEchoId:offer.id}},
   enemyEvents1074:[{enemyId,incoming:3,afterDamage:3,beforeState:enemy.enemyState1074||{},attack:{eventId,attackerId:hero,
    attackerKind:'hero',isAttack:true,weaponAttack:false,ranged:true,damageType:'Physical',
    equipmentCard1061:'H004-002',arcaneMissileCardUid1061:'staff-missile'}}],
   changes:[{enemyId,hpDelta:-3}],
  };
  const second=middle.tiles['1,0'].enemies[1];
  if(splash){
   const target=second.roomEnemyId3301,followUp='staff-echo-missile-secondary';
   packet.weaponAttack33621.arcaneMissile1061.secondaryEventId=followUp;
   packet.enemyEvents1074.push({enemyId:target,incoming:1,afterDamage:1,beforeState:second.enemyState1074||{},attack:{
    eventId:followUp,attackerId:hero,attackerKind:'hero',isAttack:false,weaponAttack:false,ranged:true,damageType:'Physical',
    arcaneMissileSecond1061:true}});
   packet.changes.push({enemyId:target,hpDelta:-1});
   const replayTarget=clone(packet);
   replayTarget.enemyEvents1074[1].enemyId=enemyId;
   assert.match((await r.a.rpc('COMBAT_COMMAND',undefined,replayTarget)).data.reason,/legal Enemy targets/);
   assert.deepEqual(await read(),middle);
  }
  if(waiver&&!splash){
   const decline={id:'decline-staff-echo',offerId:offer.id};
   assert.equal((await r.a.rpc('MECHANICS_COMMAND',Echo.declineOp,decline)).type,'MECHANICS_COMMAND_ACK');
   const settled=await read();
   assert.equal(settled[Echo.field],undefined);
   assert.deepEqual(R.body(settled,hero),R.body(middle,hero));
   assert.equal((await r.a.rpc('COMBAT_COMMAND',undefined,packet)).type,'COMBAT_COMMAND_REJECTED');
   return;
  }
  const forged=clone(packet);
  forged.weaponAttack33621.arcaneMissile1061.spellEchoId='another-source';
  assert.equal((await r.a.rpc('COMBAT_COMMAND',undefined,forged)).type,'COMBAT_COMMAND_REJECTED');
  fs.mkdirSync(file+'.tmp');
  try{
   assert.match((await r.a.rpc('COMBAT_COMMAND',undefined,packet)).data.reason,/could not be saved/);
   assert.deepEqual(await read(),middle);
  }finally{fs.rmdirSync(file+'.tmp')}
  const echoed=await r.a.rpc('COMBAT_COMMAND',undefined,packet);
  assert.equal(echoed.type,'COMBAT_COMMAND_ACK',echoed.data.reason);
  assert.equal((await r.a.rpc('COMBAT_COMMAND',undefined,packet)).data.duplicate,true);
  assert.equal((await r.a.rpc('COMBAT_COMMAND',undefined,forged)).type,'COMBAT_COMMAND_REJECTED');
  assert.equal((await r.b.rpc('COMBAT_COMMAND',undefined,{...packet,hero})).type,'COMBAT_COMMAND_REJECTED');
  const after=await read(),vaelis=R.body(after,hero);
  assert.equal(vaelis.actions,R.body(middle,hero).actions);
  assert.equal(vaelis.archmageStaffRound32612,middle.round);
  assert.deepEqual(uids(vaelis.discard),['intellect-one','staff-missile']);
  assert.deepEqual(after[Echo.field].used,{sourceUid:'intellect-one',cardUid:'staff-missile'});
  assert.equal(after.tiles['1,0'].enemies[0].hp,enemy.hp-3);
  if(splash){
   assert.equal(echoed.data.arcaneMissile1061.secondaryEnemyId,second.roomEnemyId3301);
   assert.equal(after.tiles['1,0'].enemies[1].hp,second.hp-1);
  }
  assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')).state.game[Echo.field],after[Echo.field]);
  const original=r.a.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.token;
  await new Promise(resolve=>{r.a.ws.once('close',resolve);r.a.close()});
  resumed=await client(Number(new URL(r.a.ws.url).port),r.name,hero);
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321:original}),message=>message.type==='ROOM_STATE');
  assert.equal((await resumed.rpc('COMBAT_COMMAND',undefined,packet)).data.duplicate,true);
  assert.deepEqual((await resumed.canonical()).data.game[Echo.field],after[Echo.field]);
 }finally{resumed?.close();await r.close()}
});

for(const marked of [false,true])test(`H004-012 hosted Maestro ${marked?'level 6 waits for a decision and can be offered again after declining':'level 5 draws only after the recipient’s discard'}`,{timeout:20000},async()=>{
 const R=require('../public/healing-summons-rules-33627.js'),r=await room({arcaneIntellect:{weapon:'EQ001',maestro:marked?6:5,marked}});
 const file=path.join(r.dir,r.name+'.json'),actor='Vaelis',bard='Cassian';
 let resumed;
 try{
  const read=async()=>(await r.a.canonical()).data.game;
  const initial=await read();
  assert.equal((await r.a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:2-R.body(initial,actor).actions})).type,'TURN_COMMAND_ACK');
  const use=R.arcaneIntellectMaestroOp1061;
  const cast=cardUid=>r.a.rpc('MECHANICS_COMMAND',R.arcaneIntellectCastOp1061,{id:`maestro-${cardUid}`,cardUid,recipient:bard});
  const answerDiscard=(owner,offer,card)=>owner.rpc('MECHANICS_COMMAND',R.arcaneIntellectDiscardOp1061,
   {id:`maestro-discard-${card.uid}`,offerId:offer.id,discardUid:card.uid});
  const first=await cast('intellect-one');
  assert.equal(first.type,'MECHANICS_COMMAND_ACK',first.data.reason);
  let drawn=await read();
  if(marked){
   assert.deepEqual(first.data.result,{cardsDrawn:2,waived:true,awaitingMaestro:true});
   const offer=R.currentArcaneIntellectMaestro1061(drawn);
   const declined=await r.b.rpc('MECHANICS_COMMAND',use,{id:'decline-first-maestro',offerId:offer.id,accept:false});
   assert.deepEqual(declined.data.result,{declined:true});
   assert.equal((await read()).heroAbilityRuntime3362?.round?.['Cassian::Maestro Draw'],undefined);
   const second=await cast('intellect-two');
   assert.deepEqual(second.data.result,{cardsDrawn:2,waived:true,awaitingMaestro:true});
  }else{
   assert.deepEqual(first.data.result,{cardsDrawn:2,awaitingDiscard:true});
   assert.equal(R.currentArcaneIntellectMaestro1061(drawn),null);
   const early=await r.b.rpc('MECHANICS_COMMAND',use,{id:'early-maestro',offerId:'maestro-intellect-one',accept:true});
   assert.equal(early.type,'MECHANICS_COMMAND_REJECTED');
   const discard=R.currentArcaneIntellect1061(drawn),card=R.body(drawn,bard).hand.at(-1);
   assert.equal((await answerDiscard(r.a,discard,card)).type,'MECHANICS_COMMAND_REJECTED');
   const discarded=await answerDiscard(r.b,discard,card);
   assert.deepEqual(discarded.data.result,{discarded:card.uid,awaitingMaestro:true});
  }
  drawn=await read();
  const offer=R.currentArcaneIntellectMaestro1061(drawn),bardBefore=R.body(drawn,bard);
  assert.equal(R.currentArcaneIntellect1061(drawn),null);
  assert.equal(R.body(drawn,actor).actions,marked?0:1);
  assert.equal((await r.a.turn()).pendingByHero.Vaelis,true);
  assert.equal((await r.a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_REJECTED');
  const request={id:'answer-intellect-maestro',offerId:offer.id,accept:true};
  assert.equal((await r.a.rpc('MECHANICS_COMMAND',use,request)).type,'MECHANICS_COMMAND_REJECTED');
  const token=r.b.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.token;
  await new Promise(resolve=>{r.b.ws.once('close',resolve);r.b.close()});
  resumed=await client(Number(new URL(r.a.ws.url).port),r.name,bard);
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
  assert.deepEqual(R.currentArcaneIntellectMaestro1061((await resumed.canonical()).data.game),offer);
  const respond=args=>resumed.rpc('MECHANICS_COMMAND',use,args);
  assert.equal((await respond({...request,offerId:'wrong-cast'})).type,'MECHANICS_COMMAND_REJECTED');
  const beforeSave=await read();
  fs.mkdirSync(file+'.tmp');
  try{
   assert.match((await respond(request)).data.reason,/choice could not be saved/);
   assert.deepEqual(await read(),beforeSave);
  }finally{fs.rmdirSync(file+'.tmp')}
  const accepted=await respond(request);
  assert.equal(accepted.type,'MECHANICS_COMMAND_ACK',accepted.data.reason);
  assert.deepEqual(accepted.data.result,{cardsDrawn:1});
  assert.equal((await respond(request)).data.duplicate,true);
  const settled=await read(),bardAfter=R.body(settled,bard);
  assert.deepEqual(uids(bardAfter.hand),[...uids(bardBefore.hand),bardBefore.deck[0].uid]);
  assert.deepEqual(uids(bardAfter.deck),uids(bardBefore.deck.slice(1)));
  assert.equal(bardAfter.actions,bardBefore.actions);
  assert.equal(settled.heroAbilityRuntime3362.round['Cassian::Maestro Draw'],settled.round);
  assert.equal(R.currentArcaneIntellectMaestro1061(settled),null);
  assert.equal(R.currentArcaneIntellectMaestro1061(JSON.parse(fs.readFileSync(file,'utf8')).state.game),null);
  if(!marked){
   assert.equal((await cast('intellect-two')).type,'MECHANICS_COMMAND_ACK');
   const current=await read(),discard=R.currentArcaneIntellect1061(current),card=R.body(current,bard).hand.at(-1);
   assert.deepEqual((await answerDiscard(resumed,discard,card)).data.result,{discarded:card.uid});
   assert.equal(R.currentArcaneIntellectMaestro1061(await read()),null);
  }
 }finally{resumed?.close();await r.close()}
});

test('H004-012 high-level Parallel Cast uses the exact different first Spell and keeps its discard pending',{timeout:20000},async()=>{
 const R=require('../public/healing-summons-rules-33627.js'),r=await room({arcaneIntellect:{level:14,timeStop:true}});
 try{
  const read=async()=>(await r.b.canonical()).data.game;
  const initial=await read();assert.equal(initial.levels.Vaelis,14);
  const stop=await r.a.rpc('MECHANICS_COMMAND','RUNIC_TIME_STOP_START_1061',{cardUid:'intellect-time-stop'});
  assert.equal(stop.type,'MECHANICS_COMMAND_ACK',stop.data.reason);
  const stopped=await read(),offer=stopped.runicTimeStopOffer1061;
  assert.ok(offer?.id);
  const declined=await r.a.rpc('MECHANICS_COMMAND','RUNIC_TIME_STOP_DECLINE_1061',{offerId:offer.id});
  assert.equal(declined.type,'MECHANICS_COMMAND_ACK',declined.data.reason);
  const ready=await read(),before=R.body(ready,'Vaelis').actions;
  const paid=await r.a.rpc('MECHANICS_COMMAND',R.arcaneIntellectCastOp1061,{id:'parallel-intellect-one',cardUid:'intellect-one',recipient:'Aldric'});
  assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
  assert.deepEqual(paid.data.result,{cardsDrawn:2,awaitingDiscard:true});
  const pending=await read(),discard=R.currentArcaneIntellect1061(pending),progress=pending.enemyRules1074.runicVaelisSpells1061;
  assert.equal(R.body(pending,'Vaelis').actions,before);
  assert.deepEqual(uids(R.body(pending,'Vaelis').discard),['intellect-time-stop','intellect-one']);
  assert.deepEqual(progress.resolved,[{cardId:'H004-020',cardUid:'intellect-time-stop'},{cardId:'H004-012',cardUid:'intellect-one'}]);
  assert.equal(progress.parallel.cardUid,'intellect-one');
  assert.equal(discard.recipient,'Aldric');
  const answer=(offer,uid)=>r.b.rpc('MECHANICS_COMMAND',R.arcaneIntellectDiscardOp1061,{offerId:offer.id,discardUid:uid});
  assert.equal((await answer(discard,'draw-top')).type,'MECHANICS_COMMAND_ACK');
  const next=await r.a.rpc('MECHANICS_COMMAND',R.arcaneIntellectCastOp1061,{id:'parallel-intellect-two',cardUid:'intellect-two',recipient:'Aldric'});
  assert.equal(next.type,'MECHANICS_COMMAND_ACK',next.data.reason);
  const paidSecond=await read();
  assert.equal(R.body(paidSecond,'Vaelis').actions,before-1);
  assert.equal(paidSecond.enemyRules1074.runicVaelisSpells1061.parallel.cardUid,'intellect-one');
  assert.equal((await answer(R.currentArcaneIntellect1061(paidSecond),'draw-next')).type,'MECHANICS_COMMAND_ACK');
 }finally{await r.close()}
});

test('H004-012 Master of Reality settles one proven free echo and saves the recipient’s second discard',{timeout:20000},async()=>{
 const R=require('../public/healing-summons-rules-33627.js'),r=await room({arcaneIntellect:{level:16,encounter:true}});
 try{
  const read=async()=>(await r.b.canonical()).data.game;
  const initial=await read(),sourceUid='intellect-one';
  assert.equal(initial.levels.Vaelis,16);
  const start=await r.a.rpc('MECHANICS_COMMAND','RUNIC_MASTER_REALITY_1061',{id:'intellect-reality-start'});
  assert.equal(start.type,'MECHANICS_COMMAND_ACK',start.data.reason);
  assert.equal(start.data.result.cost,1);
  const cast={id:'intellect-reality-paid',cardUid:sourceUid,recipient:'Aldric'};
  const original=await r.a.rpc('MECHANICS_COMMAND',R.arcaneIntellectCastOp1061,cast);
  assert.equal(original.type,'MECHANICS_COMMAND_ACK',original.data.reason);
  const after=await read(),originalOffer=R.currentArcaneIntellect1061(after);
  const [echo]=Object.values(after.runicMasterReality1061.echoes);
  assert.equal(echo.sourceUid,sourceUid);
  assert.equal(echo.used,false);
  assert.equal(R.body(after,'Vaelis').actions,R.body(initial,'Vaelis').actions-2);
  const copy={id:'intellect-use-reality-echo',cardUid:echo.uid,recipient:'Aldric',realitySourceUid:echo.sourceUid};
  const use=(client,data=copy)=>client.rpc('MECHANICS_COMMAND',R.arcaneIntellectCastOp1061,data);
  const answer=(offer,discardUid)=>r.b.rpc('MECHANICS_COMMAND',R.arcaneIntellectDiscardOp1061,{offerId:offer.id,discardUid});
  assert.equal((await use(r.a)).type,'MECHANICS_COMMAND_REJECTED');
  assert.equal((await answer(originalOffer,'draw-top')).type,'MECHANICS_COMMAND_ACK');
  const beforeEcho=await read();
  assert.equal((await use(r.b)).type,'MECHANICS_COMMAND_REJECTED');
  assert.equal((await use(r.a,{...copy,realitySourceUid:'intellect-two'})).type,'MECHANICS_COMMAND_REJECTED');
  assert.equal((await use(r.a,{...copy,realitySourceUid:undefined})).type,'MECHANICS_COMMAND_REJECTED');
  const file=path.join(r.dir,r.name+'.json');
  fs.mkdirSync(file+'.tmp');
  try{
   const failure=await use(r.a);
   assert.match(failure.data.reason,/could not be saved/);
   assert.deepEqual(await read(),beforeEcho);
  }finally{fs.rmdirSync(file+'.tmp')}
  const free=await use(r.a);
  assert.equal(free.type,'MECHANICS_COMMAND_ACK',free.data.reason);
  assert.deepEqual(free.data.result,{cardsDrawn:2,awaitingDiscard:true,realityEcho:true,cost:0});
  const pending=await read(),pendingOffer=R.currentArcaneIntellect1061(pending);
  const owner=R.body(pending,'Vaelis');
  assert.equal(owner.actions,R.body(after,'Vaelis').actions);
  assert.deepEqual(uids(owner.discard),[sourceUid]);
  assert.deepEqual(uids(owner.hand),['intellect-two']);
  assert.deepEqual(Object.values(pending.runicMasterReality1061.echoes),[{...echo,used:true}]);
  assert.deepEqual(pending.enemyRules1074.runicVaelisSpells1061,after.enemyRules1074.runicVaelisSpells1061);
  assert.deepEqual(uids(pending.heroHand),['aldric-old','draw-next','deck-bottom','extra-printed-draw']);
  assert.equal((await use(r.a)).data.duplicate,true);
  assert.equal((await r.a.rpc('MECHANICS_COMMAND',R.arcaneIntellectDiscardOp1061,
   {offerId:pendingOffer.id,discardUid:'extra-printed-draw'})).type,'MECHANICS_COMMAND_REJECTED');
  assert.equal((await answer(pendingOffer,'extra-printed-draw')).type,'MECHANICS_COMMAND_ACK');
  assert.equal((await use(r.a,{...copy,id:'replay-consumed-echo'})).type,'MECHANICS_COMMAND_REJECTED');
  const settled=await read();
  assert.equal(R.currentArcaneIntellect1061(settled),null);
  assert.deepEqual(uids(settled.heroDiscard),['draw-top','extra-printed-draw']);
  assert.equal(JSON.parse(fs.readFileSync(file,'utf8')).state.game.runicMasterReality1061.echoes[echo.uid].used,true);
 }finally{await r.close()}
});

for(const marked of [false,true])test(`H004-012 EQ072 arms one free Shadow Step ${marked?'after a waived discard':'after the ally’s exact discard'}`,
 {timeout:20000},async()=>{
 const R=require('../public/healing-summons-rules-33627.js'),Wand=require('../public/wand-shadows-1061.js');
 const S=require('../public/status-rules-33627.js'),r=await room({arcaneIntellect:{weapon:'EQ072',marked}});
 try{
  const read=async()=>(await r.b.canonical()).data.game;
  const first=await read();
  const hold=await r.a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:1-S.body(first,'Vaelis').actions});
  assert.equal(hold.type,'TURN_COMMAND_ACK',hold.data.reason);
  const cast={id:'paid-intellect-shadow-step',cardUid:'intellect-one',recipient:'Aldric'};
  const paid=await r.a.rpc('MECHANICS_COMMAND',R.arcaneIntellectCastOp1061,cast);
  assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
  assert.equal(paid.data.result.cardsDrawn,2);
  let game=await read();
  assert.equal(S.body(game,'Vaelis').actions,0);
  assert.deepEqual(uids(S.body(game,'Vaelis').discard),[cast.cardUid]);
  assert.deepEqual(uids(game.heroHand),['aldric-old','draw-top','draw-next']);
  assert.equal(game.roomAuthority3300.turnHero,'Vaelis');
  assert.equal((await r.a.turn()).pendingByHero.Vaelis,true);
  const step={id:'intellect-shadow-movement',offerId:cast.id,tileKey:'1,0'};
  const move=(actor,args=step)=>actor.rpc('MECHANICS_COMMAND','SHADOW_STEP_1061',args);
  if(!marked){
   assert.equal(Wand.offer(game,'Vaelis'),null);
   assert.equal((await move(r.a)).type,'MECHANICS_COMMAND_REJECTED');
   const offer=R.currentArcaneIntellect1061(game);
   const discard={id:'finish-ally-intellect-for-shadow-step',offerId:offer.id,discardUid:'draw-top'};
   assert.equal((await r.a.rpc('MECHANICS_COMMAND',R.arcaneIntellectDiscardOp1061,discard)).type,'MECHANICS_COMMAND_REJECTED');
   const file=path.join(r.dir,r.name+'.json');
   fs.mkdirSync(file+'.tmp');
   try{
    const failure=await r.b.rpc('MECHANICS_COMMAND',R.arcaneIntellectDiscardOp1061,discard);
    assert.match(failure.data.reason,/could not be saved/);
    assert.deepEqual(await read(),game);
   }finally{fs.rmdirSync(file+'.tmp')}
   const accepted=await r.b.rpc('MECHANICS_COMMAND',R.arcaneIntellectDiscardOp1061,discard);
   assert.equal(accepted.type,'MECHANICS_COMMAND_ACK',accepted.data.reason);
   assert.equal(accepted.data.result.shadowStep.id,cast.id);
   assert.equal((await r.b.rpc('MECHANICS_COMMAND',R.arcaneIntellectDiscardOp1061,discard)).data.duplicate,true);
   game=await read();
   assert.deepEqual(uids(game.heroDiscard),['draw-top']);
  }else{
   assert.equal(paid.data.result.waived,true);
   assert.equal(paid.data.result.shadowStep.id,cast.id);
   assert.deepEqual(uids(game.heroDiscard),[]);
  }
  assert.equal(R.currentArcaneIntellect1061(game),null);
  const opportunity=Wand.offer(game,'Vaelis');
  assert.deepEqual(opportunity,{id:cast.id,hero:'Vaelis',from:'0,0',round:1,weapon:'EQ072',cardUid:cast.cardUid,cardId:'H004-012'});
  assert.deepEqual(Wand.moves(game,'Vaelis').map(tile=>tile.tileKey),['1,0']);
  assert.equal((await move(r.b,{...step,hero:'Vaelis'})).type,'MECHANICS_COMMAND_REJECTED');
  assert.equal((await move(r.a,{...step,id:'wrong-shadow-destination',tileKey:'2,0'})).type,'MECHANICS_COMMAND_REJECTED');
  assert.deepEqual(Wand.offer(await read(),'Vaelis'),opportunity);
  assert.equal((await r.a.rpc('MECHANICS_COMMAND',R.arcaneIntellectCastOp1061,cast)).data.duplicate,true);
  const moved=await move(r.a);
  assert.equal(moved.type,'MECHANICS_COMMAND_ACK',moved.data.reason);
  assert.equal(moved.data.result.cost,0);
  assert.deepEqual(moved.data.result.enemyEntries1074,[{hero:'Vaelis',fromKey:'0,0',toKey:'1,0'}]);
  const settled=await read(),vaelis=S.body(settled,'Vaelis');
  assert.deepEqual([vaelis.x,vaelis.y,vaelis.actions,S.moveActionsUsed(settled,'Vaelis')],[1,0,0,0]);
  assert.equal(Wand.offer(settled,'Vaelis'),null);
  assert.equal((await move(r.a,{...step,id:'replay-arcane-intellect-shadow-step'})).type,'MECHANICS_COMMAND_REJECTED');
  const saved=JSON.parse(fs.readFileSync(path.join(r.dir,r.name+'.json'),'utf8')).state.game;
  assert.deepEqual(S.body(saved,'Vaelis'),vaelis);
  assert.equal(Wand.offer(saved,'Vaelis'),null);
 }finally{await r.close()}
});

for(const independent of [false,true])
test(`H008-009 Inspiring Ballad authenticates all local recipients${independent?' and an independent Inspired grant':''}`,{timeout:20000},async()=>{
 const S=require('../public/status-rules-33627.js'),r=await room({rousingVerse:independent?'inspiring-ballad-independent':'inspiring-ballad'});
 const file=path.join(r.dir,r.name+'.json');
 const read=async()=>(await r.b.canonical()).data.game;
 const ledger=game=>Object.fromEntries(['Cassian','Aldric','Elara'].map(hero=>{
  const unit=S.body(game,hero);return [hero,{inspired:S.has(unit,'Inspired'),sources:unit.statusDurations33628?.Inspired?.sources??[]}];
 }));
 const state=game=>({actions:S.body(game,'Cassian').actions,hand:uids(S.body(game,'Cassian').hand),discard:uids(S.body(game,'Cassian').discard),grants:ledger(game)});
 try{
  const before=state(await read()),command={id:'paid-inspiring-ballad',cardId:'H008-009',cardUid:'ballad-first',verseHero:'Aldric'};
  const play=changes=>r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{...command,...changes});
  assert.equal((await play({id:'nonlocal-ballad-verse',verseHero:'Elara'})).type,'MECHANICS_COMMAND_REJECTED');
  assert.equal((await r.b.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{...command,id:'foreign-ballad'})).type,'MECHANICS_COMMAND_REJECTED');
  fs.mkdirSync(file+'.tmp');
  try{
   const denied=await play();assert.equal(denied.type,'MECHANICS_COMMAND_REJECTED');assert.match(denied.data.reason,/could not be saved/);
  }finally{fs.rmdirSync(file+'.tmp');}
  assert.deepEqual(state(await read()),before);
  const paid=await play();assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
  assert.deepEqual(paid.data.result.inspired,['Cassian','Aldric']);
  const settled=state(await read());
  assert.equal(settled.actions,before.actions-1);assert.deepEqual(settled.hand,['ballad-second']);
  assert.deepEqual(settled.discard,['ballad-first']);
  assert.equal(settled.grants.Cassian.sources[0].duration,'Until the start of Cassian’s next turn.');
  assert.deepEqual(settled.grants.Aldric.sources.map(row=>row.source),[
   ...(independent?['existing-inspiration']:[]),'H008-009','Rousing Verse:ballad-first',
  ]);
  assert.deepEqual(settled.grants.Elara,{inspired:false,sources:[]});
  assert.deepEqual(state(JSON.parse(fs.readFileSync(file,'utf8')).state.game),settled);
  assert.equal((await play()).data.duplicate,true);assert.deepEqual(state(await read()),settled);
  await r.a.rpc('TURN_COMMAND','PASS');
  const start=await r.b.rpc('TURN_COMMAND','CLAIM_TURN');assert.equal(start.type,'TURN_COMMAND_ACK',start.data.reason);
  assert.deepEqual(ledger(await read()),settled.grants);
  const end=await r.b.rpc('TURN_COMMAND','PASS');assert.equal(end.type,'TURN_COMMAND_ACK',end.data.reason);
  const interturn=await read();assert.equal(S.has(interturn,'Inspired'),true);
  assert.deepEqual(ledger(interturn).Aldric.sources.map(row=>row.source),[...(independent?['existing-inspiration']:[]),'H008-009']);
  const resumed=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  assert.deepEqual(ledger(resumed),ledger(interturn));
  S.heroStart(resumed,'Cassian',{token:'cassian-next-turn'});
  assert.equal(S.has(S.body(resumed,'Cassian'),'Inspired'),false);assert.equal(S.has(resumed,'Inspired'),independent);
 }finally{await r.close()}
});

test('H008-010 Distracting Tune authenticates a single local target and publishes only its time-bounded Weakened effect',{timeout:20000},async()=>{
 const R=require('../public/healing-summons-rules-33627.js'),W=require('../public/enemy-world-v1074.js'),S=W.S;
 const r=await room({rousingVerse:'distracting-tune'}),file=path.join(r.dir,r.name+'.json');
 try{
  const read=async()=>(await r.b.canonical()).data.game,before=await read();
  const targets=W.all(before),id=name=>targets.find(row=>row.en.name===name).uid;
  assert.deepEqual(R.distractingTuneTargets1061(before).map(row=>row.uid),[id('First'),id('Second')]);
  const command={id:'distracting-tune-second',cardId:'H008-010',cardUid:'H008-010-1',enemyId:id('Second'),verseHero:'Aldric'};
  for(const enemyId of [id('Adjacent'),id('Concealed')]){
   const denied=await r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{...command,enemyId});
   assert.equal(denied.type,'MECHANICS_COMMAND_REJECTED');assert.match(denied.data.reason,/visible Enemy/);
  }
  assert.equal((await r.b.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{...command,hero:'Cassian'})).type,'MECHANICS_COMMAND_REJECTED');
  const witness=game=>({actions:R.body(game,'Cassian').actions,hand:uids(R.body(game,'Cassian').hand),discard:uids(R.body(game,'Cassian').discard),
   enemies:W.all(game).map(({en})=>[en.name,en.hp,S.has(en,'Weakened')]),inspired:S.has(game,'Inspired')});
  fs.mkdirSync(file+'.tmp');
  try{
   const denied=await r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',command);
   assert.equal(denied.type,'MECHANICS_COMMAND_REJECTED');assert.match(denied.data.reason,/save/);
  }finally{fs.rmdirSync(file+'.tmp')}
  assert.deepEqual(witness(await read()),witness(before));
  const played=await r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',command);
  assert.equal(played.type,'MECHANICS_COMMAND_ACK',played.data.reason);
  assert.equal(played.data.result.weakened,true);assert.equal(played.data.result.enemyId,command.enemyId);
  const peer=await read(),saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  const expected={...witness(before),actions:R.body(before,'Cassian').actions-1,hand:['H008-010-0'],discard:[command.cardUid],inspired:true,
   enemies:targets.map(({en})=>[en.name,en.hp,en.name==='Second'])};
  assert.deepEqual(witness(peer),expected);assert.deepEqual(witness(saved),expected);
  assert.equal((await r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',command)).data.duplicate,true);
  assert.deepEqual(witness(await read()),expected);
  const enemy=W.find(saved,command.enemyId).en;
  assert.equal(enemy.statusDurations33628.Weakened.sources[0].duration,'Until the end of its next activation.');
  S.start(enemy,{round:2,token:'next-activation'});assert.equal(S.has(enemy,'Weakened'),true);
  S.end(enemy,{round:2,token:'next-activation'});assert.equal(S.has(enemy,'Weakened'),false);
 }finally{await r.close()}
});

test('Song of Rest authenticates Rousing Verse just for its recipient and preserves both paid and drawn physical cards',{timeout:20000},async()=>{
 const R=require('../public/healing-summons-rules-33627.js'),S=require('../public/status-rules-33627.js'),r=await room({rousingVerse:true});
 const file=path.join(r.dir,r.name+'.json');
 try{
  const read=async()=>(await r.b.canonical()).data.game;
  const before=await read(),actor=R.body(before,'Cassian');
  const commit=await r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{cardId:'H008-012',cardUid:'song-two',verseHero:'Aldric'});
  assert.equal(commit.type,'MECHANICS_COMMAND_ACK',commit.data.reason);
  const paid=await read(),offer=R.currentRousingVerse1061(paid);
  assert.equal(offer.recipient,'Aldric');assert.equal(offer.count,2);
  assert.equal((await r.a.turn()).pendingByHero.Cassian,true);
  assert.equal((await r.a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_REJECTED');
  assert.equal(R.body(paid,'Cassian').actions,actor.actions-1);
  assert.deepEqual(uids(R.body(paid,'Cassian').discard),['song-two']);
  assert.deepEqual([R.body(paid,'Cassian').hp,paid.hp],[actor.hp+1,before.hp+1]);
  assert.equal(S.has(paid,'Inspired'),true);assert.deepEqual(uids(paid.heroDeck),uids(before.heroDeck));
  const args={offerId:offer.id,accept:true,id:'accept-own-verse'},op=R.rousingVerseReplyOp1061;
  for(const spoof of [{}, {hero:'Aldric'}]){
   const rejected=await r.a.rpc('MECHANICS_COMMAND',op,{...args,...spoof});
   assert.equal(rejected.type,'MECHANICS_COMMAND_REJECTED');
  }
  fs.mkdirSync(file+'.tmp');
  try{
   const denied=await r.b.rpc('MECHANICS_COMMAND',op,args);
   assert.equal(denied.type,'MECHANICS_COMMAND_REJECTED');assert.match(denied.data.reason,/saved/);
  }finally{fs.rmdirSync(file+'.tmp')}
  const unchanged=await read();
  assert.deepEqual(uids(unchanged.heroHand),uids(paid.heroHand));assert.equal(R.currentRousingVerse1061(unchanged).stage,'offer');
  const drew=await r.b.rpc('MECHANICS_COMMAND',op,args);
  assert.equal(drew.type,'MECHANICS_COMMAND_ACK',drew.data.reason);
  assert.equal(drew.data.result.cardsDrawn,2);
  const duplicate=await r.b.rpc('MECHANICS_COMMAND',op,args);
  assert.equal(duplicate.data.duplicate,true);
  const drawn=await read();assert.equal(R.currentRousingVerse1061(drawn).stage,'discard');
  assert.deepEqual(uids(drawn.heroHand),[...uids(before.heroHand),...uids(before.heroDeck.slice(0,2))]);
  assert.deepEqual(uids(drawn.heroDeck),uids(before.heroDeck.slice(2)));
  const discard={offerId:offer.id,discardUid:before.heroDeck[1].uid};
  const foreign=await r.a.rpc('MECHANICS_COMMAND',op,discard);
  assert.equal(foreign.type,'MECHANICS_COMMAND_REJECTED');
  const settled=await r.b.rpc('MECHANICS_COMMAND',op,discard);
  assert.equal(settled.type,'MECHANICS_COMMAND_ACK',settled.data.reason);
  assert.equal((await r.a.turn()).pendingByHero.Cassian,false);
  const persisted=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  assert.equal(R.currentRousingVerse1061(persisted),null);
  assert.deepEqual(uids(persisted.heroDiscard),[discard.discardUid]);
  const later=await r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{cardId:'H008-012',cardUid:'song-one'});
  assert.equal(later.type,'MECHANICS_COMMAND_ACK',later.data.reason);assert.equal(later.data.result.awaitingVerse,null);
  const final=await read();assert.deepEqual(uids(R.body(final,'Cassian').discard),['song-two','song-one']);
  assert.deepEqual(uids(final.heroDiscard),[discard.discardUid]);
 }finally{await r.close()}
});

test('H003-012 authenticates both Bless copies, local recipients, the Consecrated draw and Divine Grace in a hosted save',{timeout:20000},async()=>{
 const S=require('../public/status-rules-33627.js'),r=await room({bless:true});
 try{
  const before=(await r.a.canonical()).data.game,elara=before.heroRuntimeStates.Elara;
  const args={cardId:'H003-012',cardUid:'authored-bless-2',targets:['Aldric','Thorne'],graceHero:'Aldric'};
  const gameRead=async player=>(await player.canonical()).data.game;
  const read=game=>{
   const actor=game.heroRuntimeStates.Elara;
   return {actions:actor.actions,graceRound:actor.supportInnateRound??null,hp:game.hp,
    held:uids(actor.hand),deck:uids(actor.deck),discard:uids(actor.discard),
    inspired:Object.fromEntries(game.partyHeroes.map(hero=>[hero,S.has(S.body(game,hero),'Inspired')]))};
  };
  for(const invalid of [{targets:['Aldric','Aldric']},{targets:['Elara']},{targets:['Rowan']},{graceHero:'Rowan'},
   {cardUid:'missing-bless'}]){
   const denied=await r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{...args,...invalid});
   assert.equal(denied.type,'MECHANICS_COMMAND_REJECTED');
   assert.deepEqual(read(await gameRead(r.b)),read(before));
  }
  const foreign=await r.b.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{...args,hero:'Elara'});
  assert.equal(foreign.type,'MECHANICS_COMMAND_REJECTED');

  const file=path.join(r.dir,r.name+'.json'),commit={...args,id:'exact-bless-once'};
  fs.mkdirSync(file+'.tmp');
  try{
   const denied=await r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',commit);
   assert.equal(denied.type,'MECHANICS_COMMAND_REJECTED');assert.match(denied.data.reason,/save/);
  }finally{fs.rmdirSync(file+'.tmp')}
  assert.deepEqual(read(await gameRead(r.b)),read(before));
  const first=await r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',commit);
  assert.equal(first.type,'MECHANICS_COMMAND_ACK',first.data.reason);
  assert.deepEqual(first.data.result.targets,['Aldric','Thorne']);assert.equal(first.data.result.drawn,1);
  assert.equal(first.data.result.graceHero,'Aldric');assert.ok(first.data.result.graceHeal>=2);
  const played=read(await gameRead(r.b));
  assert.equal(played.hp,before.hp+first.data.result.graceHeal);assert.equal(played.actions,elara.actions-1);
  assert.equal(played.graceRound,1);assert.deepEqual(played.discard,[args.cardUid]);
  assert.deepEqual(played.held,[...uids(elara.hand).filter(uid=>uid!==args.cardUid),elara.deck[0].uid]);
  assert.deepEqual(played.deck,uids(elara.deck.slice(1)));
  assert.deepEqual(played.inspired,{Elara:false,Aldric:true,Thorne:true,Rowan:false});
  const duplicate=await r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',commit);
  assert.equal(duplicate.data.duplicate,true);
  assert.deepEqual(read(await gameRead(r.b)),played);

  const secondArgs={cardId:args.cardId,cardUid:'authored-bless-1',targets:[]};
  const second=await r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',secondArgs);
  assert.equal(second.type,'MECHANICS_COMMAND_ACK',second.data.reason);
  assert.equal(second.data.result.drawn,1);assert.equal(second.data.result.graceHeal,0);
  const final=read(await gameRead(r.b));
  assert.deepEqual(final,{...played,actions:played.actions-1,
   held:[...played.held.filter(uid=>uid!==secondArgs.cardUid),played.deck[0]],deck:played.deck.slice(1),
   discard:[args.cardUid,secondArgs.cardUid]});
  assert.deepEqual(read(JSON.parse(fs.readFileSync(file,'utf8')).state.game),final);
 }finally{await r.close()}
});

test('actual room: Rosary Attack creation requires Elara’s exact paid card and persists one recovery with the damage',{timeout:20000},async()=>{
 const r=await room({consecrating:true});
 try{
  const {a,b,dir,name}=r,world=require('../public/enemy-world-v1074.js');
  const initial=(await a.canonical()).data.game;
  const id=initial.tiles['1,0'].enemies[0].roomEnemyId3301;
  const combat=(key,game,uid='held-consecrated-blow',by=a)=>{
   const enemy=game.tiles['1,0'].enemies[0];
   return by.rpc('COMBAT_COMMAND','',{id:key,sourceHash1074:world.C.source.sha256,changes:[{enemyId:id,hpDelta:-1}],
    enemyEvents1074:[{enemyId:id,incoming:1,afterDamage:1,beforeState:enemy.enemyState1074||{},attack:{eventId:key+'-hit',
     attackerId:'Elara',attackerKind:'hero',isAttack:true,ranged:true,equipmentCard1061:'H003-004',
     consecrationClaim33627:{id:'H003-004',uid}}}]});
  };
  const view=game=>[game.heroRuntimeStates.Elara.hp,game.heroRuntimeStates.Elara.prayerOfShelter1061?.round,
   game.tiles['0,0'].consecratedAuthority33627?.cardId,game.tiles['1,0'].enemies[0].hp,
   game.heroRuntimeStates.Elara.discard.filter(card=>card.uid==='held-consecrated-blow').length];
  let result=await combat('unpaid-blow',initial);
  assert.match(result.data.reason,/current paid Attack card/);
  result=await combat('borrowed-blow',initial,'held-consecrated-blow',b);
  assert.equal(result.type,'COMBAT_COMMAND_REJECTED');
  const paid=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'consecrating-attack-payment'});
  assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
  result=await combat('wrong-copy',initial,'other-copy');
  assert.match(result.data.reason,/current paid Attack card/);
  assert.deepEqual(view((await b.canonical()).data.game),view(initial));
  const at=b.messages.length;
  result=await combat('real-blow',initial);
  assert.equal(result.type,'COMBAT_COMMAND_ACK',result.data.reason);
  await b.wait(at,m=>m.type==='STATE'&&m.statusOnly33627===true&&m.data.game.tiles['0,0'].consecratedAuthority33627?.cardId==='H003-004');
  const committed=(await b.canonical()).data.game;
  const expected=[initial.heroRuntimeStates.Elara.hp+2,1,'H003-004',5,1];
  assert.deepEqual(view(committed),expected);
  assert.deepEqual(view(JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game),expected);
  const replayPayment=await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'consecrating-attack-payment'});
  assert.equal(replayPayment.type,'TURN_COMMAND_ACK',replayPayment.data.reason);
  result=await combat('replayed-copy',committed);
  assert.match(result.data.reason,/current paid Attack card/);
  assert.deepEqual(view((await a.canonical()).data.game),expected);
 }finally{await r.close()}
});

test('actual room: Rallying Presence heals nearby Heroes once per live combat across rollback, reconnect and another Encounter',{timeout:20000},async()=>{
 const r=await room({rally:true});let resumedHost,resumed;
 try{
  const activate=(socket,id,extra={})=>socket.rpc('MECHANICS_COMMAND','RALLYING_PRESENCE',{id,...extra});
  const initial=await r.a.canonical(),saveFile=path.join(r.dir,r.name+'.json');
  assert.equal((await activate(r.b,'rally-foreign',{hero:'Elara'})).type,'MECHANICS_COMMAND_REJECTED');
  fs.mkdirSync(saveFile+'.tmp');
  assert.match((await activate(r.a,'rally-first')).data.reason,/could not be saved/);
  fs.rmdirSync(saveFile+'.tmp');
  assert.equal((await r.a.canonical()).data.game.hp,0);
  const first=await activate(r.a,'rally-first',{targets:['Nobody'],amount:99});
  assert.equal(first.type,'MECHANICS_COMMAND_ACK',first.data.reason);
  assert.equal(first.data.result.cost,0);
  assert.deepEqual(first.data.result.healed,{Elara:2,Aldric:2});
  let peer=await r.b.canonical();
  assert.equal(peer.data.game.hp,2);
  assert.equal(peer.data.game.campaign.heroFates.Aldric.status,'Active');
  assert.equal(peer.data.game.heroRuntimeStates.Elara.hp,7);
  assert.equal(peer.data.game.heroRuntimeStates.Elara.actions,initial.data.game.heroRuntimeStates.Elara.actions);
  const stale=clone(initial.data);
  stale.game.activeEncounter320={id:'EN001',token:'fake-token'};
  const update=r.b.send('GAME_PATCH_3322',{baseRevision:peer.revision,state:stale});
  await r.b.wait(update,m=>m.type==='STATE');
  assert.match((await activate(r.a,'rally-early')).data.reason,/already used/);
  assert.equal((await activate(r.a,'rally-first')).data.duplicate,true);
  const draw=(socket,id,fixedSeverity=1)=>socket.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Search Card',origin:{x:0,y:0,hero:'Elara'},fixedSeverity,id});
  const resolve=(socket,drawn)=>socket.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:drawn.data.result.pending.encounterSerial33621,spawnedEnemies:[]});
  const merchant=await draw(r.a,'rally-merchant');
  assert.equal(merchant.data.result.pending.card.id,'EN029');
  assert.equal((await resolve(r.a,merchant)).type,'EXPLORATION_COMMAND_ACK');
  assert.match((await activate(r.a,'rally-after-merchant')).data.reason,/already used/);
  const combat=await draw(r.a,'rally-combat');
  assert.equal(combat.data.result.pending.card.id,'EN002');
  const report=await resolve(r.a,combat);
  assert.equal(report.type,'EXPLORATION_COMMAND_ACK',report.data.reason);
  const second=await activate(r.a,'rally-next');
  assert.equal(second.type,'MECHANICS_COMMAND_ACK',second.data.reason);
  assert.deepEqual(second.data.result.healed,{Elara:2,Aldric:2});
  assert.notEqual(second.data.result.encounter,first.data.result.encounter);
  peer=await r.b.canonical();
  assert.equal(peer.data.game.rallyingPresence1061.uses.length,2);
  assert.equal(peer.data.game.hp,4);
  r.a.ws.terminate();r.b.ws.terminate();await stop(r.host);
  const restartedPort=await port();resumedHost=await server(r.dir,restartedPort);
  resumed=await client(restartedPort,r.name,'Elara');
  await resumed.wait(resumed.send('JOIN',{}),m=>m.type==='ROOM_STATE');
  assert.equal((await activate(resumed,'rally-first')).data.duplicate,true);
  assert.match((await activate(resumed,'rally-rejoin')).data.reason,/already used/);
  const final=(await resumed.canonical()).data.game;
  assert.equal(final.hp,4);
  assert.deepEqual(final.rallyingPresence1061,peer.data.game.rallyingPresence1061);
 }finally{
  resumed?.close();await stop(resumedHost);await r.close();
 }
});

test('actual room: atomic Shepherd commits pair movement, chosen ally Health and both Hero draws to peer/state/save once',{timeout:20000},async()=>{
 const r=await room({passage:true});try{
  const before=(await r.a.canonical()).data.game,at=r.b.messages.length;
  const played=await r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{...shepherd,id:'PAIR-ONCE'});assert.equal(played.type,'MECHANICS_COMMAND_ACK',played.data.reason);assert.equal(played.data.result.healHero,'Aldric');assert.equal(played.data.result.heal,1);
  const broadcast=await r.b.wait(at,m=>m.type==='STATE'&&m.data.game?.heroRuntimeStates?.Elara?.x===1),g=(await r.a.canonical()).data.game;
  for(const actual of[g,broadcast.data.game]){assert.equal(actual.hero.x,1);assert.equal(actual.heroRuntimeStates.Elara.x,1);assert.equal(actual.hp,before.hp+1);assert.equal(actual.heroRuntimeStates.Elara.hp,before.heroRuntimeStates.Elara.hp);assert.equal(actual.heroRuntimeStates.Elara.actions,2);assert.ok(uids(actual.heroHand).includes('aldric-entry-draw'));assert.ok(uids(actual.heroRuntimeStates.Elara.hand).includes('elara-draw-3'));assert.equal(actual.heroDeck.length,0);assert.equal(actual.heroRuntimeStates.Elara.deck.length,0);assert.equal(actual.heroRuntimeStates.Elara.discard.filter(c=>c.uid==='shepherd').length,1);assert.equal(actual.heroAbilityRuntime3362.round['Asha::Spirit Passage:Aldric'],1);assert.equal(actual.heroAbilityRuntime3362.round['Asha::Spirit Passage:Elara'],1)}
  const replay=await r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{...shepherd,id:'PAIR-ONCE'});assert.equal(replay.data.duplicate,true);const final=(await r.b.canonical()).data.game;assert.equal(final.hp,g.hp);assert.deepEqual(final.heroHand,g.heroHand);assert.deepEqual(final.heroRuntimeStates.Elara.hand,g.heroRuntimeStates.Elara.hand);assert.equal(final.heroRuntimeStates.Elara.actions,2);
  const saved=JSON.parse(fs.readFileSync(path.join(r.dir,r.name+'.json'),'utf8')).state.game;assert.equal(saved.hp,g.hp);assert.equal(saved.heroRuntimeStates.Elara.x,1);assert.ok(uids(saved.heroHand).includes('aldric-entry-draw'));
 }finally{await r.close()}
});

for(const wearer of ['Thorne','Elara'])test(`actual room: existing Worldroot Awakening recovery with EQ142 on ${wearer} follows Thorne’s ownership`,{timeout:20000},async t=>{
 const r=await room({worldrootSymbol:wearer});let resumed;
 try{
  const initial=(await r.a.canonical()).data.game;
  const move={...shepherd,id:'worldroot-symbol-movement',healHero:'Elara'};
  const played=await r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',move);
  assert.equal(played.type,'MECHANICS_COMMAND_ACK',played.data.reason);
  assert.equal(played.data.result.heal,1);
  const savePath=path.join(r.dir,r.name+'.json');
  const witness=game=>({round:game.round,markers:[game.tiles['1,0'].worldroot3362,game.tiles['1,0'].vineTerrain32526],
   aldric:{x:game.hero.x,hp:game.hp},
   elara:{x:game.heroRuntimeStates.Elara.x,hp:game.heroRuntimeStates.Elara.hp,discard:uids(game.heroRuntimeStates.Elara.discard)},
   entry:{elara:game.heroAbilityRuntime3362.quest['Elara::Worldroot Entry'],aldric:game.heroAbilityRuntime3362.quest['Aldric::Worldroot Entry']},
   thorneUse:game.heroRuntimeStates.Thorne.equipmentLoot33612?.['eq142:round']??null,
   elaraUse:game.heroRuntimeStates.Elara.equipmentLoot33612?.['eq142:round']??null,
   elaraProtection:game.heroRuntimeStates.Elara.equipmentLoot33612?.steadfastPrayerRound??null,
   aldricProtection:game.equipmentLoot33612?.steadfastPrayerRound??null});
  const before={elara:initial.heroRuntimeStates.Elara.hp,aldric:initial.hp};
  const peer=witness((await r.b.canonical()).data.game),saved=witness(JSON.parse(fs.readFileSync(savePath,'utf8')).state.game);
  t.diagnostic(JSON.stringify({before,peer,saved}));
  assert.deepEqual(peer,saved);
  assert.deepEqual(peer.markers,[true,true]);
  assert.deepEqual(peer.aldric,{x:1,hp:before.aldric+2});
  assert.deepEqual(peer.elara,{x:1,hp:before.elara+3,discard:['shepherd']});
  assert.deepEqual(peer.entry,{elara:true,aldric:true});
  const expectedUse=wearer==='Thorne'?peer.round:null;
  assert.deepEqual({thorneUse:peer.thorneUse,elaraUse:peer.elaraUse,elaraProtection:peer.elaraProtection,aldricProtection:peer.aldricProtection},
   {thorneUse:expectedUse,elaraUse:null,elaraProtection:expectedUse,aldricProtection:null});
  assert.equal((await r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',move)).data.duplicate,true);
  const closed=once(r.b.ws,'close');r.b.close();await closed;
  resumed=await client(Number(new URL(r.b.ws.url).port),r.name,'Aldric');
  await resumed.wait(resumed.send('JOIN',{}),message=>message.type==='ROOM_STATE');
  assert.deepEqual(witness((await resumed.canonical()).data.game),peer);
 }finally{resumed?.close();await r.close()}
});

test('actual room: Worldroot Awakening saves exactly one Action and its current-location receipt atomically',{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-worldroot-placement-')),p=await port(),name='WORLDROOT-PLACEMENT';
 const clients=[];let host;
 try{
  host=await server(dir,p);
  const seed=fixture();
  seed.partyHeroes=['Thorne','Aldric'];seed.activeHero='Thorne';
  seed.heroRuntimeStates.Thorne={hp:9,maxHp:9,actions:3,x:1,y:0,conditions:[],deck:[],hand:[],discard:[]};
  seed.levels.Thorne=12;seed.xp.Thorne=7700;seed.inventory.Thorne=[];seed.equipped.Thorne={Accessory:[]};
  const thorne=await client(p,name,'Thorne');clients.push(thorne);
  await thorne.wait(thorne.send('NEW_GAME_JOIN',{game:seed}),m=>m.type==='PARTY_LOBBY');
  const aldric=await client(p,name,'Aldric');clients.push(aldric);
  await aldric.wait(aldric.send('JOIN',{}),m=>m.type==='PARTY_LOBBY');
  thorne.send('LOBBY_READY',{ready:true});aldric.send('LOBBY_READY',{ready:true});
  await thorne.wait(0,m=>m.type==='PARTY_LOBBY'&&m.data.players.length===2&&m.data.players.every(row=>row.ready));
  await thorne.wait(thorne.send('START_ADVENTURE',{}),m=>m.type==='ADVENTURE_START');
  assert.equal((await thorne.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const op='PLACE_WORLDROOT_AWAKENING_1061',request={id:'worldroot-placement',tileKey:'1,0'};
  const place=(owner,args={})=>owner.rpc('MECHANICS_COMMAND',op,{...request,...args});
  const saveFile=path.join(dir,name+'.json');
  const view=g=>({actions:g.heroRuntimeStates.Thorne.actions,used:g.heroAbilityRuntime3362?.quest?.['Thorne::Worldroot Awakening']??false,
   marked:Object.keys(g.tiles).filter(key=>g.tiles[key].worldroot3362),vines:Object.keys(g.tiles).filter(key=>g.tiles[key].vineTerrain32526),
   receipt:g.worldrootAwakening1061??null});
  const before=view((await thorne.canonical()).data.game);
  assert.deepEqual(before,{actions:3,used:false,marked:[],vines:[],receipt:null});
  const baseline=JSON.parse(fs.readFileSync(saveFile,'utf8'));
  assert.equal((await place(aldric,{id:'foreign-placement'})).type,'MECHANICS_COMMAND_REJECTED');
  assert.match((await place(thorne,{id:'wrong-location',tileKey:'0,0'})).data.reason,/current revealed Location/);
  fs.mkdirSync(saveFile+'.tmp');
  try{
   const failed=await place(thorne);
   assert.equal(failed.type,'MECHANICS_COMMAND_REJECTED');assert.match(failed.data.reason,/could not be saved/);
   assert.deepEqual(view((await aldric.canonical()).data.game),before);
   assert.deepEqual(JSON.parse(fs.readFileSync(saveFile,'utf8')),baseline);
  }finally{fs.rmdirSync(saveFile+'.tmp')}
  const paid=await place(thorne);
  assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
  assert.equal(paid.data.result.cost,1);assert.equal(paid.data.turn.actions.Thorne,2);
  const receipt=paid.data.result.worldroot;
  assert.deepEqual(receipt,{hero:'Thorne',tileKey:'1,0',tileId:'L003',round:1,scope:receipt.scope,commandId:request.id});
  const expected={actions:2,used:true,marked:['1,0'],vines:['1,0'],receipt};
  assert.deepEqual(view((await aldric.canonical()).data.game),expected);
  assert.deepEqual(view(JSON.parse(fs.readFileSync(saveFile,'utf8')).state.game),expected);
  assert.match((await place(thorne,{tileKey:'0,0'})).data.reason,/different Worldroot placement/);
  assert.match((await place(thorne,{id:'second-worldroot'})).data.reason,/already used/);
  const closed=once(thorne.ws,'close');thorne.close();await closed;
  const resumed=await client(p,name,'Thorne');clients.push(resumed);
  await resumed.wait(resumed.send('JOIN',{}),m=>m.type==='ROOM_STATE');
  const replay=await place(resumed);assert.equal(replay.data.duplicate,true);
  assert.deepEqual(replay.data.result.worldroot,receipt);
  assert.deepEqual(view((await resumed.canonical()).data.game),expected);
  t.diagnostic(JSON.stringify({before,paid:expected,replay:replay.data.duplicate}));
 }finally{for(const player of clients)player.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true})}
});

test('actual room: last Action card entry holds ownership and rejects Pass until its First Visit Encounter resolves',{timeout:20000},async()=>{
 const r=await room({entry:true});try{
  assert.equal((await r.a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');const played=await r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',shepherd);assert.equal(played.type,'MECHANICS_COMMAND_ACK',played.data.reason);
  let current=await r.a.canonical(),g=current.data.game;assert.equal(g.heroRuntimeStates.Elara.actions,0);assert.equal(g.heroRuntimeStates.Elara.x,1);assert.equal(g.hero.x,1);assert.equal(g.healingEntries33627.Elara.actor,'Elara');assert.equal(g.roomAuthority3300.turnHero,'Elara');assert.equal(g.round,1);assert.equal(g.tiles['1,0'].visited,false);
  const early=await r.a.rpc('TURN_COMMAND','PASS');assert.equal(early.type,'TURN_COMMAND_REJECTED');assert.match(early.data.reason,/First Visit|pending|prompt|entry/i);
  const draw=await r.a.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'First Visit',origin:{x:1,y:0,hero:'Elara',firstVisitTileKey:'1,0'},fixedSeverity:2});assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);assert.equal(draw.data.result.pending.hero,'Elara');assert.equal(draw.data.result.pending.card.id,'EN029');assert.equal(draw.data.result.pending.firstVisitTileKey,'1,0');assert.equal(draw.data.turn.turnHero,'Elara');assert.equal(draw.data.turn.actions.Elara,0);
  const pending=await r.a.canonical();assert.equal(pending.data.game.healingEntries33627?.Elara,undefined);assert.equal(pending.data.explorationAuthority3305.pendingByHero.Elara.kind,'encounter');assert.equal(pending.data.game.tiles['1,0'].visited,false);
  const during=await r.a.rpc('TURN_COMMAND','PASS');assert.equal(during.type,'TURN_COMMAND_REJECTED');assert.match(during.data.reason,/Encounter|pending|prompt|First Visit/i);
  const resolved=await r.a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{spawnedEnemies:[]});assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);current=await r.a.canonical();g=current.data.game;assert.equal(g.tiles['1,0'].visited,true);assert.equal(g.encDiscard.filter(c=>c.id==='EN029').length,1);assert.equal(current.data.explorationAuthority3305.pendingByHero.Elara,undefined);assert.equal(g.healingEntries33627?.Elara,undefined);assert.equal(g.activeMerchant.sourceCard,'EN029');const turn=await r.a.turn();assert.equal(turn.pendingByHero.Elara,false);
  // The server may automatically complete a spent activation; otherwise Pass is legal now.
  if(turn.turnHero==='Elara')assert.equal((await r.a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
  const peer=(await r.b.canonical()).data.game;assert.equal(peer.tiles['1,0'].visited,true);assert.equal(peer.encDiscard.filter(c=>c.id==='EN029').length,1);assert.equal(peer.hp,g.hp);
 }finally{await r.close()}
});

test('actual room: H016-013 waits for its own First Visit before paying the one Totem draw',{timeout:20000},async()=>{
 const r=await room({entry:true,spiritWalk:true}),{a,b}=r;
 const view=game=>{
  const asha=game.heroRuntimeStates.Asha;
  return {site:[asha.x,asha.y],hand:uids(asha.hand),deck:uids(asha.deck),discard:uids(asha.discard)};
 };
 try{
  const cardUid='physical-spirit-walk';
  assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
  const paid=await a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{cardId:'H016-013',cardUid,tileKey:'1,0'});
  assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
  assert.equal(paid.data.turn.actions.Asha,0);assert.equal(paid.data.result.drawn,0);
  const pending=(await b.canonical()).data.game;
  const choiceId=pending.healingPassiveChoices33627.Asha[0].id;
  const before={site:[1,0],hand:['start-1','start-2'],deck:['totem-draw'],discard:[]};
  assert.deepEqual(view(pending),before);
  assert.equal(pending.healingEntries33627.Asha.firstVisit1063,true);
  assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_REJECTED');
  assert.equal((await a.rpc('MECHANICS_COMMAND','RESOLVE_HEAL_PASSIVE',{choiceId,mode:'draw'})).type,'MECHANICS_COMMAND_REJECTED');
  for(const unrelated of [
   {source:'Travel',origin:{x:1,y:0,hero:'Asha'}},
   {source:'First Visit',origin:{x:0,y:0,hero:'Asha',firstVisitTileKey:'0,0'}},
  ]){
   const denied=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',unrelated);
   assert.equal(denied.type,'EXPLORATION_COMMAND_REJECTED');
   assert.match(denied.data.reason,/Resolve the card passive choices/);
  }
  const draw=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
   source:'First Visit',origin:{x:1,y:0,hero:'Asha',firstVisitTileKey:'1,0'},fixedSeverity:2,
  });
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.id,'EN029');
  assert.deepEqual(view((await b.canonical()).data.game),before);
  const settled=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{spawnedEnemies:[]});
  assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
  const finished=await a.rpc('MECHANICS_COMMAND','RESOLVE_HEAL_PASSIVE',{choiceId,mode:'draw'});
  assert.equal(finished.type,'MECHANICS_COMMAND_ACK',finished.data.reason);
  assert.equal(finished.data.result.cardUid,cardUid);assert.equal(finished.data.result.drawn,1);
  const after={...before,hand:[...before.hand,'totem-draw'],deck:[],discard:[cardUid]};
  assert.deepEqual(view((await b.canonical()).data.game),after);
  assert.deepEqual(view(JSON.parse(fs.readFileSync(path.join(r.dir,r.name+'.json'),'utf8')).state.game),after);
 }finally{await r.close()}
});

test('actual room: stale compatibility fields cannot erase consumed healing innates or grant another Divine Grace',{timeout:20000},async()=>{
 const r=await room({prayer:true});try{
  const start=await r.a.rpc('MECHANICS_COMMAND','BEGIN_RESTORATION_1061',{id:'PRAYER-FIRST',cardId:'H003-013',cardUid:'prayer-1',recipients:['Elara'],graceHero:'Aldric'});
  assert.equal(start.type,'MECHANICS_COMMAND_ACK',start.data.reason);
  const first=await r.a.rpc('MECHANICS_COMMAND','ANSWER_RESTORATION_1061',{draftId:'PRAYER-FIRST',options:['heal']});
  assert.equal(first.type,'MECHANICS_COMMAND_ACK',first.data.reason);
  const current=await r.a.canonical(),g=current.data.game;assert.equal(g.hp,7);assert.equal(g.heroRuntimeStates.Elara.supportInnateRound,1);assert.equal(g.seraphine.oathboundRound,1);assert.equal(g.heroRuntimeStates.Elara.equipmentLoot33612['eq142:round'],1);assert.ok(g.conditions.includes('Inspired'));assert.equal(g.inspired,true);const rounds=clone(g.heroAbilityRuntime3362.round);assert.ok(Object.keys(rounds).some(k=>k.includes('Blessed Presence')));
  const stale=clone(current.data);stale.game.heroRuntimeStates.Elara.supportInnateRound=0;stale.game.seraphine.oathboundRound=0;stale.game.heroRuntimeStates.Elara.equipmentLoot33612['eq142:round']=0;stale.game.heroAbilityRuntime3362.round={};const at=r.b.send('GAME_PATCH_3322',{baseRevision:current.revision,state:stale});await r.b.wait(at,m=>m.type==='STATE');
  const kept=(await r.a.canonical()).data.game;assert.equal(kept.hp,7);assert.equal(kept.heroRuntimeStates.Elara.supportInnateRound,1);assert.equal(kept.seraphine.oathboundRound,1);assert.equal(kept.heroRuntimeStates.Elara.equipmentLoot33612['eq142:round'],1);for(const [key,stamp]of Object.entries(rounds))assert.equal(kept.heroAbilityRuntime3362.round[key],stamp,key);
  const next=await r.a.rpc('MECHANICS_COMMAND','BEGIN_RESTORATION_1061',{id:'PRAYER-NEXT',cardId:'H003-013',cardUid:'prayer-2',recipients:['Elara']});
  assert.equal(next.type,'MECHANICS_COMMAND_ACK',next.data.reason);
  const again=await r.a.rpc('MECHANICS_COMMAND','ANSWER_RESTORATION_1061',{draftId:'PRAYER-NEXT',options:['heal']});
  assert.equal(again.type,'MECHANICS_COMMAND_ACK',again.data.reason);const final=(await r.b.canonical()).data.game;assert.equal(final.hp,7,'the already consumed Grace must not heal the ally again');assert.equal(final.heroRuntimeStates.Elara.actions,1);assert.equal(final.heroRuntimeStates.Elara.discard.filter(c=>c.id==='H003-013').length,2);
 }finally{await r.close()}
});

for(const searchId of ['SD051','SD047'])test(`EQ142 Steadfast Prayer saves the healed ally’s protection through ${searchId} and rejoin`,{timeout:20000},async()=>{
 const r=await room({symbolSearch:searchId});let resumed;
 try{
  const note=game=>[game.hp,game.heroRuntimeStates.Elara.hp,game.equipmentLoot33612?.steadfastPrayerRound??null,
   game.heroRuntimeStates.Elara.equipmentLoot33612?.['eq142:round']??null];
  const paid=await r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',shepherd);
  assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
  assert.equal(paid.data.result.heal,1);
  assert.deepEqual(note((await r.b.canonical()).data.game),[6,5,1,1]);
  assert.equal((await r.a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
  assert.equal((await r.b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  assert.equal((await r.b.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
  const drawn=await r.b.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'1,0',eligibleCardIds:[searchId]});
  assert.equal(drawn.type,'EXPLORATION_COMMAND_ACK',drawn.data.reason);
  assert.equal(drawn.data.result.pending.card.id,searchId);
  assert.equal(drawn.data.turn.actions.Aldric,0);
  const settle=socket=>socket.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{canonicalSearchStats1061:true,id:'prayer-search-resolution'});
  assert.equal((await settle(r.a)).type,'EXPLORATION_COMMAND_REJECTED');
  const result=await settle(r.b);
  assert.equal(result.type,'EXPLORATION_COMMAND_ACK',result.data.reason);
  const ignoresArmor=searchId==='SD047';
  const expected=ignoresArmor?[5,5,1,1]:[6,4,null,1];
  assert.deepEqual(note((await r.a.canonical()).data.game),expected);
  assert.deepEqual(note(JSON.parse(fs.readFileSync(path.join(r.dir,r.name+'.json'),'utf8')).state.game),expected);
  assert.equal((await settle(r.b)).data.duplicate,true);
  const closed=once(r.b.ws,'close');r.b.close();await closed;
  resumed=await client(Number(new URL(r.b.ws.url).port),r.name,'Aldric');
  await resumed.wait(resumed.send('JOIN',{}),message=>message.type==='ROOM_STATE');
  assert.deepEqual(note((await resumed.canonical()).data.game),expected);
 }finally{resumed?.close();await r.close()}
});

test('actual room: a mid-activation Stunned Hero cannot bypass the shared card dispatcher or spend its card',{timeout:20000},async()=>{
 const r=await room({prayer:true});try{
  const stun=await r.a.rpc('HERO_COMMAND',null,{changes:[{hero:'Elara',addConditions:['Stunned']}]});assert.equal(stun.type,'HERO_COMMAND_ACK');
  const before=(await r.a.canonical()).data.game;const turn=await r.a.turn();if(!before.heroRuntimeStates.Elara.conditions.includes('Stunned')){assert.equal(turn.passed.Elara,true);assert.equal(turn.actions.Elara,0)}
  const denied=await r.a.rpc('MECHANICS_COMMAND','BEGIN_RESTORATION_1061',{cardId:'H003-013',cardUid:'prayer-1',recipients:['Elara'],graceHero:'Aldric'});assert.equal(denied.type,'MECHANICS_COMMAND_REJECTED');assert.match(denied.data.reason,/Stunned|current Hero|turn/i);
  const after=(await r.b.canonical()).data.game;assert.equal(after.hp,before.hp);assert.equal(after.heroRuntimeStates.Elara.hp,before.heroRuntimeStates.Elara.hp);assert.equal(after.heroRuntimeStates.Elara.actions,before.heroRuntimeStates.Elara.actions);assert.deepEqual(after.heroRuntimeStates.Elara.hand,before.heroRuntimeStates.Elara.hand);assert.deepEqual(after.heroRuntimeStates.Elara.discard,before.heroRuntimeStates.Elara.discard);
 }finally{await r.close()}
});

test('actual room: second player Elara heals Garruk with Wings of Mercy; both peers and saved state retain the exact result',{timeout:20000},async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-wings-')),p=await port(),name='WINGS-LOCAL',clients=[];let host;try{host=await server(dir,p);const a=await client(p,name,'Garruk');clients.push(a);let at=a.send('NEW_GAME_JOIN',{game:fixture({wings:true})});await a.wait(at,m=>m.type==='PARTY_LOBBY');const b=await client(p,name,'Elara');clients.push(b);at=b.send('JOIN',{});await b.wait(at,m=>m.type==='PARTY_LOBBY');a.send('LOBBY_READY',{ready:true});b.send('LOBBY_READY',{ready:true});await a.wait(0,m=>m.type==='PARTY_LOBBY'&&m.data.players.length===2&&m.data.players.every(p=>p.ready));at=a.send('START_ADVENTURE',{});await a.wait(at,m=>m.type==='ADVENTURE_START');assert.equal((await a.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');const before=(await b.canonical()).data.game;at=a.messages.length;const out=await b.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{id:'WINGS-ONCE',cardId:'H003-017',cardUid:'wings',tileKey:'1,0',mode:'heal',healHero:'Garruk'});assert.equal(out.type,'MECHANICS_COMMAND_ACK',out.data.reason);assert.equal(out.data.result.heal,2);assert.equal(out.data.result.healHero,'Garruk');assert.equal(out.data.result.healHealth,before.heroRuntimeStates.Garruk.hp+2);const packet=await a.wait(at,m=>m.type==='STATE'&&m.data.game.heroRuntimeStates.Elara.x===1);const saved=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state;for(const state of [packet.data,(await a.canonical()).data,(await b.canonical()).data,saved]){assert.equal(state.game.heroRuntimeStates.Garruk.hp,before.heroRuntimeStates.Garruk.hp+2);assert.equal(state.game.heroRuntimeStates.Elara.actions,1);assert.equal(state.game.heroRuntimeStates.Elara.x,1);assert.equal(state.game.tiles['1,0'].consecratedAuthority33627.active,true);assert.equal(state.game.heroRuntimeStates.Elara.discard.filter(c=>c.uid==='wings').length,1);assert.equal(state.game.heroAuthority3303.seq,state.heroAuthority3303.seq)}const retry=await b.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{id:'WINGS-ONCE',cardId:'H003-017',cardUid:'wings',tileKey:'1,0',mode:'heal',healHero:'Garruk'});assert.equal(retry.data.duplicate,true);assert.equal((await a.canonical()).data.game.heroRuntimeStates.Garruk.hp,before.heroRuntimeStates.Garruk.hp+2)}finally{for(const c of clients)c.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true})}});

test('actual two-client room: EN029 merchant purchase after final Action does not require the buyer to reclaim a turn',{timeout:20000},async()=>{
 const r=await room({entry:true});try{
  assert.equal((await r.a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
  const moved=await r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',shepherd);assert.equal(moved.type,'MECHANICS_COMMAND_ACK',moved.data.reason);
  const draw=await r.a.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'First Visit',origin:{x:1,y:0,hero:'Elara',firstVisitTileKey:'1,0'},fixedSeverity:2});assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.id,'EN029');
  const resolved=await r.a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{spawnedEnemies:[]});assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  if((await r.a.turn()).turnHero==='Elara')assert.equal((await r.a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
  assert.equal((await r.b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const before=(await r.a.canonical()).data.game;assert.equal(before.activeMerchant.sourceCard,'EN029');assert.equal(before.heroRuntimeStates.Elara.actions,0);assert.equal((await r.a.turn()).turnHero,'Aldric');
  const seq=before.resourceAuthority3310.seq,peerStart=r.b.messages.length;
  const buy=await r.a.rpc('MECHANICS_COMMAND','MERCHANT_BUY',{id:'EN029-BUY-ONCE',itemId:'EQ001',kind:'equipment',baseResourceSeq:seq,quotedPrice:15});
  assert.equal(buy.type,'MECHANICS_COMMAND_ACK',buy.data.reason);
  const peer=await r.b.wait(peerStart,m=>m.type==='STATE'&&m.data.game?.inventory?.Elara?.some(x=>x.id==='EQ001'));
  const after=(await r.a.canonical()).data.game;
  for(const g of [after,peer.data.game]){assert.equal(g.gold,before.gold-15);assert.equal(g.heroRuntimeStates.Elara.actions,0);assert.equal(g.heroRuntimeStates.Elara.hp,before.heroRuntimeStates.Elara.hp);assert.equal(g.inventory.Elara.filter(x=>x.id==='EQ001').length,1);assert.equal(g.goldLedger1067.entries.at(-1).delta,-15);assert.equal(g.goldLedger1067.entries.at(-1).source,'Merchant purchase')}
  assert.equal((await r.a.turn()).turnHero,'Aldric');
  const duplicate=await r.a.rpc('MECHANICS_COMMAND','MERCHANT_BUY',{id:'EN029-BUY-ONCE',itemId:'EQ001',kind:'equipment',baseResourceSeq:seq,quotedPrice:15});assert.equal(duplicate.data.duplicate,true);
  const final=(await r.b.canonical()).data.game;assert.equal(final.gold,after.gold);assert.deepEqual(final.goldLedger1067,after.goldLedger1067);
  const saved=JSON.parse(fs.readFileSync(path.join(r.dir,r.name+'.json'),'utf8')).state.game;assert.equal(saved.gold,after.gold);assert.deepEqual(saved.goldLedger1067,after.goldLedger1067);
 }finally{await r.close()}
});

for(const severity of [1,2,3,5])test('actual two-client room: EN009 severity '+severity+' grants only printed Gold with durable ledger and no duplicate award',{timeout:20000},async()=>{
 const r=await room({entry:true,en009:severity});try{
  const before=(await r.a.canonical()).data.game.gold;
  assert.equal((await r.a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
  assert.equal((await r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',shepherd)).type,'MECHANICS_COMMAND_ACK');
  const draw=await r.a.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'First Visit',origin:{x:1,y:0,hero:'Elara',firstVisitTileKey:'1,0'}});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);assert.equal(draw.data.result.pending.severity,severity);
  const command={id:'EN009-ONCE',encounterSerial33621:draw.data.result.pending.encounterSerial33621};
  const res=await r.a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);assert.equal(res.type,'EXPLORATION_COMMAND_ACK',res.data.reason);
  const gold=severity<=2?10:0;
  const retry=await r.a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);assert.ok(retry.type==='EXPLORATION_COMMAND_REJECTED'||retry.data.duplicate===true);
  for(const g of [(await r.a.canonical()).data.game,(await r.b.canonical()).data.game,JSON.parse(fs.readFileSync(path.join(r.dir,r.name+'.json'),'utf8')).state.game]){
   assert.equal(g.gold,before+gold);assert.equal(g.encDiscard.filter(c=>c.id==='EN009').length,1);assert.equal(g.tiles['1,0'].visited,true);
   const entries=g.goldLedger1067.entries.filter(e=>e.cardId==='EN009'&&e.delta===10);
   assert.equal(entries.length,gold?1:0);if(gold)assert.equal(entries[0].source,'Encounter reward');
  }
 }finally{await r.close()}
});

for(const aegis of [false,true]){
const spell=aegis?'Aegis of the Dawn':'Sanctuary',cardId=aegis?'H003-011':'H003-009';
const ability=aegis?'H003-011.Aegis':'H003-009.Sanctuary',optionId=aegis?'aegis':'shelter',cost=aegis?2:1;
const requestField=aegis?'aegisOfDawn1061':'sanctuary1061',proofField=aegis?'aegisOfDawnProof1061':'sanctuaryProof1061';
test(`actual room: ${spell} verifies a grouped Enemy declaration and only Elara can authorize her physical Reaction`,{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-sanctuary-socket-')),p=await port(),name='SANCTUARY-SOCKET',clients=[];
 const W=require('../public/enemy-world-v1074.js');let host;
 try{
  host=await server(dir,p);
  const game=fixture({consecrating:true});
  game.partyHeroes=['Aldric','Elara','Lyra'];
  game.lyra={x:0,y:0,hp:10,actions:3,conditions:[]};
  game.heroRuntimeStates.Elara.hand=[{id:cardId,uid:'physical-sanctuary',name:spell,cost,speed:'Reaction'}];
  game.tiles['0,0'].enemies=[{id:'E030',name:'Forest Hydra',hp:24,max:24,range:0,armor:2,conditions:[]}];
  game.tiles['1,0'].enemies=[];
  for(const hero of game.partyHeroes){
   const socket=await client(p,name,hero);clients.push(socket);
   const added=socket.send(clients.length===1?'NEW_GAME_JOIN':'JOIN',clients.length===1?{game}:{});
   await socket.wait(added,message=>message.type==='REJOIN_CREDENTIAL');
  }
  const [leader,owner,ally]=clients;
  for(const p of clients)p.send('LOBBY_READY',{ready:true});
  await leader.wait(0,message=>message.type==='PARTY_LOBBY'&&message.data.players.length===3&&message.data.players.every(row=>row.ready));
  const began=leader.send('START_ADVENTURE',{});await leader.wait(began,message=>message.type==='ADVENTURE_START');
  for(const p of clients){
   assert.equal((await p.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   assert.equal((await p.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
  }
  const waiting=await Promise.all(clients.map(p=>p.wait(0,message=>['ROUND_RESOLVE','ROUND_RESOLVE_WAIT'].includes(message.type))));
  const resolverIndex=waiting.findIndex(message=>message.type==='ROUND_RESOLVE');
  const resolver=clients[resolverIndex],job=waiting[resolverIndex].data,g=(await resolver.canonical()).data.game;
  const enemy=g.tiles['0,0'].enemies[0],uid=W.uid(g,enemy);
  const request={id:'VALID-SANCTUARY',phaseTxnId:job.phaseTxnId,targetId:'Elara',sourceUid:enemy.roomEnemyId3301,sourceHash1074:W.C.source.sha256,
   [requestField]:{ability:'E030.SweepingHeads',tileKey:'0,0',enemyKey:'0,0',hook:'actionPlan',cardUid:'physical-sanctuary',targets:['Aldric','Lyra'],
    ...(aegis?{allies:['Aldric','Lyra']}:{}),activationToken:`${W.phaseToken(g)}:${uid}:${Number(enemy.enemyState1074?.activationSerial||0)+1}`}};
  const invalid=resolver.send('ENEMY_CHOICE_REQUEST1074',{...request,id:'INVALID-GROUP',[requestField]:{...request[requestField],targets:['Aldric','Aldric']}});
  assert.equal((await resolver.wait(invalid,message=>message.type==='ENEMY_CHOICE_RESULT1074')).data.optionId,'decline');
  const ownerAt=owner.messages.length;
  resolver.send('ENEMY_CHOICE_REQUEST1074',request);
  const offer=await owner.wait(ownerAt,message=>message.type==='ENEMY_CHOICE_OFFER1074');
  assert.equal(offer.data.ability,ability);
  assert.equal(offer.data.responderRole,'Elara');
  const wrong=ally.send('ENEMY_CHOICE_RESPONSE1074',{id:request.id,optionId});
  assert.match((await ally.wait(wrong,message=>message.type==='ENEMY_CHOICE_REJECTED1074')).data.reason,/assigned Hero owner/);
  const at=resolver.messages.length;
  owner.send('ENEMY_CHOICE_RESPONSE1074',{id:request.id,optionId});
  assert.equal((await resolver.wait(at,message=>message.type==='ENEMY_CHOICE_RESULT1074')).data.optionId,optionId);
  const state=(await resolver.canonical()).data,canonical=state.game;
  assert.equal(canonical.tiles['0,0'].consecratedAuthority33627,undefined);
  assert.equal(canonical.heroRuntimeStates.Elara.hand.filter(card=>card.uid==='physical-sanctuary').length,1);
  const phaseResult=state=>resolver.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
   fromRound:job.round,questEpoch33626:g.questTransitionAuthority33626?.epoch||0,state});
  const forgery=clone(state);forgery.game.round++;
  const missing=phaseResult(forgery);
  assert.match((await resolver.wait(missing,message=>message.type==='ROUND_RESOLVE_REJECTED')).data.reason,new RegExp(`must settle exactly the approved ${spell}`));
  const H=require('../public/healing-summons-rules-33627.js');
  const actor=canonical.heroRuntimeStates.Elara;
  assert.equal(H.elaraDefensePlay(canonical,cardId,request[requestField],{commandId:request.id}),true);
  const ground=canonical.tiles['0,0'].consecratedAuthority33627;
  canonical[proofField]={[request.id]:{cardUid:'physical-sanctuary',ground,rosary:actor.prayerOfShelter1061}};
  canonical.round++;
  const adopted=phaseResult(state);
  const result=await resolver.wait(adopted,message=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(message.type));
  assert.equal(result.type,'ROUND_RESOLVE_ACK',result.data.reason);
  const saved=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).state.game;
  assert.deepEqual(saved.tiles['0,0'].consecratedAuthority33627,ground);
  assert.equal(saved[proofField],undefined);
  assert.equal(saved.heroRuntimeStates.Elara.hp,actor.hp);
  assert.equal(saved.heroRuntimeStates.Elara.prayerOfShelter1061.round,job.round);
  assert.deepEqual(saved.heroRuntimeStates.Elara.discard.map(card=>card.uid),['physical-sanctuary']);
 }finally{for(const p of clients)p.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true})}
});
}


for(const {cardId,name,cost,selection,invalid} of [
 {cardId:'H003-015',name:'Guided Path',cost:1,selection:{mode:'heal'},invalid:{tileKey:'9,0'}},
 {cardId:'H003-017',name:'Wings of Mercy',cost:2,selection:{mode:'cleanse',cleanse:{Aldric:'Poisoned'}},invalid:{cleanse:{}}},
])test(`actual room: ${name} commits one owned card and refuses an invalid destination or incomplete cleanse`,{timeout:20000},async()=>{
 const r=await room({movementCard:cardId});
 const view=g=>({x:g.heroRuntimeStates.Elara.x,hp:g.heroRuntimeStates.Elara.hp,actions:g.heroRuntimeStates.Elara.actions,
  hand:uids(g.heroRuntimeStates.Elara.hand),deck:uids(g.heroRuntimeStates.Elara.deck),discard:uids(g.heroRuntimeStates.Elara.discard),
  allyPosition:g.hero.x,allyConditions:g.conditions,consecrated:g.tiles['1,0'].consecratedAuthority33627?.active===true});
 try{
  const before=view((await r.a.canonical()).data.game);
  const args={cardId,cardUid:'exact-movement',tileKey:'1,0',...selection};
  const denied=await r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{...args,...invalid});
  assert.equal(denied.type,'MECHANICS_COMMAND_REJECTED');
  assert.deepEqual(view((await r.b.canonical()).data.game),before);
  const ack=await r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{...args,id:'movement-audit-'+cardId});
  assert.equal(ack.type,'MECHANICS_COMMAND_ACK',ack.data.reason);
  const saved=JSON.parse(fs.readFileSync(path.join(r.dir,r.name+'.json'),'utf8')).state.game;
  const expected={...before,x:1,actions:before.actions-cost,hand:before.hand.filter(uid=>uid!=='exact-movement'),
   discard:[...before.discard,'exact-movement'],...(cost===1?{hp:before.hp+1}:{allyConditions:['Bleeding'],consecrated:true})};
  for(const game of [(await r.a.canonical()).data.game,(await r.b.canonical()).data.game,saved])
   assert.deepEqual(view(game),expected);
 }finally{await r.close()}
});


for(const {actor,cardId,name,recovery} of [
 {actor:'Elara',cardId:'H003-015',name:'Guided Path',recovery:1},
 {actor:'Mira',cardId:'H010-015',name:'Grapple Launcher',recovery:0},
])for(const scenario of ['unaffordable','blocked','paid'])
test(`${name} and SD058 shared Rubble: authenticated ${scenario}`,{timeout:20000},async()=>{
 const affordable=scenario!=='unaffordable';
 const r=await room({movementCard:cardId,caveInMovement:true,blockedCaveExit:scenario==='blocked'});
 const file=path.join(r.dir,r.name+'.json');
 const view=g=>{
  const hero=g.heroRuntimeStates[actor],mine=g.tiles['0,0'];
  return {x:hero.x,hp:hero.hp,actions:hero.actions,hand:uids(hero.hand),discard:uids(hero.discard),
   weak:mine.rubble1058,search:mine.rubbleSearch,traits:mine.traits,searches:mine.searchCount,
   searchDiscard:uids(g.partySearchDiscard1058||[]),rocketBonus:hero.rocketBootsBonus1068};
 };
 try{
  if(!affordable){
   const spent=await r.a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'cave-in-card-prior-action'});
   assert.equal(spent.type,'TURN_COMMAND_ACK',spent.data.reason);
  }
  const initial=view((await r.a.canonical()).data.game);
  assert.equal(initial.actions,affordable?3:2);
  assert.equal(initial.weak,true);assert.equal(initial.search,undefined);
  const draw=await r.a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD058']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.uid,'physical-cave-in');
  const resolve=await r.a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE');
  assert.equal(resolve.data.result.caveInSearch1061,'Abandoned Mine');
  const staged={...initial,actions:initial.actions-1,search:true,searches:1,searchDiscard:['physical-cave-in']};
  assert.deepEqual(view((await r.b.canonical()).data.game),staged);
  const args={id:'card-move-shared-rubble',cardId,cardUid:'exact-movement',tileKey:'1,0',...(recovery?{mode:'heal'}:{})};
  const play=changes=>r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{...args,...changes});
  assert.equal((await play({id:'card-move-illegal-destination',tileKey:'9,9'})).type,'MECHANICS_COMMAND_REJECTED');
  assert.equal((await r.b.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{...args,id:'card-move-other-owner'})).type,'MECHANICS_COMMAND_REJECTED');
  if(!affordable||scenario==='blocked'){
   const denied=await play();
   assert.equal(denied.type,'MECHANICS_COMMAND_REJECTED');
   assert.match(denied.data.reason,affordable?/connected revealed Location/:/needs 1 additional Action/);
   assert.deepEqual(view((await r.b.canonical()).data.game),staged);
   assert.deepEqual(view(JSON.parse(fs.readFileSync(file,'utf8')).state.game),staged);
   return;
  }
  fs.mkdirSync(file+'.tmp');
  try{
   const saveFailed=await play();
   assert.equal(saveFailed.type,'MECHANICS_COMMAND_REJECTED');assert.match(saveFailed.data.reason,/could not be saved/);
  }finally{fs.rmdirSync(file+'.tmp');}
  assert.deepEqual(view((await r.b.canonical()).data.game),staged);
  const done=await play();
  assert.equal(done.type,'MECHANICS_COMMAND_ACK',done.data.reason);
  assert.deepEqual(done.data.result.moved,[actor]);
  const replay=await play();
  if(!replay.data.duplicate){
   assert.equal(replay.type,'MECHANICS_COMMAND_REJECTED',replay.data.reason);
   assert.match(replay.data.reason,/action|turn/i);
  }
  const expected={...staged,x:1,hp:staged.hp+recovery,actions:0,hand:staged.hand.filter(uid=>uid!=='exact-movement'),
   discard:[...staged.discard,'exact-movement'],
   weak:undefined,search:undefined,traits:['Underground','Mine']};
  assert.deepEqual(view((await r.a.canonical()).data.game),expected);
  assert.deepEqual(view((await r.b.canonical()).data.game),expected);
  assert.deepEqual(view(JSON.parse(fs.readFileSync(file,'utf8')).state.game),expected);
 }finally{await r.close()}
});

for(const scenario of ['heal','cleanse','unaffordable','blocked'])
test(`Wings of Mercy and SD058 shared Rubble: authenticated ${scenario}`,{timeout:20000},async()=>{
 const r=await room({movementCard:'H003-017',wingsCave:true,blockedCaveExit:scenario==='blocked'});
 const file=path.join(r.dir,r.name+'.json');
 const view=g=>{
  const hero=g.heroRuntimeStates.Elara,ally=g.heroRuntimeStates.Rowan,mine=g.tiles['0,0'];
  return {position:[hero.x,hero.y],actions:hero.actions,hand:uids(hero.hand),discard:uids(hero.discard),
   hp:hero.hp,allyHealth:ally.hp,allyConditions:ally.conditions,otherConditions:g.conditions,
   consecrated:g.tiles['1,0'].consecratedAuthority33627?.active===true,
   weak:mine.rubble1058,rubble:mine.rubbleSearch,traits:mine.traits,searches:mine.searchCount,
   searchDiscard:uids(g.partySearchDiscard1058||[])};
 };
 const read=async(client=r.a)=>view((await client.canonical()).data.game);
 const saved=()=>view(JSON.parse(fs.readFileSync(file,'utf8')).state.game);
 try{
  const draw=await r.a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD058']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.uid,'physical-cave-in');
  const resolve=await r.a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE');
  assert.equal(resolve.data.result.caveInSearch1061,'Abandoned Mine');
  const passed=await r.a.rpc('TURN_COMMAND','PASS');assert.equal(passed.type,'TURN_COMMAND_ACK',passed.data.reason);
  const claim=await r.b.rpc('TURN_COMMAND','CLAIM_TURN');assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
  if(scenario==='unaffordable'){
   const prior=await r.b.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'wings-cave-in-prior-action'});
   assert.equal(prior.type,'TURN_COMMAND_ACK',prior.data.reason);
  }
  const before=await read();
  assert.equal(before.actions,scenario==='unaffordable'?2:3);assert.deepEqual(before.position,[0,0]);
  assert.equal(before.weak,true);assert.equal(before.rubble,true);assert.equal(before.searches,1);
  assert.deepEqual(before.searchDiscard,['physical-cave-in']);
  const choice=scenario==='cleanse'?{mode:'cleanse',cleanse:{Rowan:'Poisoned'}}:{mode:'heal',healHero:'Rowan'};
  const args={id:'wings-of-mercy-shared-rubble',cardId:'H003-017',cardUid:'exact-movement',tileKey:'1,0',...choice};
  const play=changes=>r.b.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{...args,...changes});
  if(scenario==='unaffordable'||scenario==='blocked'){
   const denied=await play();assert.equal(denied.type,'MECHANICS_COMMAND_REJECTED');
   assert.match(denied.data.reason,scenario==='unaffordable'?/needs 1 additional Action/:/connected revealed Location/);
   assert.deepEqual(await read(),before);assert.deepEqual(saved(),before);return;
  }
  if(scenario==='heal'){
   const wrongAlly=await play({id:'wings-remote-ally',healHero:'Aldric'});
   assert.equal(wrongAlly.type,'MECHANICS_COMMAND_REJECTED');assert.match(wrongAlly.data.reason,/allied Hero in the destination/);
   fs.mkdirSync(file+'.tmp');
   try{
    const failedSave=await play();assert.equal(failedSave.type,'MECHANICS_COMMAND_REJECTED');
    assert.match(failedSave.data.reason,/could not be saved/);
   }finally{fs.rmdirSync(file+'.tmp');}
   assert.deepEqual(await read(),before);assert.deepEqual(saved(),before);
  }
  const played=await play();assert.equal(played.type,'MECHANICS_COMMAND_ACK',played.data.reason);
  assert.deepEqual(played.data.result.moved,['Elara']);
  const effect=scenario==='heal'?{allyHealth:before.allyHealth+2}:{allyConditions:['Burning']};
  const expected={...before,position:[1,0],actions:0,hand:before.hand.filter(uid=>uid!=='exact-movement'),
   discard:[...before.discard,'exact-movement'],consecrated:true,...effect,
   weak:undefined,rubble:undefined,traits:['Underground','Mine']};
  assert.deepEqual(await read(),expected);assert.deepEqual(await read(r.b),expected);assert.deepEqual(saved(),expected);
 }finally{await r.close()}
});

for(const {leg,scenario} of [
 {leg:'first',scenario:'paid'},{leg:'first',scenario:'unaffordable'},
 {leg:'second',scenario:'paid'},{leg:'second',scenario:'unaffordable'},{leg:'second',scenario:'blocked'},
])test(`Rocket Boots and SD058 shared Rubble: authenticated ${leg} step ${scenario}`,{timeout:20000},async()=>{
 const r=await room({movementCard:'H010-016',rocketCaveLeg:leg,blockedCaveExit:scenario==='blocked'});
 const mineKey=leg==='first'?'0,0':'1,0',mira=leg==='first'?r.a:r.b,peer=leg==='first'?r.b:r.a;
 const file=path.join(r.dir,r.name+'.json'),moveId='paid-cave-in-rocket-boots',continueId='second-cave-in-rocket-boots';
 const view=g=>{
  const hero=g.heroRuntimeStates.Mira,mine=g.tiles[mineKey];
  return {x:hero.x,actions:hero.actions,hand:uids(hero.hand),discard:uids(hero.discard),
   continuation:hero.rocketBootsMove1068?.id,bonus:hero.rocketBootsBonus1068?.token,end:hero.statusActivation33627?.end,
   weak:mine.rubble1058,rubble:mine.rubbleSearch,traits:mine.traits,searches:mine.searchCount,
   searchDiscard:uids(g.partySearchDiscard1058||[])};
 };
 const read=async actor=>view((await actor.canonical()).data.game);
 const saved=()=>view(JSON.parse(fs.readFileSync(file,'utf8')).state.game);
 const adjust=async delta=>{
  const result=await mira.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta,reason:'rocket-boots-prior-action'});
  assert.equal(result.type,'TURN_COMMAND_ACK',result.data.reason);
 };
 try{
  if(leg==='first'&&scenario==='unaffordable')await adjust(-1);
  const draw=await r.a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:mineKey,eligibleCardIds:['SD058']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.uid,'physical-cave-in');
  const search=await r.a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE');
  assert.equal(search.data.result.caveInSearch1061,'Abandoned Mine');
  if(leg==='second'){
   const passed=await r.a.rpc('TURN_COMMAND','PASS');assert.equal(passed.type,'TURN_COMMAND_ACK',passed.data.reason);
   const claim=await mira.rpc('TURN_COMMAND','CLAIM_TURN');assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
   if(scenario==='unaffordable')await adjust(-2);
  }
  const before=await read(mira);
  assert.equal(before.x,0);
  assert.equal(before.actions,scenario==='unaffordable'?1:leg==='first'?2:3);
  assert.equal(before.weak,true);assert.equal(before.rubble,true);assert.equal(before.searches,1);
  assert.deepEqual(before.searchDiscard,['physical-cave-in']);
  const played=await mira.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{id:moveId,cardId:'H010-016',cardUid:'exact-movement',tileKey:'1,0',continueMove:true});
  if(leg==='first'&&scenario==='unaffordable'){
   assert.equal(played.type,'MECHANICS_COMMAND_REJECTED');assert.match(played.data.reason,/needs 1 additional Action/);
   assert.deepEqual(await read(peer),before);assert.deepEqual(saved(),before);return;
  }
  assert.equal(played.type,'MECHANICS_COMMAND_ACK',played.data.reason);assert.equal(played.data.result.continueMove,true);
  const staged=await read(peer);
  assert.ok(staged.bonus);
  assert.deepEqual(staged,{...before,x:1,actions:before.actions-(leg==='first'?2:1),hand:before.hand.filter(uid=>uid!=='exact-movement'),
   discard:[...before.discard,'exact-movement'],continuation:moveId,bonus:staged.bonus,
   ...(leg==='first'?{weak:undefined,rubble:undefined,traits:['Underground','Mine']}:{})});
  const next=(tileKey='2,0',id=continueId)=>mira.rpc('MECHANICS_COMMAND','ROCKET_BOOTS_CONTINUE',{id,moveId,tileKey});
  if(scenario!=='paid'){
   const refused=await next();assert.equal(refused.type,'MECHANICS_COMMAND_REJECTED');
   assert.match(refused.data.reason,scenario==='blocked'?/connected revealed Location/:/needs 1 additional Action/);
   assert.deepEqual(await read(peer),staged);assert.deepEqual(saved(),staged);
   const stop=await next(null,'stop-cave-in-rocket-boots');assert.equal(stop.type,'MECHANICS_COMMAND_ACK',stop.data.reason);
   assert.equal(stop.data.result.stopped,true);
   const turn=await peer.turn();
   assert.equal(turn.passed.Mira,staged.actions===0);
   const stopped={...staged,continuation:undefined,bonus:turn.passed.Mira?undefined:staged.bonus,
    end:turn.passed.Mira?staged.bonus:staged.end};
   assert.deepEqual(await read(peer),stopped);
   assert.deepEqual(saved(),stopped);
   return;
  }
  if(leg==='second'){
   fs.mkdirSync(file+'.tmp');
   try{
    const failedSave=await next();assert.equal(failedSave.type,'MECHANICS_COMMAND_REJECTED');
    assert.match(failedSave.data.reason,/could not be saved/);
   }finally{fs.rmdirSync(file+'.tmp');}
   assert.deepEqual(await read(peer),staged);assert.deepEqual(saved(),staged);
  }
  const completed=await next();assert.equal(completed.type,'MECHANICS_COMMAND_ACK',completed.data.reason);
  const replay=await next();assert.ok(replay.data.duplicate||replay.type==='MECHANICS_COMMAND_REJECTED');
  const turn=await peer.turn();
  assert.equal(turn.passed.Mira,leg==='first');
  const expected={...staged,x:2,actions:staged.actions-(leg==='second'?1:0),continuation:undefined,
   bonus:turn.passed.Mira?undefined:staged.bonus,end:turn.passed.Mira?staged.bonus:staged.end,
   weak:undefined,rubble:undefined,traits:['Underground','Mine']};
  assert.deepEqual(await read(mira),expected);assert.deepEqual(await read(peer),expected);assert.deepEqual(saved(),expected);
  if(leg==='second'){
   const R=require('../public/healing-summons-rules-33627.js'),A=require('../public/enemy-hero-attack-v1074.js'),W=require('../public/enemy-world-v1074.js');
   const state=(await mira.canonical()).data.game,cardId='H010-001',cardUid='opening-precision-bolt';
   const [target]=R.miraTargets(state,'Mira',cardId);assert.equal(target.tileKey,'2,0');
   const paidAttack=await mira.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{cardId,cardUid,target});
   assert.equal(paidAttack.type,'MECHANICS_COMMAND_ACK',paidAttack.data.reason);
   const trial=(await mira.canonical()).data.game,receipt=R.grandReceipt(trial,'Mira'),enemy=trial.tiles['2,0'].enemies[0];
   const plan=R.miraAttackPlan(trial,'Mira',receipt,target),base=A.preview(trial,'Mira',{key:target.tileKey});
   assert.equal(base.breakdown.pending,1);assert.equal(plan.bonus,0);
   const incoming=base.attackValue+plan.bonus,health=enemy.hp,beforeState=clone(enemy.enemyState1074||{});
   const attack={eventId:'exact-rocket-boots-attack',attackerId:'Mira',attackerKind:'hero',isAttack:true,
    ranged:true,melee:false,damageType:'Physical',equipmentCard1061:cardId,equipmentCardUid1061:cardUid};
   const afterDamage=W.damageEnemy(trial,enemy,incoming,attack).damage;
   const replayable={id:'exact-rocket-boots-attack-command',weaponAttack33621:{grandInventionId:receipt.id},changes:[],
    sourceHash1074:W.C.source.sha256,enemyEvents1074:[{enemyId:enemy.roomEnemyId3301,incoming,attack,beforeState,afterDamage}]};
   const hit=await mira.rpc('COMBAT_COMMAND','',replayable);assert.equal(hit.type,'COMBAT_COMMAND_ACK',hit.data.reason);
   const final=(await peer.canonical()).data.game;
   assert.equal(final.tiles['2,0'].enemies[0].hp,health-afterDamage);
   assert.equal(final.heroRuntimeStates.Mira.rocketBootsBonus1068,undefined);
   assert.equal(A.preview(final,'Mira',{key:'2,0'}).breakdown.pending,0);
  }
 }finally{await r.close()}
});

test('actual room: Divine Communion holds both owners’ choices, blocks cross-Hero answers and saves one paid settlement',{timeout:20000},async()=>{
 const r=await room({communion:true});
 const draftId='EXACT-COMMUNION',cardId='H003-014',cardUid='exact-communion';
 const answer=async(client,args)=>client.rpc('MECHANICS_COMMAND','ANSWER_RESTORATION_1061',{draftId,...args});
 const check=game=>({hp:game.hp,conditions:game.conditions,mine:game.heroRuntimeStates.Elara.hp,
  mineConditions:game.heroRuntimeStates.Elara.conditions,actions:game.heroRuntimeStates.Elara.actions,
  hand:uids(game.heroRuntimeStates.Elara.hand),discard:uids(game.heroRuntimeStates.Elara.discard)});
 try{
  const initial=(await r.a.canonical()).data.game,before=check(initial);
  const remotePlan=await r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{cardId,cardUid,
   selections:[{hero:'Elara',options:['heal']},{hero:'Aldric',options:['heal']}]});
  assert.equal(remotePlan.type,'MECHANICS_COMMAND_REJECTED');assert.match(remotePlan.data.reason,/recipient’s owner/);
  const noPhysicalCard=await r.a.rpc('MECHANICS_COMMAND','BEGIN_RESTORATION_1061',{cardId});
  assert.equal(noPhysicalCard.type,'MECHANICS_COMMAND_REJECTED');
  assert.deepEqual(check((await r.a.canonical()).data.game),before);
  const opened=await r.a.rpc('MECHANICS_COMMAND','BEGIN_RESTORATION_1061',{id:draftId,cardId,cardUid});
  assert.equal(opened.type,'MECHANICS_COMMAND_ACK',opened.data.reason);assert.equal(opened.data.result.awaiting,'Elara');
  const premature=await answer(r.b,{options:['heal']});
  assert.equal(premature.type,'MECHANICS_COMMAND_REJECTED');
  assert.equal((await r.a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_REJECTED');
  const first=await answer(r.a,{options:['heal','inspired']});
  assert.equal(first.type,'MECHANICS_COMMAND_ACK',first.data.reason);assert.equal(first.data.result.awaiting,'Aldric');
  const impersonated=await answer(r.a,{options:['heal','inspired']});
  assert.equal(impersonated.type,'MECHANICS_COMMAND_REJECTED');assert.match(impersonated.data.reason,/current recipient/);
  const invalid=await answer(r.b,{options:['cleanse','inspired'],condition:'Rooted'});
  assert.equal(invalid.type,'MECHANICS_COMMAND_REJECTED');
  for(const game of [(await r.b.canonical()).data.game,JSON.parse(fs.readFileSync(path.join(r.dir,r.name+'.json'),'utf8')).state.game]){
   assert.deepEqual(check(game),before);
   assert.deepEqual(game.restorationChoice1061.selections,[{hero:'Elara',options:['heal','inspired']}]);
  }
  r.a.ws.terminate();
  assert.equal((await r.b.turn()).turnHero,'Elara');
  const last={id:'COMMUNION-FINAL',options:['cleanse','inspired'],condition:'Burning'};
  const done=await answer(r.b,last);
  assert.equal(done.type,'MECHANICS_COMMAND_ACK',done.data.reason);assert.equal(done.data.result.cost,2);
  const expected={...before,conditions:['Bleeding','Inspired'],mine:before.mine+3,mineConditions:['Poisoned','Inspired'],
   actions:before.actions-2,hand:before.hand.filter(uid=>uid!==cardUid),discard:[...before.discard,cardUid]};
  assert.equal((await answer(r.b,last)).data.duplicate,true);
  for(const game of [(await r.b.canonical()).data.game,JSON.parse(fs.readFileSync(path.join(r.dir,r.name+'.json'),'utf8')).state.game]){
   assert.equal(game.restorationChoice1061,undefined);assert.deepEqual(check(game),expected);
  }
 }finally{await r.close()}
});

for(const severity of [4,6,7])test(`Traveling Merchant spends only its offered stock in a room at Severity ${severity}`,{timeout:20000},async()=>{
 const r=await room({travelingMerchant:{severity}});
 try{
  const draw=await r.a.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0}});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.id,'EN029');
  assert.equal(draw.data.result.pending.severity,severity);
  const resolve=await r.a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{
   encounterSerial33621:draw.data.result.pending.encounterSerial33621,
  });
  assert.equal(resolve.type,'EXPLORATION_COMMAND_ACK',resolve.data.reason);
  const state=async()=>(await r.b.canonical()).data.game;
  const buy=async(socket,itemId,quotedPrice,kind='equipment')=>socket.rpc('MECHANICS_COMMAND','MERCHANT_BUY',{
   itemId,kind,quotedPrice,baseResourceSeq:(await state()).resourceAuthority3310.seq,
  });
  const opening=await state();
  const grant=async(...args)=>{
   const result=await buy(...args);
   assert.equal(result.type,'MECHANICS_COMMAND_ACK',result.data.reason);
   assert.equal(result.data.result.price,args[2]);
  };
  const reject=async(...args)=>assert.equal((await buy(...args)).type,'MECHANICS_COMMAND_REJECTED');
  if(severity===4){
   await reject(r.a,'EQ005',335);
   await grant(r.a,'EQ004',125);
   const final=await state();
   assert.deepEqual(final.equipmentDecks.Uncommon,[]);
   assert.deepEqual(final.equipmentDecks.Rare,['EQ005']);
   assert.equal(final.gold,1075);
  }
  if(severity===6){
   await reject(r.a,'LT003',0,'loot');
   await reject(r.a,'EQ011',600);
   await grant(r.a,'EQ005',335);
   assert.equal((await state()).activeMerchant.freeUsed,false);
   await grant(r.b,'LT001',0,'loot');
   await reject(r.a,'LT001',0,'loot');
   const final=await state();
   assert.deepEqual(final.lootDeck,[{id:'LT001',qty:1,sealed:true},'LT003']);
   assert.deepEqual(final.inventory.Aldric,[{key:'loot:LT001',kind:'loot',id:'LT001',qty:1}]);
   assert.equal(final.gold,865);
  }
  if(severity===7){
   await reject(r.a,'EQ012',0);
   const blocker=path.join(r.dir,r.name+'.json.tmp');
   fs.mkdirSync(blocker);
   try{
    const result=await buy(r.a,'EQ001',0);
    assert.equal(result.type,'MECHANICS_COMMAND_REJECTED');
    assert.match(result.data.reason,/could not be saved/);
    const before=await state();
    assert.equal(before.activeMerchant.discountUsed,false);
    assert.deepEqual(before.equipmentDecks.Common,['EQ001','EQ097']);
    assert.deepEqual(before.inventory.Elara,[]);
   }finally{fs.rmdirSync(blocker)}
   await grant(r.a,'EQ001',0);
   await reject(r.b,'EQ097',40);
   await grant(r.b,'EQ097',65);
   await grant(r.a,'EQ011',600);
   const final=await state();
   assert.equal(final.activeMerchant.discountUsed,true);
   assert.deepEqual(final.equipmentDecks.Common,[]);
   assert.deepEqual(final.equipmentDecks.Epic,[]);
   assert.equal(final.gold,535);
  }
  const final=await state();
  assert.deepEqual(final.roomAuthority3300.actions,opening.roomAuthority3300.actions);
  assert.deepEqual(final.encDiscard.map(card=>card.id),['EN029']);
  const disk=JSON.parse(fs.readFileSync(path.join(r.dir,r.name+'.json'),'utf8')).state.game;
  for(const field of ['lootDeck','equipmentDecks','gold','inventory','activeMerchant'])assert.deepEqual(disk[field],final[field]);
 }finally{await r.close()}
});

test('H002-012 hosted Scout Ahead holds an owned draw and commits one named discard across restart', {timeout:20000},async()=>{
 const r=await room({scoutAhead:true}),file=path.join(r.dir,r.name+'.json');
 const draw='SCOUT_AHEAD_DRAW_1061',discard='SCOUT_AHEAD_DISCARD_1061',packet='EXPLORATION_COMMAND';
 const start={id:'scout-ahead-start',cardUid:'played-scout-ahead'};
 const game=async player=>(await player.canonical()).data.game;
 const pending=state=>state.scoutAheadDraw1061?.scoutAheadDrawPrivate1061;
 const reject=async(player,op,args,reason)=>{
  const reply=await player.rpc(packet,op,args);
  assert.equal(reply.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(reply.data.reason,reason);
 };
 let restarted,resumed,outsider;
 try{
  const before=await game(r.a);
  const reduce=await r.a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:1-before.lyra.actions});
  assert.equal(reduce.type,'TURN_COMMAND_ACK',reduce.data.reason);
  await reject(r.b,draw,{...start,hero:'Lyra'},/Only the connected Lyra owner/);
  await reject(r.a,draw,{...start,cardUid:'opening-draw-one'},/held Scout Ahead/);
  fs.mkdirSync(file+'.tmp');
  try{await reject(r.a,draw,start,/could not be saved/)}finally{fs.rmdirSync(file+'.tmp')}
  assert.equal((await game(r.a)).lyra.actions,1);
  assert.deepEqual(uids((await game(r.a)).lyraHand),uids(before.lyraHand));

  const paid=await r.a.rpc(packet,draw,start);
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  assert.deepEqual(paid.data.result,{drawn:2,discardPending:true});
  assert.equal((await r.a.rpc(packet,draw,start)).data.duplicate,true);
  const draft=await game(r.a),choice=pending(draft);
  assert.deepEqual(choice.options.map(row=>row.uid),['first-scout-ahead','opening-draw-one','opening-draw-two','scout-top','scout-next']);
  assert.deepEqual(Object.keys(choice).sort(),['options','token']);
  assert.deepEqual(uids(draft.lyraDeck),uids(before.lyraDeck));
  assert.equal(draft.lyra.actions,0);
  const peer=await game(r.b);
  assert.equal(pending(peer),undefined);
  assert.equal(peer.scoutAheadDrawReceipts1061,undefined);
  assert.deepEqual(uids(peer.lyraHand),uids(before.lyraHand).filter(uid=>uid!==start.cardUid));
  assert.deepEqual(peer.pool,before.pool);
  assert.equal((await r.a.turn()).pendingByHero.Lyra,true);
  assert.equal((await r.a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_REJECTED');
  await r.a.wait(r.a.send('LEAVE_GAME',{}),message=>message.type==='LEAVE_GAME_REJECTED');
  await r.b.wait(r.b.send('KICK_PLAYER',{hero:'Lyra'}),message=>message.type==='KICK_PLAYER_REJECTED');
  const answer={id:'scout-ahead-discard',token:choice.token,discardUid:'scout-next'};
  await reject(r.b,discard,{...answer,hero:'Lyra'},/Only the connected Lyra owner/);
  await reject(r.a,discard,{...answer,discardUid:start.cardUid},/Choose one card/);
  await reject(r.a,discard,{...answer,token:'stale'},/current Scout Ahead hand/);

  const rejoinToken3321=r.a.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.token;
  await stop(r.host);
  const restartedPort=await port();
  restarted=await server(r.dir,restartedPort);
  outsider=await client(restartedPort,r.name,'Lyra');
  const denied=await outsider.wait(outsider.send('JOIN',{}),message=>message.type==='JOIN_DENIED');
  assert.match(denied.data.reason,/Scout Ahead discard/);
  resumed=await client(restartedPort,r.name,'Lyra');
  const rejoin=resumed.send('JOIN',{rejoinToken3321});
  await resumed.wait(rejoin,message=>message.type==='ROOM_STATE'&&pending(message.data.game));
  assert.deepEqual(pending(await game(resumed)),choice);
  assert.equal((await resumed.turn()).pendingByHero.Lyra,true);
  fs.mkdirSync(file+'.tmp');
  try{await reject(resumed,discard,answer,/could not be saved/)}finally{fs.rmdirSync(file+'.tmp')}
  assert.deepEqual(pending(await game(resumed)),choice);

  const settled=await resumed.rpc(packet,discard,answer);
  assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
  assert.equal((await resumed.rpc(packet,discard,answer)).data.duplicate,true);
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  for(const state of [saved,await game(resumed)]){
   assert.equal(state.scoutAheadDraw1061,undefined);
   assert.equal(state.lyra.actions,0);
   assert.deepEqual(uids(state.lyraHand),['first-scout-ahead','opening-draw-one','opening-draw-two','scout-top']);
   assert.deepEqual(uids(state.lyraDeck),['remaining']);
   assert.deepEqual(uids(state.lyraDiscard),['scout-next','played-scout-ahead']);
   assert.deepEqual(state.pool,before.pool);
  }
  assert.equal((await resumed.turn()).passed.Lyra,true);
 }finally{resumed?.close();outsider?.close();await stop(restarted);await r.close()}
});

test('H002-012 hosted Scout Ahead reveal reserves one connected Location and settles one placed rotation', {timeout:20000},async()=>{
 const r=await room({scoutAhead:'reveal'}),file=path.join(r.dir,r.name+'.json');
 const rom=async player=>(await player.canonical()).data;
 const reveal='SCOUT_AHEAD_REVEAL_1061',packet='EXPLORATION_COMMAND';
 const start={id:'scout-ahead-reveal',cardUid:'played-scout-ahead'};
 const denied=async(player,op,args,reason)=>{
  const reply=await player.rpc(packet,op,args);
  assert.equal(reply.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(reply.data.reason,reason);
 };
 let resumed;
 try{
  const before=(await rom(r.a)).game;
  await r.a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:1-before.lyra.actions});
  await denied(r.a,'SCOUT_AHEAD_DRAW_1061',{...start,withReveal:true},/needs Stealth/);
  await denied(r.b,reveal,{...start,hero:'Lyra'},/own Hero/);
  await denied(r.a,reveal,{...start,cardUid:'remaining'},/held Scout Ahead/);
  fs.mkdirSync(file+'.tmp');
  try{await denied(r.a,reveal,start,/could not be saved/)}finally{fs.rmdirSync(file+'.tmp')}
  assert.equal((await rom(r.a)).game.lyra.actions,1);
  assert.deepEqual((await rom(r.a)).game.pool,before.pool);

  const paid=await r.a.rpc(packet,reveal,start);
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  const pending=paid.data.exploration.pendingByHero.Lyra;
  assert.deepEqual(pending.origin,{x:0,y:0});
  assert.equal(pending.tile.id,'L002');
  assert.deepEqual(pending.skipped.map(tile=>tile.id),['L013']);
  assert.equal(pending.scoutAheadReveal1061.card.uid,start.cardUid);
  assert.equal((await r.a.rpc(packet,reveal,start)).data.duplicate,true);
  await denied(r.a,reveal,{...start,cardUid:'first-scout-ahead'},/different choice/);
  assert.equal((await rom(r.a)).game.lyra.actions,0);
  assert.equal((await r.a.turn()).pendingByHero.Lyra,true);
  assert.equal((await r.a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_REJECTED');
  const place={id:'scout-ahead-place',tileId:'L002',x:0,y:-1,edges:{N:1,E:0,S:1,W:0},
   scoutAheadRevealToken1061:pending.scoutAheadReveal1061.token};
  await denied(r.a,'EXPLORE_DIRECT_PLACE',place,/Place the revealed Scout Ahead/);
  await denied(r.a,'EXPLORE_PLACE',{...place,x:2,y:0},/authored open connection/);
  await denied(r.a,'EXPLORE_PLACE',{...place,scoutAheadRevealToken1061:'stale'},/current Scout Ahead/);
  assert.deepEqual((await rom(r.b)).game.tiles,before.tiles);

  const rejoinToken3321=r.a.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.token;
  await new Promise(resolve=>{r.a.ws.once('close',resolve);r.a.close()});
  resumed=await client(Number(new URL(r.b.ws.url).port),r.name,'Lyra');
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321}),message=>message.type==='ROOM_STATE');
  assert.deepEqual((await rom(resumed)).explorationAuthority3305.pendingByHero.Lyra,pending);
  fs.mkdirSync(file+'.tmp');
  try{await denied(resumed,'EXPLORE_PLACE',place,/could not be saved/)}finally{fs.rmdirSync(file+'.tmp')}
  assert.equal((await rom(resumed)).explorationAuthority3305.pendingByHero.Lyra.scoutAheadReveal1061.card.uid,start.cardUid);

  const placed=await resumed.rpc(packet,'EXPLORE_PLACE',place);
  assert.equal(placed.type,'EXPLORATION_COMMAND_ACK',placed.data.reason);
  assert.equal((await resumed.rpc(packet,'EXPLORE_PLACE',place)).data.duplicate,true);
  await denied(resumed,'EXPLORE_PLACE',{...place,y:1},/different choice/);
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state;
  for(const state of [saved,await rom(resumed),await rom(r.b)]){
   assert.equal(state.explorationAuthority3305.pendingByHero.Lyra,undefined);
   assert.deepEqual([state.game.lyra.x,state.game.lyra.y,state.game.lyra.actions],[0,0,0]);
   assert.deepEqual(uids(state.game.lyraHand),uids(before.lyraHand).filter(uid=>uid!==start.cardUid));
   assert.deepEqual(uids(state.game.lyraDeck),uids(before.lyraDeck));
   assert.deepEqual(uids(state.game.lyraDiscard),[start.cardUid]);
   assert.deepEqual(state.game.pool.map(tile=>tile.id).sort(),['L013','L043']);
   assert.equal(state.game.tiles['0,-1'].id,'L002');
   assert.equal(state.game.tiles['0,-1'].revealingHero33627,'Lyra');
  }
 }finally{resumed?.close();await r.close()}
});

test('H002-012 Stealth Scout Ahead keeps its hidden draft until discard and places the reserved Location with the same Action', {timeout:20000},async()=>{
 const r=await room({scoutAhead:'both'}),file=path.join(r.dir,r.name+'.json');
 const draw='SCOUT_AHEAD_DRAW_1061',discard='SCOUT_AHEAD_DISCARD_1061',packet='EXPLORATION_COMMAND';
 const saved=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const snapshot=async player=>(await player.canonical()).data;
 const start={id:'scout-both',cardUid:'played-scout-ahead',withReveal:true};
 const reject=async(player,op,args,reason)=>{
  const response=await player.rpc(packet,op,args);
  assert.equal(response.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(response.data.reason,reason);
 };
 let resumed;
 try{
  const before=(await snapshot(r.a)).game;
  const lowered=await r.a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:1-before.lyra.actions});
  assert.equal(lowered.type,'TURN_COMMAND_ACK',lowered.data.reason);
  const paid=await r.a.rpc(packet,draw,start);
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  assert.deepEqual(paid.data.result,{drawn:2,discardPending:true});
  const draft=(await snapshot(r.a)).game.scoutAheadDraw1061.scoutAheadDrawPrivate1061;
  assert.deepEqual(Object.keys(draft).sort(),['options','token']);
  const peer=await snapshot(r.b);
  assert.equal(peer.game.scoutAheadDraw1061.scoutAheadDrawPrivate1061,undefined);
  assert.equal(peer.explorationAuthority3305?.pendingByHero.Lyra,undefined);
  assert.deepEqual(peer.game.pool,before.pool);
  assert.deepEqual(peer.game.tiles,before.tiles);
  assert.equal(peer.game.lyra.actions,0);
  assert.deepEqual(uids(peer.game.lyraDiscard),[]);
  assert.equal((await r.a.turn()).pendingByHero.Lyra,true);
  assert.equal((await r.a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_REJECTED');
  await reject(r.a,draw,{...start,withReveal:undefined},/different choice/);
  const answer={id:'scout-both-discard',token:draft.token,discardUid:'scout-next'};
  await reject(r.b,discard,{...answer,hero:'Lyra'},/Only the connected Lyra owner/);
  fs.mkdirSync(file+'.tmp');
  try{await reject(r.a,discard,answer,/could not be saved/)}finally{fs.rmdirSync(file+'.tmp')}
  assert.equal(saved().explorationAuthority3305?.pendingByHero.Lyra,undefined);
  assert.deepEqual(saved().game.pool,before.pool);
  assert.deepEqual((await snapshot(r.a)).game.scoutAheadDraw1061.scoutAheadDrawPrivate1061,draft);

  const discarded=await r.a.rpc(packet,discard,answer);
  assert.equal(discarded.type,'EXPLORATION_COMMAND_ACK',discarded.data.reason);
  assert.deepEqual(discarded.data.result,{discardPending:false,revealPending:true});
  const reserved=discarded.data.exploration.pendingByHero.Lyra;
  assert.equal(reserved.tile.id,'L002');
  assert.equal(reserved.scoutAheadReveal1061.card.uid,start.cardUid);
  assert.deepEqual(uids(saved().game.lyraDiscard),['scout-next']);
  assert.equal(saved().game.scoutAheadDraw1061,undefined);
  assert.equal(saved().game.lyra.actions,0);
  assert.equal((await r.a.rpc(packet,discard,answer)).data.duplicate,true);

  const rejoinToken3321=r.a.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.token;
  await new Promise(resolve=>{r.a.ws.once('close',resolve);r.a.close()});
  resumed=await client(Number(new URL(r.b.ws.url).port),r.name,'Lyra');
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321}),message=>message.type==='ROOM_STATE');
  assert.deepEqual((await snapshot(resumed)).explorationAuthority3305.pendingByHero.Lyra,reserved);
  const place={id:'scout-both-place',tileId:'L002',x:0,y:-1,edges:{N:1,E:0,S:1,W:0},
   scoutAheadRevealToken1061:reserved.scoutAheadReveal1061.token};
  const placed=await resumed.rpc(packet,'EXPLORE_PLACE',place);
  assert.equal(placed.type,'EXPLORATION_COMMAND_ACK',placed.data.reason);
  assert.equal((await resumed.rpc(packet,'EXPLORE_PLACE',place)).data.duplicate,true);
  for(const state of [saved(),await snapshot(resumed),await snapshot(r.b)]){
   assert.equal(state.explorationAuthority3305.pendingByHero.Lyra,undefined);
   assert.deepEqual([state.game.lyra.x,state.game.lyra.y,state.game.lyra.actions],[0,0,0]);
   assert.deepEqual(uids(state.game.lyraHand),['first-scout-ahead','opening-draw-one','opening-draw-two','scout-top']);
   assert.deepEqual(uids(state.game.lyraDeck),['remaining']);
   assert.deepEqual(uids(state.game.lyraDiscard),['scout-next','played-scout-ahead']);
   assert.deepEqual(state.game.pool.map(tile=>tile.id).sort(),['L013','L043']);
   assert.equal(state.game.tiles['0,-1'].id,'L002');
  }
 }finally{resumed?.close();await r.close()}
});

test('H002-012 Stealth Scout Ahead requires a legal Location before a combined draw can spend a card or Action', {timeout:20000},async()=>{
 const r=await room({scoutAhead:'both-blocked'});
 try{
  const before=(await r.a.canonical()).data.game;
  const denied=await r.a.rpc('EXPLORATION_COMMAND','SCOUT_AHEAD_DRAW_1061',{cardUid:'played-scout-ahead',withReveal:true});
  assert.equal(denied.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(denied.data.reason,/No connected Location/);
  const after=(await r.a.canonical()).data.game;
  assert.equal(after.lyra.actions,before.lyra.actions);
  assert.deepEqual(after.lyraHand,before.lyraHand);
  assert.deepEqual(after.lyraDeck,before.lyraDeck);
  assert.deepEqual(after.lyraDiscard,before.lyraDiscard);
  assert.deepEqual(after.pool,before.pool);
  assert.equal(after.scoutAheadDraw1061,undefined);
 }finally{await r.close()}
});

function seraphineSupportFixture1061(game,downed=false){
 const rules=require('../public/healing-summons-rules-33627.js');
 const card=(id,uid)=>({id,uid,name:rules.CARDS[id]?.name||'Hero card',cost:1,speed:'Action'});
 game.partyHeroes=['Seraphine','Aldric'];game.activeHero='Seraphine';game.hero={x:0,y:0};
 Object.assign(game,{hp:downed?0:5,maxHp:12,conditions:[]});
 if(downed){game.actions=0;game.campaign.heroFates.Aldric={status:'Downed',quest:game.campaign.currentQuest,day:game.campaign.day}}
 Object.assign(game.seraphine,{x:0,y:0,hp:7,maxHp:11,actions:3,conditions:[]});
 game.seraphineHand=[card('H006-009','lay-first'),card('H006-009','lay-second'),card('H006-011','oath-first'),
  card('H006-011','oath-second'),card('H006-012','aura-single')];
 game.seraphineDeck=[card('H006-001','start-first'),card('H006-002','start-second'),
  card('H006-003','seraphine-top')];game.seraphineDiscard=[];
}

test('Seraphine support hosted plays Lay on Hands, Oathkeeper’s Resolve and Aura of Courage with their physical copies',
 {timeout:30000},async t=>{
 const r=await room({prayer:true,seraphineSupport:true}),S=require('../public/status-rules-33627.js');
 const file=path.join(r.dir,r.name+'.json'),game=async player=>(await player.canonical()).data.game;
 const card=(player,id,choice)=>player.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{id,...choice});
 const read=g=>({hp:[g.seraphine.hp,g.hp],actions:g.seraphine.actions,
  hand:uids(g.seraphineHand),deck:uids(g.seraphineDeck),discard:uids(g.seraphineDiscard),
  guarded:S.has(g.seraphine,'Guarded'),inspired:[g.seraphine,g].map(unit=>S.has(unit,'Inspired')),
  auraSources:[g.seraphine,g].map(unit=>unit.statusDurations33628?.Inspired?.sources?.map(source=>source.source)??[])});
 let resumed;
 try{
  const start=read(await game(r.a));
  assert.deepEqual(start.hp,[7,5]);assert.equal(start.actions,3);
  assert.deepEqual(start.hand,['lay-first','lay-second','oath-first','oath-second','aura-single','start-first','start-second']);
  assert.deepEqual(start.deck,['seraphine-top']);
  const lay={cardId:'H006-009',cardUid:'lay-second',targetHero:'Aldric'};
  const oath={cardId:'H006-011',cardUid:'oath-second'};
  const aura={cardId:'H006-012',cardUid:'aura-single'};
  const denied=await card(r.b,'wrong-owner',{...lay,hero:'Seraphine'});
  assert.equal(denied.type,'MECHANICS_COMMAND_REJECTED');
  assert.equal((await card(r.a,'wrong-target',{...lay,targetHero:'Lyra'})).type,'MECHANICS_COMMAND_REJECTED');
  assert.equal((await card(r.a,'wrong-copy',{...lay,cardUid:'oath-second'})).type,'MECHANICS_COMMAND_REJECTED');
  const beforeSave=JSON.parse(fs.readFileSync(file,'utf8'));
  fs.mkdirSync(file+'.tmp');
  try{
   const held=await card(r.a,'lay-once',lay);
   assert.equal(held.type,'MECHANICS_COMMAND_REJECTED');assert.match(held.data.reason,/Lay on Hands could not be saved/);
   assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')),beforeSave);
   assert.deepEqual(read(await game(r.b)),start);
  }finally{fs.rmdirSync(file+'.tmp')}
  const healed=await card(r.a,'lay-once',lay);
  assert.equal(healed.type,'MECHANICS_COMMAND_ACK',healed.data.reason);
  assert.deepEqual([healed.data.result.cardUid,healed.data.result.healed,healed.data.result.targetHero],['lay-second',2,'Aldric']);
  assert.equal((await card(r.a,'lay-once',lay)).data.duplicate,true);
  const draw=await card(r.a,'oath-once',oath);
  assert.equal(draw.type,'MECHANICS_COMMAND_ACK',draw.data.reason);assert.equal(draw.data.result.drawn,1);
  const inspired=await card(r.a,'aura-once',aura);
  assert.equal(inspired.type,'MECHANICS_COMMAND_ACK',inspired.data.reason);
  assert.deepEqual(inspired.data.result.inspired,['Seraphine','Aldric']);
  const expected={hp:[7,7],actions:0,hand:['lay-first','oath-first','start-first','start-second','seraphine-top'],deck:[],
   discard:['lay-second','oath-second','aura-single'],guarded:true,inspired:[true,true],
   auraSources:[['H006-012'],['H006-012']]};
  assert.deepEqual(read(await game(r.b)),expected);
  assert.deepEqual(read(JSON.parse(fs.readFileSync(file,'utf8')).state.game),expected);
  const rejoinToken3321=r.a.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.token;
  await new Promise(resolve=>{r.a.ws.once('close',resolve);r.a.close()});
  resumed=await client(Number(new URL(r.b.ws.url).port),r.name,'Seraphine');
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321}),message=>message.type==='ROOM_STATE');
  assert.deepEqual(read(await game(resumed)),expected);
  t.diagnostic(JSON.stringify({cards:[lay.cardId,oath.cardId,aura.cardId],start,expected,ownerRejoined:true,rollback:true}));
 }finally{resumed?.close();await r.close()}
});


test('Seraphine support hosted Aura persists through a failed revival save and the paid Lay on Hands rejoin',
 {timeout:30000},async()=>{
 const r=await room({prayer:true,seraphineSupport:'downed'}),S=require('../public/status-rules-33627.js');
 const game=async player=>(await player.canonical()).data.game;
 const file=path.join(r.dir,r.name+'.json');
 const read=g=>({hp:g.hp,actions:g.seraphine.actions,fate:g.campaign.heroFates.Aldric.status,
  inspired:S.has(g,'Inspired'),hand:uids(g.seraphineHand),discard:uids(g.seraphineDiscard)});
 const play=(player,id,choice)=>player.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{id,...choice});
 let resumed;
 try{
  const initial=read(await game(r.b));
  assert.deepEqual([initial.hp,initial.fate,initial.inspired],[0,'Downed',false]);
  const aura=await play(r.a,'downed-aura',{cardId:'H006-012',cardUid:'aura-single'});
  assert.equal(aura.type,'MECHANICS_COMMAND_ACK',aura.data.reason);
  assert.deepEqual(aura.data.result.inspired,['Seraphine','Aldric']);
  const downed={...initial,actions:initial.actions-1,inspired:true,hand:initial.hand.filter(uid=>uid!=='aura-single'),discard:['aura-single']};
  assert.deepEqual(read(await game(r.b)),downed);
  const lay={cardId:'H006-009',cardUid:'lay-second',targetHero:'Aldric'};
  assert.equal((await play(r.b,'downed-foreign-lay',{...lay,hero:'Seraphine'})).type,'MECHANICS_COMMAND_REJECTED');
  fs.mkdirSync(file+'.tmp');
  try{
   assert.equal((await play(r.a,'downed-lay',lay)).type,'MECHANICS_COMMAND_REJECTED');
   assert.deepEqual(read(await game(r.b)),downed);
   assert.deepEqual(read(JSON.parse(fs.readFileSync(file,'utf8')).state.game),downed);
  }finally{fs.rmdirSync(file+'.tmp')}
  const revival=await play(r.a,'downed-lay',lay);
  assert.equal(revival.type,'MECHANICS_COMMAND_ACK',revival.data.reason);
  assert.deepEqual([revival.data.result.healed,revival.data.result.revived],[2,true]);
  const expected={...downed,hp:2,actions:downed.actions-1,fate:'Active',hand:downed.hand.filter(uid=>uid!=='lay-second'),discard:['aura-single','lay-second']};
  assert.deepEqual(read(await game(r.b)),expected);
  assert.deepEqual(read(JSON.parse(fs.readFileSync(file,'utf8')).state.game),expected);
  assert.equal((await play(r.a,'downed-lay',lay)).data.duplicate,true);
  const token=r.a.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.token;
  await new Promise(resolve=>{r.a.ws.once('close',resolve);r.a.close()});
  resumed=await client(Number(new URL(r.b.ws.url).port),r.name,'Seraphine');
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
  assert.deepEqual(read(await game(resumed)),expected);
 }finally{resumed?.close();await r.close()}
});

function engagementCardFixture1061(game,{hero,cardId,name,weapon}){
 const card=(id,uid,label)=>({id,uid,name:label,cost:1,category:'Movement',speed:'Action'});
 const first=card(cardId,`${cardId}-0`,name),second=card(cardId,`${cardId}-1`,name);
 const initialAttack={Malachar:'H011-001',Veyra:'H013-001',Lucien:'H015-001'}[hero];
 const starter=uid=>({...card(initialAttack,uid,'Turn start card'),category:'Attack'});
 game.partyHeroes=[hero,'Aldric'];game.activeHero=hero;game.hero={x:0,y:0};game.hp=10;game.conditions=[];
 game.levels[hero]=1;game.inventory[hero]=[];game.equipped[hero]={Accessory:[]};
 game.heroRuntimeStates[hero]={hp:8,maxHp:10,x:0,y:0,actions:3,conditions:[],
  hand:[first,second],deck:[starter(`${initialAttack}-0`),starter(`${initialAttack}-1`)],discard:[]};
 game.campaign.currentQuest='Q003';game.campaign.activeEvent='WE001';
 Object.assign(game.tiles['0,0'],{id:'L001',name:'Forest Path',terrain:'Forest',revealed:true,visited:true,
  edges:{S:true},enemies:[{id:'E001',name:'Goblin Raider',hp:8,maxHp:8,armor:1,conditions:[]}]});
 game.tiles['0,1']={...game.tiles['1,0'],id:'L002',name:'Dense Woods',terrain:'Forest',revealed:true,visited:false,
  firstVisitUsed:false,enc:false,edges:{N:true},enemies:[]};
 delete game.tiles['1,0'];
 if(weapon){
  game.equipped[hero].Weapon=weapon;
  game.inventory[hero].push({id:weapon,kind:'equipment',qty:1});
  if(weapon==='EQ074'){
   game.activeEncounter320={id:'EN001',token:'road-ambush'};
   game.tiles['0,0'].enemies[0].encounterToken='road-ambush';
  }
 }
}

for(const [hero,cardId,name] of [['Malachar','H011-013','Blink'],['Veyra','H013-013','Shadow Step'],['Lucien','H015-011','Fancy Footwork']]){
 test(`${cardId} hosted ${name} exact engaged movement survives failure, replay and owner rejoin`,{timeout:30000},async t=>{
  const r=await room({prayer:true,engagementCard:{hero,cardId,name}}),file=path.join(r.dir,r.name+'.json');
  const state=async player=>(await player.canonical()).data.game;
  const view=g=>{const unit=g.heroRuntimeStates[hero];return {actions:unit.actions,position:[unit.x,unit.y],
   hand:uids(unit.hand),discard:uids(unit.discard),ally:[g.hero.x,g.hero.y],hp:g.tiles['0,0'].enemies[0].hp,
   entry:g.healingEntries33627?.[hero]??null,visited:g.tiles['0,1'].visited};};
  const play=(player,id,extra={})=>player.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{
   id,hero,cardId,cardUid:`${cardId}-1`,tileKey:'0,1',entryChoices:{[hero]:{}},...extra,
  });
  let resumed;
  try{
   const before=view(await state(r.a));
   assert.deepEqual([before.actions,before.position,before.hand.slice(0,2),before.hp],
    [3,[0,0],[`${cardId}-0`,`${cardId}-1`],8]);
   assert.equal((await play(r.b,'wrong-owner')).type,'MECHANICS_COMMAND_REJECTED');
   assert.match((await play(r.a,'wrong-card',{cardUid:'other-copy'})).data.reason,/actual/);
   assert.match((await play(r.a,'too-far',{tileKey:'2,0'})).data.reason,/legal connected revealed/);
   assert.deepEqual(view(await state(r.b)),before);
   const savedBefore=JSON.parse(fs.readFileSync(file,'utf8'));
   fs.mkdirSync(file+'.tmp');
   try{
    const failed=await play(r.a,'move-once');
    assert.equal(failed.type,'MECHANICS_COMMAND_REJECTED');
    assert.match(failed.data.reason,/movement card could not be saved/);
    assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')),savedBefore);
    assert.deepEqual(view(await state(r.b)),before);
   }finally{fs.rmdirSync(file+'.tmp')}
   const success=await play(r.a,'move-once');
   assert.equal(success.type,'MECHANICS_COMMAND_ACK',success.data.reason);
   const {result}=success.data;
   assert.deepEqual([result.cardId,result.cardUid,result.cost,result.tileKey],[cardId,`${cardId}-1`,1,'0,1']);
   assert.equal(result.entryReceipt.firstVisit1063,true);
   assert.equal((await play(r.a,'move-once')).data.duplicate,true);
   const expected={...before,actions:2,position:[0,1],hand:before.hand.filter(uid=>uid!==`${cardId}-1`),
    discard:[`${cardId}-1`],entry:result.entryReceipt};
   assert.deepEqual(view(await state(r.b)),expected);
   assert.deepEqual(view(JSON.parse(fs.readFileSync(file,'utf8')).state.game),expected);
   const token=r.a.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.token;
   await new Promise(resolve=>{r.a.ws.once('close',resolve);r.a.close()});
   resumed=await client(Number(new URL(r.b.ws.url).port),r.name,hero);
   await resumed.wait(resumed.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
   assert.deepEqual(view(await state(resumed)),expected);
   const entry=await resumed.rpc('MECHANICS_COMMAND','CARD_ENTRY_COMPLETE',{tileKey:'0,1',entryId:result.entryReceipt.id});
   assert.equal(entry.type,'MECHANICS_COMMAND_ACK',entry.data.reason);
   const settled={...expected,entry:null,visited:true};
   assert.deepEqual(view(await state(r.b)),settled);
   assert.deepEqual(view(JSON.parse(fs.readFileSync(file,'utf8')).state.game),settled);
   t.diagnostic(JSON.stringify({cardId,before,expected,settled,ownerRejoined:true,rollback:true}));
  }finally{resumed?.close();await r.close()}
 });
}

for(const [hero,cardId,name,weapon,field,receipt] of [
 ['Malachar','H011-013','Blink','EQ061','apprenticeStaffUsedEncounter32611','QUEST:Q003'],
 ['Veyra','H013-013','Shadow Step','EQ067','archmageStaffRound32612',1],
 ['Veyra','H013-013','Shadow Step','EQ074','wandTimeEncounter32612','road-ambush'],
])test(`${cardId} hosted ${weapon} discounts only the first physical Arcane movement`,{timeout:30000},async t=>{
 const r=await room({prayer:true,engagementCard:{hero,cardId,name,weapon}});
 const command=(id,cardUid,tileKey)=>r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{id,cardId,cardUid,tileKey});
 try{
  const invalid=await command('ineligible-destination',`${cardId}-1`,'0,2');
  assert.equal(invalid.type,'MECHANICS_COMMAND_REJECTED');
  const first=await command('discounted-move',`${cardId}-1`,'0,1');
  assert.equal(first.type,'MECHANICS_COMMAND_ACK',first.data.reason);
  assert.equal(first.data.result.cost,0);
  const finish=await r.a.rpc('MECHANICS_COMMAND','CARD_ENTRY_COMPLETE',{tileKey:'0,1',entryId:first.data.result.entryReceipt.id});
  assert.equal(finish.type,'MECHANICS_COMMAND_ACK',finish.data.reason);
  const second=await command('later-paid-move',`${cardId}-0`,'0,0');
  assert.equal(second.type,'MECHANICS_COMMAND_ACK',second.data.reason);
  assert.equal(second.data.result.cost,1);
  const game=(await r.b.canonical()).data.game,owner=game.heroRuntimeStates[hero];
  assert.deepEqual([owner[field],owner.actions,owner.x,owner.y,owner.discard.map(card=>card.uid)],
   [receipt,2,0,0,[`${cardId}-1`,`${cardId}-0`]]);
  const saved=JSON.parse(fs.readFileSync(path.join(r.dir,r.name+'.json'),'utf8')).state.game.heroRuntimeStates[hero];
  assert.deepEqual([saved[field],saved.actions,saved.discard.map(card=>card.uid)],
   [receipt,2,[`${cardId}-1`,`${cardId}-0`]]);
  t.diagnostic(JSON.stringify({cardId,weapon,field,receipt,costs:[first.data.result.cost,second.data.result.cost]}));
 }finally{await r.close()}
});


function spiritMarkFixture(game){
 game.partyHeroes=['Asha','Aldric'];
 game.activeHero='Asha';
 game.levels.Asha=1;
 game.equipped.Asha={Weapon:'EQ124',Accessory:['EQ137','EQ141']};
 game.inventory.Asha=[];
 game.heroRuntimeStates.Asha={hp:8,maxHp:9,x:0,y:0,actions:3,conditions:[],discard:[],
  hand:[{id:'H016-018',uid:'named-spirit-snare',name:'Spirit Snare',cost:1,speed:'Action',category:'Utility'}],
  deck:[{id:'H016-001',uid:'asha-opening-one'},{id:'H016-002',uid:'asha-opening-two'}]};
 Object.assign(game.tiles['0,0'],{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor','Forest']});
 Object.assign(game.tiles['1,0'],{id:'L003',name:'Woodland Clearing',terrain:'Forest',traits:['Outdoor','Forest']});
 game.tiles['1,0'].enemies=['Marked Raider','Unmarked Raider'].map(name=>({id:'E001',name,hp:12,maxHp:12,armor:1,conditions:[]}));
}

test('actual room: EQ141 paid Spirit Snare and Quarterstaff spend one mark against the actual Enemy through rejoin',{timeout:20000},async t=>{
 const W=require('../public/enemy-world-v1074.js'),r=await room({spiritMark:true}),{a,b}=r;
 const save=path.join(r.dir,r.name+'.json');
 const view=g=>({mark:g.enemyRules1074?.receipts?.spiritMark1061?.Asha,
  enemies:g.tiles['1,0'].enemies.map(e=>({id:e.roomEnemyId3301,hp:e.hp,conditions:e.conditions||[]})),
  actions:g.heroRuntimeStates.Asha.actions,discard:uids(g.heroRuntimeStates.Asha.discard)});
 const read=async client=>view((await client.canonical()).data.game);
 const saved=()=>view(JSON.parse(fs.readFileSync(save,'utf8')).state.game);
 let resumed;
 try{
  const started=await read(a),[target,other]=started.enemies;
  const args={cardId:'H016-018',cardUid:'named-spirit-snare',enemyId:target.id};
  assert.equal((await b.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',args)).type,'MECHANICS_COMMAND_REJECTED');
  assert.equal((await a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{...args,cardUid:'foreign-snare'})).type,'MECHANICS_COMMAND_REJECTED');
  const snare=await a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',args);
  assert.equal(snare.type,'MECHANICS_COMMAND_ACK',snare.data.reason);
  assert.equal(snare.data.result.cost,1);
  assert.equal(snare.data.result.applied,true);
  const afterSnare={...started,mark:{round:1,enemyId:target.id,used:false},discard:[args.cardUid],actions:started.actions-1,
   enemies:[{...target,conditions:['Rooted']},other]};
  assert.deepEqual(await read(b),afterSnare);
  assert.deepEqual(saved(),afterSnare);
  const attack=(target,change=0,receipt)=>async (client,id)=>{
   const latest=(await client.canonical()).data.game,enemy=latest.tiles['1,0'].enemies.find(e=>e.roomEnemyId3301===target);
   const primary={eventId:id+'-hit',attackerId:'Asha',attackerKind:'hero',isAttack:true,weaponAttack:null,melee:true,ranged:false,
    equipmentBasic1061:'EQ124',damageType:'Physical',...(receipt?{spiritMark1061:receipt}:{})};
   return client.rpc('COMBAT_COMMAND','',{id,changes:[],sourceHash1074:W.C.source.sha256,
    enemyEvents1074:[{enemyId:target,incoming:2,afterDamage:2+change,beforeState:clone(enemy.enemyState1074||{}),attack:primary}]});
  };
  const quote={round:1,enemyId:target.id,math:{minimum:1,withoutBonus:2}};
  assert.equal((await attack(target.id,1,quote)(a,'spirit-mark-unpaid')).type,'COMBAT_COMMAND_REJECTED');
  async function pay(client){
   const paid=await client.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'equipment-basic-attack-payment'});
   assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
  }
  await pay(a);
  assert.equal((await attack(other.id,1,quote)(a,'spirit-mark-wrong-target')).type,'COMBAT_COMMAND_REJECTED');
  const wrong=await attack(other.id)(a,'normal-unmarked-attack');
  assert.equal(wrong.type,'COMBAT_COMMAND_ACK',wrong.data.reason);
  const afterWrong={...afterSnare,actions:afterSnare.actions-1,enemies:[afterSnare.enemies[0],{...other,hp:other.hp-2}]};
  assert.deepEqual(await read(b),afterWrong);
  const token=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
  const pending=once(a.ws,'close');a.close();await pending;
  resumed=await client(r.p,r.name,'Asha');
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
  assert.deepEqual(await read(resumed),afterWrong);
  const turn=await resumed.turn();
  if(turn.turnHero!=='Asha'){
   const claim=await resumed.rpc('TURN_COMMAND','CLAIM_TURN');
   assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
  }
  await pay(resumed);
  const finalAttack=attack(target.id,1,quote);
  fs.mkdirSync(save+'.tmp');
  try{
   const failure=await finalAttack(resumed,'spirit-mark-paid');
   assert.equal(failure.type,'COMBAT_COMMAND_REJECTED');
   assert.match(failure.data.reason,/could not be saved/i);
  }finally{fs.rmdirSync(save+'.tmp');}
  const afterPay={...afterWrong,actions:afterWrong.actions-1};
  assert.deepEqual(await read(b),afterPay);
  assert.deepEqual(saved(),afterPay);
  const hit=await finalAttack(resumed,'spirit-mark-paid');
  assert.equal(hit.type,'COMBAT_COMMAND_ACK',hit.data.reason);
  const settled={...afterPay,mark:{...quote,used:true},enemies:[{...afterWrong.enemies[0],hp:target.hp-3},afterWrong.enemies[1]]};
  delete settled.mark.math;
  assert.deepEqual(await read(b),settled);
  assert.deepEqual(saved(),settled);
  const replay=await finalAttack(resumed,'spirit-mark-paid');
  assert.equal(replay.type,'COMBAT_COMMAND_ACK',replay.data.reason);
  assert.equal(replay.data.duplicate,true);
  assert.deepEqual(await read(resumed),settled);
  t.diagnostic(JSON.stringify({started,afterSnare,afterWrong,settled,replay:replay.data.duplicate}));
 }finally{resumed?.close();await r.close()}
});


function rowanScoutAheadFixture(game,variant){
 scoutAheadFixture(game,'reveal');
 const html=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8');
 const locations=require('node:vm').runInNewContext(html.match(/^const LOCS=(\[[\s\S]+?^\])/m)[1]);
 game.activeHero='Rowan';game.partyHeroes=['Rowan','Aldric'];game.levels.Rowan=1;
 game.equipped.Rowan={Weapon:'EQ046',Accessory:[]};game.inventory.Rowan=[];
 game.heroRuntimeStates.Rowan={hp:8,maxHp:9,x:0,y:0,actions:1,conditions:[],
  hand:[{id:'H005-013',uid:'rowan-physical-scout-ahead',name:'Scout Ahead',cost:1,category:'Support',speed:'Action'}],
  deck:[{id:'H005-001',uid:'rowan-opening-aimed'},{id:'H005-002',uid:'rowan-opening-quick'}],discard:[],
  ...(variant==='discount'?{nextCardDiscount:1,leylineDiscount32517:true}:{})};
 game.pool=['L013','L043','L002'].map(id=>clone(locations.find(tile=>tile.id===id)));
 if(variant==='blocked')game.tiles['0,0'].edges={};
}

for(const variant of ['paid','discount','blocked'])test(`H005-013 Rowan Scout Ahead ${variant} room reservation preserves the exact card, placement and Reveal`,{timeout:20000},async t=>{
 const r=await room({rowanScoutAhead:variant}),file=path.join(r.dir,r.name+'.json');
 const packet='EXPLORATION_COMMAND',op='SCOUT_AHEAD_REVEAL_1061',hero='Rowan',cardUid='rowan-physical-scout-ahead';
 const saved=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const canonical=async client=>(await client.canonical()).data;
 const status=require('../public/enemy-world-v1074.js');
 const state=data=>{
  const g=data.game,unit=g.heroRuntimeStates.Rowan;
  return {actions:unit.actions,discount:unit.nextCardDiscount??0,position:[unit.x,unit.y],hand:uids(unit.hand),deck:uids(unit.deck),discard:uids(unit.discard),
   pool:g.pool.map(tile=>tile.id).sort(),placed:g.tiles['0,-1']?.id??null,revealingHero:g.tiles['0,-1']?.revealingHero33627??null,
   armor:[status.buffs(g,'Rowan','armor'),status.buffs(g,'Aldric','armor')],pending:data.explorationAuthority3305?.pendingByHero.Rowan?.tile.id??null};
 };
 const start={id:'rowan-scout-reservation',cardUid};
 const deny=async(client,command,args,reason)=>{
  const failed=await client.rpc(packet,command,args);
  assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');assert.match(failed.data.reason,reason);
 };
 let resumed;
 try{
  const initial=await canonical(r.a);
  const adjust=await r.a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:1-initial.game.heroRuntimeStates.Rowan.actions});
  assert.equal(adjust.type,'TURN_COMMAND_ACK',adjust.data.reason);
  const before=state(await canonical(r.a));
  await deny(r.b,op,{...start,hero},/own Hero/);
  await deny(r.a,'SCOUT_AHEAD_DRAW_1061',start,/Lyra owner/);
  await deny(r.a,op,{...start,cardUid:'rowan-opening-aimed'},/held Scout Ahead/);
  if(variant==='blocked'){
   await deny(r.a,op,start,/No connected Location/);
   assert.deepEqual(state(await canonical(r.a)),before);assert.deepEqual(state(saved()),before);
   t.diagnostic(JSON.stringify({variant,before}));
   return;
  }
  const cost=variant==='discount'?0:1;
  fs.mkdirSync(file+'.tmp');
  try{await deny(r.a,op,start,/could not be saved/)}finally{fs.rmdirSync(file+'.tmp')}
  assert.deepEqual(state(await canonical(r.b)),before);assert.deepEqual(state(saved()),before);
  const reserve=await r.a.rpc(packet,op,start);
  assert.equal(reserve.type,'EXPLORATION_COMMAND_ACK',reserve.data.reason);
  assert.equal(reserve.data.result.scoutAheadRevealCost1061,cost);
  const pending=reserve.data.exploration.pendingByHero.Rowan;
  assert.equal(pending.tile.id,'L043');assert.deepEqual(pending.origin,{x:0,y:0});
  assert.deepEqual(pending.skipped.map(tile=>tile.id),['L013']);
  assert.equal(pending.scoutAheadReveal1061.card.uid,cardUid);
  const expectedHeld={...before,actions:1-cost,discount:0,hand:before.hand.filter(uid=>uid!==cardUid),
   pool:before.pool.filter(id=>!['L013','L043'].includes(id)),pending:'L043'};
  assert.deepEqual(state(await canonical(r.b)),expectedHeld);
  assert.deepEqual(state(saved()),expectedHeld);
  assert.equal((await r.a.rpc(packet,op,start)).data.duplicate,true);
  assert.equal((await r.a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_REJECTED');
  const place={id:'rowan-scout-placement',tileId:'L043',x:0,y:-1,edges:{N:1,E:1,S:1,W:1},
   scoutAheadRevealToken1061:pending.scoutAheadReveal1061.token};
  await deny(r.a,'EXPLORE_DIRECT_PLACE',place,/Place the revealed Scout Ahead/);
  await deny(r.a,'EXPLORE_PLACE',{...place,x:2,y:0},/authored open connection/);
  await deny(r.a,'EXPLORE_PLACE',{...place,scoutAheadRevealToken1061:'stale'},/current Scout Ahead/);
  if(variant==='paid'){
   const token=(await r.a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token,closed=once(r.a.ws,'close');
   r.a.close();await closed;
   resumed=await client(Number(new URL(r.b.ws.url).port),r.name,hero);
   await resumed.wait(resumed.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
   assert.deepEqual(state(await canonical(resumed)),expectedHeld);
   fs.mkdirSync(file+'.tmp');
   try{await deny(resumed,'EXPLORE_PLACE',place,/could not be saved/)}finally{fs.rmdirSync(file+'.tmp')}
   assert.deepEqual(state(await canonical(resumed)),expectedHeld);
   assert.deepEqual(state(saved()),expectedHeld);
  }
  const actor=resumed||r.a,placed=await actor.rpc(packet,'EXPLORE_PLACE',place);
  assert.equal(placed.type,'EXPLORATION_COMMAND_ACK',placed.data.reason);
  const replay=await actor.rpc(packet,'EXPLORE_PLACE',place);
  assert.equal(replay.data.duplicate,true);
  const expected={...expectedHeld,pool:before.pool.filter(id=>id!=='L043'),discard:[cardUid],pending:null,placed:'L043',revealingHero:hero,armor:[1,0]};
  for(const observed of [saved(),await canonical(actor),await canonical(r.b)])assert.deepEqual(state(observed),expected);
  t.diagnostic(JSON.stringify({variant,before,held:expectedHeld,placed:expected,replay:replay.data.duplicate}));
 }finally{resumed?.close();await r.close()}
});


function veyraTotemFixture(game){
 game.partyHeroes=['Veyra','Aldric'];game.activeHero='Veyra';game.levels.Veyra=1;
 game.equipped.Veyra={Weapon:'EQ123',Armor:'EQ135',Accessory:['EQ141']};game.inventory.Veyra=[];
 const card={id:'H013-009',name:'Curse of Frailty',cost:1,category:'Support',speed:'Action'};
 game.heroRuntimeStates.Veyra={hp:8,maxHp:8,x:0,y:0,actions:3,conditions:[],discard:[],
  hand:['physical-curse-one','physical-curse-two'].map(uid=>({...card,uid})),
  deck:[{id:'H013-001',uid:'veyra-opening-one'},{id:'H013-002',uid:'veyra-opening-two'}]};
 Object.assign(game.tiles['0,0'],{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor','Forest']});
 game.tiles['0,0'].enemies=['Veiled Target','Marked Raider','Unmarked Raider'].map((name,index)=>({
  id:'E001',name,hp:15,maxHp:15,armor:1,conditions:index===0?['Hidden']:[],
 }));
}

test('EQ141 Veyra authenticated Curse and paid Hexwood Attack stack Malefic Hex, Spirit Mark and Hex Focus once',{timeout:20000},async t=>{
 const W=require('../public/enemy-world-v1074.js'),r=await room({veyraTotem:true}),{a,b}=r,save=path.join(r.dir,r.name+'.json');
 const read=async client=>(await client.canonical()).data.game,stored=()=>JSON.parse(fs.readFileSync(save,'utf8')).state.game;
 const view=g=>({ap:g.heroRuntimeStates.Veyra.actions,discard:uids(g.heroRuntimeStates.Veyra.discard),
  marks:g.enemyRules1074?.receipts?.spiritMark1061?.Veyra,hex:g.enemyRules1074?.receipts?.maleficHex1061,focus:g.enemyRules1074?.receipts?.hexFocus1061?.Veyra,
  enemies:g.tiles['0,0'].enemies.map(en=>({id:en.roomEnemyId3301,hp:en.hp,conditions:en.conditions||[]}))});
 let rejoined;
 try{
  const started=view(await read(a)),[concealed,marked,other]=started.enemies,uid='physical-curse-two';
  const spell={cardId:'H013-009',cardUid:uid,enemyId:marked.id};
  const play=(client,args,id)=>client.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{id,...args});
  assert.equal((await play(b,spell,'nonowner-curse')).type,'MECHANICS_COMMAND_REJECTED');
  assert.match((await play(a,{...spell,enemyId:concealed.id},'hidden-curse')).data.reason,/visible Enemy/);
  assert.match((await play(a,{...spell,cardUid:'veyra-opening-one'},'unowned-curse')).data.reason,/actual Curse/);
  fs.mkdirSync(save+'.tmp');
  try{assert.match((await play(a,spell,'scoped-curse')).data.reason,/could not be saved/i)}finally{fs.rmdirSync(save+'.tmp')}
  assert.deepEqual(view(stored()),started);
  const curse=await play(a,spell,'scoped-curse');
  assert.equal(curse.type,'MECHANICS_COMMAND_ACK',curse.data.reason);
  assert.equal(curse.data.result.applied,true);assert.equal(curse.data.result.cost,1);
  const armed={...started,ap:started.ap-1,discard:[uid],marks:{round:1,enemyId:marked.id,used:false},
   hex:{round:1,enemyId:marked.id,bonus:2,used:false},enemies:[concealed,{...marked,conditions:['Weakened']},other]};
  assert.deepEqual(view(await read(b)),armed);assert.deepEqual(view(stored()),armed);
  const packet=async(client,id,enemyId,{withMark=false,claim}={})=>{
   const game=await read(client),enemy=game.tiles['0,0'].enemies.find(figure=>figure.roomEnemyId3301===enemyId);
   const attack={eventId:id,attackerId:'Veyra',attackerKind:'hero',weaponAttack:true,isAttack:true,weaponId:'EQ123',equipmentCard1061:'BASIC',
    ranged:false,melee:true,damageType:'Shadow'};
   const raw=2,full=withMark?6:raw;
   if(withMark){
    attack.spiritMark1061=claim||{round:1,enemyId,totemBonus:1,maleficBonus:2,math:{minimum:1,withoutBonus:raw}};
    attack.hexFocus1061={round:1,minimum:1,withoutBonus:5};
   }
   return client.rpc('COMBAT_COMMAND','',{id,changes:[],sourceHash1074:W.C.source.sha256,
    enemyEvents1074:[{enemyId,incoming:raw,afterDamage:full,beforeState:enemy.enemyState1074||{},attack}]});
  };
  const pay=async(client,reason)=>{const accepted=await client.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason});
   assert.equal(accepted.type,'TURN_COMMAND_ACK',accepted.data.reason);};
  assert.match((await packet(a,'unpaid-veyra-basic',marked.id,{withMark:true})).data.reason,/current owner’s paid Attack/);
  await pay(a,'basic-attack-payment');
  const failed=await packet(a,'wrong-spirit-target',other.id,{withMark:true,claim:{round:1,enemyId:marked.id,totemBonus:1,maleficBonus:2,
   math:{minimum:1,withoutBonus:2}}});
  assert.equal(failed.type,'COMBAT_COMMAND_REJECTED');
  const freeOfMark=await packet(a,'unmarked-veyra-basic',other.id);
  assert.equal(freeOfMark.type,'COMBAT_COMMAND_ACK',freeOfMark.data.reason);
  const retained={...armed,ap:armed.ap-1,enemies:[...armed.enemies.slice(0,2),{...other,hp:other.hp-2}]};
  assert.deepEqual(view(await read(b)),retained);
  const credential=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token,closed=once(a.ws,'close');a.close();await closed;
  rejoined=await client(r.p,r.name,'Veyra');
  await rejoined.wait(rejoined.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
  assert.deepEqual(view(await read(rejoined)),retained);
  if((await rejoined.turn()).turnHero!=='Veyra')assert.equal((await rejoined.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  await pay(rejoined,'spirit-mark-attack-payment');
  fs.mkdirSync(save+'.tmp');
  try{assert.match((await packet(rejoined,'scope-boosted-attack',marked.id,{withMark:true})).data.reason,/could not be saved/i)}
  finally{fs.rmdirSync(save+'.tmp')}
  const prepaid={...retained,ap:0};
  assert.deepEqual(view(stored()),prepaid);assert.deepEqual(view(await read(b)),prepaid);
  const accepted=await packet(rejoined,'scope-boosted-attack',marked.id,{withMark:true});
  assert.equal(accepted.type,'COMBAT_COMMAND_ACK',accepted.data.reason);
  const settled={...prepaid,marks:{...prepaid.marks,used:true},hex:{...prepaid.hex,used:true},
   focus:{round:1,eventId:'scope-boosted-attack'},enemies:[concealed,{...prepaid.enemies[1],hp:marked.hp-6},prepaid.enemies[2]]};
  const replay=await packet(rejoined,'scope-boosted-attack',marked.id,{withMark:true});
  assert.equal(replay.data.duplicate,true);
  for(const saved of [stored(),await read(b),await read(rejoined)])assert.deepEqual(view(saved),settled);
  t.diagnostic(JSON.stringify({started,armed,retained,prepaid,settled}));
 }finally{rejoined?.close();await r.close()}
});

const miraShotCard={id:'H010-002',uid:'authored-repeating-shot',name:'Repeating Shot',cost:1,speed:'Action',category:'Attack'};
function miraShotFixture(game){
 game.activeHero='Mira';
 game.partyHeroes=['Mira','Aldric'];
 game.equipped.Mira={Accessory:[]};
 game.inventory.Mira=[];
 game.levels.Mira=1;
 game.campaign.currentQuest='Q003';
 game.campaign.questStatus={Q003:'Available'};
 game.heroRuntimeStates.Mira={x:0,y:0,hp:7,maxHp:9,actions:3,conditions:[],discard:[],
  hand:[clone(miraShotCard),{id:'H010-009',uid:'retained-deploy-turret'}],
  deck:['H010-001','H010-003','H010-004','H010-010','H010-011'].map(id=>({id,uid:'mira-deck-'+id}))};
 const origin=game.tiles['0,0'];
 origin.edges={E:true};
 const tiles=[['L004','River Crossing'],['L009','Rocky Pass'],['L001','Forest Path'],['L006','Goblin Lookout']];
 for(const [[id,name],i] of tiles.map((row,index)=>[row,index+1])){
  const enemies=i>=3?[{id:'E001',enemyUid1074:'shot-range-'+i,name:'Raider range '+i,hp:18,maxHp:18,armor:1,conditions:[]}]:[];
  game.tiles[i+',0']={...clone(origin),id,name,edges:{W:true,E:i<4},enemies};
 }
}
function miraShotView(game){
 const mira=game.heroRuntimeStates.Mira;
 return {actions:mira.actions,hand:mira.hand.map(card=>card.uid),deck:mira.deck.map(card=>card.uid),
  discard:mira.discard.map(card=>card.uid),hp:[3,4].map(x=>game.tiles[x+',0'].enemies[0].hp),
  attack:mira.miraAttack1069?.id??null,offer:game.healingPassiveChoices33627?.Mira?.[0]?.id??null};
}
for(const cycle of [false,true])test('H010-002 Repeating Shot actual room resolves three-connection Attack before optional '+(cycle?'saved physical cycle':'keep hand'),{timeout:25000},async()=>{
 const r=await room({miraShot:true}),{a,b}=r;
 const R=require('../public/healing-summons-rules-33627.js'),W=require('../public/enemy-world-v1074.js');
 const A=require('../public/enemy-hero-attack-v1074.js');
 const state=async(channel=b)=>(await channel.canonical()).data.game;
 const file=path.join(r.dir,r.name+'.json');
 const disk=()=>miraShotView(JSON.parse(fs.readFileSync(file,'utf8')).state.game);
 const viewed=async()=>miraShotView(await state());
 let resumed;
 try{
  const opening=await state(),before=miraShotView(opening);
  const [target]=R.miraTargets(opening,'Mira',miraShotCard.id);
  assert.equal(target.tileKey,'3,0');assert.equal(target.d,3);
  const pay=(extra={})=>a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',
   {cardId:miraShotCard.id,cardUid:miraShotCard.uid,target,...extra});
  assert.match((await pay({target:{tileKey:'4,0',index:0,id:opening.tiles['4,0'].enemies[0].roomEnemyId3301}})).data.reason,/eligible living Enemy/);
  assert.match((await pay({discardUid:'retained-deploy-turret'})).data.reason,/only after/);
  assert.deepEqual(await viewed(),before);
  const played=await pay({id:'mira-paid-shot'});
  assert.equal(played.type,'MECHANICS_COMMAND_ACK',played.data.reason);
  const expectedPaid={...before,actions:before.actions-1,hand:before.hand.filter(uid=>uid!==miraShotCard.uid),
   discard:[...before.discard,miraShotCard.uid],attack:'mira-paid-shot'};
  assert.deepEqual(await viewed(),expectedPaid);
  const early=await a.rpc('MECHANICS_COMMAND','RESOLVE_HEAL_PASSIVE',{choiceId:'HEAL-CHOICE-1',discardUid:'retained-deploy-turret'});
  assert.equal(early.type,'MECHANICS_COMMAND_REJECTED');
  const trial=await state(),enemy=trial.tiles['3,0'].enemies[0],other=trial.tiles['4,0'].enemies[0];
  const plan=R.miraAttackPlan(trial,'Mira',R.grandReceipt(trial,'Mira'),target);
  const incoming=A.preview(trial,'Mira',{key:target.tileKey}).attackValue+plan.bonus;
  const attack={eventId:'mira-physical-shot',attackerId:'Mira',attackerKind:'hero',isAttack:true,
   ranged:true,melee:false,damageType:'Physical',equipmentCard1061:miraShotCard.id,equipmentCardUid1061:miraShotCard.uid};
  const beforeState=clone(enemy.enemyState1074||{}),damage=W.damageEnemy(trial,enemy,incoming,attack).damage;
  assert.ok(damage>0);
  const event={enemyId:enemy.roomEnemyId3301,incoming,afterDamage:damage,beforeState,attack};
  const submit=(id,events)=>a.rpc('COMBAT_COMMAND','',{id,weaponAttack33621:{grandInventionId:'mira-paid-shot'},
   changes:[],sourceHash1074:W.C.source.sha256,enemyEvents1074:events});
  assert.match((await submit('missing-mira-hit',[])).data.reason,/actual Attack/);
  assert.match((await submit('wrong-mira-hit',[{...event,enemyId:other.roomEnemyId3301}])).data.reason,/actual Attack/);
  assert.deepEqual(await viewed(),expectedPaid);
  if(cycle){
   fs.mkdirSync(file+'.tmp');
   try{assert.match((await submit('mira-combat-shot',[event])).data.reason,/could not be saved/)}
   finally{fs.rmdirSync(file+'.tmp')}
   assert.deepEqual(await viewed(),expectedPaid);assert.deepEqual(disk(),expectedPaid);
  }
  const hit=await submit('mira-combat-shot',[event]);
  assert.equal(hit.type,'COMBAT_COMMAND_ACK',hit.data.reason);
  const repeated=await submit('mira-combat-shot',[event]);assert.equal(repeated.data.duplicate,true);
  const held=await viewed(),expectedHeld={...expectedPaid,hp:[before.hp[0]-damage,before.hp[1]],attack:null,offer:held.offer};
  assert.ok(held.offer);assert.deepEqual(held,expectedHeld);assert.deepEqual(disk(),held);
  assert.equal((await b.turn()).pendingByHero.Mira,true);
  if(cycle){
   const token=(await a.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
   const closed=once(a.ws,'close');
   a.close();await closed;
   resumed=await client(r.p,r.name,'Mira');
   const at=resumed.send('JOIN',{rejoinToken3321:token});
   await resumed.wait(at,m=>m.type==='ROOM_STATE');
   if((await resumed.turn()).turnHero!=='Mira'){
    const reclaimed=await resumed.rpc('TURN_COMMAND','CLAIM_TURN');
    assert.equal(reclaimed.type,'TURN_COMMAND_ACK',reclaimed.data.reason);
   }
   assert.deepEqual(miraShotView(await state(resumed)),held);
  }
  const respond=(channel,discardUid,id)=>channel.rpc('MECHANICS_COMMAND','RESOLVE_HEAL_PASSIVE',
   {id,choiceId:held.offer,discardUid});
  const owner=resumed||a;
  assert.equal((await respond(b,null,'other-cannot-answer-shot')).type,'MECHANICS_COMMAND_REJECTED');
  assert.match((await respond(owner,'not-in-the-hand','wrong-shot-card')).data.reason,/one physical card/);
  const discarded=cycle?'retained-deploy-turret':null;
  if(cycle){
   fs.mkdirSync(file+'.tmp');
   try{assert.match((await respond(owner,discarded,'mira-cycle-shot')).data.reason,/could not be saved/)}
   finally{fs.rmdirSync(file+'.tmp')}
   assert.deepEqual(await viewed(),held);assert.deepEqual(disk(),held);
  }
  const settled=await respond(owner,discarded,'mira-cycle-shot');
  assert.equal(settled.type,'MECHANICS_COMMAND_ACK',settled.data.reason);
  const replay=await respond(owner,discarded,'mira-cycle-shot');assert.equal(replay.data.duplicate,true);
  const expected=cycle?{...held,offer:null,hand:[...held.hand.filter(uid=>uid!==discarded),held.deck[0]],
   deck:held.deck.slice(1),discard:[...held.discard,discarded]}:{...held,offer:null};
  assert.deepEqual(await viewed(),expected);assert.deepEqual(disk(),expected);
  assert.equal((await b.turn()).pendingByHero.Mira,false);
  process.stdout.write('MIRA_SHOT_AUTH '+JSON.stringify({cycle,before,held,after:expected})+'\n');
 }finally{resumed?.close();await r.close()}
});

const mechanicalTrapCard={id:'H010-010',uid:'physical-mechanical-trap',name:'Mechanical Trap',cost:1,speed:'Action',category:'Utility'};
function mechanicalTrapFixture(game,legacy=false){
 game.activeHero='Mira';
 game.partyHeroes=['Mira','Aldric'];
 game.equipped.Mira={Accessory:[]};
 game.inventory.Mira=[];
 game.levels.Mira=1;
 game.campaign.currentQuest='Q003';
 game.campaign.questStatus={Q003:'Available'};
 game.heroRuntimeStates.Mira={x:0,y:0,hp:7,maxHp:9,actions:3,conditions:[],discard:[],
  hand:[{...mechanicalTrapCard,uid:'other-mechanical-trap'},clone(mechanicalTrapCard)],deck:[]};
 const start=game.tiles['0,0'],site=game.tiles['1,0'];
 if(legacy){
  const mira=game.heroRuntimeStates.Mira;
  mira.discard.push(mira.hand.pop());
 }
 Object.assign(start,{id:'L001',name:'Forest Path'});
 Object.assign(site,{id:'L004',name:'River Crossing',edges:{W:true,E:true}});
 game.tiles['2,0']={...clone(site),id:'L009',name:'Rocky Pass',edges:{W:true},
  enemies:[{id:'E001',name:'Goblin Raider',enemyUid1074:'incoming-raider',hp:5,maxHp:5,armor:1,conditions:[]}]};
 if(legacy)site.miraTrap=1;
}

test('H010-010 Mechanical Trap actual room owns one paid marker through rejected choices, save failure, replay and rejoin', {timeout:25000},async t=>{
 const r=await room({mechanicalTrap:true}),{a,b}=r;
 const file=path.join(r.dir,r.name+'.json');
 const read=async player=>(await player.canonical()).data.game;
 const view=game=>{
  const mira=game.heroRuntimeStates.Mira,enemy=game.tiles['2,0'].enemies[0];
  return {actions:mira.actions,hand:uids(mira.hand),discard:uids(mira.discard),
   position:[mira.x,mira.y],marker:game.tiles['1,0'].miraTrap||0,enemyHealth:enemy.hp};
 };
 const persisted=()=>view(JSON.parse(fs.readFileSync(file,'utf8')).state.game);
 const args={id:'mira-places-exact-trap',cardId:mechanicalTrapCard.id,cardUid:mechanicalTrapCard.uid,tileKey:'1,0'};
 const place=(player=a,changes={})=>player.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{...args,...changes});
 let resumed;
 try{
  const before=view(await read(b));
  assert.deepEqual(before,{actions:3,hand:['other-mechanical-trap','physical-mechanical-trap'],discard:[],position:[0,0],marker:0,enemyHealth:5});
  assert.equal((await place(b,{id:'wrong-owner'})).type,'MECHANICS_COMMAND_REJECTED');
  assert.match((await place(a,{id:'wrong-copy',cardUid:'wrong-copy'})).data.reason,/in the acting Hero’s hand/);
  assert.match((await place(a,{id:'too-far',tileKey:'2,0'})).data.reason,/connected revealed/);
  fs.mkdirSync(file+'.tmp');
  try{assert.match((await place()).data.reason,/could not be saved/)}
  finally{fs.rmdirSync(file+'.tmp')}
  assert.deepEqual(view(await read(b)),before);assert.deepEqual(persisted(),before);

  const paid=await place();
  assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
  assert.equal(paid.data.result.cost,1);
  assert.equal(paid.data.result.cardUid,args.cardUid);
  assert.deepEqual(paid.data.result.mechanicalTrap,{tileKey:'1,0',count:1});
  const after={...before,actions:2,hand:['other-mechanical-trap'],discard:['physical-mechanical-trap'],marker:1};
  assert.deepEqual(view(await read(b)),after);assert.deepEqual(persisted(),after);
  assert.equal((await place()).data.duplicate,true);
  const token=a.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.token;
  const closed=once(a.ws,'close');a.close();await closed;
  resumed=await client(r.p,r.name,'Mira');
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
  assert.deepEqual(view(await read(resumed)),after);
  assert.deepEqual(persisted(),after);
  t.diagnostic(JSON.stringify({before,after,rollback:true,replay:true,rejoin:true}));
 }finally{resumed?.close();await r.close()}
});

async function mechanicalTrapOldRoom(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-heal-legacy-trap-')),p=await port(),name='MECH-TRAP-LEGACY',clients=[];
 let host;
 const close=async()=>{for(const c of clients)c.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true})};
 try{
  const game=fixture();mechanicalTrapFixture(game,true);
  game.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Mira',
   actions:{Mira:3,Aldric:0},passed:{},started:{Mira:true,Aldric:false},
   startSeqByHero:{Mira:1,Aldric:0},activationSeq:1,seq:4};
  fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify({room:name,state:{adventureStarted32723:true,game}}));
  host=await server(dir,p);
  for(const hero of ['Mira','Aldric']){
   const player=await client(p,name,hero);clients.push(player);
   await player.wait(player.send('JOIN',{}),msg=>msg.type==='ROOM_STATE');
  }
  const [a,b]=clients;
  assert.equal((await a.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  return {a,b,dir,name,close};
 }catch(error){await close();throw error}
}

for(const legacy of [false,true])test(`H010-010 Mechanical Trap room phase commits ${legacy?'a legacy paid marker':'the first paid marker'} on actual Enemy entry`, {timeout:25000},async t=>{
 const r=legacy?await mechanicalTrapOldRoom():await room({mechanicalTrap:true}),{a,b}=r;
 const W=require('../public/enemy-world-v1074.js'),file=path.join(r.dir,r.name+'.json');
 const read=async player=>(await player.canonical()).data.game;
 const phaseView=game=>{
  const enemy=W.all(game,false).find(row=>row.en.id==='E001');
  return {round:game.round,phase:game.phase,marker:game.tiles['1,0'].miraTrap,location:enemy?.key,
   health:enemy?.en.hp,rooted:enemy?.en.statusDurations33628?.Rooted};
 };
 try{
  if(!legacy){
   const paid=await a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{
    id:'trap-for-ordinary-enemy-phase',cardId:mechanicalTrapCard.id,cardUid:mechanicalTrapCard.uid,tileKey:'1,0',
   });
   assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
  }
  const opening=await read(b),mira=opening.heroRuntimeStates.Mira;
  assert.deepEqual([mira.actions,uids(mira.hand),uids(mira.discard)],
   [legacy?3:2,['other-mechanical-trap'],['physical-mechanical-trap']]);
  const before=phaseView(opening);
  assert.deepEqual(before,{round:1,phase:'Hero Phase',marker:1,location:'2,0',health:5,rooted:undefined});
  assert.equal((await a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
  assert.equal((await b.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const observers=[a,b].map(actor=>({actor,at:actor.messages.length}));
  assert.equal((await b.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
  const {worker,job}=await Promise.any(observers.map(async({actor,at})=>({
   worker:actor,job:(await actor.wait(at,m=>m.type==='ROUND_RESOLVE')).data,
  })));
  const canonical=await worker.canonical(),state=clone(canonical.data),game=state.game;
  game.phase='Enemy Phase';
  const target=W.all(game,false).find(row=>row.en.id==='E001');
  const status={token:'mechanical-trap:enemy:1',round:1,maxHp:5};
  W.S.start(target.en,status);
  let entry;
  assert.equal(W.moveUnit(game,{type:'moveEnemy',targetUid:target.uid,toKey:'1,0'},{
   entryLoot:result=>{entry=result},
  }),true);
  assert.equal(entry.mechanicalTrap[0].damage,2);
  assert.equal(entry.stopMovement,true);
  assert.equal(W.moveUnit(game,{type:'moveEnemy',targetUid:target.uid,toKey:'0,0'}),false);
  W.S.end(target.en,status);
  Object.assign(game,{round:job.round+1,phase:'Hero Phase',passedHeroes32521:{}});
  const commit=state=>worker.wait(worker.send('ROUND_RESOLVE_RESULT',{
   token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:job.round,state,
  }),m=>['ROUND_RESOLVE_ACK','ROUND_RESOLVE_REJECTED'].includes(m.type));

  const invalid=clone(state);
  invalid.game.tiles['2,0'].miraTrap=1;
  const movedMarker=await commit(invalid);
  assert.equal(movedMarker.type,'ROUND_RESOLVE_REJECTED',JSON.stringify({
   roomBeforeScope:W.scope(opening),submittedScope:W.scope(game),response:movedMarker,
  }));
  assert.match(movedMarker.data.reason,/cannot create or move placed Loot tokens/);
  const unchanged=phaseView(await read(b));
  assert.deepEqual({...unchanged,phase:before.phase},before);

  const resolved=await commit(state);
  assert.equal(resolved.type,'ROUND_RESOLVE_ACK',resolved.data.reason);
  const expected=phaseView(game);
  assert.deepEqual(expected,{round:2,phase:'Hero Phase',marker:0,location:'1,0',health:3,rooted:{
   source:'H010-010',appliedToken:status.token,round:1,duration:'Until removed.',
   sources:[{source:'H010-010',appliedToken:status.token,round:1,duration:'Until removed.'}],
  }});
  assert.deepEqual(phaseView(await read(b)),expected);
  assert.deepEqual(phaseView(JSON.parse(fs.readFileSync(file,'utf8')).state.game),expected);
  const stale=await commit(state);
  assert.equal(stale.type,'ROUND_RESOLVE_REJECTED');
  assert.match(stale.data.reason,/token is no longer valid/);
  assert.deepEqual(phaseView(await read(b)),expected);
  t.diagnostic(JSON.stringify({legacy,before,after:expected,rejectedMovedMarker:true,stalePhaseRejected:true}));
 }finally{await r.close()}
});

for(const single of [false,true])test(`H003-021 room Light of Ascendance ${single?'automatically removes the only Condition':'waits for Aldric’s named cleanup across reconnect'}`,{timeout:20000},async()=>{
 const r=await room({lightAscendance:single?'single':true});
 const command='MECHANICS_COMMAND',cardId='H003-021',cardUid='exact-light',draftId='LIGHT-PHYSICAL';
 const state=async socket=>(await socket.canonical()).data.game;
 const args={cardId,cardUid};
 const initial=await state(r.a),beforeHp=initial.hp,elaraBefore=initial.heroRuntimeStates.Elara;
 let owner=r.b;
 try{
  const forged=await r.a.rpc(command,'PLAY_HEAL_SUMMON',{...args,selections:[{hero:'Aldric',condition:'Guarded'}]});
  assert.equal(forged.type,'MECHANICS_COMMAND_REJECTED');
  assert.match(forged.data.reason,/recipient’s owner/);
  const start=await r.a.rpc(command,'BEGIN_RESTORATION_1061',{...args,id:draftId});
  assert.equal(start.type,'MECHANICS_COMMAND_ACK',start.data.reason);
  let settled=start;
  if(!single){
   assert.equal(start.data.result.awaiting,'Aldric');
   const snapshot=await state(r.b);
   assert.equal(snapshot.hp,beforeHp);
   assert.equal(snapshot.heroRuntimeStates.Elara.actions,elaraBefore.actions);
   assert.equal(snapshot.heroRuntimeStates.Elara.hand.some(card=>card.uid===cardUid),true);
   const forgedAnswer=await r.a.rpc(command,'ANSWER_RESTORATION_1061',{draftId,condition:'Guarded'});
   assert.equal(forgedAnswer.type,'MECHANICS_COMMAND_REJECTED');
   assert.match(forgedAnswer.data.reason,/current recipient/);
   const wrong=await r.b.rpc(command,'ANSWER_RESTORATION_1061',{draftId,condition:'Frozen'});
   assert.equal(wrong.type,'MECHANICS_COMMAND_REJECTED');
   const credential=(await r.b.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
   const stopped=once(r.b.ws,'close');r.b.ws.terminate();await stopped;
   owner=await client(r.p,r.name,'Aldric');
   await owner.wait(owner.send('JOIN',{rejoinToken:credential}),m=>m.type==='ROOM_STATE');
   assert.equal((await state(owner)).restorationChoice1061.id,draftId);
   const answer={draftId,id:'LIGHT-FINAL',condition:'Guarded'};
   settled=await owner.rpc(command,'ANSWER_RESTORATION_1061',answer);
   assert.equal(settled.type,'MECHANICS_COMMAND_ACK',settled.data.reason);
   assert.equal((await owner.rpc(command,'ANSWER_RESTORATION_1061',answer)).data.duplicate,true);
  }
  assert.equal(settled.data.result.cost,2);
  assert.deepEqual(settled.data.result.effects,[{hero:'Aldric',heal:2,removed:single?'Bleeding':'Guarded',inspired:true}]);
  const saved=JSON.parse(fs.readFileSync(path.join(r.dir,r.name+'.json'),'utf8')).state.game;
  for(const game of [await state(r.a),await state(owner),saved]){
   const elara=game.heroRuntimeStates.Elara;
   assert.equal(game.hp,beforeHp+2);
   assert.deepEqual(game.conditions,single?['Inspired']:['Bleeding','Inspired']);
   assert.equal(elara.hp,elaraBefore.hp);
   assert.deepEqual(elara.conditions,elaraBefore.conditions);
   assert.equal(elara.actions,elaraBefore.actions-2);
   assert.equal(elara.hand.some(card=>card.uid===cardUid),false);
   assert.equal(elara.discard.filter(card=>card.uid===cardUid).length,1);
   assert.equal(game.restorationChoice1061,undefined);
  }
 }finally{if(owner!==r.b)owner.close();await r.close()}
});

test('H003-021 hosted Downed recipient owns the named cleanse and recovers without Actions',{timeout:20000},async()=>{
 const r=await room({lightAscendance:'downed'}),command='MECHANICS_COMMAND';
 const state=async socket=>(await socket.canonical()).data.game;
 try{
  assert.equal((await state(r.b)).campaign.heroFates.Aldric.status,'Downed');
  const draftId='DOWNED-LIGHT',opened=await r.a.rpc(command,'BEGIN_RESTORATION_1061',{
   id:draftId,cardId:'H003-021',cardUid:'exact-light',
  });
  assert.equal(opened.type,'MECHANICS_COMMAND_ACK',opened.data.reason);
  assert.equal(opened.data.result.awaiting,'Aldric');
  const forbidden=await r.b.rpc(command,'ANSWER_RESTORATION_1061',{draftId,condition:'Downed'});
  assert.equal(forbidden.type,'MECHANICS_COMMAND_REJECTED');
  assert.equal((await state(r.b)).hp,0);
  const paid=await r.b.rpc(command,'ANSWER_RESTORATION_1061',{draftId,condition:'Bleeding'});
  assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
  assert.equal(paid.data.result.cost,2);
  assert.deepEqual(paid.data.result.effects,[{hero:'Aldric',heal:2,removed:'Bleeding',inspired:true}]);
  const saved=JSON.parse(fs.readFileSync(path.join(r.dir,r.name+'.json'),'utf8')).state.game;
  for(const game of [await state(r.a),saved]){
   assert.deepEqual([game.hp,game.actions,game.campaign.heroFates.Aldric.status,game.conditions],[2,0,'Active',['Guarded','Inspired']]);
   assert.equal(game.heroRuntimeStates.Elara.discard.filter(card=>card.uid==='exact-light').length,1);
  }
 }finally{await r.close()}
});

test('H006-020 room Beacon of Hope waits for the Downed recipient and settles Seraphine’s final three Actions once',{timeout:20000},async()=>{
 const r=await room({beaconOfHope:true}),command='MECHANICS_COMMAND',cardId='H006-020',cardUid='beacon-exact',draftId='BEACON-DRAFT';
 const state=async socket=>(await socket.canonical()).data.game;
 let owner=r.a;
 try{
  const initial=await state(r.a);
  const opened=await r.a.rpc(command,'BEGIN_RESTORATION_1061',{id:draftId,cardId,cardUid});
  assert.equal(opened.type,'MECHANICS_COMMAND_ACK',opened.data.reason);
  assert.equal(opened.data.result.awaiting,'Aldric');
  const invalid=await r.b.rpc(command,'ANSWER_RESTORATION_1061',{draftId,condition:'Guarded'});
  assert.equal(invalid.type,'MECHANICS_COMMAND_REJECTED');
  const byCaster=await r.a.rpc(command,'ANSWER_RESTORATION_1061',{draftId,condition:'Poisoned'});
  assert.equal(byCaster.type,'MECHANICS_COMMAND_REJECTED');
  const waiting=await state(r.b);
  assert.equal(waiting.seraphine.actions,initial.seraphine.actions);
  assert.deepEqual(waiting.seraphineHand,initial.seraphineHand);
  assert.equal(waiting.hp,0);
  const credential=(await owner.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
  const disconnected=once(owner.ws,'close');owner.ws.terminate();await disconnected;
  assert.equal((await r.b.turn()).turnHero,'Seraphine');
  owner=await client(r.p,r.name,'Seraphine');
  await owner.wait(owner.send('JOIN',{rejoinToken:credential}),m=>m.type==='ROOM_STATE');
  assert.equal((await state(owner)).restorationChoice1061.id,draftId);
  const answer={id:'BEACON-PAID',draftId,condition:'Poisoned'};
  const committed=await r.b.rpc(command,'ANSWER_RESTORATION_1061',answer);
  assert.equal(committed.type,'MECHANICS_COMMAND_ACK',committed.data.reason);
  assert.equal(committed.data.result.cost,3);
  assert.deepEqual(committed.data.result.effects,[
   {hero:'Seraphine',heal:2,removed:null,inspired:true},
   {hero:'Aldric',heal:2,removed:'Poisoned',inspired:true},
  ]);
  assert.equal((await r.b.rpc(command,'ANSWER_RESTORATION_1061',answer)).data.duplicate,true);
  const saved=JSON.parse(fs.readFileSync(path.join(r.dir,r.name+'.json'),'utf8')).state.game;
  for(const game of [await state(owner),await state(r.b),saved]){
   assert.deepEqual([game.hp,game.actions,game.campaign.heroFates.Aldric.status,game.conditions],
    [2,0,'Active',['Guarded','Bleeding','Inspired']]);
   assert.deepEqual([game.seraphine.hp,game.seraphine.actions,game.seraphine.conditions],[8,0,['Guarded','Inspired']]);
   assert.equal(game.restorationChoice1061,undefined);
   assert.equal(game.seraphineDiscard.filter(card=>card.uid===cardUid).length,1);
   assert.equal(game.seraphineHand.some(card=>card.uid===cardUid),false);
   for(const unit of [game,game.seraphine])
    assert.ok(unit.statusDurations33628.Inspired.sources.some(source=>source.source===cardId));
  }
 }finally{if(owner!==r.a)owner.close();await r.close()}
});

test('H009-010 hosted Crane Stance saves its owner’s exact card and one connected attack', {timeout:20000},async()=>{
 const roomState=await room({craneStance:true}),{a,b,dir,name}=roomState;
 const file=path.join(dir,name+'.json'),packet='MECHANICS_COMMAND',op='PLAY_HEAL_SUMMON';
 const play={id:'crane-stance-once',cardId:'H009-010',cardUid:'crane-second'};
 const read=async player=>(await player.canonical()).data;
 const view=game=>{
  const unit=game.heroRuntimeStates.Kael;
  return {actions:unit.actions,conditions:unit.conditions,extended:!!unit.connectedAttackThisTurn,
   hand:uids(unit.hand),discard:uids(unit.discard)};
 };
 const deny=async(player,request,reason)=>{
  const result=await player.rpc(packet,op,request);
  assert.equal(result.type,'MECHANICS_COMMAND_REJECTED');
  assert.match(result.data.reason,reason);
 };
 try{
  const before=view((await read(a)).game);
  assert.deepEqual(before,{actions:3,conditions:[],extended:false,hand:['crane-first','crane-second'],discard:[]});
  await deny(b,{...play,hero:'Kael'},/your own Hero|your Hero|own Hero|control/i);
  await deny(a,{...play,cardUid:'wrong'},/actual Crane Stance/);
  await deny(a,{...play,targetHero:'Aldric'},/only affects Kael/);
  fs.mkdirSync(file+'.tmp');
  try{await deny(a,play,/could not be saved/)}finally{fs.rmdirSync(file+'.tmp')}
  assert.deepEqual(view((await read(b)).game),before);
  const committed=await a.rpc(packet,op,play);
  assert.equal(committed.type,'MECHANICS_COMMAND_ACK',committed.data.reason);
  assert.deepEqual([committed.data.result.cardUid,committed.data.result.cost],['crane-second',1]);
  const expected={...before,actions:2,conditions:['Guarded'],extended:true,hand:['crane-first'],discard:['crane-second']};
  assert.deepEqual(view((await read(b)).game),expected);
  assert.deepEqual(view(JSON.parse(fs.readFileSync(file,'utf8')).state.game),expected);
  assert.equal((await a.rpc(packet,op,play)).data.duplicate,true);
  assert.deepEqual(view((await read(b)).game),expected);
 }finally{await roomState.close()}
});

test('H009-013 hosted Inner Focus spends an exact copy and discounts one paid Meditate', {timeout:20000},async()=>{
 const r=await room({meditate:'inner-focus'}),file=path.join(r.dir,r.name+'.json');
 const S=require('../public/status-rules-33627.js'),packet='MECHANICS_COMMAND',op='PLAY_HEAL_SUMMON';
 const focus={id:'inner-focus-paid',cardId:'H009-013',cardUid:'inner-focus-print'};
 const med={id:'inner-focus-meditate-used',cardId:'H009-012',cardUid:'meditate-second',condition:'Hexed'};
 const read=async player=>(await player.canonical()).data.game;
 const view=game=>{
  const unit=S.body(game,'Kael');
  return {actions:unit.actions,hp:unit.hp,conditions:unit.conditions,receipt:S.innerFocus1061(game,'Kael'),
   hand:uids(unit.hand),discard:uids(unit.discard)};
 };
 const denied=async (actor,request,reason)=>{
  const result=await actor.rpc(packet,op,request);
  assert.equal(result.type,'MECHANICS_COMMAND_REJECTED');
  assert.match(result.data.reason,reason);
 };
 try{
  const before=view(await read(r.a));
  assert.deepEqual(before.hand,['inner-focus-print','meditate-first','meditate-second']);
  assert.equal(before.receipt,null);
  await denied(r.b,{...focus,hero:'Kael'},/your own Hero|your Hero|own Hero|control/i);
  await denied(r.a,{...focus,cardUid:'wrong'},/actual Inner Focus/);
  fs.mkdirSync(file+'.tmp');
  try{await denied(r.a,focus,/could not be saved/)}finally{fs.rmdirSync(file+'.tmp')}
  assert.deepEqual(view(await read(r.b)),before);
  const first=await r.a.rpc(packet,op,focus);
  assert.equal(first.type,'MECHANICS_COMMAND_ACK',first.data.reason);
  assert.equal(first.data.result.cost,1);
  const receipt=first.data.result.innerFocus1061;
  assert.equal(receipt.cardUid,focus.cardUid);
  assert.equal(typeof receipt.token,'string');
  const armed={...before,actions:before.actions-1,receipt,hand:['meditate-first','meditate-second'],discard:[focus.cardUid]};
  assert.deepEqual(view(await read(r.b)),armed);
  await denied(r.a,{...med,condition:'Guarded'},/current harmful Status/);
  fs.mkdirSync(file+'.tmp');
  try{await denied(r.a,med,/could not be saved/)}finally{fs.rmdirSync(file+'.tmp')}
  assert.deepEqual(view(await read(r.b)),armed);
  const used=await r.a.rpc(packet,op,med);
  assert.equal(used.type,'MECHANICS_COMMAND_ACK',used.data.reason);
  assert.equal(used.data.result.cost,0);
  const expected={...armed,hp:before.hp+2,conditions:before.conditions.filter(status=>status!=='Hexed'),
   receipt:null,hand:['meditate-first'],discard:[focus.cardUid,med.cardUid]};
  assert.deepEqual(view(await read(r.b)),expected);
  assert.deepEqual(view(JSON.parse(fs.readFileSync(file,'utf8')).state.game),expected);
  assert.equal((await r.a.rpc(packet,op,med)).data.duplicate,true);
  assert.deepEqual(view(await read(r.b)),expected);
 }finally{await r.close()}
});

test('H015-012 hosted Q010 Vault pays its physical Cave-In departure and resumes at zero Actions', {timeout:30000},async()=>{
 const r=await room({vaultCave:true}),actor='Lucien',cardId='H015-012',cardUid='exact-vault';
 const file=path.join(r.dir,r.name+'.json'),read=async peer=>view((await peer.canonical()).data.game);
 let resumed;
 function view(g){
  const unit=g.heroRuntimeStates[actor],mine=g.tiles['0,0'];
  return {x:unit.x,actions:unit.actions,hand:uids(unit.hand),discard:uids(unit.discard),
   weak:mine.rubble1058??false,rubble:mine.rubbleSearch??false,traits:mine.traits,
   search:uids(g.partySearchDiscard1058||[]),choice:g.healingPassiveChoices33627?.[actor]?.[0]??null,
   entry:g.healingEntries33627?.[actor]??null};
 }
 const disk=()=>view(JSON.parse(fs.readFileSync(file,'utf8')).state.game);
 const start=(owner,id,tileKey='1,0')=>owner.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{id,cardId,cardUid,tileKey});
 const finishEntry=(owner,id,result)=>owner.rpc('MECHANICS_COMMAND','CARD_ENTRY_COMPLETE',
  {id,tileKey:result.tileKey,entryId:result.entryReceipt.id});
 try{
  const before=await read(r.a);
  assert.deepEqual([before.actions,before.weak,before.rubble,before.hand],[3,true,false,[cardUid,'opening-fancy-footwork']]);
  const draw=await r.a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD058']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.uid,'physical-cave-in');
  const search=await r.a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE');
  assert.equal(search.data.result.caveInSearch1061,'Abandoned Mine',search.data.reason);
  const searched={...before,actions:2,rubble:true,search:['physical-cave-in']};
  assert.deepEqual(await read(r.b),searched);
  assert.equal((await start(r.b,'wrong-vault-owner')).type,'MECHANICS_COMMAND_REJECTED');
  assert.equal((await start(r.a,'vault-nonadjacent','2,0')).type,'MECHANICS_COMMAND_REJECTED');
  fs.mkdirSync(file+'.tmp');
  try{
   const denied=await start(r.a,'paid-vault-first');
   assert.match(denied.data.reason,/movement card could not be saved/);
  }finally{fs.rmdirSync(file+'.tmp')}
  assert.deepEqual(await read(r.b),searched);
  assert.deepEqual(disk(),searched);
  const first=await start(r.a,'paid-vault-first');
  assert.equal(first.type,'MECHANICS_COMMAND_ACK',first.data.reason);
  assert.deepEqual([first.data.result.cardUid,first.data.result.cost],[cardUid,2]);
  assert.equal((await start(r.a,'paid-vault-first')).data.duplicate,true);
  const open=await read(r.b);
  assert.equal(open.choice.type,'vaultSecond1061');
  assert.deepEqual(open,{...searched,x:1,actions:0,hand:['opening-fancy-footwork'],discard:[cardUid],weak:false,rubble:false,
   traits:['Underground','Mine'],choice:open.choice,entry:first.data.result.entryReceipt});
  assert.deepEqual(disk(),open);
  const complete=await finishEntry(r.a,'complete-vault-first',first.data.result);
  assert.equal(complete.type,'MECHANICS_COMMAND_ACK',complete.data.reason);
  const waiting={...open,entry:null};
  assert.deepEqual(await read(r.b),waiting);
  const beforeDisconnect=await r.a.turn();
  assert.equal(beforeDisconnect.turnHero,actor);
  assert.equal(beforeDisconnect.pendingByHero[actor],true);
  const token=r.a.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.token;
  await new Promise(resolve=>{r.a.ws.once('close',resolve);r.a.close()});
  resumed=await client(Number(new URL(r.b.ws.url).port),r.name,actor);
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
  assert.deepEqual(await read(resumed),waiting);
  const restoredTurn=await resumed.turn();
  assert.equal(restoredTurn.turnHero,actor);
  assert.equal(restoredTurn.activationSeq,beforeDisconnect.activationSeq);
  assert.equal(restoredTurn.pendingByHero[actor],true);
  const next=(owner,id,tileKey)=>owner.rpc('MECHANICS_COMMAND','RESOLVE_HEAL_PASSIVE',{id,choiceId:open.choice.id,tileKey});
  assert.equal((await next(r.b,'forbidden-vault-peer','2,0')).type,'MECHANICS_COMMAND_REJECTED');
  assert.match((await next(resumed,'forbidden-vault-return','0,0')).data.reason,/legal connected revealed Location for Vault/);
  fs.mkdirSync(file+'.tmp');
  try{
   const rejected=await next(resumed,'vault-second','2,0');
   assert.match(rejected.data.reason,/movement card could not be saved/);
  }finally{fs.rmdirSync(file+'.tmp')}
  assert.deepEqual(await read(r.b),waiting);
  assert.deepEqual(disk(),waiting);
  const continued=await next(resumed,'vault-second','2,0');
  assert.equal(continued.type,'MECHANICS_COMMAND_ACK',continued.data.reason);
  assert.equal(continued.data.result.cost,0);
  assert.equal((await next(resumed,'vault-second','2,0')).data.duplicate,true);
  const end=await finishEntry(resumed,'complete-vault-second',continued.data.result);
  assert.equal(end.type,'MECHANICS_COMMAND_ACK',end.data.reason);
  const expected={...waiting,x:2,choice:null};
  for(const peer of [r.b,resumed])assert.deepEqual(await read(peer),expected);
  assert.deepEqual(disk(),expected);
  console.log(JSON.stringify({cardId,cardUid,searchUid:draw.data.result.pending.card.uid,
   before,searched,first:open,rejoined:waiting,finished:expected,firstCost:first.data.result.cost,
   nextCost:continued.data.result.cost,activationSeq:restoredTurn.activationSeq,rollbacks:2}));
 }finally{resumed?.close();await r.close()}
});

function setupDancingFootwork1061(game,crossing){
 const actor='Cassian',mineKey=crossing==='first'?'0,0':'1,0',empty=game.tiles['1,0'];
 const raider=()=>({id:'E001',name:'Goblin Raider',hp:5,maxHp:5,armor:1,conditions:[]});
 Object.assign(game.campaign,{currentQuest:'Q010',activeEvent:'WE004',questStatus:{Q010:'Available'}});
 game.partyHeroes=[actor,'Aldric'];game.activeHero=actor;game.hero={x:2,y:0};
 game.equipped[actor]={Accessory:[]};game.inventory[actor]=[];game.levels[actor]=1;
 game.heroRuntimeStates[actor]={x:0,y:0,hp:8,maxHp:9,actions:3,conditions:[],discard:[],
  hand:[{id:'H008-016',uid:'exact-dancing-footwork',name:'Dancing Footwork',cost:1,speed:'Action',category:'Movement'}],
  deck:[{id:'H008-001',uid:'opening-piercing-note',name:'Piercing Note',cost:1,speed:'Action',category:'Attack'}]};
 const mine={...clone(empty),id:'L018',name:'Abandoned Mine',terrain:'Mine',visited:true,
  traits:['Underground','Mine','Difficult Terrain'],edges:{N:true,E:true,W:true},enemies:[raider()],
  rubble1058:true,rubbleIntroducedDifficultTerrain1058:true,rubbleSearch:true,searchCount:1};
 const tunnels={...clone(empty),id:'L031',name:'Goblin Mines',terrain:'Mine',visited:true,
  traits:['Underground','Goblin Mine'],edges:{N:true,E:true,W:true},enemies:[raider()]};
 const entrance={...clone(empty),id:'L012',name:'Cave Entrance',terrain:'Cave',visited:false,
  traits:['Outdoor','Cave Entrance'],edges:{N:true,W:true},enemies:[]};
 game.tiles={'0,0':crossing==='first'?mine:tunnels,'1,0':crossing==='first'?tunnels:mine,'2,0':entrance};
 assert.equal(game.tiles[mineKey],mine);
 // The canonical Search has already resolved at L018 before the Raiders arrived.
 game.partySearchDiscard1058=[{id:'SD058',uid:'prior-paid-cave-in',name:'Cave-In',elig:['Cave','Mine']}];
}

for(const crossing of ['first','second'])test(
 `H008-016 hosted Q010 Dancing Footwork preserves its paid ${crossing} Cave-In crossing through owner rejoin`,
 {timeout:30000},async()=>{
 const actor='Cassian',cardId='H008-016',cardUid='exact-dancing-footwork',firstTax=Number(crossing==='first');
 const r=await room({dancingFootwork:crossing}),file=path.join(r.dir,r.name+'.json');
 const mineKey=firstTax?'0,0':'1,0';
 let joined;
 function view(g){
  const unit=g.heroRuntimeStates[actor],mine=g.tiles[mineKey];
  return {x:unit.x,actions:unit.actions,hand:uids(unit.hand),discard:uids(unit.discard),
   rubble:!!mine.rubbleSearch,weak:!!mine.rubble1058,traits:mine.traits,search:uids(g.partySearchDiscard1058),
   enemyHp:['0,0','1,0'].map(k=>g.tiles[k].enemies[0].hp),choice:g.healingPassiveChoices33627?.[actor]?.[0]??null,
   entry:g.healingEntries33627?.[actor]??null};
 }
 const live=async peer=>view((await peer.canonical()).data.game),disk=()=>view(JSON.parse(fs.readFileSync(file,'utf8')).state.game);
 const play=(peer,id,extra={})=>peer.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{id,cardId,cardUid,tileKey:'1,0',...extra});
 try{
  const before=await live(r.a);
  assert.deepEqual([before.actions,before.x,before.hand,before.discard,before.enemyHp,before.search],
   [3,0,[cardUid,'opening-piercing-note'],[],[5,5],['prior-paid-cave-in']]);
  assert.equal((await play(r.b,'dance-wrong-owner')).type,'MECHANICS_COMMAND_REJECTED');
  assert.match((await play(r.a,'dance-wrong-copy',{cardUid:'wrong-footwork'})).data.reason,/actual Dancing Footwork/);
  assert.match((await play(r.a,'dance-too-far',{tileKey:'2,0'})).data.reason,/legal connected/);
  assert.deepEqual(await live(r.b),before);
  fs.mkdirSync(file+'.tmp');
  try{assert.match((await play(r.a,'dance-first')).data.reason,/movement card could not be saved/)}
  finally{fs.rmdirSync(file+'.tmp')}
  assert.deepEqual(await live(r.b),before);
  assert.deepEqual(disk(),before);
  const paid=await play(r.a,'dance-first');
  assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
  assert.equal((await play(r.a,'dance-first')).data.duplicate,true);
  assert.deepEqual([paid.data.result.cardUid,paid.data.result.cost,paid.data.result.entryReceipt],[cardUid,1+firstTax,null]);
  const first=await live(r.b),choice=first.choice;
  assert.equal(choice.type,'dancingFootworkSecond1061');
  const traits=before.traits.filter(trait=>trait!=='Difficult Terrain');
  assert.deepEqual(first,{...before,x:1,actions:2-firstTax,hand:['opening-piercing-note'],discard:[cardUid],
   rubble:!firstTax,weak:!firstTax,traits:firstTax?traits:before.traits,choice});
  assert.deepEqual(disk(),first);
  const turn=await r.a.turn(),token=r.a.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.token;
  assert.equal(turn.pendingByHero[actor],true);
  await new Promise(resolve=>{r.a.ws.once('close',resolve);r.a.close()});
  joined=await client(r.p,r.name,actor);
  await joined.wait(joined.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
  assert.deepEqual(await live(joined),first);
  const rejoined=await joined.turn();
  assert.deepEqual([rejoined.turnHero,rejoined.activationSeq,rejoined.pendingByHero[actor]],[actor,turn.activationSeq,true]);
  const step=(peer,id,tileKey='2,0')=>peer.rpc('MECHANICS_COMMAND','RESOLVE_HEAL_PASSIVE',{id,choiceId:choice.id,tileKey});
  assert.equal((await step(r.b,'dance-peer-steal')).type,'MECHANICS_COMMAND_REJECTED');
  assert.match((await step(joined,'dance-unrevealed','3,0')).data.reason,/legal connected/);
  fs.mkdirSync(file+'.tmp');
  try{assert.match((await step(joined,'dance-next')).data.reason,/movement card could not be saved/)}
  finally{fs.rmdirSync(file+'.tmp')}
  assert.deepEqual(await live(r.b),first);
  assert.deepEqual(disk(),first);
  const second=await step(joined,'dance-next');
  assert.equal(second.type,'MECHANICS_COMMAND_ACK',second.data.reason);
  assert.equal(second.data.result.cost,1-firstTax);
  assert.equal(second.data.result.entryReceipt.dancingFootworkCardUid1061,cardUid);
  assert.equal((await step(joined,'dance-next')).data.duplicate,true);
  const entry=await joined.rpc('MECHANICS_COMMAND','CARD_ENTRY_COMPLETE',
   {id:'dance-enter',tileKey:'2,0',entryId:second.data.result.entryReceipt.id});
  assert.equal(entry.type,'MECHANICS_COMMAND_ACK',entry.data.reason);
  const final={...first,x:2,actions:1,rubble:false,weak:false,traits,choice:null};
  for(const peer of [joined,r.b])assert.deepEqual(await live(peer),final);
  assert.deepEqual(disk(),final);
  console.log(JSON.stringify({cardId,cardUid,crossing,before,first,final,firstCost:paid.data.result.cost,
   secondCost:second.data.result.cost,activation:rejoined.activationSeq,linkedTurnOnRejoin:true,rollbacks:2}));
 }finally{joined?.close();await r.close()}
});

function setupWarpath1061(game,mode){
 const actor='Garruk',from=game.tiles['0,0'],to=game.tiles['1,0'];
 Object.assign(game.campaign,{currentQuest:'Q010',activeEvent:'WE004',questStatus:{Q010:'Available'}});
 game.activeHero=actor;game.partyHeroes=[actor,'Aldric'];game.hero={x:0,y:0};
 game.levels[actor]=1;game.inventory[actor]=[];game.equipped[actor]={Accessory:[]};
 const copy=uid=>({id:'H012-015',uid,name:'Warpath',cost:1,category:'Movement',speed:'Action'});
 game.heroRuntimeStates[actor]={x:0,y:0,hp:12,maxHp:12,actions:3,conditions:[],discard:[],
  hand:[copy('first-held-warpath'),copy('exact-warpath')],deck:[{id:'H012-001',uid:'opening-savage-chop',
   name:'Savage Chop',cost:1,category:'Attack',speed:'Action'}]};
 if(mode==='wardblade'){
  // This party has the one crafted Wardblade from Q036 and is now on the published Q040 route.
  Object.assign(game.campaign,{currentQuest:'Q040',activeEvent:'WE014',questStatus:{Q040:'Available'},
   c4Blight:2,history:[{quest:'Q036',event:'WE012',outcome:'Completed',day:1}]});
  game.equipped[actor].Weapon='EQ119';game.equipmentDecks.Legendary=[];
  Object.assign(game.heroRuntimeStates[actor],{hp:7,conditions:['Poisoned']});
  Object.assign(from,{id:'L133',name:'Moss Road',terrain:'Forest',traits:['Verdant Reach','Road'],edges:{N:true,E:true,S:true,W:true}});
  Object.assign(to,{id:'L140',name:'Rotting Road',terrain:'Forest',traits:['Verdant Reach','Road','Blighted'],
   edges:{N:true,E:false,S:true,W:true},visited:true,revealed:true,revealResolved:true});
  const origin={x:1,y:0,hero:actor},token='warpath-wardblade-thorned-ambush';
  const W=require('../public/enemy-world-v1074.js');
  to.enemies=['E075','E073'].map(id=>{const row=W.C.get(id);return {...row,enemyId:id,enemyUid1074:'wardblade-warpath-'+id,
   encounterToken:token,hp:row.hp,maxHp:row.hp,conditions:[]}});
  game.activeEncounter320={id:'EN063',name:'Thorned Ambush',token,severity:5,origin};
  return;
 }
 Object.assign(from,{id:'L018',name:'Abandoned Mine',terrain:'Mine',traits:['Underground','Mine','Difficult Terrain'],
  edges:{N:true,E:true,W:true},rubble1058:true,rubbleIntroducedDifficultTerrain1058:true});
 Object.assign(to,{id:'L031',name:'Goblin Mines',terrain:'Mine',traits:['Underground','Goblin Mine'],
  edges:{N:true,E:true,W:true},visited:false});
 const cave={id:'SD058',uid:'warpath-physical-cave-in',name:'Cave-In',elig:['Cave','Mine'],
  text:'Place a Rubble marker on this Location. The next Hero to Move out of this Location must use 1 additional Move Action; then remove the marker.'};
 if(mode==='attack'){
  from.searchCount=1;from.rubbleSearch=true;game.partySearchDiscard1058=[cave];
  to.enemies=[{id:'E001',name:'Goblin Raider',hp:15,maxHp:15,armor:1,conditions:[]}];
 }else game.searchDeck=[cave];
}

for(const mode of ['attack','clear'])test(`H012-015 hosted Q010 Warpath preserves paid move and ${mode==='attack'?'one committed Attack bonus':'unboosted empty-site entry'}`,
 {timeout:30000},async()=>{
 const rules=require('../public/healing-summons-rules-33627.js'),A=require('../public/enemy-hero-attack-v1074.js');
 const actor='Garruk',cardId='H012-015',cardUid='exact-warpath',r=await room({warpath:mode});
 const file=path.join(r.dir,r.name+'.json'),read=async peer=>(await peer.canonical()).data.game;
 const view=g=>{const u=g.heroRuntimeStates[actor],origin=g.tiles['0,0'],dest=g.tiles['1,0'];
  return {x:u.x,actions:u.actions,hand:uids(u.hand),discard:uids(u.discard),rubble:!!origin.rubbleSearch,
   weak:!!origin.rubble1058,traits:origin.traits,search:uids(g.partySearchDiscard1058||[]),hp:dest.enemies[0]?.hp??null,
   entry:g.healingEntries33627?.[actor]??null,warpath:g.warpath1061??null};};
 const disk=()=>view(JSON.parse(fs.readFileSync(file,'utf8')).state.game);
 const play=(peer,id,extra={})=>peer.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{id,cardId,cardUid,tileKey:'1,0',...extra});
 let resumed;
 try{
  const initial=view(await read(r.a));
  assert.deepEqual(initial.hand,['first-held-warpath',cardUid,'opening-savage-chop']);
  if(mode==='clear'){
   const draw=await r.a.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD058']});
   assert.equal(draw.data.result.pending.card.uid,'warpath-physical-cave-in');
   const search=await r.a.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE');
   assert.equal(search.data.result.caveInSearch1061,'Abandoned Mine',search.data.reason);
  }
  const before=view(await read(r.b));
  assert.deepEqual([before.actions,before.rubble,before.weak,before.search],
   [mode==='attack'?3:2,true,true,['warpath-physical-cave-in']]);
  assert.equal((await play(r.b,'wrong-warpath-owner')).type,'MECHANICS_COMMAND_REJECTED');
  assert.match((await play(r.a,'wrong-warpath-copy',{cardUid:'other-physical-copy'})).data.reason,/actual Warpath/);
  fs.mkdirSync(file+'.tmp');
  try{assert.match((await play(r.a,'paid-warpath')).data.reason,/movement card could not be saved/)}
  finally{fs.rmdirSync(file+'.tmp')}
  assert.deepEqual(view(await read(r.b)),before);
  assert.deepEqual(disk(),before);
  const played=await play(r.a,'paid-warpath');
  assert.equal(played.type,'MECHANICS_COMMAND_ACK',played.data.reason);
  assert.deepEqual([played.data.result.cardUid,played.data.result.cost],[cardUid,2]);
  assert.equal((await play(r.a,'paid-warpath')).data.duplicate,true);
  const moved=view(await read(r.b));
  assert.deepEqual(moved,{...before,x:1,actions:before.actions-2,hand:['first-held-warpath','opening-savage-chop'],
   discard:[cardUid],rubble:false,weak:false,traits:['Underground','Mine'],entry:played.data.result.entryReceipt,warpath:moved.warpath});
  assert.deepEqual(disk(),moved);
  const token=r.a.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.token;
  await new Promise(resolve=>{r.a.ws.once('close',resolve);r.a.close()});
  resumed=await client(r.p,r.name,actor);
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
  assert.deepEqual(view(await read(resumed)),moved);
  let end;
  if(mode==='clear'){
   assert.equal(moved.warpath,null);
   assert.equal(moved.entry.warpathCardUid1061,cardUid);
   assert.equal((await resumed.turn()).turnHero,actor);
   const entry=await resumed.rpc('MECHANICS_COMMAND','CARD_ENTRY_COMPLETE',
    {id:'complete-warpath-entry',tileKey:'1,0',entryId:moved.entry.id});
   assert.equal(entry.type,'MECHANICS_COMMAND_ACK',entry.data.reason);
   end={...moved,entry:null};
  }else{
   assert.deepEqual(moved.warpath.cardUids,[cardUid]);
   assert.equal((await resumed.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   assert.deepEqual(rules.warpathReceipt1061(await read(resumed),actor),moved.warpath);
   const paid=await resumed.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'basic-attack-payment'});
   assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
   const current=await read(resumed),target=current.tiles['1,0'].enemies[0],enemyId=target.roomEnemyId3301;
   const baseline=clone(current);delete baseline.warpath1061;
   const withoutBonus=A.resolve(baseline,actor,{key:'1,0'},{enemy:target}).attackValue-target.armor;
   const minimum=1,incoming=Math.max(minimum,withoutBonus),damage=Math.max(minimum,withoutBonus+1);
   const command={id:'warpath-first-attack',sourceHash1074:require('../public/enemy-world-v1074.js').C.source.sha256,changes:[{enemyId,hpDelta:-damage}],enemyEvents1074:[{
    enemyId,incoming,afterDamage:damage,beforeState:target.enemyState1074,
    attack:{isAttack:true,attackerKind:'hero',attackerId:actor,melee:true,ranged:false,
     eventId:'warpath-first-hit',equipmentCard1061:'BASIC',warpath1061:{...moved.warpath,minimum,withoutBonus}},
   }]};
   const forged=clone(command);forged.id='wrong-warpath-attack-copy';forged.enemyEvents1074[0].attack.warpath1061.cardUids=['first-held-warpath'];
   assert.match((await resumed.rpc('COMBAT_COMMAND','',forged)).data.reason,/exact paid card/);
   fs.mkdirSync(file+'.tmp');
   try{assert.match((await resumed.rpc('COMBAT_COMMAND','',command)).data.reason,/could not be saved/)}
   finally{fs.rmdirSync(file+'.tmp')}
   assert.deepEqual(view(await read(r.b)),{...moved,actions:0});
   const committed=await resumed.rpc('COMBAT_COMMAND','',command);
   assert.equal(committed.type,'COMBAT_COMMAND_ACK',committed.data.reason);
   assert.equal((await resumed.rpc('COMBAT_COMMAND','',command)).data.duplicate,true);
   end={...moved,actions:0,hp:moved.hp-damage,warpath:null};
  }
  for(const peer of [resumed,r.b])assert.deepEqual(view(await read(peer)),end);
  assert.deepEqual(disk(),end);
  console.log(JSON.stringify({cardId,cardUid,mode,before,moved,end}));
 }finally{resumed?.close();await r.close()}
});

test('EQ119 and H012-015 authenticate a single paid Wardblade Basic with both Last Ember and the earned Warpath bonus',
 {timeout:20000},async t=>{
 const W=require('../public/enemy-world-v1074.js'),A=require('../public/enemy-hero-attack-v1074.js'),
  Healing=require('../public/healing-summons-rules-33627.js'),equipment=require('../public/equipment-instances-1061.js');
 const hero='Garruk',cardUid='exact-warpath',cardId='H012-015',tileKey='1,0',r=await room({warpath:'wardblade'});
 const file=path.join(r.dir,r.name+'.json'),read=async(peer=r.a)=>(await peer.canonical()).data.game;
 const load=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 const target=(g,id)=>g.tiles[tileKey].enemies.find(en=>W.enemyId(en)===id);
 const state=g=>({
  round:g.round,site:W.key(W.S.position(g,hero)),hp:W.S.body(g,hero).hp,actions:g.roomAuthority3300.actions[hero],
  hand:uids(W.S.body(g,hero).hand),discard:uids(W.S.body(g,hero).discard),charge:g.equipmentAutoHit33613?.lastEmber?.[hero]??null,
  used:g.equipmentAutoHit33613?.encounterUsed?.[hero+':EQ119:LastEmber']??null,warpath:g.warpath1061??null,
  weapon:g.equipped[hero].Weapon,owned:equipment.equipmentCount(g,hero,'EQ119'),
  carried:g.inventory[hero].filter(row=>row.kind==='equipment'&&row.id==='EQ119').length,
  reserve:g.equipmentDecks.Legendary.filter(id=>id==='EQ119').length,
  enemies:Object.fromEntries(['E075','E073'].map(id=>[id,target(g,id)?.hp??0])),
 });
 const make=(game,id,foe)=>({id,sourceHash1074:W.C.source.sha256,changes:[],
  weaponAttack33621:{wardbladeBasic1061:{targetId:foe.roomEnemyId3301,hp:foe.hp,
   activation:W.S.activationToken(game,hero),actions:game.roomAuthority3300.actions[hero]}}});
 const impact=(g,enemyId)=>{
  const testGame=clone(g);delete testGame.warpath1061;delete testGame.equipmentAutoHit33613?.lastEmber?.[hero];
  const foe=target(testGame,enemyId);
  const base=A.resolve(testGame,hero,{key:tileKey},{enemy:foe}).attackValue;
  return {base,armor:foe.armor};
 };
 let owner=r.a,resumed;
 try{
  const start=state(await read());
  assert.deepEqual({hp:start.hp,actions:start.actions,site:start.site,stock:[start.owned,start.carried,start.reserve],
   weapon:start.weapon,warpath:start.warpath},{hp:6,actions:3,site:'0,0',stock:[1,0,0],weapon:'EQ119',warpath:null});
  assert.ok(start.charge&&start.used===start.charge.encounter);
  assert.ok(start.hand.includes(cardUid));

  const movedAnswer=await owner.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',
   {id:'mixed-exact-warpath',cardId,cardUid,tileKey});
  assert.equal(movedAnswer.type,'MECHANICS_COMMAND_ACK',movedAnswer.data.reason);
  assert.equal(movedAnswer.data.result.cost,1);
  assert.equal(movedAnswer.data.result.cardUid,cardUid);
  const movedGame=await read(r.b),moved=state(movedGame);
  assert.deepEqual(moved,{...start,site:tileKey,actions:2,hand:start.hand.filter(uid=>uid!==cardUid),
   discard:[...start.discard,cardUid],warpath:moved.warpath});
  assert.deepEqual(moved.warpath.cardUids,[cardUid]);
  assert.deepEqual(moved.warpath,Healing.warpathReceipt1061(movedGame,hero));
  assert.deepEqual(state(load()),moved);

  const firstEnemy=target(movedGame,'E075'),firstCommand=make(movedGame,'wardblade-warpath-first',firstEnemy),firstBase=impact(movedGame,'E075');
  const submit=async()=>owner.rpc('COMBAT_COMMAND','',firstCommand);
  fs.mkdirSync(file+'.tmp');
  try{
   const failed=await submit();
   assert.equal(failed.type,'COMBAT_COMMAND_REJECTED',failed.data.reason);
   assert.match(failed.data.reason,/Ashen Wardblade Attack could not be saved/);
   assert.deepEqual(state(load()),moved);
   assert.deepEqual(state(await read(r.b)),moved);
  }finally{fs.rmdirSync(file+'.tmp')}
  const firstAck=await submit();
  assert.equal(firstAck.type,'COMBAT_COMMAND_ACK',firstAck.data.reason);
  const first=firstAck.data.wardbladeBasic1061;
  assert.deepEqual(first,{lastEmber:3,armor:3,remainingArmor:2,incoming:firstBase.base+3+1-2,
   damage:firstBase.base+3+1-2-1,enemyId:firstEnemy.roomEnemyId3301,hpBefore:17,hpAfter:17-(firstBase.base+3+1-2-1)});
  const afterFirst={...moved,actions:1,charge:null,warpath:null,enemies:{...moved.enemies,E075:first.hpAfter}};
  assert.equal((await submit()).data.duplicate,true);
  assert.deepEqual(state(load()),afterFirst);
  assert.deepEqual(state(await read(r.b)),afterFirst);

  const rejoinToken=(await owner.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
  const closed=once(owner.ws,'close');owner.close();await closed;
  owner=resumed=await client(r.p,r.name,hero);
  await owner.wait(owner.send('JOIN',{rejoinToken3321:rejoinToken}),m=>m.type==='ROOM_STATE');
  assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const restored=await read(owner);
  assert.deepEqual(state(restored),afterFirst);
  const secondEnemy=target(restored,'E073'),secondBase=impact(restored,'E073');
  const secondAck=await owner.rpc('COMBAT_COMMAND','',make(restored,'wardblade-warpath-second',secondEnemy));
  assert.equal(secondAck.type,'COMBAT_COMMAND_ACK',secondAck.data.reason);
  const second=secondAck.data.wardbladeBasic1061;
  assert.deepEqual(second,{lastEmber:0,armor:1,remainingArmor:0,incoming:secondBase.base,damage:secondBase.base,
   enemyId:secondEnemy.roomEnemyId3301,hpBefore:11,hpAfter:11-secondBase.base});
  const afterSecond={...afterFirst,actions:0,enemies:{...afterFirst.enemies,E073:second.hpAfter}};
  assert.deepEqual(state(load()),afterSecond);
  assert.deepEqual(state(await read(r.b)),afterSecond);
  t.diagnostic(JSON.stringify({start,moved,firstBase,first,afterFirst,secondBase,second,afterSecond,
   cardId,cardUid,rollback:true,duplicate:true,rejoined:true}));
 }finally{resumed?.close();await r.close()}
});


function setupDashingAssault1061(game){
 setupWarpath1061(game,'attack');
 game.partySearchDiscard1058[0].uid='dashing-physical-cave-in';
 game.activeHero='Lucien';game.partyHeroes=['Lucien','Aldric'];game.levels.Lucien=1;
 game.equipped.Lucien={Accessory:[]};game.inventory.Lucien=[];
 game.heroRuntimeStates.Lucien={x:0,y:0,hp:9,maxHp:9,actions:3,conditions:[],discard:[],
  hand:[{id:'H015-009',uid:'exact-dashing-assault',name:'Dashing Assault',cost:2,category:'Attack',speed:'Action'}],
  deck:[{id:'H015-011',uid:'opening-fancy-footwork',name:'Fancy Footwork',cost:1,category:'Movement',speed:'Action'}]};
 const entry=game.tiles['1,0'];
 entry.enemies[0].hp=entry.enemies[0].maxHp=5;
 game.tiles['2,0']={...clone(entry),id:'L012',name:'Cave Entrance',terrain:'Cave',visited:true,
  traits:['Outdoor','Cave Entrance'],edges:{N:true,W:true},enemies:[{id:'E002',name:'Goblin Archer',hp:6,maxHp:6,armor:0,conditions:[]}]};
}

for(const returnHome of [false,true])test(
 `H015-009 hosted Q010 Dashing Assault saves its paid Move, mandatory Attack and ${returnHome?'exact return':'declined return'}`,
 {timeout:30000},async()=>{
 const actor='Lucien',cardId='H015-009',cardUid='exact-dashing-assault',r=await room({dashingAssault:true});
 const file=path.join(r.dir,r.name+'.json'),read=async peer=>(await peer.canonical()).data.game;
 const view=g=>{const body=g.heroRuntimeStates[actor],mine=g.tiles['0,0'];
  return {x:body.x,actions:body.actions,hand:uids(body.hand),discard:uids(body.discard),rubble:!!mine.rubbleSearch,weak:!!mine.rubble1058,
   traits:mine.traits,search:uids(g.partySearchDiscard1058||[]),hp:g.tiles['1,0'].enemies[0]?.hp??0,
   offsite:g.tiles['2,0'].enemies[0].hp,kills:Number(g.heroKills3259?.[actor]||0),
   choice:g.healingPassiveChoices33627?.[actor]?.[0]??null};};
 const disk=()=>view(JSON.parse(fs.readFileSync(file,'utf8')).state.game);
 const use=(peer,id,extra={})=>peer.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{id,cardId,cardUid,tileKey:'1,0',...extra});
 let resumed;
 async function failedSave(action){
  fs.mkdirSync(file+'.tmp');try{assert.match((await action()).data.reason,/movement card could not be saved/)}
  finally{fs.rmdirSync(file+'.tmp')}
 }
 try{
  const before=view(await read(r.a));
  assert.deepEqual([before.actions,before.hand,before.hp,before.offsite,before.rubble,before.search],
   [3,[cardUid,'opening-fancy-footwork'],5,6,true,['dashing-physical-cave-in']]);
  assert.equal((await use(r.b,'foreign-dashing-owner')).type,'MECHANICS_COMMAND_REJECTED');
  assert.match((await use(r.a,'foreign-dashing-card',{cardUid:'wrong-card'})).data.reason,/actual Dashing Assault/);
  assert.match((await use(r.a,'offsite-dashing-move',{tileKey:'2,0'})).data.reason,/legal connected/);
  await failedSave(()=>use(r.a,'dashing-move'));
  assert.deepEqual(view(await read(r.b)),before);assert.deepEqual(disk(),before);
  const move=await use(r.a,'dashing-move');
  assert.equal(move.type,'MECHANICS_COMMAND_ACK',move.data.reason);
  assert.deepEqual([move.data.result.cardUid,move.data.result.cost,move.data.result.tileKey],[cardUid,3,'1,0']);
  assert.equal((await use(r.a,'dashing-move')).data.duplicate,true);
  const moved=view(await read(r.b));
  assert.equal(moved.choice.type,'dashingAssaultAttack1061');
  assert.deepEqual(moved,{...before,x:1,actions:0,hand:['opening-fancy-footwork'],discard:[cardUid],rubble:false,weak:false,
   traits:['Underground','Mine'],choice:moved.choice});
  assert.deepEqual(disk(),moved);
  const turn=await r.a.turn(),token=r.a.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.token;
  assert.equal(turn.pendingByHero[actor],true);
  await new Promise(resolve=>{r.a.ws.once('close',resolve);r.a.close()});
  resumed=await client(r.p,r.name,actor);
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
  assert.deepEqual(view(await read(resumed)),moved);
  const rejoin=await resumed.turn();
  assert.deepEqual([rejoin.turnHero,rejoin.activationSeq,rejoin.pendingByHero[actor]],[actor,turn.activationSeq,true]);
  const g=await read(resumed),targetId=g.tiles['1,0'].enemies[0].roomEnemyId3301,offsiteId=g.tiles['2,0'].enemies[0].roomEnemyId3301;
  const action=(peer,id,args)=>peer.rpc('MECHANICS_COMMAND','RESOLVE_HEAL_PASSIVE',{id,choiceId:moved.choice.id,...args});
  assert.equal((await action(r.b,'dashing-stolen-attack',{targetId})).type,'MECHANICS_COMMAND_REJECTED');
  assert.match((await action(resumed,'dashing-offsite-target',{targetId:offsiteId})).data.reason,/legal visible Enemy/);
  assert.match((await action(resumed,'dashing-skip-attack',{targetId:null})).data.reason,/legal visible Enemy/);
  await failedSave(()=>action(resumed,'dashing-attack',{targetId}));
  assert.deepEqual(view(await read(r.b)),moved);assert.deepEqual(disk(),moved);
  const attack=await action(resumed,'dashing-attack',{targetId});
  assert.equal(attack.type,'MECHANICS_COMMAND_ACK',attack.data.reason);
  assert.equal(attack.data.result.damage,5);
  assert.equal((await action(resumed,'dashing-attack',{targetId})).data.duplicate,true);
  const struck=view(await read(r.b));
  assert.deepEqual(struck,{...moved,hp:0,kills:1,choice:{...moved.choice,type:'dashingAssaultReturn1061'}});
  assert.deepEqual(disk(),struck);
  assert.match((await action(resumed,'dashing-illegal-return',{tileKey:'2,0'})).data.reason,/original Location/);
  const tileKey=returnHome?'0,0':null;
  await failedSave(()=>action(resumed,'dashing-return',{tileKey}));
  assert.deepEqual(view(await read(r.b)),struck);assert.deepEqual(disk(),struck);
  const returned=await action(resumed,'dashing-return',{tileKey});
  assert.equal(returned.type,'MECHANICS_COMMAND_ACK',returned.data.reason);
  assert.equal(returned.data.result.cost,0);
  const replay=await action(resumed,'dashing-return',{tileKey});
  if(replay.data.duplicate!==true){
   assert.equal(replay.type,'MECHANICS_COMMAND_REJECTED');
   assert.match(replay.data.reason,/eligible current Hero|current healing passive|completed their turn/);
  }
  const settled={...struck,x:returnHome?0:1,choice:null};
  assert.deepEqual(view(await read(r.b)),settled);assert.deepEqual(view(await read(resumed)),settled);assert.deepEqual(disk(),settled);
  console.log(JSON.stringify({cardId,cardUid,before,moved,struck,settled,returnHome,rollbacks:3}));
 }finally{resumed?.close();await r.close()}
});

function setupWallRunner1061(game,mode){
 const origin=game.tiles['0,0'],cistern=game.tiles['1,0'];
 game.activeHero='Lyra';game.partyHeroes=['Lyra','Aldric'];game.levels.Lyra=1;game.inventory.Lyra=[];game.equipped.Lyra={Accessory:[]};
 game.lyra={x:0,y:0,hp:8,maxHp:8,actions:3,conditions:[],stealth:false};
 game.lyraHand=[{id:'H002-017',name:'Wall Runner',uid:'exact-wall-runner',cost:2,category:'Movement',speed:'Action'}];
 game.lyraDeck=[{id:'H002-001',name:'Quick Strike',uid:'opening-quick-strike',cost:1,category:'Attack',speed:'Action'}];
 game.lyraDiscard=[];
 Object.assign(game.campaign,{currentQuest:'Q017',activeEvent:'WE006',questStatus:{Q017:'Available'}});
 Object.assign(origin,{id:'L076',name:'Sewer Junction',terrain:'Underground',traits:['Underground','Sewer','Difficult Terrain'],
  edges:{N:true,E:true,S:true,W:true},visited:true,firstVisitUsed:true,firstVisitTriggered:true});
 Object.assign(cistern,{id:'L077',name:'Flooded Cistern',terrain:'Underground',traits:['Underground','Water','Difficult Terrain'],
  edges:{N:true,E:true,W:true},visited:true,firstVisitUsed:true,firstVisitTriggered:true,
  enemies:mode==='occupied'?[{id:'E039',name:'Sewer Stalker',hp:5,maxHp:5,conditions:['Hidden']}]:[]});
 game.tiles['2,0']={...clone(cistern),id:'L078',name:'Smuggler Tunnel',traits:['Underground','Tunnel'],enemies:[]};
}

for(const mode of ['continue','occupied'])test(`H002-017 hosted Q017 Wall Runner preserves paid custody and ${mode==='continue'?'both Difficult Terrain hops':'enemy-denied Stealth'}`,
 {timeout:30000},async()=>{
 const actor='Lyra',cardId='H002-017',cardUid='exact-wall-runner',S=require('../public/status-rules-33627.js');
 const r=await room({wallRunner:mode}),file=path.join(r.dir,r.name+'.json'),read=async peer=>(await peer.canonical()).data.game;
 const view=g=>({x:g.lyra.x,actions:g.lyra.actions,hand:uids(g.lyraHand),discard:uids(g.lyraDiscard),stealth:S.has(g.lyra,'Stealth'),
  siteHp:g.tiles['1,0'].enemies[0]?.hp??null,choice:g.healingPassiveChoices33627?.[actor]?.[0]??null,
  terrain:['0,0','1,0'].map(k=>g.tiles[k].traits.includes('Difficult Terrain'))});
 const disk=()=>view(JSON.parse(fs.readFileSync(file,'utf8')).state.game);
 const play=(peer,id,extra={})=>peer.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{id,cardId,cardUid,tileKey:'1,0',...extra});
 let resumed;
 async function failedSave(call){
  fs.mkdirSync(file+'.tmp');try{assert.match((await call()).data.reason,/movement card could not be saved/)}
  finally{fs.rmdirSync(file+'.tmp')}
 }
 try{
  const before=view(await read(r.a));
  assert.deepEqual(before,{x:0,actions:3,hand:[cardUid,'opening-quick-strike'],discard:[],stealth:false,
   siteHp:mode==='occupied'?5:null,choice:null,terrain:[true,true]});
  assert.equal((await play(r.b,'foreign-wall-runner')).type,'MECHANICS_COMMAND_REJECTED');
  assert.match((await play(r.a,'foreign-wall-runner-copy',{cardUid:'not-held'})).data.reason,/actual Wall Runner/);
  assert.match((await play(r.a,'nonadjacent-wall-runner',{tileKey:'2,0'})).data.reason,/legal connected/);
  await failedSave(()=>play(r.a,'wall-runner-move'));
  assert.deepEqual(view(await read(r.b)),before);assert.deepEqual(disk(),before);
  const first=await play(r.a,'wall-runner-move');
  assert.equal(first.type,'MECHANICS_COMMAND_ACK',first.data.reason);
  assert.deepEqual([first.data.result.cardUid,first.data.result.cost],[cardUid,2]);
  assert.equal((await play(r.a,'wall-runner-move')).data.duplicate,true);
  const moved=view(await read(r.b)),q=moved.choice;
  assert.equal(q.type,'wallRunnerSecond1061');
  assert.deepEqual(moved,{...before,x:1,actions:1,hand:['opening-quick-strike'],discard:[cardUid],choice:q});
  assert.deepEqual(disk(),moved);
  const turn=await r.a.turn(),token=r.a.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.token;
  await new Promise(resolve=>{r.a.ws.once('close',resolve);r.a.close()});
  resumed=await client(r.p,r.name,actor);
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321:token}),message=>message.type==='ROOM_STATE');
  assert.deepEqual(view(await read(resumed)),moved);
  const afterRejoin=await resumed.turn();
  assert.deepEqual([afterRejoin.turnHero,afterRejoin.activationSeq,afterRejoin.pendingByHero[actor]],[actor,turn.activationSeq,true]);
  const next=(who,id,tileKey)=>who.rpc('MECHANICS_COMMAND','RESOLVE_HEAL_PASSIVE',{id,choiceId:q.id,tileKey});
  assert.equal((await next(r.b,'foreign-wall-runner-step','2,0')).type,'MECHANICS_COMMAND_REJECTED');
  let end;
  if(mode==='occupied'){
   assert.match((await next(resumed,'leave-engagement','2,0')).data.reason,/legal connected/);
   const stop=await next(resumed,'finish-wall-runner',null);
   assert.equal(stop.type,'MECHANICS_COMMAND_ACK',stop.data.reason);
   assert.equal(stop.data.result.stealth,false);
   end={...moved,choice:null};
  }else{
   await failedSave(()=>next(resumed,'wall-runner-second','2,0'));
   assert.deepEqual(view(await read(r.b)),moved);assert.deepEqual(disk(),moved);
   const second=await next(resumed,'wall-runner-second','2,0');
   assert.equal(second.type,'MECHANICS_COMMAND_ACK',second.data.reason);
   assert.equal(second.data.result.cost,0);
   assert.equal((await next(resumed,'wall-runner-second','2,0')).data.duplicate,true);
   const waiting={...moved,x:2,choice:{...q,tileKey:'2,0',completeAfterEntry:true}};
   assert.deepEqual(view(await read(r.b)),waiting);assert.deepEqual(disk(),waiting);
   assert.match((await next(resumed,'third-wall-runner-move','1,0')).data.reason,/legal connected/);
   await failedSave(()=>next(resumed,'finish-wall-runner',null));
   assert.deepEqual(view(await read(r.b)),waiting);assert.deepEqual(disk(),waiting);
   const finish=await next(resumed,'finish-wall-runner',null);
   assert.equal(finish.type,'MECHANICS_COMMAND_ACK',finish.data.reason);
   assert.equal(finish.data.result.stealth,true);
   end={...waiting,choice:null,stealth:true};
  }
  assert.equal((await next(resumed,'finish-wall-runner',null)).data.duplicate,true);
  assert.deepEqual(view(await read(r.b)),end);assert.deepEqual(view(await read(resumed)),end);assert.deepEqual(disk(),end);
  console.log(JSON.stringify({cardId,cardUid,mode,before,moved,end,activation:turn.activationSeq}));
 }finally{resumed?.close();await r.close()}
});
