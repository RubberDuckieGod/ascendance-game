'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm');
const L=require('../public/location-quest-rules-33627.js');

const campaign=fs.readFileSync(require.resolve('../public/campaign56-3350.js'),'utf8');
const source=campaign.split('\n').find(line=>line.startsWith('const C56_LOCATIONS='));
const authored=Object.fromEntries(JSON.parse(source.slice(source.indexOf('=')+1,-1)).map(tile=>[tile.id,tile]));
const tile=id=>structuredClone(authored[id]);
function fixture(){
 const lighthouse={...tile('L187'),searchCount:0,enemies:[{id:'E093',hp:4},{id:'E098',hp:1}]};
 const vault={...tile('L188'),enc:false,c56GateNeed:1};
 const flags={gated:{L188:vault}};
 const g={phase:'Hero Phase',round:2,partyHeroes:['Aldric','Lyra','Rowan'],hero:{x:0,y:0},tiles:{'0,0':lighthouse},pool:[tile('L189'),tile('L179'),tile('L186')],
  campaign:{instanceId32537:'beacon',day:1,currentQuest:'Q056',activeEvent:'WE019',questStatus:{Q056:'Available'},c56Quest:{id:'Q056',resolved:false,flags}}};
 return {g,lighthouse,vault,flags};
}

test('Q056 releases only the held Vault and only after the last Lighthouse defender is cleared',()=>{
 const {g,lighthouse,vault,flags}=fixture();
 assert.equal(L.q056BeaconVaultAvailable(g,vault),false);
 assert.equal(L.releaseQ056BeaconVault(g).changed,false);
 lighthouse.enemies[0].hp=0;
 assert.equal(L.releaseQ056BeaconVault(g).changed,false);
 lighthouse.enemies.splice(1,1);
 assert.deepEqual(L.releaseQ056BeaconVault(g),{changed:true,released:true,openedBy:'clear'});
 assert.deepEqual(g.pool.map(t=>t.id),['L189','L179','L186','L188']);assert.equal(g.pool[3],vault);
 assert.equal(vault.c56GateNeed,undefined);assert.equal(flags.gated.L188,undefined);
 assert.deepEqual(flags.q056BeaconVaultReleased33627,{round:2,openedBy:'clear'});
 lighthouse.enemies.push({id:'E093',hp:4});
 assert.equal(L.q056BeaconVaultAvailable(g,vault),true);
 assert.equal(L.releaseQ056BeaconVault(g).changed,false);assert.equal(g.pool.filter(t=>t.id==='L188').length,1);
});

test('Q056 accepts an actual Lighthouse Search, preserves old reservation ownership, and waits for a revealed site',()=>{
 const {g,lighthouse,vault}=fixture();
 lighthouse.searchCount=1;lighthouse.faceDown=true;
 assert.equal(L.releaseQ056BeaconVault(g).changed,false);
 lighthouse.faceDown=false;
 assert.equal(L.releaseQ056BeaconVault(g,{pendingByHero:{Rowan:{kind:'explore',tile:vault}}}).changed,false);
 assert.equal(L.releaseQ056BeaconVault(g,{legacyPending:{pLoc:vault}}).changed,false);
 assert.deepEqual(L.releaseQ056BeaconVault(g),{changed:true,released:true,openedBy:'search'});
 assert.equal(g.campaign.c56Quest.flags.q056BeaconVaultReleased33627.openedBy,'search');
});

test('Q056 room snapshots retain the gate until opened and cannot restore its old reservation later',()=>{
 const {g,lighthouse,flags}=fixture(),stale=structuredClone(g);
 const staleFlags=stale.campaign.c56Quest.flags;
 delete staleFlags.gated;
 staleFlags.q056BeaconVaultReleased33627={round:1,openedBy:'search'};
 L.preserveQ056BeaconVault(g,stale);
 assert.deepEqual(staleFlags.gated,flags.gated);assert.equal(staleFlags.q056BeaconVaultReleased33627,undefined);
 lighthouse.enemies=[];L.releaseQ056BeaconVault(g);L.preserveQ056BeaconVault(g,stale);
 assert.equal(staleFlags.gated.L188,undefined);
 assert.deepEqual(staleFlags.q056BeaconVaultReleased33627,flags.q056BeaconVaultReleased33627);
});

test('Q056 suppresses the old Vault random encounter flag without opening its gate',()=>{
 const {g,vault}=fixture();vault.enc=true;
 assert.deepEqual(L.releaseQ056BeaconVault(g),{changed:true,released:false});
 assert.equal(vault.enc,false);assert.equal(g.pool.some(card=>card.id==='L188'),false);
 delete g.campaign.c56Quest.flags.gated.L188;
 g.tiles['0,-1']={...tile('L188'),revealed:true,enc:true,enemies:[{id:'E103',hp:2}]};
 assert.deepEqual(L.releaseQ056BeaconVault(g),{changed:true,released:false});
 assert.equal(g.tiles['0,-1'].enc,false);assert.equal(g.tiles['0,-1'].enemies[0].hp,2);
});

test('Q056 normal authored placement connects Beacon Vault directly to Broken Lighthouse',()=>{
 const {g,vault}=fixture(),html=fs.readFileSync(require.resolve('../public/index.html'),'utf8');
 const ctx={g,window:{ascLocationQuestRules33627:L},DIR:['N','E','S','W'],V:{N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]},OP:{N:'S',E:'W',S:'N',W:'E'},
  key:(x,y)=>`${x},${y}`,activePos:()=>g.hero};
 vm.createContext(ctx);vm.runInContext(html.slice(html.indexOf('function rot(e,n)'),html.indexOf('function terms(t)')),ctx);
 assert.ok(ctx.legal(vault).some(placement=>placement.dir==='N'));
});
