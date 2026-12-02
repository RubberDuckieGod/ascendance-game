'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const rules=require('../public/mechanics-rules-33621.js');

test('EQ025 free Move permission follows the wearer’s active turn and survives a saved snapshot',()=>{
 const g={round:4,phase:'Hero Phase',activeHero:'Aldric',conditions:[],equipped:{Aldric:{Weapon:'EQ025'}}};
 assert.equal(rules.freeMoveAllowed(g,'Aldric'),false);
 assert.equal(g.mechanics33621,undefined);
 assert.equal(rules.freeMoveAllowed(g,'Lyra'),true);

 g.phase='World Phase';
 rules.markAttack(g,'Aldric');
 g.phase='Hero Phase';
 assert.equal(rules.freeMoveAllowed(g,'Aldric'),false);
 rules.markAttack(g,'Aldric');
 assert.equal(rules.freeMoveAllowed(JSON.parse(JSON.stringify(g)),'Aldric'),true);

 g.roomAuthority3300={turnHero:'Lyra',startSeqByHero:{Aldric:1,Lyra:1}};
 assert.equal(rules.freeMoveAllowed(g,'Aldric'),false);
 g.roomAuthority3300.turnHero='Aldric';
 g.roomAuthority3300.startSeqByHero.Aldric=2;
 assert.equal(rules.freeMoveAllowed(g,'Aldric'),false);
 g.conditions.push('Disarmed');
 assert.equal(rules.freeMoveAllowed(g,'Aldric'),true);
});

test('EQ025 Stunning Blow rolls every d6 face at the four-plus threshold and spends its first eligible hit',()=>{
 for(let face=1;face<=6;face++){
  const g={round:4,phase:'Hero Phase',activeHero:'Aldric',equipped:{Aldric:{Weapon:'EQ025'}}};
  const target={hp:5};
  const grants=[];
  const options={random:()=> (face-0.5)/6,apply:enemy=>grants.push(enemy)};
  assert.equal(rules.stunningBlow(g,'Aldric',target,0,options),null);
  assert.equal(rules.stunningBlow(g,'Aldric',{hp:0},5,options),null);
  assert.deepEqual(rules.stunningBlow(g,'Aldric',target,2,options),{roll:face,passed:face>=4});
  assert.deepEqual(grants,face<4?[target]:[]);
  assert.equal(rules.stunningBlow(g,'Aldric',target,2,options),null);
  g.round++;
  assert.equal(rules.stunningBlow(g,'Aldric',target,1,options).roll,face);
 }
});
