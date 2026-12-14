'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');

test('Divine Smite checks the printed Enemy Type and traits for Armor bypass',()=>{
 for(const [id,type,expected] of [
  ['E038','Humanoid',true],
  ['E040','Undead',true],
  ['E078','Corrupted Spirit Beast',true],
  ['E080','Corrupted Spirit',true],
  ['E083','Corrupted Spirit',true],
  ['E001','Goblin',false],
  ['E079','Blighted Plant',false],
  ['E081','Spirit',false],
 ]){
  const printed=W.C.get(id);
  assert.equal(printed.type,type);
  const enemy={type:id,name:printed.name,traits:printed.traits};
  assert.equal(W.divineSmiteIgnoresArmor1061(enemy),expected,id);
 }
 assert.ok(W.C.get('E038').traits.split(';').map(trait=>trait.trim()).includes('Corrupted'));
 assert.ok(!W.C.get('E083').traits.includes('Corrupted'));
});

test('Divine Smite accepts a typed Demon and ignores a display name or an unrelated trait',()=>{
 assert.equal(W.divineSmiteIgnoresArmor1061({type:'Demon',traits:['Spirit']}),true);
 assert.equal(W.divineSmiteIgnoresArmor1061({enemyType:'Lesser Demon',traits:'Spirit'}),true);
 assert.equal(W.divineSmiteIgnoresArmor1061({type:'Spirit',name:'Corrupted Demon'}),false);
 assert.equal(W.divineSmiteIgnoresArmor1061({type:'Spirit',traits:['Demonic']}),false);
 assert.equal(W.divineSmiteIgnoresArmor1061({type:'E001',name:'Undead Brute',traits:'Corrupted'}),false);
});
