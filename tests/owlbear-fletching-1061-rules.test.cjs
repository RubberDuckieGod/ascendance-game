'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const crafting=require('../public/downtime-rules-33622.js');
const fletching=require('../public/owlbear-fletching-1061.js');
const world=require('../public/enemy-world-v1074.js');

const loot=(id,qty=1)=>({id,key:`loot:${id}`,kind:'loot',qty});
const tile=(id,edges={})=>({id,edges,revealed:true,visited:true,enemies:[]});
function craftFixture(){
 const game={
  phase:'Hero Phase',hero:{x:0,y:0},hp:9,actions:3,partyHeroes:['Aldric'],activeHero:'Aldric',round:4,
  campaign:{currentQuest:'Q004',instanceId32537:'owlbear',downtime:true,day:2,
   professionMastery3280:{Blacksmithing:4},lastQuestOutcome:{quest:'Q004',day:1,outcome:'Completed'},
   owlbearHuntVictory1061:{instance:'owlbear',uid:'owlbear-1',quantity:3,itemId:'LT089'}},
  tiles:{'0,0':tile('L000')},gold:30,lootDeck:[],lootDiscard:[],
  inventory:{Aldric:[loot('LT089',3),loot('LT044'),loot('LT054')]},
 };
 assert.equal(crafting.act(game,'Aldric','Craft').error,undefined);
 return game;
}
function bowFixture(){
 const g=craftFixture();
 assert.equal(crafting.craft(g,'Aldric','CR179').error,undefined);
 g.campaign.downtime=false;
 g.equipped={Aldric:{Weapon:'EQ045'}};
 g.tiles={'0,0':tile('L000',{E:true}),'1,0':tile('L001',{W:true,E:true}),'2,0':tile('L002',{W:true,E:true}),'3,0':tile('L003',{W:true})};
 return g;
}
const prepare=g=>fletching.prepare(g,'Aldric',{itemKey:'loot:LT192',weaponId:'EQ045'},{commandId:'receipt-1'});

test('CR179 requires Owlbear defeat, three physical feathers, and a clear Bowyer Bench',()=>{
 const row=crafting.recipe('CR179');
 assert.deepEqual(row.materials.map(({id,qty})=>[id,qty]),[['LT089',3],['LT044',1],['LT054',1]]);
 assert.deepEqual([row.profession,row.tool,row.tier,row.gold,row.actions,row.resultId],['Woodworking','Bowyer Bench','III',30,3,'LT192']);
 const lowTier=craftFixture();
 lowTier.campaign.professionMastery3280.Blacksmithing=3;
 const lowTierBefore=structuredClone(lowTier);
 assert.match(crafting.craft(lowTier,'Aldric','CR179').error,/Blacksmithing Tier III/);
 assert.deepEqual(lowTier,lowTierBefore);
 for(const change of [
  g=>delete g.campaign.owlbearHuntVictory1061,
  g=>g.tiles['0,0'].damaged=true,
  g=>g.tiles['0,0'].id='L002',
  g=>g.inventory.Aldric[0].qty=2,
  g=>g.gold=29,
 ]){
  const game=craftFixture();change(game);const before=structuredClone(game);
  assert.ok(crafting.craft(game,'Aldric','CR179').error);
  assert.deepEqual(game,before);
 }
 const oldSave=craftFixture();
 delete oldSave.campaign.owlbearHuntVictory1061;
 oldSave.campaign.defeatedEnemyNames=['Owlbear'];
 assert.equal(crafting.craft(oldSave,'Aldric','CR179').goldSpent,30);
 const game=craftFixture();
 assert.equal(crafting.craft(game,'Aldric','CR179').goldSpent,30);
 assert.deepEqual(game.inventory.Aldric,[loot('LT192')]);
 assert.deepEqual(game.lootDiscard,['LT089','LT089','LT089','LT044','LT054']);
 assert.equal(game.actions,3);
 assert.deepEqual(game.lootDeck,[]);
 assert.ok(crafting.craft(game,'Aldric','CR179').error);
});

test('Fletching preserves its held bundle on preparation and bypasses spells, melee, invalid range, and stale scope',()=>{
 const game=bowFixture();
 assert.deepEqual([game.actions,game.inventory.Aldric[0].id],[3,'LT192']);
 assert.equal(prepare(game).cost,0);
 assert.deepEqual(game.inventory.Aldric,[loot('LT192')]);
 assert.ok(prepare(game).error);
 const card={id:'H005-001',uid:'archery-1',category:'Attack',speed:'Action',traits:'Bow; Martial',range:'Within 2 Connections'};
 assert.deepEqual(fletching.attack(game,'Aldric',{tileKey:'1,0',card}),{id:'receipt-1',weaponId:'EQ045',cardId:card.id,cardUid:card.uid});
 assert.equal(fletching.attack(game,'Aldric',{tileKey:'3,0',basic:true}),null);
 assert.equal(fletching.attack(game,'Aldric',{tileKey:'1,0',card:{...card,traits:'Spell'}}),null);
 assert.equal(fletching.attack(game,'Aldric',{tileKey:'0,0',card:{...card,range:'Melee'}}),null);
 const next=structuredClone(game);next.round++;
 fletching.preserve(game,next);
 assert.deepEqual(next.inventory.Aldric,[loot('LT192')]);
 assert.equal(next[fletching.field],undefined);
});

test('An accepted bow attack spends the exact bundle once and saved state cannot mint it again',()=>{
 const game=bowFixture();
 prepare(game);
 const saved=structuredClone(game);
 assert.deepEqual(fletching.attack(saved,'Aldric',{tileKey:'1,0',basic:true}),{id:'receipt-1',weaponId:'EQ045'});
 assert.equal(fletching.spend(saved,'Aldric','wrong id'),false);
 assert.equal(fletching.spend(saved,'Aldric','receipt-1'),true);
 assert.equal(fletching.spend(saved,'Aldric','receipt-1'),false);
 assert.deepEqual(saved.inventory.Aldric,[]);
 assert.equal(saved.lootDiscard.filter(id=>id==='LT192').length,1);
 const optimistic={inventory:{Aldric:[loot('LT192',2)]},lootDeck:['LT192'],lootDiscard:['LT192','LT192'],partyQuestItems:['LT192']};
 fletching.preserveStock(saved,optimistic);
 assert.deepEqual(optimistic,{inventory:{Aldric:[]},lootDeck:[],lootDiscard:['LT192'],partyQuestItems:[]});
});


test('The existing paid object Attack uses the bundle only after a valid object choice',()=>{
 const game=bowFixture();
 prepare(game);
 const plain=structuredClone(game);
 fletching.clear(plain,'Aldric');
 const piece={id:'wooden-marker',kind:'Barricade',key:'0,0',hp:12,armor:0,destructible:true,hostile:true};
 for(const g of [plain,game])world.state(g).pieces=[structuredClone(piece)];
 const hit=(g,id)=>world.interact(g,'Aldric',{kind:'attackPiece',id},{attackValue:(h,target)=>fletching.resolvePieceAttack(g,h,target).value});
 assert.ok(hit(game,'missing').error);
 assert.equal(game.inventory.Aldric[0].qty,1);
 assert.equal(hit(game,piece.id).damage,hit(plain,piece.id).damage+1);
 assert.equal(game.actions,2);
 assert.deepEqual(game.inventory.Aldric,[]);
 assert.deepEqual(game.lootDiscard.slice(-1),['LT192']);
});
