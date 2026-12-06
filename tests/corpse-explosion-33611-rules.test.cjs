'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const test=require('node:test');
const vm=require('node:vm');
const battlefield=require('../public/battlefield-support-v1071.js');
const mechanics=require('../public/mechanics-rules-33621.js');
const world=require('../public/enemy-world-v1074.js');

const source=path.join(__dirname,'../public/index.html');
const html=fs.readFileSync(source,'utf8');
function between(from,to){
 const start=html.indexOf(from),end=html.indexOf(to,start+from.length);
 assert.ok(start>=0&&end>start,'Could not find the native Corpse Explosion dispatch wiring.');
 return html.slice(start,end);
}
const sourcePath=[
 between(' function locationsWithin(', ' function chooseLocation('),
 between(' function removeBone(', ' function totemTotal('),
 between(' function sacrificialAttackOrder(', ' function finish('),
 'function playCorpseExplosion(h,c){const id=c.id;\n'+between("     if(id==='H014-007')", "     if(['H012-007'")+'\n}'
].join('\n');

const connectivity={'0,0':['1,0'],'1,0':['0,0','2,0'],'2,0':['1,0','3,0'],'3,0':['2,0']};
const tile=(name,total=1)=>({name,revealed:true,enemies:Array.from({length:total},(_,i)=>({id:name+'-enemy-'+i,hp:20}))});

function prepare(bones,answers=[],connections=connectivity){
 const tiles={'0,0':tile('Mordren'),'1,0':tile('One away'),'2,0':tile('Two away',2),'3,0':tile('Three away'),'0,1':tile('Closed edge')};
 const card={id:'H014-007',uid:'corpse-physical-copy',cost:2};
 for(const [key,value] of Object.entries(tiles)){
  const [x,y]=key.split(',').map(Number);
  value.edges=Object.fromEntries((connections[key]||[]).map(next=>{
   const [nx,ny]=next.split(',').map(Number);
   return [nx>x?'E':nx<x?'W':ny>y?'S':'N',true];
  }));
 }
 const body={x:0,y:0,hp:8,actions:3,hand:[card],discard:[]};
 const g={partyHeroes:['Mordren'],activeHero:'Mordren',phase:'Hero Phase',round:1,campaign:{currentQuest:'Q009'},
  heroRuntimeStates:{Mordren:body},tiles,asc329:{bone:{...bones}}};
 battlefield.reconcile(g);
 const attacks=[],prompts=[];
 const context=vm.createContext({
  g,window:{ascBattlefieldSupport1071:battlefield},ascEnemyWorld1074:world,ascMechanicsRules33621:mechanics,S:()=>g.asc329,
  heroPos:()=>({x:body.x,y:body.y}),livingEnemies:location=>location.enemies.filter(e=>e.hp>0),
  graphDistance:(ax,ay,bx,by)=>{
   const origin=ax+','+ay,target=bx+','+by,visited=new Set([origin]),queue=[[origin,0]];
   while(queue.length){
    const [key,distance]=queue.shift();
    if(key===target)return distance;
    for(const next of connections[key]||[])if(!visited.has(next)){visited.add(next);queue.push([next,distance+1])}
   }
   return Infinity;
  },
  prompt:label=>{prompts.push(label);return answers.shift()??null},
  log:()=>{},
  area:(hero,played,targets,bonus)=>{
   assert.equal(hero,'Mordren');assert.equal(played,card);
   for(const target of targets)attacks.push({id:target.en.id,distance:target.dist,bonus});
  },
 });
 vm.runInContext(sourcePath,context,{filename:source});
 function play(){
  if(!context.playCorpseExplosion('Mordren',card))return false;
  body.actions-=card.cost;body.discard.push(...body.hand.splice(0));return true;
 }
 return {g,body,card,attacks,prompts,play};
}

for(const [key,label] of [['3,0','distant'],['0,1','disconnected']]){
 test('Corpse Explosion with only a '+label+' Servant preserves the exact piece and held card',()=>{
  const f=prepare({[key]:1});
  const original=structuredClone(f.g);
  assert.equal(f.play(),false);
  assert.deepEqual(f.g,original);
  assert.deepEqual(f.attacks,[]);
  assert.deepEqual(f.prompts,[]);
 });
}

test('Corpse Explosion offers only revealed local or two-connection Servants and cancel preserves them',()=>{
 const connections={...connectivity,'0,0':['1,0','0,1'],'0,1':['0,0']};
 const f=prepare({'0,0':1,'0,1':1,'2,0':1,'3,0':1},[],connections);
 f.g.tiles['0,1'].faceDown=true;
 const original=structuredClone(f.g);
 assert.equal(f.play(),false);
 assert.match(f.prompts[0],/Mordren/);
 assert.match(f.prompts[0],/Two away/);
 assert.doesNotMatch(f.prompts[0],/One away|Three away|Closed edge/);
 assert.deepEqual(f.g,original);
 assert.deepEqual(f.attacks,[]);
});

test('Corpse Explosion reserves exactly one selected Servant and attacks each Enemy at that Servant’s Location with +3',()=>{
 const f=prepare({'0,0':1,'2,0':1,'3,0':1},['2']);
 const before=battlefield.pieces(f.g).map(piece=>({id:piece.id,key:piece.locationKey}));
 assert.equal(f.play(),true);
 assert.deepEqual(battlefield.pieces(f.g).map(piece=>({id:piece.id,key:piece.locationKey})),before.filter(piece=>piece.key!=='2,0'));
 assert.deepEqual(f.attacks,[
  {id:'Two away-enemy-0',distance:2,bonus:3},
  {id:'Two away-enemy-1',distance:2,bonus:3},
 ]);
 assert.equal(f.body.actions,1);
 assert.deepEqual(f.body.discard,[f.card]);
});

test('Corpse Explosion can sacrifice one legal Servant at a clear site without attacking elsewhere',()=>{
 const f=prepare({'1,0':1,'3,0':1});
 f.g.tiles['1,0'].enemies=[];
 assert.equal(f.play(),true);
 assert.deepEqual(f.attacks,[]);
 assert.deepEqual(Object.keys(f.g.asc329.bone),['3,0']);
});

test('Corpse Explosion cannot reach a revealed Servant through a blocked or unrevealed intermediary',()=>{
 for(const change of [tile=>{tile.edges.E={blocked:true}},tile=>{tile.faceDown=true}]){
  const f=prepare({'2,0':1});
  change(f.g.tiles['1,0']);
  const original=structuredClone(f.g);
  assert.equal(f.play(),false);
  assert.deepEqual(f.g,original);
  assert.deepEqual(f.attacks,[]);
 }
});
