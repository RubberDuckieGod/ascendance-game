const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../public/healing-summons-rules-33627.js');
test('Eagle Eye allows the unchanged or permuted top at short Exploration deck sizes',()=>{
 for(const size of [0,1,2,4]){
  const g=game();g.partyHeroes=['Rowan'];g.activeHero='Rowan';
  g.heroRuntimeStates.Rowan={x:0,y:0,hp:6,actions:3,hand:[{id:'H005-012',uid:'eagle',speed:'Action'}]};
  const cards=Array.from({length:size},(_,index)=>({id:`L00${index+4}`,name:`Location ${index+1}`}));
  g.pool=cards.slice();g.searchDeck=[{id:'SD001'}];
  assert.deepEqual(R.startEagleEye1061(g,'Rowan','eagle'),{awaitingOrder:size>0});
  if(size>0){
   const limit=Math.min(size,3),offer=R.currentEagleEye1061(g)[R.eagleEyePrivateKey1061];
   const order=Array.from({length:limit},(_,index)=>limit-index-1);
   assert.match(R.orderEagleEye1061(g,'Rowan',{token:offer.token,order:[4,5,6]}).error,/complete new order/);
   assert.deepEqual(g.pool,cards);
   assert.deepEqual(R.orderEagleEye1061(g,'Rowan',{token:offer.token,order}),{ordered:true});
   assert.deepEqual(g.pool,[...cards.slice(0,limit).reverse(),...cards.slice(limit)]);
  }
  assert.deepEqual(g.searchDeck,[{id:'SD001'}]);
  assert.equal(R.currentEagleEye1061(g),null);
 }
});

test('Eagle Eye finishes Exploration before elective same-window follow-ups and preserves Encore’s next-turn expiry',()=>{
 const S=require('../public/status-rules-33627.js');
 const g=game();
 g.partyHeroes=['Rowan','Cassian'];g.activeHero='Rowan';g.levels={...g.levels,Cassian:7};
 g.heroRuntimeStates.Rowan={x:0,y:0,hp:6,actions:3,conditions:['Inspired'],hand:[{id:'H005-012',uid:'eagle',speed:'Action'}]};
 g.heroRuntimeStates.Cassian={x:0,y:0,hp:6,actions:2,conditions:[],hand:[],deck:[{id:'H008-001',uid:'maestro'}],
  statusActivation33627:{start:'earlier-cassian'}};
 g.pool=['L004','L005','L006','L007'].map(id=>({id,name:id}));
 g.searchDeck=[{id:'SD001'}];
 assert.deepEqual(R.startEagleEye1061(g,'Rowan','eagle'),{awaitingOrder:true});
 assert.deepEqual(R.eagleEyeBenefits1061(g),[]);
 assert.match(R.answerEagleEyeMaestro1061(g,'Cassian',{token:'eagle',accept:true}).error,/current Eagle Eye follow-up/);
 assert.deepEqual(R.orderEagleEye1061(g,'Rowan',{token:'eagle',order:[2,0,1]}),{ordered:true,awaitingMaestro:true});
 assert.deepEqual(g.pool.map(card=>card.id),['L006','L004','L005','L007']);
 assert.deepEqual(g.searchDeck,[{id:'SD001'}]);
 assert.deepEqual(R.eagleEyeBenefits1061(g),[{id:'maestro'},{id:'encore',recipients:['Cassian']}]);
 assert.deepEqual(R.answerEagleEyeMaestro1061(g,'Cassian',{token:'eagle',accept:false}),{declined:true,awaitingMaestro:true});
 assert.equal(g.eagleEyeMaestroUsed1061,undefined);
 assert.deepEqual(R.answerEagleEyeMaestro1061(g,'Cassian',{token:'eagle',accept:true,benefit:'encore',recipient:'Cassian'}),
  {recipient:'Cassian',inspired:true});
 assert.equal(R.currentEagleEye1061(g),null);
 const unit=R.body(g,'Cassian');
 assert.equal(unit.hand.length,0);
 assert.equal(unit.actions,2);
 assert.deepEqual(S.expire(unit,'end',{token:'earlier-cassian'}),[]);
 assert.equal(S.has(unit,'Inspired'),true);
 assert.deepEqual(S.expire(unit,'start',{token:'next-cassian'}),[]);
 assert.deepEqual(S.expire(unit,'end',{token:'next-cassian'}),[{status:'Inspired',kind:'remove'}]);
 const stale=structuredClone(g);delete stale.eagleEyeEncoreUsed1061;
 R.preserveEagleEye1061(g,stale);
 assert.equal(stale.eagleEyeEncoreUsed1061,g.round);
 stale.round++;
 R.preserveEagleEye1061(g,stale);
 assert.equal(stale.eagleEyeEncoreUsed1061,undefined);
});

test('Animal Speech uses the short normal Exploration Deck and can keep its original order or discard one physical Location',()=>{
 for(const [size,discardIndex] of [[0,null],[1,0],[2,null],[4,0],[4,1]]){
  const g=game(),card={id:'H007-011',uid:'animal-one',cost:1,speed:'Action'};
  g.partyHeroes=['Thorne'];g.activeHero='Thorne';
  g.heroRuntimeStates.Thorne={x:0,y:0,hp:8,actions:1,hand:[card],discard:[]};
  const cards=Array.from({length:size},(_,index)=>({id:`L00${index+4}`,name:`Location ${index+1}`}));
  g.pool=cards.slice();g.searchDeck=[{id:'SD001'}];
  assert.match(R.startAnimalSpeech1061({...g,scriptedExplorationDeck:true},'Thorne',card.uid).error,/unscripted/);
  assert.deepEqual(R.startAnimalSpeech1061(g,'Thorne',card.uid),{awaitingChoice:size>0});
  if(size){
   g.heroRuntimeStates.Thorne.hand=[];
   const offer=R.currentAnimalSpeech1061(g)[R.animalSpeechPrivate1061];
   assert.deepEqual(offer.options.map(row=>row.id),cards.slice(0,2).map(row=>row.id));
   assert.match(R.answerAnimalSpeech1061(g,'Thorne',{token:offer.token,discardIndex:2}).error,/discard one/);
   assert.deepEqual(g.pool,cards);
   assert.deepEqual(R.answerAnimalSpeech1061(g,'Thorne',{token:offer.token,discardIndex}),{discarded:discardIndex!==null});
  }
  assert.deepEqual(g.pool,cards.filter((_,index)=>index!==discardIndex));
  assert.deepEqual(g.explorationDiscard3304||[],discardIndex===null?[]:[cards[discardIndex]]);
  assert.deepEqual(g.searchDeck,[{id:'SD001'}]);
  assert.equal(R.currentAnimalSpeech1061(g),null);
 }
});

function game(){return {round:1,phase:'Hero Phase',partyHeroes:['Elara','Aldric'],hero:{x:0,y:0},hp:5,conditions:[],equipped:{},campaign:{currentQuest:'Q003'},heroRuntimeStates:{Elara:{x:0,y:0,hp:5,maxHp:10,actions:3,conditions:[],hand:[{id:'H003-016',name:'Shepherd the Faithful',uid:'shepherd',cost:1}],discard:[]}},tiles:{'0,0':{name:'Origin',edges:{E:true},enemies:[]},'1,0':{name:'Destination',edges:{W:true},enemies:[]}}}}

test('H001-016 Shield Escort moves only the chosen living ally, pays its physical card and keeps the exact Armor recipient',()=>{
 const W=require('../public/enemy-world-v1074.js'),S=W.S;
 const g=game(),card={id:'H001-016',name:'Shield Escort',uid:'escort-physical',speed:'Action',cost:1};
 Object.assign(g,{activeHero:'Aldric',actions:2,heroHand:[card],heroDiscard:[],partyHeroes:['Aldric','Lyra','Rowan','Elara'],
  lyra:{x:0,y:0,hp:8,maxHp:8,actions:2}});
 g.heroRuntimeStates.Rowan={x:0,y:0,hp:9,maxHp:9,actions:2};
 Object.assign(g.heroRuntimeStates.Elara,{x:1,y:0});
 Object.assign(g.tiles['0,0'],{id:'L000',name:'Stonebrook',revealed:true});
 Object.assign(g.tiles['1,0'],{id:'L001',name:'Forest Path',revealed:true,enc:true});
 g.tiles['-1,0']={id:'L003',name:'Woodland Clearing',revealed:true,edges:{E:1},enemies:[]};
 g.tiles['0,0'].edges.W={open:true,blocked:true};
 const args={cardId:card.id,cardUid:card.uid,allyHero:'Rowan',tileKey:'1,0'};
 const opts=R.shieldEscortOptions1061(g,'Aldric',args);
 assert.deepEqual(opts.options.map(row=>[row.ally,row.destinations.map(tile=>tile.key)]),[['Lyra',['1,0']],['Rowan',['1,0']]]);
 assert.match(R.preview(g,'Aldric',{...args,cardUid:'wrong'}).error,/actual Shield Escort card/);
 assert.match(R.preview(g,'Aldric',{...args,allyHero:'Elara'}).error,/living allied Hero/);
 assert.match(R.preview(g,'Aldric',{...args,tileKey:'-1,0'}).error,/legal connected destination/);
 g.heroRuntimeStates.Rowan.conditions=['Rooted'];
 assert.match(R.preview(g,'Aldric',args).error,/legal connected destination/);
 g.heroRuntimeStates.Rowan.conditions=[];
 const armor=(state,hero)=>W.context(state,null).heroes.find(row=>row.id===hero).armor;
 const beforeArmor=armor(g,'Rowan'),res=R.playCard(g,'Aldric',args,{commandId:'named-escort'});
 assert.equal(res.cost,1);assert.equal(g.actions,1);
 assert.deepEqual(res.moved,['Aldric','Rowan']);
 assert.deepEqual(res.entryReceipt,{id:'named-escort',actor:'Aldric',tileKey:'1,0',round:1,firstVisit1063:true});
 assert.deepEqual(res.enemyEntries1074,[{hero:'Aldric',fromKey:'0,0',toKey:'1,0'},{hero:'Rowan',fromKey:'0,0',toKey:'1,0'}]);
 assert.equal(g.lyra.x,0);assert.equal(g.lyra.actions,2);
 assert.equal(g.heroRuntimeStates.Rowan.actions,2);
 assert.deepEqual(g.heroHand,[]);assert.deepEqual(g.heroDiscard,[card]);
 assert.match(R.playCard(g,'Aldric',args).error,/unresolved action/);
 const saved=structuredClone(g);
 assert.equal(armor(saved,'Rowan'),beforeArmor+1);
 assert.equal(S.shieldEscortArmor1061(saved,'Elara'),0);
 assert.equal(S.shieldEscortArmor1061(saved,'Aldric'),0);
 assert.equal(S.shieldEscortArmor1061(saved,'Lyra'),0);
 saved.heroRuntimeStates.Rowan.x=0;
 assert.equal(armor(saved,'Rowan'),beforeArmor);
 const forged={...saved,shieldEscortHero:'Elara'};
 S.preserveShieldEscort1061(g,forged);
 assert.equal(forged.shieldEscortHero,'Rowan');
 assert.equal(S.shieldEscortArmor1061(forged,'Elara'),0);
});

test('H001-016 Shield Escort requires each Hero to afford printed Difficult Terrain departure before paying',()=>{
 const g=game(),card={id:'H001-016',name:'Shield Escort',uid:'escort-terrain',speed:'Action',cost:1};
 g.activeHero='Aldric';g.actions=2;g.heroHand=[card];g.tiles['0,0'].traits=['Difficult Terrain'];
 g.heroRuntimeStates.Elara.actions=0;
 const args={cardId:card.id,cardUid:card.uid,allyHero:'Elara',tileKey:'1,0'};
 assert.match(R.playCard(g,'Aldric',args).error,/legal connected destination/);
 assert.equal(g.actions,2);assert.deepEqual(g.heroHand,[card]);assert.equal(g.hero.x,0);
 g.heroRuntimeStates.Elara.actions=1;
 assert.equal(R.playCard(g,'Aldric',args).cost,2);
 assert.equal(g.actions,0);assert.equal(g.heroRuntimeStates.Elara.actions,0);
});

test('H001-016 Shield Escort clears the one printed shared Cave-In Rubble payment before the paired entry',()=>{
 const g=game(),card={id:'H001-016',name:'Shield Escort',uid:'escort-rubble',speed:'Action',cost:1};
 g.activeHero='Aldric';g.actions=1;g.heroHand=[card];g.heroRuntimeStates.Elara.actions=0;
 const origin=g.tiles['0,0'];
 Object.assign(origin,{id:'L018',traits:['Difficult Terrain'],rubbleSearch:true,rubble1058:true,rubbleIntroducedDifficultTerrain1058:true});
 const args={cardId:card.id,cardUid:card.uid,allyHero:'Elara',tileKey:'1,0'};
 assert.match(R.playCard(g,'Aldric',args).error,/legal connected destination/);
 assert.equal(origin.rubbleSearch,true);assert.deepEqual(g.heroHand,[card]);
 g.actions=2;
 const result=R.playCard(g,'Aldric',args);
 assert.equal(result.cost,2);assert.deepEqual(result.moved,['Aldric','Elara']);
 assert.equal(g.actions,0);assert.equal(g.heroRuntimeStates.Elara.actions,0);
 assert.equal(origin.rubbleSearch,undefined);assert.equal(origin.rubble1058,undefined);assert.deepEqual(origin.traits,[]);
});

test('EQ110 Ascendant Will follows an exact committed two-Action card, one use per Round, and the three-Action ceiling',()=>{
 const S=require('../public/status-rules-33627.js'),hero='Mira';
 const engineer={id:'H010-019',uid:'engineer-physical',cost:2,speed:'Action'};
 const turret={id:'H010-009',uid:'turret-physical',cost:2,speed:'Action'};
 const grand={id:'H010-020',uid:'grand-physical',cost:3,speed:'Action'};
 const fixture=(actions=3,discount=0)=>{
  const g=game();g.partyHeroes=[hero];g.activeHero=hero;g.equipped[hero]={Accessory:['EQ110']};
  g.heroRuntimeStates[hero]={x:0,y:0,hp:8,actions,conditions:[],hand:[engineer,turret,grand],discard:[],nextCardDiscount:discount};
  return g;
 };
 const play=(g,card,args={})=>R.playCard(g,hero,{cardId:card.id,cardUid:card.uid,...args});
 const g=fixture(),unit=S.body(g,hero),opening=structuredClone(g);
 assert.match(play(g,engineer,{cardUid:'forged-card'}).error,/card must be in/);
 assert.equal(S.ascendantWillSettle1061(g,S.ascendantWillPrepare1061(g,hero,engineer),2),null);
 assert.deepEqual(g,opening);
 const first=play(g,engineer);
 assert.equal(first.cost,2);
 assert.deepEqual(first.ascendantWill,{cardUid:engineer.uid,gained:1});
 assert.equal(unit.actions,2);
 assert.deepEqual(unit.discard,[engineer]);
 const restored=JSON.parse(JSON.stringify(g));
 assert.equal(play(restored,turret).ascendantWill,undefined);
 assert.equal(S.body(restored,hero).actions,0);
 assert.deepEqual(S.body(restored,hero).discard.map(row=>row.uid),[engineer.uid,turret.uid]);
 g.round++;unit.actions=3;
 assert.deepEqual(play(g,turret).ascendantWill,{cardUid:turret.uid,gained:1});
 const three=fixture();assert.equal(play(three,grand).ascendantWill,undefined);assert.equal(S.body(three,hero).actions,0);
 for(const [actions,discount,expected] of [[5,0,3],[6,0,4],[3,2,3],[3,1,2]]){
  const game=fixture(actions,discount);
  assert.equal(play(game,engineer).ascendantWill,undefined);
  assert.equal(S.body(game,hero).actions,expected);
  assert.equal(game.ascendantWill1061,undefined);
 }
 const old=fixture();S.body(old,hero).equipmentLoot33612={'eq110:round':1};
 assert.equal(play(old,engineer).ascendantWill,undefined);
 const legacyRound=structuredClone(old);delete S.body(legacyRound,hero).equipmentLoot33612;
 S.preserveAscendantWill1061(old,legacyRound);
 assert.deepEqual(legacyRound.ascendantWill1061.used[hero],{legacy:true});
});

test('Meditate uses printed recovery and exactly one eligible harmful Status even at maximum Health',()=>{
 const S=require('../public/status-rules-33627.js');
 for(const [conditions,condition,missingHealth,want] of [
  [['Rooted','Hexed','Guarded'],'Hexed',4,2],
  [['Rooted','Guarded'],'Rooted',0,0],
  [['Guarded'],null,1,1],
  [['Cursed','Rooted'],null,2,2],
  [['Diseased'],null,2,1],
 ]){
  const g=game(),hero='Kael';
  g.activeHero=hero;g.partyHeroes.push(hero);
  const card={id:'H009-012',uid:'kael-med',cost:1,speed:'Action'};
  const kael=g.heroRuntimeStates.Kael={x:0,y:0,hp:8,maxHp:8,actions:1,conditions:[...conditions],hand:[card],discard:[]};
  kael.hp=S.maxHp(g,hero)-missingHealth;
  const before=structuredClone(g);
  const play={cardId:card.id,cardUid:card.uid,...(condition?{condition}:{})};
  assert.match(R.playCard(g,hero,{...play,condition:'Guarded'}).error,/current harmful Status/);
  assert.deepEqual(g,before);
  const result=R.playCard(g,hero,play);
  assert.deepEqual([result.healed,result.removed,result.cost,result.cardUid],[want,condition,1,card.uid]);
  assert.equal(kael.hp,before.heroRuntimeStates.Kael.hp+want);
  assert.deepEqual(kael.conditions,conditions.filter(name=>name!==condition));
  assert.deepEqual(kael.hand,[]);
  assert.deepEqual(kael.discard,[card]);
  assert.equal(kael.actions,0);
  assert.equal(g.hp,before.hp);
 }
});

test('Rowan Camouflage spends one held copy and expires at his next activation, including one in the same Round',()=>{
 const S=require('../public/status-rules-33627.js'),g=game(),hero='Rowan';
 const card={id:'H005-010',uid:'camouflage-first',cost:1,speed:'Action'};
 const other={...card,uid:'camouflage-second'};
 const actor=g.heroRuntimeStates[hero]={x:0,y:0,hp:8,maxHp:8,actions:3,conditions:[],hand:[card,other],discard:[]};
 g.partyHeroes.push(hero);g.activeHero=hero;
 const first=S.activationToken(g,hero);
 S.heroStart(g,hero,{token:first});
 const before=structuredClone(g);
 assert.match(R.playCard(g,'Elara',{cardId:card.id,cardUid:card.uid}).error,/owner/);
 assert.match(R.playCard(g,hero,{cardId:card.id,cardUid:'wrong-copy'}).error,/actual Camouflage/);
 assert.deepEqual(g,before);
 const result=R.playCard(g,hero,{cardId:card.id,cardUid:card.uid});
 assert.deepEqual({uid:result.cardUid,cost:result.cost,hidden:result.hidden},{uid:card.uid,cost:1,hidden:true});
 assert.deepEqual(actor.hand,[other]);assert.deepEqual(actor.discard,[card]);assert.equal(actor.actions,2);
 assert.equal(S.canEnemyTarget(g,hero),false);
 const restored=structuredClone(g);
 S.heroEnd(restored,hero,{token:first});
 S.expireRound(restored,restored.round);
 S.heroStart(restored,'Aldric',{token:'aldric-separate-turn'});
 assert.equal(S.canEnemyTarget(restored,hero),false);
 S.heroStart(restored,hero,{token:'rowan-new-activation-same-round'});
 assert.equal(S.canEnemyTarget(restored,hero),true);
 const attack=structuredClone(g),attacker=S.body(attack,hero);
 S.attackEffects(attacker,{round:attack.round,token:first});
 assert.equal(S.canEnemyTarget(attack,hero),true);
 assert.equal(attacker.statusDurations33628.Hidden,undefined);
});

function holyInsightFixture(){
 const g=game(),actor=R.body(g,'Elara');
 g.activeHero='Elara';g.campaign.instanceId32537='HOLY-INSIGHT';
 actor.hand=[{id:'H003-018',uid:'H003-018-0',cost:1,speed:'Action',category:'Utility'}];
 actor.deck=[{id:'H003-001',uid:'holy-draw'},{id:'H003-003',uid:'holy-next'}];
 const local=g.tiles['0,0'],away=g.tiles['1,0'];local.id='L001';away.id='L003';
 local.tokens=[{id:'plain-hidden',faceDown:true},{id:'already-up',faceDown:false}];
 local.searchTokens=[{id:'search-hidden',faceDown:true}];local.faceDownTokens=[{id:'stored-hidden',faceDown:true}];
 away.tokens=[{id:'outside',faceDown:true}];
 return g;
}

test('Holy Insight reveals every local face-down token, preserves already revealed and nearby tokens, and pays its sole copy',()=>{
 const g=holyInsightFixture(),actor=R.body(g,'Elara');
 const args={cardId:'H003-018',cardUid:'H003-018-0',...R.holyInsightContext1061(g,'Elara'),insightChoice:'reveal'};
 const before=structuredClone(g);
 for(const invalid of [{tileKey:'1,0'},{insightScope:'stale'},{insightChoice:'both'},{cardUid:'unheld'}]){
  assert.ok(R.playCard(g,'Elara',{...args,...invalid}).error);assert.deepEqual(g,before);
 }
 const played=R.playCard(g,'Elara',args);
 assert.deepEqual(played.holyInsight,{choice:'reveal',revealed:3});assert.equal(played.drawn,0);
 assert.equal(g.objectiveInsight,undefined);assert.equal(actor.actions,2);
 assert.deepEqual(actor.discard.map(card=>card.uid),['H003-018-0']);assert.deepEqual(actor.hand,[]);
 const tile=g.tiles['0,0'];assert.deepEqual([...tile.tokens,...tile.searchTokens,...tile.faceDownTokens].map(token=>token.faceDown),[false,false,false,false]);
 assert.equal(g.tiles['1,0'].tokens[0].faceDown,true);
 const replay=structuredClone(before);
 R.preserveHolyInsight1061(g,replay);
 assert.equal(replay.tiles['0,0'].tokens[0].faceDown,false);assert.equal(replay.tiles['1,0'].tokens[0].faceDown,true);
});

test('Holy Insight credits two Insight to the current Quest and draws a single card on Consecrated ground',()=>{
 const P=require('../public/party-resources-v1058.js'),g=holyInsightFixture(),actor=R.body(g,'Elara');
 g.objectiveInsight=3;g.partyEvidence1058=1;
 g.campaign.genericQuest={id:'Q003',counters:{beacons:0}};
 assert.equal(R.createConsecratedGround(g,'Elara','0,0','H003-004'),true);
 const play=()=>R.playCard(g,'Elara',{cardId:'H003-018',cardUid:'H003-018-0',...R.holyInsightContext1061(g,'Elara'),insightChoice:'insight'});
 const result=play();
 assert.deepEqual(result.holyInsight,{choice:'insight',insight:2,total:5});
 assert.equal(result.drawn,1);assert.equal(g.holyInsight1061.insight,2);assert.equal(g.objectiveInsight,5);
 assert.equal(P.balances(g).evidence,1);assert.equal(g.campaign.genericQuest.counters.beacons,0);
 assert.equal(g.tiles['0,0'].tokens[0].faceDown,true);
 assert.deepEqual(actor.hand.map(card=>card.uid),['holy-draw']);assert.deepEqual(actor.deck.map(card=>card.uid),['holy-next']);
 const persisted=structuredClone(g),newAttempt={...persisted,campaign:{...persisted.campaign,currentQuest:'Q004'}};
 R.preserveHolyInsight1061(persisted,newAttempt);
 assert.equal(newAttempt.holyInsight1061,undefined);assert.equal(newAttempt.objectiveInsight,undefined);
 assert.ok(play().error);assert.equal(g.objectiveInsight,5);
});

test('Rite of Purification pays one card for exact local effects and shares the canonical legacy Insight balance',()=>{
 const g=holyInsightFixture(),actor=R.body(g,'Elara'),tile=g.tiles['0,0'];
 actor.hand.push({id:'H003-019',uid:'exact-rite',cost:1,speed:'Action',category:'Utility'});
 g.objectiveInsight=3;g.campaign.activeEvent='WE014';
 Object.assign(tile,{blightPatches33624:2,traps:2,miraTrap:1,vineTerrain32526:{owner:'Thorne'},
  locationEffect:{name:'Shelter',negative:false}});
 g.tiles['1,0'].traps=1;
 const setup=R.purificationOptions1061(g,'Elara');
 assert.deepEqual(setup.options.map(row=>row.id),['blight','traps','miraTrap','insight']);
 const base={cardId:'H003-019',cardUid:'exact-rite',tileKey:setup.tileKey,insightScope:setup.insightScope};
 const unaltered=structuredClone(g);
 for(const input of [{purificationChoices:[{id:'blight'},{id:'insight'}]},{tileKey:'1,0',purificationChoices:[{id:'traps'}]},
  {purificationChoices:[{id:'vineTerrain32526'}]},{insightScope:'stale',purificationChoices:[{id:'insight'}]}]){
  assert.ok(R.playCard(g,'Elara',{...base,...input}).error);assert.deepEqual(g,unaltered);
 }
 R.createConsecratedGround(g,'Elara','0,0','H003-004');
 for(const purificationChoices of [[{id:'insight'},{id:'insight'}],[{id:'traps'},{id:'miraTrap'}]])
  assert.match(R.playCard(g,'Elara',{...base,purificationChoices}).error,/most once/);
 const committed=R.playCard(g,'Elara',{...base,purificationChoices:[{id:'traps'},{id:'insight'}]});
 assert.deepEqual(committed.purification,[{id:'traps',category:'hazard'},{id:'insight',category:'insight',insight:2,total:5}]);
 assert.deepEqual([tile.traps,tile.miraTrap,tile.blightPatches33624,g.tiles['1,0'].traps],[1,1,2,1]);
 assert.equal(tile.locationEffect.name,'Shelter');assert.equal(tile.vineTerrain32526.owner,'Thorne');
 assert.equal(actor.actions,2);assert.deepEqual(actor.discard.map(card=>card.uid),['exact-rite']);
 const holy=R.playCard(g,'Elara',{cardId:'H003-018',cardUid:'H003-018-0',...R.holyInsightContext1061(g,'Elara'),insightChoice:'insight'});
 assert.equal(holy.holyInsight.total,7);assert.equal(g.objectiveInsight,7);
 const mutated=structuredClone(g);mutated.objectiveInsight=800;mutated.objectiveInsight1061.balance=900;
 R.preserveHolyInsight1061(g,mutated);
 assert.equal(mutated.objectiveInsight,7);assert.equal(mutated.objectiveInsight1061.balance,7);
 const legacy=structuredClone(unaltered),draft=structuredClone(unaltered);draft.objectiveInsight=500;
 R.preserveHolyInsight1061(legacy,draft);
 assert.equal(draft.objectiveInsight,3);assert.equal(draft.objectiveInsight1061.balance,3);
 const next=structuredClone(g);next.campaign.currentQuest='Q004';
 R.preserveHolyInsight1061(g,next);
 assert.equal(next.objectiveInsight,undefined);assert.equal(next.objectiveInsight1061,undefined);
});

test('Rite of Purification removes one Blight Patch and the last exact local Fracture with its printed reward',()=>{
 const P=require('../public/party-resources-v1058.js'),g=holyInsightFixture(),actor=R.body(g,'Elara'),tile=g.tiles['0,0'];
 actor.hand=[{id:'H003-019',uid:'exact-rite',cost:1,speed:'Action'}];
 g.campaign.activeEvent='WE014';g.gold=25;
 Object.assign(tile,{blightPatches33624:2,traps:2});
 R.createConsecratedGround(g,'Elara','0,0','H003-004');
 const scope=P.scope(g),hazard={scope,receipt:'fractures',source:'EN052',tokens:[{id:'local-fracture',tileKey:'0,0',kind:'fracture'}]};
 g.encounterHazards1070={fractures:hazard,cave:{scope,receipt:'cave',source:'EN046',tokens:[{id:'other-cave',tileKey:'0,0',kind:'cave-in'}]}};
 const options=R.purificationOptions1061(g,'Elara');
 assert.deepEqual(options.options.find(option=>option.id==='encounter:local-fracture').rewards,[{id:'gold',label:'Gain 20 Gold'}]);
 const command={cardId:'H003-019',cardUid:'exact-rite',tileKey:options.tileKey,insightScope:options.insightScope};
 assert.ok(R.playCard(g,'Elara',{...command,purificationChoices:[{id:'encounter:local-fracture'}]}).error);
 const result=R.playCard(g,'Elara',{...command,purificationChoices:[{id:'blight'},{id:'encounter:local-fracture',reward:'gold'}]});
 assert.equal(result.cost,1);assert.equal(actor.actions,2);assert.equal(g.gold,45);
 assert.equal(tile.blightPatches33624,1);assert.equal(tile.traps,2);
 assert.deepEqual(hazard.tokens,[]);assert.equal(hazard.cleared,true);
 assert.deepEqual(g.encounterHazards1070.cave.tokens.map(token=>token.id),['other-cave']);
});

test('Rite of Purification removes one actual local Fire Bomb or Set Snare piece and leaves Burning on Elara',()=>{
 const W=require('../public/enemy-world-v1074.js'),g=holyInsightFixture(),actor=R.body(g,'Elara'),tile=g.tiles['0,0'];
 actor.hand=[{id:'H003-019',uid:'exact-rite',cost:1,speed:'Action'}];actor.conditions=['Burning'];
 const firestarter={id:'E014',name:'Goblin Firestarter',hp:6,maxHp:6,enemyUid1074:'firestarter'};
 const trapper={id:'E012',name:'Goblin Trapper',hp:6,maxHp:6,enemyUid1074:'trapper'};
 tile.enemies=[firestarter,trapper];tile.traps=1;
 const target=W.normalHero(g,'Elara');
 for(const key of ['0,0','1,0']){
  const bomb=W.run(g,firestarter,'actionPlan',[target],{choices:{FireBomb:key}});
  assert.equal(bomb.replaceBasic,true);
  assert.ok(bomb.effects.some(effect=>effect.ability==='E014.FireBomb'&&effect.key===key));
 }
 W.run(g,trapper,'actionPlan',[target],{choices:{SetSnare:'0,0'}});
 const [fire,otherFire,snare]=g.enemyRules1074.pieces;
 assert.equal(snare.ability,'E012.SetSnare');
 const site=R.purificationOptions1061(g,'Elara');
 assert.deepEqual(site.options.filter(row=>row.pieceId).map(({id,label,category})=>[id,label,category]),
  [[`enemy:${fire.id}`,'Remove Fire Token','hazard'],[`enemy:${snare.id}`,'Remove Goblin Snare','hazard']]);
 const command={cardId:'H003-019',cardUid:'exact-rite',tileKey:site.tileKey,insightScope:site.insightScope};
 const baseline=structuredClone(g);
 assert.ok(R.playCard(g,'Elara',{...command,purificationChoices:[{id:`enemy:${otherFire.id}`}]}).error);
 assert.deepEqual(g,baseline);
 const stale=structuredClone(g);stale.enemyRules1074.scope='previous-attempt';
 assert.equal(R.purificationOptions1061(stale,'Elara').options.some(row=>row.pieceId),false);
 for(const piece of [fire,snare]){
  const trial=structuredClone(g);
  const outcome=R.playCard(trial,'Elara',{...command,purificationChoices:[{id:`enemy:${piece.id}`}]});
  assert.deepEqual(outcome.purification,[{id:`enemy:${piece.id}`,category:'hazard'}]);
  assert.equal(outcome.enemyChanged1074,true);
  assert.equal(R.body(trial,'Elara').actions,2);
  assert.deepEqual(R.body(trial,'Elara').discard.map(card=>card.uid),['exact-rite']);
  assert.deepEqual(R.body(trial,'Elara').conditions,['Burning']);
  assert.equal(trial.tiles['0,0'].traps,1);
  assert.deepEqual(trial.enemyRules1074.pieces.map(row=>row.id),[fire,otherFire,snare].filter(row=>row.id!==piece.id).map(row=>row.id));
 }
});

test('Distracting Tune spends the held copy for one visible local Enemy and Weakened lasts through its next activation',()=>{
 const S=require('../public/status-rules-33627.js'),g=game();
 const enemy=(uid,conditions=[],hp=7)=>({name:'Goblin Scout',id:'E001',enemyUid1074:uid,hp,maxHp:7,conditions});
 const chosen=enemy('local-chosen'),other=enemy('local-other'),hidden=enemy('local-hidden',['Hidden']),dead=enemy('local-dead',[],0),away=enemy('adjacent');
 const cassian={x:0,y:0,hp:5,maxHp:9,actions:3,conditions:[],discard:[],hand:[0,1].map(i=>({id:'H008-010',uid:`H008-010-${i}`,speed:'Action',cost:1}))};
 Object.assign(g,{partyHeroes:['Cassian','Aldric'],activeHero:'Cassian',levels:{Cassian:1}});
 g.heroRuntimeStates.Cassian=cassian;g.tiles['0,0'].enemies=[chosen,other,hidden,dead];g.tiles['1,0'].enemies=[away];
 assert.deepEqual(R.distractingTuneTargets1061(g).map(row=>row.uid),['local-chosen','local-other']);
 const args={cardId:'H008-010',cardUid:'H008-010-1',enemyId:chosen.enemyUid1074,verseHero:'Aldric'},untouched=structuredClone(g);
 for(const invalid of [{enemyId:away.enemyUid1074},{enemyId:hidden.enemyUid1074},{enemyId:dead.enemyUid1074},{cardUid:'unheld'},{verseHero:'Cassian'}]){
  assert.match(R.playCard(g,'Cassian',{...args,...invalid}).error,/Choose|must be in/);
  assert.deepEqual(g,untouched);
 }
 S.start(chosen,{round:1,token:'previous-activation'});S.end(chosen,{round:1,token:'previous-activation'});
 const played=R.playCard(g,'Cassian',args);
 assert.equal(played.cost,1);assert.equal(played.enemyId,chosen.enemyUid1074);assert.equal(played.weakened,true);
 assert.equal(cassian.actions,2);assert.deepEqual(cassian.hand.map(c=>c.uid),['H008-010-0']);
 assert.deepEqual(cassian.discard.map(c=>c.uid),['H008-010-1']);assert.equal(S.has(g,'Inspired'),true);
 assert.equal(S.has(chosen,'Weakened'),true);assert.equal(S.has(other,'Weakened'),false);assert.equal(S.has(away,'Weakened'),false);
 assert.deepEqual([chosen.hp,other.hp,away.hp],[7,7,7]);
 assert.equal(chosen.statusDurations33628.Weakened.sources[0].source,'H008-010');
 const resumed=structuredClone(chosen);
 g.round=2;S.start(resumed,{round:2,token:'next-activation'});
 assert.equal(S.has(resumed,'Weakened'),true);
 S.end(resumed,{round:2,token:'next-activation'});
 assert.equal(S.has(resumed,'Weakened'),false);
 assert.match(R.playCard(g,'Cassian',{...args,enemyId:other.enemyUid1074}).error,/must be in/);
});

test('H004-012 draws from the chosen Hero’s deck and restores only their exact pending discard',()=>{
 const g=game(),card={id:'H004-012',name:'Arcane Intellect',uid:'paid-intellect'};
 g.partyHeroes=['Vaelis','Aldric','Elara'];g.activeHero='Vaelis';
 g.heroRuntimeStates.Vaelis={x:0,y:0,hp:7,actions:3,hand:[card],deck:[],discard:[]};
 g.heroRuntimeStates.Elara.x=1;
 const held={id:'H001-001',name:'Shield Bash',uid:'old-copy'};
 const top={...held,uid:'top-copy'},some={...held,uid:'previous-discard'};
 g.heroHand=[held];g.heroDeck=[top];g.heroDiscard=[some];
 assert.deepEqual(R.arcaneIntellectTargets1061(g),['Vaelis','Aldric']);
 let invalid=structuredClone(g);
 assert.match(R.drawArcaneIntellect1061(g,'Elara',card.uid).error,/living Hero/);
 assert.deepEqual(g,invalid);
 assert.deepEqual(R.drawArcaneIntellect1061(g,'Aldric',card.uid),{cardsDrawn:2,awaitingDiscard:true});
 assert.deepEqual(g.heroHand,[held,top,some]);assert.deepEqual(g.heroDeck,[]);assert.deepEqual(g.heroDiscard,[]);
 assert.deepEqual(g.heroRuntimeStates.Vaelis.hand,[card]);
 const saved=JSON.parse(JSON.stringify(g)),offer=R.currentArcaneIntellect1061(saved),args={offerId:offer.id,discardUid:top.uid};
 assert.equal(R.hasPending(saved,'Vaelis'),true);
 invalid=structuredClone(saved);
 assert.match(R.discardArcaneIntellect1061(saved,'Vaelis',args).error,/chosen Hero/);
 assert.match(R.discardArcaneIntellect1061(saved,'Aldric',{...args,discardUid:'missing'}).error,/exact card/);
 assert.deepEqual(saved,invalid);
 assert.deepEqual(R.discardArcaneIntellect1061(saved,'Aldric',args),{discarded:top.uid});
 assert.deepEqual(saved.heroHand,[held,some]);assert.deepEqual(saved.heroDiscard,[top]);
 assert.equal(R.currentArcaneIntellect1061(saved),null);
 assert.match(R.discardArcaneIntellect1061(saved,'Aldric',args).error,/current/);
});

test('H004-012 preserves its resolving physical card through a self draw and waives the discard on Arcane ground',()=>{
 const g=game(),card={id:'H004-012',uid:'paid-intellect'},old={id:'H004-001',uid:'pending-draw'};
 g.partyHeroes=['Vaelis','Aldric'];g.activeHero='Vaelis';g.round=2;
 g.heroRuntimeStates.Vaelis={x:0,y:0,hp:7,actions:3,hand:[card],deck:[],discard:[old]};
 const arcane=structuredClone(g);arcane.tiles['0,0'].tempArcane33612UntilRound=arcane.round;arcane.heroDeck=[old,{...old,uid:'other'}];
 const expired=structuredClone(arcane),printed=structuredClone(arcane);
 Object.assign(expired.tiles['0,0'],{id:'L001',name:'Forest Path',traits:['Outdoor','Forest'],keywords:['Open Ground'],
  tempArcane33612UntilRound:expired.round-1,arcaneWard32527:{triggers:3}});
 Object.assign(printed.tiles['0,0'],{id:'L068',name:'Scholar’s Row',traits:['Urban','Academic','Arcane'],
  keywords:['Arcane','Investigation'],tempArcane33612UntilRound:printed.round-1,arcaneWard32527:{triggers:3}});
 assert.deepEqual(R.drawArcaneIntellect1061(expired,'Aldric',card.uid),{cardsDrawn:2,awaitingDiscard:true});
 assert.deepEqual(R.drawArcaneIntellect1061(printed,'Aldric',card.uid),{cardsDrawn:2,awaitingDiscard:true});
 assert.equal(R.currentArcaneIntellect1061(printed).recipient,'Aldric');
 assert.deepEqual(R.drawArcaneIntellect1061(arcane,'Aldric',card.uid),{cardsDrawn:2,waived:true});
 assert.deepEqual(arcane.heroHand,[old,{...old,uid:'other'}]);assert.deepEqual(arcane.heroDeck,[]);
 assert.equal(R.currentArcaneIntellect1061(arcane),null);
 assert.deepEqual(R.drawArcaneIntellect1061(g,'Vaelis',card.uid),{cardsDrawn:1,awaitingDiscard:true});
 const offer=R.currentArcaneIntellect1061(g);
 assert.deepEqual(R.arcaneIntellectChoices1061(g,offer),[old]);
 assert.match(R.discardArcaneIntellect1061(g,'Vaelis',{offerId:offer.id,discardUid:card.uid}).error,/exact card/);
 assert.deepEqual(R.discardArcaneIntellect1061(g,'Vaelis',{offerId:offer.id,discardUid:old.uid}),{discarded:old.uid});
 assert.deepEqual(g.heroRuntimeStates.Vaelis.hand,[card]);
});

test('Song of Rest and Rousing Verse preserve local healing, pending owner, physical cards, and next-turn Inspired',()=>{
 const S=require('../public/status-rules-33627.js');
 for(const rank of [1,2,3]){
  const g=game(),cards=['song-first','song-second'].map(uid=>({id:'H008-012',uid,cost:1,speed:'Action'}));
  const cassian={x:0,y:0,hp:5,maxHp:9,actions:3,conditions:[],hand:cards,discard:[]};
  Object.assign(g,{activeHero:'Cassian',partyHeroes:['Cassian','Aldric','Elara'],levels:{Cassian:rank},
   heroHand:[{id:'H001-001',uid:'held'}],heroDeck:['top','next','bottom'].map(uid=>({id:'H001-002',uid})),heroDiscard:[]});
  g.heroRuntimeStates.Cassian=cassian;g.heroRuntimeStates.Elara.x=1;
  const args={cardId:'H008-012',cardUid:'song-second'};
  const before=structuredClone(g);
  for(const verseHero of ['Elara','Cassian',null])assert.match(R.playCard(g,'Cassian',{...args,verseHero}).error,/another living Hero/);
  assert.deepEqual(g,before);
  const played=R.playCard(g,'Cassian',{...args,verseHero:'Aldric'});
  assert.deepEqual(played.healed,[{hero:'Cassian',amount:1},{hero:'Aldric',amount:1}]);
  assert.deepEqual([cassian.hp,g.hp,g.heroRuntimeStates.Elara.hp,cassian.actions],[6,6,5,2]);
  assert.equal(cassian.supportInnateRound,1);assert.deepEqual(cassian.discard.map(c=>c.uid),['song-second']);
  assert.equal(S.has(g,'Inspired'),true);assert.equal(S.has(cassian,'Inspired'),false);
  if(rank===1)assert.equal(R.currentRousingVerse1061(g),null);
  else{
   const offer=R.currentRousingVerse1061(g),accept={offerId:offer.id,accept:true};
   assert.equal(offer.recipient,'Aldric');assert.equal(offer.count,rank-1);
   assert.equal(R.hasPending(g,'Cassian'),true);assert.equal(R.hasPending(g,'Aldric'),false);
   const pending=structuredClone(g);
   assert.match(R.replyRousingVerse1061(g,'Cassian',accept).error,/affected Hero/);
   assert.deepEqual(g,pending);
   const incoming=structuredClone(g);
   R.preserveRousingVerse1061(null,incoming);assert.equal(R.currentRousingVerse1061(incoming),null);
   R.preserveRousingVerse1061(g,incoming);assert.deepEqual(R.currentRousingVerse1061(incoming),offer);
   assert.notEqual(R.currentRousingVerse1061(incoming),offer);
   if(rank===2){
    assert.deepEqual(R.replyRousingVerse1061(g,'Aldric',{...accept,accept:false}),{declined:true});
    assert.deepEqual(g.heroHand.map(c=>c.uid),['held']);
    assert.deepEqual(g.heroDeck.map(c=>c.uid),['top','next','bottom']);
   }else{
    assert.deepEqual(R.replyRousingVerse1061(g,'Aldric',accept),{cardsDrawn:2,awaitingDiscard:'Aldric'});
    assert.match(R.replyRousingVerse1061(g,'Aldric',{offerId:offer.id,discardUid:'unknown'}).error,/exact physical card/);
    assert.match(R.replyRousingVerse1061(g,'Aldric',accept).error,/exact physical card/);
    assert.deepEqual(R.replyRousingVerse1061(g,'Aldric',{offerId:offer.id,discardUid:'next'}),{discarded:'next'});
    assert.deepEqual(g.heroHand.map(c=>c.uid),['held','top']);assert.deepEqual(g.heroDiscard.map(c=>c.uid),['next']);
   }
   assert.equal(R.currentRousingVerse1061(g),null);
  }
  assert.deepEqual(R.rousingVerseTargets1061(g),[]);
  assert.equal(R.playCard(g,'Cassian',{...args,cardUid:'song-first'}).awaitingVerse,null);
  assert.deepEqual(cassian.discard.map(c=>c.uid),['song-second','song-first']);
  S.heroStart(g,'Aldric',{token:'aldric-next'});
  assert.equal(S.has(g,'Inspired'),true);
  S.heroEnd(g,'Aldric',{token:'aldric-next'});
  assert.equal(S.has(g,'Inspired'),false);
 }
});

function ashaSupportGame(){
 const g=game();
 g.activeHero='Asha';g.partyHeroes=['Asha','Aldric','Rowan','Elara'];
 g.asc329={totem:{'1,0':2}};
 Object.assign(g.heroRuntimeStates,{
  Asha:{hp:5,maxHp:9,x:0,y:0,actions:3,conditions:[],hand:[
   {id:'H016-011',uid:'blessing-first'},{id:'H016-011',uid:'blessing-second'},{id:'H016-017',uid:'pulse'},
  ],discard:[]},
  Rowan:{hp:4,maxHp:8,x:1,y:0,conditions:[]},
  Elara:{hp:0,maxHp:10,x:1,y:0,conditions:[]},
 });
 return g;
}

function wildGrowthCardFixture(){
 const g=game();g.partyHeroes=['Thorne','Aldric','Elara'];g.activeHero='Thorne';g.heroRuntimeStates.Elara.x=1;
 g.heroRuntimeStates.Thorne={x:0,y:0,hp:5,maxHp:10,actions:3,conditions:[],deck:[],discard:[],
  hand:[{id:'H007-010',uid:'growth-copy',name:'Wild Growth',cost:1,speed:'Action',category:'Support'}]};
 return g;
}
for(const target of ['Thorne','Aldric'])test(`H007-010 Wild Growth pays one card, heals only ${target} at next start, and expires at next end`,()=>{
 const g=wildGrowthCardFixture(),S=require('../public/status-rules-33627.js'),owner=g.heroRuntimeStates.Thorne;
 const body=S.body(g,target),other=S.body(g,target==='Thorne'?'Aldric':'Thorne'),initialHp=body.hp;
 S.heroStart(g,target,{token:'current'});
 const args={cardId:'H007-010',cardUid:'growth-copy',targetHero:target},result=R.playCard(g,'Thorne',args);
 assert.equal(result.regenerating,true);assert.equal(body.hp,initialHp);assert.equal(owner.actions,2);
 assert.deepEqual(owner.hand,[]);assert.deepEqual(owner.discard.map(card=>card.uid),['growth-copy']);
 assert.equal(S.has(other,'Regenerating'),false);assert.equal(S.has(g.heroRuntimeStates.Elara,'Regenerating'),false);
 assert.deepEqual(body.statusDurations33628.Regenerating.sources,[{source:'H007-010:growth-copy',appliedToken:'current',round:1,duration:'Until the end of your next turn.'}]);
 S.heroEnd(g,target,{token:'current'});assert.equal(S.has(body,'Regenerating'),true);
 S.heroStart(g,target,{token:'next'});assert.equal(body.hp,initialHp+1);
 S.heroStart(g,target,{token:'next'});assert.equal(body.hp,initialHp+1);
 S.heroEnd(g,target,{token:'next'});assert.equal(S.has(body,'Regenerating'),false);
 S.heroStart(g,target,{token:'later'});assert.equal(body.hp,initialHp+1);
});
test('H007-010 Wild Growth keeps an independent Regenerating source',()=>{
 const g=wildGrowthCardFixture(),S=require('../public/status-rules-33627.js');g.conditions=['Regenerating'];
 S.recordApplication(g,'Regenerating',{source:'existing-permanent'});
 const args={cardId:'H007-010',cardUid:'growth-copy',targetHero:'Aldric'};
 assert.equal(R.playCard(g,'Thorne',args).regenerating,true);
 assert.deepEqual(g.statusDurations33628.Regenerating.sources.map(entry=>entry.source),['existing-permanent','H007-010:growth-copy']);
 S.heroStart(g,'Aldric',{token:'next'});assert.equal(g.hp,6);
 S.heroEnd(g,'Aldric',{token:'next'});assert.equal(S.has(g,'Regenerating'),true);
 assert.deepEqual(g.statusDurations33628.Regenerating.sources.map(entry=>entry.source),['existing-permanent']);
});
test('H007-010 Wild Growth keeps the card grant through an older movement-grant expiry',()=>{
 const g=wildGrowthCardFixture(),S=require('../public/status-rules-33627.js'),owner=g.heroRuntimeStates.Thorne;
 S.heroStart(g,'Thorne',{token:'current'});owner.conditions=['Regenerating'];
 owner.wildGrowthRegenerating33627={appliedToken:'previous',owner:'Thorne'};
 assert.equal(R.playCard(g,'Thorne',{cardId:'H007-010',cardUid:'growth-copy',targetHero:'Thorne'}).regenerating,true);
 assert.deepEqual(owner.statusDurations33628.Regenerating.sources.map(entry=>entry.source),['Thorne::Wild Growth','H007-010:growth-copy']);
 S.heroEnd(g,'Thorne',{token:'current'});assert.deepEqual(owner.statusDurations33628.Regenerating.sources.map(entry=>entry.source),['H007-010:growth-copy']);
 S.heroStart(g,'Thorne',{token:'next'});assert.equal(owner.hp,6);
 S.heroEnd(g,'Thorne',{token:'next'});assert.equal(S.has(owner,'Regenerating'),false);
});
test('H007-010 Wild Growth spends distinct copies without making Regenerating heal twice',()=>{
 const g=wildGrowthCardFixture(),S=require('../public/status-rules-33627.js'),owner=g.heroRuntimeStates.Thorne;
 owner.hand.push({...owner.hand[0],uid:'second-growth-copy'});
 const args={cardId:'H007-010',cardUid:'growth-copy',targetHero:'Aldric'};
 assert.equal(R.playCard(g,'Thorne',args).regenerating,true);
 assert.equal(R.playCard(g,'Thorne',{...args,cardUid:'second-growth-copy'}).regenerating,true);
 assert.equal(owner.actions,1);assert.deepEqual(owner.discard.map(card=>card.uid),['growth-copy','second-growth-copy']);
 assert.deepEqual(g.statusDurations33628.Regenerating.sources.map(entry=>entry.source),['H007-010:growth-copy','H007-010:second-growth-copy']);
 S.heroStart(g,'Aldric',{token:'next'});assert.equal(g.hp,6);
 S.heroEnd(g,'Aldric',{token:'next'});assert.equal(S.has(g,'Regenerating'),false);
});
test('H007-010 Wild Growth refuses a remote, unaffordable, or forged choice before spending',()=>{
 for(const [changes,actions,error] of [[{targetHero:'Elara'},3,/living Hero in Thorne/],[{},0,/needs 1 general Action/],[{cardUid:'false-copy'},3,/actual Wild Growth card/]]){
  const g=wildGrowthCardFixture();g.heroRuntimeStates.Thorne.actions=actions;const before=structuredClone(g);
  assert.match(R.playCard(g,'Thorne',{cardId:'H007-010',cardUid:'growth-copy',targetHero:'Aldric',...changes}).error,error);
  assert.deepEqual(g,before);
 }
});
function inspiringBalladFixture(){
 const g=game();g.partyHeroes=['Cassian','Aldric','Elara'];g.activeHero='Cassian';g.heroRuntimeStates.Elara.x=1;
 g.heroRuntimeStates.Cassian={x:0,y:0,hp:5,maxHp:9,actions:3,conditions:[],deck:[],discard:[],
  hand:['ballad-first','ballad-second'].map(uid=>({id:'H008-009',uid,name:'Inspiring Ballad',speed:'Action',category:'Support',cost:1}))};
 return g;
}
test('H008-009 Inspiring Ballad applies one Attack bonus to all local Heroes until Cassian’s next start',()=>{
 const g=inspiringBalladFixture(),S=require('../public/status-rules-33627.js'),A=require('../public/enemy-hero-attack-v1074.js');
 const singer=g.heroRuntimeStates.Cassian,ordinary=A.preview(g,'Aldric',{key:'0,0'}).attackValue;
 S.heroStart(g,'Cassian',{token:'cassian-current'});
 const args={cardId:'H008-009',cardUid:'ballad-first',verseHero:'Aldric'},cast=R.playCard(g,'Cassian',args);
 assert.deepEqual(cast.inspired,['Cassian','Aldric']);assert.equal(singer.actions,2);
 assert.deepEqual(singer.discard.map(card=>card.uid),['ballad-first']);
 assert.equal(S.has(g.heroRuntimeStates.Elara,'Inspired'),false);
 assert.deepEqual(g.statusDurations33628.Inspired.sources.map(status=>status.source),['H008-009','Rousing Verse:ballad-first']);
 const next=R.playCard(g,'Cassian',{cardId:args.cardId,cardUid:'ballad-second'});
 assert.equal(next.error,undefined);assert.equal(singer.actions,1);
 assert.deepEqual(singer.discard.map(card=>card.uid),['ballad-first','ballad-second']);
 S.heroStart(g,'Cassian',{token:'cassian-current'});assert.equal(S.has(singer,'Inspired'),true);
 S.heroEnd(g,'Cassian',{token:'cassian-current'});assert.equal(S.has(singer,'Inspired'),true);
 S.heroStart(g,'Aldric',{token:'aldric-turn'});
 assert.equal(A.resolve(g,'Aldric',{key:'0,0'}).attackValue,ordinary+1);
 assert.equal(A.resolve(g,'Aldric',{key:'0,0'}).attackValue,ordinary+1);
 S.heroEnd(g,'Aldric',{token:'aldric-turn'});
 assert.deepEqual(g.statusDurations33628.Inspired.sources.map(status=>status.source),['H008-009']);
 S.heroStart(g,'Cassian',{token:'cassian-next'});
 assert.equal(S.has(singer,'Inspired'),false);assert.equal(S.has(g,'Inspired'),false);
 assert.equal(A.preview(g,'Aldric',{key:'0,0'}).attackValue,ordinary);
});
test('H008-009 Inspiring Ballad expires independently of a pre-existing Inspired source',()=>{
 const g=inspiringBalladFixture(),S=require('../public/status-rules-33627.js'),singer=g.heroRuntimeStates.Cassian;
 singer.supportInnateRound=g.round;
 g.conditions=['Inspired'];g.inspired=true;S.recordApplication(g,'Inspired',{source:'preexisting-inspired'});
 S.heroStart(g,'Cassian',{token:'cassian-current'});
 assert.deepEqual(R.playCard(g,'Cassian',{cardId:'H008-009',cardUid:'ballad-first'}).inspired,['Cassian','Aldric']);
 assert.deepEqual(g.statusDurations33628.Inspired.sources.map(status=>status.source),['preexisting-inspired','H008-009']);
 S.heroEnd(g,'Cassian',{token:'cassian-current'});S.heroStart(g,'Cassian',{token:'cassian-next'});
 assert.equal(S.has(singer,'Inspired'),false);assert.equal(S.has(g,'Inspired'),true);
 assert.deepEqual(g.statusDurations33628.Inspired.sources.map(status=>status.source),['preexisting-inspired']);
});
test('H008-009 Inspiring Ballad preserves Cassian’s eligible Inspiring Presence and separate verse duration',()=>{
 const g=inspiringBalladFixture();g.levels={Cassian:2};
 const result=R.playCard(g,'Cassian',{cardId:'H008-009',cardUid:'ballad-first',verseHero:'Aldric'},{commandId:'paid-ballad'});
 assert.equal(result.awaitingVerse,'Aldric');
 assert.match(R.currentRousingVerse1061(g).name,/Inspiring Presence/);
 assert.deepEqual(g.statusDurations33628.Inspired.sources.map(status=>status.duration),[
  'Until the start of Cassian’s next turn.','Until the end of your next turn.',
 ]);
 assert.deepEqual(R.replyRousingVerse1061(g,'Aldric',{offerId:'paid-ballad',accept:false}),{declined:true});
});
test('H008-009 Inspiring Ballad refuses a forged copy or remote verse recipient without spending',()=>{
 for(const changes of [{cardUid:'wrong-card'},{verseHero:'Elara'}]){
  const g=inspiringBalladFixture(),before=structuredClone(g);
  assert.ok(R.playCard(g,'Cassian',{cardId:'H008-009',cardUid:'ballad-first',verseHero:'Aldric',...changes}).error);
  assert.deepEqual(g,before);
 }
});
test('H016-011 inspires only the chosen local Hero and retains each actual next-turn expiry',()=>{
 const S=require('../public/status-rules-33627.js'),g=ashaSupportGame(),asha=R.body(g,'Asha');
 S.heroStart(g,'Asha',{token:'asha-now'});
 const args={cardId:'H016-011',cardUid:'blessing-second'};
 const before=structuredClone(g);
 assert.match(R.playCard(g,'Asha',{...args,targetHero:'Rowan'}).error,/Asha’s Location/);
 assert.deepEqual(g,before);
 assert.deepEqual(R.choices(g,'Asha',args.cardId).heroes,['Asha','Aldric']);
 assert.deepEqual(R.playCard(g,'Asha',{...args,targetHero:'Aldric'}),
  {...args,cost:1,targetHero:'Aldric',inspired:true,enemyEntries1074:[]});
 assert.equal(S.has(g,'Inspired'),true);
 assert.equal(S.has(asha,'Inspired'),false);
 assert.equal(S.has(R.body(g,'Rowan'),'Inspired'),false);
 assert.equal(R.playCard(g,'Asha',{...args,cardUid:'blessing-first',targetHero:'Asha'}).inspired,true);
 assert.equal(asha.actions,1);
 assert.deepEqual(asha.discard.map(card=>card.uid),['blessing-second','blessing-first']);
 S.heroEnd(g,'Asha',{token:'asha-now'});
 assert.equal(S.has(asha,'Inspired'),true);
 S.heroStart(g,'Aldric',{token:'aldric-next'});
 assert.equal(S.has(g,'Inspired'),true);
 S.heroEnd(g,'Aldric',{token:'aldric-next'});
 assert.equal(S.has(g,'Inspired'),false);
 assert.equal(S.has(asha,'Inspired'),true);
 S.heroStart(g,'Asha',{token:'asha-next'});
 S.heroEnd(g,'Asha',{token:'asha-next'});
 assert.equal(S.has(asha,'Inspired'),false);
});

test('H016-017 recovers Asha and each living Totem-site Hero once even when a site has multiple Totems',()=>{
 for(const ashaSharesTotem of [false,true]){
  const g=ashaSupportGame(),asha=R.body(g,'Asha'),rowan=R.body(g,'Rowan'),elara=R.body(g,'Elara');
  if(ashaSharesTotem)asha.x=1;
  const result=R.playCard(g,'Asha',{cardId:'H016-017',cardUid:'pulse'});
  assert.deepEqual(result,{cardId:'H016-017',cardUid:'pulse',cost:1,healed:[{hero:'Asha',amount:1},{hero:'Rowan',amount:1}],enemyEntries1074:[]});
  assert.deepEqual([asha.hp,g.hp,rowan.hp,elara.hp],[6,5,5,0]);
  assert.equal(asha.actions,2);
  assert.deepEqual(asha.hand.map(card=>card.uid),['blessing-first','blessing-second']);
  assert.deepEqual(asha.discard.map(card=>card.uid),['pulse']);
  assert.deepEqual(g.asc329.totem,{'1,0':2});
 }
});

test('H016-013 pays for a legal revealed Move and draws only from a destination with Asha’s Totem',()=>{
 const W=require('../public/enemy-world-v1074.js');
 for(const hasTotem of [false,true]){
  const g=ashaSupportGame(),asha=R.body(g,'Asha'),destination=g.tiles['1,0'];
  const card={id:'H016-013',uid:'walk',cost:1,speed:'Action'},top={id:'H016-011',uid:'actual-draw'};
  asha.hand=[card];asha.deck=[top];destination.visited=true;
  g.asc329.totem=hasTotem?{'1,0':1}:{'0,0':1};
  const args={cardId:card.id,cardUid:card.uid,tileKey:'1,0'};
  for(const blocked of [
   state=>{state.tiles['1,0'].faceDown=true},
   state=>{state.blockedConnections={'0,0>1,0':true}},
   state=>{state.tiles['0,0'].enemies=[{id:'E003',hp:5}]},
   state=>{state.heroRuntimeStates.Asha.conditions=['Rooted']},
   state=>{state.tiles['0,0'].traits=['Difficult Terrain'];state.heroRuntimeStates.Asha.actions=1},
  ]){
   const attempt=structuredClone(g);blocked(attempt);W.state(attempt);
   const before=structuredClone(attempt);
   assert.match(R.playCard(attempt,'Asha',args).error,/legal connected revealed Location/);
   assert.deepEqual(attempt,before);
  }
  const paid=R.playCard(g,'Asha',args);
  assert.equal(paid.cost,1);assert.equal(paid.drawn,Number(hasTotem));
  assert.deepEqual(paid.enemyEntries1074,[{hero:'Asha',fromKey:'0,0',toKey:'1,0'}]);
  assert.deepEqual([asha.x,asha.y,asha.actions],[1,0,2]);
  assert.deepEqual(asha.hand,hasTotem?[top]:[]);
  assert.deepEqual(asha.deck,hasTotem?[]:[top]);
  assert.deepEqual(asha.discard,[card]);
 }
});

test('H016-013 finishes a pending First Visit before drawing and cannot redraw itself from an empty Deck',()=>{
 const g=ashaSupportGame(),asha=R.body(g,'Asha'),card={id:'H016-013',uid:'held-walk',cost:1,speed:'Action'};
 const draw={id:'H016-011',uid:'last-prior-discard'};
 asha.hand=[card];asha.deck=[];asha.discard=[draw];
 const moved=R.playCard(g,'Asha',{cardId:card.id,cardUid:card.uid,tileKey:'1,0'});
 assert.equal(moved.drawn,0);assert.ok(moved.entryReceipt?.firstVisit1063);
 assert.deepEqual(asha.hand,[]);assert.deepEqual(asha.discard,[draw]);
 const pending=R.passiveChoices(g,'Asha')[0],args={choiceId:pending.id,mode:'draw'};
 assert.match(R.resolveChoice(g,'Asha',args).error,/Finish moving/);
 assert.equal(R.completeEntry(g,'Asha',{tileKey:'1,0',entryId:moved.entryReceipt.id}).completed,true);
 assert.equal(R.resolveChoice(g,'Asha',args).drawn,1);
 assert.deepEqual(asha.hand,[draw]);assert.deepEqual(asha.discard,[card]);
 assert.ok(R.resolveChoice(g,'Asha',args).error);
 const empty=ashaSupportGame(),unit=R.body(empty,'Asha');
 empty.tiles['1,0'].visited=true;unit.hand=[card];unit.deck=[];unit.discard=[];
 assert.equal(R.playCard(empty,'Asha',{cardId:card.id,cardUid:card.uid,tileKey:'1,0'}).drawn,0);
 assert.deepEqual(unit.hand,[]);assert.deepEqual(unit.discard,[card]);
});

test('H016-018 pays one exact card for a visible target at two links and honors Rooted expiry and Ward',()=>{
 const W=require('../public/enemy-world-v1074.js'),S=W.S,g=ashaSupportGame(),asha=R.body(g,'Asha');
 const card={id:'H016-018',uid:'snare',cost:1,speed:'Action'};
 const foe=(id,conditions=[])=>({...W.C.get('E003'),roomEnemyId3301:id,hp:5,conditions});
 const local=foe('local'),target=foe('target'),hidden=foe('hidden',['Hidden']),far=foe('far');
 asha.hand=[card];
 g.tiles['0,0'].enemies=[local];g.tiles['1,0'].edges.E=true;
 g.tiles['2,0']={name:'Two links',edges:{W:true,E:true},enemies:[target,hidden]};
 g.tiles['3,0']={name:'Three links',edges:{W:true},enemies:[far]};
 assert.deepEqual(R.spiritSnareTargets(g,'Asha').map(({id,distance})=>[id,distance]),[['local',0],['target',2]]);
 const args={cardId:card.id,cardUid:card.uid,enemyId:'target'};
 const before=structuredClone(g);
 for(const enemyId of ['far','hidden','missing'])assert.match(R.playCard(g,'Asha',{...args,enemyId}).error,/two legal connections/);
 assert.deepEqual(g,before);
 const blocked=structuredClone(g);blocked.tiles['1,0'].edges.E={fractured:true};
 assert.match(R.playCard(blocked,'Asha',args).error,/two legal connections/);
 assert.deepEqual(R.playCard(g,'Asha',args),{...args,cost:1,locationKey:'2,0',distance:2,status:'Rooted',
  applied:true,rolls:{},enemyChanged1074:true,enemyEntries1074:[]});
 assert.deepEqual(asha.discard,[card]);assert.equal(asha.actions,2);
 assert.equal(S.has(target,'Rooted'),true);assert.equal(S.has(local,'Rooted'),false);
 S.start(local,{token:'different-enemy'});S.end(local,{token:'different-enemy'});
 S.start(target,{token:'snared-activation'});assert.match(S.movementError(target),/Rooted/);
 S.end(target,{token:'snared-activation'});assert.equal(S.has(target,'Rooted'),false);
 const warded=structuredClone(before);warded.tiles['2,0'].enemies[0].conditions=['Ward'];
 const prevented=R.playCard(warded,'Asha',args);
 assert.equal(prevented.applied,false);assert.equal(prevented.protectionConsumed,'Ward');
 assert.deepEqual(warded.tiles['2,0'].enemies[0].conditions,[]);
 assert.deepEqual(R.body(warded,'Asha').discard,[card]);
});

test('Hit and Run grants new Stealth on defeat and resolves one optional legal Move with normal taxes',()=>{
 const g=game();g.partyHeroes.push('Lyra');g.activeHero='Lyra';
 g.lyra={hp:8,x:0,y:0,actions:0,conditions:[]};
 g.tiles['0,0'].enemies=[{id:'E001',hp:4}];
 g.tiles['0,0'].edges.N=true;g.tiles['0,-1']={name:'Sealed',edges:{S:true},sealed:true,enemies:[]};
 assert.equal(R.offerLyraStrikeMove1061(g,'H002-016','surviving-target',false),null);
 assert.equal(g.lyra.stealth,undefined);
 const receipt=R.offerLyraStrikeMove1061(g,'H002-016','different-target-defeated',true);
 assert.equal(g.lyra.stealth,true);assert.deepEqual(R.lyraStrikeMoves1061(g).map(row=>row.key),['1,0']);
 const reloaded=structuredClone(g);
 assert.match(R.resolveChoice(reloaded,'Aldric',{choiceId:receipt.id,tileKey:'1,0'}).error,/current healing passive/);
 assert.match(R.resolveChoice(reloaded,'Lyra',{choiceId:receipt.id,tileKey:'0,-1'}).error,/legal connected/);
 assert.equal(reloaded.lyra.x,0);
 const difficult=structuredClone(reloaded);difficult.tiles['0,0'].traits=['Difficult Terrain'];
 assert.deepEqual(R.lyraStrikeMoves1061(difficult),[]);
 difficult.lyra.actions=1;
 const paid=R.resolveChoice(difficult,'Lyra',{choiceId:receipt.id,tileKey:'1,0'});
 assert.equal(paid.cost,1);assert.equal(difficult.lyra.actions,0);assert.equal(difficult.lyra.x,1);
 const rooted=structuredClone(reloaded);rooted.lyra.conditions.push('Rooted');
 assert.deepEqual(R.lyraStrikeMoves1061(rooted),[]);
 assert.equal(R.resolveChoice(rooted,'Lyra',{choiceId:receipt.id,tileKey:null}).declined,true);
 assert.equal(rooted.lyra.x,0);assert.equal(rooted.lyra.stealth,true);
 assert.equal(R.resolveChoice(reloaded,'Lyra',{choiceId:receipt.id,tileKey:'1,0'}).cost,0);
 assert.equal(reloaded.lyra.x,1);assert.equal(reloaded.lyra.actions,0);assert.equal(reloaded.lyra.stealth,true);
 assert.match(R.resolveChoice(reloaded,'Lyra',{choiceId:receipt.id,tileKey:'1,0'}).error,/current healing passive/);
});
for(const shared of [false,true])test(`SD058 charges one additional Move Action on each named Lyra strike departure ${shared?'from shared Weak Supports':'from an ordinary Cave'}`,()=>{
 for(const cardId of ['H002-005','H002-016','H002-020']){
  const g=game();g.partyHeroes.push('Lyra');g.activeHero='Lyra';g.lyra={hp:8,x:0,y:0,actions:0,conditions:[]};
  const mine={id:'L018',name:'Abandoned Mine',terrain:'Mine',traits:['Underground','Mine']};
  const cavern={id:'L026',name:'Crystal Cavern',terrain:'Cave',traits:['Underground','Crystal Cavern']};
  Object.assign(g.tiles['0,0'],shared?{...mine,traits:[...mine.traits,'Difficult Terrain'],rubble1058:true,
   rubbleIntroducedDifficultTerrain1058:true}:cavern,{rubbleSearch:true});
  Object.assign(g.tiles['1,0'],shared?cavern:mine);
  assert.equal(R.offerLyraStrikeMove1061(g,cardId,'defeat-without-rubble-payment',true),null);
  assert.equal(g.tiles['0,0'].rubbleSearch,true);
  g.lyra.actions=1;
  const receipt=R.offerLyraStrikeMove1061(g,cardId,'defeat-with-rubble-payment',true);
  assert.ok(receipt);
  assert.deepEqual(R.lyraStrikeMoves1061(g).map(({key,cost})=>({key,cost})),[{key:'1,0',cost:1}]);
  const declined=structuredClone(g);
  assert.equal(R.resolveChoice(declined,'Lyra',{choiceId:receipt.id,tileKey:null}).declined,true);
  assert.equal(declined.lyra.actions,1);assert.equal(declined.tiles['0,0'].rubbleSearch,true);
  const paid=R.resolveChoice(g,'Lyra',{choiceId:receipt.id,tileKey:'1,0'});
  assert.equal(paid.cost,1);assert.equal(g.lyra.actions,0);assert.equal(g.lyra.x,1);
  assert.equal(g.tiles['0,0'].rubbleSearch,undefined);assert.equal(g.tiles['0,0'].rubble1058,undefined);
  assert.deepEqual(g.tiles['0,0'].traits,shared?mine.traits:cavern.traits);
 }
});

test('Shadow Ambush and Death from the Shadows only offer their Move after a defeat and only Death regains Stealth',()=>{
 for(const id of ['H002-005','H002-020']){
  const g=game();g.partyHeroes.push('Lyra');g.activeHero='Lyra';g.lyra={hp:8,x:0,y:0,actions:0,conditions:[]};
  assert.equal(R.offerLyraStrikeMove1061(g,id,'nonlethal',false),null);
  assert.equal(g.lyra.stealth,undefined);
  const offer=R.offerLyraStrikeMove1061(g,id,'lethal',true);
  assert.ok(R.isLyraStrikeMove1061(offer));assert.equal(R.lyraStrikeFollowUp1061(id).requiresStealth,true);
  assert.equal(!!g.lyra.stealth,id==='H002-020');
  assert.equal(R.resolveChoice(g,'Lyra',{choiceId:offer.id,tileKey:null}).declined,true);
 }
});
const shepherd=healHero=>({cardId:'H003-016',cardUid:'shepherd',allyHero:'Aldric',tileKey:'1,0',healHero});
function wolf(){const g=game();g.partyHeroes=['Thorne','Aldric'];g.heroRuntimeStates.Thorne={x:0,y:0,hp:8,maxHp:10,actions:3,hand:[{id:'H007-006',uid:'wolf',name:'Spirit Wolf',cost:2}],discard:[]};g.tiles['0,0'].enemies=[{id:'E001',roomEnemyId3301:'enemy-1',hp:6,armor:9}];return g}
const summon={cardId:'H007-006',cardUid:'wolf',enemyIndex:0,enemyId:'enemy-1'};
test('Rallying Presence respects Health caps, normal recovery and the physical Location of every Hero',()=>{
 const g=game(),actor=g.heroRuntimeStates.Elara;
 g.activeHero='Elara';g.equipped.Elara={Accessory:['EQ109']};actor.actions=0;
 g.tiles['0,0'].enemies=[{id:'E001',hp:4}];
 g.partyHeroes.push('Asha','Thorne');g.heroRuntimeStates.Asha={x:1,y:0,hp:2,maxHp:10};
 g.heroRuntimeStates.Thorne={x:0,y:0,hp:0,maxHp:10};g.campaign.heroFates={Thorne:{status:'Dead'}};
 g.conditions=['Withered'];actor.hp=9;
 const result=R.rallyingPresence(g,'Elara');
 assert.equal(result.cost,0);
 assert.deepEqual(result.healed,{Elara:1,Aldric:1});
 assert.equal(actor.hp,10);assert.equal(actor.actions,0);assert.equal(g.hp,6);
 assert.equal(g.heroRuntimeStates.Asha.hp,2);assert.equal(g.heroRuntimeStates.Thorne.hp,0);
});
test('Rallying Presence follows living combat across rounds and preserves the interrupted Encounter’s use',()=>{
 const g=game();g.activeHero='Elara';g.equipped.Elara={Accessory:['EQ109']};
 g.activeEncounter320={token:'stale'};
 assert.match(R.rallyingPresence(g,'Elara').error,/active combat/);
 g.tiles['0,0'].enemies=[{id:'E001',hp:6,encounterToken:'first'}];
 g.activeEncounter320={token:'first'};
 g.hp=12;g.heroRuntimeStates.Elara.hp=10;
 assert.match(R.rallyingPresence(g,'Elara').error,/No Hero here/);
 assert.equal(g.rallyingPresence1061,undefined);
 g.hp=5;
 const first=R.rallyingPresence(g,'Elara');
 assert.equal(first.healed.Aldric,2);
 g.round++;g.campaign.day=2;g.mechanics33621={encounterSerial:9};g.activeEncounter320={token:'unrelated'};
 assert.equal(R.rallyingPresenceState(g,'Elara').used,true);
 g.activeEncounter320={token:'follow-up'};
 g.tiles['1,0'].enemies=[{id:'E001',hp:6,encounterToken:'follow-up'}];
 const second=R.rallyingPresence(g,'Elara');
 assert.notEqual(second.encounter,first.encounter);
 const loaded=JSON.parse(JSON.stringify(g));
 loaded.tiles['1,0'].enemies[0].hp=0;
 assert.equal(R.rallyingPresenceState(loaded,'Elara').used,true);
 loaded.activeHero='Aldric';loaded.equipped.Elara.Accessory=[];loaded.equipped.Aldric={Accessory:['EQ109']};
 assert.equal(R.rallyingPresenceState(loaded,'Aldric').used,true);
 loaded.tiles['0,0'].enemies[0].hp=0;
 assert.match(R.rallyingPresence(loaded,'Aldric').error,/active combat/);
});
for(const recipient of ['Elara','Aldric'])test(`Shepherd: exact injured ${recipient} choice, both moves, one cost/discard`,()=>{
 const g=game(),result=R.playCard(g,'Elara',shepherd(recipient));assert.equal(result.error,undefined);assert.equal(g.hp,recipient==='Aldric'?6:5);assert.equal(g.heroRuntimeStates.Elara.hp,recipient==='Elara'?6:5);assert.equal(g.hero.x,1);assert.equal(g.heroRuntimeStates.Elara.x,1);assert.equal(g.heroRuntimeStates.Elara.actions,2);assert.equal(g.heroRuntimeStates.Elara.hand.length,0);assert.equal(g.heroRuntimeStates.Elara.discard.length,1);
});
for(const kind of ['recipient','ally','destination','actor','hand','generalActions','engaged','rooted'])test(`Shepherd: invalid ${kind} refuses before any mutation`,()=>{
 const g=game(),args=shepherd('Aldric');let actor='Elara';
 if(kind==='recipient')args.healHero='Thorne';if(kind==='ally')args.allyHero='Elara';if(kind==='destination')args.tileKey='2,0';if(kind==='actor')actor='Aldric';if(kind==='hand')args.cardUid='wrong';if(kind==='generalActions')g.heroRuntimeStates.Elara.attackOnlyActions=3;if(kind==='engaged')g.tiles['0,0'].enemies.push({hp:1});if(kind==='rooted')g.conditions.push('Rooted');
 const before=JSON.stringify(g);assert.ok(R.playCard(g,actor,args).error);assert.equal(JSON.stringify(g),before);
});
test('Shepherd: Health cap and no-healing lock are retained',()=>{
 const capped=game();capped.hp=14;assert.equal(R.playCard(capped,'Elara',shepherd('Aldric')).heal,0);assert.equal(capped.hp,14);
 const locked=game();locked.noHealUntilTurnEnd=true;assert.equal(R.playCard(locked,'Elara',shepherd('Aldric')).heal,0);assert.equal(locked.hp,5);
});
test('Shepherd: shared Life stance and Staff of Renewal apply to the chosen ally only',()=>{
 const g=game();g.equipped.Elara={Weapon:'EQ068',Offhand:'EQ065'};
 const mechanics=require('../public/mechanics-rules-33621.js');g.mechanics33621={heroes:{Elara:{stance:'Life',stanceEncounter:mechanics.encounter(g)}}};
 const r=R.playCard(g,'Elara',shepherd('Aldric'));assert.equal(r.heal,5);assert.equal(g.hp,10);assert.equal(g.heroRuntimeStates.Elara.hp,5);
 const self=game();self.equipped.Elara={Weapon:'EQ065'};assert.equal(R.playCard(self,'Elara',shepherd('Elara')).heal,1);
});
test('Shepherd: Pilgrim symbol adds the chosen healed ally’s next-damage Armor receipt',()=>{
 const g=game();g.equipped.Elara={Accessory:['EQ142']};R.playCard(g,'Elara',shepherd('Aldric'));
 assert.equal(g.equipmentLoot33612.steadfastPrayerRound,1);assert.equal(g.heroRuntimeStates.Elara.equipmentLoot33612['eq142:round'],1);
});
function installLegacyRecoveryHooks(g,S){
 const vm=require('node:vm'),fs=require('node:fs');
 const browser={g,ascStatusRules33627:S,ascStatusDefinitions33628:S.definitions,ascHealingSummonsRules33627:R,
  controlledHero:()=>g.activeHero,partyHeroes:()=>g.partyHeroes,isPartyHero:hero=>g.partyHeroes.includes(hero),
  heroDefeated:hero=>S.body(g,hero).hp<=0,heroPos:hero=>S.position(g,hero),key:(x,y)=>`${x},${y}`,
  runtimeHeroState:hero=>S.body(g,hero),heroCurrentHp:hero=>S.body(g,hero).hp,heroMaxHp:hero=>S.maxHp(g,hero),
  heroHasCondition:(hero,name)=>S.has(S.body(g,hero),name),
  heroHasEquipped:(hero,id)=>Object.values(g.equipped[hero]??{}).flat().includes(id),
  healHeroBy(hero,amount){
   const unit=S.body(g,hero),recovered=S.recoveryAmount(unit,amount,{capacity:S.maxHp(g,hero)-unit.hp,round:g.round,game:g,hero});
   unit.hp+=recovered;return recovered;
  },
  addHeroCondition:(hero,name)=>S.body(g,hero).conditions.push(name),
  drawCardsForHero:(hero,amount)=>R.draw(g,hero,amount),
  heroActionCount:hero=>S.body(g,hero).actions,
  spendHeroActions(hero,amount){S.body(g,hero).actions-=amount},
  enterHeroLocation(hero,x,y){Object.assign(S.position(g,hero),{x,y})},
  useConsumable(){},runtimeHeroAttackEnemy(){},log(){},render(){},mpHandleMessage(){},setInterval(){},confirm:()=>false,
  setTimeout(callback,delay){if(delay===60||delay===180)callback()},
  document:{readyState:'complete',documentElement:{dataset:{}},querySelector:()=>null},
 };
 browser.window=browser;
 for(const path of ['../public/equipment-loot-parity-33612.js','../public/hero-runtime-parity-3362.js'])
  vm.runInNewContext(fs.readFileSync(require.resolve(path),'utf8'),browser);
 return browser;
}
function legacyAshaHealing({ability,wearer,equipment='EQ142'}){
 const S=require('../public/status-rules-33627.js');
 const g=ashaSupportGame(),asha=S.body(g,'Asha'),rowan=S.body(g,'Rowan'),elara=S.body(g,'Elara');
 const spiritChorus=ability==='Spirit Chorus';
 g.partyHeroes=['Elara','Asha','Rowan'];
 g.activeHero='Elara';
 g.equipmentLootActingHero33612='Elara';
 g.levels={Asha:spiritChorus?7:3,Elara:1,Rowan:1};
 elara.hp=5;
 if(!spiritChorus)rowan.x=0;
 g.equipped[wearer]=equipment==='EQ142'?{Accessory:[equipment]}:{Weapon:equipment};
 return {browser:installLegacyRecoveryHooks(g,S),S,g,asha,rowan};
}
for(const ability of ['Ancestral Aid','Spirit Chorus'])test(`EQ142 ${ability} credits Asha rather than the acting Hero in the normal status hooks`,()=>{
 const {browser,S,g,asha,rowan}=legacyAshaHealing({ability,wearer:'Asha'});
 browser.addHeroCondition('Rowan','Inspired');
 assert.equal(rowan.hp,5);
 assert.equal(S.has(rowan,'Inspired'),true);
 assert.equal(asha.equipmentLoot33612['eq142:round'],g.round);
 assert.equal(rowan.equipmentLoot33612.steadfastPrayerRound,g.round);
 assert.equal(S.currentHealingOwner(g,'Rowan'),undefined);
 assert.equal(S.heroDamage(g,'Rowan',1),0);
 assert.equal(S.heroDamage(g,'Rowan',1),1);
 assert.equal(rowan.hp,4);
});
test('Asha-owned legacy recovery neither spends a different wearer’s EQ142 nor replaces the ordinary healer fallback',()=>{
 const {browser,g,rowan}=legacyAshaHealing({ability:'Ancestral Aid',wearer:'Elara'});
 browser.addHeroCondition('Rowan','Inspired');
 assert.equal(rowan.hp,5);
 assert.equal(rowan.equipmentLoot33612?.steadfastPrayerRound,undefined);
 assert.equal(g.heroRuntimeStates.Elara.equipmentLoot33612?.['eq142:round'],undefined);
 assert.equal(browser.healHeroBy('Rowan',1,'Elara recovery'),1);
 assert.equal(rowan.hp,6);
 assert.equal(rowan.equipmentLoot33612.steadfastPrayerRound,g.round);
});
test('Asha-owned recovery uses Asha’s Staff of Renewal for its separate healing rider',()=>{
 const {browser,S,g,rowan}=legacyAshaHealing({ability:'Ancestral Aid',wearer:'Asha',equipment:'EQ065'});
 browser.addHeroCondition('Rowan','Inspired');
 assert.equal(rowan.hp,7);
 assert.equal(S.currentHealingOwner(g,'Rowan'),undefined);
});

test('Worldroot Awakening charges one general Action for the exact current Location and only once per Quest',()=>{
 const g=game();
 g.activeHero='Thorne';g.partyHeroes.push('Thorne');g.levels={Thorne:12};
 g.heroRuntimeStates.Thorne={x:1,y:0,hp:7,maxHp:10,actions:3,conditions:[]};
 g.tiles['1,0'].id='L003';g.tiles['0,0'].id='L001';
 const request={turnHero:'Thorne',tileKey:'1,0',commandId:'worldroot-first'};
 for(const [change,args,error] of [
  [draft=>{draft.levels.Thorne=11},{},/Level 12/],
  [draft=>{draft.heroRuntimeStates.Thorne.attackOnlyActions=3},{},/general Action/],
  [draft=>{draft.tiles['1,0'].faceDown=true},{},/revealed Location/],
  [()=>{},{tileKey:'0,0'},/revealed Location/],
  [()=>{},{turnHero:'Elara'},/Thorne’s own/],
  [()=>{},{pending:true},/current effect/],
 ]){
  const draft=structuredClone(g);change(draft);const before=structuredClone(draft);
  assert.match(R.placeWorldrootAwakening(draft,'Thorne',{...request,...args}).error,error);
  assert.deepEqual(draft,before);
 }
 const stale=structuredClone(g);
 const paid=R.placeWorldrootAwakening(g,'Thorne',request);
 const receipt=R.worldrootAwakeningReceipt(g);
 assert.deepEqual(paid,{cost:1,worldroot:receipt,patchChanged:true});
 assert.deepEqual(receipt,{hero:'Thorne',tileKey:'1,0',tileId:'L003',round:g.round,scope:receipt.scope,commandId:request.commandId});
 assert.equal(g.heroRuntimeStates.Thorne.actions,2);
 assert.equal(g.tiles['0,0'].worldroot3362,undefined);
 assert.deepEqual([g.tiles['1,0'].worldroot3362,g.tiles['1,0'].vineTerrain32526],[true,true]);
 const paidBoard=structuredClone(g);
 assert.match(R.placeWorldrootAwakening(g,'Thorne',{...request,commandId:'worldroot-second'}).error,/already used/);
 assert.deepEqual(g,paidBoard);
 stale.tiles['0,0'].worldroot3362=true;
 stale.tiles['0,0'].vineTerrain32526=true;
 R.preserveWorldrootAwakening(g,stale);
 assert.deepEqual(R.worldrootAwakeningReceipt(stale),receipt);
 assert.equal(stale.heroAbilityRuntime3362.quest['Thorne::Worldroot Awakening'],true);
 assert.equal(stale.tiles['0,0'].worldroot3362,undefined);
 assert.equal(stale.tiles['0,0'].vineTerrain32526,true);
 assert.equal(stale.tiles['1,0'].worldroot3362,true);
 const legacy=structuredClone(g);delete legacy.worldrootAwakening1061;
 delete legacy.heroAbilityRuntime3362.quest['Thorne::Worldroot Awakening'];
 const restored=structuredClone(stale);delete restored.tiles['1,0'].worldroot3362;
 R.preserveWorldrootAwakening(legacy,restored);
 assert.equal(restored.tiles['1,0'].worldroot3362,true);
 assert.match(R.placeWorldrootAwakening(restored,'Thorne',request).error,/already used/);
 R.preserveWorldrootAwakening(g,stale,{freshAttempt:true});
 assert.equal(R.worldrootAwakeningReceipt(stale),null);
 assert.equal(stale.tiles['1,0'].worldroot3362,undefined);
 assert.equal(stale.heroAbilityRuntime3362.quest['Thorne::Worldroot Awakening'],undefined);
});

test('Five neutral chosen-Hero Reveals heal once without using the revealer’s Symbol or Staff',()=>{
 const {readFileSync}=require('node:fs'),{runInNewContext}=require('node:vm');
 const locations=require('../audit/catalog.json').Locations;
 const reveal=readFileSync(require.resolve('../public/reveal-runtime-33615.js'),'utf8');
 const ids=['L092','L107','L155','L211','L220'];
 for(const mode of ['solo','room'])for(const id of ids){
  const {browser,S,g,rowan}=legacyAshaHealing({ability:'Ancestral Aid',wearer:'Elara'});
  g.equipped.Elara.Weapon='EQ065';
  Object.assign(browser,{confirm:()=>true,prompt:()=>String(g.partyHeroes.indexOf('Rowan')+1),heroDisplayName:hero=>hero,
   ascPartyResourceSources1058:{},resolveLocationReveal:()=>assert.fail('Generic recovery delegated to the legacy resolver')});
  if(mode==='room')Object.assign(browser,{mpMode:'remote',mpRoom:'LOCATION-RECOVERY'});
  runInNewContext(reveal,browser);
  const location=locations.find(row=>row['Card ID']===id);
  const tile={id,name:location.Location,reveal:location['Reveal Effect']};
  const context=`${mode} ${id}`;
  browser.resolveLocationReveal(tile,1,0,'Elara');
  browser.resolveLocationReveal(tile,1,0,'Elara');
  assert.equal(tile.revealResolved,true,context);
  assert.equal(rowan.hp,5,context);
  assert.equal(rowan.equipmentLoot33612?.steadfastPrayerRound,undefined,context);
  assert.equal(g.heroRuntimeStates.Elara.equipmentLoot33612?.['eq142:round'],undefined,context);
  assert.equal(S.currentHealingOwner(g,'Rowan'),undefined,context);
  assert.equal(browser.healHeroBy('Rowan',1,'Elara healing'),1,context);
  assert.equal(rowan.hp,8,context);
  assert.equal(rowan.equipmentLoot33612.steadfastPrayerRound,g.round,context);
  assert.equal(g.heroRuntimeStates.Elara.equipmentLoot33612['eq142:round'],g.round,context);
 }
});

for(const wearer of ['Thorne','Elara'])test(`EQ142 Worldroot direct movement uses the marker’s Thorne source with the Symbol on ${wearer}`,()=>{
 const S=require('../public/status-rules-33627.js'),g=ashaSupportGame(),rowan=S.body(g,'Rowan');
 g.partyHeroes=['Thorne','Elara','Rowan'];
 g.activeHero='Thorne';
 g.heroRuntimeStates.Thorne={x:1,y:0,hp:7,maxHp:10,actions:1,conditions:[]};
 g.levels={Thorne:12,Elara:1,Rowan:1};
 g.equipped[wearer]={Accessory:['EQ142']};
 rowan.x=0;
 const browser=installLegacyRecoveryHooks(g,S);
 assert.equal(browser.ascHeroRuntime3362.use('Thorne','Worldroot Awakening'),true);
 assert.equal(g.tiles['1,0'].worldroot3362,true);
 assert.equal(g.heroRuntimeStates.Thorne.actions,0);
 g.activeHero='Elara';
 g.equipmentLootActingHero33612='Elara';
 browser.enterHeroLocation('Rowan',1,0);
 assert.equal(rowan.hp,6);
 const thorne=S.body(g,'Thorne'),elara=S.body(g,'Elara'),expected=wearer==='Thorne'?g.round:undefined;
 assert.equal(thorne.equipmentLoot33612?.['eq142:round'],expected);
 assert.equal(rowan.equipmentLoot33612?.steadfastPrayerRound,expected);
 assert.equal(elara.equipmentLoot33612?.['eq142:round'],undefined);
 browser.enterHeroLocation('Rowan',0,0);
 browser.enterHeroLocation('Rowan',1,0);
 assert.equal(rowan.hp,6);
 assert.equal(g.tiles['1,0'].worldroot3362,true);
});

test('EQ142 Steadfast Prayer reduces only the healed ally’s first eligible damage after save',()=>{
 const S=require('../public/status-rules-33627.js');
 const initial=game();initial.equipped.Elara={Accessory:['EQ142']};
 assert.equal(R.playCard(initial,'Elara',shepherd('Aldric')).heal,1);
 const g=structuredClone(initial);
 assert.equal(S.heroDamage(g,'Elara',1,{enemyRules1074:true}),1);
 assert.equal(S.heroDamage(g,'Aldric',0,{isAttack:true}),0);
 assert.equal(S.heroDamage(g,'Aldric',1,{armorSuppressed:true}),1);
 assert.equal(S.heroDamage(g,'Aldric',1,{unavoidable:true}),1);
 assert.equal(g.equipmentLoot33612.steadfastPrayerRound,1);
 assert.equal(S.heroDamage(g,'Aldric',3,{isAttack:true,enemyRules1074:true}),2);
 assert.equal(g.equipmentLoot33612.steadfastPrayerRound,undefined);
 assert.equal(R.heal(g,'Aldric',2,{},'Elara'),2);
 assert.equal(S.heroDamage(g,'Aldric',1),1);
 assert.equal(g.hp,3);
 g.round++;
 assert.equal(R.heal(g,'Elara',1,{},'Elara'),1);
 assert.equal(g.equipmentLoot33612.steadfastPrayerRound,undefined);
 assert.equal(R.heal(g,'Aldric',1,{},'Elara'),1);
 assert.equal(S.directHeroDamage1061(g,'Aldric',1),0);
 assert.equal(g.equipmentLoot33612.steadfastPrayerRound,undefined);
 assert.equal(R.heal(g,'Aldric',1,{},'Elara'),1);
 assert.equal(S.directHeroDamage1061(g,'Aldric',1),1);
});
test('EQ142 Steadfast Prayer expires at the end of its Round',()=>{
 const S=require('../public/status-rules-33627.js');
 const g=game();g.equipped.Elara={Accessory:['EQ142']};
 assert.equal(R.heal(g,'Aldric',1,{},'Elara'),1);
 g.round++;
 assert.equal(S.heroDamage(g,'Aldric',1),1);
 assert.equal(R.heal(g,'Aldric',1,{},'Elara'),1);
 assert.equal(S.heroDamage(g,'Aldric',1),0);
});
test('Shepherd: Verdant first-heal Reputation bonus is consumed once in shared state',()=>{
 const g=game();g.campaign.currentQuest='Q037';g.campaign.factionReputation3342={eldergroveCircle:1};assert.equal(R.playCard(g,'Elara',shepherd('Aldric')).heal,2);assert.equal(g.campaign.repPerks3360.quest.Q037.elderFirstHeal,true);
});
test('Shepherd: Sunfall and active Encounter recovery penalties use their authored shared receipts',()=>{
 const g=game();g.campaign.currentQuest='Q067';g.campaign.activeEvent='WE023';g.campaign.c6Sunfall=6;g.tiles['1,0'].terrain='Desert';assert.equal(R.playCard(g,'Elara',shepherd('Aldric')).heal,0);assert.deepEqual(g.campaign.eclipseRecovery1061.heroes,['Aldric']);
 const encounter=game();encounter.activeEncounter320={token:'penalty',healPenalty:true};assert.equal(R.playCard(encounter,'Elara',shepherd('Aldric')).heal,0);assert.equal(encounter.campaign.parity3360.round['encHeal:penalty'],true);
});
test('Shepherd: Blight suppression records the destination’s first recovery without modifying the other Hero',()=>{
 const g=game();g.campaign.activeEvent='WE014';g.tiles['1,0'].blightPatches33624=1;assert.equal(R.playCard(g,'Elara',shepherd('Aldric')).heal,0);assert.equal(g.hp,5);assert.equal(g.tiles['1,0'].blightHealingSuppressedRound33624,'1');assert.equal(g.heroRuntimeStates.Elara.hp,5);
});
test('Spirit Wolf: two direct damage ignores Armor, exact cost, one durable piece',()=>{
 const g=wolf(),r=R.playCard(g,'Thorne',summon);assert.equal(r.damage,2);assert.equal(g.tiles['0,0'].enemies[0].hp,4);assert.equal(g.heroRuntimeStates.Thorne.actions,1);assert.equal(g.heroRuntimeStates.Thorne.discard.length,1);assert.equal(g.heroCreatedPieces3294.length,1);
 for(let i=0;i<3;i++)R.reconcile(g);const restored=JSON.parse(JSON.stringify(g));R.reconcile(restored);assert.equal(restored.heroCreatedPieces3294.length,1);assert.equal(restored.heroCreatedPieces3294[0].locationKey,'0,0');
});
test('Spirit Wolf: lethal immediate damage credits exactly one kill and returns the defeated target for quest hooks',()=>{
 const g=wolf();g.tiles['0,0'].enemies[0].hp=2;const r=R.playCard(g,'Thorne',summon);assert.equal(r.killed,true);assert.equal(r.beforeHp,2);assert.equal(r.defeatedEnemy.roomEnemyId3301,'enemy-1');assert.equal(r.defeatedEnemy.hp,0);assert.equal(g.heroKills3259.Thorne,1);assert.equal(g.tiles['0,0'].enemies.length,0);
});
test('Spirit Wolf: other Hero cannot defeat it; owner removal cannot resurrect through compatibility snapshots',()=>{
 const g=wolf(),r=R.playCard(g,'Thorne',summon),stale=JSON.parse(JSON.stringify(g));assert.ok(R.defeat(g,'Aldric',{pieceId:r.pieceId}).error);assert.equal(R.defeat(g,'Thorne',{pieceId:r.pieceId}).removed,true);R.preserveCanonical(g,stale);R.reconcile(stale);assert.equal(stale.heroCreatedPieces3294.length,0);assert.equal(stale.heroRuntimeStates.Thorne.spiritWolf32526,undefined);
});
test('Spirit Wolf: compatibility snapshots cannot remove a living summon, while a fresh Quest may reset it',()=>{
 const g=wolf();R.playCard(g,'Thorne',summon);const incoming=wolf();R.preserveCanonical(g,incoming);assert.equal(incoming.heroCreatedPieces3294.length,1);
 const fresh=wolf();fresh.campaign.currentQuest='Q004';R.preserveCanonical(g,fresh);assert.equal(fresh.heroCreatedPieces3294,undefined);
});
test('Spirit Wolf: no legal Enemy leaves Actions and card untouched',()=>{
 const g=wolf();g.tiles['0,0'].enemies=[];const before=JSON.stringify(g);assert.ok(R.playCard(g,'Thorne',summon).error);assert.equal(JSON.stringify(g),before);
});
function elaraCard(id){const g=game(),b=g.heroRuntimeStates.Elara;b.supportInnateRound=g.round;b.hand=[{id,uid:'extra',name:R.CARDS[id].name,cost:R.CARDS[id].cost}];return g}
test('Prayer of Restoration: two selected Heroes each receive their own choice, including Consecrated both for exactly one',()=>{
 const g=elaraCard('H003-013');g.tiles['0,0'].consecratedUntilRound=2;g.conditions=['Bleeding'];g.heroRuntimeStates.Elara.conditions=['Poisoned'];
 const r=R.playCard(g,'Elara',{cardId:'H003-013',cardUid:'extra',selections:[{hero:'Elara',options:['heal']},{hero:'Aldric',options:['heal','cleanse'],condition:'Bleeding'}]});
 assert.equal(r.error,undefined);assert.equal(g.hp,7);assert.equal(g.heroRuntimeStates.Elara.hp,7);assert.deepEqual(g.conditions,[]);assert.deepEqual(g.heroRuntimeStates.Elara.conditions,['Poisoned']);assert.equal(g.heroRuntimeStates.Elara.actions,2);
});
test('Prayer of Restoration: two double choices are rejected without spending',()=>{
 const g=elaraCard('H003-013');g.tiles['0,0'].consecratedUntilRound=2;const before=JSON.stringify(g),r=R.playCard(g,'Elara',{cardId:'H003-013',selections:[{hero:'Elara',options:['heal','cleanse']},{hero:'Aldric',options:['heal','cleanse']}]});assert.ok(r.error);assert.equal(JSON.stringify(g),before);
});
test('Divine Communion: each Hero can select two different options on Consecrated ground',()=>{
 const g=elaraCard('H003-014');g.tiles['0,0'].consecratedUntilRound=2;g.conditions=['Bleeding'];
 const r=R.playCard(g,'Elara',{cardId:'H003-014',selections:[{hero:'Elara',options:['heal','inspired']},{hero:'Aldric',options:['cleanse','inspired'],condition:'Bleeding'}]});
 assert.equal(r.error,undefined);assert.equal(g.heroRuntimeStates.Elara.hp,8);assert.equal(g.hp,5);assert.deepEqual(g.conditions,['Inspired']);assert.deepEqual(g.heroRuntimeStates.Elara.conditions,['Inspired']);assert.equal(g.heroRuntimeStates.Elara.actions,1);
});
test('Divine Communion: duplicate options and missing allied Hero refuse before mutation',()=>{
 for(const selections of [[{hero:'Elara',options:['heal','heal']},{hero:'Aldric',options:['heal']}],[{hero:'Elara',options:['heal']}]] ){
  const g=elaraCard('H003-014');g.tiles['0,0'].consecratedUntilRound=2;const before=JSON.stringify(g);assert.ok(R.playCard(g,'Elara',{cardId:'H003-014',selections}).error);assert.equal(JSON.stringify(g),before);
 }
});
test('Guided Path: selected Condition removal, movement, Consecrated draw and exact one Action',()=>{
 const g=elaraCard('H003-015'),b=g.heroRuntimeStates.Elara;b.conditions=['Bleeding','Poisoned'];b.deck=[{id:'drawn',uid:'drawn'}];g.tiles['1,0'].consecratedUntilRound=2;
 const r=R.playCard(g,'Elara',{cardId:'H003-015',tileKey:'1,0',mode:'cleanse',condition:'Bleeding'});
 assert.equal(r.error,undefined);assert.equal(b.x,1);assert.equal(b.hp,5);assert.deepEqual(b.conditions,['Poisoned']);assert.equal(b.hand[0].uid,'drawn');assert.equal(b.actions,2);
});
for(const scenario of ['paid','unaffordable','Rooted','blocked route','prepared'])
test(`Guided Path and SD058 shared Rubble: ${scenario}`,()=>{
 const g=elaraCard('H003-015'),b=g.heroRuntimeStates.Elara,source=g.tiles['0,0'];
 Object.assign(source,{id:'L018',name:'Abandoned Mine',terrain:'Mine',
  traits:['Underground','Mine','Difficult Terrain'],rubble1058:true,rubbleSearch:true,rubbleIntroducedDifficultTerrain1058:true});
 b.actions=scenario==='unaffordable'||scenario==='prepared'?1:2;
 if(scenario==='prepared')b.difficultPrepared=true;
 if(scenario==='Rooted')b.conditions=['Rooted'];
 if(scenario==='blocked route')source.edges.E={open:true,blocked:true};
 const view=()=>({x:b.x,y:b.y,hp:b.hp,actions:b.actions,prepared:b.difficultPrepared===true,
  hand:b.hand.map(card=>card.uid),discard:b.discard.map(card=>card.uid),
  weak:source.rubble1058,search:source.rubbleSearch,traits:[...source.traits]});
 const before=view(),result=R.playCard(g,'Elara',{cardId:'H003-015',cardUid:'extra',tileKey:'1,0',mode:'heal'});
 const failures={unaffordable:/needs 1 additional Action/,Rooted:/cannot Move while Rooted/,'blocked route':/connected revealed Location/};
 if(failures[scenario]){
  assert.match(result.error,failures[scenario]);
  assert.deepEqual(view(),before);
  return;
 }
 assert.equal(result.error,undefined);
 assert.deepEqual(result.enemyEntries1074,[{hero:'Elara',fromKey:'0,0',toKey:'1,0'}]);
 assert.deepEqual(view(),{x:1,y:0,hp:before.hp+1,actions:0,prepared:false,
  hand:[],discard:['extra'],weak:undefined,search:undefined,traits:['Underground','Mine']});
});
for(const scenario of ['paid while Engaged','unaffordable','blocked route','Rooted','prepared'])
test(`Grapple Launcher and SD058 shared Rubble: ${scenario}`,()=>{
 const g=game(),source=g.tiles['0,0'];
 g.partyHeroes=['Mira','Aldric'];g.activeHero='Mira';g.campaign.currentQuest='Q009';
 const b=g.heroRuntimeStates.Mira={x:0,y:0,hp:5,maxHp:10,actions:2,conditions:[],discard:[],
  hand:[{id:'H010-015',uid:'held-grapple',name:'Grapple Launcher',speed:'Action',cost:1}]};
 Object.assign(source,{id:'L018',name:'Abandoned Mine',terrain:'Mine',traits:['Underground','Mine','Difficult Terrain'],
  rubble1058:true,rubbleSearch:true,rubbleIntroducedDifficultTerrain1058:true,enemies:[{id:'E001',hp:5}]});
 Object.assign(g.tiles['1,0'],{id:'L026',name:'Crystal Cavern',terrain:'Cave',visited:true});
 if(scenario==='unaffordable'||scenario==='prepared')b.actions=1;
 if(scenario==='prepared')b.difficultPrepared=true;
 if(scenario==='blocked route')source.edges.E={open:true,blocked:true};
 if(scenario==='Rooted')b.conditions=['Rooted'];
 const view=()=>({x:b.x,y:b.y,hp:b.hp,actions:b.actions,prepared:!!b.difficultPrepared,
  hand:b.hand.map(card=>card.uid),discard:b.discard.map(card=>card.uid),rocketBonus:b.rocketBootsBonus1068,
  weak:source.rubble1058,search:source.rubbleSearch,traits:source.traits,enemyHealth:source.enemies[0].hp});
 const before=view(),result=R.playCard(g,'Mira',{cardId:'H010-015',cardUid:'held-grapple',tileKey:'1,0'});
 const failures={unaffordable:/needs 1 additional Action/,'blocked route':/connected revealed Location/,Rooted:/cannot Move while Rooted/};
 if(failures[scenario]){
  assert.match(result.error,failures[scenario]);assert.deepEqual(view(),before);
  return;
 }
 assert.equal(result.error,undefined);
 assert.deepEqual(result.enemyEntries1074,[{hero:'Mira',fromKey:'0,0',toKey:'1,0'}]);
 assert.deepEqual(view(),{...before,x:1,actions:0,prepared:false,hand:[],discard:['held-grapple'],
  weak:undefined,search:undefined,traits:['Underground','Mine']});
 assert.ok(g.adventureLog.some(line=>line==='Grapple Launcher: Mira moves to Crystal Cavern.'));
});
test('Wings of Mercy: moves while Engaged, heals only chosen destination ally and Consecrates destination',()=>{
 const g=elaraCard('H003-017');g.hero.x=1;g.tiles['0,0'].enemies=[{hp:5}];
 const r=R.playCard(g,'Elara',{cardId:'H003-017',tileKey:'1,0',mode:'heal',healHero:'Aldric'});
 assert.equal(r.error,undefined);assert.equal(g.hp,7);assert.equal(g.heroRuntimeStates.Elara.hp,5);assert.equal(g.heroRuntimeStates.Elara.x,1);assert.equal(g.heroRuntimeStates.Elara.actions,1);assert.equal(g.tiles['1,0'].consecratedBy,'Elara');
});
for(const scenario of ['heal','cleanse','unaffordable','blocked route'])test(`Wings of Mercy and SD058 shared Rubble: ${scenario}`,()=>{
 const g=elaraCard('H003-017'),b=g.heroRuntimeStates.Elara,mine=g.tiles['0,0'],destination=g.tiles['1,0'];
 Object.assign(mine,{id:'L018',name:'Abandoned Mine',terrain:'Mine',traits:['Underground','Mine','Difficult Terrain'],
  rubble1058:true,rubbleSearch:true,rubbleIntroducedDifficultTerrain1058:true,enemies:[{id:'E001',hp:5}]});
 Object.assign(destination,{id:'L026',name:'Crystal Cavern',terrain:'Cave',visited:true});
 g.hero.x=1;g.conditions=['Bleeding','Poisoned'];g.partyHeroes.push('Lyra');
 g.lyra={hp:5,maxHp:10,x:1,y:0,conditions:['Burning','Rooted']};
 b.actions=scenario==='unaffordable'?2:3;
 if(scenario==='blocked route')mine.edges.E={open:true,blocked:true};
 const view=()=>({position:[b.x,b.y],hp:b.hp,actions:b.actions,hand:b.hand.map(card=>card.uid),discard:b.discard.map(card=>card.uid),
  allyHealth:g.hp,allyConditions:[...g.conditions],lyraHealth:g.lyra.hp,lyraConditions:[...g.lyra.conditions],
  weak:mine.rubble1058,rubble:mine.rubbleSearch,traits:mine.traits,hostile:mine.enemies[0].hp,
  ground:destination.consecratedAuthority33627});
 const before=view(),mode=scenario==='cleanse'?'cleanse':'heal';
 const selection=mode==='cleanse'?{cleanse:{Aldric:'Poisoned',Lyra:'Burning'}}:{healHero:'Aldric'};
 const result=R.playCard(g,'Elara',{cardId:'H003-017',cardUid:'extra',tileKey:'1,0',mode,...selection});
 if(scenario==='unaffordable'||scenario==='blocked route'){
  assert.match(result.error,scenario==='unaffordable'?/needs 1 additional Action/:/connected revealed Location/);
  assert.deepEqual(view(),before);return;
 }
 assert.equal(result.error,undefined);
 const ground=destination.consecratedAuthority33627;
 assert.equal(ground.owner,'Elara');assert.equal(ground.cardId,'H003-017');assert.equal(ground.active,true);
 const effects=mode==='heal'?{allyHealth:before.allyHealth+2}:{allyConditions:['Bleeding'],lyraConditions:['Rooted']};
 assert.deepEqual(view(),{...before,position:[1,0],actions:0,hand:[],discard:['extra'],...effects,
  weak:undefined,rubble:undefined,traits:['Underground','Mine'],ground});
 assert.equal(R.expireOnHeroStart(g,'Aldric',{token:'other-turn'}).expired,0);
 assert.equal(R.expireOnHeroStart(g,'Elara',{token:'next-elara-turn'}).expired,1);
 assert.equal(R.consecrated(g,'1,0'),false);
});
test('Wings of Mercy: cleanse removes one selected Condition per destination ally',()=>{
 const g=elaraCard('H003-017');g.hero.x=1;g.conditions=['Bleeding','Poisoned'];
 const r=R.playCard(g,'Elara',{cardId:'H003-017',tileKey:'1,0',mode:'cleanse',cleanse:{Aldric:'Poisoned'}});assert.equal(r.error,undefined);assert.deepEqual(g.conditions,['Bleeding']);assert.equal(g.hp,5);
});
test('Wings of Mercy cannot skip a destination ally who has a removable Condition',()=>{
 const g=elaraCard('H003-017');
 g.hero.x=1;g.conditions=['Bleeding','Poisoned'];
 g.partyHeroes.push('Lyra');g.lyra={x:1,y:0,hp:6,conditions:['Burning','Rooted']};
 const before=JSON.stringify(g),args={cardId:'H003-017',tileKey:'1,0',mode:'cleanse'};
 assert.match(R.playCard(g,'Elara',{...args,cleanse:{Aldric:'Poisoned'}}).error,/each allied Hero/);
 assert.equal(JSON.stringify(g),before);
 assert.equal(R.playCard(g,'Elara',{...args,cleanse:{Aldric:'Poisoned',Lyra:'Burning'}}).error,undefined);
 assert.deepEqual(g.conditions,['Bleeding']);
 assert.deepEqual(g.lyra.conditions,['Rooted']);
 assert.equal(g.heroRuntimeStates.Elara.actions,1);
 assert.equal(R.consecrated(g,'1,0'),true);
 assert.equal(R.expireOnHeroStart(g,'Aldric',{token:'other-turn'}).expired,0);
 assert.equal(R.consecrated(g,'1,0'),true);
 assert.equal(R.expireOnHeroStart(g,'Elara',{token:'next-elara-turn'}).expired,1);
 assert.equal(R.consecrated(g,'1,0'),false);
});
test('Support card: Divine Grace is a separate acting-Hero recipient choice for the printed 1 Health',()=>{
 const g=elaraCard('H003-013');delete g.heroRuntimeStates.Elara.supportInnateRound;
 const r=R.playCard(g,'Elara',{cardId:'H003-013',selections:[{hero:'Elara',options:['heal']}],graceHero:'Aldric'});assert.equal(r.error,undefined);assert.equal(g.heroRuntimeStates.Elara.hp,6);assert.equal(g.hp,6);assert.equal(g.heroRuntimeStates.Elara.supportInnateRound,1);
});

test('H003-012 Bless pays the exact card for zero, one, or two local allies and draws only on Consecrated ground',()=>{
 const S=require('../public/status-rules-33627.js');
 for(const [targets,holy] of [[[],false],[[],true],[['Aldric'],false],[['Aldric','Lyra'],true]]){
  const g=elaraCard('H003-012'),elara=R.body(g,'Elara');
  const selected=elara.hand[0],other={...selected,uid:'other-bless'},top={id:'H003-001',uid:'actual-top'},bottom={id:'H003-002',uid:'second-card'};
  g.partyHeroes.push('Lyra','Rowan');
  g.lyra={x:0,y:0,hp:5,conditions:[]};g.heroRuntimeStates.Rowan={x:1,y:0,hp:5,conditions:[]};
  elara.hand.unshift(other);elara.deck=[top,bottom];
  g.tiles['0,0'].consecratedUntilRound=holy?g.round:0;
  const args={cardId:selected.id,cardUid:selected.uid,targets};
  for(const invalid of [{cardUid:undefined},{cardUid:other.uid+'-missing'},{targets:['Elara']},{targets:['Rowan']},
   {targets:['Aldric','Aldric']},{targets:['Aldric','Lyra','Rowan']},{targets:'Aldric'}]){
   const snapshot=structuredClone(g);
   assert.ok(R.playCard(g,'Elara',{...args,...invalid}).error);
   assert.deepEqual(g,snapshot);
  }
  const result=R.playCard(g,'Elara',args);
  assert.deepEqual(result,{...args,cost:1,drawn:Number(holy),graceHero:null,graceHeal:0,pendingChoices:false,enemyEntries1074:[]});
  assert.deepEqual(elara.hand,holy?[other,top]:[other]);assert.deepEqual(elara.deck,holy?[bottom]:[top,bottom]);
  assert.deepEqual(elara.discard,[selected]);assert.equal(elara.actions,2);
  for(const target of g.partyHeroes)assert.equal(S.has(R.body(g,target),'Inspired'),targets.includes(target));
 }
});

test('H003-012 Bless triggers Divine Grace once in a Round and never redraws its own pending discard',()=>{
 const S=require('../public/status-rules-33627.js'),g=elaraCard('H003-012'),elara=R.body(g,'Elara');
 const first=elara.hand[0],second={...first,uid:'second-bless'};
 elara.hand.push(second);g.levels={Elara:3};delete elara.supportInnateRound;
 const initial=structuredClone(g);
 assert.match(R.playCard(g,'Elara',{cardId:first.id,cardUid:first.uid,targets:[]}).error,/Divine Grace/);
 assert.deepEqual(g,initial);
 const firstResult=R.playCard(g,'Elara',{cardId:first.id,cardUid:first.uid,targets:[],graceHero:'Aldric'});
 assert.equal(firstResult.graceHeal,2);assert.equal(g.hp,7);assert.equal(S.has(g,'Inspired'),true);
 assert.equal(elara.supportInnateRound,1);
 elara.discard=[];elara.deck=[];g.tiles['0,0'].consecratedUntilRound=1;
 const secondResult=R.playCard(g,'Elara',{cardId:second.id,cardUid:second.uid,targets:[],graceHero:'Elara'});
 assert.equal(secondResult.graceHeal,0);assert.equal(secondResult.drawn,0);
 assert.deepEqual(elara.hand,[]);assert.deepEqual(elara.discard,[second]);assert.equal(elara.actions,1);
});
test('Shepherd entry: both Foggy Meadow choices and movement passives apply once in shared state',()=>{
 const g=game();g.tiles['1,0'].id='L043';R.playCard(g,'Elara',{...shepherd('Aldric'),entryChoices:{Elara:{fog:'Hidden'},Aldric:{fog:'Armor'}}});assert.deepEqual(g.heroRuntimeStates.Elara.conditions,['Hidden']);assert.equal(g.locationArmorBuff,1);assert.equal(g.heroRuntimeStates.Elara.equipmentLoot33612.moveCount,1);assert.equal(g.equipmentAutoHit33613.movedRound.Aldric,1);
});
test('Shepherd entry: Asha Spirit Passage draws for both Heroes, once each per Round',()=>{
 const g=game();g.partyHeroes.push('Asha');g.heroRuntimeStates.Asha={x:0,y:0,hp:8};g.levels={Asha:5};g.asc329={totem:{'1,0':1}};g.heroDeck=[{uid:'aldric-draw'}];g.heroRuntimeStates.Elara.deck=[{uid:'elara-draw'}];
 R.playCard(g,'Elara',shepherd('Aldric'));assert.equal(g.heroHand[0].uid,'aldric-draw');assert.equal(g.heroRuntimeStates.Elara.hand[0].uid,'elara-draw');assert.equal(g.heroAbilityRuntime3362.round['Asha::Spirit Passage:Elara'],1);assert.equal(g.heroAbilityRuntime3362.round['Asha::Spirit Passage:Aldric'],1);
});
test('Shepherd entry: exact actor receipt is required and ordinary snapshots cannot erase it',()=>{
 const g=game();g.tiles['1,0'].enc=true;g.encDeck=[{id:'EN001'}];const r=R.playCard(g,'Elara',shepherd('Aldric'),{commandId:'card-1'});assert.equal(r.entryReceipt.actor,'Elara');assert.ok(R.completeEntry(g,'Elara',{tileKey:'0,0'}).error);assert.ok(R.completeEntry(g,'Elara',{tileKey:'1,0',entryId:'wrong'}).error);assert.ok(R.completeEntry(g,'Elara',{tileKey:'1,0'}).error);
 const stale=game();R.preserveCanonical(g,stale);assert.equal(stale.healingEntries33627.Elara.id,'card-1');assert.equal(R.completeEntry(g,'Elara',{tileKey:'1,0'},{authoritativeFirstVisit:true}).completed,true);assert.equal(g.healingEntries33627.Elara,undefined);
});
test('Divine Communion Inspired sets the legacy attack-consumer flags for Aldric and Lyra',()=>{
 const g=elaraCard('H003-014');g.partyHeroes.push('Lyra');g.lyra={x:0,y:0,hp:5,maxHp:8,conditions:[]};
 const r=R.playCard(g,'Elara',{cardId:'H003-014',selections:[{hero:'Elara',options:['inspired']},{hero:'Aldric',options:['inspired']},{hero:'Lyra',options:['inspired']}]});assert.equal(r.error,undefined);assert.equal(g.inspired,true);assert.equal(g.lyra.inspired,true);
});
test('Improved Divine Grace unlocks at Elara level 3 and Blessed Presence at level 2, once per Round',()=>{
 for(const [level,expected, inspired]of [[1,6,false],[2,6,true],[3,7,true]]){
  const g=elaraCard('H003-013');g.levels={Elara:level};delete g.heroRuntimeStates.Elara.supportInnateRound;
  R.playCard(g,'Elara',{cardId:'H003-013',selections:[{hero:'Elara',options:['cleanse']}],graceHero:'Aldric'});assert.equal(g.hp,expected);assert.equal(!!g.inspired,inspired);
  if(inspired)assert.equal(g.heroAbilityRuntime3362.round['Elara::Blessed Presence'],1);
 }
});
test('Fatal Tempest entry leaves a correct Lost fate and creates no unfinishable entry receipt',()=>{
 const g=elaraCard('H003-015');g.heroRuntimeStates.Elara.hp=1;g.campaign.currentQuest='Q055';g.campaign.c5Doomtide=6;g.tiles['1,0'].terrain='Coast';g.tiles['1,0'].enc=true;
 const r=R.playCard(g,'Elara',{cardId:'H003-015',tileKey:'1,0',mode:'cleanse'},{random:()=>0});assert.equal(g.heroRuntimeStates.Elara.hp,0);assert.equal(g.campaign.heroFates.Elara.status,'Lost');assert.equal(r.entryReceipt,null);assert.equal(g.healingEntries33627?.Elara,undefined);
});
test('Canonical compatibility merge preserves only consumed receipts, while allowing one-use Armor to clear',()=>{
 const current=game();current.equipped.Elara={Accessory:['EQ142']};R.playCard(current,'Elara',shepherd('Aldric'));current.heroRuntimeStates.Elara.supportInnateRound=1;current.oathboundRound=1;
 const next=JSON.parse(JSON.stringify(current));delete next.heroRuntimeStates.Elara.supportInnateRound;delete next.oathboundRound;delete next.heroRuntimeStates.Elara.equipmentLoot33612['eq142:round'];delete next.equipmentLoot33612.steadfastPrayerRound;
 current.heroAbilityRuntime3362.round['Elara::Blessed Presence']=1;next.heroAbilityRuntime3362.round={};R.preserveCanonical(current,next);
 assert.equal(next.heroRuntimeStates.Elara.supportInnateRound,1);assert.equal(next.oathboundRound,1);assert.equal(next.heroRuntimeStates.Elara.equipmentLoot33612['eq142:round'],1);assert.equal(next.heroAbilityRuntime3362.round['Elara::Blessed Presence'],1);assert.equal(next.equipmentLoot33612.steadfastPrayerRound,undefined);
});

test('Spirit Wolf uses workbook 3 Health, 0 Armor and expires with its source encounter without resurrection',()=>{
 const g=wolf();g.activeEncounter320={id:'EN001',token:'encounter-one'};R.playCard(g,'Thorne',summon);
 const piece=g.heroCreatedPieces3294[0];assert.equal(piece.hp,3);assert.equal(piece.maxHp,3);assert.equal(piece.armor,0);
 R.reconcile(g);assert.equal(g.heroCreatedPieces3294.length,1);
 g.activeEncounter320=null;R.reconcile(g);assert.equal(g.heroCreatedPieces3294.length,0);assert.equal(g.heroRuntimeStates.Thorne.spiritWolf32526,undefined);
 R.reconcile(g);assert.equal(g.heroCreatedPieces3294.length,0);
});
test('Spirit Wolf migration preserves damage while using the workbook maximum',()=>{
 const g=wolf();g.heroRuntimeStates.Thorne.spiritWolf32526={x:0,y:0,hp:1};R.reconcile(g);assert.equal(g.heroCreatedPieces3294[0].hp,1);assert.equal(g.heroCreatedPieces3294[0].maxHp,3);
});

test('Turret remains stationary after canonical encounter closure and retains its shot receipt',()=>{
 const C=require('../server/encounter-completion-rules-33627.js'),g=wolf();
 g.partyHeroes.push('Mira');
 g.heroRuntimeStates.Mira={x:1,y:0,hp:8,turret:{x:0,y:0,hp:2,pieceId33628:'turret-one'}};
 g.activeEncounter320={id:'EN001',token:'encounter-one'};
 g.tiles['0,0'].enemies[0].encounterToken='encounter-one';
 const turret={id:'turret-one',type:'turret',owner:'Mira',hp:2,maxHp:4,armor:1,locationKey:'0,0',data:{encounterToken:'encounter-one',firedToken:'round:1'}};
 g.heroCreatedPieces3294=[turret];
 const before=C.capture(g);
 g.tiles['0,0'].enemies=[];
 assert.equal(C.closeDefeated(g,before,{actor:'Mira',applied:[{enemyId:'enemy-1',removed:true,hpBefore:6,hpAfter:0}]}).closed,true);
 const loaded=structuredClone(g);
 loaded.activeEncounter320={id:'EN001',token:'encounter-two'};
 R.reconcile(loaded);
 assert.deepEqual(loaded.heroCreatedPieces3294,[turret]);
 assert.match(R.fireTurret(loaded,'Mira',{pieceId:'turret-one',enemyId:'enemy-two'}).error,/already fired/);
});

test('Turret cleanup removes a defeated piece and its old alias before another placement',()=>{
 const g=wolf();
 g.partyHeroes.push('Mira');
 const mira=g.heroRuntimeStates.Mira={x:0,y:0,hp:8,actions:3,hand:[{id:'H010-009',uid:'new-turret',cost:2}],discard:[],turret:{x:0,y:0,hp:4,pieceId33628:'destroyed'}};
 g.heroCreatedPieces3294=[{id:'destroyed',type:'turret',owner:'Mira',hp:0,locationKey:'0,0'}];
 R.reconcile(g);
 R.reconcile(g);
 assert.deepEqual(g.heroCreatedPieces3294,[]);
 assert.equal(mira.turret,undefined);
 const result=R.playCard(g,'Mira',{cardId:'H010-009',cardUid:'new-turret'});
 assert.equal(result.error,undefined);
 assert.notEqual(result.pieceId,'destroyed');
 assert.equal(g.heroCreatedPieces3294[0].hp,4);
});

test('canonical encounter closure removes its Spirit Wolf before a stale snapshot can restore it',()=>{
 const C=require('../server/encounter-completion-rules-33627.js'),g=wolf();
 g.activeEncounter320={id:'EN001',token:'encounter-one'};g.tiles['0,0'].enemies[0].encounterToken='encounter-one';
 R.playCard(g,'Thorne',summon);const stale=JSON.parse(JSON.stringify(g)),before=C.capture(g);g.tiles['0,0'].enemies=[];
 assert.equal(C.closeDefeated(g,before,{actor:'Thorne',applied:[{enemyId:'enemy-1',removed:true,hpBefore:4,hpAfter:0}]}).closed,true);
 assert.equal(g.heroCreatedPieces3294.length,0);assert.equal(g.heroRuntimeStates.Thorne.spiritWolf32526,undefined);
 C.preserve(g,stale);R.preserveCanonical(g,stale);R.reconcile(stale);assert.equal(stale.heroCreatedPieces3294.length,0);
});

const veteranCard={id:'H001-018',uid:'veteran-physical',name:"Veteran's Resolve",cost:1,speed:'Action'};
const discardedGrant={id:'H001-013',uid:'coord-physical',name:'Coordinated Strike',cost:2,speed:'Action'};
const veteran={cardId:veteranCard.id,cardUid:veteranCard.uid};
function veteranGame(){
 return {...game(),activeHero:'Aldric',actions:3,difficultPrepared:true,heroHand:[{...veteranCard}],heroDiscard:[{...discardedGrant}],
  conditions:[{id:'SE008'},'Bleeding'],inspired:true,stealth:true};
}
for(const condition of ['SE008','Inspired','Stealth'])test(`Veteran’s Resolve removes exactly the selected ${condition} and retires its duration`,()=>{
 const g=veteranGame(),S=require('../public/status-rules-33627.js'),name=S.name(condition);
 g.statusDurations33628={Vulnerable:{round:1},Bleeding:{round:1},Inspired:{round:1},Stealth:{round:1}};
 assert.deepEqual(R.veteransResolveConditions(g),['Vulnerable','Bleeding','Inspired','Stealth']);
 assert.deepEqual(R.playCard(g,'Aldric',{...veteran,condition}),{cardId:veteran.cardId,cost:1,removed:name});
 assert.equal(g.actions,2);assert.deepEqual(g.heroHand,[]);assert.deepEqual(g.heroDiscard,[discardedGrant,veteranCard]);
 assert.equal(g.difficultPrepared,false);assert.equal(g.statusDurations33628[name],undefined);
 assert.equal(S.has(g,'Bleeding'),true);assert.ok(g.statusDurations33628.Bleeding);
 assert.equal(g.inspired,condition!=='Inspired');assert.equal(g.stealth,condition!=='Stealth');
 assert.equal(S.has(g,'Vulnerable'),condition!=='SE008');
});
test('Veteran’s Resolve recovers one exact Hero Deck card at the 1-Action Leyline minimum without removing a Condition',()=>{
 const g=veteranGame();g.nextCardDiscount=1;g.leylineDiscount32517=true;
 const older={...discardedGrant,uid:'other-physical'};
 g.heroDiscard.unshift(older);
 assert.deepEqual(R.playCard(g,'Aldric',{...veteran,recoverUid:discardedGrant.uid}),{cardId:veteran.cardId,cost:1,recoveredUid:discardedGrant.uid});
 assert.deepEqual(g.heroHand,[discardedGrant]);assert.deepEqual(g.heroDiscard,[older,veteranCard]);
 assert.equal(g.actions,2);assert.equal(g.nextCardDiscount,0);assert.equal(g.leylineDiscount32517,false);
 assert.deepEqual(g.conditions,[{id:'SE008'},'Bleeding']);assert.equal(g.inspired,true);assert.equal(g.stealth,true);
});
test('Veteran’s Resolve keeps the card and Actions on cancel, stale selection, special cure and illegal spend',()=>{
 const g=veteranGame();g.conditions.push('Frozen','Cursed','Infected','Wound');
 assert.deepEqual(R.veteransResolveConditions(g),['Inspired','Stealth']);
 for(const args of [veteran,{...veteran,condition:'Frozen'},{...veteran,condition:'Cursed'},{...veteran,condition:'Bleeding'},
  {...veteran,condition:'Hidden'},{...veteran,condition:'Wound'},{...veteran,recoverUid:'not-discarded'},
  {...veteran,condition:'Stealth',recoverUid:discardedGrant.uid}]){
  const before=structuredClone(g);assert.ok(R.playCard(g,'Aldric',args).error);assert.deepEqual(g,before);
 }
 g.attackOnlyActions=3;
 const before=structuredClone(g);assert.match(R.playCard(g,'Aldric',{...veteran,condition:'Stealth'}).error,/general Action/);
 assert.deepEqual(g,before);
});

const S=require('../public/status-rules-33627.js');
const world=require('../public/enemy-world-v1074.js');
for(const {hero,id,name,prefix,benefit} of [
 {hero:'Aldric',id:'H001-015',name:'Tactical Advance',prefix:'hero',benefit:'armor'},
 {hero:'Lyra',id:'H002-015',name:'Shadowstep',prefix:'lyra',benefit:'stealth'},
]){
 function setup(){
  const g=game(),card={id,name,uid:`held-${id}`,cost:1};
  Object.assign(g,{activeHero:hero,partyHeroes:['Aldric','Lyra'],actions:3,lyra:{x:0,y:0,hp:8,actions:3,conditions:[]},
   [prefix+'Hand']:[card],[prefix+'Deck']:[{id:hero==='Aldric'?'H001-001':'H002-001',uid:'draw-this'}],[prefix+'Discard']:[]});
  g.tiles['1,0'].visited=true;
  return {g,card,args:{cardId:id,cardUid:card.uid,tileKey:'1,0'}};
 }
 for(const mode of [benefit,'draw'])test(`${name} ${mode}: moves first, pays the exact held copy once, and preserves the chosen effect`,()=>{
  const {g,card,args}=setup();
  const move=R.playCard(g,hero,args,{commandId:`move-${id}`});
  assert.equal(move.error,undefined);
  assert.equal(move.cost,1);assert.equal(R.position(g,hero).x,1);assert.equal(R.body(g,hero).actions,2);
  assert.deepEqual(g[prefix+'Hand'],[]);assert.deepEqual(g[prefix+'Discard'],[]);
  assert.equal(S.tacticalAdvanceArmor1061(g,'Aldric'),0);
  assert.equal(S.has(g.lyra,'Stealth'),false);
  const loaded=structuredClone(g),offer=R.passiveChoices(loaded,hero)[0];
  assert.equal(R.hasPending(loaded,hero),true);
  assert.ok(R.resolveChoice(loaded,hero,{choiceId:offer.id,accept:false}).error);
  assert.ok(R.resolveChoice(loaded,hero,{choiceId:offer.id,mode:'both'}).error);
  const resolution=R.resolveChoice(loaded,hero,{choiceId:offer.id,mode});
  assert.equal(resolution.error,undefined);assert.equal(resolution.benefit,mode);
  assert.deepEqual(loaded[prefix+'Discard'],[card]);assert.equal(R.body(loaded,hero).actions,2);
  assert.deepEqual(loaded[prefix+'Hand'].map(row=>row.uid),mode==='draw'?['draw-this']:[]);
  assert.equal(S.tacticalAdvanceArmor1061(loaded,'Aldric'),mode==='armor'?1:0);
  assert.equal(S.has(loaded.lyra,'Stealth'),mode==='stealth');
  assert.ok(R.resolveChoice(loaded,hero,{choiceId:offer.id,mode}).error);
  if(mode==='armor'){
   assert.equal(S.recordDefensiveSlash1061(loaded,'slash','attack'),true);
   S.heroStart(loaded,'Lyra',{token:'other-turn'});assert.equal(S.tacticalAdvanceArmor1061(loaded,'Aldric'),1);
   assert.equal(S.defensiveSlashArmor1061(loaded,'Aldric'),1);
   S.heroStart(loaded,'Aldric',{token:'next-aldric-turn'});assert.equal(S.tacticalAdvanceArmor1061(loaded,'Aldric'),0);
  }
  if(mode==='stealth'){
   assert.equal(S.canEnemyTarget(loaded,'Lyra'),false);
   S.breakConcealment(loaded.lyra);assert.equal(S.has(loaded.lyra,'Stealth'),false);
  }
 });
 test(`${name} refuses hidden destinations, Engagement, Rooted, wrong physical cards and unpaid Difficult Terrain`,()=>{
  for(const configure of [
   g=>{g.tiles['1,0'].revealed=false},g=>{g.tiles['1,0'].edges={}},
   g=>{g.tiles['0,0'].enemies=[{id:'E001',hp:2}]},g=>{R.body(g,hero).conditions=['Rooted']},
   g=>{g[prefix+'Hand']=[{id,uid:'different'}]},
   g=>{g.tiles['0,0'].traits=['Difficult Terrain'];R.body(g,hero).actions=1},
  ]){
   const {g,args}=setup();configure(g);world.state(g);const initial=structuredClone(g);
   assert.ok(R.playCard(g,hero,args).error);assert.deepEqual(g,initial);
  }
  const {g,args}=setup();g.tiles['0,0'].traits=['Difficult Terrain'];
  assert.equal(R.playCard(g,hero,args).cost,2);
  assert.equal(R.body(g,hero).actions,1);
 });
}

function createOpeningGame(concealment=[]){
 const g=game(),card={id:'H002-013',uid:'lyra-real-opening',name:'Create Opening',cost:1};
 g.activeHero='Lyra';g.partyHeroes=['Aldric','Lyra'];
 g.lyra={x:0,y:0,hp:8,actions:3,conditions:concealment};
 g.lyraHand=[card];g.lyraDeck=[{id:'H002-001',uid:'draw-one'},{id:'H002-002',uid:'leave'}];g.lyraDiscard=[];
 g.tiles['0,0'].enemies=[{id:'E001',roomEnemyId3301:'chosen',name:'Goblin Raider',hp:6,conditions:[]},
  {id:'E002',roomEnemyId3301:'other',name:'Goblin Scout',hp:5,conditions:[]}];
 g.tiles['1,0'].enemies=[{id:'E001',roomEnemyId3301:'remote',name:'Goblin Raider',hp:6,conditions:[]}];
 return {g,card,args:{cardId:card.id,cardUid:card.uid,enemyId:'chosen'}};
}
for(const [name,conditions,legacy,drawn] of [
 ['visible',[],false,0],['Hidden only',['Hidden'],false,0],['canonical Stealth',['Stealth'],false,1],['restored legacy Stealth',[],true,1],
])test(`Create Opening chooses one local Enemy and draws exactly one card only with ${name}`,()=>{
 const {g,card,args}=createOpeningGame(conditions);g.lyra.stealth=legacy;
 const result=R.playCard(g,'Lyra',args);
 assert.match(result.enemyId,/chosen/);assert.equal(result.cost,1);assert.equal(result.drawn,drawn);
 const [chosen,other]=g.tiles['0,0'].enemies;
 assert.equal(S.has(chosen,'Exposed'),true);assert.equal(S.has(other,'Exposed'),false);
 assert.equal(S.has(g.tiles['1,0'].enemies[0],'Exposed'),false);
 assert.equal(chosen.hp,6);assert.equal(g.lyra.actions,2);
 assert.deepEqual(g.lyraDiscard,[card]);assert.deepEqual(g.lyraHand.map(row=>row.uid),drawn?['draw-one']:[]);
 assert.deepEqual(g.lyra.conditions,conditions);assert.equal(g.lyra.stealth,legacy);
 assert.equal(S.expire(chosen,'round',{round:3}).length,0);
 assert.equal(S.has(chosen,'Exposed'),true);
 assert.ok(R.playCard(g,'Lyra',args).error);assert.equal(g.lyra.actions,2);
});

test('Create Opening rejects remote, concealed, defeated and forged targets or payment before mutating',()=>{
 for(const apply of [
  (_,args)=>{args.enemyId='remote'},(_,args)=>{args.cardUid='fake-copy'},
  g=>{g.tiles['0,0'].enemies[0].conditions=['Hidden']},g=>{g.tiles['0,0'].enemies[0].hp=0},
  g=>{g.lyra.attackOnlyActions=3},g=>{g.activeHero='Aldric'},g=>{g.lyra.conditions=['Stunned']},
 ]){
  const {g,args}=createOpeningGame();apply(g,args);world.state(g);const before=structuredClone(g);
  assert.ok(R.playCard(g,'Lyra',args).error);assert.deepEqual(g,before);
 }
});

test('Create Opening resolves the Stealth draw when Ward prevents Exposed and cannot redraw its own unresolved copy',()=>{
 const {g,args}=createOpeningGame(['Stealth']),enemy=g.tiles['0,0'].enemies[0];enemy.conditions=['Ward'];
 assert.equal(R.playCard(g,'Lyra',args).drawn,1);assert.deepEqual(enemy.conditions,[]);
 const empty=createOpeningGame(['Stealth']);empty.g.lyraDeck=[];
 assert.equal(R.playCard(empty.g,'Lyra',empty.args).drawn,0);
 assert.equal(empty.g.lyraDiscard[0].uid,empty.card.uid);
});

function rallyGame(){
 const g=game(),card={id:'H001-012',uid:'physical-rally',name:'Rally',cost:1};
 Object.assign(g,{activeHero:'Aldric',partyHeroes:['Aldric','Lyra','Elara','Rowan'],
  actions:3,lyra:{x:0,y:0,hp:8,actions:0,conditions:['Stunned']},heroHand:[card],heroDiscard:[]});
 g.heroRuntimeStates.Rowan={x:1,y:0,hp:10,actions:0,conditions:[]};
 return {g,card,args:{cardId:card.id,cardUid:card.uid,targets:['Lyra','Elara']}};
}

test('Rally pays once to cleanse a Stunned recipient instead of inspiring her, and expires only its own Inspired at Aldric’s start',()=>{
 const {g,card,args}=rallyGame(),elara=g.heroRuntimeStates.Elara;
 S.recordApplication(g.lyra,'Stunned',{source:'prior-stun',round:1});
 assert.deepEqual(R.rallyTargets(g),['Aldric','Lyra','Elara']);
 const result=R.playCard(g,'Aldric',args);
 assert.deepEqual(result.effects,[{hero:'Lyra',removed:'Stunned'},{hero:'Elara',inspired:true}]);
 assert.equal(g.actions,2);assert.deepEqual(g.heroHand,[]);assert.deepEqual(g.heroDiscard,[card]);
 assert.equal(S.has(g.lyra,'Stunned'),false);assert.equal(S.has(g.lyra,'Inspired'),false);
 assert.equal(g.lyra.statusDurations33628.Stunned,undefined);
 assert.equal(S.has(elara,'Inspired'),true);assert.equal(S.has(g,'Inspired'),false);
 assert.equal(S.has(g.heroRuntimeStates.Rowan,'Inspired'),false);
 const loaded=JSON.parse(JSON.stringify(g));
 S.heroStart(loaded,'Elara',{token:'recipient-start'});
 assert.equal(S.has(loaded.heroRuntimeStates.Elara,'Inspired'),true);
 S.heroStart(loaded,'Aldric',{token:'aldric-start'});
 assert.equal(S.has(loaded.heroRuntimeStates.Elara,'Inspired'),false);
 assert.ok(R.playCard(loaded,'Aldric',args).error);
});

test('Rally allows one Hero, preserves earlier independent Inspired and never inspires a Stunned target instead of cleansing',()=>{
 const {g,args}=rallyGame(),elara=g.heroRuntimeStates.Elara;
 elara.conditions=['Inspired'];elara.inspired=true;
 S.recordApplication(elara,'Inspired',{source:'prior-inspiration',round:1});
 assert.deepEqual(R.playCard(g,'Aldric',{...args,targets:['Elara']}).effects,[{hero:'Elara',inspired:true}]);
 assert.equal(S.has(g.lyra,'Stunned'),true);
 S.heroStart(g,'Aldric',{token:'first-start'});
 assert.equal(S.has(elara,'Inspired'),true);assert.equal(elara.statusDurations33628.Inspired.sources[0].source,'prior-inspiration');
 const next=rallyGame();next.g.lyra.conditions=['Stunned','Inspired'];next.g.lyra.inspired=true;
 assert.deepEqual(R.playCard(next.g,'Aldric',{...next.args,targets:['Lyra','Aldric']}).effects,
  [{hero:'Lyra',removed:'Stunned'},{hero:'Aldric',inspired:true}]);
 assert.equal(S.has(next.g.lyra,'Inspired'),true);assert.equal(next.g.lyra.statusDurations33628?.Inspired,undefined);
 assert.equal(S.has(next.g,'Inspired'),true);
});

test('Rally keeps the held copy, Actions and all recipients unchanged for invalid targets or an ineligible owner',()=>{
 for(const update of [
  (_,args)=>{args.targets=[]},(_,args)=>{args.targets=['Lyra','Lyra']},(_,args)=>{args.targets=['Aldric','Elara','Lyra']},
  (_,args)=>{args.targets=['Lyra','Rowan']},(_,args)=>{args.cardUid='wrong-copy'},
  g=>{g.lyra.hp=0},g=>{g.activeHero='Lyra'},g=>{g.attackOnlyActions=3},
 ]){
  const {g,args}=rallyGame();update(g,args);const snapshot=structuredClone(g);
  assert.ok(R.playCard(g,'Aldric',args).error);assert.deepEqual(g,snapshot);
 }
});

test('Rally keeps the legacy Attack flag backed by its live source at Round rollover until Aldric actually starts',()=>{
 const {g,args}=rallyGame();
 assert.equal(S.rallyInspiration(g),false);
 assert.ok(R.playCard(g,'Aldric',{...args,targets:['Aldric']}).effects[0].inspired);
 g.round++;g.activeHero='Lyra';
 g.inspired=S.rallyInspiration(g);
 assert.equal(g.inspired,true);
 S.heroStart(g,'Lyra',{token:'round-two-lyra'});assert.equal(S.rallyInspiration(g),true);
 S.heroStart(g,'Aldric',{token:'round-two-aldric'});
 assert.equal(S.rallyInspiration(g),false);assert.equal(g.inspired,false);
 g.conditions=['Inspired'];S.recordApplication(g,'Inspired',{source:'different-card'});
 assert.equal(S.rallyInspiration(g),false);
});

function graveMarchGame(){
 const g=game(),board=require('../public/battlefield-support-v1071.js');
 const hero='Mordren',card={id:'H014-010',uid:'grave-march-copy-one',name:'Grave March',cost:1,speed:'Action',category:'Movement'};
 const second={...card,uid:'grave-march-copy-two'};
 Object.assign(g,{activeHero:hero,partyHeroes:[hero,'Aldric'],levels:{Mordren:4,Aldric:1},
  heroRuntimeStates:{[hero]:{x:0,y:0,hp:8,maxHp:8,actions:3,conditions:[],hand:[card,second],discard:[],deck:[]}}});
 g.tiles['0,0'].enemies=[];g.tiles['1,0'].enemies=[];g.tiles['1,0'].visited=true;
 g.tiles['1,0'].edges.E=true;g.tiles['2,0']={...g.tiles['1,0'],edges:{W:true},enemies:[]};
 for(const location of ['0,0','0,0','2,0'])assert.ok(board.place(g,location));
 const [wounded,healthy,remote]=board.pieces(g);board.damage(g,wounded.id,1);
 world.state(g);
 return {g,board,hero,card,second,wounded,healthy,remote,
  args:{cardId:card.id,cardUid:second.uid,tileKey:'1,0',pieceId:healthy.id}};
}

test('Grave March spends one chosen physical card and moves only the selected origin Servant with its Health',()=>{
 const {g,board,hero,card,second,wounded,healthy,remote,args}=graveMarchGame();
 const unit=R.body(g,hero),result=R.playCard(g,hero,args),chosen={id:healthy.id,from:'0,0',to:'1,0',hp:2};
 assert.equal(result.error,undefined);assert.equal(result.cost,1);assert.deepEqual(result.servant,chosen);
 assert.deepEqual(result.moved,[hero]);assert.equal(unit.x,1);assert.equal(unit.actions,2);
 assert.deepEqual(unit.hand,[card]);assert.deepEqual(unit.discard,[second]);
 assert.equal(result.pendingChoices,false);assert.equal(R.hasPending(g,hero),false);
 assert.deepEqual(board.pieces(g).map(({id,locationKey,hp})=>[id,locationKey,hp]),
  [[wounded.id,'0,0',1],[healthy.id,'1,0',2],[remote.id,'2,0',2]]);
 const save=structuredClone(g),unitAfter=R.body(save,hero);
 const back=R.playCard(save,hero,{...args,cardUid:card.uid,tileKey:'0,0',pieceId:null});
 assert.equal(back.cost,1);assert.equal(back.servant,undefined);
 assert.deepEqual(board.pieces(save),board.pieces(g));
 assert.equal(unitAfter.x,0);assert.equal(unitAfter.actions,1);assert.deepEqual(unitAfter.discard,[second,card]);
});

test('Grave March preserves cards and Servants on illegal movement or a stale follower choice',()=>{
 for(const change of [
  ({args})=>{args.cardUid='wrong'},({args,remote})=>{args.pieceId=remote.id},({args})=>{args.tileKey='2,0'},
  ({g})=>{g.tiles['1,0'].faceDown=true},({g})=>{g.tiles['1,0'].gateLocked=true},
  ({g})=>{g.blockedConnections={'0,0>1,0':true}},({g})=>{g.tiles['0,0'].edges.E={fractured:true}},
  ({g,hero})=>{R.body(g,hero).conditions=['Rooted']},({g,hero})=>{R.body(g,hero).attackOnlyActions=3},
  ({g})=>{g.tiles['0,0'].enemies=[{id:'E001',hp:2}]},
  ({g,hero})=>{g.tiles['0,0'].traits=['Difficult Terrain'];R.body(g,hero).actions=1},
 ]){
  const example=graveMarchGame();change(example);const {g,hero,args}=example;
  const before=structuredClone(g);
  assert.ok(R.playCard(g,hero,args).error,JSON.stringify(args));assert.deepEqual(g,before);
 }
});

test('Grave March pays the ordinary terrain surcharge and retains a last-Action first entry after save',()=>{
 const {g,board,hero,args,wounded}=graveMarchGame(),unit=R.body(g,hero);
 g.tiles['0,0'].traits=['Difficult Terrain'];unit.actions=2;
 g.tiles['1,0'].visited=false;g.tiles['1,0'].enc=true;g.encDeck=[{id:'EN011'}];
 const result=R.playCard(g,hero,{...args,pieceId:wounded.id},{commandId:'last-action-march'});
 assert.equal(result.cost,2);assert.equal(unit.actions,0);assert.equal(result.servant.hp,1);
 assert.equal(board.pieces(g).find(piece=>piece.id===wounded.id).locationKey,'1,0');
 const loaded=structuredClone(g);
 assert.equal(R.hasPending(loaded,hero),true);
 assert.deepEqual(loaded.healingEntries33627[hero],result.entryReceipt);
 assert.match(R.completeEntry(loaded,hero,{tileKey:'1,0',entryId:result.entryReceipt.id}).error,/First Visit/);
 loaded.tiles['1,0'].visited=true;
 assert.equal(R.completeEntry(loaded,hero,{tileKey:'1,0',entryId:result.entryReceipt.id}).completed,true);
 assert.equal(R.hasPending(loaded,hero),false);
});

for(const [enemyId,wand,marked] of [
 ['E032','equipped',true],['E114','equipped',true],['E109','equipped',false],['E114','carried',false],
])test(`Predator’s Mark uses Lingering Curse against ${enemyId} only with an equipped Wand and eligible Enemy`,()=>{
 const S=require('../public/status-rules-33627.js'),W=require('../public/enemy-world-v1074.js'),g=game();
 const card={id:'H005-007',uid:'exact-mark-copy',name:'Predator’s Mark',speed:'Action',cost:1};
 const target={id:enemyId,name:W.C.byId[enemyId].name,roomEnemyId3301:'exact-enemy',hp:20,max:20,conditions:['Ward']};
 const rowan={hp:6,x:0,y:0,actions:2,conditions:[],hand:[card],deck:[],discard:[]};
 g.partyHeroes=['Rowan'];g.activeHero='Rowan';g.heroRuntimeStates={Rowan:rowan};
 g.equipped.Rowan={Weapon:wand==='equipped'?'EQ073':'EQ045'};
 if(wand==='carried')g.inventory={Rowan:[{kind:'equipment',key:'equipment:EQ073',id:'EQ073',qty:1}]};
 g.tiles['1,0'].enemies.push(target);

 const args={cardId:card.id,cardUid:card.uid,enemyId:target.roomEnemyId3301};
 const result=R.playCard(g,'Rowan',args,{random:()=>0.99});
 assert.equal(result.error,undefined);
 assert.equal(result.marked,marked);
 assert.equal(S.has(target,'Marked'),marked);
 if(enemyId!=='E109')assert.equal(S.has(target,'Ward'),marked);
 assert.equal(rowan.actions,1);
 assert.deepEqual(rowan.hand,[]);
 assert.deepEqual(rowan.discard,[card]);
 assert.equal(target.markedUntilRound,marked?g.round:undefined);
 assert.equal(W.state(g).receipts.wandCurseHex1061,undefined);
 assert.match(R.playCard(g,'Rowan',args).error,/acting Hero’s hand/);
 assert.equal(rowan.actions,1);
});


test('EQ141 earned Spirit Snare marks one physical Enemy, survives load, and spends on the paid Quarterstaff target',()=>{
 const W=require('../public/enemy-world-v1074.js'),g=ashaSupportGame(),asha=R.body(g,'Asha');
 const card={id:'H016-018',uid:'one-physical-snare',cost:1,speed:'Action'};
 const foe=(id,conditions=[])=>({...W.C.get('E001'),roomEnemyId3301:id,hp:12,maxHp:12,conditions});
 const target=foe('marked-raider'),other=foe('other-raider');
 asha.hand=[card];g.equipped.Asha={Weapon:'EQ124',Accessory:['EQ137','EQ141']};
 g.tiles['1,0'].enemies=[target,other];
 const attack={attackerId:'Asha',attackerKind:'hero',isAttack:true,weaponAttack:null,equipmentBasic1061:'EQ124',melee:true,ranged:false};
 const args={cardId:card.id,cardUid:card.uid,enemyId:target.roomEnemyId3301};
 const baseline=structuredClone(g);
 assert.match(R.playCard(g,'Asha',{...args,cardUid:'wrong-copy'}).error,/hand|card/i);
 assert.deepEqual(g,baseline);
 assert.equal(R.playCard(g,'Asha',args).applied,true);
 assert.equal(asha.actions,2);
 assert.deepEqual(asha.discard,[card]);
 assert.deepEqual(target.conditions,['Rooted']);
 assert.deepEqual(g.enemyRules1074.receipts.spiritMark1061,{Asha:{round:1,enemyId:'marked-raider',used:false}});
 assert.equal(W.recordSpiritMark(g,'Asha',other),false);
 const restored=JSON.parse(JSON.stringify(g)),[marked,unmarked]=restored.tiles['1,0'].enemies;
 const basis={minimum:1,withoutBonus:2};
 assert.equal(W.spiritMarkQuote(restored,unmarked,attack,2,basis),null);
 assert.equal(W.spiritMarkQuote(restored,marked,{...attack,attackerId:'Aldric'},2,basis),null);
 assert.equal(W.spiritMarkQuote(restored,marked,{...attack,equipmentRider1061:true},2,basis),null);
 const obsolete=structuredClone(restored);obsolete.round=2;
 assert.equal(W.spiritMarkQuote(obsolete,obsolete.tiles['1,0'].enemies[0],attack,2,basis),null);
 assert.equal(W.recordSpiritMark(obsolete,'Asha',obsolete.tiles['1,0'].enemies[1]),true);
 W.damageEnemy(restored,unmarked,2,attack);
 const quote=W.spiritMarkQuote(restored,marked,attack,2,basis);
 assert.deepEqual(quote,{round:1,enemyId:'marked-raider',math:basis});
 const hit=W.damageEnemy(restored,marked,2+W.roundAttackBonusDamage(2,quote.math),attack,{spiritMarkApplied1061:true});
 assert.equal(hit.damage,3);
 assert.equal(marked.hp,9);
 assert.equal(unmarked.hp,10);
 assert.equal(restored.enemyRules1074.receipts.spiritMark1061.Asha.used,true);
 assert.equal(W.spiritMarkQuote(restored,marked,attack,2,basis),null);
 assert.equal(W.recordSpiritMark(restored,'Asha',unmarked),false);
});

test('EQ141 Spirit Snare does not mark when the Totem is carried, Rooted is prevented, or the old receipt is spent',()=>{
 const W=require('../public/enemy-world-v1074.js');
 for(const when of ['carried','protected','spent']){
  const g=ashaSupportGame(),asha=R.body(g,'Asha');
  const snare={id:'H016-018',uid:'one-physical-snare',cost:1,speed:'Action'};
  const target={...W.C.get('E001'),roomEnemyId3301:'target',hp:8,conditions:when==='protected'?['Ward']:[]};
  asha.hand=[snare];
  g.equipped.Asha={Weapon:'EQ124',Accessory:when==='carried'?[]:['EQ141']};
  g.inventory={Asha:when==='carried'?[{kind:'equipment',id:'EQ141',qty:1}]:[]};
  if(when==='spent')asha.equipmentLoot33612={'eq141:round':g.round};
  g.tiles['1,0'].enemies=[target];
  const paid=R.playCard(g,'Asha',{cardId:snare.id,cardUid:snare.uid,enemyId:'target'});
  assert.equal(paid.cost,1);
  assert.equal(paid.applied,when!=='protected');
  assert.equal(paid.protectionConsumed,when==='protected'?'Ward':undefined);
  assert.equal(g.enemyRules1074?.receipts?.spiritMark1061,undefined);
 }
});


for(const [level,worn] of [[1,true],[1,false],[4,true]])test(`EQ141 Veyra’s paid Curse arms independent target-locked bonuses at level ${level}, worn ${worn}`,()=>{
 const W=require('../public/enemy-world-v1074.js'),S=W.S,g=game();
 const make=(id,conditions=[])=>({...W.C.get('E001'),roomEnemyId3301:id,hp:20,maxHp:20,conditions});
 const marked=make('veyra-marked'),wrong=make('veyra-wrong'),warded=make('veyra-warded',['Ward']);
 const first={id:'H013-009',uid:'curse-one',speed:'Action',cost:1},second={...first,uid:'curse-two'};
 g.activeHero='Veyra';g.partyHeroes=['Veyra','Aldric'];g.levels={Veyra:level};
 g.equipped.Veyra={Weapon:'EQ123',Accessory:worn?['EQ141']:[]};
 g.inventory={Veyra:worn?[]:[{id:'EQ141',kind:'equipment',qty:1}]};
 g.heroRuntimeStates.Veyra={x:0,y:0,hp:8,actions:3,conditions:[],hand:[first,second],discard:[]};
 g.tiles['0,0'].enemies=[marked,wrong,warded];
 const actor=R.body(g,'Veyra'),args={cardId:first.id,cardUid:first.uid,enemyId:marked.roomEnemyId3301};
 const invalid=structuredClone(g);invalid.tiles['0,0'].enemies[0].conditions=['Hidden'];
 const beforeInvalid=structuredClone(invalid);
 assert.match(R.playCard(invalid,'Veyra',args).error,/visible Enemy/);
 assert.deepEqual(invalid,beforeInvalid);
 const prevented=structuredClone(g),paidWard=R.playCard(prevented,'Veyra',{...args,enemyId:warded.roomEnemyId3301});
 assert.equal(paidWard.applied,false);assert.equal(paidWard.protectionConsumed,'Ward');
 assert.deepEqual(prevented.enemyRules1074?.receipts?.maleficHex1061,undefined);
 assert.deepEqual(prevented.enemyRules1074?.receipts?.spiritMark1061,undefined);
 const paid=R.playCard(g,'Veyra',args);
 assert.equal(paid.cost,1);assert.equal(paid.applied,true);assert.equal(actor.actions,2);
 assert.deepEqual(actor.hand,[second]);assert.deepEqual(actor.discard,[first]);
 assert.equal(marked.statusDurations33628.Weakened.source,'H013-009');
 assert.equal(marked.statusDurations33628.Weakened.duration,'Until the end of its next activation.');
 const secondTarget=R.playCard(g,'Veyra',{...args,cardUid:second.uid,enemyId:wrong.roomEnemyId3301});
 assert.equal(secondTarget.applied,true);assert.equal(actor.actions,1);
 const result=JSON.parse(JSON.stringify(g)),[target,unrelated]=result.tiles['0,0'].enemies;
 const attack={attackerId:'Veyra',attackerKind:'hero',isAttack:true,weaponAttack:true,weaponId:'EQ123',equipmentCard1061:'BASIC',
  damageType:'Shadow',melee:true,ranged:false};
 const base=2,basis={withoutBonus:2,minimum:1},hex=level===4?3:2;
 assert.equal(W.spiritMarkQuote(result,unrelated,attack,base,basis),null);
 W.damageEnemy(result,unrelated,base,attack);
 assert.equal(result.enemyRules1074.receipts.maleficHex1061.used,false);
 const quote=W.spiritMarkQuote(result,target,attack,base,basis);
 assert.deepEqual(quote,{round:1,enemyId:target.roomEnemyId3301,totemBonus:Number(worn),maleficBonus:hex,math:basis});
 assert.equal(W.spiritMarkAttackBonus(quote),hex+Number(worn));
 assert.equal(W.damageEnemy(result,target,base+hex+Number(worn),attack,{spiritMarkApplied1061:true}).damage,base+hex+Number(worn));
 assert.equal(result.enemyRules1074.receipts.maleficHex1061.used,true);
 if(worn)assert.equal(result.enemyRules1074.receipts.spiritMark1061.Veyra.used,true);
 assert.equal(W.spiritMarkQuote(result,target,attack,base,basis),null);
 S.start(target,{token:'before-next-activation'});
 assert.ok(S.has(target,'Weakened'));
 S.end(target,{token:'before-next-activation'});
 assert.equal(S.has(target,'Weakened'),false);
});

function miraPhysicalCardGame(id){
 const g=game();g.partyHeroes=['Mira','Aldric'];g.activeHero='Mira';
 const card={id,uid:'physical-mira-card',name:R.CARDS[id].name,cost:R.CARDS[id].cost,speed:'Action'};
 g.heroRuntimeStates.Mira={x:0,y:0,hp:8,actions:3,hand:[card,{id:'H010-009',uid:'physical-turret-card'}],
  deck:[{id:'H010-001',uid:'drawn-first'},{id:'H010-003',uid:'drawn-second'}],discard:[],conditions:[]};
 for(let x=0;x<5;x++){
  g.tiles[x+',0']={name:'Site '+x,revealed:true,edges:{W:x>0,E:x<4},enemies:x<3?[]:[
   {id:'E001',roomEnemyId3301:'range-'+x,hp:12,conditions:[]}]};
 }
 return {g,card,actor:g.heroRuntimeStates.Mira};
}
test('H010-002 Repeating Shot rejects sealed routes and resolves a physical choice only after completion',()=>{
 const {g,card,actor}=miraPhysicalCardGame('H010-002');
 const targets=()=>R.miraTargets(g,'Mira',card.id);
 assert.deepEqual(targets().map(row=>row.d),[3]);
 const [target]=targets();
 g.tiles['1,0'].edges.E={open:true,blocked:true};assert.deepEqual(targets(),[]);
 g.tiles['1,0'].edges.E=true;g.tiles['2,0'].faceDown=true;assert.deepEqual(targets(),[]);
 delete g.tiles['2,0'].faceDown;
 g.tiles['3,0'].enemies[0].conditions=['Hidden'];assert.deepEqual(targets(),[]);
 g.tiles['3,0'].enemies[0].conditions=[];
 assert.match(R.preview(g,'Mira',{cardId:card.id,target}).error,/exact Repeating Shot/);
 const args={cardId:card.id,cardUid:card.uid,target};
 const result=R.playCard(g,'Mira',args,{commandId:'paid-shot'});
 assert.equal(result.cost,1);assert.equal(actor.actions,2);assert.deepEqual(actor.discard,[card]);
 assert.equal(R.passiveChoices(g,'Mira').length,0);
 assert.equal(R.completeGrand(g,'Mira','paid-shot'),true);assert.equal(R.completeGrand(g,'Mira','paid-shot'),false);
 const held=JSON.parse(JSON.stringify(g)),[choice]=R.passiveChoices(held,'Mira');
 const current=held.heroRuntimeStates.Mira;
 assert.match(R.resolveChoice(held,'Mira',{choiceId:choice.id,discardUid:card.uid}).error,/one physical card/);
 assert.equal(R.resolveChoice(held,'Mira',{choiceId:choice.id,discardUid:'physical-turret-card'}).discarded,true);
 assert.deepEqual(current.discard.map(card=>card.uid),['physical-mira-card','physical-turret-card']);
 assert.deepEqual(current.hand.map(card=>card.uid),['drawn-first']);
 assert.deepEqual(current.deck.map(card=>card.uid),['drawn-second']);
 assert.equal(current.actions,2);
});
test('H010-002 Repeating Shot preserves already chosen, declined, and empty saved hands',()=>{
 for(const discardUid of ['physical-turret-card',null,undefined]){
  const {g,card,actor}=miraPhysicalCardGame('H010-002'),[target]=R.miraTargets(g,'Mira',card.id);
  if(discardUid===undefined)actor.hand.splice(1,1);
  assert.equal(R.playCard(g,'Mira',{cardId:card.id,cardUid:card.uid,target},{commandId:'old-mira-shot'}).cost,1);
  if(discardUid!==undefined)R.grandReceipt(g,'Mira').discardUid=discardUid;
  assert.equal(R.completeGrand(g,'Mira','old-mira-shot'),true);assert.equal(R.passiveChoices(g,'Mira').length,0);
  assert.deepEqual(actor.hand.map(card=>card.uid),discardUid?['drawn-first']:discardUid===null?['physical-turret-card']:[]);
 }
});
test('H010-020 Grand Invention pays three to place a Turret even at an empty Location and preserves a living prior one',()=>{
 for(const existing of [false,true]){
  const {g,card,actor}=miraPhysicalCardGame('H010-020');
  if(existing){
   const piece={id:'previous-turret',type:'turret',name:'Turret',owner:'Mira',locationKey:'1,0',hp:3,maxHp:4,armor:1};
   g.heroCreatedPieces3294=[piece];actor.turret={x:1,y:0,hp:3,maxHp:4,armor:1,pieceId33628:piece.id};
  }
  const out=R.playCard(g,'Mira',{cardId:card.id,cardUid:card.uid},{commandId:'empty-grand'});
  assert.equal(out.cost,3);assert.equal(out.grandAttack,false);assert.equal(actor.actions,0);
  assert.deepEqual(actor.discard,[card]);assert.deepEqual(g.heroCreatedPieces3294.map(p=>[p.locationKey,p.hp]),existing?[['1,0',3]]:[['0,0',4]]);
  assert.equal(g.tiles['3,0'].enemies[0].hp,12);
 }
});

function mechanicalTrapGame(){
 const g=game(),W=require('../public/enemy-world-v1074.js');
 const cards=['kept-trap','chosen-trap'].map(uid=>({id:'H010-010',name:'Mechanical Trap',uid,cost:1,speed:'Action'}));
 g.activeHero='Mira';g.partyHeroes=['Mira','Aldric'];
 g.heroRuntimeStates.Mira={x:0,y:0,hp:7,actions:2,hand:cards.slice(),discard:[],conditions:[]};
 g.tiles['0,0'].edges.W={open:true,blocked:true};
 g.tiles['0,0'].edges.N=true;
 g.tiles['-1,0']={id:'L001',name:'Blocked Forest',edges:{E:true},enemies:[]};
 g.tiles['0,-1']={id:'L003',name:'Unrevealed Forest',unrevealed:true,edges:{S:true},enemies:[]};
 Object.assign(g.tiles['1,0'],{id:'L004',name:'River Crossing',edges:{W:true,E:true}});
 g.tiles['2,0']={id:'L009',name:'Rocky Pass',edges:{W:true},enemies:[]};
 const enemy=(uid,hp=5)=>({id:'E001',name:'Goblin Raider',enemyUid1074:uid,hp,maxHp:5,armor:50,conditions:[]});
 return {g,W,cards,enemy,args:{cardId:cards[1].id,cardUid:cards[1].uid,tileKey:'1,0'}};
}

test('H010-010 Mechanical Trap pays the exact card at a connected site and its first actual Enemy entry deals two and roots until removed',()=>{
 const {g,W,cards,enemy,args}=mechanicalTrapGame(),mira=g.heroRuntimeStates.Mira;
 const standing=enemy('standing'),entrant=enemy('first-entrant'),next=enemy('next-entrant');
 g.tiles['1,0'].enemies.push(standing);
 g.tiles['2,0'].enemies.push(entrant,next);
 const before=structuredClone(g);
 assert.deepEqual(R.mechanicalTrapSites1061(g,'Mira').map(row=>row.key),['1,0']);
 for(const tileKey of ['0,0','0,-1','2,0','-1,0'])assert.match(R.playCard(g,'Mira',{...args,tileKey}).error,/connected revealed/);
 assert.match(R.playCard(g,'Mira',{...args,cardUid:null}).error,/exact Mechanical Trap/);
 assert.match(R.playCard(g,'Mira',{...args,cardUid:'someone-else'}).error,/acting Hero’s hand/);
 assert.match(R.playCard(g,'Aldric',args).error,/living owner/);
 assert.deepEqual(g,before);
 g.roomAuthority3300={turnHero:'Aldric'};
 assert.match(R.playCard(g,'Mira',args).error,/own turn/);
 delete g.roomAuthority3300;

 const result=R.playCard(g,'Mira',args);
 assert.deepEqual(result.mechanicalTrap,{tileKey:'1,0',count:1});
 assert.equal(result.cost,1);
 assert.deepEqual([mira.actions,mira.x,mira.y],[1,0,0]);
 assert.deepEqual(mira.hand,[cards[0]]);assert.deepEqual(mira.discard,[cards[1]]);
 assert.equal(standing.hp,5);assert.equal(W.S.has(standing,'Rooted'),false);
 assert.match(R.playCard(g,'Mira',args).error,/acting Hero’s hand/);

 const loaded=structuredClone(g),move=(id,toKey,forced=false)=>W.moveUnit(loaded,{type:'moveEnemy',targetUid:id,toKey,forced});
 assert.equal(move('first-entrant','0,0'),false);
 assert.equal(loaded.tiles['1,0'].miraTrap,1);
 const first=loaded.tiles['2,0'].enemies[0];
 W.S.start(first,{token:'first-entrant-turn',round:1,maxHp:5});
 assert.equal(move('first-entrant','1,0'),true);
 assert.equal(loaded.tiles['1,0'].miraTrap,0);
 assert.equal(first.hp,3);
 assert.equal(first.statusDurations33628.Rooted.duration,'Until removed.');
 assert.equal(first.statusDurations33628.Rooted.source,'H010-010');
 assert.equal(move('first-entrant','0,0'),false);
 W.S.end(first,{token:'first-entrant-turn',round:1,maxHp:5});
 W.S.start(first,{token:'next-entrant-turn',round:2,maxHp:5});
 W.S.end(first,{token:'next-entrant-turn',round:2,maxHp:5});
 assert.equal(W.S.has(first,'Rooted'),true);
 assert.equal(move('next-entrant','1,0'),true);
 assert.equal(loaded.tiles['1,0'].enemies.find(e=>e.enemyUid1074==='next-entrant').hp,5);
 assert.equal(W.S.remove(first,'Rooted'),true);
 assert.equal(move('first-entrant','0,0'),true);
});

test('H010-010 Mechanical Trap triggers on forced entry and applies ordinary direct-damage and Rooted protection',()=>{
 const {g,W,enemy}=mechanicalTrapGame();
 const destination=g.tiles['1,0'],origin=g.tiles['2,0'];
 destination.miraTrap={quantity:1};
 const protectedEnemy=enemy('warded');
 protectedEnemy.conditions=['Ward','Protected'];
 origin.enemies.push(protectedEnemy);
 let entry;
 const force=uid=>W.moveUnit(g,{type:'moveEnemy',targetUid:uid,toKey:'1,0',forced:true},{
  forcedMove:{byHero:true},entryLoot:resolved=>{entry=resolved},
 });
 assert.equal(force('warded'),true);
 assert.equal(destination.miraTrap,0);
 assert.equal(protectedEnemy.hp,4);
 assert.equal(W.S.has(protectedEnemy,'Rooted'),false);
 assert.equal(W.S.has(protectedEnemy,'Ward'),false);
 assert.equal(entry.mechanicalTrap[0].rooted.protectionConsumed,'Ward');
 assert.equal(entry.stopMovement,false);

 destination.miraTrap=1;
 const defeated=enemy('last-health',2);origin.enemies.push(defeated);
 assert.equal(force('last-health'),true);
 assert.equal(destination.miraTrap,0);
 assert.equal(defeated.hp,0);
 assert.equal(entry.defeated,true);
 assert.equal(entry.mechanicalTrap[0].rooted,null);
 assert.equal(destination.enemies.includes(defeated),false);
});

test('H012-016 Break Free pays its physical card for exactly the selected current Status',()=>{
 const g=game(),hero='Garruk',card={id:'H012-016',uid:'real-break-free',name:'Break Free',speed:'Action',cost:1,category:'Utility'};
 g.partyHeroes.push(hero);g.activeHero=hero;
 const actor=g.heroRuntimeStates[hero]={x:0,y:0,hp:8,actions:2,conditions:['Rooted',{name:'Weakened'},'Burning','Inspired'],
  statusDurations33628:{Rooted:{source:'test-root'},Weakened:{source:'test-weakened'}},hand:[card],discard:[]};
 const args={cardId:card.id,cardUid:card.uid};
 const play=extra=>R.playCard(g,hero,{...args,...extra});
 assert.deepEqual(R.breakFreeConditions(g),['Rooted','Weakened']);
 const before=structuredClone(g);
 for(const extra of [{},{condition:'Burning'},{condition:'Stunned'},{condition:'Rooted',targetHero:'Elara'},
  {condition:'Rooted',cardUid:'another-copy'}])assert.ok(play(extra).error);
 assert.deepEqual(g,before);
 const accepted=play({condition:'Weakened'});
 assert.deepEqual(accepted,{cardId:card.id,cardUid:card.uid,cost:1,removed:'Weakened',enemyEntries1074:[]});
 assert.deepEqual(actor.conditions,['Rooted','Burning','Inspired']);
 assert.deepEqual(actor.statusDurations33628,{Rooted:{source:'test-root'}});
 assert.deepEqual([actor.hp,actor.actions,actor.hand,actor.discard],[8,1,[],[card]]);
 assert.ok(play({condition:'Rooted'}).error);
 actor.hand=[{...card,uid:'second-copy'}];
 actor.conditions=['Burning','Inspired'];
 const second={cardId:card.id,cardUid:'second-copy',condition:'Rooted'};
 assert.deepEqual(R.breakFreeConditions(g),[]);
 assert.match(R.playCard(g,hero,second).error,/current Status/);
 actor.conditions=['Stunned','Rooted'];
 assert.match(R.playCard(g,hero,{...second,condition:'Stunned'}).error,/Stunned.*cannot perform/);
 actor.conditions=['Rooted'];actor.attackOnlyActions=1;
 assert.match(R.playCard(g,hero,second).error,/needs 1 general Action/);
 assert.deepEqual([actor.actions,actor.hand.length,actor.discard.length],[1,1,1]);
 actor.attackOnlyActions=0;
 assert.equal(R.playCard(g,hero,second).removed,'Rooted');
 assert.deepEqual([actor.actions,actor.hand.length,actor.discard.length,actor.conditions],[0,0,2,[]]);
});

for(const mode of ['ordinary','slowed','action floor','decline','downed at start'])
 test(`H012-016 Garruk’s Stunned start applies the normal Status and Action rules (${mode})`,()=>{
  const S=require('../public/status-rules-33627.js'),g=game(),hero='Garruk';
  const card={id:'H012-016',uid:'physical-start-break-free',name:'Break Free',speed:'Action',cost:1,category:'Utility'};
  g.partyHeroes.push(hero);g.activeHero=hero;
  const actor=g.heroRuntimeStates[hero]={x:0,y:0,hp:mode==='downed at start'?1:8,maxHp:12,actions:0,
   conditions:['Stunned','Rooted','Poisoned',...(mode==='slowed'?['Slowed']:[])],hand:[card],discard:[]};
  if(mode==='action floor')actor.encounterNextActionPenalty1070=6;
  const valid=mode!=='decline'&&mode!=='downed at start';
  assert.deepEqual(R.breakFreeStartCards(g,hero),[card]);
  const token='normal-start-garruk',quote={token,breakFreeCardUid:mode==='decline'?null:card.uid};
  const started=S.heroStart(g,hero,quote);
  assert.equal(actor.hp,mode==='downed at start'?0:7);
  assert.equal(started.stunned,!valid);
  assert.equal(started.actions,mode==='ordinary'?2:mode==='slowed'?1:0);
  assert.equal(S.has(actor,'Rooted'),true);
  assert.deepEqual(actor.hand,valid?[]:[card]);
  assert.deepEqual(actor.discard,valid?[card]:[]);
  assert.equal(started.breakFreeStart?.cost,valid?1:undefined);
  const replay=S.heroStart(g,hero,quote);
  assert.equal(replay.duplicate,true);
  assert.equal(actor.hp,mode==='downed at start'?0:7);
  assert.deepEqual(actor.discard,valid?[card]:[]);
 });

test('H003-021 Light of Ascendance applies all three benefits to every local ally and preserves independent Inspired',()=>{
 const S=require('../public/status-rules-33627.js'),g=game(),elara=g.heroRuntimeStates.Elara;
 const card={id:'H003-021',uid:'light',speed:'Action',category:'Signature',cost:2};
 const unit=(x,conditions=[])=>({x,y:0,hp:5,maxHp:10,conditions});
 g.partyHeroes.push('Lyra','Thorne','Mira');g.activeHero='Elara';g.levels={Elara:1};
 g.lyra=unit(0,['Inspired','Poisoned']);g.heroRuntimeStates.Thorne=unit(1,['Rooted']);
 g.heroRuntimeStates.Mira={...unit(0),removed:true};
 g.conditions=['Guarded','Bleeding'];elara.conditions=['Poisoned'];elara.hand=[card];elara.discard=[];
 S.recordTemporaryApplication(g.lyra,'Inspired',{source:'earlier-grant',duration:'Until the end of the round.',round:1,wasPresent:false});
 const input={cardId:card.id,cardUid:card.uid,selections:[{hero:'Aldric',condition:'Guarded'},{hero:'Lyra',condition:'Poisoned'}]};
 const initial=structuredClone(g);
 assert.match(R.playCard(g,'Elara',{...input,selections:input.selections.slice(0,1)}).error,/every allied Hero/);
 assert.match(R.playCard(g,'Elara',{...input,selections:[input.selections[0],{hero:'Elara',condition:'Poisoned'}]}).error,/every allied Hero/);
 assert.match(R.playCard(g,'Elara',{...input,cardUid:'wrong'}).error,/Light of Ascendance card in your hand/);
 assert.deepEqual(g,initial);
 const result=R.playCard(g,'Elara',input);
 assert.equal(result.cost,2);
 assert.deepEqual(result.effects,[
  {hero:'Aldric',heal:2,removed:'Guarded',inspired:true},
  {hero:'Lyra',heal:2,removed:'Poisoned',inspired:true},
 ]);
 assert.deepEqual([elara.hp,elara.conditions,elara.actions,elara.discard],[5,['Poisoned'],1,[card]]);
 assert.deepEqual([g.hp,g.conditions,g.lyra.hp,g.lyra.conditions],[7,['Bleeding','Inspired'],7,['Inspired']]);
 assert.deepEqual([g.heroRuntimeStates.Thorne.hp,g.heroRuntimeStates.Thorne.conditions],[5,['Rooted']]);
 assert.equal(g.heroRuntimeStates.Mira.hp,5);
 assert.equal(elara.supportInnateRound,undefined);
 S.expire(g.lyra,'source',{source:'earlier-grant'});
 assert.equal(S.has(g.lyra,'Inspired'),true);
 assert.deepEqual(g.lyra.statusDurations33628.Inspired.sources.map(({source})=>source),['H003-021']);
});

test('H003-021 helps on-board Downed allies using normal recovery and never grants Actions',()=>{
 const g=game(),caster=g.heroRuntimeStates.Elara;
 const card={id:'H003-021',uid:'light-downed',cost:2,speed:'Action',category:'Signature'};
 const unit={x:0,y:0,hp:0,maxHp:10,actions:0,conditions:['Guarded']};
 g.activeHero='Elara';g.levels={Elara:1};caster.hand=[card];caster.discard=[];
 g.partyHeroes.push('Lyra','Mira','Thorne','Asha','Kael');
 Object.assign(g,{hp:0,actions:0,conditions:['Bleeding']});
 g.lyra={...unit,conditions:['Downed','Poisoned'],noHealUntilTurnEnd:true};
 Object.assign(g.heroRuntimeStates,{
  Mira:structuredClone(unit),
  Thorne:{...unit,x:1},
  Asha:{...unit,temporalStasis33611:{previousLocation:'0,0'}},
  Kael:structuredClone(unit),
 });
 g.campaign.heroFates=Object.fromEntries(['Aldric','Lyra','Thorne','Asha','Kael'].map(hero=>[hero,{status:'Downed'}]));
 g.campaign.heroFates.Mira={status:'Dead'};
 g.awayHeroes32534={Kael:{away:true}};
 assert.deepEqual(R.fixedRestorationTargets1061(g,'H003-021'),['Aldric','Lyra']);
 assert.deepEqual(R.fixedRestorationConditions1061(g,'Lyra','H003-021'),['Poisoned']);
 const selections=[{hero:'Aldric',condition:'Bleeding'},{hero:'Lyra',condition:'Poisoned'}];
 const args={cardId:card.id,cardUid:card.uid,selections},before=structuredClone(g);
 assert.match(R.playCard(g,'Elara',{...args,selections:[selections[0],{hero:'Lyra',condition:'Downed'}]}).error,/actual Condition/);
 assert.deepEqual(g,before);
 const result=R.playCard(g,'Elara',args);
 assert.deepEqual(result.effects,[
  {hero:'Aldric',heal:2,removed:'Bleeding',inspired:true},
  {hero:'Lyra',heal:0,removed:'Poisoned',inspired:true},
 ]);
 assert.deepEqual([g.hp,g.actions,g.campaign.heroFates.Aldric.status,g.conditions],[2,0,'Active',['Inspired']]);
 assert.deepEqual([g.lyra.hp,g.lyra.actions,g.campaign.heroFates.Lyra.status,g.lyra.conditions],[0,0,'Downed',['Downed','Inspired']]);
 for(const hero of ['Mira','Thorne','Asha','Kael'])assert.deepEqual(g.heroRuntimeStates[hero],before.heroRuntimeStates[hero]);
});

for(const [hero,id,name] of [
 ['Aldric','H001-015','Tactical Advance'],['Lyra','H002-015','Shadowstep'],
 ['Mordren','H014-010','Grave March'],['Asha','H016-013','Spirit Walk'],
])test(`SD058 ${name} prices Cave-In and independent terrain separately`,()=>{
 const card={id,name,uid:'held-movement',speed:'Action',cost:1};
 const fixture=(actions,independent)=>{
  const g=game(),origin=g.tiles['0,0'];
  Object.assign(g,{partyHeroes:[hero],activeHero:hero,actions,hp:5});
  g.campaign.currentQuest='Q009';
  const unit={x:0,y:0,hp:5,actions,conditions:[],hand:[card],deck:[],discard:[]};
  if(hero==='Aldric')Object.assign(g,{heroHand:[card],heroDeck:[],heroDiscard:[]});
  else if(hero==='Lyra')Object.assign(g,{lyra:unit,lyraHand:[card],lyraDeck:[],lyraDiscard:[]});
  else g.heroRuntimeStates[hero]=unit;
  Object.assign(origin,{id:'L018',name:'Abandoned Mine',traits:['Mine','Difficult Terrain'],
   rubbleSearch:true,rubble1058:true,rubbleIntroducedDifficultTerrain1058:!independent});
  Object.assign(g.tiles['1,0'],{id:'L026',name:'Crystal Cavern',revealed:true,visited:true});
  return {g,origin};
 };
 const args={cardId:id,cardUid:card.uid,tileKey:'1,0'};
 for(const [actions,independent] of [[1,false],[2,true]]){
  const {g,origin}=fixture(actions,independent);
  assert.equal(R.moveCardDestinations(g,hero,id,card.uid).length,0);
  assert.match(R.playCard(g,hero,args).error,/pay its full movement costs/);
  assert.equal(R.body(g,hero).actions,actions);
  assert.equal(R.position(g,hero).x,0);
  assert.equal(origin.rubbleSearch,true);
 }
 for(const [actions,independent] of [[2,false],[3,true]]){
  const {g,origin}=fixture(actions,independent);
  const [move]=R.moveCardDestinations(g,hero,id,card.uid);
  assert.equal(move.cost,actions-1);
  assert.equal(move.caveInDeparture.cost,1);
  const settled=R.playCard(g,hero,args,{commandId:'paid-rubble'});
  assert.equal(settled.error,undefined);
  assert.equal(settled.cost,actions);
  assert.equal(R.body(g,hero).actions,0);
  assert.equal(R.position(g,hero).x,1);
  assert.equal(origin.rubbleSearch,undefined);
  assert.equal(origin.rubble1058,undefined);
  assert.equal(origin.traits.includes('Difficult Terrain'),independent);
 }
});

test('H006-020 Beacon of Hope heals all local Heroes, cleanses only a named harmful Status and expires each Inspired source at Seraphine’s next start',()=>{
 const S=require('../public/status-rules-33627.js'),g=game();
 const card={id:'H006-020',uid:'beacon-copy',speed:'Action',category:'Signature',cost:3};
 g.partyHeroes=['Seraphine','Aldric','Lyra','Elara'];g.activeHero='Seraphine';
 g.seraphine={x:0,y:0,hp:6,maxHp:11,conditions:['Guarded'],actions:3,oathboundRound:g.round};
 g.seraphineHand=[card];g.seraphineDiscard=[];
 g.lyra={x:0,y:0,hp:0,maxHp:8,actions:0,conditions:['Exposed']};
 g.campaign.heroFates={Lyra:{status:'Downed'}};
 g.heroRuntimeStates.Elara.x=1;g.heroRuntimeStates.Elara.conditions=['Rooted'];
 g.conditions=['Bleeding','Weakened','Inspired'];
 S.recordTemporaryApplication(g,'Inspired',{source:'separate-gift',round:g.round,duration:'Until removed.',wasPresent:false});
 const selections=[{hero:'Seraphine'},{hero:'Aldric',condition:'Weakened'},{hero:'Lyra',condition:'Exposed'}];
 const args={cardId:card.id,cardUid:card.uid,selections};
 const initial=structuredClone(g);
 assert.match(R.playCard(g,'Seraphine',{...args,selections:[{hero:'Seraphine',condition:'Guarded'},...selections.slice(1)]}).error,/harmful Status/);
 assert.match(R.playCard(g,'Seraphine',{...args,selections:selections.slice(1)}).error,/every Hero/);
 assert.deepEqual(g,initial);
 const out=R.playCard(g,'Seraphine',args);
 assert.equal(out.cost,3);
 assert.deepEqual(out.effects,[
  {hero:'Seraphine',heal:2,removed:null,inspired:true},
  {hero:'Aldric',heal:2,removed:'Weakened',inspired:true},
  {hero:'Lyra',heal:2,removed:'Exposed',inspired:true},
 ]);
 assert.deepEqual([g.seraphine.hp,g.seraphine.actions,g.seraphine.conditions],[8,0,['Guarded','Inspired']]);
 assert.deepEqual([g.hp,g.conditions,g.lyra.hp,g.lyra.conditions,g.lyra.actions,g.campaign.heroFates.Lyra.status],
  [7,['Bleeding','Inspired'],2,['Inspired'],0,'Active']);
 assert.deepEqual(g.heroRuntimeStates.Elara,initial.heroRuntimeStates.Elara);
 assert.deepEqual([g.seraphineHand,g.seraphineDiscard],[[],[card]]);
 g.round++;
 S.expireRound(g,g.round-1);
 S.heroStart(g,'Lyra',{token:'another-hero'});
 g.inspired=S.rolloverInspiration1061(g);
 assert.equal(g.inspired,true);
 assert.equal(S.has(g.seraphine,'Inspired'),true);
 assert.equal(S.has(g.lyra,'Inspired'),true);
 S.heroStart(g,'Seraphine',{token:'new-seraphine-start'});
 assert.equal(S.has(g.seraphine,'Inspired'),false);
 assert.equal(S.has(g.lyra,'Inspired'),false);
 assert.equal(S.has(g,'Inspired'),true);
 assert.deepEqual(g.statusDurations33628.Inspired.sources.map(({source})=>source),['separate-gift']);
});
