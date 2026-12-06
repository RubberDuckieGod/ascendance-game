'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const W=require('../public/enemy-world-v1074.js');
const S=require('../public/status-rules-33627.js');
const read=name=>fs.readFileSync(path.join(__dirname,'../public',name),'utf8');
const excerpt=(name,start,end)=>{
 const source=read(name),from=source.indexOf(start),to=source.indexOf(end,from);
 assert.ok(from>=0&&to>from);
 return source.slice(from,to);
};
const choiceCode=excerpt('index.html','function itemEnemyTargets(', 'function finishItem(');
const legacyCode=excerpt('equipment-loot-parity-33612.js','async function useTargetedConsumable33612(', 'function installConsumables(');
const typedCode=excerpt('mechanics-runtime-33621.js','async function useDamageConsumable1089(', 'async function useSaintIcon(');

function fixture({room=false,id='LT016'}={}){
 const item={id,name:id==='LT016'?'Fire Flask':'Heavy Throwing Axe'};
 const first={name:'Here',hp:10,conditions:[],roomEnemyId3301:'room-here'};
 const chosen={name:'Chosen',hp:10,conditions:[],roomEnemyId3301:'room-chosen'};
 const game={round:3,phase:'Hero Phase',activeHero:'Aldric',hp:10,actions:2,conditions:[],hero:{x:0,y:0},
  partyHeroes:['Aldric'],campaign:{instanceId32537:'catalogue-test',currentQuest:'Q003'},
  inventory:{Aldric:[{key:'my-card',kind:'loot',id,qty:1}]},
  tiles:{'0,0':{name:'Home',edges:{E:true},enemies:id==='LT016'?[first]:[first,chosen]},
   '1,0':{name:'Next',edges:{W:true},enemies:id==='LT016'?[chosen]:[]}}};
 const turn={turnHero:'Aldric',activationSeq:12,passed:{},resolving:false},events=[],options=[];
 let answer;
 const c={g:game,window:null,log:()=>{},key:(x,y)=>`${x},${y}`,heroPos:()=>c.g.hero,
  livingEnemies:tile=>tile.enemies.filter(enemy=>enemy.hp>0&&!S.isConcealed(enemy)),
  mpMode:room?'remote':'local',mpRoom:room?'ROOM':'',mpSocket:{},mpJoinReady:room,mpConnected:()=>c.mpJoinReady,
  controlledHero:()=>c.g.activeHero,mpCanControl:h=>h===c.g.activeHero,heroDefeated:()=>false,
  campaignDowntimeActive:()=>false,ascRoomTurn33618:{state:()=>turn},ascEnemyWorld1074:W,ascStatusRules33627:S,
  AbortController,setInterval,clearInterval,ascGameChoice:{choose:data=>{
   options.push(data);return new Promise(resolve=>{answer=resolve});
  }},lootById:()=>item,canAct:()=>true,pLoc:null,pSearch:null,pEnc:null,requests:new Map(),mechanicChoiceInFlight:false,
  fail:error=>({error}),boundRoom:()=>room,renderInventory:()=>{},
  directEnemy:(h,target,amount,source,type)=>{target.en.hp-=amount;events.push({target:target.en.name,amount,source,type})},
  addCond:(enemy,name)=>enemy.conditions.push(name),finishItem:()=>{},
  consumeThrowableLoot:()=>{c.g.inventory.Aldric.splice(0,1);events.push('discard')},
  spend:()=>{c.g.actions--;events.push('action');return true},cancel:()=>({cancelled:true}),
  command:async(op,args,h)=>{events.push({op,args,h});return {executed:true}}};
 c.window=c;
 vm.createContext(c);
 vm.runInContext(choiceCode+legacyCode+typedCode,c);
 return {c,turn,events,options,chosen,answer:value=>answer(value),
  legacy:()=>c.useTargetedConsumable33612('Aldric','my-card',item,c.spend,c.cancel),
  typed:()=>c.useDamageConsumable1089('Aldric','my-card',id)};
}

test('a named Fire Flask choice charges the actual legacy Action and item only after selection',async()=>{
 const {c,events,options,chosen,legacy,answer}=fixture();
 const cancelled=legacy();
 assert.equal(options[0].cancelLabel,'Keep item');
 assert.deepEqual(Array.from(options[0].options,x=>x.label),['Here','Chosen']);
 assert.equal(c.g.actions,2);
 assert.equal(c.g.inventory.Aldric[0].qty,1);
 answer(null);
 await cancelled;
 assert.deepEqual(events,[]);
 const accepted=legacy();
 answer('1');
 await accepted;
 assert.deepEqual(events,['action','discard',{target:'Chosen',amount:2,source:'Fire Flask',type:'Fire'}]);
 assert.equal(chosen.hp,8);
 assert.deepEqual(chosen.conditions,['Burning']);
});

for(const changed of ['item','holder','Location','target','turn'])test(`a stale ${changed} cannot spend the chosen consumable`,async()=>{
 const {c,events,chosen,legacy,answer}=fixture();
 const pending=legacy();
 if(changed==='item')c.g.inventory.Aldric[0].id='LT020';
 if(changed==='holder')c.g.inventory.Aldric[0]={...c.g.inventory.Aldric[0]};
 if(changed==='Location')c.g.hero.x=1;
 if(changed==='target')c.g.tiles['0,0'].enemies.push(c.g.tiles['1,0'].enemies.pop());
 if(changed==='turn')c.g.round++;
 answer('1');
 await pending;
 assert.deepEqual(events,[]);
 assert.equal(c.g.actions,2);
 assert.equal(chosen.hp,10);
});

test('typed hosted use tolerates a same-activation canonical refresh and sends the exact Enemy ID and inventory key',async()=>{
 const {c,events,typed,answer}=fixture({room:true});
 const pending=typed();
 c.g=structuredClone(c.g);
 answer('1');
 assert.equal((await pending).executed,true);
 assert.equal(events.length,1);
 assert.equal(events[0].op,'DAMAGE_CONSUMABLE_1089');
 assert.equal(events[0].args.itemKey,'my-card');
 assert.equal(events[0].args.enemyId,'room-chosen');
});

for(const changed of ['activation','connection','item','target'])test(`typed hosted use sends no command after a stale ${changed}`,async()=>{
 const {c,events,turn,typed,answer}=fixture({room:true});
 const pending=typed();
 c.g=structuredClone(c.g);
 if(changed==='activation')turn.activationSeq++;
 if(changed==='connection')c.mpSocket={};
 if(changed==='item')c.g.inventory.Aldric[0].id='LT020';
 if(changed==='target')c.g.tiles['0,0'].enemies.push(c.g.tiles['1,0'].enemies.pop());
 answer('1');
 await pending;
 assert.deepEqual(events,[]);
});

test('two requests for the last local copy with one possible target spend just once',async()=>{
 const {c,events,chosen,options,legacy}=fixture({id:'LT020'});
 c.g.tiles['0,0'].enemies.shift();
 await Promise.all([legacy(),legacy()]);
 assert.deepEqual(options,[]);
 assert.equal(events.filter(value=>value==='action').length,1);
 assert.equal(events.filter(value=>value==='discard').length,1);
 assert.equal(chosen.hp,7);
});
