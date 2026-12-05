'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const S=require('../public/status-rules-33627.js');
const W=require('../public/enemy-world-v1074.js');
function game(){
 return {round:1,phase:'Hero Phase',partyHeroes:['Aldric','Lyra'],hp:12,maxHp:12,actions:3,hero:{x:0,y:0},
  lyra:{hp:8,maxHp:8,actions:3,x:0,y:0},armorBuff:2,
  campaign:{instanceId32537:'defensive-slash-ordinary',currentQuest:'Q003',questStatus:{Q003:'Available'},day:1}};
}
test('Defensive Slash contributes its own additive Armor after zero damage and expires on Aldric’s actual next activation',()=>{
 const g=game(),enemy={enemyId:'E001',hp:6,maxHp:6,conditions:['Protected']};
 g.tiles={'0,0':{enemies:[enemy]}};
 S.heroStart(g,'Aldric',{token:'aldric-one'});
 const hit=W.damageEnemy(g,enemy,1,{attackerId:'Aldric',attackerKind:'hero',isAttack:true});
 assert.equal(hit.damage,0);assert.equal(enemy.hp,6);assert.equal(S.has(enemy,'Protected'),false);
 assert.equal(S.recordDefensiveSlash1061(g,'exact-one','first-hit'),true);
 assert.equal(S.recordDefensiveSlash1061(g,'exact-one','first-hit'),false);
 assert.equal(g.armorBuff,2);assert.equal(S.defensiveSlashArmor1061(g,'Aldric'),1);
 assert.equal(S.recordDefensiveSlash1061(g,'exact-two','second-hit'),true);
 assert.equal(S.defensiveSlashArmor1061(g,'Aldric'),2);assert.equal(S.defensiveSlashArmor1061(g,'Lyra'),0);
 S.heroEnd(g,'Aldric',{token:'aldric-one'});
 g.round++;
 const reload=structuredClone(g);
 S.heroStart(reload,'Lyra',{token:'lyra-two'});
 assert.equal(S.defensiveSlashArmor1061(reload,'Aldric'),2);
 assert.equal(W.normalHero(reload,'Aldric').armor,2);
 S.heroStart(reload,'Aldric',{token:'aldric-two'});
 assert.equal(S.defensiveSlashArmor1061(reload,'Aldric'),0);assert.equal(reload.armorBuff,2);
});

test('Defensive Slash preserves its server receipt through snapshots but cannot be minted or carried into another Quest',()=>{
 const g=game(),mid=structuredClone(g);S.recordDefensiveSlash1061(g,'exact-card','hit-1');
 S.preserveDefensiveSlash1061(g,mid);
 assert.equal(S.defensiveSlashArmor1061(mid,'Aldric'),1);
 mid.campaign.currentQuest='Q004';S.preserveDefensiveSlash1061(g,mid);
 assert.equal(S.defensiveSlashArmor1061(mid,'Aldric'),0);
 assert.equal(Object.hasOwn(mid,S.defensiveSlashField1061),false);
 const forged=structuredClone(g);S.preserveDefensiveSlash1061(game(),forged);
 assert.equal(S.defensiveSlashArmor1061(forged,'Aldric'),0);
});

test('Pommel Strike applies Stunned only after damage to a living Enemy in Aldric’s Location and expires at activation end',()=>{
 const g=game(),target={enemyId:'E001',name:'Goblin Raider',hp:6,conditions:[]},far={...target,conditions:[]};
 g.tiles={'0,0':{enemies:[target]},'1,0':{enemies:[far]}};
 assert.equal(W.pommelStrike1061(g,target,0),false);
 assert.equal(W.pommelStrike1061(g,far,1),false);
 assert.equal(W.pommelStrike1061(g,target,1),true);
 const restored=structuredClone(g).tiles['0,0'].enemies[0];
 assert.equal(restored.statusDurations33628.Stunned.duration,'Until the end of its next activation.');
 S.expire(restored,'round',{round:2});
 assert.equal(S.has(restored,'Stunned'),true);
 const activation=S.start(restored,{round:2,token:'raider-next'});
 assert.equal(activation.stunned,true);
 S.end(restored,{round:2,token:'raider-next'});
 assert.equal(S.has(restored,'Stunned'),false);
 target.conditions=['Ward'];
 assert.equal(W.pommelStrike1061(g,target,1),false);
 assert.equal(S.has(target,'Stunned'),false);assert.equal(S.has(target,'Ward'),false);
 target.hp=0;
 assert.equal(W.pommelStrike1061(g,target,2),false);
});
