const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../public/mechanics-rules-33621.js');
const healing=require('../public/healing-summons-rules-33627.js');
const clone=x=>JSON.parse(JSON.stringify(x));
function fixture(id='LT002',actions=2){
 return {round:2,phase:'Hero Phase',partyHeroes:['Lyra','Aldric'],hero:{x:0,y:0},hp:2,maxHp:12,actions:3,conditions:[],lyra:{x:0,y:0,hp:1,maxHp:8,actions,conditions:[]},tiles:{'0,0':{id:'L001',name:'Forest Path',enemies:[]}},campaign:{currentQuest:'Q002',instanceId32537:'potion-test',questStatus:{Q002:'Available'},heroFates:{}},inventory:{Lyra:[{id,kind:'loot',qty:2,key:'loot:'+id}],Aldric:[]},levels:{Lyra:1,Aldric:1},equipped:{},passedHeroes32521:{},adventureLog:[]};
}
const use=(g,id='LT002',target='Lyra')=>M.action(g,'Lyra','HEALING_POTION_1082',{itemKey:'loot:'+id,targetHero:target,random:()=>0.5});
test('All three ordinary healing potions cost exactly one general Action and consume one copy from saved inventory',()=>{
 for(const [id,n] of [['LT001',2],['LT002',4],['LT003',6]]){
  const g=fixture(id);g.inventory.Lyra[0].qty='2';g.lootDiscard=['LT015'];
  const out=use(g,id);assert.equal(out.cost,1);assert.equal(out.heal,n);assert.equal(g.lyra.hp,1+n);
  assert.equal(g.lyra.actions,1);assert.equal(g.inventory.Lyra[0].qty,1);assert.deepEqual(g.lootDiscard,['LT015',id]);
 }
});
test('Zero or attack-only AP, a passed Hero, a Stunned Hero and Downtime reject ordinary potion use without changing state',()=>{
 for(const set of [g=>g.lyra.actions=0,g=>g.lyra.attackOnlyActions=2,g=>g.passedHeroes32521.Lyra=true,g=>g.lyra.conditions=['Stunned'],g=>g.campaign.downtime=true]){const g=fixture();set(g);const before=clone(g);assert.ok(use(g).error);assert.deepEqual(g,before)}
});
test('Master Engineer permits one explicit free healing potion and consumes its waiver',()=>{
 const g=fixture('LT002',0);g.lyra.freeConsumable32526=true;const out=use(g);assert.equal(out.cost,0);assert.equal(out.free,true);assert.equal(g.lyra.actions,0);assert.equal(g.lyra.freeConsumable32526,false);assert.equal(g.inventory.Lyra[0].qty,1);assert.deepEqual(g.lootDiscard,['LT002']);const before=clone(g);assert.ok(use(g).error);assert.deepEqual(g,before);
});
test('Last Action revives a Downed co-located ally without granting another Action',()=>{
 const g=fixture('LT002',1);g.hp=0;g.actions=0;g.campaign.heroFates.Aldric={status:'Downed'};const out=use(g,'LT002','Aldric');assert.equal(out.cost,1);assert.equal(g.lyra.actions,0);assert.equal(g.hp,4);assert.equal(g.actions,0);assert.equal(g.campaign.heroFates.Aldric.status,'Active');
});
test('Invalid or remote target, full health, missing or expired potion, and a Downed actor leave AP and inventory unchanged',()=>{
 for(const set of [g=>{g.hero.x=2},g=>{g.hp=g.maxHp},g=>{g.inventory.Lyra=[]},g=>{g.campaign.heroFates.Aldric={status:'Dead'}},g=>{g.lyra.hp=0}]){const g=fixture();set(g);const before=clone(g);assert.ok(use(g,'LT002','Aldric').error);assert.deepEqual(g,before)}
});
test('A blocked or invalid target does not consume an explicit free-use waiver',()=>{
 const g=fixture('LT002',0);g.lyra.freeConsumable32526=true;g.lyra.hp=8;g.hp=12;const before=clone(g);assert.ok(use(g).error);assert.deepEqual(g,before);
});
test('Wound-adjusted maximum and harmful recovery modifiers are applied without waiving the cost',()=>{
 const g=fixture('LT003',1);g.lyra.conditions=['Withered'];const out=use(g,'LT003');assert.equal(out.heal,1);assert.equal(g.lyra.hp,2);assert.equal(g.lyra.actions,0);assert.equal(g.inventory.Lyra[0].qty,1);
});

test('Healing prohibitions preserve the charge and a legal Elara heal on her last Action queues its passive',()=>{
 const g=fixture();
 g.partyHeroes=['Elara','Aldric'];g.levels.Elara=4;g.conditions=['Poisoned'];
 g.heroRuntimeStates={Elara:{x:0,y:0,hp:8,maxHp:8,actions:1,conditions:[]}};
 g.inventory.Elara=[{id:'LT002',kind:'loot',qty:1,key:'loot:LT002'}];
 const useElara=()=>M.action(g,'Elara','HEALING_POTION_1082',{itemKey:'loot:LT002',targetHero:'Aldric'});
 for(const lock of ['noHealUntilTurnEnd','noHealUntilRound']){
  g[lock]=lock==='noHealUntilRound'?g.round:true;
  const before=clone(g);assert.ok(useElara().error);assert.deepEqual(g,before);
  delete g[lock];
 }
 const used=useElara();
 assert.equal(used.heal,4);assert.equal(g.hp,6);assert.equal(g.heroRuntimeStates.Elara.actions,0);
 assert.deepEqual(g.inventory.Elara,[]);assert.deepEqual(g.lootDiscard,['LT002']);
 assert.equal(healing.hasPending(g,'Elara'),true);
 assert.ok(healing.passiveChoices(g,'Elara').some(choice=>choice.label==='Purifying Light'&&choice.hero==='Aldric'));
});
