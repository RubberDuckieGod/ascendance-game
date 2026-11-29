'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const R=require('../public/audio-33617.js'),S=require('../server/audio-scenes-v1060.cjs');
test('mixer migrates existing settings without overwriting preferences; all five sliders clamp',()=>{
 const s=R.normalize({enabled:false,master:.42,sfx:.9,ambience:2,music:-1,cinematic:1.5,uiClicks:true,ambienceMode:'verdant',musicMode:'invalid'});
 assert.deepEqual([s.enabled,s.master,s.sfx,s.ambience,s.music,s.cinematic,s.uiClicks,s.ambienceMode,s.musicMode],[false,.42,.9,1,0,1,true,'verdant','auto']);
 assert.equal(R.normalize({master:'bad'}).master,R.DEFAULTS.master);
});
test('auto selects menu, steady adventure, or downtime; combat remains a manual theme',()=>{
 const s=R.normalize();assert.deepEqual(R.sceneFor(s,{menu:true,hostile:true,downtime:true}),{music:'menu',ambience:null});
 assert.deepEqual(R.sceneFor(s,{game:{campaign:{currentQuest:'Q032'}}}),{music:'exploration',ambience:'ironspine'});
 assert.deepEqual(R.sceneFor(s,{hostile:true,tile:{id:'L181'},game:{campaign:{currentQuest:'Q052'}}}),{music:'exploration',ambience:'stormcoast'});
 assert.deepEqual(R.sceneFor({...s,musicMode:'combat'},{hostile:false,game:{campaign:{currentQuest:'Q052'}}}),{music:'combat',ambience:'stormcoast'});
 assert.deepEqual(R.sceneFor(s,{downtime:true,hostile:true}),{music:'downtime',ambience:null});
});
test('all 72 quests fall into the correct regional fallback and underground overrides region',()=>{
 const names=['stonebrook','crownlands','ironspine','verdant','stormcoast','sunscar'];
 for(let n=1;n<=72;n++)assert.equal(R.regionFor(null,{campaign:{currentQuest:'Q'+String(n).padStart(3,'0')}}),names[Math.floor((n-1)/12)]);
 assert.equal(R.regionFor({id:'L083',name:'Ancient crypt'},{}),'underground');
});
test('mute, channel toggles, manual previews and cinematic ducking are independent',()=>{
 const s=R.normalize({musicMode:'downtime',ambienceMode:'sunscar',master:.6,cinematic:.8});
 assert.deepEqual(R.sceneFor(s,{menu:true}),{music:'downtime',ambience:'sunscar'});
 assert.deepEqual(R.sceneFor({...s,musicEnabled:false},{menu:true}),{music:null,ambience:'sunscar'});
 assert.deepEqual(R.sceneFor({...s,enabled:false},{}),{music:null,ambience:null});
 const l=R.levels(s,true);assert.deepEqual(l,{master:.6,music:0,ambience:0,sfx:0,cinematic:.8});assert.equal(R.levels({...s,enabled:false}).master,0);
});
function buffer(){const d=Float32Array.from({length:100},(_,i)=>i/100);return {length:100,sampleRate:10,duration:10,numberOfChannels:1,getChannelData:()=>d}}
test('loop seam blends into the opening without changing the recorded length',()=>{const b=buffer(),d=b.getChannelData(0),p=R.softenLoop(b,1);assert.equal(p,1);assert.ok(Math.abs(d[99]-.09)<1e-5);assert.ok(Math.abs(d[10]-.1)<1e-5);assert.equal(b.length,100)});
function fakeContext(){
 const nodes=[];const c={state:'running',currentTime:0,createBufferSource(){const n={connect(){},disconnect(){},start(){n.started=true},stop(){n.stopped=true}};nodes.push(n);return n},createGain(){return {connect(){},disconnect(){},gain:{value:1,setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}}}}};return {c,nodes}
}
test('same scene repeated or concurrent requests do not reload or restart music',async()=>{
 const {c,nodes}=fakeContext();let count=0,release;const P=R.createLayer({context:()=>c,bus:()=>({}),load:()=>{count++;return new Promise(resolve=>release=()=>resolve(buffer()))}});
 const a=P.set('menu'),b=P.set('menu');assert.equal(a,b);assert.equal(count,1);release();assert.equal(await a,true);await P.set('menu');await P.set('menu');assert.equal(count,1);assert.equal(nodes.length,1);assert.equal(P.snapshot().current,'menu');
});
test('switches crossfade; stale pending download never becomes the active scene',async()=>{
 const {c,nodes}=fakeContext(),wait={};const P=R.createLayer({context:()=>c,bus:()=>({}),load:(k,signal)=>new Promise(resolve=>wait[k]={resolve,signal})});
 const a=P.set('menu');wait.menu.resolve(buffer());await a;const b=P.set('exploration'),d=P.set('combat');assert.equal(wait.exploration.signal.aborted,true);wait.exploration.resolve(buffer());assert.equal(await b,false);wait.combat.resolve(buffer());assert.equal(await d,true);assert.equal(P.snapshot().current,'combat');assert.equal(nodes.length,2);assert.equal(nodes[0].stopped,true);await P.stop();assert.equal(P.snapshot().current,null);assert.equal(nodes[1].stopped,true);
});
test('failed assets retry only after backoff; old layer is preserved',async()=>{
 const {c}=fakeContext();let count=0,t=0;const P=R.createLayer({context:()=>c,bus:()=>({}),now:()=>t,load:async k=>{count++;if(k==='combat')throw Error('offline');return buffer()}});
 await P.set('menu');assert.equal(await P.set('combat'),false);assert.equal(await P.set('combat'),false);assert.equal(count,2);assert.equal(P.snapshot().current,'menu');t=15001;await P.set('combat');assert.equal(count,3)
});
const good=Buffer.alloc(4096);good.write('ID3');
const music='https://dnznrvs05pmza.cloudfront.net/lyria3-pro/fixture.mp3?secret=1',amb='https://dnznrvs05pmza.cloudfront.net/audio_sfx/fixture.mp3?secret=2';
test('server source allowlist separates music/ambience and refuses arbitrary URLs',()=>{assert.ok(S.sourceFor('menu',music));assert.ok(S.sourceFor('stonebrook',amb));assert.equal(S.sourceFor('menu',amb),'');assert.equal(S.sourceFor('stonebrook',music),'');assert.equal(S.sourceFor('menu','https://evil.test/a.mp3'),'');assert.equal(S.sourceFor('unknown',music),'');assert.equal(S.mp3Header(good),true);assert.equal(S.mp3Header(Buffer.from('<html>')),false)});
async function fixture(fn){const dir=await fs.mkdtemp(path.join(os.tmpdir(),'asc-score-'));try{return await fn(dir)}finally{await fs.rm(dir,{recursive:true,force:true})}}
test('11 routes are allowlisted, durable imports survive restart without signed URL, and metadata never exposes credentials',()=>fixture(async dir=>{
 const routes={},app={get:(p,fn)=>routes[p]=fn},logger={log(){},warn(){}};let calls=0;
 const m=S.mountAudioScenes(app,{dataDir:dir,sources:{menu:music,stonebrook:amb},fetcher:async()=>{calls++;return new Response(good)},logger});
 assert.equal(Object.keys(m.status().entries).length,11);assert.equal(m.status().entries.menu.available,false);assert.equal(typeof routes[S.route('menu')],'function');assert.equal((await m.task).ready,2);assert.equal(m.status().entries.menu.available,true);assert.equal(calls,2);assert.ok(!JSON.stringify(m.status()).includes('secret'));
 const restarted=S.mountAudioScenes(app,{dataDir:dir,sources:{},fetcher:async()=>{throw Error('do not download')},logger});assert.equal((await restarted.task).ready,2);
}));
test('invalid/truncated audio never persists',()=>fixture(async dir=>{const f=path.join(dir,'broken.mp3');assert.equal((await S.importTrack(f,music,async()=>new Response(good,{headers:{'content-length':'5000'}}))).ready,false);assert.equal(await S.fileReady(f),false);assert.equal((await S.importTrack(f,music,async()=>new Response('not mp3'))).ready,false);assert.equal(await S.fileReady(f),false);assert.deepEqual(await fs.readdir(dir),[])}));

test('moving, fighting, ending turns and entering underground tiles cannot change automatic audio within one campaign',()=>{
 const s=R.normalize();const expected={music:'exploration',ambience:'crownlands'};
 for(const phase of ['Hero Phase','Enemy Phase','World Phase'])for(const hostile of [true,false])for(const tile of [{id:'L051'},{id:'L083',name:'Ancient crypt'},{id:'L001'},null]){
  assert.deepEqual(R.sceneFor(s,{hostile,tile,game:{phase,campaign:{currentQuest:'Q014'}}}),expected);
 }
 assert.deepEqual(R.sceneFor(s,{game:{campaign:{currentQuest:'Q024'}}}),expected);
 assert.deepEqual(R.sceneFor(s,{game:{campaign:{currentQuest:'Q025'}}}),{music:'exploration',ambience:'ironspine'});
});
test('scene gate rejects flicker, accepts sustained major transitions and immediate manual changes',()=>{
 let now=0;const gate=R.createSceneGate({now:()=>now,settleMs:1800});
 const menu={music:'menu',ambience:null},quest={music:'exploration',ambience:'stonebrook'},down={music:'downtime',ambience:null},manual={music:'combat',ambience:'underground'};
 assert.deepEqual(gate.select(menu),menu);now=100;assert.deepEqual(gate.select(quest),menu);now=600;assert.deepEqual(gate.select(menu),menu);
 now=700;assert.deepEqual(gate.select(quest),menu);now=2500;assert.deepEqual(gate.select(quest),quest);now=2600;assert.deepEqual(gate.select(down),quest);assert.deepEqual(gate.select(manual,true),manual);
});

test('native soundtrack fallback calls play synchronously, retains a single element and retries blocked playback',async()=>{
 let made=0,calls=0,blocked=true;const audio={paused:true,volume:1,muted:false,src:'',pause(){this.paused=true},removeAttribute(){this.src=''},load(){},play(){calls++;if(blocked)return Promise.reject(Object.assign(Error('gesture required'),{name:'NotAllowedError'}));this.paused=false;return Promise.resolve()}};
 const p=R.createMediaLayer({makeAudio:()=>{made++;return audio},urlFor:k=>'/'+k+'.mp3'});
 const first=p.set('menu');assert.equal(calls,1);assert.equal(await first,false);assert.equal(p.snapshot().failed,'menu');
 blocked=false;assert.equal(await p.set('menu'),false);assert.equal(calls,1);const resumed=p.set('menu',{retry:true});assert.equal(calls,2);assert.equal(await resumed,true);assert.equal(p.snapshot().current,'menu');await p.set('menu');assert.equal(calls,2);
 p.setVolume(0);assert.equal(audio.muted,true);p.setVolume(.4);assert.equal(audio.muted,false);assert.equal(audio.volume,.4);await p.set('exploration');assert.equal(made,1);assert.equal(audio.src,'/exploration.mp3');await p.stop();assert.equal(audio.paused,true);assert.equal(p.snapshot().current,null);
});
test('manual preview clears the Web Audio download backoff without restarting an already playing scene',async()=>{
 const {c,nodes}=fakeContext();let fail=true,count=0;const p=R.createLayer({context:()=>c,bus:()=>({}),load:async()=>{count++;if(fail)throw Error('blocked');return buffer()}});
 assert.equal(await p.set('menu'),false);fail=false;assert.equal(await p.set('menu'),false);assert.equal(count,1);assert.equal(await p.set('menu',{retry:true}),true);assert.equal(count,2);await p.set('menu',{retry:true});assert.equal(nodes.length,1);
});
