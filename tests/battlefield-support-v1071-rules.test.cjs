'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),R=require('../public/battlefield-support-v1071.js');
const clone=structuredClone;
function game(){return {partyHeroes:['Mordren','Aldric','Rowan','Lyra','Seraphine'],phase:'Hero Phase',round:2,activeHero:'Aldric',hero:{x:0,y:0},hp:12,actions:3,conditions:[],heroHand:[{id:'H001-011',uid:'stand',name:'Unyielding Stand',cost:2,speed:'Action'}],heroDiscard:[],lyra:{hp:8,x:0,y:0},seraphine:{hp:11,x:0,y:0},heroRuntimeStates:{Mordren:{hp:8,x:2,y:0,actions:3},Rowan:{hp:8,x:0,y:0}},campaign:{currentQuest:'Q003',instanceId32537:'audit',day:1},levels:{Mordren:2},tiles:{'0,0':{},'1,0':{},'2,0':{}},asc329:{bone:{'1,0':1}},heroCreatedPieces3294:[{id:'legacy',type:'bone',owner:'Mordren',locationKey:'1,0',hp:null},{id:'totem',type:'totem',owner:'Asha',locationKey:'0,0',hp:null}]} }
test('legacy Bone Servants migrate once to 2 Health and 0 Armor without touching Totems',()=>{const g=game(),other=clone(g.heroCreatedPieces3294[1]);R.reconcile(g);assert.equal(R.pieces(g)[0].hp,2);assert.equal(R.pieces(g)[0].armor,0);assert.equal(R.pieces(g)[0].id,'legacy');assert.deepEqual(g.heroCreatedPieces3294.find(p=>p.id==='totem'),other);const before=clone(g);R.reconcile(g);assert.deepEqual(g,before)});
test('a living Servant engages only its Location and becomes a target, without autonomous damage',()=>{const g=game();assert.equal(R.engaged(g,0,0),false);assert.equal(R.engaged(g,1,0),true);assert.deepEqual(R.target(g,1,0),{id:'legacy',name:'Bone Servant',x:1,y:0,hp:2,armor:0,boneServant1071:true});assert.equal(R.target(g,2,0),null);assert.equal(g.hp,12)});
test('wounded Servant keeps its identity and HP after moving; defeat immediately removes engagement and count',()=>{const g=game();assert.equal(R.damage(g,'legacy',1).hp,1);const p=R.move(g,'1,0','2,0');assert.equal(p.id,'legacy');assert.equal(p.hp,1);assert.equal(R.engaged(g,1,0),false);assert.equal(R.engaged(g,2,0),true);assert.equal(R.damage(g,'legacy',8).damage,1);assert.equal(R.total(g),0);assert.equal(R.engaged(g,2,0),false);assert.equal(R.pieces(g).length,0);assert.ok(R.damage(g,'legacy',1).error)});
test('each Servant has separate Health and removal targets just one',()=>{const g=game();assert.ok(R.place(g,'1,0'));assert.equal(R.total(g),2);assert.equal(R.place(g,'1,0'),false);const p=R.target(g,1,0);R.damage(g,p.id,2);assert.equal(R.total(g),1);assert.equal(R.target(g,1,0).hp,2);assert.notEqual(R.target(g,1,0).id,p.id)});
test('stale compatibility updates cannot restore defeated pieces or heal survivors',()=>{const g=game();R.reconcile(g);const stale=clone(g);R.damage(g,'legacy',1);const proposal=clone(stale);R.preserveBones(g,proposal);assert.equal(R.target(proposal,1,0).hp,1);R.damage(g,'legacy',1);R.preserveBones(g,stale);assert.equal(R.total(stale),0);assert.equal(R.pieces(stale).length,0)});
test('phase result conserves Health and rejects stale resurrected identities',()=>{const g=game();R.reconcile(g);const next=clone(g);R.damage(next,'legacy',1);assert.equal(R.validatePhaseBones(g,next),null);const forged=clone(next);forged.heroCreatedPieces3294.find(p=>p.id==='legacy').hp=2;assert.match(R.validatePhaseBones(next,forged),/heal/);const dead=clone(g);R.damage(dead,'legacy',2);assert.match(R.validatePhaseBones(dead,g),/identity/);assert.equal(R.validatePhaseBones(g,dead),null)});
test('Unyielding Stand is an exact card/Action transaction and buffs all living co-located Heroes, without double stacking',()=>{const g=game();assert.equal(R.playStand(g,'Aldric',{cardUid:'stand'}).cost,2);assert.equal(g.actions,1);assert.equal(g.heroHand.length,0);assert.equal(g.heroDiscard[0].uid,'stand');assert.equal(R.standBonus(g,'Aldric'),2);for(const h of ['Lyra','Seraphine','Rowan'])assert.equal(R.standBonus(g,h),1);assert.equal(R.standBonus(g,'Mordren'),0);assert.ok(R.playStand(g,'Aldric',{cardUid:'stand'}).error);assert.equal(g.actions,1)});
test('EQ110 exact Unyielding Stand and Coordinated Strike share the first paid play once in Aldric’s Round',()=>{
 const C=require('../public/coordinated-strike-1061.js'),W=require('../public/enemy-world-v1074.js');
 const coordination={id:'H001-013',uid:'coordination',name:'Coordinated Strike',cost:2,speed:'Action'};
 const setup=()=>{
  const g=game();g.equipped={Aldric:{Accessory:['EQ110']},Lyra:{Accessory:[]}};
  g.heroHand.push(coordination);
  g.tiles['0,0']={name:'Road',id:'L001',revealed:true,edges:{E:1},enemies:[{
   ...clone(W.C.get('E001')),enemyId:'E001',roomEnemyId3301:'target',conditions:[],enemyState1074:{},
  }]};
  return g;
 };
 const start={stand:g=>R.playStand(g,'Aldric',{cardUid:'stand'}),
  strike:g=>C.start(g,'Aldric',{id:'paid-strike',cardUid:coordination.uid,ally:'Lyra'},{turnHero:'Aldric'})};
 for(const [first,second,uid] of [['stand','strike','stand'],['strike','stand',coordination.uid]]){
  const g=setup();
  assert.equal(R.playStand(g,'Aldric',{cardUid:'not-held'}).error,'Unyielding Stand is not in Aldric’s hand.');
  assert.equal(g.actions,3);
  const accepted=start[first](g);
  assert.equal(accepted.cost,2);
  assert.deepEqual(accepted.ascendantWill,{cardUid:uid,gained:1});
  assert.equal(g.actions,2);
  assert.deepEqual(g.heroDiscard.map(card=>card.uid),[uid]);
  if(first==='strike'){
   const choice=W.state(g).pending.find(C.isChoice);
   assert.ok(choice);
   assert.equal(C.answer(g,choice,'decline'),true);
   assert.equal(g.actions,2);
  }
  const saved=JSON.parse(JSON.stringify(g));
  assert.equal(start[second](saved).ascendantWill,undefined);
  assert.equal(saved.actions,0);
  assert.deepEqual(saved.ascendantWill1061,g.ascendantWill1061);
 }
 for(const play of Object.values(start)){
  const g=setup();g.leylineDiscount32517=true;
  const result=play(g);
  assert.equal(result.cost,1);
  assert.equal(result.ascendantWill,undefined);
  assert.equal(g.actions,2);
 }
});
test('stand aura follows Aldric, lasts across round boundary, ends at his next activation, never applies to dead Heroes',()=>{const g=game();R.playStand(g,'Aldric',{cardUid:'stand'});g.heroRuntimeStates.Rowan.x=1;assert.equal(R.standBonus(g,'Rowan'),0);g.hero.x=1;assert.equal(R.standBonus(g,'Rowan'),1);assert.equal(R.canRedirect(g,'Rowan'),true);g.heroRuntimeStates.Rowan.hp=0;assert.equal(R.standBonus(g,'Rowan'),0);g.round++;assert.equal(R.standBonus(g,'Aldric'),2);R.expireStand(g);assert.equal(R.standBonus(g,'Aldric'),0);assert.equal(R.canRedirect(g,'Rowan'),false)});
test('stand validates card owner, phase, turn, sufficient general Actions and applies existing discount once',()=>{for(const edit of [g=>g.phase='Enemy Phase',g=>g.activeHero='Rowan',g=>g.actions=1,g=>g.attackOnlyActions=2,g=>g.conditions=['Stunned']]){const g=game();edit(g);const before=clone(g);assert.ok(R.playStand(g,'Aldric',{cardUid:'stand'}).error);assert.deepEqual(g,before)}const g=game();g.leylineDiscount32517=true;assert.equal(R.playStand(g,'Aldric',{cardUid:'stand'}).cost,1);assert.equal(g.leylineDiscount32517,false);assert.ok(R.playStand(g,'Rowan',{cardUid:'stand'}).error)});
test('room-owned aura survives a compatibility snapshot but cannot be restored after expiry or carried into next Quest',()=>{const g=game();R.playStand(g,'Aldric',{cardUid:'stand'});const next=clone(g);delete next.unyieldingStand1071;next.unyielding=false;R.preserveStand(g,next);assert.equal(R.standBonus(next,'Rowan'),1);R.expireStand(g);R.preserveStand(g,next);assert.equal(R.standBonus(next,'Rowan'),0);R.playStand(g,'Aldric',{cardUid:'stand'});const newQuest=clone(next);newQuest.campaign.currentQuest='Q004';R.preserveStand(next,newQuest);assert.equal(R.standBonus(newQuest,'Aldric'),0)});

test('H001-008 requires its owned Action card and blocks only unpermitted voluntary departure from Aldric’s Location',()=>{
 const W=require('../public/enemy-world-v1074.js'),g=game();
 const card={id:'H001-008',uid:'stance',name:'Hold the Line',cost:1,speed:'Action'};
 g.heroHand.push(card);
 Object.assign(g.tiles['0,0'],{id:'L001',edges:{E:1},revealed:true});
 Object.assign(g.tiles['1,0'],{id:'L003',edges:{W:1},revealed:true});
 g.tiles['0,0'].enemies=['E001','E002','E026'].map(id=>({...clone(W.C.get(id)),enemyId:id,enemyUid1074:`test-${id}`,conditions:[],enemyState1074:{}}));
 const [raider,archer,bat]=g.tiles['0,0'].enemies;
 const depart=(en,options={})=>W.moveUnit(g,{type:'moveEnemy',targetUid:en.enemyUid1074,toKey:'1,0',ignoreEngagement:true,...options});
 assert.ok(R.playHoldLine(g,'Rowan',{cardUid:card.uid}).error);
 assert.ok(R.playHoldLine(g,'Aldric',{cardUid:'stand'}).error);
 const base=W.normalHero(g,'Aldric').armor;
 assert.deepEqual(R.playHoldLine(g,'Aldric',{cardUid:card.uid}),{cardId:card.id,cost:1,armor:1});
 assert.equal(g.actions,2);assert.deepEqual(g.heroDiscard,[card]);
 assert.equal(W.normalHero(g,'Aldric').armor,base+1);
 assert.equal(R.holdLineArmor(g,'Lyra'),0);
 g.phase='Enemy Phase';
 assert.equal(depart(raider),false);
 R.noteHoldLineAttack(g,raider,'Lyra');
 assert.equal(depart(raider),false);
 assert.equal(depart(archer),true);
 assert.equal(depart(bat),true);
 const saved=clone(g);saved.round++;
 assert.equal(R.holdLineArmor(saved,'Aldric'),1);
 const restored=clone(saved);delete restored.aldricHoldLine1061;restored.holdLine=false;
 R.preserveHoldLine(saved,restored);
 assert.deepEqual(restored.aldricHoldLine1061,g.aldricHoldLine1061);
 assert.equal(depart(raider,{forced:true}),true);
 assert.equal(W.moveUnit(g,{type:'moveEnemy',targetUid:raider.enemyUid1074,toKey:'0,0',forced:true}),true);
 R.noteHoldLineAttack(g,raider,'Aldric');
 assert.equal(depart(raider),true);
 R.expireHoldLine(g);R.preserveHoldLine(g,restored);
 assert.equal(R.holdLineArmor(restored,'Aldric'),0);
});

test('older Hold the Line Armor survives until the same expiry and cannot be copied into a new quest attempt',()=>{
 const old=game();old.holdLine=true;
 assert.equal(R.holdLineArmor(old,'Aldric'),1);
 const next=clone(old);R.preserveHoldLine(old,next,{freshAttempt:true});
 assert.equal(R.holdLineArmor(next,'Aldric'),0);
 R.expireHoldLine(old);
 assert.equal(R.holdLineArmor(old,'Aldric'),0);
});

test('H001-008 pauses a first legal departure, stores decline, lets a lethal strike cancel movement, and preserves Channel',()=>{
 const W=require('../public/enemy-world-v1074.js'),g=game();
 const card={id:'H001-008',uid:'stance',name:'Hold the Line',cost:1,speed:'Action'};
 g.heroHand.push(card);g.equipped={Aldric:{Weapon:'EQ116',Accessory:[]}};
 Object.assign(g.tiles['0,0'],{id:'L001',edges:{E:1},revealed:true});
 Object.assign(g.tiles['1,0'],{id:'L003',edges:{W:1},revealed:true});
 const enemy=(uid,hp)=>({...clone(W.C.get('E001')),enemyId:'E001',enemyUid1074:uid,hp,max:15,conditions:[],enemyState1074:{}});
 const first=enemy('departing-first',15),second=enemy('departing-second',1),other=enemy('another-turn',15);
 g.tiles['0,0'].enemies=[first,second,other];g.tiles['1,0'].enemies=[];
 const move=(game,en,toKey)=>W.moveUnit(game,{type:'moveEnemy',targetUid:en.enemyUid1074,toKey,forced:true});
 assert.equal(R.playHoldLine(g,'Aldric',{cardUid:card.uid}).cost,1);
 assert.equal(move(g,first,'2,0'),false);
 assert.equal(W.pendingHoldLineDeparture(g),null);
 assert.equal(move(g,first,'1,0'),false);
 assert.equal(W.find(g,first).key,'0,0');
 const saved=clone(g),pending=W.pendingHoldLineDeparture(saved);
 assert.match(W.answerHoldLineDeparture(saved,'Lyra',{offerId:pending.id,accept:true}).error,/no longer pending/);
 const declined=W.answerHoldLineDeparture(saved,'Aldric',{offerId:pending.id,accept:false});
 assert.deepEqual(declined.holdLineDeparture,{id:pending.id,accepted:false,moved:true});
 assert.equal(saved.actions,2);assert.equal(W.find(saved,first.enemyUid1074).key,'1,0');
 assert.equal(move(saved,first,'0,0'),true);
 assert.equal(move(saved,first,'1,0'),true);
 assert.equal(W.pendingHoldLineDeparture(saved),null);
 assert.equal(move(saved,second,'1,0'),false);
 const accepted=W.pendingHoldLineDeparture(saved);
 const hit=W.answerHoldLineDeparture(saved,'Aldric',{offerId:accepted.id,accept:true});
 assert.deepEqual(hit.holdLineDeparture,{id:accepted.id,accepted:true,moved:false});
 assert.equal(saved.actions,1);assert.equal(W.find(saved,second.enemyUid1074,false),null);
 assert.deepEqual(saved.enemyRules1074.receipts.channelAttack1061.Aldric,{round:saved.round,eventId:accepted.id,cardUid:card.uid});
 assert.match(W.answerHoldLineDeparture(saved,'Aldric',{offerId:accepted.id,accept:true}).error,/no longer pending/);
 saved.activeHero='Lyra';
 assert.equal(move(saved,other,'1,0'),true);
 assert.equal(W.pendingHoldLineDeparture(saved),null);
});

function asha(){const g=game();g.partyHeroes.push('Asha');g.activeHero='Asha';g.heroRuntimeStates.Asha={hp:8,maxHp:9,x:0,y:0,actions:3,conditions:[],hand:[{id:'H016-009',uid:'place',cost:1,speed:'Action'},{id:'H016-014',uid:'recall',cost:1,speed:'Action'},{id:'H016-019',uid:'grand',cost:2,speed:'Action'}],discard:[],deck:[]};g.tiles['0,0'].edges={E:true};g.tiles['1,0'].edges={W:true,E:true};g.tiles['2,0'].edges={W:true};return g}
test('Spirit Totem stays at its original Location when Asha moves and when another client submits an outdated snapshot',()=>{const g=asha();assert.equal(R.playTotem(g,'Asha',{cardUid:'place'}).cost,1);const p=R.totems(g)[0];assert.equal(p.locationKey,'0,0');g.heroRuntimeStates.Asha.x=1;R.reconcileTotems(g);assert.equal(R.totems(g)[0].locationKey,'0,0');assert.equal(R.totems(g)[0].id,p.id);const stale=clone(g);stale.asc329.totem={'1,0':1};stale.heroCreatedPieces3294.find(R.isBone||(()=>false));stale.heroCreatedPieces3294=stale.heroCreatedPieces3294.filter(q=>q.type!=='totem');R.preserveTotems(g,stale);assert.deepEqual(stale.asc329.totem,{'0,0':1});assert.equal(R.totems(stale)[0].id,p.id);assert.equal(R.totems(stale)[0].locationKey,'0,0')});
test('Totem Recall preserves the same identity and moves it only by a legal card transaction',()=>{const g=asha();R.playTotem(g,'Asha',{cardUid:'place'});const id=R.totems(g)[0].id;g.heroRuntimeStates.Asha.x=2;assert.equal(R.playTotem(g,'Asha',{cardUid:'recall',pieceId:id}).recall,true);assert.equal(R.totems(g)[0].id,id);assert.deepEqual(g.asc329.totem,{'2,0':1});assert.equal(g.heroRuntimeStates.Asha.actions,1)});
test('invalid Recall, wrong owner, maximum and replay preserve state',()=>{const g=asha();R.playTotem(g,'Asha',{cardUid:'place'});g.heroRuntimeStates.Asha.x=2;g.tiles['1,0'].edges.E=false;const before=clone(g);assert.ok(R.playTotem(g,'Asha',{cardUid:'recall',pieceId:R.totems(g)[0].id}).error);assert.ok(R.playTotem(g,'Rowan',{cardUid:'place'}).error);assert.ok(R.playTotem(g,'Asha',{cardUid:'place'}).error);assert.deepEqual(g,before)});
test('H016-019 caps Grand Totem at maximum plus one and expires each living local Hero’s Inspired independently',()=>{
 const S=require('../public/status-rules-33627.js'),H=require('../public/healing-summons-rules-33627.js');
 const g=asha(),caster=g.heroRuntimeStates.Asha;
 g.lyra.hp=0;
 S.heroStart(g,'Asha',{token:'asha-cast'});
 R.playTotem(g,'Asha',{cardUid:'place'});
 const [original]=R.totems(g);
 assert.deepEqual(R.playTotem(g,'Asha',{cardUid:'grand'},{random:()=>0}),
  {cardId:'H016-019',cost:2,locationKey:'0,0',totemCount:2,recall:false});
 assert.equal(caster.actions,0);
 assert.deepEqual(caster.discard.map(card=>card.uid),['place','grand']);
 const pieces=clone(R.totems(g));
 assert.equal(pieces[0].id,original.id);
 assert.notEqual(pieces[0].id,pieces[1].id);
 for(const hero of ['Asha','Aldric','Rowan','Seraphine']){
  const unit=S.body(g,hero);
  assert.ok(S.has(unit,'Inspired'));
  assert.equal(unit.statusDurations33628.Inspired.sources[0].source,'grand-totem:grand');
 }
 for(const hero of ['Mordren','Lyra'])assert.equal(S.has(S.body(g,hero),'Inspired'),false);
 S.heroEnd(g,'Asha',{token:'asha-cast'});
 assert.ok(S.has(caster,'Inspired'));
 S.heroStart(g,'Rowan',{token:'rowan-next'});
 assert.ok(S.has(S.body(g,'Rowan'),'Inspired'));
 S.heroEnd(g,'Rowan',{token:'rowan-next'});
 assert.equal(S.has(S.body(g,'Rowan'),'Inspired'),false);
 assert.ok(S.has(g,'Inspired'));
 assert.ok(S.has(caster,'Inspired'));
 g.round++;
 caster.actions=S.heroStart(g,'Asha',{token:'asha-next',baseActions:3}).actions;
 assert.equal(H.draw(g,'Asha',2,{random:()=>0}),2);
 assert.equal(caster.hand.filter(card=>card.uid==='grand').length,1);
 const before=clone(g);
 assert.match(R.playTotem(g,'Asha',{cardUid:'grand'}).error,/Spirit Totem maximum/);
 assert.deepEqual(g,before);
 S.heroEnd(g,'Asha',{token:'asha-next'});
 assert.equal(S.has(caster,'Inspired'),false);
 assert.ok(S.has(g,'Inspired'));
 assert.deepEqual(R.totems(g),pieces);
});
test('Totems do not Engage or become enemy targets',()=>{const g=asha();R.playTotem(g,'Asha',{cardUid:'place'});assert.equal(R.target(g,0,0),null)});
