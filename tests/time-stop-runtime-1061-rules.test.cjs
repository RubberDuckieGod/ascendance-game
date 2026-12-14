const assert=require('node:assert/strict');
const fs=require('node:fs');
const test=require('node:test');
const vm=require('node:vm');

test('H004-020 Time Stop adds one to each allied Hero’s first valid runtime card Attack',()=>{
 const source=fs.readFileSync(require.resolve('../public/index.html'),'utf8');
 const fragment=(start,end)=>{
  const offset=source.indexOf(start);
  const boundary=source.indexOf(end,offset+1);
  assert.ok(offset>=0&&boundary>offset);
  return source.slice(offset,boundary);
 };
 const attackBonus={Vaelis:true,Mira:true};
 const logs=[];
 const box=vm.createContext({
  g:{timeStop32525:{attackBonus}},window:{},
  runtimeHeroAttackEnemy:()=>{assert.fail('Invalid targets must not resolve an Attack.')},
  ascStatusRules33627:{
   damage(enemy,amount){enemy.hp-=amount;return amount},
   printedAttackStatus(){return null}
  },
  markedBonus32532:()=>0,extraAttack:()=>5,effArmor:enemy=>enemy.armor,
  clearHiddenOnAttack(){},heroDisplayName:hero=>hero,
  extraAttackParts32532:(hero,bonus)=>[`Card/ability +${bonus}`],
  bonusText32532:parts=>parts.join(', '),log:entry=>logs.push(entry)
 });
 const helper=fragment('function takeTS32525(h)', 'const _runtimeHeroAttackEnemy32525=');
 const validity=fragment('const _runtimeHeroAttackEnemy32526=','function heroRuntimeState32526(');
 const attack=fragment('const _runtimeHeroAttackEnemy32532=','const _aldricCardAttack32532=');
 vm.runInContext(`${helper}\n${validity}\n${attack}`,box);
 const missile={id:'H004-002',name:'Arcane Missile'};
 const enemy={name:'Raider',hp:20,armor:1};
 assert.equal(box.runtimeHeroAttackEnemy('Vaelis',missile,null,1),false);
 assert.equal(box.runtimeHeroAttackEnemy('Vaelis',missile,{en:{...enemy,hp:0}},1),false);
 assert.deepEqual(attackBonus,{Vaelis:true,Mira:true});
 assert.deepEqual(logs,[]);
 box.runtimeHeroAttackEnemy('Vaelis',missile,{en:enemy},1);
 assert.equal(enemy.hp,14);
 assert.deepEqual(attackBonus,{Vaelis:false,Mira:true});
 box.runtimeHeroAttackEnemy('Vaelis',missile,{en:enemy},1);
 assert.equal(enemy.hp,9);
 const miraCard={id:'H010-002',name:'Arcane Bolt'};
 box.runtimeHeroAttackEnemy('Mira',miraCard,{en:enemy},1);
 assert.equal(enemy.hp,3);
 assert.deepEqual(attackBonus,{Vaelis:false,Mira:false});
 assert.deepEqual(logs.filter(entry=>entry.startsWith('ATTACK')).map(entry=>entry.includes('Time Stop +1')),[true,false,true]);
});
