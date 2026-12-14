'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../public/healing-summons-rules-33627.js');
const W=require('../public/enemy-world-v1074.js');
const S=W.S;
const hero='Lucien',id='H015-015';
const card=uid=>({id,uid,name:'Taunting Salute',cost:1,speed:'Action',category:'Utility'});
const enemy=(workbookId,uid,conditions=[])=>({workbookId,enemyUid1074:uid,name:workbookId==='E001'?'Goblin Raider':'Goblin Scout',hp:30,armor:3,conditions});
function fixture(){
 const held=[card('H015-015-0'),card('H015-015-1')];
 const target=enemy('E001','same-raider'),other=enemy('E004','same-scout'),hidden=enemy('E004','hidden-scout',['Hidden']),far=enemy('E001','offsite');
 const game={activeHero:hero,phase:'Hero Phase',round:2,partyHeroes:['Aldric',hero],hero:{x:0,y:0},hp:12,actions:2,
  heroRuntimeStates:{[hero]:{hp:9,maxHp:9,x:0,y:0,actions:3,conditions:[],hand:held.slice(),discard:[],deck:[]}},
  campaign:{currentQuest:'Q002',instanceId32537:'salute-proof',questAttempt:1},
  tiles:{'0,0':{id:'L000',name:'Stonebrook',revealed:true,edges:{N:true},enemies:[target,other,hidden]},
   '0,-1':{id:'L001',name:'Forest Path',revealed:true,edges:{S:true},enemies:[far]}},
  equipmentDecks:{},inventory:{Aldric:[],[hero]:[]},equipped:{Aldric:{Accessory:[]},[hero]:{Accessory:[]}}};
 return {game,target,other,hidden,far,held,actor:game.heroRuntimeStates[hero]};
}
const cast=(game,enemyUid,cardUid='H015-015-1',owner=hero)=>R.playCard(game,owner,{cardId:id,cardUid,enemyId:enemyUid});
const attack=(attackerId=hero,field='BASIC')=>({attackerId,attackerKind:'hero',isAttack:true,melee:true,equipmentCard1061:field});

test('Taunting Salute offers named local enemies and pays only the exact chosen physical card',()=>{
 const {game,actor,target,other,hidden,far,held}=fixture();
 assert.deepEqual(R.tauntingSaluteTargets1061(game).map(row=>[row.en.name,row.uid]),[['Goblin Raider',target.enemyUid1074],['Goblin Scout',other.enemyUid1074]]);
 for(const scope of [[hidden.enemyUid1074,held[1].uid],[far.enemyUid1074,held[1].uid],[target.enemyUid1074,'wrong-copy'],[target.enemyUid1074,held[1].uid,'Aldric']])
  assert.ok(cast(game,...scope).error);
 assert.equal(actor.actions,3);assert.deepEqual(actor.hand,held);assert.deepEqual(actor.discard,[]);
 assert.deepEqual(cast(game,target.enemyUid1074),{cardId:id,cardUid:held[1].uid,cost:1,enemyId:target.enemyUid1074,marked:true,enemyChanged1074:true});
 assert.equal(actor.actions,2);assert.deepEqual(actor.hand,[held[0]]);assert.deepEqual(actor.discard,[held[1]]);
 const [mark]=target.statusDurations33628.Marked.sources;
 assert.deepEqual([mark.source,mark.sourceHero,mark.duration],[id,hero,'Until the end of its next activation.']);
 assert.deepEqual(R.tauntingSaluteReceipt1061(game,target.enemyUid1074),[held[1].uid]);
 assert.deepEqual(other.conditions,[]);
});

test('Taunting Salute’s source-only Mark and its next Attack point survive an exact JSON save',()=>{
 const {game,target,other}=fixture();
 cast(game,target.enemyUid1074);
 const loaded=JSON.parse(JSON.stringify(game));
 const r=W.find(loaded,target.enemyUid1074).en,s=W.find(loaded,other.enemyUid1074).en;
 assert.equal(W.damageEnemyFromAttack(loaded,s,2,1,attack()).damage,2);
 assert.equal(W.damageEnemyFromAttack(loaded,r,2,1,attack('Aldric')).damage,2);
 assert.equal(W.damageEnemyFromAttack(loaded,r,-1,1,attack('Aldric')).damage,1);
 const quote=W.tauntingSaluteQuote1061(loaded,r,attack(),2,{minimum:1,withoutBonus:2});
 assert.deepEqual(quote,{enemyId:target.enemyUid1074,marked:1,cardUids:['H015-015-1'],minimum:1,withoutBonus:2});
 assert.equal(W.damageEnemyFromAttack(loaded,r,2,1,attack(hero,'H015-009')).damage,4);
 assert.equal(R.tauntingSaluteReceipt1061(loaded,target.enemyUid1074),null);
 assert.equal(W.damageEnemyFromAttack(loaded,r,2,1,attack()).damage,3);
 assert.ok(S.has(r,'Marked'));
});

test('Taunting Salute expires the Attack point at Lucien’s end and its independent Mark at the Enemy’s next activation end',()=>{
 const {game,target,other}=fixture();
 target.conditions.push('Marked');
 S.recordTemporaryApplication(target,'Marked',{source:'independent',sourceHero:'Aldric',round:2,duration:'Until the end of the round.',wasPresent:false});
 cast(game,target.enemyUid1074);
 W.heroEnd(game,hero);
 game.phase='Enemy Phase';
 assert.equal(R.tauntingSaluteReceipt1061(game,target.enemyUid1074),null);
 S.start(other,{token:'other-start',round:2});S.end(other,{token:'other-start',round:2});
 assert.equal(target.statusDurations33628.Marked.sources.length,2);
 assert.equal(W.damageEnemyFromAttack(game,target,2,1,attack(hero,'H015-005')).damage,3);
 S.start(target,{token:'target-start',round:2});
 assert.equal(target.statusDurations33628.Marked.sources.length,2);
 S.end(target,{token:'target-start',round:2});
 assert.deepEqual(target.statusDurations33628.Marked.sources.map(mark=>mark.source),['independent']);
 assert.equal(W.damageEnemyFromAttack(game,target,2,1,attack()).damage,2);
 S.expireRound(game,2);assert.equal(S.has(target,'Marked'),false);
});

test('Taunting Salute’s independent next-Attack point remains when Ward prevents the Mark',()=>{
 const {game,target}=fixture();target.conditions.push('Ward');
 assert.equal(cast(game,target.enemyUid1074).marked,false);
 assert.equal(S.has(target,'Ward'),false);assert.equal(S.has(target,'Marked'),false);
 assert.equal(W.damageEnemyFromAttack(game,target,1,1,attack()).damage,2);
 assert.equal(W.damageEnemyFromAttack(game,target,1,1,attack()).damage,1);
});
