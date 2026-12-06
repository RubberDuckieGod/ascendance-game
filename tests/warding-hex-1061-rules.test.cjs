'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const W=require('../public/enemy-world-v1074.js'),S=W.S;
const wand=require('../public/apprentice-wand-1061.js');
const soulShield=require('../public/soul-shield-1061.js');
const read=file=>fs.readFileSync(path.join(__dirname,'../public',file),'utf8');
const enemyRuntime=read('enemy-runtime-v1074.js'),index=read('index.html');
const slice=(text,from,to)=>text.slice(text.indexOf(from),text.indexOf(to,text.indexOf(from)));

function fixture({distance=2,conditions=[],actions=2}={}){
 const card={id:'H013-014',uid:'held-physical-warding-hex',name:'Warding Hex',cost:1,speed:'Reaction',traits:'Arcane; Curse; Spell'};
 const enemy={...structuredClone(W.C.byId.E001),enemyUid1074:'warded-raider',hp:8,conditions:[...conditions]};
 const sites=Array.from({length:4},(_,x)=>[`${x},0`,{id:'L001',name:`Site ${x}`,revealed:true,
  edges:{W:x>0,E:x<3},enemies:x===0?[enemy]:[]}]);
 const unit={x:distance,y:0,hp:8,actions,conditions:[],hand:[card],discard:[]};
 const game={round:2,phase:'World Phase',partyHeroes:['Aldric','Veyra'],hero:{x:0,y:0},hp:10,
  heroRuntimeStates:{Veyra:unit},equipped:{Veyra:{Weapon:'EQ069'}},tiles:Object.fromEntries(sites),
  campaign:{currentQuest:'Q003',instanceId32537:'warding-hex-solo'}};
 const choices=[],log=[];
 const ctx={g:game,G:()=>ctx.g,S,W,B:W.B,context:en=>W.context(game,en),num:value=>Number.isFinite(Number(value))?Number(value):0,
  heroDisplayName:h=>h,heroCanBeEnemyTarget:h=>S.canEnemyTarget(ctx.g,h),enemyHitId1061:()=> 'attack-2-1',
  mpMode:'local',mpConnected:()=>false,runtimeHeroState:h=>S.body(ctx.g,h),ascApprenticeWand1061:wand,
  isPartyHero:h=>ctx.g.partyHeroes.includes(h),st:h=>S.body(ctx.g,h),log:m=>log.push(m),
  ascStatusRules33627:S,ascGameChoice:{confirm:config=>new Promise(resolve=>choices.push({config,resolve}))},
  addCond(en,status){
   const result=S.application(en,status);
   if(!result.allowed)return false;
   if(!S.has(en,status))en.conditions.push(status);
   S.recordApplication(en,status,{round:ctx.g.round});
  },
 };
 ctx.window=ctx;vm.createContext(ctx);
 vm.runInContext([
  slice(index,'function discardExtraCard(','\n'),
  slice(index,'function apprenticeStaffReactionDiscount32611(','function extraBasicAttackAgainst('),
  slice(index,'function noteVeyraHex(','function addEnemyStatus('),
  slice(enemyRuntime,'function wardingHexOffer1061(','async function resolveAttack('),
 ].join('\n'),ctx);
 return {ctx,game,unit,enemy,card,choices};
}

test('solo Warding Hex spends its exact physical Spell to Weaken an Enemy declaring against an ally two links away',async()=>{
 const {ctx,game,unit,enemy,card,choices}=fixture();
 const pending=ctx.wardingHexReaction1061(game,enemy,'Aldric');
 assert.equal(choices.length,1);
 assert.equal(choices[0].config.title,'Warding Hex');
 assert.match(choices[0].config.message,/Attack against Aldric.*1 saved Action/);
 assert.equal(choices[0].config.acceptLabel,'Play Warding Hex (1 Action)');
 assert.equal(unit.actions,2);assert.ok(!S.has(enemy,'Weakened'));
 choices[0].resolve(true);
 const source=await pending;
 assert.equal(source,'H013-014:attack-2-1');assert.equal(unit.actions,1);
 assert.deepEqual(unit.discard,[card]);assert.deepEqual(unit.hand,[]);assert.ok(S.has(enemy,'Weakened'));
 assert.equal(unit.hexTarget,enemy);assert.equal(unit.hexBonus,2);
 assert.deepEqual({...game.enemyRules1074.apprenticeWandCasts1061.Veyra},{cardId:card.id,cardUid:card.uid,round:2});
 S.expire(enemy,'source',{source});
 assert.ok(!S.has(enemy,'Weakened'));assert.equal(unit.hexTarget,enemy);
});

test('solo Warding Hex keeps a pre-existing Weakened and pays the Spell when Ward blocks its new grant',async()=>{
 const prior=fixture({conditions:['Weakened']});
 S.recordApplication(prior.enemy,'Weakened',{source:'different-card',round:1,duration:'Until the end of its next activation.'});
 const original=structuredClone(prior.enemy.statusDurations33628.Weakened);
 const played=prior.ctx.wardingHexReaction1061(prior.game,prior.enemy,'Aldric');prior.choices[0].resolve(true);
 S.expire(prior.enemy,'source',{source:await played});
 assert.ok(S.has(prior.enemy,'Weakened'));
 assert.deepEqual(prior.enemy.statusDurations33628.Weakened,{...original,sources:[original]});
 const blocked=fixture({conditions:['Ward']});
 const paid=blocked.ctx.wardingHexReaction1061(blocked.game,blocked.enemy,'Aldric');blocked.choices[0].resolve(true);
 assert.equal(await paid,null);assert.equal(blocked.unit.actions,1);assert.deepEqual(blocked.unit.discard,[blocked.card]);
 assert.ok(!S.has(blocked.enemy,'Ward')&&!S.has(blocked.enemy,'Weakened'));
 assert.equal(blocked.unit.hexTarget,undefined);
 assert.equal(blocked.game.enemyRules1074.apprenticeWandCasts1061.Veyra.cardUid,blocked.card.uid);
});

test('solo Warding Hex retains first-Spell credit when Soul Shield follows it on the same damage',async()=>{
 for(const blocked of [false,true]){
  const {ctx,game,unit,enemy,card,choices}=fixture({distance:0,conditions:blocked?['Ward']:[]});
  const shield={id:'H013-015',uid:'held-physical-shield',name:'Soul Shield',cost:1,speed:'Reaction',traits:'Arcane; Spell'};
  unit.hand.push(shield);
  const pending=ctx.wardingHexReaction1061(game,enemy,'Veyra');choices[0].resolve(true);
  const source=await pending;
  const offer=soulShield.offer(game,enemy,5);
  assert.equal(offer.reduction,blocked?2:3);
  assert.deepEqual(soulShield.play(game,enemy,offer),offer);
  assert.equal(unit.actions,0);assert.deepEqual(unit.discard,[card,shield]);
  assert.equal(game.enemyRules1074.apprenticeWandCasts1061.Veyra.cardUid,card.uid);
  if(source)S.expire(enemy,'source',{source});
  assert.ok(!S.has(enemy,'Weakened'));
 }
});

test('solo Warding Hex never pays for range, broken connections, attack-only Actions, or an expired choice',async()=>{
 const far=fixture({distance:3}),broken=fixture(),restricted=fixture();
 broken.game.tiles['1,0'].edges.W=false;
 restricted.unit.attackOnlyActions=2;
 for(const trial of [far,broken,restricted]){
  assert.equal(await trial.ctx.wardingHexReaction1061(trial.game,trial.enemy,'Aldric'),null);
  assert.equal(trial.choices.length,0);assert.equal(trial.unit.actions,2);assert.deepEqual(trial.unit.hand,[trial.card]);
 }
 const stale=fixture(),pending=stale.ctx.wardingHexReaction1061(stale.game,stale.enemy,'Aldric');
 stale.ctx.g=structuredClone(stale.game);stale.choices[0].resolve(true);
 assert.equal(await pending,null);assert.equal(stale.unit.actions,2);assert.deepEqual(stale.unit.hand,[stale.card]);
});

for(const mode of ['accepted','declined','blocked by Ward'])test(`the actual solo declared Attack resolves with Warding Hex ${mode}`,async()=>{
 const {ctx,game,unit,enemy,card,choices}=fixture({conditions:mode==='blocked by Ward'?['Ward']:[]}),hits=[];
 enemy.attack=5;enemy.range=0;
 Object.assign(ctx,{enemyAttack:null,Tower:null,boundObjectiveRoom:()=>false,
  findE:en=>{const found=W.find(game,en,false);return found&&{x:0,y:0,t:found.t}},
  distance:(x,y,otherX,otherY)=>W.B.distance(W.context(game,enemy),`${x},${y}`,`${otherX},${otherY}`),
  key:(x,y)=>`${x},${y}`,ascBattlefieldSupport1071:require('../public/battlefield-support-v1071.js'),
  heroCurrentHp:id=>S.body(game,id).hp,effAttack:en=>en.attack-Number(S.has(en,'Weakened')),
  options:()=>({}),suppressed:()=>false,locationGrantsCover:()=>false,hasCond:S.has,
  ascHealingSummonsRules33627:{sanctuaryArmor:()=>0,divineShieldOffer1061:require('../public/healing-summons-rules-33627.js').divineShieldOffer1061},enemyAttackValue322:()=>ctx.enemyAttack.attack,
  enemyArmorIgnore322:()=>0,heroArmorValue:()=>1,knightsLongswordRedirect1061:()=>null,
  arcaneBarrierChoice1061:()=>null,unyieldingStandRedirect1061:()=>false,
  aldricDefenses1061:(_en,_die,_attack,armor)=>({armor:armor(0),picks:[]}),
  sanctuaryReduce:(_hero,damage)=>damage,seraphineIntercession:(_hero,damage)=>damage,
  resolvedHeroDamage(en,_position,target,amount){
   hits.push({hero:target.id,amount,weakened:S.has(en,'Weakened')});
   const before=game.hp;game.hp-=amount;return {before,after:game.hp,dealt:amount};
  },
  finishAldricDefenses1061(){},sourceEffects(){},drain(){},lyraUncannyAfter1061(){},lavaVentAfterEnemyAttack(){},
 });
 vm.runInContext('Math.random=()=>0.5;'+slice(enemyRuntime,'async function resolveAttack(','async function knightsLongswordRedirect1061('),ctx);
 const resolution=ctx.resolveAttack(enemy,{id:'Aldric',name:'Aldric',x:0,y:0});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(choices.length,1);assert.deepEqual(hits,[]);
 assert.equal(unit.actions,2);assert.equal(game.hp,10);
 choices[0].resolve(mode!=='declined');await resolution;
 const weakened=mode==='accepted';
 // The lone Goblin Raider also gains its printed +1 Attack from Reckless Assault.
 assert.deepEqual(hits,[{hero:'Aldric',amount:weakened?8:9,weakened}]);
 assert.equal(unit.actions,mode==='declined'?2:1);
 assert.deepEqual(unit.discard,mode==='declined'?[]:[card]);
 assert.ok(!S.has(enemy,'Weakened')&&!S.has(enemy,'Ward'));
 assert.equal(game.enemyRules1074.apprenticeWandCasts1061?.Veyra?.cardUid,mode==='declined'?undefined:card.uid);
});
