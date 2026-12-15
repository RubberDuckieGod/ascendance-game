/* v10.70: explicit printed Encounter choices and state transitions. Browser and room use identical rules. */
(function(root,factory){const load=(p,k)=>typeof module==='object'&&module.exports?require(p):root[k];const api=factory(load('./status-rules-33627.js','ascStatusRules33627'),load('./healing-summons-rules-33627.js','ascHealingSummonsRules33627'),load('./party-resources-v1058.js','ascPartyResources1058'),load('./party-resource-sources-v1058.js','ascPartyResourceSources1058'),load('./party-resource-extras-v1058.js','ascPartyResourceExtras1058'));if(typeof module==='object'&&module.exports)module.exports=api;else root.ascEncounterEffects1070=api})(globalThis,(S,H,R,Sources,Extra)=>{
'use strict';
const LOOT={"LT001":{"name":"Minor Healing Potion","rarity":"Common","category":"Consumable","stack":3,"quest":false,"crafting":false,"consumable":true,"tags":["Any","Settlement","Exploration"]},"LT002":{"name":"Healing Potion","rarity":"Common","category":"Consumable","stack":3,"quest":false,"crafting":false,"consumable":true,"tags":["Any","Settlement","Exploration"]},"LT003":{"name":"Greater Healing Potion","rarity":"Uncommon","category":"Consumable","stack":2,"quest":false,"crafting":false,"consumable":true,"tags":["Quest","Rare Discovery","Merchant"]},"LT004":{"name":"Bandage Roll","rarity":"Common","category":"Consumable","stack":4,"quest":false,"crafting":false,"consumable":true,"tags":["Any","Settlement","Camp"]},"LT005":{"name":"Antidote","rarity":"Common","category":"Consumable","stack":3,"quest":false,"crafting":false,"consumable":true,"tags":["Forest","Marsh","Cave","Merchant"]},"LT006":{"name":"Burn Salve","rarity":"Common","category":"Consumable","stack":3,"quest":false,"crafting":false,"consumable":true,"tags":["Goblin Camp","Forge","Merchant"]},"LT007":{"name":"Restorative Tonic","rarity":"Uncommon","category":"Consumable","stack":2,"quest":false,"crafting":false,"consumable":true,"tags":["Settlement","Merchant","Exploration"]},"LT008":{"name":"Smelling Salts","rarity":"Uncommon","category":"Consumable","stack":2,"quest":false,"crafting":false,"consumable":true,"tags":["Settlement","Merchant","Exploration"]},"LT009":{"name":"Focus Tonic","rarity":"Uncommon","category":"Consumable","stack":2,"quest":false,"crafting":false,"consumable":true,"tags":["Merchant","Ruins","Exploration"]},"LT010":{"name":"Guarding Draught","rarity":"Uncommon","category":"Consumable","stack":2,"quest":false,"crafting":false,"consumable":true,"tags":["Merchant","Fortress","Exploration"]},"LT011":{"name":"Stamina Draught","rarity":"Rare","category":"Consumable","stack":1,"quest":false,"crafting":false,"consumable":true,"tags":["Quest","Merchant","Rare Discovery"]},"LT012":{"name":"Traveler's Rations","rarity":"Common","category":"Consumable","stack":4,"quest":false,"crafting":false,"consumable":true,"tags":["Road","Camp","Settlement"]},"LT013":{"name":"Herbal Poultice","rarity":"Common","category":"Consumable","stack":3,"quest":false,"crafting":false,"consumable":true,"tags":["Forest","Meadow","Hunter"]},"LT014":{"name":"Purifying Herbs","rarity":"Uncommon","category":"Consumable","stack":3,"quest":false,"crafting":true,"consumable":true,"tags":["Forest","Shrine","Herbalist"]},"LT015":{"name":"Smoke Bomb","rarity":"Common","category":"Consumable","stack":2,"quest":false,"crafting":true,"consumable":true,"tags":["Goblin","Merchant","Exploration"]},"LT016":{"name":"Fire Flask","rarity":"Uncommon","category":"Consumable","stack":2,"quest":false,"crafting":true,"consumable":true,"tags":["Goblin","Merchant","Forge"]},"LT017":{"name":"Frost Flask","rarity":"Uncommon","category":"Consumable","stack":2,"quest":false,"crafting":true,"consumable":true,"tags":["Cave","Merchant","Arcane"]},"LT018":{"name":"Thunderstone","rarity":"Rare","category":"Consumable","stack":1,"quest":false,"crafting":true,"consumable":true,"tags":["Ruins","Merchant","Arcane"]},"LT019":{"name":"Throwing Knife","rarity":"Common","category":"Consumable","stack":3,"quest":false,"crafting":false,"consumable":true,"tags":["Any","Goblin","Merchant"]},"LT020":{"name":"Heavy Throwing Axe","rarity":"Uncommon","category":"Consumable","stack":2,"quest":false,"crafting":false,"consumable":true,"tags":["Goblin","Battlefield","Merchant"]},"LT021":{"name":"Caltrops","rarity":"Common","category":"Consumable","stack":2,"quest":false,"crafting":true,"consumable":true,"tags":["Road","Goblin","Merchant"]},"LT022":{"name":"Hunting Trap","rarity":"Uncommon","category":"Consumable","stack":2,"quest":false,"crafting":true,"consumable":true,"tags":["Forest","Hunter","Merchant"]},"LT023":{"name":"Torch","rarity":"Common","category":"Consumable","stack":4,"quest":false,"crafting":true,"consumable":true,"tags":["Any","Settlement","Cave"]},"LT024":{"name":"Lantern Oil","rarity":"Common","category":"Consumable","stack":3,"quest":false,"crafting":true,"consumable":true,"tags":["Settlement","Road","Merchant"]},"LT025":{"name":"Rope & Grapnel","rarity":"Common","category":"Consumable","stack":2,"quest":false,"crafting":true,"consumable":true,"tags":["Road","Cave","Settlement"]},"LT026":{"name":"Lockpick Set","rarity":"Uncommon","category":"Consumable","stack":2,"quest":false,"crafting":true,"consumable":true,"tags":["Ruins","Fortress","Merchant"]},"LT027":{"name":"Scout's Kit","rarity":"Uncommon","category":"Consumable","stack":2,"quest":false,"crafting":true,"consumable":true,"tags":["Forest","Outpost","Merchant"]},"LT028":{"name":"Whetstone","rarity":"Common","category":"Consumable","stack":2,"quest":false,"crafting":true,"consumable":true,"tags":["Any","Blacksmith","Merchant"]},"LT029":{"name":"Emergency Supplies","rarity":"Rare","category":"Consumable","stack":1,"quest":false,"crafting":false,"consumable":true,"tags":["Quest","Caravan","Merchant"]},"LT030":{"name":"Phoenix Ash","rarity":"Epic","category":"Consumable","stack":1,"quest":false,"crafting":true,"consumable":true,"tags":["Epic Discovery","Boss","Quest"]},"LT031":{"name":"Iron Ore","rarity":"Common","category":"Crafting Material","stack":10,"quest":false,"crafting":true,"consumable":false,"tags":["Mine","Cave","Goblin Mine"]},"LT032":{"name":"Copper Ore","rarity":"Common","category":"Crafting Material","stack":10,"quest":false,"crafting":true,"consumable":false,"tags":["Mine","Cave"]},"LT033":{"name":"Tin Ore","rarity":"Common","category":"Crafting Material","stack":10,"quest":false,"crafting":true,"consumable":false,"tags":["Mine","Cave"]},"LT034":{"name":"Coal","rarity":"Common","category":"Crafting Material","stack":10,"quest":false,"crafting":true,"consumable":false,"tags":["Mine","Forge","Goblin Mine"]},"LT035":{"name":"Silver Ore","rarity":"Uncommon","category":"Crafting Material","stack":8,"quest":false,"crafting":true,"consumable":false,"tags":["Mine","Cave","Ruins"]},"LT036":{"name":"Gold Ore","rarity":"Uncommon","category":"Crafting Material","stack":8,"quest":false,"crafting":true,"consumable":false,"tags":["Mine","Ruins"]},"LT037":{"name":"Mythril Ore","rarity":"Epic","category":"Crafting Material","stack":4,"quest":false,"crafting":true,"consumable":false,"tags":["Deep Mine","Rare Cave","Boss"]},"LT038":{"name":"Refined Iron","rarity":"Common","category":"Crafting Material","stack":8,"quest":false,"crafting":true,"consumable":false,"tags":["Forge","Blacksmith","Quest Reward"]},"LT039":{"name":"Steel Ingot","rarity":"Uncommon","category":"Crafting Material","stack":8,"quest":false,"crafting":true,"consumable":false,"tags":["Forge","Blacksmith","Fortress"]},"LT040":{"name":"Obsidian Chunk","rarity":"Uncommon","category":"Crafting Material","stack":8,"quest":false,"crafting":true,"consumable":false,"tags":["Lava Vent","Cave","Ruins"]},"LT041":{"name":"Oak Timber","rarity":"Common","category":"Crafting Material","stack":10,"quest":false,"crafting":true,"consumable":false,"tags":["Forest","Logging Site"]},"LT042":{"name":"Pine Lumber","rarity":"Common","category":"Crafting Material","stack":10,"quest":false,"crafting":true,"consumable":false,"tags":["Forest","Settlement","Logging Site"]},"LT043":{"name":"Hardwood Plank","rarity":"Uncommon","category":"Crafting Material","stack":8,"quest":false,"crafting":true,"consumable":false,"tags":["Ancient Oak","Forest","Merchant"]},"LT044":{"name":"Yew Branch","rarity":"Uncommon","category":"Crafting Material","stack":6,"quest":false,"crafting":true,"consumable":false,"tags":["Forest","Ancient Oak","Hunter"]},"LT045":{"name":"Ancient Bark","rarity":"Rare","category":"Crafting Material","stack":5,"quest":false,"crafting":true,"consumable":false,"tags":["Ancient Oak","Sacred Grove"]},"LT046":{"name":"Ironwood Log","rarity":"Rare","category":"Crafting Material","stack":5,"quest":false,"crafting":true,"consumable":false,"tags":["Deep Forest","Ancient Oak"]},"LT047":{"name":"Flexible Reed","rarity":"Common","category":"Crafting Material","stack":10,"quest":false,"crafting":true,"consumable":false,"tags":["River","Marsh","Meadow"]},"LT048":{"name":"Resin Clump","rarity":"Common","category":"Crafting Material","stack":10,"quest":false,"crafting":true,"consumable":false,"tags":["Forest","Pine","Merchant"]},"LT049":{"name":"Leather Hide","rarity":"Common","category":"Crafting Material","stack":10,"quest":false,"crafting":true,"consumable":false,"tags":["Beast","Hunter","Forest"]},"LT050":{"name":"Thick Hide","rarity":"Uncommon","category":"Crafting Material","stack":8,"quest":false,"crafting":true,"consumable":false,"tags":["Bear","Warg","Large Beast"]},"LT051":{"name":"Fine Leather","rarity":"Uncommon","category":"Crafting Material","stack":8,"quest":false,"crafting":true,"consumable":false,"tags":["Hunter","Merchant","Quest Reward"]},"LT052":{"name":"Linen Cloth","rarity":"Common","category":"Crafting Material","stack":10,"quest":false,"crafting":true,"consumable":false,"tags":["Settlement","Caravan","Merchant"]},"LT053":{"name":"Wool Cloth","rarity":"Common","category":"Crafting Material","stack":10,"quest":false,"crafting":true,"consumable":false,"tags":["Settlement","Caravan"]},"LT054":{"name":"Spider Silk","rarity":"Uncommon","category":"Crafting Material","stack":8,"quest":false,"crafting":true,"consumable":false,"tags":["Spider","Spider Nest","Cave"]},"LT055":{"name":"Moonleaf","rarity":"Common","category":"Crafting Material","stack":10,"quest":false,"crafting":true,"consumable":false,"tags":["Forest","Meadow","Herbalist"]},"LT056":{"name":"Kingsroot","rarity":"Common","category":"Crafting Material","stack":10,"quest":false,"crafting":true,"consumable":false,"tags":["Forest","Meadow","Shrine"]},"LT057":{"name":"Glow Moss","rarity":"Common","category":"Crafting Material","stack":10,"quest":false,"crafting":true,"consumable":false,"tags":["Cave","Ruins","Underground River"]},"LT058":{"name":"Bloodflower","rarity":"Uncommon","category":"Crafting Material","stack":8,"quest":false,"crafting":true,"consumable":false,"tags":["Forest","Battlefield","Ritual Site"]},"LT059":{"name":"Sun Blossom","rarity":"Uncommon","category":"Crafting Material","stack":8,"quest":false,"crafting":true,"consumable":false,"tags":["Meadow","Sacred","Settlement"]},"LT060":{"name":"Nightshade","rarity":"Uncommon","category":"Crafting Material","stack":8,"quest":false,"crafting":true,"consumable":false,"tags":["Forest","Cemetery","Ruins"]},"LT061":{"name":"Crystal Shard","rarity":"Uncommon","category":"Crafting Material","stack":8,"quest":false,"crafting":true,"consumable":false,"tags":["Crystal Cavern","Cave","Ruins"]},"LT062":{"name":"Mana Crystal","rarity":"Rare","category":"Crafting Material","stack":5,"quest":false,"crafting":true,"consumable":false,"tags":["Crystal Cavern","Arcane","Boss"]},"LT063":{"name":"Runestone Fragment","rarity":"Uncommon","category":"Crafting Material","stack":6,"quest":false,"crafting":true,"consumable":false,"tags":["Ruins","Stone Circle","Ancient Portal"]},"LT064":{"name":"Enchanted Dust","rarity":"Uncommon","category":"Crafting Material","stack":8,"quest":false,"crafting":true,"consumable":false,"tags":["Ruins","Arcane","Exploration"]},"LT065":{"name":"Arcane Resin","rarity":"Rare","category":"Crafting Material","stack":6,"quest":false,"crafting":true,"consumable":false,"tags":["Ancient Oak","Fey","Arcane","Crystal Fault"]},"LT066":{"name":"Void Crystal","rarity":"Epic","category":"Crafting Material","stack":3,"quest":false,"crafting":true,"consumable":false,"tags":["Ritual Site","Boss","Rare Ruins"]},"LT067":{"name":"Aether Bloom","rarity":"Rare","category":"Crafting Material","stack":5,"quest":false,"crafting":true,"consumable":false,"tags":["Fey Crossing","Sacred Grove","Arcane"]},"LT068":{"name":"Spirit Essence","rarity":"Rare","category":"Crafting Material","stack":5,"quest":false,"crafting":true,"consumable":false,"tags":["Shrine","Crypt","Ritual Site"]},"LT069":{"name":"Runic Ink","rarity":"Uncommon","category":"Crafting Material","stack":8,"quest":false,"crafting":true,"consumable":false,"tags":["Ruins","Scholar","Merchant"]},"LT070":{"name":"Blessed Silver","rarity":"Rare","category":"Crafting Material","stack":5,"quest":false,"crafting":true,"consumable":false,"tags":["Shrine","Priest","Quest Reward"]},"LT071":{"name":"Goblin Ear","rarity":"Common","category":"Monster Part","stack":10,"quest":false,"crafting":true,"consumable":false,"tags":["Goblin"]},"LT072":{"name":"Goblin Tooth","rarity":"Common","category":"Monster Part","stack":10,"quest":false,"crafting":true,"consumable":false,"tags":["Goblin","Goblin Encampment"]},"LT073":{"name":"Goblin Banner Scrap","rarity":"Common","category":"Monster Part","stack":8,"quest":false,"crafting":true,"consumable":false,"tags":["Goblin Captain","Goblin Camp"]},"LT074":{"name":"Goblin Iron Token","rarity":"Uncommon","category":"Monster Part","stack":6,"quest":false,"crafting":true,"consumable":false,"tags":["Elite Goblin","Fortress"]},"LT075":{"name":"Raider War Paint","rarity":"Common","category":"Monster Part","stack":8,"quest":false,"crafting":true,"consumable":false,"tags":["Goblin Raider"]},"LT076":{"name":"Scout Tracking Map","rarity":"Uncommon","category":"Monster Part","stack":4,"quest":false,"crafting":true,"consumable":false,"tags":["Goblin Scout"]},"LT077":{"name":"Archer Bowstring","rarity":"Common","category":"Monster Part","stack":8,"quest":false,"crafting":true,"consumable":false,"tags":["Goblin Archer"]},"LT078":{"name":"Captain Crest","rarity":"Rare","category":"Monster Part","stack":3,"quest":false,"crafting":true,"consumable":false,"tags":["Goblin Captain","Elite Goblin"]},"LT079":{"name":"Wolf Pelt","rarity":"Common","category":"Monster Part","stack":8,"quest":false,"crafting":true,"consumable":false,"tags":["Wolf","Dire Wolf","Forest"]},"LT080":{"name":"Wolf Fang","rarity":"Common","category":"Monster Part","stack":10,"quest":false,"crafting":true,"consumable":false,"tags":["Wolf","Dire Wolf"]},"LT081":{"name":"Bear Claw","rarity":"Uncommon","category":"Monster Part","stack":6,"quest":false,"crafting":true,"consumable":false,"tags":["Bear","Cave Bear"]},"LT082":{"name":"Thick Beast Hide","rarity":"Uncommon","category":"Monster Part","stack":6,"quest":false,"crafting":true,"consumable":false,"rewardOnly":true,"tags":["Warg","Cave Bear"]},"LT083":{"name":"Spider Silk Gland","rarity":"Uncommon","category":"Monster Part","stack":6,"quest":false,"crafting":true,"consumable":false,"tags":["Spider","Spider Nest"]},"LT084":{"name":"Venom Sac","rarity":"Uncommon","category":"Monster Part","stack":5,"quest":false,"crafting":true,"consumable":false,"tags":["Spider","Venomous Beast"]},"LT085":{"name":"Beast Heart","rarity":"Rare","category":"Monster Part","stack":4,"quest":false,"crafting":true,"consumable":false,"tags":["Elite Beast","Bear","Warg"]},"LT086":{"name":"Warg Hide","rarity":"Rare","category":"Monster Part","stack":5,"quest":false,"crafting":true,"consumable":false,"tags":["Warg"]},"LT087":{"name":"Warg Fang","rarity":"Uncommon","category":"Monster Part","stack":6,"quest":false,"crafting":true,"consumable":false,"tags":["Warg"]},"LT088":{"name":"Cave Bear Paw","rarity":"Rare","category":"Monster Part","stack":3,"quest":false,"crafting":true,"consumable":false,"tags":["Cave Bear"]},"LT089":{"name":"Owlbear Feather","rarity":"Uncommon","category":"Monster Part","stack":8,"quest":false,"crafting":true,"consumable":false,"tags":["Owlbear"],"rewardOnly":true},"LT090":{"name":"Owlbear Talon","rarity":"Rare","category":"Monster Part","stack":4,"quest":false,"crafting":true,"consumable":false,"tags":["Owlbear"]},"LT091":{"name":"Spider Matriarch Fang","rarity":"Rare","category":"Monster Part","stack":3,"quest":false,"crafting":true,"consumable":false,"tags":["Elite Spider","Boss"]},"LT092":{"name":"Goblin Shaman Fetish","rarity":"Rare","category":"Monster Part","stack":3,"quest":false,"crafting":true,"consumable":false,"tags":["Goblin Shaman"]},"LT093":{"name":"War Chief's Signet","rarity":"Epic","category":"Monster Part","stack":1,"quest":false,"crafting":true,"consumable":false,"tags":["Q005 Goblin War Chief Victory"],"rewardOnly":true},"LT094":{"name":"Chieftain's Crown Fragment","rarity":"Epic","category":"Monster Part","stack":1,"quest":false,"crafting":true,"consumable":false,"tags":["Q012 Goblin King Victory"],"rewardOnly":true},"LT095":{"name":"Corrupted Totem Core","rarity":"Epic","category":"Monster Part","stack":2,"quest":false,"crafting":true,"consumable":false,"tags":["Goblin Ritual","Shaman Boss"]},"LT096":{"name":"Copper Ingot","rarity":"Common","category":"Trade Good","stack":8,"quest":false,"crafting":false,"consumable":false,"tags":["Mine","Merchant","Caravan"]},"LT097":{"name":"Silver Ingot","rarity":"Uncommon","category":"Trade Good","stack":6,"quest":false,"crafting":false,"consumable":false,"tags":["Mine","Ruins","Merchant"]},"LT098":{"name":"Gold Ingot","rarity":"Rare","category":"Trade Good","stack":4,"quest":false,"crafting":false,"consumable":false,"tags":["Ruins","Vault","Merchant"]},"LT099":{"name":"Ancient Coin","rarity":"Uncommon","category":"Trade Good","stack":8,"quest":false,"crafting":false,"consumable":false,"tags":["Ruins","Crypt","Shrine"]},"LT100":{"name":"Dwarven Steel Bar","rarity":"Rare","category":"Trade Good","stack":4,"quest":false,"crafting":false,"consumable":false,"tags":["Rare Mine","Ancient Forge"]},"LT101":{"name":"Rough Emerald","rarity":"Uncommon","category":"Trade Good","stack":6,"quest":false,"crafting":false,"consumable":false,"tags":["Cave","Mine","Ruins"]},"LT102":{"name":"Polished Sapphire","rarity":"Rare","category":"Trade Good","stack":4,"quest":false,"crafting":false,"consumable":false,"tags":["Merchant","Ruins","Quest Reward"]},"LT103":{"name":"Ruby Gemstone","rarity":"Rare","category":"Trade Good","stack":4,"quest":false,"crafting":false,"consumable":false,"tags":["Boss","Vault","Ruins"]},"LT104":{"name":"Black Pearl","rarity":"Epic","category":"Trade Good","stack":2,"quest":false,"crafting":false,"consumable":false,"tags":["Rare Merchant","Hidden Cache"]},"LT105":{"name":"Moonstone","rarity":"Rare","category":"Trade Good","stack":4,"quest":false,"crafting":false,"consumable":false,"tags":["Shrine","Ruins","Night Exploration"]},"LT106":{"name":"Fine Silk","rarity":"Uncommon","category":"Trade Good","stack":8,"quest":false,"crafting":false,"consumable":false,"tags":["Caravan","Merchant","Loot"]},"LT107":{"name":"Exotic Spices","rarity":"Uncommon","category":"Trade Good","stack":8,"quest":false,"crafting":false,"consumable":false,"tags":["Caravan","Merchant"]},"LT108":{"name":"Rare Wine","rarity":"Rare","category":"Trade Good","stack":4,"quest":false,"crafting":false,"consumable":false,"tags":["Merchant","Settlement","Quest Reward"]},"LT109":{"name":"Ivory Carving","rarity":"Rare","category":"Trade Good","stack":3,"quest":false,"crafting":false,"consumable":false,"tags":["Ruins","Merchant","Vault"]},"LT110":{"name":"Artisan Tools","rarity":"Uncommon","category":"Trade Good","stack":3,"quest":false,"crafting":false,"consumable":false,"tags":["Workshop","Caravan","Merchant"]},"LT111":{"name":"Dragon Incense","rarity":"Rare","category":"Trade Good","stack":3,"quest":false,"crafting":false,"consumable":false,"tags":["Shrine","Rare Merchant"]},"LT112":{"name":"Ancient Map Fragment","rarity":"Rare","category":"Trade Good","stack":5,"quest":false,"crafting":false,"consumable":false,"tags":["Exploration","Ruins","Hidden Cache"]},"LT113":{"name":"Royal Seal","rarity":"Epic","category":"Trade Good","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Fortress","Story Reward"]},"LT114":{"name":"Merchant Ledger","rarity":"Uncommon","category":"Trade Good","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Caravan","Bandit Camp","Merchant"]},"LT115":{"name":"Sealed Trade Contract","rarity":"Rare","category":"Trade Good","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Merchant","Guild","Caravan"]},"LT116":{"name":"Stonebrook Gate Key","rarity":"Common","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q001","Stonebrook"]},"LT117":{"name":"Goblin Lookout Key","rarity":"Uncommon","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Goblin Lookout","Goblin Captain"]},"LT118":{"name":"Watchtower Vault Key","rarity":"Rare","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Fallen Watchtower","Q003"]},"LT119":{"name":"Merchant Strongbox Key","rarity":"Uncommon","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q002","Merchant Caravan"]},"LT120":{"name":"Ancient Rune Seal","rarity":"Rare","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Ruins","Ancient Portal"]},"LT121":{"name":"Scout's Journal","rarity":"Uncommon","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Goblin Scout","Outpost"]},"LT122":{"name":"Captain's Orders","rarity":"Rare","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Goblin Captain","War Camp"]},"LT123":{"name":"Caravan Manifest","rarity":"Common","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Merchant Caravan","Q002"]},"LT124":{"name":"Royal Proclamation","rarity":"Epic","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Campaign Reward"]},"LT125":{"name":"Explorer's Field Notes","rarity":"Uncommon","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Exploration","Ranger Outpost"]},"LT126":{"name":"Beacon Crystal","rarity":"Rare","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q003","Fallen Watchtower"]},"LT127":{"name":"Ancient Totem","rarity":"Rare","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Shrine","Hidden Grove"]},"LT128":{"name":"Corrupted Idol","rarity":"Epic","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Ritual Circle","Shaman"]},"LT129":{"name":"Moon Shrine Relic","rarity":"Epic","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Forgotten Shrine","Night Event"]},"LT130":{"name":"World Fragment","rarity":"Epic","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Boss","Campaign Story"]},"LT131":{"name":"Bandit Ledger","rarity":"Uncommon","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Bandit","Road Encounter"]},"LT132":{"name":"Noble Signet Ring","rarity":"Rare","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Ruins","Story Encounter"]},"LT133":{"name":"Lost Family Heirloom","rarity":"Uncommon","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Exploration","Ruins"]},"LT134":{"name":"Ancient Banner","rarity":"Epic","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Old Battlefield","Ruins"]},"LT135":{"name":"Hero's Writ","rarity":"Epic","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Main Quest Reward"]},"LT136":{"name":"Explorer's Compass","rarity":"Epic","category":"Relic","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Hidden Cache","Ruins"]},"LT137":{"name":"Lantern of the First Watch","rarity":"Epic","category":"Relic","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Watchtower","Crypt","Quest"]},"LT138":{"name":"Cartographer's Journal","rarity":"Rare","category":"Relic","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Ranger Outpost","Exploration"]},"LT139":{"name":"Crown of the Forgotten King","rarity":"Legendary","category":"Relic","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Royal Crypt","Rare Ruins"]},"LT140":{"name":"Ring of the Pathfinder","rarity":"Epic","category":"Relic","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Ancient Tomb","Exploration"]},"LT141":{"name":"Chalice of Renewal","rarity":"Legendary","category":"Relic","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Sacred Temple","Shrine"]},"LT142":{"name":"Banner of Unity","rarity":"Legendary","category":"Relic","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Battlefield","Campaign Reward"]},"LT143":{"name":"Priest's Reliquary","rarity":"Epic","category":"Relic","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Shrine","Cathedral","Quest"]},"LT144":{"name":"Saint's Icon","rarity":"Legendary","category":"Relic","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Sacred","Pilgrim Shrine"]},"LT145":{"name":"Tome of Forgotten Lore","rarity":"Epic","category":"Relic","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Ancient Library","Ruins"]},"LT146":{"name":"Heart of the Mountain","rarity":"Legendary","category":"Relic","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Forgotten Forge","Dwarven Vault"]},"LT147":{"name":"Dragonfire Ember","rarity":"Legendary","category":"Relic","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Dragon Hoard","Legendary Discovery"]},"LT148":{"name":"Worldroot Seed","rarity":"Mythic","category":"Relic","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Sacred Grove","Epic Quest"]},"LT149":{"name":"Shard of the Ascendant","rarity":"Mythic","category":"Relic","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Finale","Celestial Ruins"]},"LT150":{"name":"Orb of Ages","rarity":"Mythic","category":"Relic","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Hidden Vault","Campaign Secret"]},"LT151":{"name":"Crown of the First King","rarity":"Mythic","category":"Legendary Treasure","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Campaign Secret","Royal Crypt"]},"LT152":{"name":"Heart of the World Tree","rarity":"Mythic","category":"Legendary Treasure","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Ancient Forest","Legendary Quest"]},"LT153":{"name":"Dragonlord's Hoard","rarity":"Mythic","category":"Legendary Treasure","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Dragon Boss","Legendary Reward"]},"LT154":{"name":"Blade of the Ascendant","rarity":"Mythic","category":"Legendary Treasure","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Campaign Boss"]},"LT155":{"name":"Eternal Forge Ember","rarity":"Mythic","category":"Legendary Treasure","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Forgotten Forge","Legendary Quest"]},"LT156":{"name":"Orb of the Celestial Gate","rarity":"Mythic","category":"Legendary Treasure","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Ancient Portal","Celestial Quest"]},"LT157":{"name":"Phoenix Heart","rarity":"Mythic","category":"Legendary Treasure","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Legendary Beast","Campaign Secret"]},"LT158":{"name":"Codex of Eternity","rarity":"Mythic","category":"Legendary Treasure","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Ancient Library","Final Quest"]},"LT159":{"name":"Crystal of Creation","rarity":"Mythic","category":"Legendary Treasure","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Q036 Heart of the Mountain Victory"],"rewardOnly":true},"LT160":{"name":"Ascendant Keystone","rarity":"Mythic","category":"Legendary Treasure","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Q012 Goblin King Victory"],"rewardOnly":true},"LT161":{"name":"Black Wax Seal","rarity":"Quest","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q013","Q014"]},"LT162":{"name":"Witness Testimony","rarity":"Quest","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q015"]},"LT163":{"name":"Quiet Crown Ledger","rarity":"Quest","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q017"]},"LT164":{"name":"Royal Seal of the First King","rarity":"Legendary","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q020","Royal Catacombs"]},"LT165":{"name":"Veiled Crown Fragment","rarity":"Mythic","category":"Relic","stack":1,"rewardOnly":true,"quest":false,"crafting":false,"consumable":false,"tags":["Q024","Campaign II Secret"]},"LT166":{"name":"Warden's Signet","rarity":"Legendary","category":"Relic","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Campaign II Victory"]},"LT167":{"name":"Deepdelver Survey Map","rarity":"Quest","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q026","Ironspine"]},"LT168":{"name":"Ember Relay Core","rarity":"Rare","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q027","Worldforge Relay"]},"LT169":{"name":"Clan Key of Emberdeep","rarity":"Legendary","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q029","Emberdeep"]},"LT170":{"name":"Heartstone Regulator","rarity":"Legendary","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q032","Heartstone"]},"LT171":{"name":"Worldforge Master Key","rarity":"Mythic","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q033","Worldforge"]},"LT172":{"name":"Heartwarden Sigil","rarity":"Legendary","category":"Relic","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Campaign III Victory"]},"LT173":{"name":"Bloomward Tonic Formula","rarity":"Rare","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q038","Eldergrove"]},"LT174":{"name":"Blightheart Sample","rarity":"Rare","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q039","Blightheart"]},"LT175":{"name":"Thornsigil","rarity":"Legendary","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q041","Thorned Circle"]},"LT176":{"name":"Heartseed Ward","rarity":"Legendary","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q044","Spirits"]},"LT177":{"name":"Heartseed Core","rarity":"Mythic","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q045","Green Cathedral"]},"LT178":{"name":"Verdant Warden Sigil","rarity":"Legendary","category":"Relic","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Campaign IV Victory"]},"LT179":{"name":"Tideglass Chart","rarity":"Rare","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q050","Storm Coast"]},"LT180":{"name":"Bellbreaker Key","rarity":"Legendary","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q051","Drowned Bells"]},"LT181":{"name":"Ghost Fleet Pennant","rarity":"Legendary","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q053","Ghost Fleet"]},"LT182":{"name":"Beacon Lens","rarity":"Mythic","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q056","Beacon Order"]},"LT183":{"name":"Leviathan Chain Sigil","rarity":"Mythic","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q057","Chainworks"]},"LT184":{"name":"Stormwarden Sigil","rarity":"Legendary","category":"Relic","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Campaign V Victory"]},"LT185":{"name":"Sunscar Wayglass","rarity":"Rare","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q062","Sunscar"]},"LT186":{"name":"Crownshard of Dawn","rarity":"Mythic","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q063/Q064","Solar Dynasty"]},"LT187":{"name":"Oasis Covenant Seal","rarity":"Legendary","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q065","Oasis Spirits"]},"LT188":{"name":"First Dawn Prism","rarity":"Mythic","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q068","First Dawn"]},"LT189":{"name":"Black Sun Key","rarity":"Mythic","category":"Quest Item","stack":1,"quest":true,"crafting":false,"consumable":false,"tags":["Q069","Black Sun Gate"]},"LT190":{"name":"Dawnbearer Sigil","rarity":"Legendary","category":"Relic","stack":1,"quest":false,"crafting":false,"consumable":false,"tags":["Campaign VI Victory"]},"LT191":{"id":"LT191","name":"Dragon Scale Fragment","rarity":"Rare","category":"Crafting Material","stack":2,"quest":false,"crafting":true,"consumable":false,"rewardOnly":true,"tags":["Dragon's Perch"]}};
const supported={
 EN001:[0,1,2,3],EN006:[0],EN013:[0,2,3],
 EN002:[0,1,2,3],EN003:[0,1,2,3],EN004:[0,1,2,3],EN005:[0,1,2,3],EN007:[0,1,2,3],EN008:[0,1,2,3],EN009:[1,2,3],EN010:[0,1,2,3],EN011:[0,1,2,3],EN012:[0,1,2,3],EN014:[0,1,2,3],EN015:[0,1,2,3],EN016:[0,1,2,3],EN017:[0,1,2,3],EN018:[0,1,2,3],EN019:[2,3],EN020:[0,1,2,3],EN021:[0,1,2,3],EN022:[0,1,2,3],EN023:[0,1,2,3],EN025:[0,1,2,3],EN026:[0,1,2,3],EN027:[0,1,2,3],EN030:[0,1,2,3],
 EN032:[0,1,2,3],EN033:[0,1,2,3],EN034:[0,1],EN035:[0,1,2,3],EN036:[0,1,2,3],EN037:[0,1,2,3],EN038:[0,1,2,3],EN040:[0,1,2,3],EN044:[0,1,2,3],
 EN046:[0,1,2,3],EN047:[0,1,2,3],EN049:[0,1,2,3],EN050:[0,1,2,3],EN051:[0,1,2,3],EN052:[0,1,2,3],EN053:[0,1],EN054:[0,1,2,3],EN055:[0,1,2,3],EN056:[0,1,2,3],EN057:[0,1,2,3],
 EN058:[0,1,2,3],EN059:[0,1,2,3],EN060:[0,1,2,3],EN062:[0,1,2,3],EN064:[0,1,2,3],EN065:[0],EN066:[0,1,2,3],
 EN067:[0,2,3],EN068:[0,1,2,3],EN070:[0,1,2,3],EN072:[0,1,2,3],EN074:[0,1,2,3],EN075:[0,1,2,3],
 EN076:[0,1,2,3],EN079:[0,1,2,3],EN080:[0],EN083:[0,1,2,3],EN084:[0,1,2,3],EN085:[0,1,2,3],EN086:[0,1,2,3],EN089:[0,1,2,3],EN090:[0,1,2,3],
 EN091:[0,1,2,3],EN094:[0,1,2,3],EN096:[0,1,2,3],EN098:[0,1,2,3],EN101:[0,1,2,3],EN102:[0,1,2,3],EN104:[0,1,2,3],EN105:[0,1,2,3]
};

const dragonHoardField='dragonlordsHoard1061';
function settleDragonHoard(g,hero){
 if(!g?.partyHeroes?.includes(hero)||g[dragonHoardField]||g.lootAcquired321?.LT153||
    !(g.inventory?.[hero]||[]).some(row=>row.kind==='loot'&&row.id==='LT153'&&Number(row.qty)===1))return null;
 const stock=typeof module==='object'&&module.exports?require('./masterworks-downtime-rules-1061.js'):globalThis.ascMasterworksDowntime1061;
 if(!stock)return null;
 const inventory=g.inventory[hero],tradeGoods=[];
 let deck=stock.lootStock(g);
 for(let draw=0;draw<2;draw++){
  const row=deck.find(entry=>{
   const id=typeof entry==='string'?entry:entry?.id,def=LOOT[id];
   if(def?.category!=='Trade Good'||def.quest||def.rewardOnly||!stock.lootCopyCount(entry,id))return false;
   const held=inventory.filter(item=>item.kind==='loot'&&item.id===id).reduce((sum,item)=>sum+Number(item.qty||0),0);
   return held<def.stack;
  });
  if(!row)break;
  const id=typeof row==='string'?row:row.id;
  deck=stock.takeLootCopies(deck,id,1);
  const carried=inventory.find(item=>item.kind==='loot'&&item.id===id&&!item.instanceId);
  if(carried)carried.qty=Number(carried.qty??0)+1;
  else inventory.push({key:'loot:'+id,kind:'loot',id,qty:1});
  tradeGoods.push(id);
 }
 if(tradeGoods.length)g.lootDeck=deck;
 const reward={hero,gold:500,tradeGoods};
 g.gold=Number(g.gold||0)+reward.gold;
 g[dragonHoardField]=reward;
 const log=g.adventureLog??=[];
 log.unshift(`Dragonlord’s Hoard — gained 500 Gold and drew ${tradeGoods.length===1?'1 Trade Good':tradeGoods.length+' Trade Goods'}.`);
 log.length=Math.min(1000,log.length);
 return JSON.parse(JSON.stringify(reward));
}
const copy=v=>JSON.parse(JSON.stringify(v)),band=p=>Number(p.severity??p.roll)<=2?0:Number(p.severity??p.roll)<=4?1:Number(p.severity??p.roll)<=6?2:3;
const arrowsFromTrees='EN002';
const arrowsFromTreesRosters=[['E002'],['E002','E002'],['E002','E002','E004'],['E006','E002','E002']];
function arrowsFromTreesRoster(g,n){
 if(!g||g.campaign?.activeEvent==='WE002')return null;
 const count=living(g).length,enemies=arrowsFromTreesRosters[n].slice();
 // The mixed Archer/Scout band does not pick a species for the party adjustment.
 if(count!==2&&n===2)return null;
 if(count===1&&enemies.length>1)enemies.splice(enemies.lastIndexOf('E002'),1);
 else if(count>2)enemies.push(...Array(Math.min(count-2,2)).fill('E002'));
 return enemies;
}
const goblinRoadblock='EN001';
const goblinRoadblockRosters=[['E001'],['E001','E001'],['E001','E001','E003'],['E006','E001','E001']];
function goblinRoadblockTravel(p){
 return p?.card?.id===goblinRoadblock&&['Travel','First Visit','Encounter'].includes(p.source||'Encounter')&&
  !p.goblinSignalSearch1061&&!p.card.goblinSignalLocal1061;
}
function goblinRoadblockRoster(g,p){
 if(!g||!goblinRoadblockTravel(p)||['WE002','WE003','WE004'].includes(g.campaign?.activeEvent))return null;
 const count=living(g).length,n=band(p),enemies=goblinRoadblockRosters[n].slice();
 // The mixed Raider/Spearman roster gives no preference for the ordinary body adjustment.
 if(count<1||count!==2&&n===2)return null;
 if(count===1&&enemies.length>1)enemies.splice(enemies.lastIndexOf('E001'),1);
 else if(count>2)enemies.push(...Array(Math.min(count-2,2)).fill('E001'));
 return enemies;
}
const fleeingRefugees='EN008';
const refugeeEscort=p=>p?.card?.id===fleeingRefugees&&band(p)>=2;
function refugeeRoster(g,p){
 if(!g||g.campaign?.activeEvent==='WE002')return null;
 const count=living(g).length;
 if(band(p)===2)return count===2?['E001','E004']:null;
 if(count<1)return null;
 return ['E006',...Array(count).fill('E001')];
}
function firstRoundHero(g){
 const party=g?.partyHeroes||[];
 if(party.length===1)return party[0];
 const authority=g?.roomAuthority3300;
 if(authority&&Number(authority.round)===Number(g.round))return party.includes(authority.firstActivationHero)?authority.firstActivationHero:null;
 const ledger=g?.statusHeroes33627,c=g?.campaign;
 if(ledger?.scope!==`${c?.instanceId32537||''}:${c?.currentQuest||''}:${c?.day||0}:${g?.round||1}`)return null;
 // Solo records normal Hero starts in the order they actually occur for the round.
 return Object.keys(ledger.started||{}).find(hero=>ledger.started[hero]===true&&party.includes(hero));
}
const supports=(p,g)=>!!supported[p?.card?.id]?.includes(band(p))&&
 (p.card.id!==boarCharge||band(p)===0||!!firstRoundHero(g)&&
  (band(p)!==3||g.partyHeroes?.length===2&&living(g).length===2))&&
 (p.card.id!==arrowsFromTrees||!!arrowsFromTreesRoster(g,band(p)))&&
 (p.card.id!==goblinRoadblock||!!goblinRoadblockRoster(g,p))&&
 (p.card.id!==sewerStalker||!g||!!sewerStalkerRoster(g,band(p)))&&
 (p.card.id!==stalkersOnRoad||!g||!!stalkersOnRoadRoster(band(p),living(g).length))&&
 (p.card.id!==rotfangPack||!g||!!rotfangPackRoster(band(p),living(g).length))&&
 (!refugeeEscort(p)||!!refugeeRoster(g,p));
const crossbowsAbove='EN032';
const crossbowsRosters=[['E034'],['E034','E034'],['E034','E034','E033'],['E034','E034','E036']];
const valewatchCurfewField='valewatchCurfewWE005';
const curfewTravelSources=new Set(['travel','encounter','first visit','search card','first visit follow-up','search card follow-up']);
function valewatchCurfewReady(g,p){
 if(g?.campaign?.activeEvent!=='WE005'||R.terminal(g)||g[valewatchCurfewField]===R.scope(g)||
    !curfewTravelSources.has(String(p?.source||'').trim().toLowerCase())||!p.card||
    p.card.scripted===true||p.card.sealed===true)return false;
 const tile=g.tiles?.[at(p.origin)];
 return !!tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown&&
  [tile.terrain,tile.type,tile.traits].flat().filter(Boolean).flatMap(tag=>String(tag).split(';'))
   .some(tag=>tag.trim().toLowerCase()==='urban');
}
function applyValewatchCurfew(g,p,enemyCount,spawn){
 if(!enemyCount||!valewatchCurfewReady(g,p)||!spawn())return false;
 g[valewatchCurfewField]=R.scope(g);
 return true;
}
const quietCrownCell='EN035';
const quietCrownCellRosters=[['E035'],['E035','E035'],['E037','E035','E035'],['E046','E037','E035','E035']];
function quietCrownCellRoster(band,partySize){
 const enemies=quietCrownCellRosters[band].slice();
 if(partySize===1&&enemies.length>1)enemies.pop();
 else if(partySize>2)enemies.push(...Array(Math.min(partySize-2,2)).fill('E035'));
 return enemies;
}
const sewerStalker='EN036';
const sewerStalkerRosters=[['E039'],['E039','E039'],['E039','E039','E035'],['E039','E039','E039','E036']];
function sewerStalkerRoster(g,n){
 const count=living(g).length,roster=sewerStalkerRosters[n].slice();
 // The mixed ordinary roster in 5–6 does not name the species to adjust.
 if(count<1||n===2&&count!==2)return null;
 if(count===1&&roster.length>1)roster.splice(roster.lastIndexOf('E039'),1);
 else if(count>2)roster.push(...Array(Math.min(count-2,2)).fill('E039'));
 return roster;
}
const arrowsOfDead=id=>id==='EN040';
const arrowsRoster=[['E041'],['E041','E041'],['E041','E041','E040'],['E041','E041','E044']];
// v10.85 prints these as Rare Ruins. Exported Location saves omit the Difficulty column.
const rareRuinsCrownSites=new Set(['L011','L024','L082','L152','L184','L210','L218']);
const firstKingCrownId='LT151',firstKingCrownField='firstKingCrown1061';
const firstKingCrownStock=()=>typeof module==='object'&&module.exports?require('./masterworks-downtime-rules-1061.js'):globalThis.ascMasterworksDowntime1061;
const royalCrypt=tile=>tile?.id==='L083'&&tile.terrain==='Crypt';
function forgottenKingCrownSource(tile){
 return royalCrypt(tile)||(tile?.terrain==='Ruins'&&rareRuinsCrownSites.has(tile.id));
}
function availableFirstKingCrown(g,hero,tile){
 if(!g||!royalCrypt(tile)||tile.revealed===false||tile.unrevealed||tile.faceDown||g.campaign?.downtime||g.campaign?.campaignEnded||
    !g.partyHeroes?.includes(hero)||!(Number(S.body(g,hero)?.hp)>0)||g[firstKingCrownField]||g.lootAcquired321?.[firstKingCrownId])return false;
 if(!Object.values(g.tiles||{}).includes(tile))return false;
 const partyStock=Object.values(g.inventory||{}).flat();
 const stashed=g.campaign?.partyStash1061?.items;
 if([...partyStock,...(Array.isArray(stashed)?stashed:[])].some(item=>item===firstKingCrownId||item?.id===firstKingCrownId))return false;
 const stock=firstKingCrownStock();
 return !!stock&&stock.lootStock(g).reduce((total,row)=>total+stock.lootCopyCount(row,firstKingCrownId),0)===1;
}
function takeFirstKingCrown(g,hero,tile){
 if(!availableFirstKingCrown(g,hero,tile))return null;
 const stock=firstKingCrownStock();
 const deck=stock.takeLootCopies(g.lootDeck,firstKingCrownId,1);
 const before=Math.max(-5,Math.min(6,Number(g.reputation)||0));
 const reputation=Math.min(6,before+2);
 g.lootDeck=deck;
 const inventory=g.inventory??={};
 (inventory[hero]??=[]).push({key:`loot:${firstKingCrownId}`,kind:'loot',id:firstKingCrownId,qty:1});
 g.reputation=reputation;
 (g.lootAcquired321??={})[firstKingCrownId]=true;
 const reward={hero,locationId:tile.id,quest:g.campaign?.currentQuest||null,reputation:reputation-before};
 g[firstKingCrownField]=reward;
 const messages=g.adventureLog??=[];
 messages.unshift(`Crown of the First King — ${hero} gains the Crown. Party Reputation ${before} → ${reputation}.`);
 messages.length=Math.min(1000,messages.length);
 return {...reward};
}
function preserveFirstKingCrown(before,next){
 const same=before&&String(before.campaign?.instanceId32537||'')===String(next.campaign?.instanceId32537||'');
 if(same&&before[firstKingCrownField])next[firstKingCrownField]=copy(before[firstKingCrownField]);
 else delete next[firstKingCrownField];
 if(same&&(before[firstKingCrownField]||before.lootAcquired321?.[firstKingCrownId]))(next.lootAcquired321??={})[firstKingCrownId]=true;
 else if(next.lootAcquired321)delete next.lootAcquired321[firstKingCrownId];
}
function lootLocationTags(tile,sourceTags=[]){
 const rareMine=tile?.terrain==='Mine'&&['L018','L031','L098'].includes(tile.id);
 const locationTag=rareMine?'Rare Mine':{L047:'Merchant',L068:'Scholar'}[tile?.id];
 return ['Any','Exploration',tile?.terrain,tile?.type,tile?.name,...(tile?.traits||[]),locationTag,...sourceTags].filter(Boolean);
}
function locationLootFilter(tile,sourceTags=[]){
 const tags=new Set(lootLocationTags(tile,sourceTags).map(value=>String(value).toLowerCase()));
 return (def,id)=>!!def&&!def.quest&&!def.rewardOnly&&(def.tags.some(tag=>tags.has(String(tag).toLowerCase()))||id==='LT139'&&forgottenKingCrownSource(tile));
}
const goblinCampLootFilter=(tile,severityBand)=>locationLootFilter(tile,severityBand===2?['Goblin Camp']:[]);
function dragonHoardEncounterReady(g,p){
 if(p?.card?.id!=='EN009'||!supports(p))return false;
 const origin=p.origin||pos(g,p.hero),tile=g.tiles?.[at(origin)];
 if(!tile)return false;
 const severityBand=band(p),matches=goblinCampLootFilter(tile,severityBand),count=severityBand===2?2:1;
 return (g.lootDeck||[]).filter(id=>matches(LOOT[id],id)).slice(0,count).includes('LT153');
}
const body=(g,h)=>S.body(g,h),pos=(g,h)=>S.position(g,h),at=p=>p?.x+','+p?.y;
const living=g=>(g.partyHeroes||[]).filter(h=>Number(body(g,h)?.hp)>0);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
const opt=(value,label=value)=>({value:String(value),label:String(label)});
function seeded(seed){let n=2166136261;for(const ch of String(seed)){n=Math.imul(n^ch.charCodeAt(0),16777619)>>>0}return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
function sameAttempt(a,b){return R.scope(a)===R.scope(b)&&String(a?.campaign?.instanceId32537||'')===String(b?.campaign?.instanceId32537||'')}
const beastRewardKey='beastEncounterRewards1061';
const boarCharge='EN013';
const saboteursCache='EN017';
const beastEncounter=id=>['EN004','EN005','EN012',boarCharge,'EN014','EN025'].includes(id);
const compactRoadblock='EN054',deepNest='EN047';
const materialVictoryReward=id=>id===compactRoadblock||id===deepNest;
const stalkersOnRoad='EN051';
const constructWake='EN057';
const rotfangPack='EN062';
const fungalBloom='EN066';
const partyLootReward=id=>id===stalkersOnRoad||id===rotfangPack||id===constructWake||materialVictoryReward(id);
const dormantSentinel='EN055';
const unmappedVictoryMaterials=new Map([[dormantSentinel,'Mechanical Part'],[fungalBloom,'Fungal material']]);
const partyVictoryTerrains=new Map([
 [deepNest,'Mine or Cavern'],[stalkersOnRoad,'Ancient, Deep Road, or Cavern'],
 [compactRoadblock,'Deep Road, Mine, or Forge'],[dormantSentinel,'Ancient, Forge, or Deep Road'],
 [rotfangPack,'Forest or Ancient Forest'],[fungalBloom,'Fungal or Forest'],
 [constructWake,'Forge, Ancient, or Worldforge'],
]);
const partyVictoryTerrain=id=>partyVictoryTerrains.get(id);
const partyVictoryReward=id=>partyVictoryTerrains.has(id);
const stalkersOnRoadRosters=[['E058'],['E058','E058'],['E058','E058','E057'],['E058','E058','E059']];
function stalkersOnRoadRoster(n,count){
 // The mixed E058/E057 band does not choose an ordinary species for the adjustment.
 if(count<1||n===2&&count!==2)return null;
 return adjustOrdinaryRoster(stalkersOnRoadRosters[n].slice(),count,id=>id==='E058');
}
const rotfangPackRosters=[['E070'],['E070','E070'],['E070','E070','E069'],['E070','E070','E070','E071']];
const fungalBloomRosters=[['E069'],['E079'],['E079','E069'],['E079','E079','E069']];
function rotfangPackRoster(n,count){
 // The mixed Rotfang Wolf and Blightling band does not name the ordinary species to adjust.
 if(count<1||n===2&&count!==2)return null;
 return adjustOrdinaryRoster(rotfangPackRosters[n].slice(),count,id=>id==='E070');
}
function fracturedStalkerEntry(g,tileKey){
 if(g.campaign?.activeEvent!=='WE010')return false;
 if(hazardsAt(g,tileKey).some(token=>token.kind==='fracture'))return true;
 const world=enemyRules();
 return world.state(g).pieces.some(piece=>piece.key===tileKey&&piece.active!==false&&world.M.kind(piece)==='Fracture');
}
const deepNestRosters=[['E051'],['E051','E051'],['E052','E051'],['E052','E051','E051']];
const compactRoadblockRosters=[['E059'],['E059','E057'],['E064','E059'],['E064','E059','E059']];
const tempestHerald='EN085';
const needsBoundDefeats=id=>id===tempestHerald||partyVictoryReward(id)||id===boarCharge||id===goblinRoadblock||id===fleeingRefugees;
const managesCombatReward=id=>beastEncounter(id)||needsBoundDefeats(id);
const beastChoiceGold=new Map([['EN005',25],[boarCharge,20],['EN014',30],[compactRoadblock,30],[deepNest,25],[stalkersOnRoad,25],[dormantSentinel,25],[rotfangPack,25],[fungalBloom,25],[tempestHerald,45]]);
const hasBeastRewardChoice=id=>beastChoiceGold.has(id)||id===constructWake;
function compactRoadblockRoster(g,n,count){
 const enemies=compactRoadblockRosters[n].slice(),standard=id=>enemyRules().C.get(id)?.difficulty==='Standard';
 const hasAlliance=g.campaign?.c3EmberdeepAlliance===true&&['WE010','WE011','WE012'].includes(g.campaign?.activeEvent);
 if(n>=2&&hasAlliance){
  const remove=enemies.findIndex(standard);
  if(remove>=0)enemies.splice(remove,1);
 }
 return adjustOrdinaryRoster(enemies,count,standard);
}
function adjustOrdinaryRoster(enemies,count,standard){
 const ordinary=enemies.find(standard);
 if(count===1&&ordinary&&enemies.length>1)enemies.splice(enemies.indexOf(ordinary),1);
 else if(count>2&&ordinary)enemies.push(...Array(Math.min(2,count-2)).fill(ordinary));
 return enemies;
}
function tempestHeraldRoster(n,count){
 const ally=[null,'E088','E090','E092'][n];
 if(!ally)return ['E104'];
 // Only the Standard Brinewalker and Drowned Corsair can be scaled.
 if(ally==='E092')return ['E104',ally];
 return ['E104',...Array(Math.max(0,Math.min(4,count)-1)).fill(ally)];
}
const beastmasterPack=[
 [['E020',1],['E001',1]],
 [['E007',1],['E020',1]],
 [['E007',1],['E021',1],['E001',1]],
 [['E007',1],['E029',1],['E001',2]],
];
const beastmasterLootTags={
 E001:['Goblin','Goblin Raider'],E007:['Goblin','Goblin Beastmaster','Elite Goblin'],
 E020:['Wolf','Beast'],E021:['Wolf','Dire Wolf','Beast'],E029:['Warg','Large Beast','Beast'],
};
const burningCartLootTagByEnemy={E001:'Goblin Raider',E002:'Goblin Archer'};
const beastRows=g=>Object.values(g?.[beastRewardKey]||{});
function fungalBloomRecovery(g,hero,amount){
 if(!amount||!hero||!g?.[beastRewardKey]||R.terminal(g))return amount;
 const tileKey=at(pos(g,hero)),scope=R.scope(g);
 const affected=beastRows(g).some(row=>row.cardId===fungalBloom&&row.scope===scope&&row.tileKey===tileKey&&
  row.stage==='combat'&&row.enemyIds.some(id=>!row.defeatedIds.includes(id)));
 return affected?Math.max(0,amount-1):amount;
}
const goblinRoadblockBattles=g=>beastRows(g).filter(row=>row.cardId===goblinRoadblock&&row.stage==='combat');
const beastCombatActive=g=>beastRows(g).some(row=>row.stage==='combat');
const wolfPackLossField='wolfPackDefeatLosses1061',wolfPackWitnessField='wolfPackDefeatWitnesses1061';
const wolfPackDiscardOp='WOLF_PACK_DISCARD_1061';
const craftedConsumables=typeof module==='object'&&module.exports?[
 {id:require('./owlbear-fletching-1061.js').itemId,name:'Owlbear Fletching Bundle',consumable:true},
 require('./goblinbane-oil-1061.js').definition,
 require('./warg-hunter-salve-1061.js').definition,
]:[];
function wolfPackConsumables(g,hero){
 return (g.inventory?.[hero]||[]).flatMap((item,index)=>{
  const def=globalThis.lootById?.(item.id)||LOOT[item.id]||craftedConsumables.find(row=>row.id===item.id),qty=Number(item.qty);
  if(item.kind!=='loot'||def?.consumable!==true||!Number.isSafeInteger(qty)||qty<1)return [];
  return [{id:item.instanceId?`instance:${item.instanceId}`:item.key||`loot:${item.id}:${index}`,name:def.name,qty,index}];
 });
}
function wolfPackEncounter(g,enemy){
 if(!enemy||!['E020','E021'].includes(enemyRules()?.enemyId(enemy)))return null;
 const member=enemy.roomEnemyId3301||enemy.enemyUid1074;
 const bound=beastRows(g).find(row=>row.cardId==='EN004'&&row.stage==='combat'&&member&&row.enemyIds?.includes(member));
 if(bound)return bound.id;
 const active=g.activeEncounter320;
 const hasRoster=active?.token&&beastRows(g).some(row=>row.cardId==='EN004'&&`ENC1070-${row.id}`===active.token);
 return !hasRoster&&active?.id==='EN004'&&active.token&&enemy.encounterToken===active.token?active.token:null;
}
function wolfPackLosses(g){
 const store=g?.[wolfPackLossField];
 return store?.scope===R.scope(g)?store.rows:null;
}
function pendingWolfPackLoss(g,hero){
 return Object.values(wolfPackLosses(g)||{}).find(row=>row.hero===hero&&row.stage==='pending')||null;
}
function recordWolfPackLoss(g,hero,pack,{hpBefore,hitId}={}){
 const unit=body(g,hero);
 if(!pack||!g.partyHeroes?.includes(hero)||!(Number(hpBefore)>0)||!unit||Number(unit.hp)!==0||
    S.offBoard(unit)||typeof hitId!=='string'||!hitId||!wolfPackConsumables(g,hero).length)return null;
 const id=JSON.stringify([pack,hero,hitId]);
 const rows=wolfPackLosses(g)||(g[wolfPackLossField]={scope:R.scope(g),rows:{}}).rows;
 const row=rows[id]??={id,hero,pack,stage:'pending'};
 return row.stage==='pending'?row:null;
}
function beginWolfPackLoss(g,hero,enemy,hit){
 return recordWolfPackLoss(g,hero,wolfPackEncounter(g,enemy),hit);
}
function preserveWolfPackLosses(before,next){
 if(wolfPackLosses(before)&&R.scope(before)===R.scope(next))
  next[wolfPackLossField]=structuredClone(before[wolfPackLossField]);
 else delete next[wolfPackLossField];
 delete next[wolfPackWitnessField];
}
function discardWolfPackConsumable(g,hero,lossId,itemId,{log}={}){
 const loss=wolfPackLosses(g)?.[lossId];
 if(loss?.hero!==hero||loss.stage!=='pending'||Number(body(g,hero)?.hp)!==0)
  return {error:'Resolve the current Wolf Pack discard for the defeated Hero.'};
 const options=wolfPackConsumables(g,hero),option=options.find(row=>row.id===itemId);
 if(!options.length){loss.stage='empty';return {discarded:null};}
 if(!option)return {error:'Choose a Consumable currently carried by the defeated Hero.'};
 const inventory=g.inventory[hero],item=inventory[option.index];
 if(--item.qty===0)inventory.splice(option.index,1);
 (g.lootDiscard??=[]).push(item.id);
 loss.stage='resolved';loss.itemId=item.id;
 const message=`Wolf Pack: ${hero} discards ${option.name} before recovering.`;
 if(log)log(message);else (g.adventureLog??=[]).unshift(message);
 return {discarded:item.id};
}
function burningCartLootTags(g,row){
 if(Array.isArray(row.burningCartLootTags))return row.burningCartLootTags;
 // A saved pre-upgrade cart may still have its own active Encounter and printed band.
 const active=g.activeEncounter320;
 if(row.token&&active?.id==='EN007'&&active.token===row.token){
  const severity=Number(active.severity);
  if(severity>=3&&severity<=4)return ['Goblin Raider'];
  if(severity>=5&&severity<=6)return [];
 }
 return row.enemyIds?.length===2?['Goblin Archer']:[];
}
function beastEligibleLoot(g,row){
 const tile=g.tiles?.[row.tileKey];if(!tile)return [];
 const stock=typeof module==='object'&&module.exports?require('./masterworks-downtime-rules-1061.js'):globalThis.ascMasterworksDowntime1061;
 const tags=new Set((row.tags||[]).map(tag=>tag.toLowerCase()));
 const sourceTags=row.cardId==='EN007'?[...(row.tags||[]),...burningCartLootTags(g,row)]:row.tags;
 // Wolf Pack and Bear Territory use the bound Enemy roster for Loot matching.
 const matches=['EN004','EN014'].includes(row.cardId)
  ?def=>!!def&&!def.quest&&!def.rewardOnly&&def.tags.some(tag=>tags.has(tag.toLowerCase()))
  :locationLootFilter(tile,partyLootReward(row.cardId)?[...(sourceTags||[]),...(tile.keywords||[])]:sourceTags);
 return stock.lootStock(g).flatMap(entry=>{
  const id=typeof entry==='string'?entry:entry?.id,def=LOOT[id],copies=stock.lootCopyCount(entry,id);
  let matched;
  if(id==='LT082'){
   matched=row.cardId==='EN014'&&tags.has('cave bear')||
    ['EN005','EN025'].includes(row.cardId)&&tags.has('warg');
  }else if(row.cardId==='EN012'&&id==='LT091'){
   // The three-Enemy roster also identifies older, already-drawn copies of EN012.
   matched=tags.has('spider matriarch')||row.enemyIds?.length===3;
  }else matched=matches(def,id);
  if(!copies||!matched||materialVictoryReward(row.cardId)&&def.category!=='Crafting Material')return [];
  const held=(g.inventory?.[row.hero]||[]).filter(item=>item.kind==='loot'&&item.id===id).reduce((sum,item)=>sum+Number(item.qty||0),0);
  return held<def.stack?Array(copies).fill(id):[];
 });
}
function awardBeast(g,row,choice,random,recipient=row.hero){
 const lootIds=[];
 const gold=row.cardId===goblinRoadblock?15+5*row.eliteEnemyIds.filter(id=>row.defeatedIds.includes(id)).length:
  row.cardId==='EN025'?35:choice==='gold'?beastChoiceGold.get(row.cardId)||0:0;
 if(gold)g.gold=Number(g.gold||0)+gold;
 if(choice==='loot'){
  const stock=typeof module==='object'&&module.exports?require('./masterworks-downtime-rules-1061.js'):globalThis.ascMasterworksDowntime1061;
  for(let draw=0;draw<row.draws;draw++){
   const eligible=beastEligibleLoot(g,{...row,hero:recipient});if(!eligible.length)break;
   const roll=Math.max(0,Math.min(eligible.length-1,Math.floor(Number(random())*eligible.length)||0)),id=eligible[roll];
   g.lootDeck=stock.takeLootCopies(stock.lootStock(g),id,1);
   const inventory=((g.inventory??={})[recipient]??=[]),item=inventory.find(item=>item.kind==='loot'&&item.id===id&&!item.instanceId);
   if(item)item.qty=Number(item.qty||0)+1;else inventory.push({kind:'loot',id,key:'loot:'+id,qty:1});
   lootIds.push(id);
  }
 }
 row.stage='resolved';row.reward={choice,gold,lootIds,...(partyLootReward(row.cardId)&&choice==='loot'?{recipient}:{})};
 if(row.card){(g.encDiscard??=[]).push(row.card);delete row.card;}
 const detail=[
  ...(gold?[`the party gains ${gold} Gold`]:[]),
  ...(choice==='loot'?[lootIds.length?`${recipient} draws ${lootIds.map(id=>LOOT[id].name).join(' and ')}`:'no eligible Loot remains']:[]),
  ...(choice===null?['no eligible Loot remains']:[]),
 ].join(' · ');
 (g.adventureLog??=[]).unshift(`${row.name} — ${detail}.`);
 return {id:row.id,hero:row.hero,cardId:row.cardId,...row.reward,...(row.cardId===goblinRoadblock?{name:row.name}:{})};
}
function recordEncounterDefeats(g,hits=[],{confirmedRoadblock=false}={}){
 const defeated=new Set(hits.filter(hit=>Number(hit.hpBefore)>0&&hit.hpAfter!=null&&Number(hit.hpAfter)===0).map(hit=>hit.enemyId));
 if(!defeated.size)return;
 const tracked=[...beastRows(g).filter(row=>needsBoundDefeats(row.cardId)),
  ...hazardCombatRows(g).filter(row=>row.cardId===saboteursCache||row.cardId===sewerStalker)];
 for(const row of tracked)if(row.stage==='combat'&&
    (row.cardId!==goblinRoadblock||confirmedRoadblock)){
  row.defeatedIds=[...new Set([...row.defeatedIds,...row.enemyIds.filter(id=>defeated.has(id))])];
 }
}
function closeRefugeeEscort(g,row,{gold=0,reputation,choice}){
 const before=Math.max(-5,Math.min(6,Number(g.reputation)||0));
 g.reputation=Math.max(-5,Math.min(6,before+reputation));
 if(gold)g.gold=Number(g.gold||0)+gold;
 row.stage='resolved';
 row.reward={choice,gold,reputation:g.reputation-before};
 (g.encDiscard??=[]).push(row.card);
 delete row.card;
 if(g.activeEncounter320?.token===row.token)g.activeEncounter320=null;
 (g.adventureLog??=[]).unshift(choice==='retreated'?
  `Fleeing Refugees: the party retreated after accepting. Reputation ${before} → ${g.reputation}.`:
  `Fleeing Refugees: the escort succeeds. The party gains 15 Gold. Reputation ${before} → ${g.reputation}.`);
 return {id:row.id,hero:row.hero,cardId:row.cardId,name:row.name,...row.reward};
}
function retreatRefugeeEscort(g){
 for(const row of beastRows(g))if(row.cardId===fleeingRefugees&&row.stage==='combat'&&row.card&&row.scope===R.scope(g))
  closeRefugeeEscort(g,row,{reputation:-1,choice:'retreated'});
}
function settleBeastRewards(g,{random=Math.random}={}){
 const live=new Set(Object.values(g?.tiles||{}).flatMap(tile=>(tile.enemies||[]).filter(enemy=>Number(enemy.hp)>0).map(enemy=>enemy.roomEnemyId3301)));
 const settled=[];
 for(const row of beastRows(g)){
  if(row.stage!=='combat'||row.enemyIds.some(id=>live.has(id)))continue;
  if(row.cardId===fleeingRefugees){
   if(row.scope===R.scope(g)&&row.card&&row.enemyIds.every(id=>row.defeatedIds.includes(id)))
    settled.push(closeRefugeeEscort(g,row,{gold:15,reputation:row.reputation,choice:'escort'}));
   continue;
  }
  if(needsBoundDefeats(row.cardId)&&!row.enemyIds.every(id=>row.defeatedIds.includes(id))){
   row.stage='resolved';row.reward={choice:null,gold:0,lootIds:[]};
   if(row.card){(g.encDiscard??=[]).push(row.card);delete row.card;}
   settled.push({id:row.id,hero:row.hero,cardId:row.cardId});
   continue;
  }
  if(row.cardId===constructWake&&!beastLootRecipients(g,row).length){
   settled.push(awardBeast(g,row,null,random));
   continue;
  }
  if(hasBeastRewardChoice(row.cardId)){row.stage='ready';settled.push({id:row.id,hero:row.hero,cardId:row.cardId});}
  else settled.push(awardBeast(g,row,row.cardId===goblinRoadblock?'gold':'loot',random));
 }
 return settled;
}
const beastRewardOwner=(g,row)=>partyVictoryReward(row?.cardId)?hazardFollowUpHero(g,row):row?.hero;
const beastLootType=id=>materialVictoryReward(id)?'Crafting Material':'Loot card';
const beastLootRecipients=(g,row)=>living(g).filter(hero=>beastEligibleLoot(g,{...row,hero}).length>0);
function claimBeastReward(g,hero,cmd,{random=Math.random}={}){
 const sewer=hazardCombatRows(g).find(row=>row.id===cmd?.receipt&&row.cardId===sewerStalker&&row.stage==='ready');
 if(sewer){
  if(hazardFollowUpHero(g,sewer)!==hero||cmd.choice!=='loot'||!sewerLootRecipients(g,sewer).includes(cmd.recipient))
   return {error:'Choose a living party Hero who can receive the Sewer Stalker Loot.'};
  if(typeof cmd.id==='string')sewer.claim={id:cmd.id,hero,choice:cmd.choice,recipient:cmd.recipient};
  return {beastReward:assignSewerLoot(g,sewer,cmd.recipient)};
 }
 const row=g?.[beastRewardKey]?.[cmd?.receipt];
 const gold=beastChoiceGold.get(row?.cardId);
 if(row?.stage!=='ready'||beastRewardOwner(g,row)!==hero||!hasBeastRewardChoice(row.cardId)||!living(g).includes(hero))
  return {error:'No Encounter reward is ready for this Hero.'};
 const unmappedMaterial=unmappedVictoryMaterials.get(row.cardId);
 if(unmappedMaterial){
  if(cmd.choice!=='gold')return {error:`No stocked ${unmappedMaterial} is available. The ${gold} Gold choice is available.`};
  if(typeof cmd.id==='string')row.claim={id:cmd.id,hero,choice:'gold',recipient:null};
  return {beastReward:{...awardBeast(g,row,'gold',random),name:row.name}};
 }
 if(partyLootReward(row.cardId)){
  const lootType=beastLootType(row.cardId);
  if(row.cardId===constructWake&&cmd.choice!=='loot')
   return {error:'Choose one eligible Hero to draw one source-matched Loot card. No stocked Mechanical Part is available.'};
  if(!['gold','loot'].includes(cmd.choice))return {error:`Choose ${gold} Gold or draw one source-matched ${lootType}.`};
  if(cmd.choice==='loot'&&!beastLootRecipients(g,row).includes(cmd.recipient))
   return {error:`Choose a party Hero who can receive an available source-matched ${lootType}.`};
  if(typeof cmd.id==='string')row.claim={id:cmd.id,hero,choice:cmd.choice,recipient:cmd.recipient??null};
  return {beastReward:{...awardBeast(g,row,cmd.choice,random,cmd.recipient),name:row.name}};
 }
 if(!['gold','loot'].includes(cmd.choice))return {error:`Choose ${gold} Gold or draw one source-matched Loot card.`};
 if(cmd.choice==='loot'&&!beastEligibleLoot(g,row).length)return {error:`No eligible Loot remains. The ${gold} Gold option is available.`};
 return {beastReward:{...awardBeast(g,row,cmd.choice,random),name:row.name}};
}
function beastRewardOffers(g,hero){
 const sewer=hazardCombatRows(g).filter(row=>row.cardId===sewerStalker&&row.stage==='ready'&&hazardFollowUpHero(g,row)===hero)
  .map(row=>{
   const recipients=sewerLootRecipients(g,row),lootName=LOOT[row.reservedLoot].name;
   return {id:row.id,name:row.name,loot:recipients.length>0,recipients,lootName,lootLabel:'Assign '+lootName};
  });
 return sewer.concat(beastRows(g).filter(row=>row.stage==='ready'&&beastRewardOwner(g,row)===hero&&hasBeastRewardChoice(row.cardId))
  .map(row=>{
   const offer={id:row.id,name:row.name,gold:beastChoiceGold.get(row.cardId)};
   const unmappedMaterial=unmappedVictoryMaterials.get(row.cardId);
   if(unmappedMaterial)return {...offer,loot:false,lootLabel:`Take one ${unmappedMaterial}`};
   if(!partyLootReward(row.cardId))return {...offer,loot:beastEligibleLoot(g,row).length>0};
   const recipients=beastLootRecipients(g,row),lootType=beastLootType(row.cardId);
   return {...offer,loot:recipients.length>0,recipients,
    ...(!materialVictoryReward(row.cardId)?{lootType}:{}),
    ...(row.cardId===constructWake?{unavailableLabel:'Take one Mechanical Part'}:{}),
    lootLabel:`Draw one source-matched ${lootType}`};
  }));
}
function spiderWebs(g,hero){
 const sources=body(g,hero)?.statusDurations33628?.Rooted?.sources||[];
 return beastRows(g).filter(row=>row.cardId==='EN012'&&row.hero===hero&&sources.some(source=>source.source===row.id));
}
function clearSpiderWebs(g,hero,receipt){
 const row=spiderWebs(g,hero).find(row=>row.id===receipt),unit=body(g,hero);
 if(!row||!living(g).includes(hero)||g.phase!=='Hero Phase'||g.campaign?.downtime)return {error:'Choose webs currently Rooting your active Hero.'};
 if(S.actionError(unit))return {error:S.actionError(unit)};
 if(Number(unit.actions||0)-Number(unit.attackOnlyActions||0)<1)return {error:'Clearing Spider Webs requires 1 general Action.'};
 const remaining=unit.statusDurations33628.Rooted.sources.filter(source=>source.source!==receipt);
 if(remaining.length)unit.statusDurations33628.Rooted={...remaining[0],sources:remaining};
 else S.remove(unit,'Rooted');
 unit.actions--;
 return {cost:1,websCleared:true};
}
function preserveDragonHoard(before,next){
 const same=before&&String(before.campaign?.instanceId32537||'')===String(next.campaign?.instanceId32537||'');
 if(same&&before[dragonHoardField])next[dragonHoardField]=copy(before[dragonHoardField]);else delete next[dragonHoardField];
 if(same&&before.lootAcquired321?.LT153)(next.lootAcquired321??={}).LT153=true;
 else if(next.lootAcquired321)delete next.lootAcquired321.LT153;
}
const phoenixHeartSpent='phoenixHeartSpent33612';
const phoenixHeartReceipts={EN056:'magmaVentPhoenixHeart1061',EN076:'blackSquallPhoenixHeart1061',EN104:'fallingStarfirePhoenixHeart1061'};
function preservePhoenixHeart(before,next){
 const old=before?.campaign,current=next?.campaign;
 if(!current)return;
 const same=old&&String(old.instanceId32537||'')===String(current.instanceId32537||'');
 if(same&&old[phoenixHeartSpent]===true)current[phoenixHeartSpent]=true;
 for(const field of Object.values(phoenixHeartReceipts)){
  if(same&&old[field])current[field]=copy(old[field]);
  else delete current[field];
 }
}
const heatMiragePressureField='heatMiragePressure1070';
const coastHazards=new Set(['EN076','EN084','EN087']),sunscarHazards=new Set(['EN091','EN104']);
const regionalHazardCard=id=>coastHazards.has(id)||sunscarHazards.has(id);
const canonicalRegionalHazard=id=>['EN076','EN084','EN091','EN104'].includes(id);
const protectedHazard=id=>canonicalRegionalHazard(id)||['EN007','EN010','EN021','EN052','EN056'].includes(id);
const surveyFractureScope='surveyFractureScope1061';
const deepRoadFractureField='deepRoadFractures1061';
const deepRoadFractureLocations={Q028:['L102','L103','L104','L105'],Q029:['L103','L104'],Q030:['L104','L105']};
function regionalPressure(g,card,mode){
 const c=g.campaign,quest=c?.currentQuest,coast=coastHazards.has(card?.id),solar=sunscarHazards.has(card?.id);
 if(mode!=='rolled'||!coast&&!solar||!(coast?/^Q0(?:49|5[0-9]|60)$/:/^Q0(?:6[1-9]|7[0-2])$/).test(String(quest)))return 0;
 const track=Number((coast?c?.c5Doomtide:c?.c6Sunfall)??2);
 if(!Number.isInteger(track)||track<3||track>7)return 0;
 const scope=R.scope(g),round=Number(g.round),perRound=(coast?['Q055','Q056','Q057']:['Q067','Q068','Q069']).includes(quest);
 const key=perRound?'hazardRound:'+round:'hazardQuest',old=c.parity3360?.quest?.[quest];
 const current=g[heatMiragePressureField];
 if(current?.scope===scope&&current.key===key||old?.[key])return 0;
 const ledger=c.parity3360??={quest:{},round:{},miragePaid:{},tempest:{},encounter:{}};
 ((ledger.quest??={})[quest]??={})[key]=true;
 const trusted=solar&&Number(c.factionReputation3342?.glasswrights||0)>=3&&!c.repPerks3360?.quest?.[quest]?.glassTrustedHazard;
 if(trusted){
  const perks=c.repPerks3360??={quest:{},event:{},downtime:{}};
  ((perks.quest??={})[quest]??={}).glassTrustedHazard=true;
 }
 g[heatMiragePressureField]={scope,quest,key,trusted:trusted||current?.scope===scope&&!!current.trusted};
 return trusted?0:1;
}
function heatMiragePressure(g,card,mode){return card?.id==='EN091'?regionalPressure(g,card,mode):0}
function pressureModifier(pending){return Number(pending?.regionalPressure1070??pending?.heatMirageSunfall1070??0)}
function pressureLabel(pending){return pressureModifier(pending)?(coastHazards.has(pending?.card?.id)?' +1 Doomtide':' +1 Sunfall'):''}
function preserve(before,next,{freshAttempt=false}={}){
 const current=before?.[heatMiragePressureField],active=!freshAttempt&&current?.scope===R.scope(next);
 if(active){
  next[heatMiragePressureField]=copy(current);
  const parity=next.campaign.parity3360??={quest:{},round:{},miragePaid:{},tempest:{},encounter:{}};
  ((parity.quest??={})[current.quest]??={})[current.key]=true;
  if(current.trusted){
   const perks=next.campaign.repPerks3360??={quest:{},event:{},downtime:{}};
   ((perks.quest??={})[current.quest]??={}).glassTrustedHazard=true;
  }
 }else delete next[heatMiragePressureField];
 const fields=['encounterEffectReceipts1070','encounterHazards1070',undertowKey,beastRewardKey,hazardCombatKey,surveyFractureScope,deepRoadFractureField,valewatchCurfewField];
 for(const field of fields){if(!freshAttempt&&sameAttempt(before,next)&&before[field])next[field]=copy(before[field]);else delete next[field]}
 if(freshAttempt||!sameAttempt(before,next))return;
 const previousQuest=before.campaign?.c34Quest,nextQuest=next.campaign?.c34Quest;
 if(previousQuest?.flags?.highGroupApplied===true&&previousQuest.id===nextQuest?.id&&
    previousQuest.id>='Q025'&&previousQuest.id<='Q048')
  (nextQuest.flags??={}).highGroupApplied=true;
 for(const [tileKey,incoming] of Object.entries(next.tiles||{})){
  if(!incoming)continue;
  const tile=before.tiles?.[tileKey];
  if(tile?.id===incoming?.id&&tile?.c56Heat)incoming.c56Heat=true;
  else delete incoming.c56Heat;
 }
 for(const source of Object.values(before.encounterEffectReceipts1070||{})){
  const kind={EN076:'Gale',EN091:'Mirage',EN104:'Heat'}[source?.id];
  if(!kind)continue;
  const tile=before.tiles?.[source.tileKey],incoming=next.tiles?.[source.tileKey];
  if(!tile||!incoming||tile.id!==source.locationId||incoming.id!==tile.id)continue;
  for(const field of ['c56'+kind,...(kind==='Mirage'?[]:['enemy'+kind+'1074'])]){
   if(tile[field])incoming[field]=true;
   else delete incoming[field];
  }
  if(kind!=='Mirage'){
   if(own(tile.enemyMarkerNative1074||{},kind))(incoming.enemyMarkerNative1074??={})[kind]=tile.enemyMarkerNative1074[kind];
   else if(incoming.enemyMarkerNative1074)delete incoming.enemyMarkerNative1074[kind];
  }
 }
 for(const h of next.partyHeroes||[]){const a=body(before,h),b=body(next,h);if(!b)continue;if(a?.encounterNextActionPenalty1070!==undefined)b.encounterNextActionPenalty1070=a.encounterNextActionPenalty1070;else delete b.encounterNextActionPenalty1070}
}
function hazardRows(g){return Object.values(g.encounterHazards1070||{}).filter(row=>row.scope===R.scope(g))}
function hazardsAt(g,tileKey){return hazardRows(g).flatMap(row=>row.tokens.filter(t=>t.tileKey===tileKey).map(t=>({...t,receipt:row.receipt,source:row.source})))}
function addHazard(g,receipt,source,kind,keys,actor){g.encounterHazards1070??={};const row={scope:R.scope(g),receipt,source,actor,tokens:keys.map((tileKey,i)=>({id:receipt+':'+i,tileKey,kind})),cleared:false};g.encounterHazards1070[receipt]=row;return row}
function placeFractures(g,receipt,source,keys,actor,log){
 const c=g.campaign,scope=R.scope(g);
 if(keys.length&&c?.activeEvent==='WE010'&&(c.c3SurveyNetworkRestored===true||c.c34EventReward_WE009===true)&&g[surveyFractureScope]!==scope){
  keys=keys.slice(1);
  g[surveyFractureScope]=scope;
  log('Survey Network Restored ignores the first Fracture of this Quest.');
 }
 if(keys.length)addHazard(g,receipt,source,'fracture',keys,actor);
}
function deepRoadFracturePending(g){
 const row=g?.[deepRoadFractureField];
 return row?.scope===R.scope(g)&&g.campaign?.activeEvent==='WE010'&&!g.campaign.downtime&&row.remaining>0;
}
function deepRoadFractureSite(g,tile){
 return deepRoadFracturePending(g)&&deepRoadFractureLocations[g.campaign.currentQuest]?.includes(tile?.id)&&
  !g[deepRoadFractureField].locations.includes(tile.id);
}
function revealDeepRoadFracture(g,tileKey){
 const tile=g.tiles?.[tileKey];
 if(!deepRoadFractureSite(g,tile)||tile.revealed===false||tile.unrevealed||tile.faceDown)return false;
 const row=g[deepRoadFractureField],log=line=>(g.adventureLog??=[]).unshift(line);
 row.remaining--;
 row.locations.push(tile.id);
 const receipt=R.sourceReceipt(g,'deep-road-fracture-1061',tile.id);
 placeFractures(g,receipt,'WE010',[tileKey],null,log);
 if(g.encounterHazards1070?.[receipt])log(`The Broken Deeps places a Fracture at ${tile.name}.`);
 return true;
}
function setupDeepRoadFractures(g,{authoritative=false}={}){
 const c=g?.campaign;
 if(c?.activeEvent!=='WE010'||!Object.hasOwn(deepRoadFractureLocations,c.currentQuest)||c.downtime)return;
 const scope=R.scope(g),instability=Number(c.c3Instability);
 if(authoritative){
  delete g[deepRoadFractureField];
  delete g[surveyFractureScope];
  for(const [receipt,row] of Object.entries(g.encounterHazards1070||{}))if(row?.source==='WE010')delete g.encounterHazards1070[receipt];
 }
 if(g[deepRoadFractureField]?.scope===scope)return;
 const remaining=instability>=3&&instability<=5?1:instability>=6&&instability<=7?2:0;
 g[deepRoadFractureField]={scope,remaining,locations:[]};
 revealDeepRoadFracture(g,'0,0');
}
function tax(g,from,to){if(from===to)return {cost:0,tokens:[]};const tokens=[...hazardsAt(g,from).filter(x=>['cave-in','fracture','flood-exit'].includes(x.kind)),...hazardsAt(g,to).filter(x=>['cave-in','fracture'].includes(x.kind))];return {cost:tokens.length,tokens}}
const stone=d=>d?.category==='Crafting Material'&&/obsidian|runestone/i.test(d.name);
function hazardClearRewardOptions1070(g,token){
 const row=g.encounterHazards1070?.[token?.receipt];
 if(row?.source!=='EN052'||row.tokens.length!==1)return [];
 const options=[{id:'gold',label:'Gain 20 Gold'}];
 if((g.lootDeck||[]).some(id=>stone(LOOT[id])))options.push({id:'stone',label:'Gain 1 Stone material'});
 return options;
}
function clearHazard(g,h,args={},context={}){
 const b=body(g,h),k=at(pos(g,h));if(!living(g).includes(h)||g.phase!=='Hero Phase'||g.campaign?.downtime)return {error:'Use this during your living Hero turn.'};
 if(S.actionError(b))return {error:S.actionError(b)};
 const cost=context.purification===true?0:1;
 if(cost&&Number(b.actions||0)-Number(b.attackOnlyActions||0)<cost)return {error:'Clearing a hazard requires 1 general Action.'};
 const token=hazardsAt(g,k).find(t=>t.id===args.tokenId&&
  (['cave-in','fracture','cart-fire'].includes(t.kind)||cost===0&&t.kind==='flood-exit'));
 if(!token)return {error:'Choose a current clearable hazard at your Location.'};
 const row=g.encounterHazards1070[token.receipt],final=row.tokens.length===1&&row.source==='EN052',stoneId=(g.lootDeck||[]).find(id=>stone(LOOT[id]));
 if(final&&!['gold','stone'].includes(args.reward))return {error:'Choose the printed final Fracture reward.'};
 if(final&&args.reward==='stone'&&!stoneId)return {error:'No Stone material remains; choose Gold.'};
 b.actions-=cost;row.tokens=row.tokens.filter(t=>t.id!==token.id);if(!row.tokens.length)row.cleared=true;
 let reward=null;if(final){if(args.reward==='stone'){g.lootDeck.splice(g.lootDeck.indexOf(stoneId),1);g.inventory??={};const rows=g.inventory[h]??=[],def=LOOT[stoneId],r=rows.find(x=>x.id===stoneId&&x.kind==='loot'&&x.qty<def.stack);if(r)r.qty++;else rows.push({key:'loot:'+stoneId,id:stoneId,kind:'loot',qty:1});reward={item:stoneId}}else{g.gold=Number(g.gold||0)+20;reward={gold:20}}}
 return {cost,cleared:token.kind,reward,patchChanged:true};
}
const hazardCombatKey='printedHazardCombat1070';
const scoutPatrol=()=>typeof module==='object'&&module.exports?require('./scout-patrol-1061.js'):globalThis.ascScoutPatrol1061;
const merchantRules=()=>typeof module==='object'&&module.exports?require('./merchant-terrain-rules-33627.js'):globalThis.ascMerchantTerrainRules33627;
const hazardCombatRows=g=>Object.values(g?.[hazardCombatKey]||{}).filter(row=>row.scope===R.scope(g));
const hazardCombatActive=g=>hazardCombatRows(g).some(row=>row.stage==='combat');
const hazardCombatOwns=(g,token)=>hazardCombatRows(g).some(row=>row.token===token);
const sewerLootReward=(g,id)=>hazardCombatRows(g).find(row=>row.id===id&&row.cardId===sewerStalker);
const shamanicTotem='EN018';
const wolfRiderSweep='EN023';
const wolfRiderActivationField='wolfRiderSweep1070';
function pendingWolfRiderSweep(g){
 const world=enemyRules();
 return (g?.enemyRules1074?.pending||[]).find(effect=>effect.type==='immediateActivation'&&
  effect.sourceId===wolfRiderSweep&&world.find(g,effect.targetUid)?.en?.hp>0);
}
function wolfRiderActivated(g,enemy){
 const marks=g?.enemyRules1074?.receipts?.[wolfRiderActivationField];
 return !!marks&&marks[enemyRules().uid(g,enemy)]===g.round;
}
function recordWolfRiderActivation(g,effect){
 const world=enemyRules(),store=world.state(g);
 store.pending=store.pending.filter(entry=>entry.id!==effect.id&&
  (entry.sourceId!==wolfRiderSweep||world.find(g,entry.targetUid)?.en?.hp>0));
 const pending=store.receipts[wolfRiderActivationField]||{};
 store.receipts[wolfRiderActivationField]={...Object.fromEntries(Object.entries(pending).filter(([,round])=>round===g.round)),[effect.targetUid]:g.round};
 const enemy=world.find(g,effect.targetUid,true)?.en;
 if(enemy){enemy.activatedRound=g.round;enemy.activatedRound33612=g.round;}
}
function preserveWolfRiderActivations(before,next){
 const marks=before?.enemyRules1074?.receipts?.[wolfRiderActivationField],store=next.enemyRules1074;
 if(!store||!sameAttempt(before,next))return;
 const receipts=store.receipts??={};
 if(marks)receipts[wolfRiderActivationField]=copy(marks);
 else delete receipts[wolfRiderActivationField];
}
const totemAttackReceipts='shamanicTotemAttack1070';
const forestShrineField='forestShrineInspired1070';
const forestShrineDuration='Until the end of the first Round of the next Quest.';
function preserveForestShrine(before,next){
 const pending=before?.campaign?.[forestShrineField];
 if(pending)next.campaign[forestShrineField]=copy(pending);
 else delete next.campaign[forestShrineField];
}
function setupForestShrine(before,next,replacements=[]){
 const pending=before.campaign?.[forestShrineField];
 delete next.campaign[forestShrineField];
 if(!pending)return [];
 const granted=[];
 for(const hero of living(next)){
  if(replacements.includes(hero)||!own(pending,hero))continue;
  const prior=body(before,hero);
  const sources=prior?.statusDurations33628?.Inspired?.sources||[];
  if(!S.has(prior,'Inspired')||!sources.some(entry=>entry.source===pending[hero]))continue;
  const target=body(next,hero),wasPresent=S.has(target,'Inspired');
  if(!wasPresent)(target.conditions??=[]).push('Inspired');
  S.recordTemporaryApplication(target,'Inspired',{source:pending[hero],wasPresent,round:1,duration:'Until the end of the round.'});
  granted.push(hero);
 }
 if(granted.length)(next.adventureLog??=[]).unshift('Forest Shrine: '+granted.join(', ')+' remain Inspired through the first Round.');
 return granted;
}
function shamanicTotemAttack(g){
 const marks=g?.enemyRules1074?.receipts?.[totemAttackReceipts];
 const rows=hazardCombatRows(g).filter(row=>row.cardId===shamanicTotem&&row.stage==='combat');
 const active=g?.activeEncounter320;
 if(!rows.length&&active?.id===shamanicTotem&&typeof active.token==='string'&&active.token&&
    Object.values(g.tiles||{}).some(tile=>(tile.enemies||[]).some(enemy=>enemy.encounterToken===active.token&&Number(enemy.hp)>0))){
  rows.push({id:'legacy:'+active.token});
 }
 return rows.filter(row=>marks?.[row.id]!==g.round).map(row=>row.id);
}
function markShamanicTotemAttack(g){
 const active=shamanicTotemAttack(g);
 if(active.length){
  const marks=(enemyRules().state(g).receipts??={})[totemAttackReceipts]??={};
  for(const id of active)marks[id]=g.round;
 }
 return active.length;
}
function preserveShamanicTotemAttack(before,next){
 const received=next.enemyRules1074?.receipts?.[totemAttackReceipts];
 const previous=before.enemyRules1074?.receipts?.[totemAttackReceipts];
 if(!next.enemyRules1074||!sameAttempt(before,next)||!previous&&!received)return;
 const marks={...previous};
 for(const id of shamanicTotemAttack(before))if(received?.[id]===before.round)marks[id]=before.round;
 (next.enemyRules1074.receipts??={})[totemAttackReceipts]=marks;
}
function armedArrows(g){
 return hazardCombatRows(g).filter(row=>arrowsOfDead(row.cardId)&&row.stage==='combat'&&row.severity>=5&&!row.firstMove&&
  Object.values(g.tiles).some(tile=>(tile.enemies||[]).some(enemy=>Number(enemy.hp)>0&&row.enemyIds.includes(enemy.roomEnemyId3301))));
}
function arrowsMove(g,from,to,{roadUsed=false}={}){
 if(!from||from===to||!g.tiles?.[to])return null;
 const ids=armedArrows(g).map(row=>row.id);
 if(!ids.length)return null;
 const departure=g.tiles[from],road=!roadUsed&&departure?.id==='L052'&&departure.royalHighwayRound1063!==g.round;
 return {ids,cost:ids.length-Number(road),road};
}
function arrowsMoveState(g){
 return Object.fromEntries(hazardCombatRows(g).filter(row=>arrowsOfDead(row.cardId)).map(row=>[row.id,row.firstMove??null]));
}
function applyArrowsMoveState(g,moves){
 for(const row of hazardCombatRows(g))if(arrowsOfDead(row.cardId)&&own(moves,row.id)){
  if(moves[row.id])row.firstMove=copy(moves[row.id]);else delete row.firstMove;
 }
}
function settleArrowsMove(g,hero,from,to,quote){
 if(!quote?.ids?.length||from===to||at(pos(g,hero))!==to)return false;
 return recordArrowsMove(g,hero,from,quote,g.round);
}
function recordArrowsMove(g,hero,from,quote,round){
 if(!g.tiles?.[from]||!quote?.ids?.length||![g.round,g.round-1].includes(round))return false;
 for(const row of hazardCombatRows(g)){
  if(!row.firstMove&&quote.ids.includes(row.id))row.firstMove={hero,round};
 }
 if(quote.road&&round===g.round)g.tiles[from].royalHighwayRound1063=round;
 return true;
}
const arrowsReactions={
 'H002-007':{hero:'Lyra',id:'H002-007',name:'Evasive Maneuver',stay:{id:'armor',label:'Gain +2 Armor against this Attack (1 Action)'}},
 'H002-008':{hero:'Lyra',id:'H002-008',name:'Smoke Bomb',stay:{id:'stay',label:'Use Smoke Bomb without moving (1 Action)'}},
 'H002-011':{hero:'Lyra',id:'H002-011',name:'Acrobatic Escape',stay:{id:'stealth',label:'Gain Stealth (1 Action)'}},
 'H002-021':{hero:'Lyra',id:'H002-021',name:'Vanish Without a Trace',cost:2,vanish:true},
 'H015-014':{hero:'Lucien',id:'H015-014',name:'Sidestep'},
};
const firstVisitRules=()=>typeof module==='object'&&module.exports?require('./first-visit-rules-v1061.js'):globalThis.ascFirstVisit1061;
const hiddenTrailRules=()=>typeof module==='object'&&module.exports?require('./hotfix-rules-v1067.js'):globalThis.ascHotfix1067;
function lyraTrailFirstVisit(g,key){
 const t=g.tiles?.[key],F=firstVisitRules(),trail=hiddenTrailRules();
 // Woodland Clearing has no mandatory entry effect or follow-up reward. Its named feature waits until clear.
 if(t?.id!=='L003'||t.visited||t.enc!==true||t.revealed===false||t.unrevealed||t.faceDown||
    g.campaign?.activeEvent==='WE004'||!trail?.hiddenTrailPending(g)||!F?.clear(t))return null;
 const [x,y]=key.split(',').map(Number);
 const trial={...g,lyra:{...g.lyra,x,y},firstVisit1061:g.firstVisit1061?copy(g.firstVisit1061):null};
 return F.entry(trial,key,'Lyra',{roomEntry:true})?{scope:F.scope(g),entry:F.rows(trial)[t.id]}:null;
}
function settleLyraTrailFirstVisit(g,proof,{log}={}){
 const F=firstVisitRules(),trail=hiddenTrailRules(),entry=proof?.entry,t=g.tiles?.[entry?.key];
 if(!entry||proof.scope!==F.scope(g)||entry.id!=='L003'||t?.id!==entry.id||F.rows(g)[entry.id]||
    !trail.consumeHiddenTrail(g,'First Visit'))return false;
 if(g.firstVisit1061?.scope!==proof.scope)g.firstVisit1061={scope:proof.scope,entries:{}};
 (g.firstVisit1061.entries??={})[entry.id]=copy(entry);
 t.visited=true;
 delete g.forceNextEncounterSeverity320;
 log?.(`FIRST VISIT: ${t.name} (Lyra).`);
 log?.('Hidden Trail: Travel Encounter skipped.');
 return true;
}
function arrowsReactionChoices(g,hero,cardUid,spent=0,{includeUnvisited=false,soloVanish=false}={}){
 const unit=body(g,hero),hand=hero==='Lyra'?g.lyraHand:unit?.hand;
 const card=hand?.find(row=>row.uid===cardUid&&row.speed==='Reaction'),rule=arrowsReactions[card?.id],cost=rule?.cost??1;
 const smoke=card?.id==='H002-008',lyraChoice=rule?.hero==='Lyra',vanish=rule?.vanish===true;
 if(!rule||rule.hero!==hero||card.cost!==cost||!living(g).includes(hero)||S.actionError(unit,{duringTurn:false})||
    Number(unit.actions||0)-Number(unit.attackOnlyActions||0)-spent<cost||
    vanish&&(!soloVanish||!card.uid||hand.filter(row=>row.uid===card.uid).length!==1||unit.vanishUntargetable))return [];
 const W=enemyRules(),from=at(pos(g,hero));
 // Lyra gains Stealth before following the corresponding card’s Move instruction.
 const movementGame=smoke||vanish?{...g,lyra:{...g.lyra,stealth:true}}:g;
 const options=rule.stay?[{...rule.stay,cost}]:[];
 const movement=vanish?{ordinaryMove:true,caveInMove:true}:lyraChoice?{freeAbilityMove:true}:{};
 for(const move of H.perfectFinaleMoves(movementGame,hero,cost+spent,movement)){
  if(!W.openRevealedConnection(g,from,move.key))continue;
  if(vanish){
   const locations=typeof module==='object'&&module.exports?require('./location-quest-rules-33627.js'):globalThis.ascLocationQuestRules33627;
   if(locations?.q027RelayConnectionBlocked(g,from,move.key))continue;
  }
  const firstVisit=lyraChoice&&!includeUnvisited&&!move.t.visited?lyraTrailFirstVisit(g,move.key):null;
  if(!move.t.visited&&!includeUnvisited&&!firstVisit)continue;
  const total=cost+move.cost;
  options.push({id:'move:'+move.key,label:`Move to ${move.t.name} (${total} Action${total===1?'':'s'})`,from,to:move.key,cost:total,
   arrows:move.arrows||null,sureFooting:move.sureFooting,hazards:move.hazards,
   ...(lyraChoice?{moveActions:move.moveActions}:{}),...(firstVisit?{firstVisit}:{}),
   ...(move.caveInDeparture?{caveInDeparture:move.caveInDeparture}:{}),
   ...(vanish&&H.cardMoveFogChoice1061(g,hero,move.t)?{fogChoice:true}:{})});
 }
 return options;
}
function applyArrowsReaction(g,hero,cardUid,option,{log,includeUnvisited=false,hit,soloVanish=false,fogChoice}={}){
 const unit=body(g,hero),selected=arrowsReactionChoices(g,hero,cardUid,0,{includeUnvisited,soloVanish}).find(move=>move.id===option.id);
 if(!selected||selected.cost!==option.cost||selected.from!==option.from||selected.to!==option.to||
    JSON.stringify(selected.arrows)!==JSON.stringify(option.arrows)||
    JSON.stringify(selected.firstVisit)!==JSON.stringify(option.firstVisit)||
    JSON.stringify(selected.caveInDeparture)!==JSON.stringify(option.caveInDeparture)||
    selected.fogChoice!==option.fogChoice||selected.fogChoice&&!['Hidden','Armor'].includes(fogChoice))return null;
 const beforeActions=Number(unit.actions),hand=hero==='Lyra'?g.lyraHand:unit.hand;
 const escape=hand.find(card=>card.uid===cardUid)?.id==='H002-011';
 if(escape&&(!Number.isSafeInteger(hit?.before)||!Number.isSafeInteger(hit.after)||hit.before<=hit.after||
    hit.after<1||hit.after!==unit.hp))return null;
 const discard=hero==='Lyra'?(g.lyraDiscard??=[]):(unit.discard??=[]);
 unit.actions-=selected.cost;
 const [card]=hand.splice(hand.findIndex(card=>card.uid===cardUid),1);
 discard.push(card);
 const rule=arrowsReactions[card.id];
 if(card.id==='H002-008'){
  unit.stealth=true;
  log?.('Smoke Bomb: Lyra gains Stealth and the attacking Enemy suffers −2 Attack for this Attack.');
 }
 if(rule.vanish){
  unit.stealth=true;
  unit.vanishUntargetable=true;
 }
 if(escape){
  unit.hp=hit.after+1;
  if(selected.id==='stealth')unit.stealth=true;
  log?.(`Acrobatic Escape: reduces the damage by 1${selected.id==='stealth'?' and gains Stealth':''}.`);
 }
 if(selected.to){
  const W=enemyRules(),terrain=typeof module==='object'&&module.exports?require('./merchant-terrain-rules-33627.js'):globalThis.ascMerchantTerrainRules33627;
  if(selected.sureFooting)terrain.terrainFree(g,hero,g.tiles[selected.from],true);
  if(selected.moveActions)S.recordMoveActions(g,hero,selected.moveActions);
  const [x,y]=selected.to.split(',').map(Number);Object.assign(pos(g,hero),{x,y});unit.difficultPrepared=false;
  settleMoveTax(g,selected.hazards);
  W.heroMoved(g,hero,selected.from,{arrowsMove:selected.arrows,caveInDeparture:selected.caveInDeparture,log});
  H.entryPassives(g,[hero],selected.to,selected.fogChoice?{entryChoices:{[hero]:{fog:fogChoice}}}:{}, {actor:hero,log},hero);
  if(selected.firstVisit&&!settleLyraTrailFirstVisit(g,selected.firstVisit,{log}))return null;
  log?.(`${rule.name}: ${hero} moves to ${g.tiles[selected.to].name} for ${selected.cost} Actions.`);
 }else if(selected.id==='armor')log?.('Evasive Maneuver: Lyra gains +2 Armor against this Attack.');
 return {beforeActions,afterActions:Number(unit.actions),to:selected.to||null,...(selected.firstVisit?{firstVisit:selected.firstVisit}:{}),...(escape?{reduced:1,beforeHealth:hit.before,afterHealth:hit.after+1}:{})};
}
const heldEvasive=(g,uid)=>g.lyraHand?.some(card=>card.uid===uid&&card.id==='H002-007');
const arrowsEvasiveChoices=(g,cardUid,spent)=>heldEvasive(g,cardUid)?arrowsReactionChoices(g,'Lyra',cardUid,spent):[];
const applyArrowsEvasive=(g,cardUid,option,context)=>heldEvasive(g,cardUid)?applyArrowsReaction(g,'Lyra',cardUid,option,context):null;


function blocksSearchReward(g,serial){
 const receipt=R.sourceReceipt(g,'encounter-effect-1070',String(serial));
 const beast=g[beastRewardKey]?.[receipt],hazard=g[hazardCombatKey]?.[receipt];
 return !!(beast&&beast.stage!=='resolved'||hazard&&hazard.stage!=='resolved'||String(undertow(g)?.serial)===String(serial)||scoutPatrol()?.blocksSearchReward(g,serial));
}
const hazardFollowUp=g=>hazardCombatRows(g).find(row=>row.stage==='followup');
const hazardBlocksFirstVisit=(g,record)=>scoutPatrol()?.blocksSearchReward(g,record.followUpSerial||record.encounterSerial)||
 !!merchantRules()?.guardedMerchant(g,record.followUpSerial||record.encounterSerial)||
 hazardCombatRows(g).some(row=>row.cardId!==quietCrownCell&&row.cardId!==saboteursCache&&row.serial===record.encounterSerial&&
 row.firstVisitTileKey===record.tileKey&&['combat','followup'].includes(row.stage));
function hazardFollowUpHero(g,row){const available=living(g);return available.includes(row?.hero)?row.hero:available[0]}
function completeHazardFollowUp(g,id){
 const row=hazardFollowUp(g);if(!row||row.id!==id)return false;
 row.stage='resolved';
 (g.encDiscard??=[]).push(row.card);
 delete row.card;
 return true;
}
function cacheEquipmentLocations(g,id){
 const copies=[];
 for(const rows of Object.values(g.inventory||{}))rows.forEach((item,index)=>{
  if(item?.kind==='equipment'&&item.id===id)copies.push({quantity:Number(item.qty),discard:()=>rows.splice(index,1)});
 });
 for(const [hero,slots] of Object.entries(g.equipped||{})){
  for(const [slot,value] of Object.entries(slots||{})){
   (Array.isArray(value)?value:[value]).forEach((equipped,index)=>{
    if(equipped!==id)return;
    copies.push({quantity:1,discard:()=>{
     const instances=typeof module==='object'&&module.exports?require('./equipment-instances-1061.js'):globalThis.ascEquipmentInstances1061;
     instances?.removeEquipped(g,hero,slot,index);
     if(Array.isArray(value))value.splice(index,1);
     else delete slots[slot];
    }});
   });
  }
 }
 const stash=g.campaign?.partyStash1061?.items;
 stash?.forEach(({item},index)=>{
  if(item?.kind==='equipment'&&item.id===id)copies.push({quantity:Number(item.qty),discard:()=>stash.splice(index,1)});
 });
 for(const pile of Object.values(g.equipmentDecks||{}))pile.forEach((stock,index)=>{
  if(stock===id)copies.push({quantity:1,discard:()=>pile.splice(index,1)});
 });
 return copies;
}
const cacheEquipmentOwed=g=>hazardCombatRows(g).filter(row=>row.cardId===saboteursCache&&row.stage==='combat'&&
 row.enemyIds.length===2&&!row.defeatedIds.length&&row.equipmentReward&&!row.equipmentReward.disposed);
const cacheEquipmentFinite=(g,id)=>cacheEquipmentOwed(g).some(row=>row.equipmentReward.itemId===id);
function cacheEquipmentDisposals(g,after=g){
 return cacheEquipmentOwed(g).filter(row=>!cacheEquipmentLocations(after,row.equipmentReward.itemId).length);
}
function recordCacheEquipmentDisposals(g){
 for(const row of cacheEquipmentDisposals(g))row.equipmentReward.disposed=true;
}
function discardCacheEquipment(g,id){
 const copies=cacheEquipmentLocations(g,id);
 if(copies.length!==1||copies[0].quantity!==1)return false;
 copies[0].discard();
 return true;
}
function settleCacheTeardown(before,next){
 if(!before?.campaign||!next?.campaign||before.campaign.instanceId32537!==next.campaign.instanceId32537)return [];
 const enemies=g=>Object.values(g.tiles||{}).flatMap(tile=>tile.enemies||[]);
 const oldEnemies=new Set(enemies(before).filter(enemy=>Number(enemy.hp)>0).map(enemy=>enemy.roomEnemyId3301));
 const newEnemies=new Set(enemies(next).map(enemy=>enemy.roomEnemyId3301));
 const discarded=[];
 for(const row of hazardCombatRows(before)){
  if(row.cardId!==saboteursCache||row.stage!=='combat'||row.enemyIds.some(id=>newEnemies.has(id)))continue;
  if(next[hazardCombatKey]?.[row.id])delete next[hazardCombatKey][row.id];
  if(next.activeEncounter320?.token===row.token)next.activeEncounter320=null;
  if(!row.equipmentReward||row.equipmentReward.disposed||row.enemyIds.length!==2||row.defeatedIds.length||
     !row.enemyIds.every(id=>oldEnemies.has(id)))continue;
  const {itemId,name}=row.equipmentReward;
  if(discardCacheEquipment(next,itemId)){
   discarded.push(itemId);
   (next.adventureLog??=[]).unshift(`Saboteur's Cache: discard ${name}; both Elite Goblins left play without defeat.`);
  }
 }
 return discarded;
}
function sewerLootRecipients(g,row){
 const item=row.reservedLoot,def=LOOT[item];
 return def?living(g).filter(hero=>firstVisitRules().cacheLootFits(g,hero,item,def.stack)):[];
}
function assignSewerLoot(g,row,hero){
 const id=row.reservedLoot,inventory=((g.inventory??={})[hero]??=[]);
 const held=inventory.find(item=>item.kind==='loot'&&item.id===id&&!item.instanceId);
 if(held)held.qty=Number(held.qty||0)+1;
 else inventory.push({key:'loot:'+id,kind:'loot',id,qty:1});
 delete row.reservedLoot;
 row.stage='resolved';row.reward={hero,itemId:id,defeated:true};
 (g.encDiscard??=[]).push(row.card);delete row.card;
 (g.adventureLog??=[]).unshift(`Sewer Stalker: ${hero} receives ${LOOT[id].name}.`);
 return {id:row.id,hero,cardId:row.cardId,name:row.name,gold:0,choice:'loot',lootIds:[id],recipient:hero};
}
function sewerStalkerPoison(g,row,completedRound,random){
 if(row.severity<7||completedRound!==row.round||row.poisonCheck)return;
 const sites=new Set(Object.entries(g.tiles||{}).filter(([,tile])=>(tile.enemies||[]).some(enemy=>
  Number(enemy.hp)>0&&row.enemyIds.includes(enemy.roomEnemyId3301)&&enemyRules().enemyId(enemy)==='E039')).map(([key])=>key));
 const log=line=>(g.adventureLog??=[]).unshift('Sewer Stalker: '+line);
 const poisoned=[];
 for(const hero of living(g).filter(hero=>sites.has(at(pos(g,hero))))){
  const unit=body(g,hero),wasPresent=S.has(unit,'Poisoned');
  if(S.offBoard(unit)||!S.application(unit,'Poisoned',{game:g,hero,random,log}).allowed)continue;
  if(!wasPresent)H.grant(g,hero,'Poisoned',{random,log});
  if(!S.has(unit,'Poisoned'))continue;
  S.recordTemporaryApplication(unit,'Poisoned',{source:row.id,wasPresent,round:completedRound,duration:'Until removed.'});
  poisoned.push(hero);
  log(hero+' gains Poisoned after the first Enemy Phase.');
 }
 row.poisonCheck={round:completedRound,poisoned};
}
function settleHazardCombat(g,{completedRound,random=Math.random,drawLoot}={}){
 const live=new Set(Object.values(g.tiles||{}).flatMap(tile=>(tile.enemies||[]).filter(en=>Number(en.hp)>0).map(en=>en.roomEnemyId3301)));
 const results=[];
 for(const row of hazardCombatRows(g)){
  if(row.stage!=='combat')continue;
  if(row.cardId===sewerStalker)sewerStalkerPoison(g,row,completedRound,random);
  if(row.enemyIds.some(id=>live.has(id))){
   if(row.cardId==='EN021'&&completedRound===row.round)row.late=true;
   continue;
  }
  const award={id:row.id,hero:row.hero,cardId:row.cardId,gold:0,name:row.name};
  if(row.cardId==='EN007'){
   const hazard=g.encounterHazards1070?.[row.id],remaining=hazard?.tokens.length||0;
   const all=living(g),log=line=>(g.adventureLog??=[]).unshift('Burning Cart: '+line);
   if(remaining){
    const targets=all.map(h=>[h,all.some(other=>other!==h&&at(pos(g,other))===at(pos(g,h)))]);
    for(const [h,hasLivingAlly] of targets)dealEncounterDamage(g,h,remaining,{encounter:row.token,log,hasLivingAlly});
   }else if(hazard?.cleared){
    const stock=typeof module==='object'&&module.exports?require('./masterworks-downtime-rules-1061.js'):globalThis.ascMasterworksDowntime1061;
    const eligible=beastEligibleLoot(g,row);
    const picked=eligible[Math.floor(random()*eligible.length)];
    if(picked){
     g.lootDeck=stock.takeLootCopies(stock.lootStock(g),picked,1);
     const inventory=((g.inventory??={})[row.hero]??=[]),item=inventory.find(item=>item.kind==='loot'&&item.id===picked&&!item.instanceId&&item.qty<LOOT[picked].stack);
     if(item)item.qty++;else inventory.push({kind:'loot',id:picked,key:'loot:'+picked,qty:1});
     award.itemId=picked;
     log(row.hero+' draws '+LOOT[picked].name+'.');
    }
   }
   award.gold=25;g.gold=Number(g.gold||0)+25;
   log('The party gains 25 Gold.');
   if(hazard){hazard.tokens=[];hazard.closed=true;}
  }
  if(row.cardId===wolfRiderSweep){
   award.gold=30;g.gold=Number(g.gold||0)+award.gold;
   (g.adventureLog??=[]).unshift('Wolf Rider Sweep: the party gains 30 Gold.');
  }
  if([arrowsFromTrees,crossbowsAbove].includes(row.cardId)){
   award.gold=20;g.gold=Number(g.gold||0)+award.gold;
   const name=row.cardId===arrowsFromTrees?'Arrows from the Trees':'Crossbows Above';
   (g.adventureLog??=[]).unshift(name+': the party gains 20 Gold.');
  }
  if(row.cardId===quietCrownCell){
   award.gold=25;g.gold=Number(g.gold||0)+award.gold;
   const evidence=Extra.quietCrownVictory(g,row.serial);
   (g.adventureLog??=[]).unshift('Quiet Crown Cell: the party gains 25 Gold.'+
    (evidence.granted?' The party also gains '+evidence.granted+' Evidence.':''));
  }
  if(row.cardId===shamanicTotem){
   award.gold=25;
   award.cleansed=(g.partyHeroes||[]).filter(hero=>enemyRules().removeHeroStatus(g,hero,'Weakened').removed);
   g.gold=Number(g.gold||0)+award.gold;
   (g.adventureLog??=[]).unshift('Shamanic Totem: the party gains 25 Gold and removes Weakened from all Heroes.');
  }
  if(row.cardId===sewerStalker){
   const defeated=row.enemyIds.every(id=>row.defeatedIds.includes(id));
   const draw=defeated&&firstVisitRules().partyLootDraw(g,g.tiles[row.tileKey],living(g),random);
   if(draw){
    const stock=firstKingCrownStock();
    g.lootDeck=stock.takeLootCopies(stock.lootStock(g),draw.id,1);
    row.reservedLoot=draw.id;
    if(g.activeEncounter320?.token===row.token)g.activeEncounter320=null;
    if(draw.heroes.length===1)results.push(assignSewerLoot(g,row,draw.heroes[0]));
    else{
     row.stage='ready';
     results.push(award);
    }
    continue;
   }
   row.reward={hero:null,itemId:null,defeated};
  }
  if(arrowsOfDead(row.cardId)){
   const hero=hazardFollowUpHero(g,row);
   if(hero){
    award.hero=hero;
    const itemId=drawLoot?.(g,hero,g.tiles[row.tileKey]);
    if(itemId)award.itemId=itemId;
   }
   row.reward={hero:hero??null,itemId:award.itemId??null};
  }
  row.stage=row.cardId==='EN021'&&row.late?'followup':'resolved';
  if(row.card&&row.stage==='resolved'){
   (g.encDiscard??=[]).push(row.card);
   delete row.card;
  }
  if(g.activeEncounter320?.token===row.token)g.activeEncounter320=null;
  results.push(award);
 }
 return results;
}
function settleMoveTax(g,tokens){
 for(const token of tokens.filter(t=>t.kind==='flood-exit')){const row=g.encounterHazards1070[token.receipt];row.tokens=row.tokens.filter(t=>t.id!==token.id);if(!row.tokens.length)row.cleared=true}
}
function moveHazard(g,h,args={},context={}){
 const b=body(g,h),from=at(pos(g,h)),to=args.tileKey,origin=g.tiles?.[from],destination=g.tiles?.[to],costInfo=tax(g,from,to);
 const arrows=arrowsMove(g,from,to);
 if(!living(g).includes(h)||g.phase!=='Hero Phase'||g.campaign?.downtime||!destination||
    !context.q027RelayBypass&&(!H.neighbors(g,h).some(q=>q.key===to)||!costInfo.cost))
  return {error:'Choose a connected revealed Location with a current Encounter movement surcharge.'};
 const err=H.moveError(g,h);if(err)return {error:err};if(Extra.pending(g)||Extra.moveBlocked(g,h))return {error:'Resolve the existing hazard before moving.'};
 const FV=typeof module==='object'&&module.exports?require('./first-visit-rules-v1061.js'):globalThis.ascFirstVisit1061;
 if(origin.id==='L029'&&FV?.gateNeeded?.(origin))return {error:'Clear Blocked Passage before leaving.'};
 const M=typeof module==='object'&&module.exports?require('./merchant-terrain-rules-33627.js'):globalThis.ascMerchantTerrainRules33627;
 const difficult=(origin.traits||[]).includes('Difficult Terrain')||origin.id==='L038',general=Number(b.actions||0)-Number(b.attackOnlyActions||0);
 let extra=0;
 if(origin.c56Flood)extra++;if(destination.c56Flood)extra++;if(origin.c56Gale&&!origin.enemyGale1074)extra++;if(origin.c56Crushed)extra++;if(destination.c56Crushed)extra++;
 if(destination.c56Mirage){const stamp=g.round+':'+h+':'+to;if(!g.campaign?.parity3360?.miragePaid?.[stamp])extra++}
 const cost=1+costInfo.cost+extra+(arrows?.cost||0);
 const needsPreparation=difficult&&!b.difficultPrepared&&!M.terrainFree(g,h,origin,false);
 const heavyError=S.heavyMoveError(g,h,1+Number(needsPreparation));
 if(heavyError)return {error:heavyError};
 if(needsPreparation){
  if(general<1+cost)return {error:'Not enough Actions for terrain preparation and the Encounter movement surcharge.'};
  b.actions--;b.difficultPrepared=true;S.recordMoveActions(g,h);return {prepared:true,cost:1,patchChanged:true};
 }
 if(general<cost)return {error:'Move requires '+cost+' general Actions including the Encounter hazard.'};
 if(difficult&&!b.difficultPrepared)M.terrainFree(g,h,origin,true);b.actions-=cost;S.recordMoveActions(g,h);const [x,y]=to.split(',').map(Number);Object.assign(pos(g,h),{x,y});b.difficultPrepared=false;
 if(destination.c56Mirage){g.campaign.parity3360??={};(g.campaign.parity3360.miragePaid??={})[g.round+':'+h+':'+to]=true}
 settleMoveTax(g,costInfo.tokens);
 settleArrowsMove(g,h,from,to,arrows);
 H.entryPassives(g,[h],to,args,context,h);const entryReceipt=H.makeEntryReceipt(g,h,to,context);
 return {cost,from,to,moved:[h],entryReceipt,patchChanged:true,...(arrows?{arrowsMovePaid1070:true}:{})};
}
const enemyRules=()=>typeof module==='object'&&module.exports?require('./enemy-world-v1074.js'):globalThis.ascEnemyWorld1074;
const galeSite=t=>[t.terrain,t.keywords].flat().flatMap(value=>String(value||'').split(/[;,]/))
 .some(value=>/^(Coast|Sea|Storm)$/i.test(value.trim()));
const wardenPatrolPrivateKey='wardenPatrolPrivate1061';
const crownWhispersPrivateKey='crownWhispersPrivate1061';
function omenDiscardAlternative(p){
 const id=p?.card?.id,n=band(p||{});
 if(n===1&&id==='EN050')return 'Suffer 1 damage';
 if(n===1&&(id==='EN060'||id==='EN075'))return 'No effect';
 if(n!==2)return null;
 if(id==='EN060'||id==='EN101')return 'Suffer 1 damage';
 return ['EN075','EN090','EN105'].includes(id)?'Lose Inspired':null;
}
function omenDiscardKey(p,hero){return (p?.card?.id==='EN101'?'memory-':'omen-')+hero}
const floodedPassagePrivateKey='floodedPassagePrivate1061';
const healingSpringPrivateKey='healingSpringPrivate1061';
const healingSpringOptions=(g,hero)=>S.has(body(g,hero),'Poisoned')?
 [opt('yes','Remove Poisoned'),opt('no','Keep Poisoned')]:[];
function floodedPassageItems(g,hero){
 return (g.inventory?.[hero]||[]).flatMap((item,index)=>{
  const def=LOOT[item.id],qty=Number(item.qty);
  if(item.kind!=='loot'||!def||def.quest||!(def.consumable||def.crafting)||!Number.isSafeInteger(qty)||qty<1)return [];
  const value=item.instanceId?`instance:${item.id}:${item.instanceId}`:`item:${item.id}`;
  return [{index,value,label:`Discard ${def.name}`}];
 });
}
function floodedPassageOptions(g,hero){
 const items=floodedPassageItems(g,hero);
 return [...new Map(items.map(({value,label})=>[value,opt(value,label)])).values(),opt('damage','Suffer 1 damage')];
}
const undertowKey='undertow1070';
function undertow(g){const row=g?.[undertowKey];return row?.scope===R.scope(g)&&row.round===g.round?row:null}
function undertowWaiting(g,row){
 const entry=row.entry,tile=g.tiles?.[entry?.tileKey];
 const firstVisit=typeof module==='object'&&module.exports?require('./first-visit-rules-v1061.js'):globalThis.ascFirstVisit1061;
 return !!entry&&(
  g.healingEntries33627?.[entry.hero]?.tileKey===entry.tileKey||
  firstVisit?.arrivalPending?.(g,entry.hero,entry.tileKey)||firstVisit?.blocking(g,entry.hero)||
  g.explorationAuthority3305?.pendingByHero?.[entry.hero]?.kind==='encounter'||
  H.alive(g,entry.hero)&&!!tile&&!tile.visited&&!tile.enemies?.some(enemy=>enemy.hp>0)
 );
}
function chooseOption(choices,key,label,options){
 if(!options.length)return null;
 if(options.length===1)return options[0].value;
 if(!own(choices,key))throw {choice:{key,label,options}};
 const value=choices[key];
 if(typeof value!=='string'||!options.some(x=>x.value===value))throw {error:'Invalid or stale choice: '+label};
 return value;
}
const ropeCopy=(g,h)=>(g.inventory?.[h]||[]).find(item=>item.kind==='loot'&&item.id==='LT025'&&Number(item.qty)>0);
function phoenixHeartEncounter(p){
 const id=p?.card?.id;
 return id==='EN056'||id==='EN076'&&band(p)===1||id==='EN104'&&band(p)===0;
}
function phoenixHeartDamagePlan(g,p){
 const actor=p.hero||p.roomHero3300||p.origin?.hero||g.activeHero;
 const origin=at(p.origin||pos(g,actor)),severity=band(p),magmaVent=p.card.id==='EN056';
 const activeHeroOnly=!magmaVent||severity===0;
 const serial=Number(p.encounterSerial33621||Number(g.mechanics33621?.encounterSerial||0)+1);
 const encounter=/\bHazard\b/i.test(String(p.card.type||''))?
  'ENC1070-'+R.sourceReceipt(g,'encounter-effect-1070',String(serial)):null;
 const targets=living(g).filter(h=>!S.offBoard(body(g,h))&&at(pos(g,h))===origin&&(!activeHeroOnly||h===actor));
 return {actor,origin,activeHeroOnly,targets,amount:magmaVent&&severity===3?2:1,context:{encounter,unavoidable:magmaVent&&severity===2,...(magmaVent?{damageType:'Heat'}:{})}};
}
function encounterPhoenixHeart(g,p,{origin,activeHeroOnly,targets,amount,context}){
 if(context.unavoidable||p.truePaths33621?.chosen===null||g.campaign?.[phoenixHeartSpent]||g.phase!=='Hero Phase')return null;
 const tile=g.tiles?.[origin];
 if(!tile||tile.revealed===false||tile.unrevealed||tile.faceDown)return null;
 const held=(g.partyHeroes||[]).flatMap(hero=>(g.inventory?.[hero]||[])
  .filter(row=>row.kind==='loot'&&row.id==='LT157'&&Number(row.qty)>0).map(row=>({hero,qty:Number(row.qty)})));
 if(held.length!==1||held[0].qty!==1)return null;
 const trial=copy(g),affected=[];
 for(const hero of targets){
  dealEncounterDamage(trial,hero,amount,{...context,log:()=>{}});
  if(body(trial,hero).hp===0)affected.push(hero);
 }
 if(!affected.length)return null;
 const targetsByChoice=Object.fromEntries(affected.map(hero=>[activeHeroOnly?'use-phoenix-heart':'use-phoenix-heart:'+hero,hero]));
 const options=Object.entries(targetsByChoice).map(([choice,hero])=>opt(choice,activeHeroOnly?'Use Phoenix Heart':'Use Phoenix Heart for '+hero));
 options.push(opt('decline-phoenix-heart','Keep Phoenix Heart'));
 return {holder:held[0].hero,options,targetsByChoice};
}
function resolvePhoenixHeartDamage(g,p,{choose,log,room,serial}){
 const plan=phoenixHeartDamagePlan(g,p),offer=encounterPhoenixHeart(g,p,plan);
 let phoenixHeart;
 if(offer){
  const {holder,options,targetsByChoice}=offer;
  const label='Phoenix Heart — '+holder+' may prevent '+(plan.activeHeroOnly?plan.actor+'’s':'one Hero’s')+' Defeat and restore full Health';
  const answer=room?p.hazardChoices1070?.[holder]:choose('phoenix-heart',label,options);
  if(!options.some(option=>option.value===answer))throw {error:'Wait for '+holder+'’s Phoenix Heart choice.'};
  const target=targetsByChoice[answer];
  if(target)phoenixHeart={receipt:phoenixHeartReceipts[p.card.id],owner:holder,target,cardId:'LT157',encounterSerial:serial,quest:g.campaign?.currentQuest};
 }
 return plan.targets.map(hero=>{
  const before=Number(body(g,hero).hp);
  dealEncounterDamage(g,hero,plan.amount,{...plan.context,log,phoenixHeart:phoenixHeart?.target===hero?phoenixHeart:null});
  return {hero,before,after:Number(body(g,hero).hp)};
 });
}
const cloakRules1061=()=>typeof module==='object'&&module.exports?
 require('./cloak-vanish-1061.js'):globalThis.ascCloakVanish1061;
const magmaVanishField='magmaVanishChoices1061';
function magmaVanish1061(g,p,losses,{room,choose,log,random}){
 const cloak=cloakRules1061(),plan=phoenixHeartDamagePlan(g,p),moves=[];
 if(!cloak)return {moves};
 for(const {hero,before,after} of losses){
  const offered=cloak.begin(g,hero,{encounterToken:plan.context.encounter},before,after);
  if(!offered)continue;
  const options=cloak.options(g,offered),readable=options.map(option=>opt(option.id,'Vanish · '+option.label));
  let picked;
  if(room){
   const reply=p[magmaVanishField]?.[hero];
   const witness={copy:offered.copy,enc:offered.enc,key:offered.key,after:offered.after};
   const current=reply&&Object.entries(witness).every(([key,value])=>reply[key]===value);
   picked=options.length===1?options[0].id:current&&options.find(option=>option.id===reply.choice)?.id;
   if(!picked)return {waiting:{hero,options:readable,witness}};
  }else picked=choose('magma-vanish-'+hero,cloak.label+': '+hero+' gains Hidden. Choose a connected Location or stay here.',readable);
  const choice=options.find(option=>option.id===picked);
  log(cloak.label+': '+hero+' gains Hidden.');
  if(!choice.tileKey)continue;
  const result=cloak.decide(g,offered,choice.tileKey,choice.choices,{actor:hero,log,random,commandId:offered.enc+'-'+hero});
  if(result.error)throw {error:result.error};
  if(result.entryReceipt&&hero!==plan.actor){
   const entry=g.healingEntries33627[hero];
   if(room)entry.firstVisit1063=true;
   else entry.magmaVanishActor1061=plan.actor;
  }
  moves.push(result.enemyEntries1074[0]);
  log(cloak.label+': '+hero+' moves to '+g.tiles[choice.tileKey].name+'.');
 }
 return {moves};
}
function magmaVanishPending1061(g,p){
 if(p?.kind!=='encounter'||p.card?.id!=='EN056'||p.truePaths33621?.chosen===null)return null;
 if(!(g.partyHeroes||[]).some(hero=>cloakRules1061()?.copyId(g,hero)))return null;
 const trial=copy(g),serial=Number(p.encounterSerial33621||Number(g.mechanics33621?.encounterSerial||0)+1);
 const receipt=R.sourceReceipt(g,'encounter-effect-1070',String(serial));
 const context={room:true,serial,log:()=>{},random:seeded(p.effectSeed1070||receipt)};
 try{
  const losses=resolvePhoenixHeartDamage(trial,p,context);
  return magmaVanish1061(trial,p,losses,context).waiting||null;
 }catch(error){
  if(error?.error?.startsWith('Wait for ')&&error.error.endsWith('Phoenix Heart choice.'))return null;
  throw error;
 }
}
const screeBoneOwner1071='Mordren',screeBoneKey1071='screeBoneProtection1071';
const battlefield1071=()=>typeof module==='object'&&module.exports?require('./battlefield-support-v1071.js'):globalThis.ascBattlefieldSupport1071;
function screeBand1071(g,p){
 const pressure=Number(g.campaign?.c3Instability??2),severity=band(p);
 return pressure>=3&&pressure<=5?Math.min(3,severity+1):severity;
}
function screeImpact1071(g,p){
 if(p?.kind!=='encounter'||p.card?.id!=='EN046'||p.truePaths33621?.chosen===null)return null;
 const effective=screeBand1071(g,p),key=at(p.origin||pos(g,p.hero)),tile=g.tiles?.[key];
 if(effective===0&&!p[screeBoneKey1071]?.damageChosen||!tile||tile.revealed===false||tile.unrevealed||tile.faceDown)return null;
 const victims=living(g).filter(h=>!S.offBoard(body(g,h))&&at(pos(g,h))===key&&(effective!==0||h===p.hero));
 return {victims,damage:effective===3?2:1};
}
function screeProtectionOptions1071(game,impact,{protectedHeroes,used}){
 return impact.victims.filter(victim=>!protectedHeroes.has(victim)).flatMap(victim=>
  battlefield1071().boneProtectionChoices(game,victim,impact.damage,used).map(choice=>({
   id:victim+'-'+choice.id,label:victim+' · '+choice.label,cardUid:choice.cardUid,pieceId:choice.pieceId,victim,
  })));
}
function replayScreeProtection1071(game,impact,plays){
 const protectedHeroes=new Set(),used=[];
 for(const play of plays){
  if(!impact.victims.includes(play.victim)||protectedHeroes.has(play.victim))return null;
  const result=battlefield1071().useBoneProtection(game,{victim:play.victim,damage:impact.damage,
   cardUid:play.cardUid,pieceId:play.pieceId,used});
  if(result.error||result.damage!==0)return null;
  protectedHeroes.add(play.victim);used.push(result.cardId);
 }
 return {protectedHeroes,used};
}
const screeDecline1071='finish-bone-reactions',screeReset1071='reset-bone-reactions';
function screeOwnerChoices1071(g,p){
 const impact=screeImpact1071(g,p),pending=p[screeBoneKey1071];
 if(!impact)return [];
 const trial=copy(g),played=replayScreeProtection1071(trial,impact,pending?.plays||[]);
 if(!played)return [opt(screeReset1071,'Reset unavailable Bone Servant choices')];
 if(pending?.finished)return [];
 const options=screeProtectionOptions1071(trial,impact,played);
 return options.length?[...options.map(({id,label})=>opt(id,label)),opt(screeDecline1071,'Finish Bone Servant Reactions')]:[];
}
function recordScreeProtection1071(g,p,choice){
 const options=screeOwnerChoices1071(g,p);
 if(!options.some(option=>option.value===choice))return false;
 const pending=p[screeBoneKey1071]??={plays:[]};
 if(choice===screeReset1071){pending.plays=[];delete pending.finished;return true;}
 if(choice===screeDecline1071){pending.finished=true;return true;}
 const trial=copy(g),impact=screeImpact1071(g,p);
 const played=replayScreeProtection1071(trial,impact,pending.plays);
 const selected=screeProtectionOptions1071(trial,impact,played).find(option=>option.id===choice);
 if(!selected)return false;
 const {victim,cardUid,pieceId}=selected;
 pending.plays.push({victim,cardUid,pieceId});return true;
}
function hazardOwnerOptions(g,p,h){
 if(p?.kind==='encounter'&&p.card?.id==='EN046'&&h===screeBoneOwner1071)return screeOwnerChoices1071(g,p);
 if(p?.kind==='encounter'&&phoenixHeartEncounter(p)){
  const offer=encounterPhoenixHeart(g,p,phoenixHeartDamagePlan(g,p));
  if(p.card.id!=='EN056'||offer&&!offer.options.some(option=>option.value===p.hazardChoices1070?.[offer.holder]))
   return offer?.holder===h?offer.options:[];
  const vanish=magmaVanishPending1061(g,p);
  return vanish?.hero===h?vanish.options:[];
 }
 if(p?.kind!=='encounter'||p.hero===h||!living(g).includes(h))return [];
 if(p.card?.id==='EN010'&&band(p)===1)return [opt('action','Spend 1 extra Action next turn'),opt('damage','Suffer 1 damage')];
 if(p.card?.id==='EN021'&&band(p)===2&&ropeCopy(g,h))return [opt('offer','Offer Rope & Grapnel'),opt('withdraw','Withdraw Rope & Grapnel')];
 return [];
}
function recordHazardOwnerChoice(g,p,h,choice){
 if(p?.kind==='encounter'&&p.card?.id==='EN046'&&h===screeBoneOwner1071)return recordScreeProtection1071(g,p,choice);
 const vanish=magmaVanishPending1061(g,p);
 if(vanish?.hero===h&&vanish.options.some(option=>option.value===choice)){
  (p[magmaVanishField]??={})[h]={...vanish.witness,choice};
  return true;
 }
 const options=hazardOwnerOptions(g,p,h);
 if(!options.some(option=>option.value===choice))return false;
 if(phoenixHeartEncounter(p)&&options.some(option=>option.value===p.hazardChoices1070?.[h]))return false;
 (p.hazardChoices1070??={})[h]=choice;
 return true;
}
function discardRope(g,h){
 const item=ropeCopy(g,h);if(!item)return false;
 item.qty=Number(item.qty)-1;
 if(!item.qty)g.inventory[h].splice(g.inventory[h].indexOf(item),1);
 (g.lootDiscard??=[]).push('LT025');
 return true;
}
function applyUndertowDamage(g,effect,{log=()=>{}}={}){
 const hero=effect.targetId,before=Number(body(g,hero)?.hp||0);
 dealEncounterDamage(g,hero,1,{encounter:effect.sourceUid,log});
 return before-Number(body(g,hero)?.hp||0);
}
function undertowDamage(g,row,target,choices,log,env){
 const W=enemyRules(),sourceUid='ENC1070-'+row.receipt;
 const effect={type:'damage',ability:'EN084.Undertow',sourceId:'EN084',sourceUid,targetId:target,amount:1,
  round:g.round,phaseToken:W.phaseToken(g)};
 const sword=typeof module==='object'&&module.exports?require('./knights-longsword-1061.js'):globalThis.ascKnightsLongsword1061;
 const damageOptions={undertow:row,wouldDamage:()=>applyUndertowDamage(copy(g),effect)>0};
 if(env.room){
  if(env.undertowOwner&&sword.queueDamage(g,effect,env.undertowOwner,damageOptions))return;
 }else{
  const wearer=row.targets.find(hero=>sword?.directOffer(g,hero,effect,damageOptions));
  if(wearer&&chooseOption(choices,'undertow-hold-the-line',
     `Hold the Line — ${wearer} may spend 1 saved Action to take Undertow’s damage instead of ${target}`,
     [opt('decline','Decline Reaction'),opt('redirect','Redirect damage · 1 Action')])==='redirect'){
   const redirect=sword.directAccept(g,wearer,effect,damageOptions);
   log(`${wearer} spends 1 saved Action on Hold the Line.`);
   applyUndertowDamage(g,redirect.effect,{log});
   return;
  }
 }
 applyUndertowDamage(g,effect,{log});
}
function undertowMoves(g,row,choices,log,env){
 const W=enemyRules(),choice=(key,label,options)=>chooseOption(choices,key,label,options);
 const bastion=typeof module==='object'&&module.exports?require('./aldric-legendary-bastion-1061.js'):globalThis.ascAldricLegendaryBastion1061;
 for(const h of row.targets){
  if(!H.alive(g,h)||S.has(body(g,h),'Immovable')||bastion?.active(g,h))continue;
  const targets=()=>{
   const from=at(pos(g,h));
   return W.edges(g,from).filter(edge=>!edge.blocked&&!edge.fractured&&g.tiles[edge.key]?.revealed!==false&&
      !g.tiles[edge.key]?.unrevealed&&!g.tiles[edge.key]?.faceDown);
  };
  if(!own(row.remaining,h)){
   const tile=g.tiles[at(pos(g,h))],receipts=W.state(g).receipts;
   const channel=tile?.id==='L185'&&receipts.undertowChannelRound1070!==g.round&&targets().length>0;
   row.remaining[h]=1+Number(row.doomtide)+Number(channel);
   if(channel)receipts.undertowChannelRound1070=g.round;
  }
  while(row.remaining[h]>0){
   const move=choice('undertow-move-'+h+'-'+row.remaining[h],
    'Choose a legal forced connection for '+h,targets().map(edge=>opt(edge.key,g.tiles[edge.key].name||edge.key)));
   if(!move){row.remaining[h]=0;break}
   const moved=W.moveUnit(g,{type:'moveHero',targetId:h,toKey:move,forced:true,ability:'Undertow'},{log});
   if(!moved)throw {error:'This forced connection is no longer legal.'};
   if(H.alive(g,h)){
    const context={log,random:seeded(`${row.receipt}:tempest:${h}:${row.remaining[h]}`)};
    H.stormgateTempestEntry(g,h,move,context);
    H.q060TempestEntry(g,h,move,context);
   }
   row.remaining[h]--;
   log(h+' is swept into '+(g.tiles[move].name||move)+'.');
   const entry=H.makeEntryReceipt(g,h,move);
   if(entry){
    g.healingEntries33627[h].firstVisit1063=true;
    row.entry={hero:h,tileKey:move};
    return {continuing:true,entry:row.entry};
   }
   if(!H.alive(g,h))break;
  }
 }
 if(row.band===1){
  const z=R.zones(g,row.actor),hand=z?.hand||[];
  const selected=choice('undertow-discard',row.actor+': choose a card to discard',
   hand.map((card,index)=>opt(String(index)+':'+String(card.uid||card.id),card.name||card.id)));
  if(selected!==null){
   const [card]=hand.splice(Number(selected.split(':')[0]),1);
   z.discard.push(card);
   log(row.actor+' discards '+(card.name||card.id)+'.');
  }
 }
 if(row.band===3){
  const target=choice('undertow-damage','Choose one affected Hero to suffer 1 damage',
   row.targets.filter(h=>H.alive(g,h)).map(id=>opt(id)));
  if(target)undertowDamage(g,row,target,choices,log,env);
 }
 g[undertowKey]=null;
 return {continuing:false};
}
function continueUndertow(current,actor,{serial,choices={}}={},env={}){
 if(!choices||typeof choices!=='object'||Array.isArray(choices))return {error:'Invalid Undertow choices.'};
 const row=undertow(current);
 if(!row||row.actor!==actor||row.serial!==serial||current.phase!=='Hero Phase')return {error:'This Undertow continuation is no longer available.'};
 if(undertowWaiting(current,row)||env.waiting)return {error:'Finish the current First Visit before continuing Undertow.'};
 const g=copy(current),messages=[],trial=undertow(g),log=message=>messages.push(message);
 delete trial.entry;
 try{
  const progress=undertowMoves(g,trial,choices,log,env);
  if(!progress.continuing)(g.encDiscard??=[]).push(trial.card);
  for(const message of messages)(g.adventureLog??=[]).unshift('EN084 Undertow: '+message);
  return {game:g,result:{changed:true,heroChanged:true,resourceChanged:true,fullStateChanged:true,messages,undertow:progress}};
 }catch(err){return err?.choice?{choice:err.choice}:{error:err?.error||String(err?.message||err)}}
}
function dealEncounterDamage(g,h,n,{encounter,unavoidable=false,log,hasLivingAlly,phoenixHeart,weatheredSource1061=false,damageType}){
 const b=body(g,h);if(!b||b.hp<=0)return;
 const before=Number(b.hp),amount=encounter?S.trailwiseDamage(g,h,n,{encounter,unavoidable,log}):n;
 let saved=false;
 if(unavoidable){b.hp=Math.max(0,before-amount);S.lastCitadelHealthLoss1061(g,h,before,b.hp,encounter||'Encounter damage')}
 else if(amount)S.heroDamage(g,h,amount,{log,damageType,damageSource1061:encounter||'Encounter damage',weatheredSource1061,
  beforeDefeat:phoenixHeart?()=>{saved=true;return true;}:undefined});
 if(saved){
  const {receipt,...record}=phoenixHeart;
  b.hp=S.maxHp(g,h);
  g.campaign??={};
  g.campaign[phoenixHeartSpent]=true;
  g.campaign[receipt]={...record,health:b.hp};
  log('Phoenix Heart restores '+h+' to full Health and is spent for this Campaign.');
  return;
 }
 S.markHeroDefeated(g,h,{hasLivingAlly});log(h+' suffers '+(before-b.hp)+(unavoidable?' unavoidable':'')+' damage.');
}
const blightRules=()=>typeof module==='object'&&module.exports?require('./blight-encounter-rules-33624.js'):globalThis.ascBlightEncounterRules33624;
function wolfRiderScoutCount(band,partySize){
 return band>=2?Math.max(0,Math.min(partySize,4)-1):0;
}
function scoutCount(g,p){
 const id=p?.card?.id;
 if(!id)return 0;
 const n=band(p),partySize=living(g).length;
 if(['EN003','EN022','EN026'].includes(id))
  return scoutPatrol().roster(n,partySize,id).filter(enemyId=>enemyId==='E004').length;
 if(id==='EN011')return merchantRules().guardedRoster(n,partySize).filter(enemyId=>enemyId==='E004').length;
 if(id===wolfRiderSweep)return wolfRiderScoutCount(n,partySize);
 if(id==='EN010')return Number(n===3);
 // These three legacy resolvers spawn the actual enemy expression in the current band.
 if(!['EN002','EN006','EN008'].includes(id))return 0;
 const expression=[p.card.a,p.card.b,p.card.c,p.card.d][n];
 return [...String(expression||'').matchAll(/(?:(\d+)\s*[xX×]?\s*)?E004\b/g)]
  .reduce((count,match)=>count+Number(match[1]??1),0);
}
function resolve(current,p,choices={},env={}){
 if(!supports(p,current))return {error:'No explicit shared transition for this branch.'};
 if(!choices||typeof choices!=='object'||Array.isArray(choices))return {error:'Invalid Encounter choices.'};
 const masterCraft=env.room?null:typeof module==='object'&&module.exports?
  require('./first-forge-master-craft-1061.js'):globalThis.ascFirstForgeMasterCraft1061;
 if(masterCraft?.awaiting(current,p))return {error:'The equipped Hero must choose Master’s Craft before resolving the Encounter.'};
 const g=copy(current),id=p.card.id,n=band(p),actor=p.hero||p.roomHero3300||p.origin?.hero||g.activeHero,origin=p.origin||pos(g,actor),k=at(origin),t=g.tiles?.[k],all=living(g),here=all.filter(h=>at(pos(g,h))===k);
 if(!all.includes(actor)||!t)return {error:'A living resolving Hero at a revealed Encounter origin is required.'};
 const serial=Number(p.encounterSerial33621||Number(g.mechanics33621?.encounterSerial||0)+1);
 if(!Number.isSafeInteger(serial)||serial<1)return {error:'Invalid Encounter serial.'};
 const receipt=R.sourceReceipt(g,'encounter-effect-1070',String(serial));g.encounterEffectReceipts1070??={};
 if(own(g.encounterEffectReceipts1070,receipt))return {error:'This Encounter already resolved.'};
 const messages=[],spawned=[],log=m=>messages.push(String(m)),ctx={actor,log,random:seeded(p.effectSeed1070||receipt)};
 if(id===goblinRoadblock&&(t.revealed===false||t.unrevealed||t.faceDown||at(pos(g,actor))!==k||
    merchantRules().eligibleEncounterIndex([p.card],t,p.source||'Encounter')!==0))
  return {error:'Resolve Goblin Roadblock at the acting Hero’s revealed Road, Forest, or Plains Location.'};
 if(id===arrowsFromTrees&&(t.revealed===false||t.unrevealed||t.faceDown||at(pos(g,actor))!==k||
    merchantRules().eligibleEncounterIndex([p.card],t)!==0))
  return {error:'Resolve Arrows from the Trees at the acting Hero’s revealed Forest or Road Location.'};
 if(id===boarCharge&&(t.revealed===false||t.unrevealed||t.faceDown||at(pos(g,actor))!==k||
    merchantRules().eligibleEncounterIndex([p.card],t)!==0))
  return {error:'Resolve Boar Charge at the acting Hero’s revealed Forest or Plains Location.'};
 // New draws enforce printed terrain. A previously held copy can still settle at its revealed origin.
 if([fleeingRefugees,'EN017'].includes(id)&&(t.revealed===false||t.unrevealed||t.faceDown))
  return {error:'Resolve '+p.card.name+' at its revealed Encounter Location.'};
 if(refugeeEscort(p)&&at(pos(g,actor))!==k)
  return {error:'The resolving Hero must be at the refugees’ Encounter Location.'};
 if(protectedHazard(id)&&(t.revealed===false||t.unrevealed||t.faceDown||
    id!=='EN091'&&at(pos(g,actor))!==k))return {error:p.card.name+' requires the acting Hero’s revealed Encounter Location.'};
 if(id==='EN016'&&(t.revealed===false||t.unrevealed||t.faceDown||at(pos(g,actor))!==k||
    merchantRules().eligibleEncounterIndex([p.card],t)!==0))
  return {error:'Resolve War Drums at the acting Hero’s revealed Outdoor Location.'};
 if(id==='EN096'&&(t.revealed===false||t.unrevealed||t.faceDown||at(pos(g,actor))!==k))
  return {error:'Resolve Oasis Echo at the Hero’s revealed Encounter Location.'};
 if(id==='EN052'&&merchantRules().eligibleEncounterIndex([p.card],t)!==0)
  return {error:'Resolve Fractured Causeway at its revealed Ancient, Deep Road, or Bridge Location.'};
 if(id===quietCrownCell&&(t.revealed===false||t.unrevealed||t.faceDown||at(pos(g,actor))!==k||
    merchantRules().eligibleEncounterIndex([p.card],t)!==0))
  return {error:'Resolve Quiet Crown Cell at the Hero’s revealed Urban, Structure, or Ruins Location.'};
 if(id===crossbowsAbove&&(t.revealed===false||t.unrevealed||t.faceDown||at(pos(g,actor))!==k||
    merchantRules().eligibleEncounterIndex([p.card],t)!==0))
  return {error:'Resolve Crossbows Above at the Hero’s revealed Urban or Road Location.'};
 if(partyVictoryReward(id)&&(t.revealed===false||t.unrevealed||t.faceDown||at(pos(g,actor))!==k||
    merchantRules().eligibleEncounterIndex([p.card],t)!==0))
  return {error:`Resolve ${p.card.name} at the Hero’s revealed ${partyVictoryTerrain(id)} Location.`};
 if(id==='EN065'&&(t.revealed===false||t.unrevealed||t.faceDown||at(pos(g,actor))!==k||
    merchantRules().eligibleEncounterIndex([p.card],t)!==0))
  return {error:'Resolve Bound Spirit at the Hero’s revealed Spirit, Grove, or Ancient Forest Location.'};
 if(id==='EN074'&&(t.revealed===false||t.unrevealed||t.faceDown||at(pos(g,actor))!==k||
    merchantRules().eligibleEncounterIndex([p.card],t)!==0))
  return {error:'Resolve Spirit Lanterns at the Hero’s revealed Spirit or Grove Location.'};
 if(id==='EN079'&&(t.revealed===false||t.unrevealed||t.faceDown||at(pos(g,actor))!==k||
    merchantRules().eligibleEncounterIndex([p.card],t)!==0))
  return {error:'Resolve Freewake Sloop at the Hero’s revealed Coast or Dock Location.'};
 if(id===tempestHerald&&(t.revealed===false||t.unrevealed||t.faceDown||merchantRules().eligibleEncounterIndex([p.card],t)!==0))
  return {error:'Resolve Tempest Herald at its revealed Storm or Coast Location.'};
 if((arrowsOfDead(id)||id===sewerStalker||id==='EN019')&&(t.revealed===false||t.unrevealed||t.faceDown||at(pos(g,actor))!==k))
  return {error:'Resolve '+p.card.name+' at the acting Hero’s revealed Encounter Location.'};
 if(id==='EN089'&&(t.revealed===false||t.unrevealed||t.faceDown||at(pos(g,actor))!==k||
    merchantRules().eligibleEncounterIndex([p.card],t)!==0))
  return {error:'Resolve Clear Horizon at the Hero’s revealed Coast or Sea Location.'};
 let placedRouteMarker=false,guardedMerchant=null;
 const routeMarker=(kind,sourceCell)=>{
  if(t['c56'+kind])return;
  const W=enemyRules();
  if(W?.apply(g,{type:'piece',id:'ENC1070-'+receipt+':'+kind,sourceId:id,sourceUid:receipt,sourceCell,key:k,kind})){
   placedRouteMarker=true;
   log('Place '+(kind==='Heat'?'a Heat Hazard':'a Gale Marker')+' at '+t.name+'.');
  }
 };
 let cacheEquipment,dragonHoard,undertowProgress,actionCost,tollPaid,standaloneWagon,wagonFollowUpSuppressed1061,cloakVanishMove1061,magmaVanishMoves1061;
 const choose=(key,label,options)=>chooseOption(choices,key,label,options);
 const hero=(key,label,pool=all)=>choose(key,label,pool.map(x=>opt(x)));
 const selected=(key,count,pool=all)=>{const remaining=[...pool],out=[];for(let i=0;i<Math.min(count,pool.length);i++){const h=hero(key+i,'Choose Hero '+(i+1),remaining);if(h){out.push(h);remaining.splice(remaining.indexOf(h),1)}}return out};
 const gold=amount=>{if(amount<0&&Number(g.gold||0)<-amount)throw {error:'The party cannot afford this choice.'};g.gold=Number(g.gold||0)+amount;log((amount>=0?'Gain ':'Pay ')+Math.abs(amount)+' Party Gold.')};
 const hazard=/\bHazard\b/i.test(String(p.card.type||''));
 const fallingScree=id==='EN046';
 const damage=(h,n,unavoidable=false)=>dealEncounterDamage(g,h,n,{encounter:hazard?'ENC1070-'+receipt:null,unavoidable,log,weatheredSource1061:fallingScree});
 const vanishAfterDamage=before=>{
  const key='cloak-vanish',cloak=cloakRules1061();
  const vanish=cloak?.begin(g,actor,{encounterToken:'ENC1070-'+receipt},before,Number(body(g,actor)?.hp));
  if(!vanish){
   if(own(choices,key))throw {error:'Vanish requires damage to the Hero wearing the Cloak of Vanishing.'};
   return;
  }
  const options=cloak.options(g,vanish);
  if(own(choices,key)&&!options.some(option=>option.id===choices[key]))
   throw {error:'Choose a current connected revealed Location or stay here for Vanish.'};
  log(cloak.label+': '+actor+' gains Hidden.');
  const picked=choose(key,cloak.label+': choose a connected Location or stay here',options.map(option=>opt(option.id,option.label)));
  const choice=options.find(option=>option.id===picked);
  if(!choice.tileKey)return;
  const move=cloak.decide(g,vanish,choice.tileKey,choice.choices,{...ctx,commandId:receipt});
  if(move.error)throw {error:move.error};
  cloakVanishMove1061=move.enemyEntries1074[0];
  log(cloak.label+': '+actor+' moves to '+g.tiles[choice.tileKey].name+'.');
 };
 const damageWithVanish=suffersDamage=>{
  const before=Number(body(g,actor)?.hp);
  if(suffersDamage)damage(actor,1);
  vanishAfterDamage(before);
 };
 const partyDamage=(targets,amount,{hazard=true}={})=>{
  const positions=targets.map(h=>[h,all.some(other=>other!==h&&at(pos(g,other))===at(pos(g,h)))]);
  for(const [h,hasLivingAlly] of positions)dealEncounterDamage(g,h,amount,{encounter:hazard?'ENC1070-'+receipt:null,log,hasLivingAlly,weatheredSource1061:fallingScree});
 };
 const heal=(h,n)=>{if(h&&body(g,h)?.hp>0)H.heal(g,h,n,ctx,null)};
 const status=(h,name,duration)=>{
  const unit=body(g,h);
  if(!unit||!S.application(unit,name,{game:g,hero:h,random:ctx.random,log}).allowed)return false;
  const standFirm=id==='EN012'&&name==='Rooted'&&Extra.standFirmCard(g,h);
  if(standFirm&&choose('webs-stand-firm','Spider Webs would Root Seraphine. Play Stand Firm?',[
   opt(standFirm.uid,'Play Stand Firm (0 Actions)'),opt('decline','Decline Stand Firm'),
  ])===standFirm.uid){
   if(!Extra.payStandFirm(g,h,standFirm.uid))throw {error:'The chosen Stand Firm must still be in Seraphine’s hand.'};
   log('Stand Firm: Seraphine ignores the Spider Webs’ Rooted effect.');
   return false;
  }
  const prior=S.has(unit,name);
  if(!prior)H.grant(g,h,name,ctx,actor);
  if(!S.has(unit,name))return false;
  if(duration)S.recordTemporaryApplication(unit,name,{source:receipt,wasPresent:prior,round:g.round,duration,token:unit.statusActivation33627?.start});
  else if(!prior)S.recordApplication(unit,name,{round:g.round});
  return true;
 };
 const remove=(h,name)=>{if(h&&name&&S.remove(body(g,h),name))log(h+' removes '+name+'.')};
 const cleanse=(h,key,harmful=false)=>{if(!h)return;const options=S.conditions(body(g,h)).map(S.name).filter(x=>!harmful||S.isHarmful(x));const name=choose(key,'Choose a '+(harmful?'harmful ':'')+'Condition on '+h,[...new Set(options)].map(x=>opt(x)));if(name)remove(h,name)};
 const discardOptions=hero=>(R.zones(g,hero)?.hand||[]).map((card,index)=>opt(index+':'+String(card.uid||card.id),card.name||card.id));
 const discard=(h,key,alternative=null)=>{const z=R.zones(g,h),options=discardOptions(h);if(alternative)options.push(opt('alternative',alternative));if(!options.length)return false;const value=choose(key,h+': choose a card to discard',options);if(value==='alternative')return false;const i=Number(value.split(':')[0]);if(!z.hand[i])return false;const [card]=z.hand.splice(i,1);z.discard.push(card);log(h+' discards '+(card.name||card.id)+'.');return true};
 const resolveOmenDiscards=(participants=all,resumeChoices={})=>{
  const alternative=omenDiscardAlternative(p);
  const choiceKey=hero=>omenDiscardKey(p,hero);
  const applyAlternative=hero=>{
   if(alternative==='Suffer 1 damage')damage(hero,1);
   if(alternative==='Lose Inspired')remove(hero,'Inspired');
  };
  const applyChoice=hero=>{if(!discard(hero,choiceKey(hero),alternative))applyAlternative(hero)};
  const others=participants.filter(hero=>hero!==actor);
  if(!env.room){
   const order=['EN090','EN105'].includes(id)?[actor,...others]:all;
   order.forEach(applyChoice);
   return;
  }
  if(participants.includes(actor))applyChoice(actor);
  if(!env.authoritativeCrownWhispers&&others.length)throw {crownWhispers:{}};
  if(!env.crownWhispersReplies){
   const recipients=others.flatMap(hero=>{
    const options=discardOptions(hero);
    return options.length?[{hero,options:[...options,opt('alternative',alternative)]}]:[];
   });
   if(recipients.length)throw {crownWhispers:{recipients,resumeChoices}};
  }
  for(const hero of others){
   const selected=env.crownWhispersReplies?.[hero]??'alternative';
   if(selected==='alternative'){applyAlternative(hero);continue}
   if(choices[choiceKey(hero)]!==selected||!discardOptions(hero).some(option=>option.value===selected))
    throw {error:'A chosen '+p.card.name+' card is no longer in its owner’s hand.'};
   discard(hero,choiceKey(hero),alternative);
  }
 };
 const draw=(h,count)=>H.draw(g,h,count,ctx);
 const cycle=(h,count,key)=>{draw(h,count);discard(h,key)};
 const inventory=(h,kind,id)=>{g.inventory??={};const rows=g.inventory[h]??=[],def=LOOT[id],limit=kind==='equipment'?1:Number(def?.stack||1),row=rows.find(x=>x.id===id&&x.kind===kind&&Number(x.qty)<limit);if(row)row.qty++;else rows.push({key:kind+':'+id,kind,id,qty:1});log(h+' gains '+(def?.name||id)+'.')};
 const eligible=filter=>(g.lootDeck||[]).filter(id=>LOOT[id]&&!LOOT[id].quest&&!LOOT[id].rewardOnly&&filter(LOOT[id],id));
 const take=(h,filter)=>{const card=eligible(filter)[0];if(!card){log('No matching card remains in the Loot deck.');return null}g.lootDeck.splice(g.lootDeck.indexOf(card),1);inventory(h,'loot',card);if(card==='LT153')dragonHoard=settleDragonHoard(g,h);return card};
 const isMaterial=d=>d.category==='Crafting Material';
 const material=(h,rarity=null,family=null)=>take(h,(d,id)=>isMaterial(d)&&(!rarity||d.rarity===rarity)&&(!family||family(d,id)));
 const herb=(d,id)=>['LT055','LT056','LT058','LT059','LT060','LT067'].includes(id);
 const ore=(d,id)=>['LT031','LT032','LT033','LT035','LT036','LT037'].includes(id);
 const fire=(d,id)=>['LT034','LT040'].includes(id)||/ember|fire/i.test(d.name);
 const rune=(d,id)=>/rune|runic|glass|crystal/i.test(d.name);
 const alchemy=(d,id)=>herb(d,id)||/resin|moss|essence|dust/i.test(d.name);
 const item=(h,rarity=null)=>take(h,d=>d.consumable&&(!rarity||d.rarity===rarity));
 const loot=h=>take(h,locationLootFilter(t));
 const partyLoot=prefix=>{
  const firstVisit=firstVisitRules(),draw=firstVisit.partyLootDraw(g,t,all,ctx.random);
  const key=draw&&prefix+draw.id;
  if(Object.keys(choices).some(k=>k.startsWith(prefix)&&(k!==key||!draw.heroes.includes(choices[k]))))
   throw {error:p.card.name+' recipient or available Loot changed. Review the Encounter again.'};
  if(!draw){log('No source-matched Loot remains.');return;}
  const name=LOOT[draw.id].name;
  const recipient=hero(key,'Choose which Hero takes '+name+'.',draw.heroes);
  const reward=firstVisit.drawRewardLoot(g,t,recipient,1,draw.id,ctx.random,'No source-matched Loot remains.');
  if(reward.error)throw reward;
  log(recipient+' draws '+name+'.');
 };
 const equip=(h,rarity)=>{const deck=g.equipmentDecks?.[rarity];if(!deck?.length){log('No '+rarity+' Equipment remains.');return null}const id=deck.shift();inventory(h,'equipment',id);return id};
 const materialOrGold=(amount,rarity,family,key)=>{const has=eligible((d,i)=>isMaterial(d)&&d.rarity===rarity&&(!family||family(d,i))).length;const answer=choose(key,'Choose the printed reward',[...(has?[opt('material',rarity+' material')]:[]),opt('gold',amount+' Gold')]);if(answer==='material')material(actor,rarity,family);else gold(amount)};
 const inspect=(deck,count,label)=>log(label+': '+(deck||[]).slice(0,count).map(x=>x.name||x.id||x).join(' / '));
 const patchTiles=()=>Object.entries(g.tiles).filter(([,tile])=>Number(tile.blightPatches33624)>0);
 const removePatch=()=>{const key=choose('blight-patch','Choose a Blight Patch to remove',patchTiles().map(([k,t])=>opt(k,t.name||k)));if(key){const tile=g.tiles[key];blightRules()?.removePatch(tile);if(!tile.blightPatches33624)delete tile.blightPatches33624;log('Removed 1 Blight Patch from '+tile.name+'.')}return !!key};
 const marker=(name,fields)=>{
  const options=Object.entries(g.tiles).flatMap(([key,tile])=>fields.filter(field=>tile[field])
   .map(field=>opt(key+'|'+field,(tile.name||key)+' — '+field.replace(/^c56/,''))));
  const value=choose('marker-'+name,'Choose '+name+' marker to remove',options);
  if(!value)return false;
  const [key,field]=value.split('|');
  delete g.tiles[key][field];
  // Reconcile the route flag with its owned pieces before this result is saved.
  enemyRules()?.state(g);
  log('Removed '+name+' marker from '+g.tiles[key].name+'.');
  return true;
 };
 const penalty=(h,n=1)=>{const b=body(g,h);b.encounterNextActionPenalty1070=Number(b.encounterNextActionPenalty1070||0)+n;log(h+' loses '+n+' Action on their next activation.')};
 const spawn=(enemyId,count=1,targetKey=k,onEntry)=>{
  const tile=g.tiles[targetKey];if(!tile||typeof env.makeEnemy!=='function')throw {error:'Missing authorized Encounter Enemy factory.'};
  for(let i=0;i<count;i++){
   const en=env.makeEnemy(enemyId);if(!en)throw {error:'Unknown Enemy '+enemyId};
   en.encounterToken='ENC1070-'+receipt;en.roomEnemyId3301='ENC1070-'+receipt+'-'+spawned.length;
   if(env.room&&arrowsOfDead(id))en.roomDivineResolveEncounter1061='ROOM-ENCOUNTER-'+serial;
   if(id===quietCrownCell||partyVictoryReward(id))enemyRules().placeEnemy1061(g,targetKey,en,{triggerCloseGuard:true});
   else{
    (tile.enemies??=[]).push(en);
    enemyRules()?.closeGuardEntry(g,en,targetKey);
   }
   spawned.push({roomEnemyId:en.roomEnemyId3301,tileKey:targetKey});
   log(en.name+' enters '+tile.name+'.');
   onEntry?.(en);
  }
 };
 const group=(...groups)=>groups.forEach(([enemy,count])=>spawn(enemy,count));
 const applyWarDrums=()=>scoutPatrol().warDrumsEncounter(g,p,spawned,tileKey=>{
  spawn('E008',1,tileKey);
  return true;
 });
 const nearestForge=()=>{
  const world=enemyRules(),visited=new Set([k]),queue=[{key:k,distance:0}],nearest=[];
  for(const current of queue){
   if(nearest.length&&current.distance>nearest[0].distance)break;
   const tile=g.tiles[current.key];
   if(/\b(?:Ancient|Forge)\b/i.test([tile.name,tile.terrain,tile.type,...(tile.traits||[])].join(' ')))
    nearest.push(current);
   if(nearest.length)continue;
   for(const {key:next} of world.edges(g,current.key)){
    if(visited.has(next)||!world.openRevealedConnection(g,current.key,next))continue;
    visited.add(next);
    queue.push({key:next,distance:current.distance+1});
   }
  }
  return choose('nearest-forge','Choose a nearest legal Ancient/Forge Location',nearest.map(({key})=>opt(key,g.tiles[key].name)))||k;
 };
 const spawnHeartbeatWarden=targetKey=>spawn('E055',1,targetKey,enemy=>{
  if(perkTrack('c3Instability')<6)return;
  enemy.hp+=1;
  enemy.max+=1;
 });
 const perkTrack=key=>Number(g.campaign?.[key]??2);
 const takeFirstCriticalGroup=()=>{
  const pressure=perkTrack('c3Instability'),quest=g.campaign?.c34Quest;
  if(!(pressure>=6&&pressure<=7)||quest?.flags?.highGroupApplied)return false;
  const state=quest||(g.campaign.c34Quest={id:g.campaign.currentQuest,resolved:false,counters:{},flags:{},objectives:{}});
  (state.flags??={}).highGroupApplied=true;
  return true;
 };
 const boon=()=>{if(n<2){const h=hero('boon-hero','Choose one Hero');status(h,n===0?'Guarded':'Inspired')}else for(const h of n===2?selected('boon-',2):all){const s=choose('boon-status-'+h,'Choose '+h+'’s Status',[opt('Guarded'),opt('Inspired')]);status(h,s)}};

 const loreOrEvidence=()=>{Sources.migrate(g);const r=Sources.encounter(g,{...p,hero:actor,encounterSerial33621:serial},spawned);if(r.granted)log('Party gains '+r.granted+' printed resource.');Extra.ensureBattle(g,{...p,hero:actor,encounterSerial33621:serial},spawned.map(e=>e.roomEnemyId));return r;};
 try{
  switch(id){
   case goblinRoadblock:
    for(const enemyId of goblinRoadblockRoster(g,p))spawn(enemyId);
    break;
   case arrowsFromTrees:{
    const roster=arrowsFromTreesRoster(g,n);
    if(n>=2)partyDamage(all,1,{hazard:false});
    for(const enemyId of roster)spawn(enemyId);
    break;
   }
   case 'EN003':
   case 'EN019':
   case 'EN022':
   case 'EN026':
    for(const enemyId of scoutPatrol().roster(n,all.length,id))spawn(enemyId);
    applyWarDrums();
    scoutPatrol().start(g,{...p,hero:actor,encounterSerial33621:serial},receipt,spawned);
    break;
   case 'EN016':
    if(n===0)log('No effect.');
    else if(n<3){
     if(!scoutPatrol().armWarDrums(g,{...p,encounterSerial33621:serial},n))throw {error:'War Drums is already awaiting its Goblin Encounter.'};
     log(n===1?'The next Goblin Encounter gains +1 Movement for its first Round.':'The next Goblin Encounter adds one Goblin War Drummer.');
    }else{
     for(const enemyId of scoutPatrol().roster(n,all.length,id))spawn(enemyId);
     scoutPatrol().start(g,{...p,hero:actor,encounterSerial33621:serial},receipt,spawned);
    }
    break;
   case 'EN004':if(n<2)spawn('E020',n+1);else group(['E021',n-1],['E020',2]);break;
   case 'EN040':{
    const ward=typeof module==='object'&&module.exports?require('./arcane-ward-1061.js'):globalThis.ascArcaneWard1061;
    const snare=typeof module==='object'&&module.exports?require('./snare-rules-33622.js'):globalThis.ascSnareRules33622;
    if(!ward.active(g)&&g[ward.field])ward.restore(g);
    for(const enemyId of arrowsRoster[n])spawn(enemyId,1,k,enemy=>{
     snare.enter(g,k,enemy,{log});
     ward.enter(g,enemy,null,k,{log});
    });
    break;
   }
   case 'EN005':if(n===0)spawn('E020');else if(n===1)spawn('E029');else if(n===2)group(['E029',1],['E020',1]);else group(['E029',2],['E013',1]);break;
   case shamanicTotem:
    if(n===0){log('Destroy the Totem.');gold(10);}
    else{
     if(n===3)spawn('E017');
     spawn('E005');
     if(n>=2)spawn('E001',n===2?2:1);
    }
    break;
   case 'EN006':
    penalty(actor);
    break;
   case 'EN007':{
    if(n===0){
     const unit=body(g,actor),canExtinguish=!S.actionError(unit)&&Number(unit.actions||0)-Number(unit.attackOnlyActions||0)>0;
     if(choose('cart-extinguish','Extinguish the burning cart',[...(canExtinguish?[opt('pay','Spend 1 Action and gain 10 Gold')]:[]),opt('decline','Continue without extinguishing')])==='pay'){
      unit.actions--;actionCost=1;
      gold(10);
     }
    }else{
     addHazard(g,receipt,id,'cart-fire',Array(Math.min(n,2)).fill(k),actor);
     spawn(n===1?'E001':'E014');if(n===3)spawn('E002');
    }
    break;
   }
   case 'EN008':{
    if(n===0){partyLoot('refugee-loot:');break;}
    if(n>=2){
     const key='refugee-escort',options=[opt('accept','Accept the escort'),opt('continue','Continue without escorting')];
     if(own(choices,key)&&!options.some(option=>option.value===choices[key]))
      throw {error:'Choose an available escort option for Fleeing Refugees.'};
     if(choose(key,'Defeat every Encounter Enemy to complete the escort. Retreating after accepting costs 1 Reputation.',options)==='accept'){
      for(const enemy of refugeeRoster(g,p))spawn(enemy);
     }
     break;
    }
    const key='refugee-donation',canPay=Number(g.gold||0)>=10;
    const reputation=Number(g.reputation)||0,atMaximum=reputation>=6;
    const payLabel=atMaximum?'Give 10 Gold (Reputation is already at +6)':'Give 10 Gold for +1 Reputation';
    const options=[...(canPay?[opt('pay',payLabel)]:[]),opt('continue','Continue without giving Gold')];
    if(own(choices,key)&&!options.some(option=>option.value===choices[key]))
     throw {error:'Choose an available option for Fleeing Refugees.'};
    if(choose(key,'Choose whether to help the refugees.',options)==='pay'){
     gold(-10);
     g.reputation=Math.max(-5,Math.min(6,reputation+1));
     log(atMaximum?'The party’s Reputation remains at +6.':'The party gains 1 Reputation.');
    }
    break;
   }
   case 'EN009':{
    const matches=goblinCampLootFilter(t,n);
    take(actor,matches);
    if(n===2)take(actor,matches);
    if(n===3){
     const equipmentRules=firstVisitRules(),stock=equipmentRules.ordinaryRewardEquipment(g);
     if(stock.length){
      const picked=stock[Math.floor(ctx.random()*stock.length)];
      const name=merchantRules()?.definition?.(picked.id,'equipment')?.name||picked.id;
      const holder=hero('goblin-camp-equipment:'+picked.id,`Choose which Hero takes ${name}.`);
      const reward=equipmentRules.drawRewardEquipment(g,holder,()=>0,[picked]);
      if(reward.error)throw reward;
      log(`${holder} gains ${name}.`);
     }else log('No eligible Equipment Card remains.');
     spawn('E011',1,k,enemy=>{enemy.encounterFirstAttack1070=1;});
    }
    break;
   }
   case 'EN010':{
    if(n===1){
     const targets=[];
     for(const h of all){
      const answer=env.room&&h!==actor?p.hazardChoices1070?.[h]:choose('bridge-'+h,h+': choose how to cross the Broken Bridge',
       [opt('action','Spend 1 extra Action next turn'),opt('damage','Suffer 1 damage')]);
      if(!['action','damage'].includes(answer))throw {error:'Waiting for '+h+' to choose how to cross the Broken Bridge.'};
      if(answer==='action')penalty(h);else targets.push(h);
     }
     partyDamage(targets,1);
    }else if(n===2){
     const answer=choose('bridge-supplies','Cross the Broken Bridge',[...(Number(g.gold||0)>=15?[opt('gold','Lose 15 Party Gold in supplies')]:[]),opt('damage','Each Hero suffers 1 damage')]);
     if(answer==='gold')gold(-15);else partyDamage(all,1);
    }else if(n===3){all.forEach(h=>status(h,'Slowed'));group(['E004',1],['E002',1]);}
    break;
   }
   case 'EN011':{
    const merchants=merchantRules();
    for(const enemyId of merchants.guardedRoster(n,all.length))spawn(enemyId);
    const guards=t.enemies.filter(enemy=>spawned.some(entry=>entry.roomEnemyId===enemy.roomEnemyId3301));
    guardedMerchant=merchants.encounterOffer(g,{...p,hero:actor,encounterSerial33621:serial},guards,true);
    if(guardedMerchant.error)throw {error:guardedMerchant.error};
    break;
   }
   case 'EN012':if(n>0){status(actor,'Rooted','Until its Spider Webs are cleared.');spawn('E022',n===1?1:2);if(n===3)spawn('E023')}break;
   case boarCharge:{
    if(n>=2)damage(firstRoundHero(g),1);
    const roster=n===3?['E024','E024','E020']:
     adjustOrdinaryRoster(n===2?['E024','E024']:['E024'],all.length,enemy=>enemy==='E024');
    for(const enemy of roster)spawn(enemy);
    break;
   }
   case 'EN014':{
    if(n===0){log('Bear Territory: signs only. The party avoids the encounter.');break;}
    spawn('E025');
    if(n===2){const bear=t.enemies.at(-1);bear.hp+=2;bear.max+=2;}
    if(n===3)spawn('E020');
    break;
   }
   case 'EN015':{
    const patrol=scoutPatrol(),price=patrol.demandedToll(n),canPay=price>0&&Number(g.gold||0)>=price;
    if(choices['pay-toll']==='pay'&&!canPay)throw {error:price?'The party cannot afford the demanded toll.':'These Goblins accept no payment.'};
    const options=[...(canPay?[opt('pay','Pay '+price+' Gold')]:[]),opt('fight','Fight the Toll Collectors')];
    if(own(choices,'pay-toll')&&!options.some(option=>option.value===choices['pay-toll']))throw {error:'Choose the current Toll Collectors option.'};
    if(choose('pay-toll',price?'Pay the party toll or fight':'The Toll Collectors accept no payment',options)==='pay'){
     gold(-price);tollPaid=price;break;
    }
    for(const enemyId of patrol.roster(n,all.length,id))spawn(enemyId);
    applyWarDrums();
    patrol.start(g,{...p,hero:actor,encounterSerial33621:serial},receipt,spawned,{toll:price});
    break;
   }
   case saboteursCache:
    if(n>=2){
     const firstVisit=firstVisitRules(),stock=firstVisit.ordinaryRewardEquipment(g);
     const picked=stock[Math.floor(ctx.random()*stock.length)];
     const prefix='saboteurs-cache-equipment:';
     const key=picked&&prefix+picked.id;
     if(Object.keys(choices).some(k=>k.startsWith(prefix)&&(k!==key||!all.includes(choices[k]))))
      throw {error:"Saboteur's Cache recipient or available Equipment changed. Review the Encounter again."};
     if(picked){
      const name=merchantRules().definition(picked.id,'equipment').name;
      const recipient=hero(key,'Choose which Hero takes '+name+'.',all);
      const reward=firstVisit.drawRewardEquipment(g,recipient,()=>0,[picked]);
      if(reward.error)throw reward;
      cacheEquipment={itemId:picked.id,name,recipient};
      log(recipient+' draws '+name+'.');
     }else log('No eligible Equipment Card remains.');
     spawn('E011');
     if(n===3)spawn('E012');
    }else if(n===1)gold(20);
    else partyLoot('saboteurs-cache-loot:');
    break;
   case 'EN020':
    if(n===1){
     const eligible=all.filter(h=>S.conditions(body(g,h)).some(condition=>S.name(condition)));
     const target=hero('cleanse-hero','Choose one Hero to remove a Condition',eligible);
     if(target){
      const conditions=[...new Set(S.conditions(body(g,target)).map(S.name).filter(Boolean))];
      const choice=choose('cleanse','Choose a Condition on '+target,conditions.map(name=>opt(name)));
      if(choice&&enemyRules().removeHeroStatus(g,target,choice).removed)log(target+' removes '+choice+'.');
     }
    }else{
     for(const h of all){
      H.heal(g,h,n===0?1:2,ctx,null);
      if(n===3&&status(h,'Inspired',forestShrineDuration))(g.campaign[forestShrineField]??={})[h]=receipt;
     }
    }
    break;
   case 'EN021':{
    if(n===1){
     const targets=[];
     for(const h of all){const roll=1+Math.floor(ctx.random()*6);log(h+' rolls '+roll+'.');if(roll===1)targets.push(h);}
     partyDamage(targets,1);
    }else if(n===2){
     const holders=all.filter(h=>ropeCopy(g,h)),approved=holders.filter(h=>!env.room||h===actor||p.hazardChoices1070?.[h]==='offer');
     const answer=choose('crossing-rope','Choose how the party crosses',[...approved.map(h=>opt(h,'Discard '+h+'’s Rope & Grapnel')),
      opt('damage','Each Hero suffers 1 damage'),...(approved.length<holders.length?[opt('wait','Wait for a Hero to offer Rope & Grapnel')]:[])]);
     if(answer==='wait')throw {error:'The crossing is pending while a Hero decides whether to offer Rope & Grapnel.'};
     if(answer==='damage')partyDamage(all,1);else if(discardRope(g,answer))log(answer+' discards one Rope & Grapnel. The party crosses safely.');
    }else if(n===3){all.forEach(h=>status(h,'Slowed'));spawn('E027');}
    break;
   }
   case wolfRiderSweep:{
    const world=enemyRules(),ambush=n>=2&&!all.some(h=>S.has(body(g,h),'Hidden'));
    const opening=enemy=>{
     if(n===0)enemy.hp=Math.max(1,Number(enemy.hp)-1);
     if(!ambush)return;
     const uid=world.uid(g,enemy);
     world.apply(g,{id:uid+':wolf-rider-sweep',type:'immediateActivation',sourceId:wolfRiderSweep,
      targetUid:uid,sourceUid:uid,ability:'Wolf Rider Sweep'});
    };
    spawn('E013',n===3?2:1,k,opening);
    // The Goblin Scout is the only ordinary Enemy in the printed bands.
    spawn('E004',wolfRiderScoutCount(n,all.length),k,opening);
    if(ambush)log('The Sweep enemies activate before the Heroes continue.');
    else if(n>=2)log('A Hidden Hero prevents the first activation.');
    break;
   }
   case 'EN025':group(...beastmasterPack[n]);break;
   case 'EN027':
    if(n===0)gold(10);
    else{
     const firstVisit=typeof module==='object'&&module.exports?require('./first-visit-rules-v1061.js'):globalThis.ascFirstVisit1061;
     if(n<3){
      const reward=firstVisit.drawRewardLoot(g,t,actor,1,null,ctx.random,'No source-matched Loot remains.');
      log(reward.error||actor+' draws '+LOOT[reward.itemIds[0]].name+'.');
      if(n===2)gold(20);
     }else{
      const travel=typeof module==='object'&&module.exports?require('./search-travel-gold-1061.js'):globalThis.ascSearchTravelGold1061;
      const cache=travel.wagonFirstVisitCache(g,p);
      wagonFollowUpSuppressed1061=travel.suppressWagonFollowUp(g);
      if(wagonFollowUpSuppressed1061){
       if(cache&&g.forceNextEncounterSeverity320===3)delete g.forceNextEncounterSeverity320;
       log('The Goblin King prevents the random follow-up. Close Supply Wagon Wreck after its Equipment reward.');
      }else{
       standaloneWagon=!cache&&!travel.linked(g,p);
       const terrain=merchantRules();
       if(standaloneWagon&&[g.encDeck,g.encDiscard].every(deck=>terrain.eligibleEncounterIndex(deck,t)<0))
        throw {error:'No eligible Encounter remains for the Supply Wagon Wreck follow-up.'};
       if(cache&&!env.room)g.forceNextEncounterSeverity320=3;
      }
      const stock=firstVisit.ordinaryRewardEquipment(g);
      if(stock.length){
       const recipient=hero('wreck-equipment-hero','Choose the Hero who receives the random Equipment Card');
       const reward=firstVisit.drawRewardEquipment(g,recipient,ctx.random,stock);
       if(reward.error)throw {error:reward.error};
       log(recipient+' gains '+reward.itemIds[0]+'.');
      }else log('No eligible Equipment Card remains.');
     }
    }
    break;
   case 'EN030':{
    if(n===0)all.forEach(h=>heal(h,1));
    else if(n===1){
     const mechanics=typeof module==='object'&&module.exports?require('./mechanics-rules-33621.js'):globalThis.ascMechanicsRules33621;
     const eligible=all.map(hero=>({hero,plan:mechanics.freeRestOptions(g,hero)})).filter(({plan})=>!plan.error);
     const h=choose('rest','One Hero may Rest without spending an Action',[
      ...eligible.map(({hero})=>opt(hero)),opt('decline','Continue without Rest'),
     ]);
     if(h&&h!=='decline'){
      const {extra}=eligible.find(({hero})=>hero===h).plan;
      const condition=choose('blessed-links-'+h,'Blessed Chain — choose one additional Condition for '+h,extra.map(status=>opt(status)));
      const result=mechanics.freeRest(g,h,condition);
      if(result.error)throw result;
      if(result.draw)draw(h,result.draw);
      log(h+' Rests without spending an Action and recovers '+result.heal+' Health.');
     }
    }else if(n===2){
     all.forEach(h=>heal(h,1));
     const withCondition=all.filter(h=>S.conditions(body(g,h)).length>0);
     const h=hero('cleanse-hero','Choose a Hero to remove a Condition',withCondition);
     cleanse(h,'cleanse');
    }else{
     all.forEach(h=>heal(h,2));
     scoutPatrol().addQuietRoadIncrease(g);
    }
    break;
   }
   case crossbowsAbove:
    if(n>=2)damage(all[Math.floor(ctx.random()*all.length)],1);
    for(const enemy of crossbowsRosters[n])spawn(enemy);
    break;
   case 'EN033':if(n===0)log('Pass without incident.');else if(n===1){const answer=choose('watch-pay','Pay 10 Gold or lose 1 Action',[...(g.gold>=10?[opt('pay','Pay 10 Gold')]:[]),opt('action','Lose 1 Action')]);if(answer==='pay')gold(-10);else body(g,actor).actions=Math.max(0,Number(body(g,actor).actions||0)-1)}else if(Number(g.campaign?.factionReputation3342?.crownWatch||0)>0)log('Positive Crown Watch Reputation: pass without combat.');else if(n===2)spawn('E038');else group(['E038',2],['E036',1]);break;
   case 'EN034':if(n===1)for(const h of all){const answer=choose('market-'+h,h+': spend 1 Action next turn or suffer 1 damage',[opt('action','Spend 1 Action next turn'),opt('damage','Suffer 1 damage')]);if(answer==='action')penalty(h);else damage(h,1)}break;
   case quietCrownCell:for(const enemy of quietCrownCellRoster(n,all.length))spawn(enemy);break;
   case sewerStalker:for(const enemy of sewerStalkerRoster(g,n))spawn(enemy);break;
   case 'EN037':{
    if(n===0)log('Cross safely.');
    else if(n===1){
     addHazard(g,receipt,id,'flood-exit',[k],actor);
     log('The next Move leaving this Location costs 1 additional Action.');
    }else if(n===2){
     if(env.room&&!env.floodedPassageReplies){
      const recipients=env.authoritativeFloodedPassage?all.map(hero=>({hero,options:floodedPassageOptions(g,hero)})):[];
      return {floodedPassage:{recipients}};
     }
     for(const h of all){
      const answer=env.room?env.floodedPassageReplies[h]:choose('cross-'+h,`${h}: discard one eligible Loot card or suffer 1 damage`,floodedPassageOptions(g,h));
      if(answer==='damage'){damage(h,1);continue}
      const option=floodedPassageItems(g,h).find(option=>option.value===answer);
      if(!option)throw {error:`${h} must choose a currently carried Consumable or Crafting Material.`};
      const inventory=g.inventory[h],item=inventory[option.index];
      if(--item.qty===0)inventory.splice(option.index,1);
      (g.lootDiscard??=[]).push(item.id);
      log(`${h} discards ${LOOT[item.id].name}.`);
     }
    }else{
     all.forEach(h=>damage(h,1));
     spawn('E039');
    }
    break;
   }
   case 'EN038':if(n<2){g.activeMerchant={name:p.card.name,sourceCard:id,locationKey:k,severity:Number(p.severity??p.roll),rarities:n===0?['Common','Uncommon','Rare','Epic']:['Common','Uncommon','Rare','Epic','Legendary'],discount:n===0?10:0,discountUsed:false,onePurchase:n===0,allowedKind:n===0?'loot':null};break}
    {const price=n===2?25:40,available=n===2?eligible(d=>d.consumable&&d.rarity==='Uncommon').length:g.equipmentDecks?.Rare?.length;const answer=choose('bargain','Choose the bargain or fight',[...(g.gold>=price&&available?[opt('pay','Pay '+price+' Gold for '+(n===2?'an Uncommon Item':'Rare Equipment'))]:[]),opt('fight','Fight the listed Enemies')]);if(answer==='pay'){gold(-price);if(n===2)item(actor,'Uncommon');else equip(actor,'Rare')}else if(n===2)group(['E033',1],['E036',1]);else group(['E037',1],['E036',1])}break;
   case 'EN044':if(n===0)discard(actor,'whispers','No effect');else if(n===1)for(const h of all){if(!discard(h,'whispers-'+h,'Suffer 1 damage'))damage(h,1)}else if(n===2){const h=hero('whispers-hero','Choose one Hero');const hand=R.zones(g,h)?.hand||[];const answer=choose('whispers-stun',h+': discard two cards or gain Stunned',[...(hand.length>=2?[opt('discard','Discard two cards')]:[]),opt('stunned','Gain Stunned until end of next turn')]);if(answer==='discard'){discard(h,'whispers-card1');discard(h,'whispers-card2')}else status(h,'Stunned','Until the end of your next turn.')}else {for(const h of all)discard(h,'whispers-'+h);spawn('E046')}break;
   case 'EN046':{
    const pressure=perkTrack('c3Instability'),effective=screeBand1071(g,p),pending=copy({...p,kind:'encounter',hero:actor});
    if(effective>=2||pressure>=6&&pressure<=7)addHazard(g,receipt,id,'cave-in',[k],actor);
    const before=Number(body(g,actor)?.hp);
    const damageChosen=effective!==0||pending[screeBoneKey1071]?.damageChosen||!discard(actor,'scree','Suffer 1 damage');
    if(damageChosen){
     (pending[screeBoneKey1071]??={plays:[]}).damageChosen=true;
     const impact=screeImpact1071(g,pending);
     if(!impact){
      if(effective===0)damage(actor,1);else here.forEach(h=>damage(h,effective===3?2:1));
     }else{
      if(env.room){
       const remaining=screeOwnerChoices1071(g,pending);
       if(remaining.length&&env.boneOwnerAvailable1071!==false)
        return {screePending1071:pending[screeBoneKey1071]};
      }else{
       let count=0;
       for(let options=screeOwnerChoices1071(g,pending);options.length;options=screeOwnerChoices1071(g,pending)){
        const selected=choose('scree-bone-'+(++count),'Mordren: choose a Hero to protect before Falling Scree damage',options);
        if(!recordScreeProtection1071(g,pending,selected))return {error:'Review Mordren’s Falling Scree Reaction choice.'};
       }
      }
      const played=replayScreeProtection1071(g,impact,pending[screeBoneKey1071].plays);
      if(!played)return {error:'Review Mordren’s unavailable Falling Scree Reaction choices.'};
      partyDamage(impact.victims.filter(h=>!played.protectedHeroes.has(h)),impact.damage);
     }
    }
    if(effective===0)vanishAfterDamage(before);
    material(actor,null,ore);break;
   }
   case 'EN047':{
    const roster=adjustOrdinaryRoster(deepNestRosters[n].slice(),all.length,id=>id==='E051');
    for(const [index,enemy] of roster.entries())spawn(enemy,1,k,unit=>{
     if(index===0&&perkTrack('c3Instability')>=6){unit.hp++;unit.max++;}
    });
    break;
   }
   case 'EN049':{
    let extracted=true;
    if(n===0)extracted=Boolean(material(actor,'Common',ore));
    else if(n===1){material(actor,null,ore);gold(10)}
    else materialOrGold(n===2?25:40,n===2?'Uncommon':'Rare',null,'ore-reward');
    damageWithVanish(extracted&&perkTrack('c3Instability')>=6);
    break;
   }
   case 'EN050':{
    if(n===1)resolveOmenDiscards();
    else if(n===2)spawnHeartbeatWarden(nearestForge());
    else if(n===3){
     all.forEach(h=>remove(h,'Inspired'));
     spawnHeartbeatWarden(k);
    }
    break;
   }
   case 'EN051':{
    const fractured=fracturedStalkerEntry(g,k);
    const roster=stalkersOnRoadRoster(n,all.length);
    for(const [index,enemy] of roster.entries())spawn(enemy,1,k,stalker=>{
     if(index===0&&fractured)(stalker.enemyState1074??={}).fracturedStalkerAttack1070=true;
    });
    break;
   }
   case 'EN052':{
    const keys=[];
    if(n<3)keys.push(k);
    else{
     const connected=H.neighbors(g,actor).filter(q=>!q.t.faceDown&&merchantRules().eligibleEncounterIndex([p.card],q.t)===0&&
      !hazardsAt(g,q.key).some(t=>t.kind==='fracture'));
     for(let i=0;i<2&&connected.length;i++){
      const slot='fracture-location-'+i;
      if(connected.length===1&&own(choices,slot)&&choices[slot]!==connected[0].key)
       throw {error:'Choose a current eligible connected Location for the Fracture.'};
      const key=choose(slot,'Choose connected Location for Fracture '+(i+1),connected.map(q=>opt(q.key,q.t.name||q.key)));
      keys.push(key);
      connected.splice(connected.findIndex(q=>q.key===key),1);
     }
    }
    if(!keys.length)log('No eligible connected Location remains for a Fracture.');
    placeFractures(g,receipt,id,keys,actor,log);
    if(n===1)damageWithVanish(!discard(actor,'fracture-discard','Suffer 1 damage'));
    if(n===2)spawn('E057');
    break;
   }
   case 'EN053':if(n===1){const who=choose('clan-heal','One Hero may recover 1 Health',[...all.map(h=>opt(h)),opt('none','No recovery')]);if(who!=='none')heal(who,1)}break;
   case 'EN054':
    for(const enemy of compactRoadblockRoster(g,n,all.length))spawn(enemy);
    break;
   case 'EN055':{
    if(n===0)break; // Inspect the dormant Sentry. The Lore authority settles that band.
    const firstConstruct=takeFirstCriticalGroup();
    spawn('E055',1,k,unit=>{if(firstConstruct){unit.hp++;unit.max++;}});
    if(n===2)spawn('E059');
    if(n===3)spawn('E055');
    break;
   }
   case 'EN056':{
    if(env.room&&Object.keys(choices).some(key=>key.startsWith('magma-vanish-')))
     throw {error:'Only the Hero wearing the Cloak may choose their Vanish Move.'};
    const context={...ctx,choose,room:env.room,serial};
    const losses=resolvePhoenixHeartDamage(g,p,context),vanish=magmaVanish1061(g,p,losses,context);
    if(vanish.waiting)throw {error:'Wait for '+vanish.waiting.hero+'’s Cloak of Vanishing choice.'};
    magmaVanishMoves1061=vanish.moves;
    if(n>=2)spawn('E061');
    material(actor,null,fire);
    break;
   }
   case 'EN057':{
    const critical=takeFirstCriticalGroup();
    spawn('E062',n===3?2:1,k,unit=>{
     if(critical){unit.max++;unit.hp++;}
     if(n===0)unit.hp-=2;
    });
    if(n>=2)spawn('E063');
    break;
   }
   case 'EN058':if(n===0)status(actor,'Inspired','Until the end of your next turn.');else if(n===1){const answer=choose('heartstone','Choose recovery or cycling',[opt('heal','Recover 2 Health'),opt('cards','Draw 2, then discard 1')]);if(answer==='heal')heal(actor,2);else cycle(actor,2,'heartstone-card')}else {all.forEach(h=>status(h,'Inspired'));if(n===2)spawn('E065');else group(['E063',1],['E065',1])}break;
   case 'EN059':{
    damageWithVanish(perkTrack('c3Instability')>=6);
    if(n===0)gold(15);else materialOrGold([0,25,40,60][n],['','Common','Uncommon','Rare'][n],null,'forge-cache');
    break;
   }
   case 'EN060':case 'EN075':case 'EN090':case 'EN105':{
    const sameChoice=omenDiscardAlternative(p);
    if(sameChoice)resolveOmenDiscards();
    else if(n===1)discard(actor,'omen-'+actor,'No effect');
    else if(n===3){
     all.forEach(h=>remove(h,id==='EN060'?'Inspired':'Guarded'));
     spawn({EN060:'E063',EN075:'E085',EN090:'E104',EN105:'E118'}[id]);
    }
    break;
   }
   case 'EN062':case 'EN066':{
    const quest=g.campaign?.c34Quest;
    const highBlight=perkTrack('c4Blight')>=6&&quest?.id===g.campaign?.currentQuest&&!quest?.flags?.highGroupApplied;
    const enemies=id===fungalBloom?adjustOrdinaryRoster(fungalBloomRosters[n].slice(),all.length,enemy=>enemy==='E069'):
     rotfangPackRoster(n,all.length);
    for(const enemy of enemies)spawn(enemy,1,k,unit=>{
     if(!highBlight)return;
     unit.max=Number(unit.max??unit.maxHp??unit.hp)+1;
     unit.hp=Number(unit.hp)+1;
    });
    if(highBlight)(quest.flags??={}).highGroupApplied=true;
    break;
   }
   case 'EN064':{
    const pressure=Number(g.campaign?.c4Blight)>=6&&g.campaign?.c4FirstCureDistilled!==true;
    const recovery=(n===3?3:2)-Number(pressure);
    if(n===0)heal(hero('spring',`Choose one Hero to recover ${recovery} Health`),recovery);
    else if(n===1)selected('spring-',2).forEach(h=>heal(h,recovery));
    else{
     all.forEach(h=>heal(h,recovery));
     if(n===3){
      const recipients=all.flatMap(hero=>{
       const options=healingSpringOptions(g,hero);
       return options.length?[{hero,options}]:[];
      });
      const waiting=env.room?recipients.filter(({hero})=>!own(env.healingSpringReplies,hero)):[];
      if(waiting.length)return {healingSpring:{recipients:waiting}};
      for(const {hero,options} of recipients){
       const answer=env.room?env.healingSpringReplies?.[hero]:choose('spring-poison-'+hero,`${hero}: remove Poisoned?`,options);
       if(answer==='yes')remove(hero,'Poisoned');
      }
     }
    }
    break;
   }
   case 'EN065':case 'EN080':break;
   case 'EN068':spawn('E076',n===3?2:1);if(n>0)spawn(n===1?'E073':'E075');blightRules()?.registerRite(g,k,'ENC1070-'+receipt);break;
   case 'EN067':if(n===0)inspect(g.pool,2,'Top Locations');else if(n===2){const answer=choose('rootwarden','Remove a Blight Patch or gain 25 Gold',[...(patchTiles().length?[opt('patch','Remove a Blight Patch')]:[]),opt('gold','Gain 25 Gold')]);if(answer==='patch')removePatch();else gold(25)}else{removePatch();const h=hero('rootwarden-hero','Choose a Hero to draw 2, discard 1');cycle(h,2,'rootwarden-discard')}break;
   case 'EN070':
    if(n===1)cycle(actor,2,'memory-discard');
    else if(n===2){for(const h of all)if(!discard(h,'memory-'+h,'Suffer 1 damage'))damage(h,1);}
    else if(n===3)spawn('E083');
    break;
   case 'EN101':
    if(n===1)cycle(actor,2,'memory-discard');
    else if(n===2){
     const canWaive=enemyRules()?.M?.hasPartyQuestItem(g,'LT185'),waiverChoices={},participants=[];
     let ignored=false;
     for(const h of all){
      if(canWaive&&!ignored){
       const waiverKey='mirage-ignore-'+h;
       const selected=choose(waiverKey,'Use LT185 to ignore this cost?',[opt('yes','Ignore'),opt('no','Resolve cost')]);
       waiverChoices[waiverKey]=selected;
       if(selected==='yes'){ignored=true;continue;}
      }
      if(env.room)participants.push(h);
      else if(!discard(h,omenDiscardKey(p,h),'Suffer 1 damage'))damage(h,1);
     }
     if(env.room)resolveOmenDiscards(participants,waiverChoices);
    }else if(n===3)spawn('E110');
    break;
   case 'EN072':{
    damageWithVanish(perkTrack('c4Blight')>=6&&!g.campaign?.c4FirstCureDistilled);
    if(n===0)material(actor,'Common',herb);
    else if(n===1){material(actor,null,herb);gold(15)}
    else materialOrGold(n===2?30:50,n===2?'Uncommon':'Rare',alchemy,'herb-cache');
    break;
   }
   case 'EN074':{
    boon();
    if(g.campaign?.c4FreeSpiritsAllied===true){
     const who=choose('spirit-lanterns-recovery','Free Spirits Allied — one Hero may recover 1 Health',[
      ...all.map(h=>opt(h)),opt('none','Decline recovery'),
     ]);
     if(who!=='none')heal(who,1);
    }
    break;
   }
   case 'EN083':case 'EN102':boon();if(id==='EN083'&&g.campaign?.c5BeaconRestored)marker('Gale',['c56Gale']);if(id==='EN102'&&g.campaign?.c6DawnBeaconRestored)marker('Mirage',['c56Mirage']);break;
   case 'EN076':
    if(n===0)discard(actor,'black-squall-discard');
    else if(n===1)resolvePhoenixHeartDamage(g,p,{choose,log,room:env.room,serial});
    else{
     if(n===3||galeSite(t))routeMarker('Gale','Encounter Deck!I77:J77');
     for(const h of n===3?all:here)damage(h,1,n===3);
    }
    break;
   case 'EN079':{
    const standing=g.campaign?.factionReputation3342?.freewake??g.campaign?.reputation3342?.freewake??0;
    if(Number(standing)<=-3){log('The Freewake Consortium is Hostile. No effect.');break;}
    if(n===0)gold(15);
    else if(n===1){
     const reward=choose('freewake','Choose Gold or inspect Encounters',[opt('gold','Gain 25 Gold'),opt('inspect','Inspect top 2 Encounter cards')]);
     if(reward==='gold')gold(25);else inspect(g.encDeck,2,'Top Encounters');
    }else if(n===2){
     const haveFlood=Object.values(g.tiles).some(tile=>tile.c56Flood);
     const reward=choose('freewake-flood','Remove Flood or gain 30 Gold',[
      ...(haveFlood?[opt('marker','Remove Flood')]:[]),opt('gold','Gain 30 Gold'),
     ]);
     if(reward==='marker')marker('Flood',['c56Flood']);else gold(30);
    }else{
     marker('Flood',['c56Flood']);
     cycle(actor,2,'freewake-discard');
    }
    break;
   }
   case tempestHerald:for(const enemyId of tempestHeraldRoster(n,all.length))spawn(enemyId);break;
   case 'EN084':{
    if(undertow(g))throw {error:'Finish the pending Undertow first.'};
    const row=g[undertowKey]={scope:R.scope(g),round:g.round,actor,serial,receipt,band:n,card:copy(p.card),
     doomtide:Number(g.campaign?.c5Doomtide??2)>=6,targets:n<2?[actor]:all,remaining:{}};
    undertowProgress=undertowMoves(g,row,choices,log,env);
    break;
   }
   case 'EN086':case 'EN098':{
    damageWithVanish(perkTrack(id==='EN086'?'c5Doomtide':'c6Sunfall')>=6&&!S.has(body(g,actor),'Guarded'));
    if(n===0)gold(15);
    else if(n===1){gold(25);material(actor,'Common')}
    else materialOrGold(n===2?40:60,n===2?'Uncommon':'Rare',id==='EN098'&&n===2?rune:null,'wreck-cache');
    break;
   }
   case 'EN089':{
    const standing=g.campaign?.factionReputation3342?.beaconOrder??g.campaign?.reputation3342?.beaconOrder??0;
    const rewardBand=Math.min(3,n+Number(Number(standing)>=3));
    if(rewardBand>n)log('Beacon Order standing improves the reward by one band.');
    if(rewardBand===0)inspect(g.encDeck,1,'Top Encounter');
    else if(rewardBand===1)draw(actor,1);
    else{
     marker('Gale or Flood',['c56Gale','c56Flood']);
     if(rewardBand===3)heal(hero('horizon-heal','Choose one Hero to recover 2 Health'),2);
    }
    break;
   }
   case 'EN091':
    if(n===0)discard(actor,'heat-mirage-discard','No effect');
    else{
     if(n>=2&&!t.c56Mirage){
      const W=g.campaign?.currentQuest==='Q063'?enemyRules():null;
      W?.state(g);
      const ignored=W?.M?.cancelRouteAidMarker(g,{id:receipt,kind:'Mirage',key:k,sourceId:id},log);
      if(!ignored){t.c56Mirage=true;log('Place a Mirage Marker at '+t.name+'.');}
     }
     for(const h of n===3?here:[actor])damage(h,1);
    }
    break;
   case 'EN094':{
    if(Number(g.campaign?.factionReputation3342?.duneWardens||0)<=-3){log('Dune Wardens are Hostile: no effect.');break}
    if(n===0)inspect(g.pool,2,'Top Locations');
    else if(n===1){
     if(choose('warden','Choose Gold or inspect Locations',[opt('gold','Gain 20 Gold'),opt('inspect','Inspect top 3 Locations')])==='gold')gold(20);
     else inspect(g.pool,3,'Top Locations');
    }else if(n===2){
     const have=Object.values(g.tiles).some(tile=>tile.c56Mirage);
     if(choose('warden-mirage','Remove Mirage or gain 35 Gold',[...(have?[opt('marker','Remove Mirage')]:[]),opt('gold','Gain 35 Gold')])==='marker')marker('Mirage',['c56Mirage']);
     else gold(35);
    }else{
     marker('Mirage',['c56Mirage']);
     const recipient=hero('warden-hero','Choose one Hero to draw 2 then discard 1');
     if(!env.room||recipient===actor){cycle(recipient,2,'warden-discard');break}
     if(!env.authoritativeWardenPatrol)throw {wardenPatrol:{recipient}};
     draw(recipient,2);
     const options=discardOptions(recipient);
     if(!options.length)break;
     if(!env.wardenPatrolReply)throw {wardenPatrol:{recipient,options}};
     if(env.wardenPatrolReply.hero!==recipient||!options.some(option=>option.value===env.wardenPatrolReply.discard)){
      throw {error:'Choose one exact card from the selected Hero’s current Warden Patrol hand.'};
     }
     discard(recipient,'warden-discard');
    }
    break;
   }
   case 'EN104':
    if(n===0){resolvePhoenixHeartDamage(g,p,{choose,log,room:env.room,serial});break;}
    if(n===3)routeMarker('Heat','Encounter Deck!J105');
    for(const h of n===1&&all.length>2?selected('starfire-target-',2):n===2?here:all)
     damage(h,1,n===3);
    break;
   case 'EN096':{
    const campaign=g.campaign;
    const covenant=campaign?.c6OasisCovenant===true||campaign?.questStatus?.Q065==='Completed'||
     campaign?.c6OasisCovenantRestored===true;
    const amount=perkTrack('c6Sunfall')>=6&&!covenant?1:2;
    if(n===0)heal(hero('oasis','Choose one Hero'),amount);
    else if(n===1)selected('oasis-',2).forEach(h=>heal(h,amount));
    else for(const h of n===2?here:all){
     if(n===3)heal(h,amount);
     cleanse(h,'oasis-cleanse-'+h,true);
    }
   }break;
   default:throw {error:'Unsupported Encounter.'};
  }
  if(applyValewatchCurfew(g,p,spawned.length,()=>{spawn('E033');return true;}))
   log('Valewatch Curfew adds one Street Cutthroat to this Encounter.');
  applyWarDrums();
  if(id===crossbowsAbove&&spawned.length&&Extra.crownGateSuspicionReinforcement(g,k,env.makeEnemy))
   log('Suspicion sends one Veiled Agent through Crown Gate.');
  const resourceBattle=loreOrEvidence();
  if(id==='EN053'&&!spawned.length)Extra.queueSearch(g,actor,'Clan Memory',serial);
  if(beastEncounter(id)&&(id!=='EN014'||spawned.length)){
   const tags=id===boarCharge?['Giant Boar','Beast',...(n===3?['Wolf']:[])]:
    id==='EN025'?[...new Set(beastmasterPack[n].flatMap(([enemy])=>beastmasterLootTags[enemy]))]:
    id==='EN012'?['Spider','Venomous Beast',...(n===3?['Spider Matriarch']:[])]:
    id==='EN014'?['Cave Bear','Bear','Large Beast','Beast',...(n===3?['Wolf']:[])]:
    id==='EN004'?['Wolf','Beast',...(n>=2?['Dire Wolf']:[])]:
    n===0?['Wolf','Beast']:['Warg','Large Beast','Beast',...(n===2?['Wolf']:[])];
   // Only the resolved Encounter and the roster it created can create this reward.
   (g[beastRewardKey]??={})[receipt]={id:receipt,hero:actor,cardId:id,name:p.card.name,tileKey:k,tags,
    draws:id==='EN012'&&n>=2?2:1,stage:'combat',enemyIds:spawned.map(enemy=>enemy.roomEnemyId),
    ...(id===boarCharge?{defeatedIds:[],card:copy(p.card)}:{}),
    ...(id==='EN025'?{round:g.round}:{})};
   settleBeastRewards(g,{random:env.random||ctx.random});
  }
  if(id===goblinRoadblock&&spawned.length){
   const world=enemyRules(),enemyIds=spawned.map(enemy=>enemy.roomEnemyId);
   const eliteEnemyIds=t.enemies.filter(enemy=>enemyIds.includes(enemy.roomEnemyId3301)&&
    world.C.get(world.enemyId(enemy))?.difficulty==='Elite').map(enemy=>enemy.roomEnemyId3301);
   (g[beastRewardKey]??={})[receipt]={id:receipt,hero:actor,cardId:id,name:p.card.name,tileKey:k,
    stage:'combat',enemyIds,eliteEnemyIds,defeatedIds:[],card:copy(p.card)};
  }
  if(refugeeEscort(p)&&spawned.length){
   (g[beastRewardKey]??={})[receipt]={id:receipt,scope:R.scope(g),token:'ENC1070-'+receipt,
    hero:actor,cardId:id,name:p.card.name,tileKey:k,reputation:n===2?1:2,stage:'combat',
    defeatedIds:[],enemyIds:spawned.map(enemy=>enemy.roomEnemyId),card:copy(p.card)};
  }
  if(id===tempestHerald&&spawned.length){
   (g[beastRewardKey]??={})[receipt]={id:receipt,hero:actor,cardId:id,name:p.card.name,tileKey:k,
    tags:['Tempest Herald','Storm','Coast'],draws:1,stage:'combat',defeatedIds:[],
    enemyIds:spawned.map(enemy=>enemy.roomEnemyId),card:copy(p.card)};
  }
  if(partyVictoryReward(id)&&spawned.length){
   const enemyIds=spawned.map(enemy=>enemy.roomEnemyId),tags=[p.card.name];
   for(const enemy of t.enemies.filter(unit=>enemyIds.includes(unit.roomEnemyId3301)))
    tags.push(enemy.name,...[enemy.traits].flat().flatMap(value=>String(value||'').split(';').map(tag=>tag.trim())));
   (g[beastRewardKey]??={})[receipt]={id:receipt,hero:actor,cardId:id,name:p.card.name,tileKey:k,
    ...(id===fungalBloom?{scope:R.scope(g)}:{}),tags,draws:1,stage:'combat',defeatedIds:[],enemyIds,card:copy(p.card)};
  }
  if(spawned.length){g.activeEncounter320={token:'ENC1070-'+receipt,id,name:p.card.name,severity:Number(p.severity??p.roll),origin:copy(origin),reward:p.card.reward,failure:p.card.failure}}
  if(masterCraft)masterCraft.finish(g,p,spawned.length?g.activeEncounter320.token:null);
  const heldCrossing=id==='EN021'&&n===3&&spawned.length>0;
  const heldCombatCard=spawned.length>0&&(id===arrowsFromTrees||id===shamanicTotem||id===wolfRiderSweep||id===crossbowsAbove||id===quietCrownCell||id===saboteursCache||id===sewerStalker||id==='EN090'||heldCrossing);
  if(spawned.length&&(id==='EN007'||arrowsOfDead(id)||heldCombatCard)){
   const enemyIds=spawned.map(enemy=>enemy.roomEnemyId);
   const cartLootTags=id==='EN007'?t.enemies.filter(enemy=>enemyIds.includes(enemy.roomEnemyId3301))
    .map(enemy=>burningCartLootTagByEnemy[enemyRules().enemyId(enemy)]).filter(Boolean):null;
   (g[hazardCombatKey]??={})[receipt]={id:receipt,scope:R.scope(g),token:'ENC1070-'+receipt,cardId:id,name:p.card.name,
    hero:actor,tileKey:k,serial,firstVisitTileKey:p.firstVisitTileKey||null,
    tags:String(p.card.terrain||'').split(';').map(tag=>tag.trim()),round:g.round,stage:'combat',
    enemyIds,...(cartLootTags?{burningCartLootTags:cartLootTags}:{}),
    ...(arrowsOfDead(id)||id===sewerStalker?{severity:Number(p.severity??p.roll)}:{}),
    ...(id===sewerStalker?{defeatedIds:[]}:{}),
    ...(id===saboteursCache?{defeatedIds:[],equipmentReward:cacheEquipment||null}:{}),
    ...(heldCombatCard?{card:copy(p.card)}:{})};
  }
  g.encounterEffectReceipts1070[receipt]=placedRouteMarker||id==='EN091'&&n>=2?{id,tileKey:k,locationId:t.id}:true;
  g.mechanics33621??={heroes:{}};g.mechanics33621.encounterSerial=Math.max(Number(g.mechanics33621.encounterSerial||0),serial);
  const heldMirageCity=id==='EN101'&&resourceBattle.registered;
  const heldRewardCard=spawned.length>0&&(needsBoundDefeats(id)||scoutPatrol()?.handles(id));
  const heldWarDrums=id==='EN016'&&(n===1||n===2);
  if(!undertowProgress?.continuing&&!heldCombatCard&&!guardedMerchant?.pending&&!heldRewardCard&&!heldWarDrums&&!heldMirageCity){
   const discarded=copy(p.card);
   if(wagonFollowUpSuppressed1061)delete discarded.firstVisitCacheDraw1061;
   (g.encDiscard??=[]).push(discarded);
  }
  if(p.firstVisitTileKey&&g.tiles[p.firstVisitTileKey])g.tiles[p.firstVisitTileKey].visited=true;
  const logRows=g.adventureLog??=[];for(const m of messages)logRows.unshift(id+' '+p.card.name+': '+m);if(logRows.length>1000)logRows.length=1000;
  return {game:g,result:{changed:true,resourceChanged:true,heroChanged:true,fullStateChanged:true,combatChanged:spawned.length>0,spawned,messages,...(cloakVanishMove1061?{cloakVanishMove1061}:{}),...(magmaVanishMoves1061?.length?{magmaVanishMoves1061}:{}),...(undertowProgress?{undertow:undertowProgress}:{}),...(guardedMerchant?{guardedMerchant}:{}),...(tollPaid?{tollPaid}:{}),...(standaloneWagon?{standaloneWagon:true}:{}),...(wagonFollowUpSuppressed1061?{wagonFollowUpSuppressed1061:true}:{}),...(actionCost?{actionCost}:{}),firstVisitTileKey:p.firstVisitTileKey||null,...(dragonHoard?{[dragonHoardField]:dragonHoard}:{})}};
 }catch(err){
  if(err?.choice)return {choice:err.choice};
  if(err?.wardenPatrol)return {wardenPatrol:err.wardenPatrol};
  if(err?.crownWhispers)return {crownWhispers:err.crownWhispers};
  return {error:err?.error||String(err?.message||err)};
 }
}
return {supports,supported,resolve,fungalBloomRecovery,refugeeEscort,retreatRefugeeEscort,goblinRoadblockTravel,goblinRoadblockBattles,valewatchCurfewReady,applyValewatchCurfew,scoutCount,managesCombatReward,materialVictoryReward,partyLootReward,partyVictoryReward,partyVictoryTerrain,recordEncounterDefeats,arrowsOfDead,armedArrows,arrowsMove,arrowsMoveState,applyArrowsMoveState,settleArrowsMove,recordArrowsMove,arrowsReactions,arrowsReactionChoices,applyArrowsReaction,settleLyraTrailFirstVisit,arrowsEvasiveChoices,applyArrowsEvasive,sewerLootReward,heatMiragePressure,regionalHazardCard,canonicalRegionalHazard,protectedHazard,hazardOwnerOptions,recordHazardOwnerChoice,hazardCombatActive,hazardCombatOwns,settleCacheTeardown,cacheEquipmentFinite,cacheEquipmentDisposals,recordCacheEquipmentDisposals,pendingWolfRiderSweep,wolfRiderActivated,recordWolfRiderActivation,preserveWolfRiderActivations,preserveForestShrine,setupForestShrine,shamanicTotemAttack,markShamanicTotemAttack,preserveShamanicTotemAttack,settleHazardCombat,blocksSearchReward,hazardBlocksFirstVisit,hazardFollowUp,hazardFollowUpHero,completeHazardFollowUp,regionalPressure,pressureModifier,pressureLabel,phoenixHeartEncounter,wardenPatrolPrivateKey,crownWhispersPrivateKey,omenDiscardAlternative,omenDiscardKey,floodedPassagePrivateKey,floodedPassageOptions,healingSpringPrivateKey,undertow,undertowWaiting,continueUndertow,applyUndertowDamage,LOOT,lootLocationTags,forgottenKingCrownSource,availableFirstKingCrown,takeFirstKingCrown,preserveFirstKingCrown,preserve,hazardsAt,setupDeepRoadFractures,revealDeepRoadFracture,deepRoadFracturePending,deepRoadFractureSite,tax,settleMoveTax,hazardClearRewardOptions1070,clearHazard,moveHazard,dragonHoardField,settleDragonHoard,preserveDragonHoard,preservePhoenixHeart,dragonHoardEncounterReady,beastEncounter,beastRewardKey,beastCombatActive,wolfPackConsumables,wolfPackEncounter,pendingWolfPackLoss,beginWolfPackLoss,recordWolfPackLoss,preserveWolfPackLosses,discardWolfPackConsumable,wolfPackWitnessField,wolfPackDiscardOp,settleBeastRewards,claimBeastReward,beastRewardOffers,spiderWebs,clearSpiderWebs,locationLootFilter};
});
