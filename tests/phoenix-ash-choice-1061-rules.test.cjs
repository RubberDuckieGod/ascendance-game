'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../public/equipment-loot-parity-33612.js'),'utf8');
const begin=source.indexOf('const singleCleanses33612='),end=source.indexOf('async function useTargetedConsumable33612(',begin);
assert.ok(begin>=0&&end>begin);

function fixture({room=false}={}){
 const item={id:'LT030',kind:'loot',key:'loot:LT030',qty:1};
 const card={id:item.id,name:'Phoenix Ash'};
 const turn={turnHero:'Aldric',activationSeq:6};
 const game={round:3,phase:'Hero Phase',actions:1,campaign:{currentQuest:'Q003',heroFates:{Lyra:{status:'Downed'}}},
  activeHero:'Aldric',inventory:{Aldric:[item]},lootDiscard:[],heroes:{
   Aldric:{x:0,y:0,hp:10,conditions:[]},Lyra:{x:0,y:0,hp:0,conditions:['Bleeding','Guarded']},
   Elara:{x:1,y:0,hp:4,conditions:['Burning']}}};
 let answer,choice;
 const ctx={game,G:()=>ctx.game,encKey:()=>ctx.game.campaign.currentQuest,
  mpMode:room?'remote':'local',mpRoom:room?'ROOM':'',mpSocket:{},mpJoinReady:room,mpConnected:()=>room,
  controlledHero:()=>ctx.game.activeHero,mpCanControl:h=>ctx.game.activeHero===h,heroDefeated:()=>false,
  ascEnemyWorld1074:{scope:g=>g.campaign.currentQuest},ascRoomTurn33618:{state:()=>turn},
  pos:h=>ctx.game.heroes[h],heroInventory:h=>ctx.game.inventory[h],heroDisplayName:h=>h,
  heroHp:h=>ctx.game.heroes[h].hp,heroMax:()=>12,hereHeroes:()=>Object.keys(ctx.game.heroes).filter(h=>ctx.game.heroes[h].x===0),
  clearNegative:h=>{ctx.game.heroes[h].conditions=ctx.game.heroes[h].conditions.filter(name=>name==='Guarded')},
  heal:(h,amount)=>{ctx.game.heroes[h].hp+=amount},
  removeLootRow:h=>!!ctx.game.inventory[h].shift(),finishItem:()=>{},
  AbortController,setInterval,clearInterval,ascGameChoice:{choose:offer=>{
   choice=offer;return new Promise(resolve=>{answer=resolve});
  }}};
 vm.createContext(ctx);
 vm.runInContext(source.slice(begin,end),ctx);
 const activate=()=>ctx.useCleanse33612('Aldric',item.key,card,()=>--ctx.game.actions>=0,()=>false);
 return {ctx,turn,activate,offer:()=>choice,answer:id=>answer(id)};
}

test('Phoenix Ash selects an available Hero before spending and preserves the named recipient through a same-turn room refresh',async()=>{
 const {ctx,activate,offer,answer}=fixture({room:true});
 const pending=activate();
 assert.equal(offer().title,'Phoenix Ash');
 assert.equal(offer().cancelLabel,'Keep item');
 assert.deepEqual(Array.from(offer().options,row=>row.id),['Aldric','Lyra']);
 assert.equal(ctx.game.actions,1);
 ctx.game=structuredClone(ctx.game);
 answer('Lyra');
 await pending;
 assert.equal(ctx.game.actions,0);
 assert.deepEqual(ctx.game.lootDiscard,['LT030']);
 assert.deepEqual(ctx.game.inventory.Aldric,[]);
 assert.deepEqual(ctx.game.heroes.Lyra,{x:0,y:0,hp:3,conditions:['Guarded']});
 assert.equal(ctx.game.campaign.heroFates.Lyra.status,'Survived');
});

for(const changed of ['activation','recipient','stack'])test(`Phoenix Ash preserves the item and Action after a stale ${changed}`,async()=>{
 const {ctx,turn,activate,answer}=fixture({room:changed==='activation'});
 const pending=activate();
 if(changed==='activation')turn.activationSeq++;
 if(changed==='recipient')ctx.game.heroes.Lyra.x=1;
 if(changed==='stack')ctx.game.inventory.Aldric[0]={...ctx.game.inventory.Aldric[0]};
 answer('Lyra');
 await pending;
 assert.equal(ctx.game.actions,1);
 assert.equal(ctx.game.inventory.Aldric[0].qty,1);
 assert.equal(ctx.game.heroes.Lyra.hp,0);
 assert.deepEqual(ctx.game.lootDiscard,[]);
});
