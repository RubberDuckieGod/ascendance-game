'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
const begin=source.indexOf('async function chooseTravelingTinker1061('),end=source.indexOf('function paintScatteredDebris1061(',begin);
assert.ok(begin>=0&&end>begin);

function fixture(gold=25){
 const state={hero:'Rowan',card:{id:'SD077'}},tile={id:'L001',name:'Forest Path'},draws=[];
 let current=true,answer,choice;
 const ctx={g:{gold,hero:'Rowan'},controlledHero:()=>ctx.g.hero,localSearchChoices1061:new Map(),
  AbortController,setInterval,clearInterval,log:()=>{},drawSearchLootForHero:(hero,site)=>draws.push([hero,site.id]),
  ascGameChoice:{confirm:offer=>{choice=offer;return new Promise(resolve=>{answer=resolve})}}};
 ctx.window=ctx;
 vm.createContext(ctx);vm.runInContext(source.slice(begin,end),ctx);
 return {ctx,draws,prompt:()=>choice,choose:()=>ctx.chooseTravelingTinker1061(()=>current),answer:value=>answer(value),
  invalidate:()=>{current=false},settle:prepared=>{
   ctx.localSearchChoices1061.set(state,prepared);
   ctx.searchResolveWorkbook(state,state.card,tile);
  }};
}

test('Traveling Tinker names payment and decline before the existing purchase settles',async()=>{
 const {ctx,draws,prompt,choose,answer,settle}=fixture();
 const pending=choose();
 assert.equal(prompt().acceptLabel,'Pay 15 Gold');
 assert.equal(prompt().declineLabel,'Decline trade');
 assert.equal(ctx.g.gold,25);
 assert.deepEqual(draws,[]);
 answer(true);
 settle(await pending);
 assert.equal(ctx.g.gold,10);
 assert.deepEqual(draws,[['Rowan','L001'],['Rowan','L001']]);
});

test('declining the trade or having insufficient Gold retains the Gold and Loot stock',async()=>{
 const funded=fixture(),pending=funded.choose();funded.answer(false);
 funded.settle(await pending);
 assert.equal(funded.ctx.g.gold,25);
 assert.deepEqual(funded.draws,[]);
 const poor=fixture(14);
 poor.settle(await poor.choose());
 assert.equal(poor.prompt(),undefined);
 assert.equal(poor.ctx.g.gold,14);
 assert.deepEqual(poor.draws,[]);
});

for(const change of ['Search','Hero','Gold'])test(`the named purchase cannot settle when its ${change} changes`,async()=>{
 const {ctx,draws,choose,answer,settle,invalidate}=fixture();
 const pending=choose();
 if(change==='Search')invalidate();
 if(change==='Hero')ctx.g.hero='Aldric';
 if(change==='Gold')ctx.g.gold=14;
 answer(true);
 const result=await pending;
 assert.equal(result,null);
 settle(result);
 assert.deepEqual(draws,[]);
});
