'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../public/downtime-rules-33622.js');
const F=require('../public/masterworks-forge-1061.js');
const I=require('../public/equipment-instances-1061.js');
const P=require('../public/bear-hide-padding-1061.js');
const S=require('../public/status-rules-33627.js');
const W=require('../public/enemy-world-v1074.js');
const stock=(id,kind='loot',qty=1)=>({id,key:`${kind}:${id}`,kind,qty});
const armor='EQ082';
function facility(){
 return {round:2,phase:'Hero Phase',hero:{x:0,y:0},hp:12,actions:3,conditions:[],partyHeroes:['Aldric'],
  inventory:{Aldric:['LT082','LT088','LT053'].map(id=>stock(id))},equipped:{Aldric:{Armor:armor,Accessory:[]}},
  campaign:{instanceId32537:'padding-proof',activeEvent:'WE001',currentQuest:'Q003',day:2,downtime:true,
   lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},defeatedEnemyNames:['Cave Bear'],professionMastery3280:{Blacksmithing:4}},
  gold:35,lootDeck:[],lootDiscard:[],partyQuestItems:[],
  tiles:{'0,0':{id:'L000',name:'Stonebrook',edges:{E:true},revealed:true,enemies:[],facilities:['Workbench']},
   '1,0':{id:'L001',name:'Forest Path',edges:{W:true},revealed:true,enemies:[]}}};
}
function mounted(g=facility(),source='equipped'){
 assert.equal(D.act(g,'Aldric','Craft').error,undefined);
 const quote=D.craftState(g,'Aldric','CR181');
 assert.equal(quote.error,undefined,quote.error);
 const target=quote.targets.find(row=>row.source===source);
 assert.ok(target);
 const result=D.craft(g,'Aldric','CR181',{targetReference:target.reference,commandId:'attach-padding'});
 assert.equal(result.error,undefined,result.error);
 return g;
}
function assembleEnemy(g,id='E025',location='0,0'){
 const enemy={...W.C.byId[id],workbookId:id,roomEnemyId3301:id+'-first'};
 g.tiles[location].enemies.push(enemy);
 return enemy;
}
const meleeHit=(g,enemy,amount,options={})=>S.heroDamage(g,'Aldric',amount,{
 bearHidePadding:value=>P.reduce(g,'Aldric',enemy,value,{melee:true,...options}),
});

test('CR181 uses an actual Workbench and exactly one owned unpadded Armor',()=>{
 const g=facility();
 assert.equal(D.act(g,'Aldric','Craft').error,undefined);
 const missingWorkbench=structuredClone(g);delete missingWorkbench.tiles['0,0'].facilities;
 assert.match(D.craftState(missingWorkbench,'Aldric','CR181').error,/Requires Workbench/);
 const unavailable=structuredClone(g);unavailable.campaign.defeatedEnemyNames=['Wolf'];
 assert.match(D.craftState(unavailable,'Aldric','CR181').error,/Defeat a Cave Bear/);
 const quote=D.craftState(g,'Aldric','CR181');
 assert.equal(quote.error,undefined,quote.error);
 assert.equal(quote.goldSpent,35);
 const before=structuredClone(g);
 assert.ok(D.craft(g,'Aldric','CR181',{targetReference:'wrong-copy',commandId:'wrong-copy'}).error);
 assert.deepEqual(g,before);
 const [target]=quote.targets;
 assert.equal(target.slot,'Armor');
 const paid=D.craft(g,'Aldric','CR181',{targetReference:target.reference,commandId:'attach-padding'});
 assert.equal(paid.error,undefined,paid.error);
 assert.deepEqual(g.lootDiscard,['LT082','LT088','LT053']);
 assert.equal(g.gold,0);assert.equal(g.actions,3);
 const attached=I.equippedAt(g,'Aldric','Armor');
 assert.equal(attached.attachment.id,'CR181');
 assert.equal(I.hasCraftedAttachment(g,'Aldric','Armor','CR181'),true);
 assert.ok(F.craftedQuote(g,'Aldric','CR184').error);
 const stripped=F.stripCrafted(g,'Aldric',{commandId:'strip-padding',targetId:attached.instanceId});
 assert.equal(stripped.receipt.recipeId,'CR181');
 assert.equal(g.equipped.Aldric.Armor,armor);
 assert.equal(I.equippedAt(g,'Aldric','Armor'),undefined);
 assert.deepEqual(g.lootDiscard,['LT082','LT088','LT053']);
 assert.equal(g.gold,0);
});

test('the exact worn padding triggers once on real remaining melee damage and returns next Round',()=>{
 const g=mounted(),enemy=assembleEnemy(g),ranged=assembleEnemy(g,'E002');
 g.campaign.downtime=false;
 g.conditions=['Protected'];
 assert.equal(meleeHit(g,enemy,1),0);
 assert.equal(g[P.field],undefined);
 assert.equal(meleeHit(g,ranged,1),1);
 assert.equal(g[P.field],undefined);
 assert.equal(S.heroDamage(g,'Aldric',1),1);
 assert.equal(meleeHit(g,enemy,1,{armorSuppressed:true}),1);
 assert.equal(meleeHit(g,enemy,1),0);
 const copyId=I.equippedAt(g,'Aldric','Armor').instanceId;
 assert.equal(g[P.field].rounds[copyId],2);
 assert.equal(meleeHit(g,enemy,3),3);
 const saved=structuredClone(g),savedEnemy=W.find(saved,enemy.roomEnemyId3301).en;
 assert.equal(meleeHit(saved,savedEnemy,1),1);
 saved.round++;
 assert.equal(meleeHit(saved,savedEnemy,1),0);
 assert.equal(saved[P.field].rounds[copyId],3);
});

test('a physical carried Armor needs to be worn and a phase result cannot reset or forge the use',()=>{
 const carried=facility();carried.equipped.Aldric.Armor=null;carried.inventory.Aldric.push(stock(armor,'equipment',2));
 mounted(carried,'inventory');
 assert.deepEqual(carried.inventory.Aldric.map(row=>[row.id,row.qty,row.attachment?.id||null]),[[armor,1,null],[armor,1,'CR181']]);
 assert.equal(meleeHit(carried,assembleEnemy(carried),2),2);
 const before=mounted(),baseEnemy=assembleEnemy(before);before.campaign.downtime=false;
 const worker=structuredClone(before),enemy=W.find(worker,baseEnemy.roomEnemyId3301).en;
 W.activationStart(worker,enemy);
 let proof;
 assert.equal(meleeHit(worker,enemy,2,{record:received=>{proof=received}}),1);
 enemy.enemyState1074.attackCount=1;
 const id=proof.instanceId;
 worker[P.usedField]={[id]:proof};
 const forged=structuredClone(worker);forged[P.usedField][id].round=3;
 assert.match(P.phaseError(before,forged),/current melee Enemy Attack/);
 const replay=structuredClone(worker);replay[P.usedField][id].prevented=2;
 assert.match(P.phaseError(before,replay),/current melee Enemy Attack/);
 assert.match(P.phaseError(before,structuredClone(worker),{immediateEnemy:'other-enemy'}),/current melee Enemy Attack/);
 assert.equal(P.phaseError(before,structuredClone(worker),{immediateEnemy:baseEnemy.roomEnemyId3301}),null);
 assert.equal(P.phaseError(before,worker),null);
 assert.equal(worker[P.usedField],undefined);
 assert.equal(worker[P.field].rounds[id],2);
 const stale=structuredClone(before);
 P.preserve(worker,stale);
 assert.equal(stale[P.field].rounds[id],2);
 const fresh=structuredClone(stale);P.preserve(stale,fresh,{freshAttempt:true});assert.equal(fresh[P.field],undefined);
});

test('the existing Warg Salve resolves first and does not spend Padding if it covers the hit',()=>{
 const game=mounted(),wolf=assembleEnemy(game,'E029');
 const options={wargSalve:value=>({prevented:Math.min(2,value)}),
  bearHidePadding:value=>P.reduce(game,'Aldric',wolf,value,{melee:true})};
 assert.equal(S.heroDamage(game,'Aldric',2,options),0);
 assert.equal(game[P.field],undefined);
 assert.equal(S.heroDamage(game,'Aldric',4,options),1);
 assert.equal(game[P.field].rounds[I.equippedAt(game,'Aldric','Armor').instanceId],2);
});
