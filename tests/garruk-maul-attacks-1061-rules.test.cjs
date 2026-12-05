'use strict';

const assert=require('node:assert/strict');
const {test}=require('node:test');
const W=require('../public/enemy-world-v1074.js');
const Attack=require('../public/enemy-hero-attack-v1074.js');
const Downtime=require('../public/downtime-rules-33622.js');
const Maul=require('../public/maul-of-the-mountain-1061.js');
const Rampage=require('../public/garruk-rampage-1061.js');
const Titan=require('../public/garruk-titan-unbound-1061.js');
const Fury=require('../public/garruk-relentless-fury-1061.js');

const hero='Garruk',context={turnHero:hero,commandId:'paid-rampage'},card={id:'H012-007',uid:'physical-rampage',cost:2,speed:'Action'};
const enemy=(id,hp=50)=>({id:'E001',roomEnemyId3301:id,name:id,hp,max:50,armor:0,conditions:[]});
const tile=(name,edges,enemies=[])=>({id:'L001',name,edges,enemies,visited:true,revealed:true});
const material=(id,qty)=>({key:'loot:'+id,kind:'loot',id,qty});

function fixture(){
 const first=enemy('first'),second=enemy('second'),third=enemy('third');
 const actor={x:0,y:0,hp:7,maxHp:14,actions:3,conditions:[],hand:[{...card}],deck:[],discard:[]};
 const game={partyHeroes:[hero],activeHero:hero,phase:'Hero Phase',round:3,gold:50,xp:{Garruk:13500},
  heroRuntimeStates:{Garruk:actor},equipped:{Garruk:{Weapon:'EQ023'}},inventory:{Garruk:[material('LT069',2),material('LT064',1),material('LT147',1)]},lootDiscard:[],
  campaign:{instanceId32537:'typed-maul',currentQuest:'Q003',day:2,downtime:true,
   lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},professionMastery3280:{Enchanting:4}},
  tiles:{'0,0':{...tile('Origin',{E:true}),facilities:['Enchanting Table']},
   '1,0':tile('Clearing',{W:true},[first,second,third])}};
 assert.equal(Downtime.act(game,hero,'Craft').error,undefined);
 const target=Downtime.craftState(game,hero,'CR183').targets.find(row=>row.slot==='Weapon');
 const mount=Downtime.craft(game,hero,'CR183',{targetReference:target.reference});
 assert.equal(mount.error,undefined);
 game.campaign.downtime=false;
 return {game,actor,first,second,third,copy:mount.attachment.targetId};
}
const move=game=>Rampage.move(game,hero,{cardUid:card.uid,tileKey:'1,0'},context);
const hit=(game,enemyId)=>Rampage.strike(game,hero,{moveId:context.commandId,enemyId},context);

test('A surviving paid Rampage hit offers Earthbreaker once and cannot grant the defeat Basic',()=>{
 const {game,actor,first,second,copy}=fixture();
 const base=Attack.attackValue(game,hero,{key:'1,0'});
 assert.equal(move(game).cost,2);
 const result=hit(game,'first');
 const offer=Maul.pending(game,hero)[0];
 assert.equal(result.rampage.stage,'finished');
 assert.equal(first.hp,50-base-4);
 assert.equal(second.hp,50);
 assert.deepEqual([offer.hero,offer.target,offer.weapon],[hero,'first',copy]);
 assert.match(hit(game,'second').error,/Resolve the Earthbreaker choice/);
 assert.equal(Maul.decide(game,hero,offer.id,Maul.decline).declined,true);
 assert.match(hit(game,'second').error,/no current Rampage/);
 assert.equal(first.hp,50-base-4);
 assert.equal(actor.actions,1);
 assert.deepEqual(actor.discard.map(row=>row.uid),[card.uid]);
});

test('A defeat-earned Rampage Basic settles Earthbreaker before the exact Titan extra Attack',()=>{
 const {game,actor,first,second,third,copy}=fixture();
 assert.equal(Titan.start(game,hero,context).cost,1);
 const base=Attack.attackValue(game,hero,{key:'1,0'});
 first.hp=base+3;
 assert.equal(move(game).cost,2);
 assert.equal(hit(game,'first').rampage.stage,'bonus');
 assert.equal(Maul.pending(game,hero).length,0);
 assert.equal(hit(game,'second').rampage.attacks[1].damage,base+2);
 const maul=Maul.pending(game,hero)[0],titan=Titan.pending(game,hero);
 assert.equal(maul.target,'second');
 assert.equal(maul.weapon,copy);
 assert.equal(titan.weapon.instanceId,copy);
 assert.match(Titan.resolve(game,hero,{offerId:titan.id,targetId:'third'},context).error,/Resolve the Earthbreaker choice/);
 assert.match(Titan.resolve(game,hero,{offerId:titan.id,targetId:null},context).error,/Resolve the Earthbreaker choice/);
 assert.equal(Maul.decide(game,hero,maul.id,'0,0').moved,true);
 assert.equal(W.find(game,'second').key,'0,0');
 assert.deepEqual(Titan.targets(game).map(row=>row.id),['third']);
 third.conditions=['Immovable'];
 const followUp=Titan.resolve(game,hero,{offerId:titan.id,targetId:'third'},context);
 assert.equal(followUp.attack.damage,base+2);
 assert.equal(third.hp,50-base-2);
 assert.equal(second.hp,50-base-2);
 assert.equal(followUp.attack.weapon.instanceId,copy);
 assert.equal(Maul.pending(game,hero).length,0);
 assert.equal(Titan.pending(game,hero),null);
 assert.equal(actor.actions,0);
 assert.equal(game.dragonfireEmber1061.Garruk.eventId,context.commandId+':bonus');
});

test('Relentless Fury’s shared free Basic offers Earthbreaker before its Titan continuation',()=>{
 const {game,actor,first,second,copy}=fixture();
 assert.equal(Titan.start(game,hero,context).cost,1);
 actor.x=1;
 first.hp=1;
 const killed=W.damageEnemy(game,first,1,{isAttack:true,attackerId:hero,eventId:'primary'});
 assert.equal(killed.defeated,true);
 Fury.noteDefeat(game,hero,{eventId:'primary',enemyId:'first',hpBefore:1,hpAfter:0},context);
 const fury=Fury.pending(game,hero);
 const free=Fury.resolve(game,hero,{offerId:fury.id,targetId:'second'},context);
 assert.equal(free.attack.weapon.instanceId,copy);
 assert.equal(free.attack.hpAfter,second.hp);
 const maul=Maul.pending(game,hero)[0],titan=Titan.pending(game,hero);
 assert.equal(maul.target,'second');
 assert.match(Titan.resolve(game,hero,{offerId:titan.id,targetId:'third'},context).error,/Resolve the Earthbreaker choice/);
 assert.equal(Maul.decide(game,hero,maul.id,Maul.decline).declined,true);
 assert.equal(Titan.resolve(game,hero,{offerId:titan.id,targetId:null},context).declined,true);
 assert.equal(actor.actions,2);
});
