const {test,expect}=require('@playwright/test');

test('EQ013 Chopping Blow adds one damage only for terrain or structures at or connected to the target',async({page})=>{
 page.on('dialog',dialog=>dialog.dismiss());
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.ascMechanics33621&&window.ascStatus33627?.ready());

 const attack=async layout=>{
  const before=await page.evaluate(layout=>{
   init('Q003',['Aldric']);
   lobbyClose();
   g.equipped.Aldric={Weapon:'EQ013',Shield:null,Armor:null,Offhand:null,Accessory:[]};
   const tile=g.tiles['0,0'];
   Object.assign(tile,{
    terrain:'Plains',type:'Outdoor',traits:[],structures:[],terrainFeatures:[],
    edges:{N:false,E:!!layout.connected,S:false,W:false},visited:true,enc:false
   });
   if(layout.localStructure)tile.structures=['Stone Wall'];
   const enemy=encounterEnemy320('E001');
   Object.assign(enemy,{hp:100,max:100,armor:0,conditions:[]});
   tile.enemies=[enemy];
   g.tiles={'0,0':tile};
   if(layout.neighborTerrain)g.tiles['1,0']={
    ...structuredClone(tile),id:'EQ013-TERRAIN',name:'Test Location',terrain:layout.neighborTerrain,
    enemies:[],structures:[],edges:{N:false,E:false,S:false,W:true},revealed:true
   };
   render();
   return {base:heroAttackValueFor('Aldric'),actions:heroActionCount('Aldric')};
  },layout);
  await page.locator('#attack').click();
  const after=await page.evaluate(()=>({
   damage:100-g.tiles['0,0'].enemies[0].hp,actions:heroActionCount('Aldric')
  }));
  expect(after.actions).toBe(before.actions-1);
  return after.damage-before.base;
 };

 expect(await attack({neighborTerrain:'Plains',connected:true})).toBe(0);
 expect(await attack({localStructure:true})).toBe(1);
 expect(await attack({neighborTerrain:'Forest',connected:true})).toBe(1);
 expect(await attack({neighborTerrain:'Forest',connected:false})).toBe(0);
 expect(await attack({localStructure:true,neighborTerrain:'Forest',connected:true})).toBe(1);
});
