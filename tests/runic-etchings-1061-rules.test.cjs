'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../public/downtime-rules-33622.js'),F=require('../public/masterworks-forge-1061.js');
const I=require('../public/equipment-instances-1061.js'),A=require('../public/enemy-hero-attack-v1074.js');
const W=require('../public/enemy-world-v1074.js'),Salvage=require('../public/masterworks-salvage-1061.js');
const row=(kind,id,qty=1)=>({key:kind+':'+id,kind,id,qty});
const hero='Aldric';
function fixture(){
 const game={campaign:{instanceId32537:'runes',currentQuest:'Q037',activeEvent:'WE013',day:2,downtime:true,
  professionMastery3280:{Enchanting:4},factionReputation3342:{spiritCourt:1},
  lastQuestOutcome:{outcome:'Completed',quest:'Q037',day:1}},partyHeroes:[hero,'Lyra'],round:2,phase:'Hero Phase',
  hp:12,hero:{x:0,y:0},actions:3,conditions:[],activeHero:hero,lyra:{x:0,y:0,hp:8,conditions:[]},
  gold:100,lootDiscard:[],equipmentDecks:{Common:[]},partyQuestItems:[],
  equipped:{[hero]:{Weapon:'EQ002',Armor:'EQ082',Shield:'EQ077'},Lyra:{Weapon:'EQ037',Offhand:'EQ037'}},
  inventory:{[hero]:[row('loot','LT069',4),row('equipment','EQ002',2),row('loot','LT064'),row('loot','LT061')],Lyra:[]},
  tiles:{'0,0':{id:'L129',name:'Spirit Court',terrain:'Forest',edges:{},revealed:true,enemies:[]}}};
 assert.equal(D.act(game,hero,'Craft').error,undefined);
 return game;
}
function install(game,id,select,commandId=id){
 const quote=D.craftState(game,hero,id);
 assert.equal(quote.error,undefined);
 const target=quote.targets.find(select);
 assert.ok(target);
 const result=D.craft(game,hero,id,{targetReference:target.reference,commandId});
 assert.equal(result.error,undefined);
 return result.attachment;
}

test('CR183 and CR184 require Enchanting III, a functioning Enchanting Table, and exact eligible Equipment',()=>{
 const game=fixture(),state=structuredClone(game);
 assert.match(D.craft(game,hero,'CR183').error,/selected Equipment changed/);
 assert.deepEqual(game,state);
 game.campaign.professionMastery3280.Enchanting=3;
 assert.match(D.craftState(game,hero,'CR183').error,/Tier III/);
 game.campaign.professionMastery3280.Enchanting=4;
 game.tiles['0,0'].damaged=true;
 assert.match(D.craftState(game,hero,'CR184').error,/Requires Enchanting Table/);
 delete game.tiles['0,0'].damaged;
 const armorQuote=D.craftState(game,hero,'CR184');
 assert.deepEqual(armorQuote.targets.map(target=>target.itemId),['EQ082']);
 const attachment=install(game,'CR183',target=>target.source==='inventory');
 assert.equal(game.gold,50);
 assert.equal(game.actions,3);
 assert.deepEqual(game.lootDiscard,['LT069','LT069','LT064']);
 assert.equal(game.inventory.Aldric.find(copy=>copy.instanceId===attachment.targetId).id,'EQ002');
 assert.equal(game.inventory.Aldric.find(copy=>copy.kind==='equipment'&&!copy.instanceId).qty,1);
 assert.equal(I.weaponEtchingDamage(game,hero,'EQ002'),0);
 const armor=install(game,'CR184',target=>target.slot==='Armor');
 assert.equal(game.gold,0);
 assert.equal(armor.itemId,'EQ082');
 assert.equal(I.protectiveRuneArmor(game,hero),1);
 assert.equal(I.protectiveRuneArmor(game,'Lyra'),0);
 assert.equal(game.craftedSpecials,undefined);
});

test('The exact Runic Weapon copy adds one damage to each distinct paid attack and survives transfer through its equipped slot',()=>{
 const game=fixture();
 const mount=install(game,'CR183',target=>target.source==='inventory');
 const rows=game.inventory.Aldric;
 const [etched]=rows.splice(rows.findIndex(copy=>copy.instanceId===mount.targetId),1);
 rows.push(row('equipment','EQ002'));
 I.storeEquipped(game,hero,'Weapon',0,etched);
 const saved=JSON.parse(JSON.stringify(game));
 game.campaign.downtime=false;
 const en={id:'E029',hp:18,max:18,armor:2,conditions:[]};
 game.tiles['0,0'].enemies.push(en);
 const claim=A.etchedWeaponAttack(game,hero,{basic:true,tileKey:'0,0'});
 assert.equal(claim.instanceId,mount.targetId);
 for(let hit=0;hit<2;hit++)assert.equal(W.damageEnemy(game,en,3,{attackerId:hero,isAttack:true,etchedWeapon1061:claim}).damage,4);
 assert.equal(W.damageEnemy(game,en,1,{attackerId:hero,isAttack:false,etchedWeapon1061:claim}).damage,1);
 const spell={id:'H013-003',uid:'spell-1',speed:'Action',category:'Attack',traits:'Arcane; Curse; Spell',
  rules:'Make an Attack with +2 Attack. The target gains Marked until the end of its next activation.'};
 assert.equal(A.etchedWeaponAttack(game,hero,{tileKey:'0,0',card:spell}),null);
 game.conditions=['Disarmed'];
 assert.equal(A.etchedWeaponAttack(game,hero,{basic:true,tileKey:'0,0'}),null);
 assert.equal(I.weaponEtchingDamage(saved,hero,'EQ002'),1);
 assert.equal(F.stripCrafted(saved,'Lyra',{targetId:mount.targetId,commandId:'other-hero'}).error!==undefined,true);
 const strip=F.stripCrafted(saved,hero,{targetId:mount.targetId,commandId:'strip-etched'});
 assert.equal(strip.error,undefined);
 assert.equal(saved.equipped.Aldric.Weapon,'EQ002');
 assert.equal(I.weaponEtchingDamage(saved,hero,'EQ002'),0);
 assert.equal(F.stripCrafted(saved,hero,{targetId:mount.targetId,commandId:'strip-etched'}).duplicate,true);
 const stale=structuredClone(game);
 F.preserve(saved,stale);
 assert.equal(I.weaponEtchingDamage(stale,hero,'EQ002'),0,'receipt will not revive the stripped instance');

});

test('System 039 rejects a runic copy until strip and salvages only the base Equipment',()=>{
 const game=fixture(),prep=require('../public/masterworks-downtime-rules-1061.js');
 game.lootDeck=['LT031','LT031','LT031'];
 const mount=install(game,'CR183',target=>target.source==='inventory');
 const mounted=Salvage.availability(game,hero);
 const blocked=mounted.unavailable.find(entry=>entry.itemId==='EQ002'&&entry.reason.includes('Attached'));
 assert.ok(blocked);
 const before=structuredClone(game);
 const token=prep.token(game);
 assert.ok(Salvage.salvage(game,hero,{token,itemRef:blocked.itemRef}).error);
 assert.deepEqual(game,before);
 assert.equal(F.stripCrafted(game,hero,{targetId:mount.targetId,commandId:'strip-for-salvage'}).error,undefined);
 const base=Salvage.availability(game,hero).options.find(entry=>entry.itemId==='EQ002');
 assert.ok(base);
 const result=Salvage.salvage(game,hero,{token,itemRef:base.itemRef});
 assert.equal(result.error,undefined);
 assert.deepEqual([result.itemId,result.materialId,result.quantity],['EQ002','LT031',1]);
 assert.deepEqual(game.lootDeck,['LT031','LT031']);
 assert.ok(!game.inventory.Aldric.some(item=>item.attachment||item.id==='CR183'));
});
