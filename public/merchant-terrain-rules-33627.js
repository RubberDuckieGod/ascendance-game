// Printed merchant privileges and equipped Sure Footing, shared by solo and room play.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ascMerchantTerrainRules33627=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const CATALOG={"equipment:EQ001":{"id":"EQ001","name":"Rusted Shortsword","rarity":"Common","value":"15 Gold","type":"Weapon","slot":"Weapon","family":"Sword"},"equipment:EQ002":{"id":"EQ002","name":"Iron Shortsword","rarity":"Common","value":"40 Gold","type":"Weapon","slot":"Weapon","family":"Sword"},"equipment:EQ003":{"id":"EQ003","name":"Iron Longsword","rarity":"Common","value":"50 Gold","type":"Weapon","slot":"Weapon","family":"Sword"},"equipment:EQ004":{"id":"EQ004","name":"Steel Longsword","rarity":"Uncommon","value":"125 Gold","type":"Weapon","slot":"Weapon","family":"Sword"},"equipment:EQ005":{"id":"EQ005","name":"Knight's Longsword","rarity":"Rare","value":"335 Gold","type":"Weapon","slot":"Weapon","family":"Sword"},"equipment:EQ006":{"id":"EQ006","name":"Flaming Longsword","rarity":"Epic","value":"560 Gold","type":"Weapon","slot":"Weapon","family":"Sword"},"equipment:EQ007":{"id":"EQ007","name":"Vampiric Longsword","rarity":"Epic","value":"560 Gold","type":"Weapon","slot":"Weapon","family":"Sword"},"equipment:EQ008":{"id":"EQ008","name":"Dragonsteel Longsword","rarity":"Legendary","value":"Priceless","type":"Weapon","slot":"Weapon","family":"Sword"},"equipment:EQ009":{"id":"EQ009","name":"Defender's Bastard Sword","rarity":"Rare","value":"335 Gold","type":"Weapon","slot":"Weapon","family":"Sword"},"equipment:EQ010":{"id":"EQ010","name":"Duelist's Rapier","rarity":"Rare","value":"300 Gold","type":"Weapon","slot":"Weapon","family":"Sword"},"equipment:EQ011":{"id":"EQ011","name":"Greatsword of the Vanguard","rarity":"Epic","value":"600 Gold","type":"Weapon","slot":"Weapon","family":"Sword"},"equipment:EQ012":{"id":"EQ012","name":"Blade of Ascendance","rarity":"Legendary Artifact","value":"Artifact","type":"Weapon","slot":"Weapon","family":"Sword"},"equipment:EQ013":{"id":"EQ013","name":"Woodcutter's Axe","rarity":"Common","value":"30 Gold","type":"Weapon","slot":"Weapon","family":"Axe"},"equipment:EQ014":{"id":"EQ014","name":"Iron Hand Axe","rarity":"Common","value":"55 Gold","type":"Weapon","slot":"Weapon","family":"Axe"},"equipment:EQ015":{"id":"EQ015","name":"Steel Battle Axe","rarity":"Uncommon","value":"140 Gold","type":"Weapon","slot":"Weapon","family":"Axe"},"equipment:EQ016":{"id":"EQ016","name":"Berserker's Greataxe","rarity":"Rare","value":"300 Gold","type":"Weapon","slot":"Weapon","family":"Axe"},"equipment:EQ017":{"id":"EQ017","name":"Executioner's Axe","rarity":"Rare","value":"325 Gold","type":"Weapon","slot":"Weapon","family":"Axe"},"equipment:EQ018":{"id":"EQ018","name":"Stormcleaver","rarity":"Epic","value":"600 Gold","type":"Weapon","slot":"Weapon","family":"Axe"},"equipment:EQ019":{"id":"EQ019","name":"Bloodletter Axe","rarity":"Epic","value":"525 Gold","type":"Weapon","slot":"Weapon","family":"Axe"},"equipment:EQ020":{"id":"EQ020","name":"Worldsplitter","rarity":"Legendary Artifact","value":"Artifact","type":"Weapon","slot":"Weapon","family":"Axe"},"equipment:EQ021":{"id":"EQ021","name":"Iron Mace","rarity":"Common","value":"45 Gold","type":"Weapon","slot":"Weapon","family":"Mace"},"equipment:EQ022":{"id":"EQ022","name":"Steel Warhammer","rarity":"Uncommon","value":"160 Gold","type":"Weapon","slot":"Weapon","family":"Hammer"},"equipment:EQ023":{"id":"EQ023","name":"Maul of the Mountain","rarity":"Rare","value":"325 Gold","type":"Weapon","slot":"Weapon","family":"Hammer"},"equipment:EQ024":{"id":"EQ024","name":"Blessed Morningstar","rarity":"Rare","value":"300 Gold","type":"Weapon","slot":"Weapon","family":"Morningstar"},"equipment:EQ025":{"id":"EQ025","name":"Skullcrusher","rarity":"Epic","value":"630 Gold","type":"Weapon","slot":"Weapon","family":"Warhammer"},"equipment:EQ026":{"id":"EQ026","name":"Hammer of Justice","rarity":"Epic","value":"600 Gold","type":"Weapon","slot":"Weapon","family":"Warhammer"},"equipment:EQ027":{"id":"EQ027","name":"Titan's Maul","rarity":"Legendary","value":"Artifact","type":"Weapon","slot":"Weapon","family":"Maul"},"equipment:EQ028":{"id":"EQ028","name":"Relic of the First Forge","rarity":"Legendary Artifact","value":"Artifact","type":"Weapon","slot":"Weapon","family":"Hammer"},"equipment:EQ029":{"id":"EQ029","name":"Iron Spear","rarity":"Common","value":"40 Gold","type":"Weapon","slot":"Weapon","family":"Spear"},"equipment:EQ030":{"id":"EQ030","name":"Steel Spear","rarity":"Uncommon","value":"140 Gold","type":"Weapon","slot":"Weapon","family":"Spear"},"equipment:EQ031":{"id":"EQ031","name":"Pike of the Watch","rarity":"Rare","value":"335 Gold","type":"Weapon","slot":"Weapon","family":"Pike"},"equipment:EQ032":{"id":"EQ032","name":"Halberd of the Vanguard","rarity":"Rare","value":"325 Gold","type":"Weapon","slot":"Weapon","family":"Halberd"},"equipment:EQ033":{"id":"EQ033","name":"Dragon Lance","rarity":"Epic","value":"630 Gold","type":"Weapon","slot":"Weapon","family":"Lance"},"equipment:EQ034":{"id":"EQ034","name":"Trident of the Tides","rarity":"Epic","value":"525 Gold","type":"Weapon","slot":"Weapon","family":"Trident"},"equipment:EQ035":{"id":"EQ035","name":"Glaive of the Eclipse","rarity":"Legendary","value":"Artifact","type":"Weapon","slot":"Weapon","family":"Glaive"},"equipment:EQ036":{"id":"EQ036","name":"Spear of the First King","rarity":"Legendary Artifact","value":"Artifact","type":"Weapon","slot":"Weapon","family":"Spear"},"equipment:EQ037":{"id":"EQ037","name":"Iron Dagger","rarity":"Common","value":"25 Gold","type":"Weapon","slot":"Weapon","family":"Dagger"},"equipment:EQ038":{"id":"EQ038","name":"Steel Dagger","rarity":"Uncommon","value":"165 Gold","type":"Weapon","slot":"Weapon","family":"Dagger"},"equipment:EQ039":{"id":"EQ039","name":"Assassin's Dirk","rarity":"Rare","value":"335 Gold","type":"Weapon","slot":"Weapon","family":"Dagger"},"equipment:EQ040":{"id":"EQ040","name":"Venomfang","rarity":"Epic","value":"560 Gold","type":"Weapon","slot":"Weapon","family":"Dagger"},"equipment:EQ041":{"id":"EQ041","name":"Twinfang Blades","rarity":"Epic","value":"630 Gold","type":"Weapon","slot":"Weapon","family":"Daggers"},"equipment:EQ042":{"id":"EQ042","name":"Shadowfang","rarity":"Epic","value":"600 Gold","type":"Weapon","slot":"Weapon","family":"Dagger"},"equipment:EQ043":{"id":"EQ043","name":"King's Mercy","rarity":"Legendary","value":"Artifact","type":"Weapon","slot":"Weapon","family":"Dagger"},"equipment:EQ044":{"id":"EQ044","name":"Night's Whisper","rarity":"Legendary Artifact","value":"Artifact","type":"Weapon","slot":"Weapon","family":"Dagger"},"equipment:EQ045":{"id":"EQ045","name":"Hunting Bow","rarity":"Common","value":"45 Gold","type":"Weapon","slot":"Weapon","family":"Bow"},"equipment:EQ046":{"id":"EQ046","name":"Longbow","rarity":"Common","value":"95 Gold","type":"Weapon","slot":"Weapon","family":"Bow"},"equipment:EQ047":{"id":"EQ047","name":"Elven Longbow","rarity":"Rare","value":"335 Gold","type":"Weapon","slot":"Weapon","family":"Bow"},"equipment:EQ048":{"id":"EQ048","name":"Recurve Bow","rarity":"Rare","value":"325 Gold","type":"Weapon","slot":"Weapon","family":"Bow"},"equipment:EQ049":{"id":"EQ049","name":"Storm Bow","rarity":"Epic","value":"630 Gold","type":"Weapon","slot":"Weapon","family":"Bow"},"equipment:EQ050":{"id":"EQ050","name":"Phoenix Bow","rarity":"Epic","value":"600 Gold","type":"Weapon","slot":"Weapon","family":"Bow"},"equipment:EQ051":{"id":"EQ051","name":"Starfall Longbow","rarity":"Legendary","value":"Artifact","type":"Weapon","slot":"Weapon","family":"Bow"},"equipment:EQ052":{"id":"EQ052","name":"Bow of the World Tree","rarity":"Legendary Artifact","value":"Artifact","type":"Weapon","slot":"Weapon","family":"Bow"},"equipment:EQ053":{"id":"EQ053","name":"Light Crossbow","rarity":"Common","value":"60 Gold","type":"Weapon","slot":"Weapon","family":"Crossbow"},"equipment:EQ054":{"id":"EQ054","name":"Heavy Crossbow","rarity":"Uncommon","value":"170 Gold","type":"Weapon","slot":"Weapon","family":"Crossbow"},"equipment:EQ055":{"id":"EQ055","name":"Repeating Crossbow","rarity":"Rare","value":"325 Gold","type":"Weapon","slot":"Weapon","family":"Crossbow"},"equipment:EQ056":{"id":"EQ056","name":"Sniper Crossbow","rarity":"Rare","value":"375 Gold","type":"Weapon","slot":"Weapon","family":"Crossbow"},"equipment:EQ057":{"id":"EQ057","name":"Explosive Crossbow","rarity":"Epic","value":"630 Gold","type":"Weapon","slot":"Weapon","family":"Crossbow"},"equipment:EQ058":{"id":"EQ058","name":"Arcane Ballista","rarity":"Epic","value":"625 Gold","type":"Weapon","slot":"Weapon","family":"Crossbow"},"equipment:EQ059":{"id":"EQ059","name":"Dragonkiller Crossbow","rarity":"Legendary","value":"Artifact","type":"Weapon","slot":"Weapon","family":"Crossbow"},"equipment:EQ060":{"id":"EQ060","name":"Heaven's Judgment","rarity":"Legendary Artifact","value":"Artifact","type":"Weapon","slot":"Weapon","family":"Crossbow"},"equipment:EQ061":{"id":"EQ061","name":"Apprentice's Staff","rarity":"Common","value":"50 Gold","type":"Weapon","slot":"Weapon","family":"Staff"},"equipment:EQ062":{"id":"EQ062","name":"Staff of Embers","rarity":"Uncommon","value":"180 Gold","type":"Weapon","slot":"Weapon","family":"Staff"},"equipment:EQ063":{"id":"EQ063","name":"Staff of Frost","rarity":"Rare","value":"300 Gold","type":"Weapon","slot":"Weapon","family":"Staff"},"equipment:EQ064":{"id":"EQ064","name":"Stormcaller's Staff","rarity":"Rare","value":"350 Gold","type":"Weapon","slot":"Weapon","family":"Staff"},"equipment:EQ065":{"id":"EQ065","name":"Staff of Renewal","rarity":"Epic","value":"630 Gold","type":"Weapon","slot":"Weapon","family":"Staff"},"equipment:EQ066":{"id":"EQ066","name":"Staff of the Ancient Grove","rarity":"Epic","value":"600 Gold","type":"Weapon","slot":"Weapon","family":"Staff"},"equipment:EQ067":{"id":"EQ067","name":"Archmage's Staff","rarity":"Legendary","value":"Artifact","type":"Weapon","slot":"Weapon","family":"Staff"},"equipment:EQ068":{"id":"EQ068","name":"Worldheart Staff","rarity":"Legendary Artifact","value":"Artifact","type":"Weapon","slot":"Weapon","family":"Staff"},"equipment:EQ069":{"id":"EQ069","name":"Apprentice's Wand","rarity":"Common","value":"40 Gold","type":"Weapon","slot":"Weapon","family":"Wand"},"equipment:EQ070":{"id":"EQ070","name":"Wand of Sparks","rarity":"Uncommon","value":"160 Gold","type":"Weapon","slot":"Weapon","family":"Wand"},"equipment:EQ071":{"id":"EQ071","name":"Wand of Illusions","rarity":"Rare","value":"300 Gold","type":"Weapon","slot":"Weapon","family":"Wand"},"equipment:EQ072":{"id":"EQ072","name":"Wand of Shadows","rarity":"Rare","value":"350 Gold","type":"Weapon","slot":"Weapon","family":"Wand"},"equipment:EQ073":{"id":"EQ073","name":"Wand of Curses","rarity":"Epic","value":"630 Gold","type":"Weapon","slot":"Weapon","family":"Wand"},"equipment:EQ074":{"id":"EQ074","name":"Wand of Time","rarity":"Epic","value":"650 Gold","type":"Weapon","slot":"Weapon","family":"Wand"},"equipment:EQ075":{"id":"EQ075","name":"Wand of the Phoenix","rarity":"Legendary","value":"Artifact","type":"Weapon","slot":"Weapon","family":"Wand"},"equipment:EQ076":{"id":"EQ076","name":"Scepter of Ascendance","rarity":"Mythic Artifact","value":"Unique Artifact","type":"Weapon","slot":"Weapon","family":"Wand / Scepter"},"equipment:EQ077":{"id":"EQ077","name":"Wooden Buckler","rarity":"Common","value":"25 Gold","type":"Shield","slot":"Shield","family":"Shield"},"equipment:EQ078":{"id":"EQ078","name":"Iron Shield","rarity":"Common","value":"70 Gold","type":"Shield","slot":"Shield","family":"Shield"},"equipment:EQ079":{"id":"EQ079","name":"Tower Shield","rarity":"Uncommon","value":"175 Gold","type":"Shield","slot":"Shield","family":"Shield"},"equipment:EQ080":{"id":"EQ080","name":"Spiked Shield","rarity":"Rare","value":"335 Gold","type":"Shield","slot":"Shield","family":"Shield"},"equipment:EQ081":{"id":"EQ081","name":"Padded Gambeson","rarity":"Common","value":"35 Gold","type":"Armor","slot":"Armor","family":"Light Armor"},"equipment:EQ082":{"id":"EQ082","name":"Leather Jerkin","rarity":"Common","value":"60 Gold","type":"Armor","slot":"Armor","family":"Light Armor"},"equipment:EQ083":{"id":"EQ083","name":"Studded Leather","rarity":"Uncommon","value":"140 Gold","type":"Armor","slot":"Armor","family":"Light Armor"},"equipment:EQ084":{"id":"EQ084","name":"Shadowleather Coat","rarity":"Rare","value":"300 Gold","type":"Armor","slot":"Armor","family":"Light Armor"},"equipment:EQ085":{"id":"EQ085","name":"Warden's Hide","rarity":"Epic","value":"560 Gold","type":"Armor","slot":"Armor","family":"Light Armor"},"equipment:EQ086":{"id":"EQ086","name":"Chain Shirt","rarity":"Common","value":"90 Gold","type":"Armor","slot":"Armor","family":"Medium Armor"},"equipment:EQ087":{"id":"EQ087","name":"Scale Mail","rarity":"Uncommon","value":"185 Gold","type":"Armor","slot":"Armor","family":"Medium Armor"},"equipment:EQ088":{"id":"EQ088","name":"Goblinbreaker Mail","rarity":"Rare","value":"325 Gold","type":"Armor","slot":"Armor","family":"Medium Armor"},"equipment:EQ089":{"id":"EQ089","name":"Blessed Chain","rarity":"Rare","value":"350 Gold","type":"Armor","slot":"Armor","family":"Medium Armor"},"equipment:EQ090":{"id":"EQ090","name":"Stormwoven Mail","rarity":"Epic","value":"560 Gold","type":"Armor","slot":"Armor","family":"Medium Armor"},"equipment:EQ091":{"id":"EQ091","name":"Iron Plate","rarity":"Uncommon","value":"225 Gold","type":"Armor","slot":"Armor","family":"Heavy Armor"},"equipment:EQ092":{"id":"EQ092","name":"Knight's Plate","rarity":"Rare","value":"335 Gold","type":"Armor","slot":"Armor","family":"Heavy Armor"},"equipment:EQ093":{"id":"EQ093","name":"Fortress Plate","rarity":"Epic","value":"650 Gold","type":"Armor","slot":"Armor","family":"Heavy Armor"},"equipment:EQ094":{"id":"EQ094","name":"Dragonhide Cuirass","rarity":"Legendary","value":"Artifact","type":"Armor","slot":"Armor","family":"Heavy Armor"},"equipment:EQ095":{"id":"EQ095","name":"Robes of the Adept","rarity":"Common","value":"55 Gold","type":"Armor","slot":"Armor","family":"Robes"},"equipment:EQ096":{"id":"EQ096","name":"Runed Battlerobes","rarity":"Rare","value":"325 Gold","type":"Armor","slot":"Armor","family":"Robes"},"equipment:EQ097":{"id":"EQ097","name":"Amulet of Vigor","rarity":"Common","value":"65 Gold","type":"Accessory","slot":"Accessory","family":"Amulet"},"equipment:EQ098":{"id":"EQ098","name":"Traveler's Charm","rarity":"Common","value":"50 Gold","type":"Accessory","slot":"Accessory","family":"Charm"},"equipment:EQ099":{"id":"EQ099","name":"Band of Recovery","rarity":"Uncommon","value":"150 Gold","type":"Accessory","slot":"Accessory","family":"Ring"},"equipment:EQ100":{"id":"EQ100","name":"Scout's Compass","rarity":"Uncommon","value":"175 Gold","type":"Accessory","slot":"Accessory","family":"Tool"},"equipment:EQ101":{"id":"EQ101","name":"Goblin Fang Talisman","rarity":"Uncommon","value":"160 Gold","type":"Accessory","slot":"Accessory","family":"Talisman"},"equipment:EQ102":{"id":"EQ102","name":"Ring of Guarding","rarity":"Rare","value":"300 Gold","type":"Accessory","slot":"Accessory","family":"Ring"},"equipment:EQ103":{"id":"EQ103","name":"Lantern of True Paths","rarity":"Rare","value":"325 Gold","type":"Accessory","slot":"Accessory","family":"Relic"},"equipment:EQ104":{"id":"EQ104","name":"Hunter's Quiver","rarity":"Rare","value":"335 Gold","type":"Accessory","slot":"Accessory","family":"Quiver"},"equipment:EQ105":{"id":"EQ105","name":"Consecrated Rosary","rarity":"Rare","value":"300 Gold","type":"Accessory","slot":"Accessory","family":"Holy Symbol"},"equipment:EQ106":{"id":"EQ106","name":"Arcane Lens","rarity":"Rare","value":"325 Gold","type":"Accessory","slot":"Accessory","family":"Focus"},"equipment:EQ107":{"id":"EQ107","name":"Belt of the Vanguard","rarity":"Epic","value":"560 Gold","type":"Accessory","slot":"Accessory","family":"Belt"},"equipment:EQ108":{"id":"EQ108","name":"Cloak of Vanishing","rarity":"Epic","value":"630 Gold","type":"Accessory","slot":"Accessory","family":"Cloak"},"equipment:EQ109":{"id":"EQ109","name":"Crown of Resolve","rarity":"Legendary","value":"Artifact","type":"Accessory","slot":"Accessory","family":"Headgear"},"equipment:EQ110":{"id":"EQ110","name":"Relic of Ascendance","rarity":"Mythic Artifact","value":"Unique Artifact","type":"Accessory","slot":"Accessory","family":"Relic"},"equipment:EQ111":{"id":"EQ111","name":"Militia Spear","rarity":"Common","value":"45 Gold","type":"Weapon","slot":"Weapon","family":"Spear"},"equipment:EQ112":{"id":"EQ112","name":"Goblin-Cleaver Falchion","rarity":"Uncommon","value":"165 Gold","type":"Weapon","slot":"Weapon","family":"Sword"},"equipment:EQ113":{"id":"EQ113","name":"Watchtower Longbow","rarity":"Uncommon","value":"190 Gold","type":"Weapon","slot":"Weapon","family":"Bow"},"equipment:EQ114":{"id":"EQ114","name":"Warg-Hunter Crossbow","rarity":"Rare","value":"340 Gold","type":"Weapon","slot":"Weapon","family":"Crossbow"},"equipment:EQ115":{"id":"EQ115","name":"Sunhammer","rarity":"Rare","value":"375 Gold","type":"Weapon","slot":"Weapon","family":"Hammer"},"equipment:EQ116":{"id":"EQ116","name":"Arcane Channeling Staff","rarity":"Rare","value":"335 Gold","type":"Weapon","slot":"Weapon","family":"Staff"},"equipment:EQ117":{"id":"EQ117","name":"Captain's Warblade","rarity":"Epic","value":"630 Gold","type":"Weapon","slot":"Weapon","family":"Sword"},"equipment:EQ118":{"id":"EQ118","name":"Nightglass Daggers","rarity":"Epic","value":"630 Gold","type":"Weapon","slot":"Weapon","family":"Daggers"},"equipment:EQ119":{"id":"EQ119","name":"Ashen Wardblade","rarity":"Legendary","value":"Artifact","type":"Weapon","slot":"Weapon","family":"Sword"},"equipment:EQ120":{"id":"EQ120","name":"Starfall Staff","rarity":"Legendary","value":"Artifact","type":"Weapon","slot":"Weapon","family":"Staff"},"equipment:EQ121":{"id":"EQ121","name":"Ember Wand","rarity":"Common","value":"50 Gold","type":"Weapon","slot":"Weapon","family":"Wand"},"equipment:EQ122":{"id":"EQ122","name":"Storm Wand","rarity":"Common","value":"50 Gold","type":"Weapon","slot":"Weapon","family":"Wand"},"equipment:EQ123":{"id":"EQ123","name":"Hexwood Wand","rarity":"Common","value":"50 Gold","type":"Weapon","slot":"Weapon","family":"Wand"},"equipment:EQ124":{"id":"EQ124","name":"Oak Quarterstaff","rarity":"Common","value":"40 Gold","type":"Weapon","slot":"Weapon","family":"Staff"},"equipment:EQ125":{"id":"EQ125","name":"Initiate's Scepter","rarity":"Common","value":"50 Gold","type":"Weapon","slot":"Weapon","family":"Scepter"},"equipment:EQ126":{"id":"EQ126","name":"Hunter's Shortbow","rarity":"Common","value":"45 Gold","type":"Weapon","slot":"Weapon","family":"Bow"},"equipment:EQ127":{"id":"EQ127","name":"Longbow","rarity":"Common","value":"60 Gold","type":"Weapon","slot":"Weapon","family":"Bow"},"equipment:EQ128":{"id":"EQ128","name":"Scout's Crossbow","rarity":"Common","value":"50 Gold","type":"Weapon","slot":"Weapon","family":"Crossbow"},"equipment:EQ129":{"id":"EQ129","name":"Iron Greatsword","rarity":"Common","value":"65 Gold","type":"Weapon","slot":"Weapon","family":"Sword"},"equipment:EQ130":{"id":"EQ130","name":"Raider's Greataxe","rarity":"Common","value":"60 Gold","type":"Weapon","slot":"Weapon","family":"Axe"},"equipment:EQ131":{"id":"EQ131","name":"Smith's Hammer","rarity":"Common","value":"45 Gold","type":"Weapon","slot":"Weapon","family":"Hammer"},"equipment:EQ132":{"id":"EQ132","name":"Fighting Spear","rarity":"Common","value":"45 Gold","type":"Weapon","slot":"Weapon","family":"Spear"},"equipment:EQ133":{"id":"EQ133","name":"Duelist's Foil","rarity":"Common","value":"50 Gold","type":"Weapon","slot":"Weapon","family":"Sword"},"equipment:EQ134":{"id":"EQ134","name":"Balanced Daggers","rarity":"Common","value":"50 Gold","type":"Weapon","slot":"Weapon","family":"Daggers"},"equipment:EQ135":{"id":"EQ135","name":"Initiate's Robes","rarity":"Common","value":"40 Gold","type":"Armor","slot":"Armor","family":"Robes"},"equipment:EQ136":{"id":"EQ136","name":"Channeler's Robes","rarity":"Common","value":"50 Gold","type":"Armor","slot":"Armor","family":"Robes"},"equipment:EQ137":{"id":"EQ137","name":"Hardened Hide","rarity":"Common","value":"65 Gold","type":"Armor","slot":"Armor","family":"Medium Armor"},"equipment:EQ138":{"id":"EQ138","name":"Brigandine Vest","rarity":"Common","value":"70 Gold","type":"Armor","slot":"Armor","family":"Medium Armor"},"equipment:EQ139":{"id":"EQ139","name":"Apprentice Focus","rarity":"Common","value":"55 Gold","type":"Accessory","slot":"Accessory","family":"Focus"},"equipment:EQ140":{"id":"EQ140","name":"Ember Charm","rarity":"Common","value":"50 Gold","type":"Accessory","slot":"Accessory","family":"Charm"},"equipment:EQ141":{"id":"EQ141","name":"Carved Totem","rarity":"Common","value":"50 Gold","type":"Accessory","slot":"Accessory","family":"Totem"},"equipment:EQ142":{"id":"EQ142","name":"Pilgrim's Holy Symbol","rarity":"Common","value":"50 Gold","type":"Accessory","slot":"Accessory","family":"Holy Symbol"},"equipment:EQ143":{"id":"EQ143","name":"Duelist's Token","rarity":"Common","value":"50 Gold","type":"Accessory","slot":"Accessory","family":"Charm"},"equipment:EQ144":{"id":"EQ144","name":"Field Toolkit","rarity":"Common","value":"55 Gold","type":"Accessory","slot":"Accessory","family":"Tool"},"loot:LT001":{"id":"LT001","name":"Minor Healing Potion","rarity":"Common","value":20,"quest":false,"stack":3,"consumable":true},"loot:LT002":{"id":"LT002","name":"Healing Potion","rarity":"Common","value":35,"quest":false,"stack":3,"consumable":true},"loot:LT003":{"id":"LT003","name":"Greater Healing Potion","rarity":"Uncommon","value":60,"quest":false,"stack":2,"consumable":true},"loot:LT004":{"id":"LT004","name":"Bandage Roll","rarity":"Common","value":10,"quest":false,"stack":4,"consumable":true},"loot:LT005":{"id":"LT005","name":"Antidote","rarity":"Common","value":15,"quest":false,"stack":3,"consumable":true},"loot:LT006":{"id":"LT006","name":"Burn Salve","rarity":"Common","value":15,"quest":false,"stack":3,"consumable":true},"loot:LT007":{"id":"LT007","name":"Restorative Tonic","rarity":"Uncommon","value":35,"quest":false,"stack":2,"consumable":true},"loot:LT008":{"id":"LT008","name":"Smelling Salts","rarity":"Uncommon","value":30,"quest":false,"stack":2,"consumable":true},"loot:LT009":{"id":"LT009","name":"Focus Tonic","rarity":"Uncommon","value":35,"quest":false,"stack":2,"consumable":true},"loot:LT010":{"id":"LT010","name":"Guarding Draught","rarity":"Uncommon","value":35,"quest":false,"stack":2,"consumable":true},"loot:LT011":{"id":"LT011","name":"Stamina Draught","rarity":"Rare","value":60,"quest":false,"stack":1,"consumable":true},"loot:LT012":{"id":"LT012","name":"Traveler's Rations","rarity":"Common","value":10,"quest":false,"stack":4,"consumable":true},"loot:LT013":{"id":"LT013","name":"Herbal Poultice","rarity":"Common","value":15,"quest":false,"stack":3,"consumable":true},"loot:LT014":{"id":"LT014","name":"Purifying Herbs","rarity":"Uncommon","value":25,"quest":false,"stack":3,"consumable":true},"loot:LT015":{"id":"LT015","name":"Smoke Bomb","rarity":"Common","value":25,"quest":false,"stack":2,"consumable":true},"loot:LT016":{"id":"LT016","name":"Fire Flask","rarity":"Uncommon","value":35,"quest":false,"stack":2,"consumable":true},"loot:LT017":{"id":"LT017","name":"Frost Flask","rarity":"Uncommon","value":35,"quest":false,"stack":2,"consumable":true},"loot:LT018":{"id":"LT018","name":"Thunderstone","rarity":"Rare","value":50,"quest":false,"stack":1,"consumable":true},"loot:LT019":{"id":"LT019","name":"Throwing Knife","rarity":"Common","value":15,"quest":false,"stack":3,"consumable":true},"loot:LT020":{"id":"LT020","name":"Heavy Throwing Axe","rarity":"Uncommon","value":30,"quest":false,"stack":2,"consumable":true},"loot:LT021":{"id":"LT021","name":"Caltrops","rarity":"Common","value":20,"quest":false,"stack":2,"consumable":true},"loot:LT022":{"id":"LT022","name":"Hunting Trap","rarity":"Uncommon","value":30,"quest":false,"stack":2,"consumable":true},"loot:LT023":{"id":"LT023","name":"Torch","rarity":"Common","value":8,"quest":false,"stack":4,"consumable":true},"loot:LT024":{"id":"LT024","name":"Lantern Oil","rarity":"Common","value":10,"quest":false,"stack":3,"consumable":true},"loot:LT025":{"id":"LT025","name":"Rope & Grapnel","rarity":"Common","value":20,"quest":false,"stack":2,"consumable":true},"loot:LT026":{"id":"LT026","name":"Lockpick Set","rarity":"Uncommon","value":30,"quest":false,"stack":2,"consumable":true},"loot:LT027":{"id":"LT027","name":"Scout's Kit","rarity":"Uncommon","value":35,"quest":false,"stack":2,"consumable":true},"loot:LT028":{"id":"LT028","name":"Whetstone","rarity":"Common","value":20,"quest":false,"stack":2,"consumable":true},"loot:LT029":{"id":"LT029","name":"Emergency Supplies","rarity":"Rare","value":50,"quest":false,"stack":1,"consumable":true},"loot:LT030":{"id":"LT030","name":"Phoenix Ash","rarity":"Epic","value":100,"quest":false,"stack":1,"consumable":true},"loot:LT031":{"id":"LT031","name":"Iron Ore","rarity":"Common","value":8,"quest":false,"stack":10,"consumable":false},"loot:LT032":{"id":"LT032","name":"Copper Ore","rarity":"Common","value":7,"quest":false,"stack":10,"consumable":false},"loot:LT033":{"id":"LT033","name":"Tin Ore","rarity":"Common","value":6,"quest":false,"stack":10,"consumable":false},"loot:LT034":{"id":"LT034","name":"Coal","rarity":"Common","value":5,"quest":false,"stack":10,"consumable":false},"loot:LT035":{"id":"LT035","name":"Silver Ore","rarity":"Uncommon","value":18,"quest":false,"stack":8,"consumable":false},"loot:LT036":{"id":"LT036","name":"Gold Ore","rarity":"Uncommon","value":24,"quest":false,"stack":8,"consumable":false},"loot:LT037":{"id":"LT037","name":"Mythril Ore","rarity":"Epic","value":90,"quest":false,"stack":4,"consumable":false},"loot:LT038":{"id":"LT038","name":"Refined Iron","rarity":"Common","value":14,"quest":false,"stack":8,"consumable":false},"loot:LT039":{"id":"LT039","name":"Steel Ingot","rarity":"Uncommon","value":26,"quest":false,"stack":8,"consumable":false},"loot:LT040":{"id":"LT040","name":"Obsidian Chunk","rarity":"Uncommon","value":22,"quest":false,"stack":8,"consumable":false},"loot:LT041":{"id":"LT041","name":"Oak Timber","rarity":"Common","value":8,"quest":false,"stack":10,"consumable":false},"loot:LT042":{"id":"LT042","name":"Pine Lumber","rarity":"Common","value":6,"quest":false,"stack":10,"consumable":false},"loot:LT043":{"id":"LT043","name":"Hardwood Plank","rarity":"Uncommon","value":15,"quest":false,"stack":8,"consumable":false},"loot:LT044":{"id":"LT044","name":"Yew Branch","rarity":"Uncommon","value":20,"quest":false,"stack":6,"consumable":false},"loot:LT045":{"id":"LT045","name":"Ancient Bark","rarity":"Rare","value":42,"quest":false,"stack":5,"consumable":false},"loot:LT046":{"id":"LT046","name":"Ironwood Log","rarity":"Rare","value":48,"quest":false,"stack":5,"consumable":false},"loot:LT047":{"id":"LT047","name":"Flexible Reed","rarity":"Common","value":5,"quest":false,"stack":10,"consumable":false},"loot:LT048":{"id":"LT048","name":"Resin Clump","rarity":"Common","value":7,"quest":false,"stack":10,"consumable":false},"loot:LT049":{"id":"LT049","name":"Leather Hide","rarity":"Common","value":10,"quest":false,"stack":10,"consumable":false},"loot:LT050":{"id":"LT050","name":"Thick Hide","rarity":"Uncommon","value":22,"quest":false,"stack":8,"consumable":false},"loot:LT051":{"id":"LT051","name":"Fine Leather","rarity":"Uncommon","value":25,"quest":false,"stack":8,"consumable":false},"loot:LT052":{"id":"LT052","name":"Linen Cloth","rarity":"Common","value":7,"quest":false,"stack":10,"consumable":false},"loot:LT053":{"id":"LT053","name":"Wool Cloth","rarity":"Common","value":8,"quest":false,"stack":10,"consumable":false},"loot:LT054":{"id":"LT054","name":"Spider Silk","rarity":"Uncommon","value":30,"quest":false,"stack":8,"consumable":false},"loot:LT055":{"id":"LT055","name":"Moonleaf","rarity":"Common","value":9,"quest":false,"stack":10,"consumable":false},"loot:LT056":{"id":"LT056","name":"Kingsroot","rarity":"Common","value":11,"quest":false,"stack":10,"consumable":false},"loot:LT057":{"id":"LT057","name":"Glow Moss","rarity":"Common","value":8,"quest":false,"stack":10,"consumable":false},"loot:LT058":{"id":"LT058","name":"Bloodflower","rarity":"Uncommon","value":16,"quest":false,"stack":8,"consumable":false},"loot:LT059":{"id":"LT059","name":"Sun Blossom","rarity":"Uncommon","value":18,"quest":false,"stack":8,"consumable":false},"loot:LT060":{"id":"LT060","name":"Nightshade","rarity":"Uncommon","value":20,"quest":false,"stack":8,"consumable":false},"loot:LT061":{"id":"LT061","name":"Crystal Shard","rarity":"Uncommon","value":22,"quest":false,"stack":8,"consumable":false},"loot:LT062":{"id":"LT062","name":"Mana Crystal","rarity":"Rare","value":45,"quest":false,"stack":5,"consumable":false},"loot:LT063":{"id":"LT063","name":"Runestone Fragment","rarity":"Uncommon","value":28,"quest":false,"stack":6,"consumable":false},"loot:LT064":{"id":"LT064","name":"Enchanted Dust","rarity":"Uncommon","value":24,"quest":false,"stack":8,"consumable":false},"loot:LT065":{"id":"LT065","name":"Arcane Resin","rarity":"Rare","value":38,"quest":false,"stack":6,"consumable":false},"loot:LT066":{"id":"LT066","name":"Void Crystal","rarity":"Epic","value":100,"quest":false,"stack":3,"consumable":false},"loot:LT067":{"id":"LT067","name":"Aether Bloom","rarity":"Rare","value":52,"quest":false,"stack":5,"consumable":false},"loot:LT068":{"id":"LT068","name":"Spirit Essence","rarity":"Rare","value":55,"quest":false,"stack":5,"consumable":false},"loot:LT069":{"id":"LT069","name":"Runic Ink","rarity":"Uncommon","value":26,"quest":false,"stack":8,"consumable":false},"loot:LT070":{"id":"LT070","name":"Blessed Silver","rarity":"Rare","value":60,"quest":false,"stack":5,"consumable":false},"loot:LT071":{"id":"LT071","name":"Goblin Ear","rarity":"Common","value":5,"quest":false,"stack":10,"consumable":false},"loot:LT072":{"id":"LT072","name":"Goblin Tooth","rarity":"Common","value":4,"quest":false,"stack":10,"consumable":false},"loot:LT073":{"id":"LT073","name":"Goblin Banner Scrap","rarity":"Common","value":8,"quest":false,"stack":8,"consumable":false},"loot:LT074":{"id":"LT074","name":"Goblin Iron Token","rarity":"Uncommon","value":15,"quest":false,"stack":6,"consumable":false},"loot:LT075":{"id":"LT075","name":"Raider War Paint","rarity":"Common","value":7,"quest":false,"stack":8,"consumable":false},"loot:LT076":{"id":"LT076","name":"Scout Tracking Map","rarity":"Uncommon","value":18,"quest":false,"stack":4,"consumable":false},"loot:LT077":{"id":"LT077","name":"Archer Bowstring","rarity":"Common","value":10,"quest":false,"stack":8,"consumable":false},"loot:LT078":{"id":"LT078","name":"Captain Crest","rarity":"Rare","value":40,"quest":false,"stack":3,"consumable":false},"loot:LT079":{"id":"LT079","name":"Wolf Pelt","rarity":"Common","value":12,"quest":false,"stack":8,"consumable":false},"loot:LT080":{"id":"LT080","name":"Wolf Fang","rarity":"Common","value":9,"quest":false,"stack":10,"consumable":false},"loot:LT081":{"id":"LT081","name":"Bear Claw","rarity":"Uncommon","value":20,"quest":false,"stack":6,"consumable":false},"loot:LT082":{"id":"LT082","name":"Thick Beast Hide","rarity":"Uncommon","value":28,"quest":false,"stack":6,"consumable":false},"loot:LT083":{"id":"LT083","name":"Spider Silk Gland","rarity":"Uncommon","value":24,"quest":false,"stack":6,"consumable":false},"loot:LT084":{"id":"LT084","name":"Venom Sac","rarity":"Uncommon","value":30,"quest":false,"stack":5,"consumable":false},"loot:LT085":{"id":"LT085","name":"Beast Heart","rarity":"Rare","value":45,"quest":false,"stack":4,"consumable":false},"loot:LT086":{"id":"LT086","name":"Warg Hide","rarity":"Rare","value":48,"quest":false,"stack":5,"consumable":false},"loot:LT087":{"id":"LT087","name":"Warg Fang","rarity":"Uncommon","value":25,"quest":false,"stack":6,"consumable":false},"loot:LT088":{"id":"LT088","name":"Cave Bear Paw","rarity":"Rare","value":52,"quest":false,"stack":3,"consumable":false},"loot:LT089":{"id":"LT089","name":"Owlbear Feather","rarity":"Uncommon","value":26,"quest":false,"stack":8,"consumable":false,"rewardOnly":true},"loot:LT090":{"id":"LT090","name":"Owlbear Talon","rarity":"Rare","value":50,"quest":false,"stack":4,"consumable":false},"loot:LT091":{"id":"LT091","name":"Spider Matriarch Fang","rarity":"Rare","value":60,"quest":false,"stack":3,"consumable":false},"loot:LT092":{"id":"LT092","name":"Goblin Shaman Fetish","rarity":"Rare","value":55,"quest":false,"stack":3,"consumable":false},"loot:LT093":{"id":"LT093","name":"War Chief's Signet","rarity":"Epic","value":90,"quest":false,"stack":1,"consumable":false,"rewardOnly":true},"loot:LT094":{"id":"LT094","name":"Chieftain's Crown Fragment","rarity":"Epic","value":120,"quest":false,"stack":1,"consumable":false,"rewardOnly":true},"loot:LT095":{"id":"LT095","name":"Corrupted Totem Core","rarity":"Epic","value":110,"quest":false,"stack":2,"consumable":false},"loot:LT096":{"id":"LT096","name":"Copper Ingot","rarity":"Common","value":18,"quest":false,"stack":8,"consumable":false},"loot:LT097":{"id":"LT097","name":"Silver Ingot","rarity":"Uncommon","value":45,"quest":false,"stack":6,"consumable":false},"loot:LT098":{"id":"LT098","name":"Gold Ingot","rarity":"Rare","value":90,"quest":false,"stack":4,"consumable":false},"loot:LT099":{"id":"LT099","name":"Ancient Coin","rarity":"Uncommon","value":30,"quest":false,"stack":8,"consumable":false},"loot:LT100":{"id":"LT100","name":"Dwarven Steel Bar","rarity":"Rare","value":85,"quest":false,"stack":4,"consumable":false},"loot:LT101":{"id":"LT101","name":"Rough Emerald","rarity":"Uncommon","value":40,"quest":false,"stack":6,"consumable":false},"loot:LT102":{"id":"LT102","name":"Polished Sapphire","rarity":"Rare","value":70,"quest":false,"stack":4,"consumable":false},"loot:LT103":{"id":"LT103","name":"Ruby Gemstone","rarity":"Rare","value":75,"quest":false,"stack":4,"consumable":false},"loot:LT104":{"id":"LT104","name":"Black Pearl","rarity":"Epic","value":120,"quest":false,"stack":2,"consumable":false},"loot:LT105":{"id":"LT105","name":"Moonstone","rarity":"Rare","value":80,"quest":false,"stack":4,"consumable":false},"loot:LT106":{"id":"LT106","name":"Fine Silk","rarity":"Uncommon","value":35,"quest":false,"stack":8,"consumable":false},"loot:LT107":{"id":"LT107","name":"Exotic Spices","rarity":"Uncommon","value":32,"quest":false,"stack":8,"consumable":false},"loot:LT108":{"id":"LT108","name":"Rare Wine","rarity":"Rare","value":60,"quest":false,"stack":4,"consumable":false},"loot:LT109":{"id":"LT109","name":"Ivory Carving","rarity":"Rare","value":70,"quest":false,"stack":3,"consumable":false},"loot:LT110":{"id":"LT110","name":"Artisan Tools","rarity":"Uncommon","value":40,"quest":false,"stack":3,"consumable":false},"loot:LT111":{"id":"LT111","name":"Dragon Incense","rarity":"Rare","value":75,"quest":false,"stack":3,"consumable":false},"loot:LT112":{"id":"LT112","name":"Ancient Map Fragment","rarity":"Rare","value":55,"quest":false,"stack":5,"consumable":false},"loot:LT113":{"id":"LT113","name":"Royal Seal","rarity":"Epic","value":100,"quest":false,"stack":1,"consumable":false},"loot:LT114":{"id":"LT114","name":"Merchant Ledger","rarity":"Uncommon","value":30,"quest":false,"stack":1,"consumable":false},"loot:LT115":{"id":"LT115","name":"Sealed Trade Contract","rarity":"Rare","value":50,"quest":false,"stack":1,"consumable":false},"loot:LT116":{"id":"LT116","name":"Stonebrook Gate Key","rarity":"Common","value":0,"quest":true,"stack":1,"consumable":false},"loot:LT117":{"id":"LT117","name":"Goblin Lookout Key","rarity":"Uncommon","value":0,"quest":true,"stack":1,"consumable":false},"loot:LT118":{"id":"LT118","name":"Watchtower Vault Key","rarity":"Rare","value":0,"quest":true,"stack":1,"consumable":false},"loot:LT119":{"id":"LT119","name":"Merchant Strongbox Key","rarity":"Uncommon","value":0,"quest":true,"stack":1,"consumable":false},"loot:LT120":{"id":"LT120","name":"Ancient Rune Seal","rarity":"Rare","value":0,"quest":true,"stack":1,"consumable":false},"loot:LT121":{"id":"LT121","name":"Scout's Journal","rarity":"Uncommon","value":0,"quest":true,"stack":1,"consumable":false},"loot:LT122":{"id":"LT122","name":"Captain's Orders","rarity":"Rare","value":0,"quest":true,"stack":1,"consumable":false},"loot:LT123":{"id":"LT123","name":"Caravan Manifest","rarity":"Common","value":0,"quest":true,"stack":1,"consumable":false},"loot:LT124":{"id":"LT124","name":"Royal Proclamation","rarity":"Epic","value":0,"quest":true,"stack":1,"consumable":false},"loot:LT125":{"id":"LT125","name":"Explorer's Field Notes","rarity":"Uncommon","value":0,"quest":true,"stack":1,"consumable":false},"loot:LT126":{"id":"LT126","name":"Beacon Crystal","rarity":"Rare","value":0,"quest":true,"stack":1,"consumable":false},"loot:LT127":{"id":"LT127","name":"Ancient Totem","rarity":"Rare","value":0,"quest":true,"stack":1,"consumable":false},"loot:LT128":{"id":"LT128","name":"Corrupted Idol","rarity":"Epic","value":0,"quest":true,"stack":1,"consumable":false},"loot:LT129":{"id":"LT129","name":"Moon Shrine Relic","rarity":"Epic","value":0,"quest":true,"stack":1,"consumable":false},"loot:LT130":{"id":"LT130","name":"World Fragment","rarity":"Epic","value":0,"quest":true,"stack":1,"consumable":false},"loot:LT131":{"id":"LT131","name":"Bandit Ledger","rarity":"Uncommon","value":0,"quest":true,"stack":1,"consumable":false},"loot:LT132":{"id":"LT132","name":"Noble Signet Ring","rarity":"Rare","value":0,"quest":true,"stack":1,"consumable":false},"loot:LT133":{"id":"LT133","name":"Lost Family Heirloom","rarity":"Uncommon","value":0,"quest":true,"stack":1,"consumable":false},"loot:LT134":{"id":"LT134","name":"Ancient Banner","rarity":"Epic","value":0,"quest":true,"stack":1,"consumable":false},"loot:LT135":{"id":"LT135","name":"Hero's Writ","rarity":"Epic","value":0,"quest":true,"stack":1,"consumable":false},"loot:LT136":{"id":"LT136","name":"Explorer's Compass","rarity":"Epic","value":0,"quest":false,"stack":1,"consumable":false},"loot:LT137":{"id":"LT137","name":"Lantern of the First Watch","rarity":"Epic","value":0,"quest":false,"stack":1,"consumable":false},"loot:LT138":{"id":"LT138","name":"Cartographer's Journal","rarity":"Rare","value":0,"quest":false,"stack":1,"consumable":false},"loot:LT139":{"id":"LT139","name":"Crown of the Forgotten King","rarity":"Legendary","value":0,"quest":false,"stack":1,"consumable":false},"loot:LT140":{"id":"LT140","name":"Ring of the Pathfinder","rarity":"Epic","value":0,"quest":false,"stack":1,"consumable":false},"loot:LT141":{"id":"LT141","name":"Chalice of Renewal","rarity":"Legendary","value":0,"quest":false,"stack":1,"consumable":false},"loot:LT142":{"id":"LT142","name":"Banner of Unity","rarity":"Legendary","value":0,"quest":false,"stack":1,"consumable":false},"loot:LT143":{"id":"LT143","name":"Priest's Reliquary","rarity":"Epic","value":0,"quest":false,"stack":1,"consumable":false},"loot:LT144":{"id":"LT144","name":"Saint's Icon","rarity":"Legendary","value":0,"quest":false,"stack":1,"consumable":false},"loot:LT145":{"id":"LT145","name":"Tome of Forgotten Lore","rarity":"Epic","value":0,"quest":false,"stack":1,"consumable":false},"loot:LT146":{"id":"LT146","name":"Heart of the Mountain","rarity":"Legendary","value":0,"quest":false,"stack":1,"consumable":false},"loot:LT147":{"id":"LT147","name":"Dragonfire Ember","rarity":"Legendary","value":0,"quest":false,"stack":1,"consumable":false},"loot:LT148":{"id":"LT148","name":"Worldroot Seed","rarity":"Mythic","value":0,"quest":false,"stack":1,"consumable":false},"loot:LT149":{"id":"LT149","name":"Shard of the Ascendant","rarity":"Mythic","value":0,"quest":false,"stack":1,"consumable":false},"loot:LT150":{"id":"LT150","name":"Orb of Ages","rarity":"Mythic","value":0,"quest":false,"stack":1,"consumable":false},"loot:LT151":{"id":"LT151","name":"Crown of the First King","rarity":"Mythic","value":0,"quest":false,"stack":1,"consumable":false},"loot:LT152":{"id":"LT152","name":"Heart of the World Tree","rarity":"Mythic","value":0,"quest":false,"stack":1,"consumable":false},"loot:LT153":{"id":"LT153","name":"Dragonlord's Hoard","rarity":"Mythic","value":500,"quest":false,"stack":1,"consumable":false},"loot:LT154":{"id":"LT154","name":"Blade of the Ascendant","rarity":"Mythic","value":0,"quest":false,"stack":1,"consumable":false},"loot:LT155":{"id":"LT155","name":"Eternal Forge Ember","rarity":"Mythic","value":0,"quest":false,"stack":1,"consumable":false},"loot:LT156":{"id":"LT156","name":"Orb of the Celestial Gate","rarity":"Mythic","value":0,"quest":false,"stack":1,"consumable":false},"loot:LT157":{"id":"LT157","name":"Phoenix Heart","rarity":"Mythic","value":0,"quest":false,"stack":1,"consumable":false},"loot:LT158":{"id":"LT158","name":"Codex of Eternity","rarity":"Mythic","value":0,"quest":false,"stack":1,"consumable":false},"loot:LT159":{"id":"LT159","name":"Crystal of Creation","rarity":"Mythic","value":0,"quest":false,"stack":1,"consumable":false},"loot:LT160":{"id":"LT160","name":"Ascendant Keystone","rarity":"Mythic","value":0,"quest":false,"stack":1,"consumable":false,"rewardOnly":true},"loot:LT191":{"id":"LT191","name":"Dragon Scale Fragment","rarity":"Rare","category":"Crafting Material","stack":2,"quest":false,"crafting":true,"consumable":false,"rewardOnly":true,"value":0,"effect":"A crafting material from Dragon\u2019s Perch used in Dragonhide Cuirass, Dragonsteel Longsword, Dragon Lance and Dragonkiller Crossbow."}};
const clone=x=>x==null?x:JSON.parse(JSON.stringify(x));
const value=x=>Number(String(x??'').match(/\d+/)?.[0]||0);
const materialStock=()=>typeof module==='object'&&module.exports?require('./masterworks-downtime-rules-1061.js'):globalThis.ascMasterworksDowntime1061;
const firstVisit=()=>typeof module==='object'&&module.exports?require('./first-visit-rules-v1061.js'):globalThis.ascFirstVisit1061;
const guardScope=g=>JSON.stringify([g.campaign?.instanceId32537||'',g.campaign?.currentQuest||'',
 g.campaign?.questAttempt||0,g.questTransitionAuthority33626?.epoch||0]);
const closedQuest=g=>g.phase==='Defeat'||g.campaign?.downtime||g.campaign?.campaignEnded||
 g.campaign?.lastQuestOutcome?.quest===g.campaign?.currentQuest&&g.campaign?.lastQuestOutcome?.outcome==='Failed';
const at=(g,entry,h)=>position(g,h)&&entry.locationKey===`${position(g,h).x},${position(g,h).y}`;
function guardedMerchant(g,serial){
 const pending=g.pendingMerchant320;
 if(pending?.sourceCard!=='EN011'||closedQuest(g)||pending.scope&&pending.scope!==guardScope(g))return null;
 return serial===undefined||pending.serial===serial?pending:null;
}
function blockedByGuards(g,h){
 const pending=guardedMerchant(g);
 return !!pending&&!pending.failed&&at(g,pending,h);
}
function body(g,h){return h==='Aldric'?g:h==='Lyra'?g.lyra:h==='Seraphine'?g.seraphine:g.heroRuntimeStates?.[h]||g.extraHeroes?.[h]}
function position(g,h){return h==='Aldric'?g.hero:body(g,h)}
function tile(g,h){const p=position(g,h);return p&&g.tiles?.[`${p.x},${p.y}`]}
function equipped(g,h,id){return Object.values(g.equipped?.[h]||{}).flat().includes(id)}
function charmAvailable(g,h){const b=body(g,h),stamp=Number.isSafeInteger(b?.travelersCharmRound)?b.travelersCharmRound:b?.travelersCharmUsed?Number(g.round):-1;return !!b&&equipped(g,h,'EQ098')&&stamp!==Number(g.round)}
function useCharm(g,h){if(!charmAvailable(g,h))return false;const b=body(g,h);b.travelersCharmRound=Number(g.round);b.travelersCharmUsed=true;return true}
const sharedWeakSupportsRubble=tile=>tile?.id==='L018'&&!!tile.rubble1058&&tile.rubbleSearch===true;
function weakSupportsOwnsDifficulty(tile){
 // Legacy L018 saves recorded the marker and its derived tag together. The authored tile has no such tag.
 return tile?.id==='L018'&&!!tile.rubble1058&&tile.rubbleIntroducedDifficultTerrain1058!==false&&
  (tile.traits||[]).includes('Difficult Terrain');
}
function separateDifficultDeparture(tile){
 return tile?.id==='L038'||(tile?.traits||[]).includes('Difficult Terrain')&&
  !(sharedWeakSupportsRubble(tile)&&weakSupportsOwnsDifficulty(tile));
}
function terrainFree(g,h,from,consume=true){const b=body(g,h),S=typeof module==='object'&&module.exports?require('./status-rules-33627.js'):globalThis.ascStatusRules33627;if(!b||!from)return false;const token=String(b.statusActivation33627?.start||S?.activationToken(g,h)||g.round);if(from.id==='L038'&&b.firstVisitTerrainIgnore1063===token)return false;
 const sure=!!S?.has(b,'Surefooted'),charm=charmAvailable(g,h);if(!sure&&!charm)return false;if(consume){if(!sure)useCharm(g,h);if(from.id==='L038')b.firstVisitTerrainIgnore1063=token}return true}
function reputation(g){const n=Math.max(-10,Math.min(10,Number(g.reputation)||0));return n<=-6?{buy:1,refuse:true}:n<=-3?{buy:1.2}:n<=-1?{buy:1.1}:n<=1?{buy:1}:n<=4?{buy:.95}:n<=7?{buy:.9}:{buy:.85}}
function offer(g,h){
 const p=position(g,h),a=g.activeMerchant;
 if(!a||a.closed||!p||a.locationKey!==`${p.x},${p.y}`)return null;
 if(a.sourceCard==='EN011'){
  const location=tile(g,h);
  if(closedQuest(g)||a.scope&&a.scope!==guardScope(g)||a.locationId&&location?.id!==a.locationId||
     !(g.partyHeroes||[]).includes(h)||!(Number(body(g,h)?.hp)>0)||
     location?.id==='L047'&&(location.enemies||[]).some(enemy=>Number(enemy.hp)>0))return null;
 }
 if(a.sourceCard==='SD080'){
  const t=g.roomAuthority3300;
  if(a.hero!==h||a.round!==Number(g.round)||g.phase!=='Hero Phase'||g.campaign?.downtime===true||
     (t?t.turnHero!==h||t.passed?.[h]:g.activeHero&&g.activeHero!==h)||
     (tile(g,h)?.enemies||[]).some(enemy=>Number(enemy.hp)>0))return null;
 }
 return a;
}
function access(g,h){
 const t=tile(g,h);if(!t||blockedByGuards(g,h))return null;const a=offer(g,h);
 if(a)return {ok:true,name:a.name||'Traveling Merchant',source:'Traveling Merchant',rarities:clone(a.rarities||['Common']),freeItem:!!a.freeItem,discount:Number(a.discount)||0,...(a.sourceCard==='EN011'?{salesAllowed:!a.onePurchase}:{})};
 if(t.id==='L047'){
  const c=g.campaign;
  if(closedQuest(g)||t.tradingPermitted===false||c?.tradeDisabled===true||c?.commercePermitted===false||
     t.tradeDisabled===true||t.commercePermitted===false||(t.enemies||[]).some(e=>Number(e.hp)>0))return null;
  return {ok:true,name:'Merchant Caravan',source:'Traveling Merchant',rarities:['Common','Uncommon','Rare'],partyStock:true};
 }
 if(t.id==='L000'||(t.traits||[]).includes('Settlement')){if(reputation(g).refuse)return null;return {ok:true,name:t.name||'Settlement',source:'Settlement Shop',rarities:['Common','Uncommon','Rare','Epic','Legendary']}}
 return null;
}
function definition(id,kind='equipment'){return CATALOG[`${kind}:${id}`]||null}
function equipmentRarityAvailable(g,rarity){
 return rarity==='Common'||g.campaign?.downtime!==true||g.campaign.activeEvent!=='WE001';
}
const fullValueSales=new Set(['LT099','LT109','LT114']);
function canSell(def,id=def?.id){return !!def&&id!=='LT113'&&!def.quest&&def.rarity!=='Artifact'&&value(def.value)>0}
function salePrice(def,id=def?.id){
 if(!canSell(def,id))return null;
 const listed=value(def.value);
 if(fullValueSales.has(id))return listed;
 return Math.floor(listed/10)*5;
}
function canSellAt(g,h,def,kind){
 const active=offer(g,h);
 return canSell(def)&&(active?.sourceCard!=='EN029'||kind==='equipment'&&active.rarities?.includes(def.rarity));
}
function heldQuantity(g,h,id,kind){
 return (g.inventory?.[h]||[]).filter(row=>row.id===id&&row.kind===kind).reduce((total,row)=>total+Number(row.qty||0),0);
}
function lootForSale(g,h,id,def){
 if(heldQuantity(g,h,id,'loot')>=(Number(def.stack)||1))return null;
 const rules=materialStock(),deck=rules.lootStock(g);
 return deck.some(row=>rules.lootCopyCount(row,id)>0)?{deck,rules}:null;
}
function lostMerchantStock(g,h,id,kind,def){
 if(kind!=='equipment')return lootForSale(g,h,id,def);
 if(heldQuantity(g,h,id,'equipment')||equipped(g,h,id))return null;
 const deck=g.equipmentDecks?.Common,index=Array.isArray(deck)?deck.indexOf(id):-1;
 return index>=0?{deck,index}:null;
}
function ordinaryMerchantEquipment(g,id){
 return firstVisit()?.ordinaryRewardEquipment(g).find(card=>card.id===id)||null;
}
const encounterEffects=()=>typeof module==='object'&&module.exports?require('./encounter-effects-v1070.js'):globalThis.ascEncounterEffects1070;
function quote(g,h,id,kind='equipment'){
 const def=definition(id,kind),a=access(g,h),active=offer(g,h);
 if(!def||!a||!a.rarities.includes(def.rarity)||value(def.value)<=0||def.quest||def.rewardOnly)return {error:'This item is not available from this merchant.'};
 if(kind==='equipment'&&!equipmentRarityAvailable(g,def.rarity))
  return {error:'Only Common Equipment can be purchased during Goblin Raids Downtime.'};
 if(kind==='equipment'&&id==='EQ015'&&!ordinaryMerchantEquipment(g,id))return {error:'The Steel Battle Axe is out of stock.'};
 if(kind==='equipment'&&encounterEffects()?.cacheEquipmentFinite(g,id)&&!ordinaryMerchantEquipment(g,id))
  return {error:'This Equipment has no available physical copy.'};
 if(active?.sourceCard==='EN011'){
  if(kind!=='equipment'||!ordinaryMerchantEquipment(g,id))return {error:'This merchant offers only eligible stocked Equipment.'};
 }else if(active?.sourceCard==='EN029'){
  if(kind==='equipment'?!ordinaryMerchantEquipment(g,id):
    !active.freeItem||active.freeUsed||def.rarity!=='Common'||!def.consumable||!lootForSale(g,h,id,def))
   return {error:'This Traveling Merchant item is unavailable or the Hero cannot carry another copy.'};
 }else if(active?.sourceCard==='SD080'){
  if(!lostMerchantStock(g,h,id,kind,def))return {error:'This Hero cannot buy an available copy from the Lost Merchant.'};
 }else if(a.partyStock){
  if(kind==='equipment'?!ordinaryMerchantEquipment(g,id):!def.consumable||!lootForSale(g,h,id,def))
   return {error:'This item is not available from the Caravan’s stock.'};
 }else if(kind==='loot'&&(!def.consumable||!(a.source==='Settlement Shop'||active?.sourceCard==='EN038')))return {error:'This merchant does not offer that Item.'};
 const guardedMerchant=active?.sourceCard==='EN011';
 const eventMarkup=g.campaign?.activeEvent==='WE002'&&(guardedMerchant||active?.sourceCard==='SD080'&&kind==='equipment')?1.25:1;
 const multiplier=(guardedMerchant?1:reputation(g).buy)*eventMarkup;
 let price=Math.ceil(value(def.value)*multiplier),travelMark=null;
 if(active){if(active.freeItem&&!active.freeUsed&&kind==='loot'){price=0;travelMark='freeUsed'}else if(Number(active.discount)>0&&!active.discountUsed){price=Math.max(0,price-Number(active.discount));travelMark='discountUsed'}}
 return {id,kind,name:def.name,price,travelMark,listed:value(def.value)};
}
// Unrelated resource changes may be retried, but not a different offer or price.
function purchaseContext(g,h,id,kind='equipment'){
 const q=quote(g,h,id,kind),p=position(g,h),a=offer(g,h),shop=access(g,h);
 if(q.error||!p||!shop)return null;
 return JSON.stringify([g.campaign?.instanceId32537??null,g.campaign?.currentQuest??null,g.questTransitionAuthority33626?.epoch??null,Number(g.round),g.mechanics33621?.encounterSerial??null,h,p.x,p.y,shop.source,shop.name,a?.sourceCard??null,a?.locationKey??null,a?.severity??null,a?.rarities??null,!!a?.onePurchase,!!a?.discountUsed,!!a?.freeItem,!!a?.freeUsed,Number(a?.discount||0),q.id,q.kind,q.price,q.travelMark]);
}
function purchase(g,h,id,kind='equipment'){
 if(!(g.partyHeroes||[]).includes(h)||Number(body(g,h)?.hp||0)<=0)return {error:'A living party Hero is required.'};
 const q=quote(g,h,id,kind);if(q.error)return q;
 if(Number(g.gold||0)<q.price)return {error:`The party needs ${q.price} Gold to buy ${q.name}.`};
 g.inventory??={};const rows=g.inventory[h]??=[],def=definition(id,kind),limit=kind==='equipment'?1:Number(def.stack)||1,active=offer(g,h);
 const caravanStock=!active&&access(g,h)?.partyStock;
 if(kind==='equipment'&&(caravanStock||active?.sourceCard==='EN011'||active?.sourceCard==='EN029'||id==='EQ015'||
    encounterEffects()?.cacheEquipmentFinite(g,id))){
  const stock=ordinaryMerchantEquipment(g,id);
  g.equipmentDecks[stock.rarity].splice(stock.index,1);
 }else if(caravanStock||active?.sourceCard==='EN029'){
  const stock=lootForSale(g,h,id,def);
  g.lootDeck=stock.rules.takeLootCopies(stock.deck,id,1);
 }else if(active?.sourceCard==='SD080'){
  const stock=lostMerchantStock(g,h,id,kind,def);
  if(kind==='equipment')stock.deck.splice(stock.index,1);
  else g.lootDeck=stock.rules.takeLootCopies(stock.deck,id,1);
 }
 let row=rows.find(x=>x.kind===kind&&x.id===id&&Number(x.qty||0)<limit&&
  (!caravanStock&&!['EN029','SD080'].includes(active?.sourceCard)||!x.quest&&!x.bound&&!x.sealed&&!x.instanceId));
 if(row)row.qty++;else rows.push({key:`${kind}:${id}`,kind,id,qty:1});
 g.gold=Number(g.gold||0)-q.price;if(q.travelMark&&active)active[q.travelMark]=true;if(active?.onePurchase)active.closed=true;
 return {...q,purchased:true};
}
const regionalEncounterTerrain={
 EN035:['urban','structure','ruins'],
 EN030:['outdoor'],
 EN046:['mountain','mine'],
 EN047:['mine','cavern'],
 EN049:['mountain','mine'],
 EN050:['mine','ancient','forge'],
 EN051:['ancient','deep road','cavern'],
 EN054:['deep road','mine','forge'],
 EN055:['ancient','forge','deep road'],
 EN056:['forge','magma','cavern'],
 EN057:['forge','ancient','worldforge'],
 EN059:['forge','ruins','deep road'],
 EN060:['heartstone','worldforge','ancient'],
 EN061:['forest','grove','fungal'],
 EN062:['forest','ancient forest'],
 EN064:['river','grove','spirit'],
 EN065:['spirit','grove','ancient forest'],
 EN066:['fungal','forest'],
 EN072:['forest','grove','river'],
 EN074:['spirit','grove'],
 EN075:['hollow','root','ancient forest'],
 EN076:['coast','sea','storm'],
 EN079:['coast','dock'],
 EN083:['coast','storm'],
 EN085:['storm','coast'],
 EN086:['wreck','coast'],
 EN089:['coast','sea'],
 EN090:['abyssal','sea'],
 EN091:['desert','road'],
 EN096:['oasis','spirit'],
 EN098:['glass','desert'],
 EN102:['solar','desert'],
 EN104:['solar','desert'],
};
const regionalTerrainEncounter=id=>Object.hasOwn(regionalEncounterTerrain,id);
// Legacy Chapter I saves can omit Location traits. Keep the printed Outdoor IDs.
const stonebrookOutdoor=new Set([
 'L001','L002','L003','L004','L005','L006','L007','L008','L009','L010','L011','L012','L013','L014','L016','L017',
 'L019','L020','L022','L024','L036','L037','L038','L039','L040','L041','L043','L044','L045','L046','L047','L049','L050',
]);
const arrowsTerrain=['crypt','ruins','buried city'];
const stirringDeadTerrain=['underground','crypt','catacomb','ancient','buried city'];
const encounterTerrain=location=>[location?.terrain,location?.type,location?.traits,location?.keywords].flat()
 .filter(Boolean).flatMap(value=>String(value).toLowerCase().split(';').map(tag=>tag.trim()));
function terrainTravelWorldModifier(g,location){
 const event=g.campaign?.activeEvent||'WE001';
 return Number(event==='WE001'||event==='WE007'&&
  encounterTerrain(location).some(tag=>stirringDeadTerrain.includes(tag)||tag==='catacombs'));
}
function eligibleEncounterIndex(deck,location,source){
 const terrain=encounterTerrain(location);
 const roadOrSettlement=terrain.includes('road')||terrain.includes('settlement');
 const printedTerrain=String(location?.terrain||'').trim().toLowerCase();
 return (deck||[]).findIndex(card=>{
  if(regionalTerrainEncounter(card.id))return regionalEncounterTerrain[card.id].some(tag=>terrain.includes(tag));
  if(card.id==='EN001'&&['Travel','First Visit','Encounter'].includes(source))return ['road','forest','plains'].includes(printedTerrain);
  if(card.id==='EN003')return terrain.includes('outdoor')||stonebrookOutdoor.has(location?.id);
  if(card.id==='EN016')return terrain.includes('outdoor');
  if(card.id==='EN040')return arrowsTerrain.some(tag=>terrain.includes(tag));
  if(card.id==='EN036')return terrain.includes('underground')||terrain.includes('sewer');
  if(card.id==='EN037')return ['underground','river','sewer'].some(tag=>terrain.includes(tag))||['L004','L027'].includes(location?.id);
  if(['EN004','EN013'].includes(card.id))return ['forest','plains'].includes(printedTerrain);
  if(['EN002','EN005','EN025'].includes(card.id))return ['forest','road'].includes(printedTerrain);
  if(card.id==='EN014')return ['forest','hills'].includes(printedTerrain)||terrain.includes('cavern');
  if(['EN007','EN008','EN011','EN029'].includes(card.id))return roadOrSettlement;
  if(card.id==='EN015')return printedTerrain==='road';
  if(card.id==='EN017')return ['ruins','road','forest'].includes(printedTerrain);
  if(card.id==='EN019')return roadOrSettlement||printedTerrain==='forest';
  // River Crossing and Underground River can be present in older saves without their River keyword.
  if(card.id==='EN021')return ['river','swamp','road'].some(tag=>terrain.includes(tag))||['L004','L027'].includes(location?.id);
  if(card.id==='EN022')return ['road','ruins','hills'].includes(printedTerrain);
  if(card.id==='EN023')return ['road','plains','forest'].includes(printedTerrain);
  if(card.id==='EN027')return ['road','plains'].includes(printedTerrain);
  if(card.id==='EN032')return terrain.includes('urban')||terrain.includes('road');
  if(card.id==='EN009')return ['forest','hills'].some(tag=>terrain.includes(tag));
  // The original chapter's cave Locations use Cave where Spider Webs prints Cavern.
  if(card.id==='EN012')return ['forest','cavern','cave'].some(tag=>terrain.includes(tag));
  if(card.id==='EN084')return ['sea','cave'].some(tag=>terrain.includes(tag));
  if(card.id==='EN094')return ['desert','road'].some(tag=>terrain.includes(tag));
  if(card.id==='EN105')return ['eclipse','solar'].some(tag=>terrain.includes(tag));
  if(card.id==='EN052')return printedTerrain==='ancient'||['deep road','bridge'].some(tag=>terrain.includes(tag));
  return true;
 });
}
const bands=[[],['E001'],['E001','E001','E004'],['E006','E001','E001']];
function guardedRoster(band,partySize){
 const enemies=bands[band].slice();
 if(partySize===1&&enemies.length>1)enemies.splice(enemies.lastIndexOf('E001'),1);
 else if(partySize>2&&enemies.length)enemies.push(...Array(Math.min(2,partySize-2)).fill('E001'));
 return enemies;
}
function encounterOffer(g,p,enemies=[],bound=false){
 if(!['EN011','EN029'].includes(p?.card?.id))return null;const s=Number(p.severity??p.roll),o=p.origin||position(g,p.hero)||{},key=`${Number(o.x)||0},${Number(o.y)||0}`,id=p.card.id;
 let a={name:p.card.name,sourceCard:id,locationKey:key,severity:s,freeUsed:false,discountUsed:false,onePurchase:id==='EN011'&&(s<=2||s>=5)};
 if(id==='EN029')a={...a,rarities:s<=2?['Common']:s<=4?['Common','Uncommon']:s<=6?['Common','Uncommon','Rare']:['Common','Uncommon','Rare','Epic','Legendary'],freeItem:s>=5&&s<=6,discount:s>=7?25:0};
 else a={...a,rarities:s<=2?['Common']:s<=4?['Common','Uncommon','Rare','Epic','Legendary']:s<=6?['Common','Uncommon']:['Common','Uncommon','Rare','Epic','Legendary'],discount:s<=2?10:s<=4?0:s<=6?20:25};
 if(id==='EN011'){
  const place=g.tiles?.[key];
  if(bound&&(!place||place.revealed===false||place.unrevealed||place.faceDown||!at(g,a,p.hero)))return {error:'Resolve Merchant Under Guard at the acting Hero’s revealed Location.'};
  a={...a,scope:guardScope(g),...(place?.id?{locationId:place.id}:{}),
   ...(Number.isSafeInteger(p.encounterSerial33621)?{serial:p.encounterSerial33621}:{})};
  if(s>=3){
   if(guardedMerchant(g)&&!guardedMerchant(g).failed)return {error:'Finish the current Merchant Under Guard Encounter first.'};
   const ids=enemies.map(e=>String(e.roomEnemyId3301||e.roomSpawnNonce3306||e.uid||'')).filter(Boolean);
   const token=enemies.find(e=>e.encounterToken)?.encounterToken;
   const valid=bound?ids.length>0&&new Set(ids).size===enemies.length:enemies.length>=(s<=4?1:3)&&(ids.length>0||token);
   if(!valid)return {error:'Merchant benefits require the printed Enemy group.'};
   g.pendingMerchant320={...a,enemyIds:ids,encounterToken:token||null,...(bound?{defeatedIds:[],card:clone(p.card)}:{})};
   return {pending:true,offer:clone(a)};
  }
 }
 g.activeMerchant=a;return {opened:true,offer:clone(a)};
}
function hasLostMerchantChoice(g,h){
 if(offer(g,h)?.sourceCard!=='SD080'||!(Number(body(g,h)?.hp)>0))return false;
 const gold=Number(g.gold||0),affordable=(id,kind)=>{
  const quoted=quote(g,h,id,kind);
  return !quoted.error&&quoted.price<=gold;
 };
 return (g.equipmentDecks?.Common||[]).some(id=>affordable(id,'equipment'))||
  materialStock().lootStock(g).some(row=>affordable(typeof row==='string'?row:row?.id,'loot'));
}
function searchOffer(g,p){
 if(p?.card?.id!=='SD080')return null;
 const o=p.origin||{},locationKey=p.tileKey||`${Number(o.x)||0},${Number(o.y)||0}`;
 const a=g.activeMerchant={name:'Lost Merchant',sourceCard:'SD080',hero:p.hero,round:Number(g.round),onePurchase:true,
  locationKey,rarities:['Common'],discount:10,discountUsed:false,freeItem:false,freeUsed:false};
 const opened=hasLostMerchantChoice(g,p.hero);
 if(!opened){a.closed=true;a.expired=true}
 return {opened,offer:clone(a)};
}
function declineLostMerchant(g,h){
 const a=offer(g,h);
 if(a?.sourceCard!=='SD080')return {error:'The Lost Merchant offer has expired.'};
 a.closed=true;
 return {declined:true};
}
function recordGuardDefeats(g,hits=[]){
 const pending=guardedMerchant(g);
 if(!pending?.defeatedIds||pending.failed)return;
 const hitsById=new Set(hits.filter(hit=>Number(hit.hpBefore)>0&&hit.hpAfter!=null&&Number(hit.hpAfter)===0).map(hit=>hit.enemyId));
 for(const id of pending.enemyIds)if(hitsById.has(id)&&!pending.defeatedIds.includes(id))pending.defeatedIds.push(id);
}
function completeGuardedOffer(g){
 const pending=guardedMerchant(g);
 if(!pending||pending.failed)return false;
 const enemies=Object.values(g.tiles||{}).flatMap(tile=>tile.enemies||[]);
 const linked=e=>pending.enemyIds?.includes(String(e.roomEnemyId3301||e.roomSpawnNonce3306||e.uid||''))||
  pending.encounterToken&&e.encounterToken===pending.encounterToken;
 if(enemies.some(enemy=>Number(enemy.hp)>0&&linked(enemy)))return false;
 if(!pending.enemyIds?.length&&!pending.encounterToken)return false;
 const {enemyIds,encounterToken,defeatedIds,card,...offer}=pending;
 if(card)(g.encDiscard??=[]).push(card);
 if(defeatedIds&&!enemyIds.every(id=>defeatedIds.includes(id))){
  pending.failed=true;delete pending.card;
  return false;
 }
 g.activeMerchant=offer;
 g.pendingMerchant320=null;
 return true;
}
function preserveOffers(before,after){for(const field of ['activeMerchant','pendingMerchant320']){if(Object.prototype.hasOwnProperty.call(before,field))after[field]=clone(before[field]);else delete after[field]}}
return {version:'3.36.27',body,position,tile,equipped,charmAvailable,useCharm,sharedWeakSupportsRubble,weakSupportsOwnsDifficulty,separateDifficultDeparture,terrainFree,reputation,offer,access,definition,equipmentRarityAvailable,canSell,canSellAt,salePrice,quote,purchaseContext,purchase,regionalTerrainEncounter,terrainTravelWorldModifier,eligibleEncounterIndex,encounterOffer,guardedRoster,guardedMerchant,blockedByGuards,recordGuardDefeats,searchOffer,hasLostMerchantChoice,declineLostMerchant,completeGuardedOffer,preserveOffers};
});
