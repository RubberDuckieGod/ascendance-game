'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),R=require('../public/masterwork-rules-1066.js');
function game(quest='Q001',epoch=0){return {partyHeroes:['Garruk','Mira'],heroRuntimeStates:{Mira:{hp:9,actions:0}},equipped:{Mira:{Weapon:'EQ054',Armor:'EQ081',Accessory:[]}},phase:'Hero Phase',round:1,campaign:{instanceId32537:'test',currentQuest:quest,day:1,questStatus:{[quest]:'Available'}},questTransitionAuthority33626:{epoch}}}
test('only Mira may select, host cannot select for her, no action cost and valid equipment only',()=>{const g=game(),cmd={scope:R.scope(g),slot:'Armor'};assert.equal(R.ownerMayChoose(g,'Garruk'),false);assert.ok(R.apply(g,'Garruk',cmd,{started:true}).error);assert.equal(R.ownerMayChoose(g,'Mira'),true);assert.ok(R.apply(g,'Mira',{...cmd,slot:'Accessory'},{started:true}).error);assert.equal(R.apply(g,'Mira',cmd,{started:true}).selected,true);assert.equal(g.heroRuntimeStates.Mira.actions,0);assert.equal(g.heroAbilityRuntime3362.flags[R.flag],'Armor');assert.equal(R.ownerMayChoose(g,'Mira'),false);assert.equal(R.apply(g,'Mira',cmd,{started:true}).duplicate,true);assert.ok(R.apply(g,'Mira',{...cmd,slot:'Weapon'},{started:true}).error)});
test('peer snapshot cannot overwrite choice; new Quest and epoch reset it',()=>{const g=game();R.apply(g,'Mira',{scope:R.scope(g),slot:'Armor'},{started:true});const stale=game();stale.heroAbilityRuntime3362={flags:{[R.flag]:'Weapon'}};R.preserve(g,stale);assert.equal(stale.heroAbilityRuntime3362.flags[R.flag],'Armor');const next=game('Q002',1);R.preserve(g,next);assert.equal(R.receipt(next),null);assert.equal(R.ownerMayChoose(next,'Mira'),true);assert.ok(R.apply(next,'Mira',{scope:R.scope(g),slot:'Weapon'},{started:true}).error)});

test('the actual client setup hook suppresses room-wide prompts; only Mira receives the owner prompt once',()=>{
 const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
 const source=fs.readFileSync(path.resolve(__dirname,'../public/hero-runtime-parity-3362.js'),'utf8');
 const setup=source.slice(source.indexOf('function questStart(options='),source.indexOf('function installMasterworkRoom1066()'));
 const route=source.slice(source.indexOf('function installMasterworkRoom1066()'),source.indexOf('// ---------- wrappers ----------'));
 function browser(role,room='ROOM'){
  let gg=game(),prompts=0,sent=[],timers=[],button=null;const sandbox={mpMode:'remote',mpRoom:room,mpRole:role,mpJoinReady:true,mpConnected:()=>!!room,G:()=>gg,
   root:()=>gg.heroAbilityRuntime3362??={flags:{}},party:()=>gg.partyHeroes,lvl:()=>1,k:(h,n)=>h+'::'+n,logA:()=>{},sync:()=>{},log:()=>{},
   prompt:()=>{prompts++;return '2'},render:()=>{},mpHandleMessage:()=>{},mpSend:(type,data)=>sent.push({type,data}),
   ascMasterwork1066:R,setTimeout:(fn,ms)=>timers.push({fn,ms}),
   document:{body:{dataset:{ascAdventureActive:'1'},append:()=>{}},getElementById:id=>id==='masterworkChoice1066'?button:id==='questObjectivePanel'?{append:b=>button=b}:null,
    createElement:()=>({remove:()=>{button=null}}),head:{appendChild:()=>{}}}};
  sandbox.window=sandbox;vm.createContext(sandbox);vm.runInContext(setup+route+'\nquestStart();installMasterworkRoom1066();',sandbox);
  return {gg,sandbox,sent,prompts:()=>prompts,flush:()=>{const q=timers.filter(t=>t.ms===100);timers=timers.filter(t=>t.ms!==100);q.forEach(t=>t.fn())}};
 }
 const host=browser('Garruk');host.sandbox.mpHandleMessage({room:'ROOM',from:'SERVER',type:'ADVENTURE_START'});host.flush();assert.equal(host.prompts(),0);assert.equal(host.sent.length,0);
 const mira=browser('Mira');assert.equal(mira.prompts(),0);mira.sandbox.mpHandleMessage({room:'ROOM',from:'SERVER',type:'ADVENTURE_START'});mira.flush();assert.equal(mira.prompts(),1);assert.equal(mira.sent[0].type,'MASTERWORK_SELECT_1066');assert.equal(mira.sent[0].data.slot,'Armor');
 mira.sandbox.mpHandleMessage({room:'ROOM',from:'SERVER',type:'STATE'});mira.flush();assert.equal(mira.prompts(),1);
 const accepted=R.apply(mira.gg,'Mira',mira.sent[0].data,{started:true});mira.sandbox.mpHandleMessage({room:'ROOM',from:'SERVER',type:'MASTERWORK_ACK_1066',data:{id:mira.sent[0].data.id,...accepted}});mira.flush();assert.equal(mira.prompts(),1);
 const solo=browser('Mira','');assert.equal(solo.prompts(),1);
});
test('all 125 uploaded enemy portraits are non-placeholder JPEG files with valid SOF dimensions',()=>{
 const fs=require('node:fs'),path=require('node:path');
 for(let i=1;i<=125;i++){const p=path.resolve(__dirname,'../public/assets/enemy-e'+String(i).padStart(3,'0')+'.jpg'),b=fs.readFileSync(p);assert.ok(b.length>1000,p);assert.equal(b.readUInt16BE(0),0xffd8,p);assert.equal(b.readUInt16BE(b.length-2),0xffd9,p);let offset=2,found=false;while(offset+9<b.length){assert.equal(b[offset++],255,p);const m=b[offset++];if(m===0xda||m===0xd9)break;const n=b.readUInt16BE(offset);assert.ok(n>=2&&offset+n<=b.length,p);if([0xc0,0xc1,0xc2].includes(m)){assert.equal(b.readUInt16BE(offset+3),256,p);assert.equal(b.readUInt16BE(offset+5),256,p);found=true;break}offset+=n}assert.ok(found,p)}
});
