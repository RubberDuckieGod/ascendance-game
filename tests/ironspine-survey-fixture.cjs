'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const Transition=require('../public/quest-transition-rules-33626.js');
const Encounters=require('../public/encounter-effects-v1070.js');
const ironspineEnemies=require('../server/encounter-core-enemies-v1070.js');
const html=fs.readFileSync(require.resolve('../public/index.html'),'utf8');
const campaign=fs.readFileSync(require.resolve('../public/campaign34-3340.js'),'utf8');
const sourceBetween=(from,to)=>{
 const start=html.indexOf('function '+from+'('),end=html.indexOf('function '+to+'(',start+1);
 assert.ok(start>=0&&end>start,from);return html.slice(start,end);
};
const noOp=()=>{};
function gameRuntime(){
 const context={LOCS:[],LOOT_CARDS:[],ENCS:[],ENEMY_WORKBOOK_320:{},QUEST_RUNTIME_DATA:{},WORLD_EVENTS:{},HERO_LEVEL_XP:[],
  document:{readyState:'complete',getElementById:()=>null,querySelector:()=>null,addEventListener:noOp},
  setTimeout:(callback,delay)=>{if(delay===0)callback()},
  encounterEnemy320:id=>structuredClone(ironspineEnemies[id]),
  g:{phase:'Hero Phase',round:1,hp:12,maxHp:12,hero:{x:0,y:0},actions:3,partyHeroes:['Aldric'],conditions:[],
   xp:{Aldric:2700},gold:100,partyQuestItems:[],campaign:{instanceId32537:'survey-route',day:1,history:[],c3Instability:3,questStatus:{}}},
  cloneCampaignValue:structuredClone,ascQuestTransitionRules33626:Transition,ascEncounterEffects1070:Encounters,
  ensureCampaign:noOp,resetQuestRuntime:noOp,resetLostHeroForNextQuest:noOp,genericQuestReveal:noOp,genericQuestAction:noOp,
  selected:null,pLoc:null,pSearch:null,pEnc:null,skipLoc:[],skipSearch:[],mpLastSent:'',render:noOp,log:noOp,mpScheduleState:noOp,advanceWorldEvent:()=>assert.fail('Unexpected forced World Event'),
  shuffle:rows=>rows,partyAllDefeated:()=>false,heroDefeated:()=>false,controlledHero:()=>'Aldric',heroDisplayName:hero=>hero,
  key:(x,y)=>`${x},${y}`,questResolutionEpoch3283:0,mpMode:'local'};
 context.init=()=>{
  context.g.hero={x:0,y:0};context.g.actions=3;
  if(context.g.lyra)Object.assign(context.g.lyra,{x:0,y:0,actions:3});
 };
 context.questStatus=id=>context.g.campaign.questStatus[id];
 context.campaignEvent=()=>context.WORLD_EVENTS[context.g.campaign.activeEvent];
 context.heroPos=hero=>hero==='Lyra'?context.g.lyra:context.g.hero;
 context.partyHeroes=()=>context.g.partyHeroes;
 context.awardPartyXp=xp=>{for(const hero of context.g.partyHeroes)context.g.xp[hero]=(context.g.xp[hero]||0)+xp};
 context.window=context;
 vm.createContext(context);
 vm.runInContext(sourceBetween('resolveQuestAttempt','placeExploreDrawPanel')+
  sourceBetween('campaignPersistentSnapshot','resetQuestRuntime')+sourceBetween('heroActionCount','q001SpendAction'),context);
 vm.runInContext(campaign,context,{filename:'campaign34-3340.js'});
 return context;
}
function occupy(runtime,location,x,y,hero='Aldric'){
 const tile=runtime.g.pool.find(row=>row.id===location);
 assert.ok(tile,location);
 assert.equal(tile.enemies.length,0);
 runtime.g.tiles[`${x},${y}`]={...tile,revealed:true,visited:true};
 if(hero==='Aldric')runtime.g.hero={x,y};
 else Object.assign(runtime.g.lyra,{x,y});
}

module.exports={gameRuntime,occupy};
