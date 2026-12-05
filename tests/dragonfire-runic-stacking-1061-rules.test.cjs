'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../public/enemy-hero-attack-v1074.js'),W=require('../public/enemy-world-v1074.js');
const D=require('../public/downtime-rules-33622.js'),C=require('../public/enemy-catalog-v1074.js');
function fixture(weaponId='EQ004'){
 const item=(id,qty=1)=>({key:'loot:'+id,id,kind:'loot',qty});
 const g={partyHeroes:['Aldric'],activeHero:'Aldric',round:2,phase:'Hero Phase',gold:50,hero:{x:0,y:0},hp:12,actions:3,
  campaign:{instanceId32537:'dragonfire-rune',currentQuest:'Q037',downtime:true,day:2,
   lastQuestOutcome:{quest:'Q037',day:1,outcome:'Completed'},professionMastery3280:{Enchanting:4},factionReputation3342:{spiritCourt:1}},
  equipped:{Aldric:{Weapon:weaponId}},inventory:{Aldric:[item('LT069',2),item('LT064'),item('LT147')]},
  tiles:{'0,0':{id:'L129',name:'Spirit Court',terrain:'Forest',revealed:true,facilities:['Enchanting Table'],enemies:[]}},
  lootDiscard:[],conditions:[]};
 assert.equal(D.act(g,'Aldric','Craft').error,undefined);
 const target=D.craftState(g,'Aldric','CR183').targets.find(row=>row.slot==='Weapon');
 const installed=D.craft(g,'Aldric','CR183',{targetReference:target.reference,commandId:'actual-ember-rune-mount'});
 assert.equal(installed.error,undefined);
 g.campaign.downtime=false;
 const primary={...C.get('E001'),enemyId:'E001',hp:20,maxHp:20,armor:0,conditions:[{name:'Barrier',remaining:1}]};
 g.tiles['0,0'].enemies.push(primary);
 return {g,primary,instanceId:installed.attachment.targetId};
}

test('The exact Runic Weapon gains +1 and Dragonfire adds a separate point once to an actual surviving Enemy',()=>{
 const {g,primary,instanceId}=fixture();
 const etch=A.etchedWeaponAttack(g,'Aldric',{basic:true,tileKey:'0,0'});
 assert.equal(etch.instanceId,instanceId);
 const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,etchedWeapon1061:etch,eventId:'ember-and-rune'};
 const result=W.damageEnemy(g,primary,4,attack);
 assert.deepEqual({incoming:result.incoming,reported:result.damage,ember:result.dragonfire?.damage,hp:primary.hp},
  {incoming:5,reported:5,ember:1,hp:15});
 assert.deepEqual(g[W.dragonfireField].Aldric,{scope:g[W.dragonfireField].Aldric.scope,round:2,enemyUid:W.uid(g,primary),eventId:'ember-and-rune'});
 const rider=W.damageEnemy(g,primary,2,{...attack,isAttack:false,damageType:'Fire',equipmentRider1061:true});
 assert.equal(rider.damage,2);
 assert.equal(W.damageEnemy(g,primary,4,{...attack,eventId:'rune-next-attack'}).damage,5);
 assert.equal(g[W.dragonfireField].Aldric.eventId,'ember-and-rune');
 assert.equal(g.inventory.Aldric.find(row=>row.id==='LT147').qty,1);
});

test('Flaming Longsword Ignite counts the etched hit but keeps Blazing and Dragonfire separate',()=>{
 const {g,primary,instanceId}=fixture('EQ006');
 primary.conditions=[];
 const etch=A.etchedWeaponAttack(g,'Aldric',{basic:true,tileKey:'0,0'});
 assert.equal(etch.instanceId,instanceId);
 const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,damageType:'Physical',
  etchedWeapon1061:etch,eventId:'fiery-rune-hit'};
 const result=W.damageEnemy(g,primary,3,attack);
 assert.deepEqual({primary:result.primaryDamage,blazing:result.flamingLongsword?.blazingDamage,
  ignite:result.flamingLongsword?.ignite,ember:result.dragonfire?.damage,hp:primary.hp},
  {primary:4,blazing:1,ignite:true,ember:1,hp:14});
 assert.ok(primary.conditions.includes('Burning'));
 const second=W.damageEnemy(g,primary,3,{...attack,eventId:'fiery-rune-next-hit'});
 assert.equal(second.damage,4);
 assert.equal(second.flamingLongsword,undefined);
 assert.equal(second.dragonfire,undefined);
});
