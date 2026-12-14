'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../public/status-rules-33627.js'),H=require('../public/healing-summons-rules-33627.js');
const hero='Kael',card={id:'H009-020',name:'Perfect Form',uid:'held-form'};
function game(){
 return {round:2,phase:'Hero Phase',partyHeroes:[hero],activeHero:hero,levels:{[hero]:1},
  campaign:{currentQuest:'Q003',instanceId32537:'proof'},
  heroRuntimeStates:{[hero]:{x:0,y:0,hp:8,actions:4,conditions:[],hand:[{...card}],discard:[]}},
  tiles:{'0,0':{id:'L002',enemies:[]}}};
}
test('Perfect Form spends its exact card only on Kael’s active Hero turn',()=>{
 const g=game(),b=S.body(g,hero);
 const use=uid=>H.playCard(g,hero,{cardId:card.id,cardUid:uid});
 assert.match(use(card.uid).error,/Start Kael/);
 S.heroStart(g,hero,{token:'one'});
 assert.match(use('wrong-copy').error,/acting Hero’s hand/);
 assert.equal(b.actions,4);
 assert.deepEqual(b.hand,[card]);
 assert.equal(use(card.uid).cost,3);
 assert.equal(S.perfectForm(g,hero),true);
 assert.deepEqual(b.discard,[card]);
 assert.equal(b.actions,1);
});
test('Perfect Form ends with Kael’s own turn even if an extra turn starts in the same round',()=>{
 const g=game();
 S.heroStart(g,hero,{token:'one'});
 S.armPerfectForm(g,hero);
 const stale=structuredClone(g);
 assert.equal(S.perfectForm(g,hero),true);
 S.heroEnd(g,hero,{token:'one'});
 assert.equal(S.perfectForm(g,hero),false);
 S.heroStart(g,hero,{token:'two'});
 const attempted=structuredClone(g);
 attempted.heroRuntimeStates[hero].statusActivation33627.perfectForm1061='two';
 S.preservePerfectForm(g,attempted);
 assert.equal(S.perfectForm(attempted,hero),false);
 S.preservePerfectForm(g,stale);
 assert.equal(S.perfectForm(stale,hero),false);
 assert.equal(S.perfectForm(g,hero),false);
 assert.equal(g.round,2);
});

function equippedForm(cardId){
 const g=game(),b=S.body(g,hero),origin=g.tiles['0,0'];
 const enemy=(uid,hp=6)=>({id:'E001',hp,roomEnemyId3301:uid,conditions:[]});
 origin.edges={E:true};origin.enemies=[enemy('a'),enemy('b')];
 g.tiles['1,0']={id:'L003',edges:{W:true},enemies:[enemy('far')]};
 b.hand=[{...card,id:cardId,category:'Attack',speed:'Action'}];
 b.deck=[{id:'H009-002',uid:'drawn'}];
 S.heroStart(g,hero,{token:'active-proof'});S.armPerfectForm(g,hero);
 const claim={cardId,cardUid:card.uid,turn:'active-proof'};
 const attack=(enemyId,afterDamage=0)=>({enemyId,afterDamage,
  attack:{attackerId:hero,isAttack:true,perfectFormCard1061:{cardId,cardUid:card.uid}}});
 return {g,b,claim,attack};
}

test('Perfect Form pays and draws once for the two resolved hits of a physical Twin Strike',()=>{
 const {g,b,claim,attack}=equippedForm('H009-004');
 assert.match(H.perfectFormAttackPlan(g,hero,claim,[attack('a')]).error,/printed card/);
 assert.match(H.perfectFormAttackPlan(g,hero,claim,[attack('a'),attack('b')]).error,/printed card/);
 assert.equal(H.perfectFormAttackPlan(g,hero,claim,[attack('a',6)]).cost,1);
 const plan=H.perfectFormAttackPlan(g,hero,claim,[attack('a',1),attack('a',2)]);
 assert.equal(plan.cost,1);
 const result=H.settlePerfectFormAttack(g,hero,plan);
 assert.deepEqual(result,{cardId:'H009-004',cardUid:'held-form',turn:'active-proof',cost:1,drawn:1});
 assert.deepEqual(b.hand.map(c=>c.uid),['drawn']);
 assert.deepEqual(b.discard.map(c=>c.uid),['held-form']);
 assert.equal(H.settlePerfectFormAttack(g,hero,plan),null);
 assert.equal(b.actions,3);
});

test('Perfect Form requires each local Cyclone Kick target once and rejects widening its area with Crane Stance',()=>{
 const {g,b,claim,attack}=equippedForm('H009-007');
 b.connectedAttackThisTurn=true;
 assert.match(H.perfectFormAttackPlan(g,hero,claim,[attack('a'),attack('far')]).error,/legal Attack/);
 assert.match(H.perfectFormAttackPlan(g,hero,claim,[attack('a'),attack('a')]).error,/printed card/);
 assert.match(H.perfectFormAttackPlan(g,hero,claim,[attack('a')]).error,/printed card/);
 const plan=H.perfectFormAttackPlan(g,hero,claim,[attack('a'),attack('b')]);
 assert.equal(H.settlePerfectFormAttack(g,hero,plan).drawn,1);
 assert.deepEqual(b.hand.map(c=>c.uid),['drawn']);
 assert.equal(b.connectedAttackThisTurn,false);
});

test('Perfect Form recognizes the current Crane Stance for a single Attack and enforces the printed minimum cost',()=>{
 const {g,b,claim,attack}=equippedForm('H009-002');
 b.nextCardDiscount=1;
 assert.match(H.perfectFormAttackPlan(g,hero,claim,[attack('far')]).error,/legal Attack/);
 b.connectedAttackThisTurn=true;
 const plan=H.perfectFormAttackPlan(g,hero,claim,[attack('far')]);
 assert.equal(plan.cost,1);
 assert.equal(H.settlePerfectFormAttack(g,hero,plan).drawn,1);
 assert.equal(b.actions,3);
 assert.equal(b.nextCardDiscount,0);
});

test('Inner Focus lowers an Attack’s Perfect Form price below the form’s own minimum',()=>{
 const {g,b,claim,attack}=equippedForm('H009-002');
 b.actions=0;
 assert.equal(H.kaelAttackCardCost1061(g,hero,b.hand[0]),1);
 assert.equal(H.innerFocusKeepsTurn1061(g,hero),false);
 S.armInnerFocus1061(g,hero,'physical-focus');
 assert.equal(H.kaelAttackCardCost1061(g,hero,b.hand[0]),0);
 assert.equal(H.innerFocusKeepsTurn1061(g,hero),true);
 assert.match(H.perfectFormAttackPlan(g,hero,claim,[attack('a')]).error,/Inner Focus receipt changed/);
 const bound={...claim,innerFocusUid:'physical-focus'};
 const plan=H.perfectFormAttackPlan(g,hero,bound,[attack('a')]);
 assert.equal(plan.cost,0);
 assert.deepEqual(H.settlePerfectFormAttack(g,hero,plan),{
  cardId:claim.cardId,cardUid:claim.cardUid,turn:claim.turn,cost:0,drawn:1,innerFocusUid:'physical-focus',
 });
 assert.deepEqual(b.discard.map(c=>c.uid),[claim.cardUid]);
 assert.deepEqual(b.hand.map(c=>c.uid),['drawn']);
 assert.equal(S.innerFocus1061(g,hero),null);
 assert.equal(H.innerFocusKeepsTurn1061(g,hero),false);
 assert.equal(H.settlePerfectFormAttack(g,hero,plan),null);
});
