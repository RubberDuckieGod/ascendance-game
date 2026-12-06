const {test,expect}=require('@playwright/test');
const reference=require('../../audit/workbook-reference-v10.52.json');
const harmful=reference.sheets['Status Effects'].filter(row=>row.Type==='Harmful').map(row=>row.Name);
async function open(page,answer='2'){
 const prompts=[];
 page.on('dialog',d=>{if(d.type()==='prompt'){prompts.push(d.message());return answer===null?d.dismiss():d.accept(answer)}return d.type()==='confirm'?d.accept():d.dismiss()});
 await page.goto('/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.ascWorkbookParity33628?.ready&&window.ascEquipmentLootParity33612);
 return prompts;
}
function ashFixture(conditions){
 init('Q003',['Aldric','Elara','Rowan']);lobbyClose();g.activeHero='Aldric';
 g.tiles['1,0']={...structuredClone(g.tiles['0,0']),id:'L001',name:'Adjacent Location',enemies:[]};
 for(const h of g.partyHeroes)g.equipped[h]={Weapon:null,Armor:null,Accessory:[]};
 Object.assign(g,{hp:5,conditions:['Weakened'],actions:3,lootDiscard:['LT010']});
 Object.assign(ascStatusRules33627.body(g,'Elara'),{hp:1,conditions});
 Object.assign(ascStatusRules33627.body(g,'Rowan'),{x:1,y:0,hp:2,conditions:['Bleeding']});
 g.inventory.Aldric=[{kind:'loot',id:'LT030',key:'ash-oracle',qty:1}];
 render();
}
function readAsh(){
 const get=h=>{const b=ascStatusRules33627.body(g,h);return {hp:b.hp,conditions:b.conditions.map(ascStatusRules33627.name).sort()}};
 return {actor:get('Aldric'),selected:get('Elara'),distant:get('Rowan'),actions:g.actions,
  qty:g.inventory.Aldric.find(row=>row.key==='ash-oracle')?.qty??0,discard:[...g.lootDiscard]};
}
async function openAshChoice(page){
 await page.locator('#inventoryBtn').click();
 const inventory=page.locator('#inventoryOverlay');
 await inventory.locator('#invTabInventory').click();
 const item=inventory.locator('#materialsList .invCard').filter({hasText:'Phoenix Ash'});
 await item.getByRole('button',{name:'Use',exact:true}).click();
 return page.getByRole('dialog',{name:'Phoenix Ash',exact:true});
}
test('LT030 Phoenix Ash removes all 40 authored harmful Conditions before recovering 3 Health and consumes one item',async({page})=>{
 const prompts=await open(page);
 await page.evaluate(({source,harmful})=>(0,eval)('('+source+')')([...harmful.map(name=>({name})), 'Guarded','Inspired','Wet','Exhausted']),{source:ashFixture.toString(),harmful});
 const before=await page.evaluate(readAsh);
 const picker=await openAshChoice(page);
 const selected=picker.getByRole('button',{name:'Sister Elara Dawnbringer',exact:true});
 await expect(selected).toBeVisible();
 await expect(picker.getByRole('button',{name:/\bRowan\b/})).toHaveCount(0);
 expect(await page.evaluate(readAsh)).toEqual(before);
 await selected.click();
 expect(harmful).toHaveLength(40);expect(prompts).toEqual([]);
 expect(before.actor).toEqual({hp:5,conditions:['Weakened']});expect(before.distant).toEqual({hp:2,conditions:['Bleeding']});
 await expect.poll(()=>page.evaluate(readAsh)).toEqual({...before,selected:{hp:4,conditions:['Exhausted','Guarded','Inspired','Wet']},actions:2,qty:0,discard:['LT010','LT030']});
 await page.evaluate(()=>useConsumable('Aldric','ash-oracle'));
 expect(await page.evaluate(readAsh)).toMatchObject({actions:2,qty:0,discard:['LT010','LT030']});
});

for(const {label,choice,actions} of [{label:'a canceled choice',choice:'keep',actions:3},{label:'a Hero who leaves the Location',choice:'move',actions:3},{label:'no available Action',choice:'use',actions:0}])
 test(`LT030 preserves Health, Conditions, Actions and discard with ${label}`,async({page})=>{
  const prompts=await open(page);
  await page.evaluate(({source,actions})=>{(0,eval)('('+source+')')(['Bleeding','Burning']);g.actions=actions},{source:ashFixture.toString(),actions});
  const before=await page.evaluate(readAsh);
  const picker=await openAshChoice(page);
  if(choice==='move')await page.evaluate(()=>{ascStatusRules33627.body(g,'Elara').x=1});
  await picker.getByRole('button',{name:choice==='keep'?'Keep item':'Sister Elara Dawnbringer',exact:true}).click();
  await expect(picker).toHaveCount(0);
  expect(prompts).toEqual([]);
  expect(before).toMatchObject({actions,qty:1,discard:['LT010']});expect(await page.evaluate(readAsh)).toEqual(before);
 });
test('EQ075 Rebirth cleanses harmful Conditions and stands while discarding the usable Wand',async({page})=>{
 await open(page);
 const actual=await page.evaluate(harmful=>{
  init('Q003',['Elara']);lobbyClose();g.activeHero='Elara';g.equipped.Elara={Weapon:'EQ075',Armor:null,Accessory:[]};
  const b=ascStatusRules33627.body(g,'Elara');b.hp=1;b.conditions=[...harmful.filter(name=>name!=='Disarmed').map(name=>({name})),'Guarded','Wet'];
  damageHeroBy('Elara',30,'Oracle physical damage');
  return {hp:b.hp,max:heroMaxHp('Elara'),conditions:b.conditions.map(ascStatusRules33627.name).sort(),weapon:g.equipped.Elara.Weapon,spent:b.equipmentLoot33612.eq075CampaignSpent};
 },harmful);
 expect(actual.hp).toBe(Math.ceil(actual.max/2));expect(actual.conditions).toEqual(['Guarded','Wet']);expect(actual.weapon).toBe(null);expect(actual.spent).toBe(true);
});
test('LT157 Phoenix Heart restores full Health once per Campaign without an unprinted cleanse',async({page})=>{
 await open(page);
 const actual=await page.evaluate(()=>{
  init('Q003',['Elara']);lobbyClose();g.activeHero='Elara';g.equipped.Elara={Weapon:null,Armor:null,Accessory:[]};
  const b=ascStatusRules33627.body(g,'Elara');b.hp=1;b.conditions=['Bleeding','Weakened','Knocked Down'];g.inventory.Elara=[{kind:'loot',id:'LT157',key:'heart-oracle',qty:1}];
  damageHeroBy('Elara',30,'Oracle physical damage');const first={hp:b.hp,max:heroMaxHp('Elara'),conditions:[...b.conditions],spent:g.campaign.phoenixHeartSpent33612};
  damageHeroBy('Elara',30,'Oracle physical damage');return {first,secondHp:b.hp,qty:g.inventory.Elara[0]?.qty};
 });
 expect(actual.first.hp).toBe(actual.first.max);expect(actual.first.conditions).toEqual(['Bleeding','Weakened','Knocked Down']);expect(actual.first.spent).toBe(true);expect(actual.secondHp).toBe(0);expect(actual.qty).toBe(1);
});

test('Disarmed prevents the Phoenix Wand weapon ability from firing or being spent',async({page})=>{
 await open(page);
 const result=await page.evaluate(()=>{
  init('Q003',['Elara']);lobbyClose();g.activeHero='Elara';g.equipped.Elara={Weapon:'EQ075',Armor:null,Accessory:[]};
  const b=ascStatusRules33627.body(g,'Elara');b.hp=1;b.conditions=['Disarmed','Knocked Down'];damageHeroBy('Elara',30,'Oracle physical damage');
  return {hp:b.hp,weapon:g.equipped.Elara.Weapon,spent:!!b.equipmentLoot33612?.eq075CampaignSpent};
 });expect(result).toEqual({hp:0,weapon:'EQ075',spent:false});
});
