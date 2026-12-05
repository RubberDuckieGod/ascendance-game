'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Healing=require('../public/healing-summons-rules-33627.js');
const Status=require('../public/status-rules-33627.js');

function game(){
 return {
  round:4,phase:'Hero Phase',partyHeroes:['Aldric','Lyra'],activeHero:'Aldric',hp:5,actions:2,hero:{x:0,y:0},conditions:[],
  lyra:{hp:3,actions:2,x:0,y:0,conditions:[]},levels:{Aldric:1,Lyra:1},
  equipped:{Aldric:{Weapon:'EQ024'},Lyra:{Weapon:'EQ037'}},
  campaign:{instanceId32537:'blessed-morningstar-combat',currentQuest:'Q018',activeEvent:'WE006',day:2,questAttempt:1},
  tiles:{'0,0':{id:'L064',revealed:true,enemies:[]}},
 };
}
const defeated=(id,token)=>({workbookId:id,hp:0,...(token?{encounterToken:token}:{})});

test('Morningstar uses printed Undead or Demon traits and never the Enemy name',()=>{
 assert.equal(Healing.morningstarTarget(defeated('E040')),true);
 assert.equal(Healing.morningstarTarget(defeated('E088')),true);
 assert.equal(Healing.morningstarTarget({...defeated('E033'),name:'Undead Demon',type:'Undead'}),false);
 assert.equal(Healing.morningstarTarget({type:'Demon'}),true);
 assert.equal(Healing.morningstarTarget({traits:'Fiend; Demons'}),true);
 assert.equal(Healing.morningstarTarget({type:'Daemonkin',name:'Undead Demon'}),false);
});

test('Divine Resolve takes the defeated group identity across reload, overlaps, and wearer changes',()=>{
 const g=game(),first=defeated('E040','enc-grave-patrol'),next=defeated('E041','enc-crypt-archers');
 g.activeEncounter320={token:'unrelated-nested-draw'};
 assert.equal(Healing.divineResolve(g,'Lyra',first),0);
 assert.equal(Healing.divineResolve(g,'Aldric',{...first,hp:1}),0);
 assert.equal(Healing.divineResolve(g,'Aldric',defeated('E033',first.encounterToken)),0);
 assert.equal(g.divineResolve1061,undefined);
 assert.equal(Healing.divineResolve(g,'Aldric',first),2);
 assert.equal(g.hp,7);assert.equal(g.actions,2);
 const restored=JSON.parse(JSON.stringify(g));
 restored.round++;
 restored.equipped.Aldric.Weapon='EQ003';restored.equipped.Lyra.Weapon='EQ024';
 assert.equal(Healing.divineResolve(restored,'Lyra',first),0);
 assert.equal(restored.lyra.hp,3);
 assert.equal(Healing.divineResolve(restored,'Lyra',next),2);
 assert.equal(restored.lyra.hp,5);
 assert.equal(restored.divineResolve1061.length,2);
 assert.equal(Healing.divineResolve(restored,'Lyra',first),0);
});

test('Divine Resolve follows normal recovery, spends the first defeat at full Health, and preserves old uses',()=>{
 const g=game(),enemy=defeated('E040');
 g.hp=Status.maxHp(g,'Aldric');
 assert.equal(Healing.divineResolve(g,'Aldric',enemy),0);
 assert.equal(g.divineResolve1061.length,1);
 g.hp=4;assert.equal(Healing.divineResolve(g,'Aldric',enemy),0);
 g.campaign.questAttempt++;
 g.conditions=['Withered'];assert.equal(Healing.divineResolve(g,'Aldric',enemy),1);assert.equal(g.hp,5);
 g.campaign.questAttempt++;
 g.conditions=['Disarmed'];assert.equal(Healing.divineResolve(g,'Aldric',enemy),0);assert.equal(g.divineResolve1061.length,2);
 g.conditions=[];
 g.equipmentLoot33612={eq024Enc:'Q018:2:3'};
 assert.equal(Healing.divineResolve(g,'Aldric',enemy),0);assert.equal(g.divineResolve1061.length,2);
 const packet={divineResolve1061:['untrusted']};
 Healing.preserveDivineResolve(g,packet);assert.deepEqual(packet.divineResolve1061,g.divineResolve1061);
 Healing.preserveDivineResolve(g,packet,{freshAttempt:true});assert.equal(packet.divineResolve1061,undefined);
});

test('The generic printed Demon branch receives Holy Strike and Divine Resolve with a real Weapon hit',()=>{
 const World=require('../public/enemy-world-v1074.js'),g=game();
 const sample={enemyUid1074:'generic-demon-rules-fixture',type:'Demon',name:'Rules fixture',hp:5,max:5,armor:0,conditions:[]};
 g.tiles={'0,0':{id:'L052',revealed:true,enemies:[sample]}};
 const hit={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true};
 const result=World.damageEnemy(g,sample,3,hit);
 assert.equal(result.damage,5);
 assert.equal(result.defeated,true);
 assert.equal(Healing.divineResolve(g,'Aldric',sample),2);
 assert.equal(g.hp,7);
 assert.equal(Healing.divineResolve(g,'Aldric',sample),0);
});
