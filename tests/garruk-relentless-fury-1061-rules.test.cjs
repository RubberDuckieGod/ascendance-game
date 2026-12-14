'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const Fury=require('../public/garruk-relentless-fury-1061.js');
const Momentum=require('../public/garruk-reckless-momentum-1061.js');
const W=require('../public/enemy-world-v1074.js');
const A=require('../public/enemy-hero-attack-v1074.js');
const D=require('../public/downtime-rules-33622.js');
const H=require('../public/healing-summons-rules-33627.js');

const hero='Garruk',context={turnHero:hero};
const enemy=(id,hp)=>({id:'E001',roomEnemyId3301:id,name:id,hp,max:hp,armor:0,conditions:[]});
function fixture({hp=6,maxHp=12,weapon='EQ004'}={}){
 const loot=(id,qty)=>({key:'loot:'+id,id,kind:'loot',qty});
 const g={partyHeroes:[hero],activeHero:hero,round:3,phase:'Hero Phase',gold:50,
  campaign:{instanceId32537:'fury-l9',currentQuest:'Q003',day:2,downtime:true,professionMastery3280:{Enchanting:4},
   lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'}},
  xp:{Garruk:4400},levels:{Garruk:9},equipped:{Garruk:{Weapon:weapon,Accessory:[]}},
  heroRuntimeStates:{Garruk:{hp,maxHp,x:0,y:0,actions:0,conditions:[]}},
  inventory:{Garruk:[loot('LT069',2),loot('LT064',1)]},lootDiscard:[],
  tiles:{'0,0':{id:'L001',name:'Road',revealed:true,visited:true,facilities:['Enchanting Table'],enemies:[],edges:{E:true}},
   '1,0':{id:'L003',name:'Woodland Clearing',revealed:true,visited:true,enemies:[enemy('distant',30)],edges:{W:true}}}};
 assert.equal(D.act(g,hero,'Craft').error,undefined);
 const target=D.craftState(g,hero,'CR183').targets.find(row=>row.slot==='Weapon');
 const craft=D.craft(g,hero,'CR183',{targetReference:target.reference});
 assert.equal(craft.error,undefined);
 g.campaign.downtime=false;g.tiles['0,0'].enemies=[enemy('original',2),enemy('extra',30)];
 return {g,copy:craft.attachment.targetId};
}
function defeat(g,eventId='original-hit'){
 const row=W.find(g,'original');
 const before=row.en.hp;
 const result=W.damageEnemy(g,row.en,before,{attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true});
 assert.equal(result.defeated,true);
 return Fury.noteDefeat(g,hero,{eventId,enemyId:'original',hpBefore:before,hpAfter:row.en.hp},context);
}
test('Relentless Fury triggers only on the first actual low-Health defeat and applies the exact Rune for zero Actions',()=>{
 const {g,copy}=fixture();
 assert.equal(Fury.noteDefeat(g,hero,{enemyId:'original',eventId:'reported',hpBefore:2,hpAfter:1}),null);
 const first=defeat(g);
 assert.equal(first.offer.weapon.instanceId,copy);
 assert.deepEqual(Fury.targets(g).map(row=>row.id),['extra']);
 const quote={offerId:'original-hit',targetId:'extra'};
 const preview=A.preview(g,hero,{key:'0,0'}).attackValue;
 assert.match(Fury.resolve(g,'Aldric',quote,context).error,/actual defeat/);
 assert.match(Fury.resolve(g,hero,{...quote,targetId:'distant'},context).error,/Garruk’s Location/);
 const follow=Fury.resolve(g,hero,quote,context);
 assert.equal(follow.attack.etched,true);
 assert.equal(follow.attack.damage,preview+1);
 assert.equal(g.heroRuntimeStates.Garruk.actions,0);
 assert.equal(W.find(g,'distant').en.hp,30);
 assert.equal(Fury.pending(g),null);
 assert.match(Fury.resolve(g,hero,quote,context).error,/actual defeat/);
 assert.equal(Fury.qualifies(g,hero),false);
});
test('H012-011 Battle Roar adds exactly one Attack to an eligible zero-Action Relentless Fury Basic',()=>{
 const {g}=fixture(),unit=g.heroRuntimeStates.Garruk;
 const card={id:'H012-011',uid:'paid-level-nine-roar',name:'Battle Roar',cost:1,speed:'Action',category:'Support'};
 unit.hand=[card];unit.discard=[];unit.deck=[];unit.actions=1;
 const paid=H.playCard(g,hero,{cardId:card.id,cardUid:card.uid});
 assert.equal(paid.error,undefined);
 assert.equal(paid.cost,1);
 assert.equal(unit.actions,0);
 assert.deepEqual(unit.hand,[]);
 assert.deepEqual(unit.discard,[card]);
 assert.equal(H.battleRoarBonus1061(g,hero),1);
 const noBonus=structuredClone(g);
 H.expireBattleRoar1061(noBonus,hero);
 const follow=game=>{
  const offer=defeat(game).offer;
  const answer=Fury.resolve(game,hero,{offerId:offer.id,targetId:'extra'},context);
  assert.equal(answer.error,undefined);
  assert.equal(answer.attack.etched,true);
  assert.equal(game.heroRuntimeStates.Garruk.actions,0);
  assert.equal(W.find(game,'distant').en.hp,30);
  assert.equal(Fury.pending(game),null);
  return answer.attack.damage;
 };
 assert.equal(follow(g),follow(noBonus)+1);
 assert.equal(H.battleRoarBonus1061(g,hero),1);
});
test('Relentless Fury uses exact half Health, preserves decline on rejoin and resets on a new Round',()=>{
 const odd=fixture({hp:7,maxHp:13}).g;
 assert.equal(Fury.qualifies(odd,hero),false);
 odd.heroRuntimeStates.Garruk.hp=6;
 assert.equal(Fury.qualifies(odd,hero),true);
 const {g}=fixture();
 const first=defeat(g);
 const restored=structuredClone(g);
 delete restored[Fury.field];
 Fury.preserve(g,restored);
 assert.deepEqual(Fury.pending(restored),first.offer);
 assert.equal(Fury.resolve(restored,hero,{offerId:first.offer.id,targetId:null},context).declined,true);
 assert.equal(Fury.qualifies(restored,hero),false);
 restored.round++;
 assert.equal(Fury.qualifies(restored,hero),true);
 assert.equal(Fury.pending(restored),null);
});
test('The first qualifying defeat without an eligible follow-up still uses that Round’s opportunity',()=>{
 const {g}=fixture();
 g.tiles['0,0'].enemies[1].conditions=['Hidden'];
 const first=defeat(g);
 assert.equal(first.offer,null);
 g.tiles['0,0'].enemies[1].conditions=[];
 assert.equal(Fury.pending(g),null);
 assert.equal(Fury.qualifies(g,hero),false);
});
test('A loaded etched Crossbow keeps the additional Fire damage separate during Relentless Fury',()=>{
 const {g}=fixture({weapon:'EQ057'});
 g.tiles['0,0'].enemies.push(enemy('splash',30));
 const first=defeat(g);
 const result=Fury.resolve(g,hero,{offerId:first.offer.id,targetId:'extra'},context);
 assert.equal(result.attack.etched,true);
 assert.equal(W.find(g,'splash').en.hp,28);
 assert.equal(A.crossbowUnloaded(g,hero),true);
 assert.equal(result.enemyDamage.filter(row=>row.enemyId==='splash').length,1);
});


test('Reckless Momentum waits for a real defeat and lets Garruk leave an engaged Location for zero Actions',()=>{
 const {g}=fixture(),unit=g.heroRuntimeStates.Garruk;
 assert.equal(Momentum.pending(g,hero),null);
 defeat(g);
 const offer=Momentum.pending(g,hero);
 assert.equal(offer.enemyId,'original');
 assert.deepEqual(Momentum.moves(g,hero).map(({tileKey,cost})=>({tileKey,cost})),[{tileKey:'1,0',cost:0}]);
 unit.conditions.push('Rooted');
 assert.deepEqual(Momentum.moves(g,hero),[]);
 assert.match(Momentum.decide(g,hero,{offerId:offer.id,tileKey:'1,0'}).error,/connected revealed Location/);
 unit.conditions=[];
 const result=Momentum.decide(g,hero,{offerId:offer.id,tileKey:'1,0'},{commandId:'momentum-test'});
 assert.equal(result.cost,0);
 assert.equal(unit.actions,0);assert.equal(unit.x,1);
 assert.equal(Momentum.pending(g,hero),null);
 assert.equal(Momentum.noteDefeat(g,hero,'extra'),null);
});

test('Declining Reckless Momentum once is preserved on rejoin and a new Round restores it',()=>{
 const {g}=fixture();
 defeat(g);
 const first=Momentum.pending(g,hero);
 assert.equal(Momentum.decide(g,hero,{offerId:first.id,tileKey:null}).declined,true);
 const restored=structuredClone(g);
 delete restored[Momentum.field];Momentum.preserve(g,restored);
 assert.equal(Momentum.pending(restored,hero),null);
 assert.equal(Momentum.noteDefeat(restored,hero,'extra'),null);
 restored.round++;
 assert.ok(Momentum.noteDefeat(restored,hero,'different-round'));
});

test('Greatsword Heavy Swing follows the actual Attack defeat, survives a weapon swap, and preserves non-Attack Momentum',()=>{
 const {g}=fixture({weapon:'EQ011'});
 defeat(g);
 const blocked=Momentum.receipt(g);
 assert.equal(blocked.heavySwing,true);
 assert.equal(Momentum.pending(g,hero),null);
 assert.equal(Momentum.eligible(g,hero),false);
 const restored=structuredClone(g);
 delete restored[Momentum.field];Momentum.preserve(g,restored);
 restored.equipped[hero].Weapon='EQ004';
 assert.deepEqual(Momentum.moves(restored,hero),[]);
 const result=Momentum.decide(restored,hero,{offerId:blocked.id,tileKey:'1,0'});
 assert.match(result.error,/Heavy Swing prevents the free Move/);
 assert.equal(restored.heroRuntimeStates[hero].x,0);
 assert.equal(restored.heroRuntimeStates[hero].actions,0);

 const other=fixture({weapon:'EQ011'}).g,target=W.find(other,'original').en;
 assert.equal(W.damageEnemy(other,target,target.hp,{attackerId:hero,attackerKind:'hero',isAttack:false}).defeated,true);
 const offer=Momentum.pending(other,hero);
 assert.equal(offer.enemyId,'original');
 assert.equal(Momentum.decide(other,hero,{offerId:offer.id,tileKey:'1,0'}).cost,0);
});
