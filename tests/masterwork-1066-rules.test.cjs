'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),R=require('../public/masterwork-rules-1066.js');
function game(quest='Q001',epoch=0,xp=1400){return {partyHeroes:['Garruk','Mira'],xp:{Mira:xp},heroRuntimeStates:{Mira:{hp:9,actions:0}},equipped:{Mira:{Weapon:'EQ054',Armor:'EQ081',Accessory:[]}},phase:'Hero Phase',round:1,campaign:{instanceId32537:'test',currentQuest:quest,day:1,questStatus:{[quest]:'Available'}},questTransitionAuthority33626:{epoch}}}
test('only Mira may select, host cannot select for her, no action cost and valid equipment only',()=>{const g=game(),cmd={scope:R.scope(g),slot:'Armor'};assert.equal(R.ownerMayChoose(g,'Garruk'),false);assert.ok(R.apply(g,'Garruk',cmd,{started:true}).error);assert.equal(R.ownerMayChoose(g,'Mira'),true);assert.ok(R.apply(g,'Mira',{...cmd,slot:'Accessory'},{started:true}).error);assert.equal(R.apply(g,'Mira',cmd,{started:true}).selected,true);assert.equal(g.heroRuntimeStates.Mira.actions,0);assert.equal(g.heroAbilityRuntime3362.flags[R.flag],'Armor');assert.equal(R.ownerMayChoose(g,'Mira'),false);assert.equal(R.apply(g,'Mira',cmd,{started:true}).duplicate,true);assert.ok(R.apply(g,'Mira',{...cmd,slot:'Weapon'},{started:true}).error)});
test('peer snapshot cannot overwrite choice; new Quest and epoch reset it',()=>{const g=game();R.apply(g,'Mira',{scope:R.scope(g),slot:'Armor'},{started:true});const stale=game();stale.heroAbilityRuntime3362={flags:{[R.flag]:'Weapon'}};R.preserve(g,stale);assert.equal(stale.heroAbilityRuntime3362.flags[R.flag],'Armor');const next=game('Q002',1);R.preserve(g,next);assert.equal(R.receipt(next),null);assert.equal(R.ownerMayChoose(next,'Mira'),true);assert.ok(R.apply(next,'Mira',{scope:R.scope(g),slot:'Weapon'},{started:true}).error)});

test('Masterwork requires earned Level 5, and a legacy slot remains recorded only in its saved Quest',()=>{
 const below=game('Q001',0,1399);below.levels={Mira:5};
 const command={scope:R.scope(below),slot:'Armor'};
 assert.equal(R.ownerMayChoose(below,'Mira'),false);
 assert.match(R.apply(below,'Mira',command,{started:true}).error,/Level 5/);
 assert.equal(R.receipt(below),null);
 const reached=game();reached.levels={Mira:4};
 assert.equal(R.apply(reached,'Mira',command,{started:true}).selected,true);
 const legacy=game('Q001',0,0);
 legacy.masterworkAuthority1066={scope:R.scope(legacy),actor:'Mira',slot:'Weapon',round:1};
 const rejoined=game('Q001',0,0);R.preserve(legacy,rejoined);
 assert.deepEqual(R.receipt(rejoined),legacy.masterworkAuthority1066);
 assert.equal(rejoined.heroAbilityRuntime3362.flags[R.flag],'Weapon');
 assert.match(R.apply(rejoined,'Mira',{...command,slot:'Weapon'},{started:true}).error,/Level 5/);
 const next=game('Q002',1,0);R.preserve(rejoined,next);
 assert.equal(R.receipt(next),null);
 assert.equal(R.ownerMayChoose(next,'Mira'),false);
});

function masterworkClient(role,room='ROOM',{localMenu=false,freshRemote=false,slot,xp=1400}={}){
 const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
 const source=fs.readFileSync(path.resolve(__dirname,'../public/hero-runtime-parity-3362.js'),'utf8');
 const setup=source.slice(source.indexOf('function masterworkRoomMode()'),source.indexOf('// ---------- wrappers ----------'));
 let gg=game('Q001',0,xp),timers=[],button=null,menu=localMenu;
 const sent=[],offers=[],logs=[],intervals=new Set();
 const sandbox={AbortController,mpMode:'remote',mpRoom:room,mpRole:role,mpFreshNewGame32529:freshRemote,mpJoinReady:true,mpConnected:()=>!!sandbox.mpRoom,G:()=>gg,
  root:()=>gg.heroAbilityRuntime3362??={flags:{}},party:()=>gg.partyHeroes,lvl:()=>1,k:(h,n)=>h+'::'+n,logA:(...args)=>logs.push(args),sync:()=>sandbox.render(),log:()=>{},
  prompt:()=>{throw Error('Unexpected numbered prompt')},render:()=>{},mpHandleMessage:()=>{},mpSend:(type,data)=>sent.push({type,data}),
  ascMasterwork1066:R,setTimeout:(fn,ms)=>timers.push({fn,ms}),setInterval:fn=>{intervals.add(fn);return fn},clearInterval:fn=>intervals.delete(fn),
  ascGameChoice:{choose:config=>new Promise(resolve=>{
   const finish=value=>{config.signal.removeEventListener('abort',abort);resolve(value)};
   const abort=()=>finish(null);
   config.signal.addEventListener('abort',abort,{once:true});offers.push({...config,finish});
  })},
  document:{body:{dataset:{ascAdventureActive:'1'},append:()=>{}},getElementById:id=>id==='gameLobby'?{classList:{contains:()=>!menu}}:id==='masterworkChoice1066'?button:id==='questObjectivePanel'?{append:b=>button=b}:null,
   createElement:()=>({remove:()=>{button=null}}),head:{appendChild:()=>{}}}};
 sandbox.window=sandbox;vm.createContext(sandbox);vm.runInContext(setup+'\nquestStart();installMasterworkRoom1066();',sandbox);
 if(slot)gg.heroAbilityRuntime3362.flags[R.flag]=slot;
 return {get gg(){return gg},sandbox,sent,offers,logs,swap:game=>{gg=game},closeLobby:()=>{menu=false},button:()=>button,tick:()=>intervals.forEach(fn=>fn()),flush:()=>{const queued=timers.filter(t=>t.ms===100);timers=timers.filter(t=>t.ms!==100);queued.forEach(t=>t.fn())}};
}
const options=offer=>Array.from(offer.options,option=>option.id);
const started={room:'ROOM',from:'SERVER',type:'ADVENTURE_START'};

test('Level 1 Mira gets no hosted or solo Masterwork choice and cannot submit one through solo Quest setup',()=>{
 const hosted=masterworkClient('Mira','ROOM',{xp:0});
 hosted.sandbox.mpHandleMessage(started);hosted.flush();
 const solo=masterworkClient('Mira','',{xp:0});
 solo.sandbox.questStart({masterworkSlot:'Armor'});solo.sandbox.render();solo.flush();
 for(const client of [hosted,solo]){
  assert.equal(client.offers.length,0);
  assert.equal(client.sent.length,0);
  assert.equal(client.gg.heroAbilityRuntime3362.flags[R.flag],undefined);
 }
});

test('only the hosted owner gets named slots and the accepted choice stays canonical on rejoin',async()=>{
 const host=masterworkClient('Garruk');host.sandbox.mpHandleMessage(started);host.flush();assert.equal(host.offers.length,0);assert.equal(host.sent.length,0);
 const mira=masterworkClient('Mira');mira.sandbox.render();mira.flush();assert.equal(mira.offers.length,0);
 mira.sandbox.mpHandleMessage(started);mira.flush();const choice=mira.offers[0];
 assert.deepEqual(options(choice),['Weapon','Armor']);assert.equal(choice.cancelLabel,'Choose later');assert.equal(mira.sent.length,0);
 assert.equal(await mira.sandbox.ascMasterworkRoom1066.show(),false);assert.equal(mira.offers.length,1);
 choice.finish('Armor');await new Promise(setImmediate);
 assert.equal(mira.sent[0].type,'MASTERWORK_SELECT_1066');assert.equal(mira.sent[0].data.slot,'Armor');assert.equal(mira.gg.heroAbilityRuntime3362.flags[R.flag],undefined);
 const accepted=R.apply(mira.gg,'Mira',mira.sent[0].data,{started:true});
 mira.sandbox.mpHandleMessage({room:'ROOM',from:'SERVER',type:'MASTERWORK_ACK_1066',data:{id:mira.sent[0].data.id,...accepted}});
 const rejoined=masterworkClient('Mira');rejoined.swap(structuredClone(mira.gg));
 rejoined.sandbox.mpHandleMessage({room:'ROOM',from:'SERVER',type:'ADVENTURE_RESUME'});rejoined.flush();
 assert.equal(rejoined.gg.heroAbilityRuntime3362.flags[R.flag],'Armor');assert.equal(rejoined.offers.length,0);assert.equal(rejoined.sent.length,0);
});

test('a stale hosted choice closes without sending an old quest or another actor’s selection',async()=>{
 const mira=masterworkClient('Mira');mira.sandbox.mpHandleMessage(started);mira.flush();const choice=mira.offers[0];
 mira.swap(game('Q002',1));mira.tick();await new Promise(setImmediate);assert.equal(choice.signal.aborted,true);assert.equal(mira.sent.length,0);
 mira.flush();const current=mira.offers[1];assert.ok(current);mira.sandbox.mpRole='Garruk';mira.tick();await new Promise(setImmediate);
 assert.equal(current.signal.aborted,true);assert.equal(mira.sent.length,0);
});

test('solo offers named equipped slots after initialization and keeps the selected slot through replay and save',async()=>{
 const hostedFresh=masterworkClient('Mira','',{freshRemote:true});hostedFresh.sandbox.render();hostedFresh.flush();assert.equal(hostedFresh.offers.length,0);
 const solo=masterworkClient('Mira','',{localMenu:true});solo.sandbox.render();solo.flush();assert.equal(solo.offers.length,0);
 solo.closeLobby();solo.sandbox.ascMasterworkRoom1066.drawControl();solo.flush();const choice=solo.offers[0];
 assert.deepEqual(options(choice),['Weapon','Armor']);assert.equal(choice.cancelLabel,null);assert.equal(solo.gg.heroAbilityRuntime3362.flags[R.flag],undefined);
 choice.finish('Armor');await new Promise(setImmediate);assert.equal(solo.gg.heroAbilityRuntime3362.flags[R.flag],'Armor');assert.equal(solo.sent.length,0);
 const saved=structuredClone(solo.gg);solo.swap(saved);solo.sandbox.render();solo.flush();assert.equal(solo.offers.length,1);
 solo.sandbox.questStart({reuseChoices:true});assert.equal(saved.heroAbilityRuntime3362.flags[R.flag],'Armor');
 solo.swap(game('Q002',1));solo.sandbox.questStart({reuseChoices:true,masterworkSlot:'Weapon'});solo.sandbox.render();solo.flush();
 assert.equal(solo.gg.heroAbilityRuntime3362.flags[R.flag],'Weapon');assert.equal(solo.offers.length,1);
});
test('all 125 uploaded enemy portraits are non-placeholder JPEG files with valid SOF dimensions',()=>{
 const fs=require('node:fs'),path=require('node:path');
 for(let i=1;i<=125;i++){const p=path.resolve(__dirname,'../public/assets/enemy-e'+String(i).padStart(3,'0')+'.jpg'),b=fs.readFileSync(p);assert.ok(b.length>1000,p);assert.equal(b.readUInt16BE(0),0xffd8,p);assert.equal(b.readUInt16BE(b.length-2),0xffd9,p);let offset=2,found=false;while(offset+9<b.length){assert.equal(b[offset++],255,p);const m=b[offset++];if(m===0xda||m===0xd9)break;const n=b.readUInt16BE(offset);assert.ok(n>=2&&offset+n<=b.length,p);if([0xc0,0xc1,0xc2].includes(m)){assert.equal(b.readUInt16BE(offset+3),256,p);assert.equal(b.readUInt16BE(offset+5),256,p);found=true;break}offset+=n}assert.ok(found,p)}
});
