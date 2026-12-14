'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const Stasis=require('../public/temporal-stasis-1061.js');
const W=require('../public/enemy-world-v1074.js'),S=W.S;

function setup({weapon='EQ061',arcane=true}={}){
 const hero='Vaelis',token='stasis-encounter',enemy={...W.C.get('E001'),enemyId:'E001',hp:6,encounterToken:token};
 const card={id:Stasis.cardId,uid:'physical-stasis',cost:2,speed:'Reaction',traits:'Arcane; Time; Spell'};
 const drawn={id:'H001-001',uid:'physical-return-draw'};
 const caster={hp:4,maxHp:7,actions:weapon==='EQ061'?1:2,x:1,y:0,conditions:[],hand:[card],deck:[],discard:[],
  statusActivation33627:{start:'vaelis-current-turn'}};
 const g={round:1,phase:'World Phase',hero:{x:0,y:0},hp:2,maxHp:12,actions:3,conditions:[],heroDeck:[drawn],heroHand:[],heroDiscard:[],
  heroRuntimeStates:{Vaelis:caster},partyHeroes:['Aldric',hero],campaign:{instanceId32537:'temporal-stasis',currentQuest:'Q003'},
  activeEncounter320:{id:'EN001',token},equipped:{Vaelis:{Weapon:weapon}},tiles:{
   '0,0':{id:'L003',revealed:true,edges:{E:1},enemies:[enemy]},
   '1,0':{id:'L068',arcaneUntilRound:arcane?1:undefined,revealed:true,edges:{W:1,E:1},enemies:[]},
   '2,0':{id:'L003',revealed:true,edges:{W:1},enemies:[]}}};
 const cast=(target,amount,options={})=>{
  let play;
  S.heroDamage(g,target,amount,{...options,beforeDefeat:loss=>!!(play=Stasis.play(g,target,card.uid,loss))});
  return play;
 };
 return {g,caster,cast,card,drawn,token};
}

test('Temporal Stasis spends first Arcane Focus, removes a living Hero and returns them on Vaelis’s next real turn',()=>{
 const {g,caster,card,cast,drawn,token}=setup();
 const result=cast('Aldric',3);
 assert.equal(result.cost,1);assert.equal(result.staffEncounter,token);
 assert.deepEqual(caster.discard,[card]);assert.equal(caster.actions,0);
 assert.equal(g.hp,1);assert.equal(g.actions,0);
 assert.deepEqual(g.hero,{x:9999,y:9999});
 assert.equal(S.canEnemyTarget(g,'Aldric'),false);
 assert.match(S.actionError(g),/off the battlefield/);
 assert.equal(S.heroDamage(g,'Aldric',10),0);
 assert.equal(S.recoveryAmount(g,5),0);
 const draw=target=>{assert.equal(target,'Aldric');g.heroHand.push(g.heroDeck.shift());};
 assert.deepEqual(Stasis.returnAtStart(g,'Aldric','aldric-next-turn',{draw}),[]);
 assert.deepEqual(Stasis.returnAtStart(g,'Vaelis','vaelis-current-turn',{draw}),[]);
 caster.x=2;
 const saved=structuredClone(g);
 assert.deepEqual(Stasis.due(saved,'vaelis-next-turn'),[{target:'Aldric',from:'0,0',draw:true}]);
 assert.deepEqual(Stasis.returnAtStart(g,'Vaelis','vaelis-next-turn',{draw}),[{target:'Aldric',from:'0,0',draw:true}]);
 assert.deepEqual(Stasis.returnAtStart(g,'Vaelis','vaelis-next-turn',{draw}),[]);
 assert.deepEqual(g.hero,{x:0,y:0});assert.equal(g.hp,1);assert.deepEqual(g.heroHand,[drawn]);
});

test('Temporal Stasis keeps the casting location for its draw and can return Vaelis himself',()=>{
 const {g,caster,card,cast}=setup({weapon:'EQ069',arcane:false});
 assert.equal(cast('Vaelis',9).cost,2);
 assert.equal(caster.hp,1);assert.equal(S.canEnemyTarget(g,'Vaelis'),false);
 assert.deepEqual(g.enemyRules1074.apprenticeWandCasts1061.Vaelis,{cardId:card.id,cardUid:card.uid,round:1});
 g.tiles['1,0'].arcaneUntilRound=g.round;
 let count=0;
 assert.deepEqual(Stasis.returnAtStart(g,'Vaelis','vaelis-return',{draw:()=>count++}),[{target:'Vaelis',from:'1,0',draw:false}]);
 assert.equal(caster.x,1);assert.equal(caster.hp,1);assert.equal(count,0);
});

test('Temporal Stasis checks the final lethal amount, living target, blocked connections and normal two-Action cost',()=>{
 const {g,caster,cast,card,token}=setup();
 g.conditions=['Barrier'];
 assert.equal(cast('Aldric',3),undefined);
 assert.equal(g.hp,1);assert.equal(caster.hand[0],card);assert.equal(caster.actions,1);
 g.blockedConnections={'0,0>1,0':true};
 assert.equal(Stasis.option(g,'Aldric'),null);
 delete g.blockedConnections;
 caster.apprenticeStaffUsedEncounter32611=token;
 assert.equal(Stasis.option(g,'Aldric'),null);
 caster.actions=2;
 assert.equal(Stasis.option(g,'Aldric').cost,2);
 assert.equal(cast('Aldric',3,{unavoidable:true}),undefined);
 assert.equal(g.hp,0);assert.equal(caster.discard.length,0);
});

test('A final Blightling’s Rot Cloud uses its triggering Encounter for Arcane Focus and still requires lethal Health loss',()=>{
 const {g,caster,card,token}=setup();
 const {rotCloudOffer}=require('../server/temporal-stasis-1061.js');
 const enemy={enemyId:'E069',encounterToken:token,hp:0};
 g.phase='Hero Phase';g.hp=1;g.tiles['0,0'].enemies=[enemy];
 const trigger=Stasis.rotCloudEncounter(g,enemy),effect={type:'damage',sourceId:'E069',ability:Stasis.rotCloud,
  sourceUid:'defeated-blightling',round:1,targetId:'Aldric',amount:1};
 delete g.activeEncounter320;
 assert.equal(W.all(g).length,0);
 assert.equal(Stasis.option(g,'Aldric',card.uid),null);
 assert.equal(rotCloudOffer(g,effect,trigger,card.uid).cost,1);
 g.conditions=['Protected'];
 assert.equal(rotCloudOffer(g,effect,trigger,card.uid),null);
 assert.deepEqual(g.conditions,['Protected']);
 g.conditions=[];caster.apprenticeStaffUsedEncounter32611=token;
 assert.equal(rotCloudOffer(g,effect,trigger,card.uid),null);
});

const heroClaim=require('../server/temporal-stasis-hero-claim-1061.js');
function fireClaim({health=2,conditions=[],staff=false,arcane=false}={}){
 const {g,caster,card}=setup({weapon:staff?'EQ061':'EQ069',arcane});
 const source={...W.C.get('E014'),enemyId:'E014',enemyUid1074:'real-firestarter',
  roomEnemyId3301:'room-firestarter',hp:6,encounterToken:g.activeEncounter320.token};
 g.tiles['0,0'].id='L001';
 g.tiles['0,0'].enemies=[];
 g.tiles['1,0'].enemies=[source];
 g.tiles['2,0'].id='L003';
 g.campaign.currentQuest='Q007';
 g.hp=health;
 g.conditions=conditions;
 const plan=W.A.actionPlan(W.context(g,source),{id:'Aldric',key:'0,0',hp:health});
 assert.ok(plan.effects.some(effect=>effect.ability==='E014.FireBomb'&&effect.key==='0,0'));
 W.applyPlan(g,source,plan);
 const [fire]=W.state(g).pieces;
 g.round=2;
 g.phase='Hero Phase';
 if(arcane)g.tiles['1,0'].arcaneUntilRound=g.round;
 const start={target:'Aldric',token:'q007-aldric-t2',requestId:'issued-room-nonce',commandId:'auth-claim'};
 S.heroStart(g,start.target,{token:start.token});
 return {g,source,fire,caster,card,start};
}

for(const health of [1,2])test(`Temporal Stasis held Hero Claim saves the exact Fire Bomb at ${health} Health`,()=>{
 const {g,source,fire,caster,card,start}=fireClaim({health,arcane:true});
 const opening=structuredClone(g),held=heroClaim.hold(g,start);
 assert.deepEqual(g,opening);
 assert.deepEqual(held.plan.fire,{id:fire.id,key:'0,0',sourceUid:source.enemyUid1074,roomEnemyId:source.roomEnemyId3301});
 assert.deepEqual([held.plan.beforeHealth,held.plan.lethalDamage,held.plan.cardUid,held.plan.cost,held.plan.draw],
  [health,2,card.uid,2,true]);
 const answer={requestId:start.requestId,commandId:start.commandId,accept:true};
 assert.equal(heroClaim.settle(g,held,'Aldric',answer),null);
 assert.equal(heroClaim.settle(g,held,'Vaelis',{...answer,commandId:'another-claim'}),null);
 assert.equal(heroClaim.settle(g,{...held,plan:{...held.plan,cardUid:'another-card'}},'Vaelis',answer),null);
 const result=heroClaim.settle(g,JSON.parse(JSON.stringify(held)),'Vaelis',answer);
 assert.deepEqual(g,opening);
 const saved=result.game,affected=W.S.body(saved,'Aldric');
 assert.equal(affected.hp,1);
 assert.equal(affected.actions,0);
 assert.deepEqual(W.S.position(saved,'Aldric'),{x:9999,y:9999});
 assert.deepEqual(affected[Stasis.field],result.play.stasis);
 assert.deepEqual(W.S.body(saved,'Vaelis').discard,[card]);
 assert.deepEqual(W.S.body(saved,'Vaelis').hand,[]);
 assert.equal(W.S.body(saved,'Vaelis').actions,caster.actions-2);
 assert.deepEqual(W.find(saved,source.roomEnemyId3301).en.heroDamageRecipients1061,health===2?{round:2,heroes:['Aldric']}:undefined);
 assert.equal(heroClaim.settle(saved,held,'Vaelis',answer),null);
 const returned=Stasis.returnAtStart(saved,'Vaelis','following-turn',{draw:target=>saved.heroHand.push(saved.heroDeck.shift())});
 assert.deepEqual(returned,[{target:'Aldric',from:'0,0',draw:true}]);
 assert.deepEqual([saved.hp,saved.hero.x,saved.hero.y,saved.heroHand.length],[1,0,0,1]);
});

test('Temporal Stasis held Hero Claim decline settles lethal Fire and preserves the held card and Actions',()=>{
 const {g,source,caster,card,start}=fireClaim({staff:true});
 const held=heroClaim.hold(g,start);
 assert.equal(held.plan.cost,1);
 const answer={requestId:held.requestId,commandId:held.commandId,accept:false};
 const result=heroClaim.settle(g,held,'Vaelis',answer);
 assert.equal(result.game.hp,0);
 assert.deepEqual(W.find(result.game,source.roomEnemyId3301).en.heroDamageRecipients1061,{round:2,heroes:['Aldric']});
 assert.deepEqual(W.S.body(result.game,'Vaelis').hand,[card]);
 assert.equal(W.S.body(result.game,'Vaelis').actions,caster.actions);
 assert.equal(result.play,null);
 assert.equal(g.hp,2);
});

test('Temporal Stasis held Hero Claim ignores nonlethal, prevented, blocked and stale Fire',()=>{
 const healthy=fireClaim({health:3});
 assert.equal(heroClaim.hold(healthy.g,healthy.start),null);
 const defended=fireClaim({conditions:['Protected']});
 assert.equal(heroClaim.hold(defended.g,defended.start),null);
 const {g,source,caster,start}=fireClaim();
 const held=heroClaim.hold(g,start),answer={requestId:start.requestId,commandId:start.commandId,accept:true};
 g.blockedConnections={'0,0>1,0':true};
 assert.equal(heroClaim.hold(g,start),null);
 delete g.blockedConnections;
 assert.equal(heroClaim.hold(g,{...start,token:'another-activation'}),null);
 caster.actions=1;
 assert.equal(heroClaim.settle(g,held,'Vaelis',answer),null);
 caster.actions=2;
 source.roomEnemyId3301='replacement-room-id';
 assert.equal(heroClaim.settle(g,held,'Vaelis',answer),null);
 source.roomEnemyId3301=held.plan.fire.roomEnemyId;
 W.state(g).pieces=[];
 assert.equal(heroClaim.settle(g,held,'Vaelis',answer),null);
 assert.equal(g.hp,2);
});

test('Temporal Stasis held Hero Claim honors a surviving Fire marker without crediting a different Firestarter',()=>{
 const {g,source,fire,start}=fireClaim();
 const other={...structuredClone(source),enemyUid1074:'other-firestarter',roomEnemyId3301:'other-room-enemy'};
 // The Encounter remains active but the Fire Token outlives its specific creator.
 g.tiles['1,0'].enemies=[other];
 assert.equal(W.find(g,source.roomEnemyId3301),null);
 const held=heroClaim.hold(g,start);
 assert.deepEqual(held.plan.fire,{id:fire.id,key:'0,0',sourceUid:source.enemyUid1074,roomEnemyId:null});
 const answer={requestId:start.requestId,commandId:start.commandId,accept:true};
 const result=heroClaim.settle(g,held,'Vaelis',answer);
 assert.equal(result.game.hp,1);
 assert.deepEqual(W.S.position(result.game,'Aldric'),{x:9999,y:9999});
 assert.equal(W.find(result.game,other.roomEnemyId3301).en.heroDamageRecipients1061,undefined);
});
