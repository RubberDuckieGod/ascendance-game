'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');
const Attack=require('../public/enemy-hero-attack-v1074.js');

function fixture(){
 const enemy={id:'E031',roomEnemyId3301:'spirit',hp:14,max:14,conditions:[]};
 const game={round:2,phase:'Hero Phase',campaign:{currentQuest:'Q003'},partyHeroes:['Aldric','Lyra'],
  hp:12,hero:{x:0,y:0},lyra:{x:1,y:0,hp:8},inventory:{Aldric:[{id:'LT142',kind:'loot',qty:1}],Lyra:[]},
  equipped:{Aldric:{},Lyra:{}},tiles:{'0,0':{id:'L039',edges:{E:true},enemies:[]},'1,0':{id:'L004',edges:{W:true},enemies:[enemy]}}};
 W.state(game);
 return {game,enemy};
}
const spell={attackerId:'Lyra',attackerKind:'hero',isAttack:true,weaponAttack:false,damageType:'Arcane'};

test('LT142 an Attack made apart uses the Round opportunity even when a defense prevents all damage',()=>{
 const {game,enemy}=fixture();
 assert.equal(W.bannerAttackBonus(game,'Lyra'),0);
 assert.equal(W.damageEnemy(game,enemy,2,spell).damage,0);
 assert.equal(game.enemyRules1074.receipts.bannerAttacks1061.Lyra,2);
 game.lyra.x=0;
 assert.equal(W.bannerAttackBonus(game,'Lyra'),0);
 assert.equal(W.bannerAttackBonus(game,'Aldric'),1);
 game.round++;
 assert.equal(W.bannerAttackBonus(game,'Lyra'),1);
});

test('LT142 non-Attack damage and predictions leave the first actual Attack available',()=>{
 const {game,enemy}=fixture();
 game.lyra.x=0;
 const piece={key:'0,0'};
 assert.equal(Attack.preview(game,'Lyra',piece).breakdown.relic,1);
 assert.equal(game.enemyRules1074.receipts.bannerAttacks1061,undefined);
 W.damageEnemy(game,enemy,1,{...spell,isAttack:false});
 W.damageEnemy(game,enemy,1,{...spell,equipmentRider1061:true});
 assert.equal(W.bannerAttackBonus(game,'Lyra'),1);
 assert.equal(Attack.resolve(game,'Lyra',piece).breakdown.relic,1);
 assert.equal(Attack.resolve(game,'Lyra',piece).breakdown.relic,0);
});

test('LT142 a new phase snapshot preserves a known mark without admitting a future mark',()=>{
 const {game}=fixture();
 W.recordBannerAttack(game,'Aldric');
 const next=structuredClone(game);
 next.round=3;
 next.enemyRules1074.receipts.bannerAttacks1061={Lyra:3};
 W.preserveBannerAttacks(game,next);
 assert.deepEqual(next.enemyRules1074.receipts.bannerAttacks1061,{Aldric:2});
 const immediate=structuredClone(game);
 immediate.enemyRules1074.receipts.bannerAttacks1061={Lyra:2};
 W.preserveBannerAttacks(game,immediate);
 assert.deepEqual(immediate.enemyRules1074.receipts.bannerAttacks1061,{Aldric:2,Lyra:2});
 next.campaign.currentQuest='Q004';
 assert.equal(W.bannerAttackBonus(next,'Aldric'),1);
});

test('LT142 honors a known legacy same-Round use and excludes a defeated or absent bearer',()=>{
 const {game}=fixture();
 game.lyra.x=0;
 game.relicQuest3304={bannerUsed:{Lyra:2}};
 assert.equal(W.bannerAttackBonus(game,'Lyra'),0);
 game.round=3;
 game.hp=0;
 assert.equal(W.bannerAttackBonus(game,'Lyra'),0);
 game.hp=1;
 game.inventory.Aldric=[];
 assert.equal(W.bannerAttackBonus(game,'Lyra'),0);
});
