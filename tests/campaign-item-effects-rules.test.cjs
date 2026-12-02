const {test}=require('node:test');
const assert=require('node:assert/strict');
const downtime=require('../public/downtime-resource-rules-33622.js');
const merchant=require('../public/merchant-terrain-rules-33627.js');

test('LT181 Ghost Fleet Pennant stays in party ownership during a rejected Downtime sale',()=>{
 const game={
  partyHeroes:['Aldric'],hero:{x:0,y:0},hp:10,
  campaign:{downtime:true,currentQuest:'Q054',day:2},
  tiles:{'0,0':{id:'L000',traits:['Settlement'],enemies:[]}}
 };
 const material=merchant.definition('LT031','loot');
 assert.equal(merchant.definition('LT181','loot'),null);
 const current={
  partyQuestItems:['LT181'],gold:100,
  inventory:{Aldric:[{key:'loot:LT031',kind:'loot',id:'LT031',qty:1}]}
 };
 const legitimateSale=structuredClone(current);
 legitimateSale.inventory.Aldric=[];
 legitimateSale.gold+=downtime.salePrice(game,material);
 assert.equal(downtime.inspect(game,legitimateSale,'Aldric',current).kind,'sale');

 const attemptedPennantSale={...current,partyQuestItems:[],gold:101};
 const before=structuredClone({game,current,attemptedPennantSale});
 assert.match(downtime.validate(game,attemptedPennantSale,'Aldric',current),/cannot alter partyQuestItems/);
 assert.deepEqual({game,current,attemptedPennantSale},before);

 const legacy={...current,partyQuestItems:[],inventory:{Aldric:[{key:'loot:LT181',kind:'loot',id:'LT181',qty:1}]}};
 const attemptedLegacySale={...legacy,inventory:{Aldric:[]}};
 assert.match(downtime.validate(game,attemptedLegacySale,'Aldric',legacy),/one legal shop purchase, sale/);
});
