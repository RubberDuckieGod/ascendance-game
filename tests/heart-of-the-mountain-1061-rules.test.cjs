'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const S=require('../public/status-rules-33627.js');
const W=require('../public/enemy-world-v1074.js');
const Downtime=require('../public/downtime-resource-rules-33622.js');

const heart=()=>({key:'loot:LT146',kind:'loot',id:'LT146',qty:1});
const fixture=()=>({round:1,hp:12,hero:{x:0,y:0},partyHeroes:['Aldric','Lyra'],
 lyra:{x:0,y:0,hp:8,armor:1},inventory:{Aldric:[heart()],Lyra:[]},equipped:{Aldric:{},Lyra:{}}});

test('LT146 is one +1 Armor benefit from an actually carried Loot card',()=>{
 const g=fixture();
 assert.equal(S.carriedRelicArmor(g,'Aldric'),1);
 assert.equal(S.carriedRelicArmor(g,'Lyra'),0);
 assert.equal(S.canGainArmorRelic(g,'Aldric','LT146'),false);
 assert.equal(S.canGainArmorRelic(g,'Lyra','LT146'),true);
 assert.equal(S.canGainArmorRelic(g,'Aldric','LT143'),true);
 g.inventory.Aldric.push(heart(),{...heart(),qty:'1'});
 assert.equal(S.carriedRelicArmor(g,'Aldric'),1);
 g.inventory.Aldric=[{...heart(),kind:'equipment'}, {...heart(),qty:0}];
 assert.equal(S.carriedRelicArmor(g,'Aldric'),0);
 g.partyStash1061=[heart()];
 assert.equal(S.carriedRelicArmor(g,'Aldric'),0);
});

test('LT146 moves with the physical card and server hero context does not double count browser Armor',()=>{
 const g=fixture();
 assert.equal(W.normalHero(g,'Aldric').armor,1);
 assert.equal(W.normalHero(g,'Aldric',{heroStats:()=>({armor:3})}).armor,3);
 g.inventory.Lyra.push(g.inventory.Aldric.shift());
 assert.equal(W.normalHero(g,'Aldric').armor,0);
 assert.equal(W.normalHero(g,'Lyra').armor,2);
 assert.equal(S.canGainArmorRelic(g,'Aldric','LT146'),true);
});

test('LT146 Downtime allows the physical trade once and rejects a second carried copy',()=>{
 const game=fixture();
 game.campaign={downtime:true};
 const current={inventory:game.inventory,equipped:game.equipped,gold:0};
 const traded={...current,inventory:{Aldric:[],Lyra:[heart()]}};
 assert.deepEqual(Downtime.inspect(game,traded,'Aldric',current),{kind:'trade',target:'Lyra',item:'loot:LT146'});
 const old={...current,inventory:{Aldric:[heart()],Lyra:[heart()]}};
 const repeat={...traded,inventory:{Aldric:[],Lyra:[heart(),heart()]}};
 assert.match(Downtime.inspect(game,repeat,'Aldric',old).error,/one Armor Relic/);
});
