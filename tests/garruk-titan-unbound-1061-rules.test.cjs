'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const T=require('../public/garruk-titan-unbound-1061.js'),W=require('../public/enemy-world-v1074.js');
const A=require('../public/enemy-hero-attack-v1074.js'),C=require('../public/enemy-catalog-v1074.js');
const I=require('../public/equipment-instances-1061.js');

function fixture(){
 const enemy=(uid,conditions=[])=>({...C.get('E001'),id:'E001',enemyId:'E001',roomEnemyId3301:uid,
  hp:30,max:30,armor:0,conditions});
 const primary=enemy('goblin-primary'),extra=enemy('goblin-extra'),hidden=enemy('goblin-hidden',['Hidden']);
 const away=enemy('goblin-away');
 const g={partyHeroes:['Garruk','Aldric'],activeHero:'Garruk',round:3,phase:'Hero Phase',
  campaign:{currentQuest:'Q003',instanceId32537:'titan-campaign',questAttempt:1},xp:{Garruk:13500},
  hero:{x:0,y:0},hp:12,maxHp:12,actions:2,conditions:[],equipped:{Garruk:{Weapon:'EQ021'}},
  heroRuntimeStates:{Garruk:{x:0,y:0,hp:14,maxHp:14,actions:3,conditions:[],statusActivation33627:{start:'current-turn'}}},
  tiles:{'0,0':{id:'L003',name:'Open Plains',edges:{E:true},revealed:true,enemies:[primary,extra,hidden]},
   '1,0':{id:'L004',name:'Open Road',edges:{W:true},revealed:true,enemies:[away]}}};
 I.storeEquipped(g,'Garruk','Weapon',0,{id:'EQ021',key:'equipment:EQ021',kind:'equipment',qty:1,instanceId:'titan-axe'});
 return {g,primary,extra,hidden,away,actor:g.heroRuntimeStates.Garruk};
}

const context={turnHero:'Garruk'};
test('Titan Unbound spends one general Action and runs through the end of the next actual Garruk turn',()=>{
 const {g,actor}=fixture(),before=A.attackValue(g,'Garruk',{key:'0,0'});
 assert.match(T.start(g,'Aldric',context).error,/Level 16/);
 assert.match(T.start(g,'Garruk',{turnHero:'Aldric'}).error,/current Hero turn/);
 const experience=g.xp.Garruk;g.xp.Garruk=0;
 assert.match(T.start(g,'Garruk',context).error,/Level 16/);g.xp.Garruk=experience;
 actor.attackOnlyActions=3;
 assert.match(T.start(g,'Garruk',context).error,/one general Action/);delete actor.attackOnlyActions;
 assert.deepEqual(T.start(g,'Garruk',context),{active:true,cost:1});
 assert.equal(actor.actions,2);
 assert.equal(A.attackValue(g,'Garruk',{key:'0,0'}),before+5);
 assert.match(T.start(g,'Garruk',context).error,/already been used this Quest/);
 const move={type:'moveHero',targetId:'Garruk',toKey:'1,0',forced:true};
 assert.equal(W.moveUnit(g,move),false);
 assert.equal(W.heroEnd(g,'Garruk',{token:'current-turn'}),true);
 assert.equal(T.active(g),true);
 W.heroStart(g,'Aldric',{token:'other'});W.heroEnd(g,'Aldric',{token:'other'});
 assert.equal(T.active(g),true);
 W.heroStart(g,'Garruk',{token:'same-round-extra-turn'});
 assert.equal(T.receipt(g).next,'same-round-extra-turn');
 assert.equal(W.moveUnit(g,move),false);
 W.heroEnd(g,'Garruk',{token:'same-round-extra-turn'});
 assert.equal(T.active(g),false);
 assert.equal(A.attackValue(g,'Garruk',{key:'0,0'}),before);
 assert.equal(W.moveUnit(g,move),true);
 assert.equal(actor.x,1);
 assert.match(T.start(g,'Garruk',context).error,/already been used this Quest/);
});

test('Titan Unbound records one exact co-located extra Basic Attack with the current physical Weapon',()=>{
 const {g,primary,extra,actor}=fixture();
 assert.equal(T.start(g,'Garruk',context).error,undefined);
 W.damageEnemy(g,primary,3,{isAttack:true,weaponAttack:true,attackerId:'Garruk'});
 actor.actions--;
 const offer=T.offer(g,'Garruk',{eventId:'basic-1',enemyId:'goblin-primary'},context);
 assert.deepEqual(offer.weapon,{id:'EQ021',instanceId:'titan-axe'});
 assert.deepEqual(T.targets(g).map(({id})=>id),['goblin-extra']);
 for(const targetId of ['goblin-primary','goblin-hidden','goblin-away'])
  assert.match(T.resolve(g,'Garruk',{offerId:offer.id,targetId},context).error,/different visible Enemy/);
 assert.equal(actor.actions,1);
 const previous=I.equippedAt(g,'Garruk','Weapon');
 I.storeEquipped(g,'Garruk','Weapon',0,{...previous,instanceId:'other-axe'});
 assert.match(T.resolve(g,'Garruk',{offerId:offer.id,targetId:'goblin-extra'},context).error,/Weapon changed/);
 I.storeEquipped(g,'Garruk','Weapon',0,previous);
 const expected=A.attackValue(g,'Garruk',{key:'0,0'}),result=T.resolve(g,'Garruk',{offerId:offer.id,targetId:'goblin-extra'},context);
 assert.equal(result.error,undefined);
 assert.equal(extra.hp,30-expected);
 assert.equal(primary.hp,27);
 assert.equal(actor.actions,1);
 assert.deepEqual(result.attack,{primaryId:offer.id,enemyId:'goblin-extra',hpBefore:30,hpAfter:extra.hp,damage:expected,
  weapon:{id:'EQ021',instanceId:'titan-axe'}});
 assert.equal(T.offer(g,'Garruk',{eventId:'basic-1',enemyId:'goblin-primary'},context),null);
 assert.match(T.resolve(g,'Garruk',{offerId:offer.id,targetId:'goblin-extra'},context).error,/no current Titan/);
 const saved=JSON.parse(JSON.stringify(g));
 assert.deepEqual(T.receipt(saved).attacks,[result.attack]);
});

test('Titan Unbound restores only the authority receipt and allows decline with no remaining Actions',()=>{
 const {g,actor}=fixture();
 assert.equal(T.start(g,'Garruk',context).error,undefined);
 actor.actions=0;
 const id=T.offer(g,'Garruk',{eventId:'last-basic',enemyId:'goblin-primary'},context).id;
 const stale=structuredClone(g);delete stale.garrukTitan1061;
 T.preserve(g,stale);
 assert.deepEqual(T.pending(stale),T.pending(g));
 assert.equal(T.resolve(stale,'Garruk',{offerId:id,targetId:null},context).declined,true);
 assert.equal(T.pending(stale),null);
 assert.equal(stale.heroRuntimeStates.Garruk.actions,0);
 const newAttempt=structuredClone(stale);newAttempt.campaign.questAttempt++;
 T.preserve(stale,newAttempt,{freshAttempt:true});
 assert.equal(T.receipt(newAttempt),null);
 assert.equal(newAttempt.garrukTitan1061,undefined);
 const injected=structuredClone(g);T.preserve({campaign:g.campaign},injected);
 assert.equal(T.receipt(injected),null);
});

test('Titan Unbound excludes both old-location and new-location targets after an accepted Reckless Momentum Move',()=>{
 const M=require('../public/garruk-reckless-momentum-1061.js'),hero='Garruk';
 const {g,actor,primary,extra,away}=fixture();
 assert.equal(T.start(g,hero,context).cost,1);
 actor.actions=0;
 primary.hp=1;
 W.damageEnemy(g,primary,3,{attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,eventId:'basic-defeat'});
 const followUp=T.offer(g,hero,{eventId:'basic-defeat',enemyId:primary.roomEnemyId3301},context);
 assert.deepEqual(T.targets(g).map(({id})=>id),[extra.roomEnemyId3301]);
 const momentum=M.pending(g,hero);
 assert.deepEqual(M.decide(g,hero,{offerId:momentum.id,tileKey:'1,0'}).moved,[hero]);
 assert.deepEqual([actor.x,actor.actions],[1,0]);
 assert.deepEqual(T.targets(g),[]);
 for(const targetId of [extra.roomEnemyId3301,away.roomEnemyId3301]){
  assert.match(T.resolve(g,hero,{offerId:followUp.id,targetId},context).error,/different visible Enemy/);
 }
 assert.equal(T.resolve(g,hero,{offerId:followUp.id,targetId:null},context).declined,true);
 assert.equal(T.pending(g),null);
 assert.deepEqual([extra.hp,away.hp],[30,30]);
});

test('EQ114 Titan Unbound ends its valid follow-up at the second Attack and never offers a third',()=>{
 const {g,primary,extra,actor}=fixture();
 g.equipped.Garruk.Weapon='EQ114';
 g.equippedInstances1061.Garruk.Weapon.id='EQ114';
 assert.equal(T.start(g,'Garruk',context).cost,1);
 W.damageEnemy(g,primary,1,{attackerId:'Garruk',isAttack:true,eventId:'first'});
 const offer=T.offer(g,'Garruk',{eventId:'first',enemyId:primary.roomEnemyId3301},context);
 assert.equal(offer?.id,'first');
 const second=T.resolve(g,'Garruk',{offerId:offer.id,targetId:extra.roomEnemyId3301},context);
 assert.ok(second.attack.damage>0);
 assert.equal(actor.actions,2);
 assert.equal(T.pending(g),null);
 assert.equal(T.offer(g,'Garruk',{eventId:'second',enemyId:extra.roomEnemyId3301},context),null);
 T.receipt(g).offer=offer; // An older saved follow-up cannot authorize a third hit.
 assert.deepEqual(T.targets(g),[]);
 const saved=structuredClone(g);
 assert.match(T.resolve(g,'Garruk',{offerId:offer.id,targetId:extra.roomEnemyId3301},context).error,/Slow Reload/);
 assert.deepEqual(g,saved);
});
