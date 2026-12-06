'use strict';

// Printed expectations for the pending ordinary Tier I and II Equipment recipes.
module.exports = [
 {id:'CR006',name:'Iron Dagger',result:'EQ037',gold:8,time:1,
  materials:[['LT031','Iron Ore',1],['LT049','Leather Hide',1]]},
 {id:'CR007',name:'Wooden Buckler',result:'EQ077',gold:8,time:2,
  materials:[['LT041','Oak Timber',2],['LT049','Leather Hide',1]]},
 {id:'CR008',name:'Iron Shield',result:'EQ078',gold:15,time:3,
  materials:[['LT031','Iron Ore',3],['LT041','Oak Timber',1]]},
 {id:'CR018',name:'Watchtower Longbow',result:'EQ113',gold:38,time:4,rarity:'Uncommon',
  quest:'Q003',tier:'II',mastery:2,tool:'Bowyer Bench',
  materials:[['LT044','Yew Branch',2],['LT054','Spider Silk',1],['LT069','Runic Ink',1]]},
 {id:'CR042',name:'Padded Gambeson',result:'EQ081',gold:10,time:2,tool:'Loom',
  materials:[['LT052','Linen Cloth',3],['LT053','Wool Cloth',2]]},
 {id:'CR087',name:'Wand of Sparks',result:'EQ070',gold:50,time:3,rarity:'Uncommon',
  tier:'II',mastery:2,profession:'Enchanting',tool:'Enchanting Table',
  materials:[['LT047','Flexible Reed',1],['LT061','Crystal Shard',1],['LT069','Runic Ink',1]]},
 {id:'CR132',name:"Apprentice's Wand",result:'EQ069',gold:20,time:2,profession:'Enchanting',tool:'Enchanting Table',
  materials:[['LT047','Flexible Reed',1],['LT057','Glow Moss',1]]},
 {id:'CR135',name:'Light Crossbow',result:'EQ053',gold:15,time:2,
  materials:[['LT038','Refined Iron',1],['LT042','Pine Lumber',2],['LT054','Spider Silk',1]]},
 {id:'CR136',name:'Hunting Bow',result:'EQ045',gold:10,time:2,tool:'Bowyer Bench',
  materials:[['LT042','Pine Lumber',2],['LT047','Flexible Reed',1]]},
].map(row=>({tool:'Forge',rarity:'Common',quest:'Q001',tier:'I',mastery:0,profession:'Blacksmithing',...row}));
