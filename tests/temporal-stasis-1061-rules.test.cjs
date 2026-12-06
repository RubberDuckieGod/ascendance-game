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
