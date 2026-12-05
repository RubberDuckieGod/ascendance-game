'use strict';

// Workbook payment and output expectations for the early Tier III Master Forge recipes.
module.exports = [
 {id:'CR019',name:"Knight's Longsword",result:'EQ005',baseGold:70,time:5,
  materials:[['LT039','Steel Ingot',3],['LT070','Blessed Silver',1],['LT051','Fine Leather',1]]},
 {id:'CR023',name:"Executioner's Axe",result:'EQ017',baseGold:90,time:5,
  materials:[['LT039','Steel Ingot',4],['LT078','Captain Crest',1],['LT070','Blessed Silver',1]]},
 {id:'CR026',name:'Pike of the Watch',result:'EQ031',baseGold:70,time:5,
  materials:[['LT039','Steel Ingot',2],['LT043','Hardwood Plank',2],['LT069','Runic Ink',1]]},
 {id:'CR027',name:'Halberd of the Vanguard',result:'EQ032',baseGold:85,time:5,
  materials:[['LT039','Steel Ingot',3],['LT043','Hardwood Plank',2],['LT078','Captain Crest',1]]},
 {id:'CR028',name:"Assassin's Dirk",result:'EQ039',baseGold:85,time:4,
  materials:[['LT039','Steel Ingot',1],['LT084','Venom Sac',1],['LT104','Black Pearl',1]]},
 {id:'CR031',name:'Repeating Crossbow',result:'EQ055',baseGold:90,time:5,
  materials:[['LT039','Steel Ingot',2],['LT043','Hardwood Plank',2],['LT032','Copper Ore',2]]},
 {id:'CR032',name:'Sniper Crossbow',result:'EQ056',baseGold:95,time:5,
  materials:[['LT039','Steel Ingot',2],['LT044','Yew Branch',2],['LT102','Polished Sapphire',1]]},
].map(row=>({...row,kind:'equipment',tool:'Master Forge',rarity:'Rare',mastery:4,gold:row.baseGold-5}));
