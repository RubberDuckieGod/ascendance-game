'use strict';

const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');

const isolated=test.extend({server:async({},use)=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-spirit-court-loom-'));
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const port=listener.address().port;
 await new Promise(resolve=>listener.close(resolve));
 const url=`http://127.0.0.1:${port}/`;
 const child=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'../..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let log='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{log=(log+data).slice(-3000)});
 try{
  await expect.poll(async()=>{if(child.exitCode!==null)throw Error(log);try{return(await fetch(url+'health')).ok}catch{return false}}).toBe(true);
  await use(url);
 }finally{
  if(child.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended;}
  fs.rmSync(dir,{recursive:true,force:true});
 }
}});

const recipes=[
 {id:'CR057',name:'Runed Battlerobes',result:'EQ096',rarity:'Rare',price:85,mastery:4,materials:[['LT106',3],['LT069',2],['LT061',1]]},
 {id:'CR095',name:'Cloak of Vanishing',result:'EQ108',rarity:'Epic',price:160,mastery:7,materials:[['LT106',3],['LT054',2],['LT104',1],['LT067',1]]},
];

function prepare(recipe){
 init('Q046',['Aldric']);
 g.campaign.instanceId32537='loom-'+recipe.id;
 if(!ascMasterworksDowntimeCapability1061.activateFresh(g))throw Error('Expected Masterworks for the current campaign.');
 const court=LOCS.find(tile=>tile.id==='L129');
 if(!court)throw Error('The actual Spirit Court Location is unavailable.');
 g.tiles['1,0']={...court,revealed:true,revealResolved:true,visited:true,enemies:[]};
 g.hero={x:1,y:0};
 g.activeHero='Aldric';
 g.phase='Hero Phase';
 g.actions=3;
 Object.assign(g.campaign,{day:9,downtime:false,factionReputation3342:{spiritCourt:1},
  c4SavedSites:['L127','L128'],professionMastery3280:{Blacksmithing:recipe.mastery}});
 g.campaign.questStatus.Q044='Completed';
 for(const objective of Object.values(g.campaign.c34Quest.objectives)){
  if(['L127','L128'].includes(objective.loc))objective.hp=0;
 }
 g.gold=400;
 g.lootDiscard=[];
 if(g.lootDeck.filter(id=>id==='LT106').length!==3||g.campaign.fineSilkStock1061!==3){
  throw Error('The freshly initialized deck must already contain exactly three Fine Silk cards.');
 }
 for(const [id,quantity] of recipe.materials){
  for(let i=0;i<quantity;i++){
   const index=g.lootDeck.indexOf(id);
   if(index<0)throw Error('An exact supporting ingredient is unavailable: '+id);
   g.lootDeck.splice(index,1);
  }
  addInventoryItem('Aldric',id,'loot',quantity);
 }
 lobbyClose();render();
}

function inspect(recipe,game=g){
 const stock=game.equipmentDecks[recipe.rarity].filter(id=>id===recipe.result).length;
 const count=id=>(game.inventory.Aldric||[]).reduce((sum,item)=>sum+(item.id===id?item.qty:0),0);
 return {quest:game.campaign.questStatus.Q046,saved:game.campaign.c4SavedSites.includes('L129'),downtime:game.campaign.downtime,
  gold:game.gold,actions:game.actions,stock,result:count(recipe.result),materials:recipe.materials.map(([id])=>count(id)),discard:game.lootDiscard};
}

for(const recipe of recipes)isolated(`${recipe.id} uses the saved friendly Spirit Court and transfers the stocked Equipment`,async({page,server})=>{
 await page.goto(server,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascDowntime33622&&window.genericQuestAction);
 await page.evaluate(prepare,recipe);
 await expect.poll(()=>page.evaluate(()=>Object.values(g.campaign.c34Quest.objectives).find(o=>o.loc==='L129')?.hp)).toBe(1);
 await page.getByRole('button',{name:'Quest Interaction · 1 Action',exact:true}).click();
 await expect.poll(()=>page.evaluate(inspect,recipe)).toMatchObject({quest:'Completed',saved:true});
 await page.getByRole('button',{name:/Proceed to Downtime/}).click();
 await page.locator('#firstVisitDialog1061').getByRole('button',{name:'Decline this feature',exact:true}).click();
 await page.getByRole('button',{name:'Downtime: Shop / Sell / Trade / Craft / Equipment',exact:true}).click();
 await page.locator('#invTabDowntime').click();
 const activity=page.locator('[data-downtime-hero33622="Aldric"]');
 await activity.getByRole('button',{name:'Craft',exact:true}).click();
 await expect(activity).toContainText('Chosen: Craft');
 await page.locator('#invTabCrafting').click();
 await page.locator('#craftSearch').fill(recipe.id);
 const row=page.locator('#craftingList .craftRecipe').filter({hasText:`${recipe.id} — ${recipe.name}`});
 await expect(page.locator('#craftLocation')).toContainText("Spirit Court · Facilities: Enchanter's Loom");
 await expect(row).toContainText(`${recipe.price} Gold`);
 const button=row.getByRole('button',{name:'Craft',exact:true});
 const before=await page.evaluate(inspect,recipe);
 expect(before).toMatchObject({quest:'Completed',saved:true,downtime:true,stock:1,result:0,materials:recipe.materials.map(([,n])=>n)});
 await expect(button).toBeEnabled();
 await button.click();
 const expected={...before,gold:before.gold-recipe.price,stock:0,result:1,materials:recipe.materials.map(()=>0),
  discard:recipe.materials.flatMap(([id,qty])=>Array(qty).fill(id))};
 await expect.poll(()=>page.evaluate(inspect,recipe)).toEqual(expected);
 const saved=await page.evaluate(()=>buildSaveFile('Spirit Court Tailoring'));
 expect(inspect(recipe,saved.state.game)).toEqual(expected);
});
