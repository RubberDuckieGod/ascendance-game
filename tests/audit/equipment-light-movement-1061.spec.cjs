'use strict';
const {test,expect}=require('@playwright/test');

test('EQ082 Leather Jerkin leaves ordinary movement and Difficult Terrain costs identical to no Armor',async({page})=>{
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascEnemyRuntime1074?.ready()&&window.ascMerchantTerrain33627);
 const results=await page.evaluate(async()=>{
  const outcomes=[];
  for(const armor of [null,'EQ082']){
   init('Q003',['Aldric']);lobbyClose();g.activeHero='Aldric';g.round=3;g.phase='Hero Phase';g.actions=6;
   const square=(id,edges,traits)=>({id,name:id,edges,traits,revealed:true,visited:true,enc:false,enemies:[],searchCount:0,searchLimit:1});
   g.tiles={'0,0':square('L000',{E:true},[]),'1,0':square('L001',{W:true,E:true},['Difficult Terrain']),
    '2,0':square('L003',{W:true},[])};
   g.equipped.Aldric={Weapon:'EQ001',Armor:armor,Shield:null,Accessory:[]};render();
   const read=()=>({x:g.hero.x,y:g.hero.y,actions:g.actions,armor:equipmentArmor('Aldric'),prepared:!!g.difficultPrepared});
   const beginning=read();
   await move(1,0);const enter=read();
   await move(2,0);const preparation=read();
   await move(2,0);const leave=read();
   outcomes.push({beginning,enter,preparation,leave});
  }
  return outcomes;
 });
 expect(results[0]).toEqual({
  beginning:{x:0,y:0,actions:6,armor:0,prepared:false},enter:{x:1,y:0,actions:5,armor:0,prepared:false},
  preparation:{x:1,y:0,actions:4,armor:0,prepared:true},leave:{x:2,y:0,actions:3,armor:0,prepared:false}});
 expect(results[1]).toEqual(Object.fromEntries(Object.entries(results[0]).map(([name,state])=>[name,{...state,armor:1}])));
});
