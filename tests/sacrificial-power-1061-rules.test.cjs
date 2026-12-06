'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../public/mechanics-rules-33621.js'),B=require('../public/battlefield-support-v1071.js');
const A=require('../public/enemy-hero-attack-v1074.js');
const hero='Mordren',op='PLAY_SACRIFICIAL_POWER_1061';
function fixture(){
 const card={id:'H014-011',uid:'sacrifice-card-first',name:'Sacrificial Power',cost:1,speed:'Action',category:'Support'};
 const copy={...card,uid:'sacrifice-card-second'};
 const unit={hp:8,x:0,y:0,actions:3,conditions:[],hand:[card,copy],discard:[],deck:[],nextAttackBonus:1};
 const game={round:2,phase:'Hero Phase',activeHero:hero,partyHeroes:[hero],heroRuntimeStates:{[hero]:unit},
  levels:{[hero]:4},equipped:{[hero]:{Accessory:[]}},campaign:{instanceId32537:'sacrifice-fixture',currentQuest:'Q003'},
  tiles:{'0,0':{edges:{E:true},enemies:[]},'1,0':{edges:{W:true,E:true},enemies:[]},'2,0':{edges:{W:true},enemies:[]}}};
 for(const location of ['0,0','0,0','2,0'])assert.ok(B.place(game,location));
 const [local,spare,distant]=B.pieces(game);B.damage(game,local.id,1);
 return {game,unit,card,copy,local,spare,distant};
}
const attack={attackerId:hero,attackerKind:'hero',isAttack:true};
const play=(game,card,piece,args={})=>M.action(game,hero,op,{cardUid:card.uid,pieceId:piece.id,...args});

test('Sacrificial Power pays both physical copies and distinct Servants but grants only +4 to one actual Attack',()=>{
 const {game,unit,card,copy,local,spare,distant}=fixture();
 assert.deepEqual(play(game,card,distant),{cardId:card.id,cost:1,pieceId:distant.id,locationKey:'2,0',attackBonus:4});
 assert.deepEqual(play(game,copy,local),{cardId:copy.id,cost:1,pieceId:local.id,locationKey:'0,0',attackBonus:4});
 assert.deepEqual(unit.hand,[]);assert.deepEqual(unit.discard,[card,copy]);assert.equal(unit.actions,1);
 assert.deepEqual(B.pieces(game).map(p=>p.id),[spare.id]);assert.equal(unit.nextAttackBonus,1);
 const damage={withoutBonus:2,minimum:1};
 assert.equal(M.sacrificialAttackDamage(game,hero,{...attack,isAttack:false},2,damage),null);
 assert.equal(M.sacrificialAttackDamage(game,hero,{...attack,equipmentRider1061:true},2,damage),null);
 assert.equal(M.sacrificialAttackDamage(game,hero,attack,3,damage),null);
 const proof=M.sacrificialAttackDamage(game,hero,attack,2,damage);
 assert.deepEqual(proof,{cardUid:copy.uid,withoutBonus:2,minimum:1,damage:6});
 assert.equal(M.sacrificialAttackDamage(game,hero,attack,0,{withoutBonus:-8,minimum:0}).damage,1);
 assert.equal(M.consumeSacrificialPower(game,hero,card.uid),false);
 assert.equal(M.consumeSacrificialPower(game,hero,copy.uid),true);
 assert.equal(M.sacrificialAttackDamage(game,hero,attack,2,damage),null);
 assert.equal(unit.nextAttackBonus,1);
});

test('Sacrificial Power persists in the same saved activation, expires at turn end and refuses invalid plays',()=>{
 const {game,unit,card,copy,spare,distant}=fixture();
 for(const args of [{cardUid:'false'},{pieceId:'retired'},{turnHero:'Aldric'},{pending:true}]){
  const before=structuredClone(game);assert.ok(play(game,card,spare,args).error);assert.deepEqual(game,before);
 }
 assert.equal(play(game,card,spare).cost,1);
 const loaded=structuredClone(game);
 loaded.roomAuthority3300={turnHero:null};
 M.preserveSacrificialPower(game,loaded);
 assert.equal(M.sacrificialPower(loaded,hero),null);
 loaded.roomAuthority3300.turnHero=hero;
 assert.equal(M.sacrificialPower(loaded,hero).cardUid,card.uid);
 assert.ok(M.consumeSacrificialPower(game,hero,card.uid));
 assert.equal(play(game,copy,distant).cost,1);
 assert.equal(M.sacrificialPower(game,hero).cardUid,copy.uid);
 M.expireSacrificialPower(game,hero);
 assert.equal(M.sacrificialPower(game,hero),null);
 game.activeHero='Aldric';
 assert.equal(M.sacrificialAttackDamage(game,hero,attack,2,{withoutBonus:2,minimum:1}),null);
 assert.equal(unit.nextAttackBonus,1);
});

test('Hostile object Attack resolution spends the printed bonus once and preview does not spend it',()=>{
 const {game,card,spare}=fixture(),target={key:'0,0'},base=A.preview(game,hero,target).attackValue;
 assert.equal(play(game,card,spare).cost,1);
 assert.equal(A.preview(game,hero,target).attackValue,base+4);
 assert.equal(M.sacrificialPower(game,hero).cardUid,card.uid);
 const attack=A.resolve(game,hero,target);
 assert.equal(attack.attackValue,base+4);
 assert.equal(M.sacrificialPower(game,hero),null);
 assert.equal(A.preview(game,hero,target).attackValue,base-1);
});
