// Ascendance 3.36.22 — canonical Quest reward transactions.
// Static values come from WORKBOOK_DATABASE and the C2/C34/C56 authored reward
// tables. Equipment selection reads the room's decks, never client-picked rewards.
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./party-stash-rules-1061.js'):root.ascPartyStash1061,
  ()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074,
  ()=>node?require('./location-quest-rules-33627.js'):root.ascLocationQuestRules33627,
  ()=>node?require('./masterworks-downtime-rules-1061.js'):root.ascMasterworksDowntime1061,
  ()=>node?require('./q005-supply-rules-1061.js'):root.ascQ005Supply1061,
  ()=>node?require('./q004-scout-journal-1061.js'):root.ascQ004ScoutJournal1061,
  ()=>node?require('./q006-prisoners-1061.js'):root.ascQ006Prisoners1061,
  ()=>node?require('./party-resource-sources-v1058.js'):root.ascPartyResourceSources1058);
 if(node)module.exports=api;else root.ascQuestRewardRules33622=api;
})(globalThis,(stashRules,worldRules,locationRules,stockRules,q005Rules,q004Rules,q006Rules,partyResourceSources)=>{
 'use strict';
 const SPECS={"Q001":{"xp":100,"gold":75,"equip":"Common","item":null,"text":"100 XP; 75 Gold; draw 1 Equipment Card; +1 Reputation.+15 Gold if 4 villagers survive.","type":"Main","partyEquipment":false},"Q002":{"xp":125,"gold":100,"equip":"Common","item":null,"text":"125 XP; 100 Gold; draw 1 Equipment Card; gain 1 Supply for the next quest.","type":"Main","partyEquipment":false},"Q003":{"xp":75,"gold":50,"equip":null,"item":null,"text":"75 XP; 50 Gold; +1 Reputation; during WE002 reduce first Travel Encounter by 1 Goblin Scout.","type":"Optional","partyEquipment":false},"Q004":{"xp":150,"gold":125,"equip":"Rare","item":null,"text":"150 XP; 125 Gold; draw 1 Rare Equipment Card.","type":"Main","partyEquipment":false},"Q005":{"xp":175,"gold":150,"equip":"Rare","item":null,"text":"175 XP; 150 Gold; draw 1 Rare Equipment Card; remove 1 Elite Goblin from Q007 setup.","type":"Main","partyEquipment":false},"Q006":{"xp":100,"gold":75,"equip":null,"item":null,"text":"100 XP; 75 Gold; +2 Reputation; begin WE003 with +1 Party Morale.","type":"Optional","partyEquipment":false},"Q007":{"xp":175,"gold":150,"equip":"Rare","item":null,"text":"175 XP; 150 Gold; draw 1 Rare Equipment Card; remove 1 Siege Engine from Q008.","type":"Main","partyEquipment":false},"Q008":{"xp":200,"gold":175,"equip":"Epic","item":null,"text":"200 XP; 175 Gold; draw 1 Epic Equipment Card.","type":"Main","partyEquipment":false},"Q009":{"xp":125,"gold":100,"equip":null,"item":null,"text":"125 XP; 100 Gold; +2 Reputation; Captain Roland assists during Q010, allowing 1 additional Ally at setup.","type":"Optional","partyEquipment":false},"Q010":{"xp":225,"gold":200,"equip":"Epic","item":null,"text":"225 XP; 200 Gold; draw 1 Epic Equipment Card.","type":"Main","partyEquipment":false},"Q011":{"xp":250,"gold":200,"equip":"Epic","item":null,"text":"250 XP; 200 Gold; draw 1 Epic Equipment Card.","type":"Main","partyEquipment":false},"Q012":{"xp":300,"gold":0,"equip":"LegendaryEach","item":null,"text":"300 XP to each Hero; 1 Legendary Equipment Card per Hero; +3 Reputation; unlock Defender of Stonebrook; complete Campaign 1.","type":"Final Quest","partyEquipment":false},"Q013":{"xp":100,"gold":100,"equip":"AnyParty","item":"LT161","text":"100 XP; 100 Gold; draw 1 Equipment Card; retain LT161 Black Wax Seal as Campaign evidence.","type":"Main","partyEquipment":true},"Q014":{"xp":125,"gold":125,"equip":"Rare","item":null,"text":"125 XP; 125 Gold; +1 General Reputation; draw 1 Rare Equipment Card.","type":"Main","partyEquipment":true},"Q015":{"xp":80,"gold":75,"equip":null,"item":"LT162","text":"80 XP; 75 Gold; +1 Crown Watch Reputation; record Witness Testimony.","type":"Optional","partyEquipment":true},"Q016":{"xp":150,"gold":150,"equip":"Rare","item":null,"text":"150 XP; 150 Gold; draw 1 Rare Equipment Card; +1 General Reputation.","type":"Main","partyEquipment":true},"Q017":{"xp":100,"gold":100,"equip":null,"item":"LT163","text":"100 XP; 100 Gold; +1 Nightglass Reputation; record Quiet Crown Supply Network Destroyed.","type":"Optional","partyEquipment":true},"Q018":{"xp":175,"gold":175,"equip":"Rare","item":null,"text":"175 XP; 175 Gold; draw 1 Rare Equipment Card; +1 Archive of Seven Reputation.","type":"Main","partyEquipment":true},"Q019":{"xp":175,"gold":175,"equip":"Rare","item":null,"text":"175 XP; 175 Gold; draw 1 Rare Equipment Card.","type":"Main","partyEquipment":true},"Q020":{"xp":125,"gold":100,"equip":null,"item":"LT164","text":"125 XP; 100 Gold; +1 Archive of Seven Reputation; gain Royal Seal of the First King Campaign Quest Item.","type":"Optional","partyEquipment":true},"Q021":{"xp":200,"gold":200,"equip":"Epic","item":null,"text":"200 XP; 200 Gold; draw 1 Epic Equipment Card; +1 General Reputation.","type":"Main","partyEquipment":true},"Q022":{"xp":100,"gold":125,"equip":null,"item":null,"text":"100 XP; 125 Gold; +1 General Reputation; record each saved District and its faction aid.","type":"Optional","partyEquipment":true},"Q023":{"xp":225,"gold":225,"equip":"Epic","item":null,"text":"225 XP; 225 Gold; draw 1 Epic Equipment Card.","type":"Main","partyEquipment":true},"Q024":{"xp":300,"gold":0,"equip":"LegendaryEach","item":"LT166","text":"300 XP to each Hero; 1 Legendary Equipment Card per Hero; +3 General Reputation; unlock Wardens of Valewatch; complete Campaign II.","type":"Final Quest","partyEquipment":true},"Q025":{"xp":125,"gold":125,"equip":null,"item":null,"text":"125 XP; 125 Gold; +1 Deepdelver Guild Reputation.","type":"Main","partyEquipment":true},"Q026":{"xp":100,"gold":100,"equip":null,"item":"LT167","text":"100 XP; 100 Gold; gain LT167 Deepdelver Survey Map; +1 Deepdelver Guild Reputation if the Survivor was rescued.","type":"Optional","partyEquipment":true},"Q027":{"xp":175,"gold":175,"equip":"Rare","item":"LT168","text":"175 XP; 175 Gold; draw 1 Rare Equipment Card; gain LT168 Ember Relay Core.","type":"Main","partyEquipment":true},"Q028":{"xp":175,"gold":150,"equip":null,"item":null,"text":"175 XP; 150 Gold; +1 Deepdelver Guild Reputation.","type":"Main","partyEquipment":true},"Q029":{"xp":125,"gold":100,"equip":null,"item":"LT169","text":"125 XP; 100 Gold; gain LT169 Clan Key of Emberdeep; +1 Stone-Singer Circle Reputation.","type":"Optional","partyEquipment":true},"Q030":{"xp":200,"gold":200,"equip":"Epic","item":null,"text":"200 XP; 200 Gold; draw 1 Epic Equipment Card.","type":"Main","partyEquipment":true},"Q031":{"xp":200,"gold":200,"equip":null,"item":null,"text":"200 XP; 200 Gold; +1 Forge Council Reputation.","type":"Main","partyEquipment":true},"Q032":{"xp":150,"gold":125,"equip":null,"item":"LT170","text":"150 XP; 125 Gold; gain LT170 Heartstone Regulator; +1 Stone-Singer Circle Reputation.","type":"Optional","partyEquipment":true},"Q033":{"xp":225,"gold":225,"equip":"Epic","item":"LT171","text":"225 XP; 225 Gold; draw 1 Epic Equipment Card; gain LT171 Worldforge Master Key.","type":"Main","partyEquipment":true},"Q034":{"xp":150,"gold":150,"equip":null,"item":null,"text":"150 XP; 150 Gold; +1 General Reputation; record each saved facility.","type":"Optional","partyEquipment":true},"Q035":{"xp":250,"gold":250,"equip":"Epic","item":null,"text":"250 XP; 250 Gold; draw 1 Epic Equipment Card.","type":"Main","partyEquipment":true},"Q036":{"xp":350,"gold":0,"equip":"LegendaryEach","item":"LT172","text":"350 XP to each Hero; 1 Legendary Equipment Card per Hero; +3 General Reputation; gain LT172 Heartwarden Sigil; award 1 available LT155 Eternal Forge Ember and 1 available LT159 Crystal of Creation to the completing Hero; unlock Heartwardens of Ironhaven; complete Campaign III.","type":"Final Quest","partyEquipment":true},"Q037":{"xp":150,"gold":150,"equip":null,"item":null,"text":"150 XP; 150 Gold; +1 Eldergrove Circle Reputation.","type":"Main","partyEquipment":true},"Q038":{"xp":125,"gold":100,"equip":null,"item":"LT173","text":"125 XP; 100 Gold; gain LT173 Bloomward Tonic Formula; +1 Lantern Apothecary Reputation if Nemi is rescued.","type":"Optional","partyEquipment":true},"Q039":{"xp":200,"gold":200,"equip":"Rare","item":"LT174","text":"200 XP; 200 Gold; draw 1 Rare Equipment Card; gain LT174 Blightheart Sample.","type":"Main","partyEquipment":true},"Q040":{"xp":200,"gold":175,"equip":null,"item":null,"text":"200 XP; 175 Gold; +1 Rootwarden Reputation.","type":"Main","partyEquipment":true},"Q041":{"xp":150,"gold":125,"equip":null,"item":"LT175","text":"150 XP; 125 Gold; gain LT175 Thornsigil; +1 Eldergrove Circle Reputation.","type":"Optional","partyEquipment":true},"Q042":{"xp":225,"gold":225,"equip":"Epic","item":null,"text":"225 XP; 225 Gold; draw 1 Epic Equipment Card.","type":"Main","partyEquipment":true},"Q043":{"xp":225,"gold":200,"equip":null,"item":null,"text":"225 XP; 200 Gold; +1 Eldergrove Circle Reputation.","type":"Main","partyEquipment":true},"Q044":{"xp":175,"gold":150,"equip":null,"item":"LT176","text":"175 XP; 150 Gold; gain LT176 Heartseed Ward; +1 Spirit Court Reputation.","type":"Optional","partyEquipment":true},"Q045":{"xp":250,"gold":250,"equip":"Epic","item":"LT177","text":"250 XP; 250 Gold; draw 1 Epic Equipment Card; gain LT177 Heartseed Core.","type":"Main","partyEquipment":true},"Q046":{"xp":200,"gold":175,"equip":null,"item":null,"text":"200 XP; 175 Gold; +1 General Reputation; record saved Sites.","type":"Optional","partyEquipment":true},"Q047":{"xp":300,"gold":275,"equip":"Epic","item":null,"text":"300 XP; 275 Gold; draw 1 Epic Equipment Card.","type":"Main","partyEquipment":true},"Q048":{"xp":550,"gold":0,"equip":"LegendaryEach","item":"LT178","text":"550 XP to each Hero; 1 Legendary or Mythic-compatible Equipment Card per Hero; +3 General Reputation; gain LT178 Verdant Warden Sigil; unlock Wardens of the Verdant Reach; complete Campaign IV.","type":"Final Quest","partyEquipment":true},"Q049":{"xp":225,"gold":175,"equip":null,"item":null,"text":"225 XP; 175 Gold; +1 Ashenport Admiralty Reputation.","type":"Main","partyEquipment":true},"Q050":{"xp":150,"gold":125,"equip":null,"item":"LT179","text":"150 XP; 125 Gold; gain LT179 Tideglass Chart; +1 Freewake Consortium Reputation if Survivor rescued.","type":"Optional","partyEquipment":true},"Q051":{"xp":275,"gold":225,"equip":"Epic","item":"LT180","text":"275 XP; 225 Gold; draw 1 Epic Equipment; gain LT180 Bellbreaker Key.","type":"Main","partyEquipment":true},"Q052":{"xp":250,"gold":200,"equip":null,"item":null,"text":"250 XP; 200 Gold; +1 Ashenport Admiralty Reputation.","type":"Main","partyEquipment":true},"Q053":{"xp":175,"gold":150,"equip":null,"item":"LT181","text":"175 XP; 150 Gold; gain LT181 Ghost Fleet Pennant; +1 Freewake Consortium Reputation.","type":"Optional","partyEquipment":true},"Q054":{"xp":300,"gold":250,"equip":"Epic","item":null,"text":"300 XP; 250 Gold; draw 1 Epic Equipment.","type":"Main","partyEquipment":true},"Q055":{"xp":300,"gold":250,"equip":null,"item":null,"text":"300 XP; 250 Gold; +1 Tidewarden Reputation.","type":"Main","partyEquipment":true},"Q056":{"xp":200,"gold":175,"equip":null,"item":"LT182","text":"200 XP; 175 Gold; gain LT182 Beacon Lens; +1 Beacon Order Reputation.","type":"Optional","partyEquipment":true},"Q057":{"xp":350,"gold":300,"equip":"Epic","item":"LT183","text":"350 XP; 300 Gold; draw 1 Epic Equipment; gain LT183 Leviathan Chain Sigil.","type":"Main","partyEquipment":true},"Q058":{"xp":225,"gold":200,"equip":null,"item":null,"text":"225 XP; 200 Gold; +1 General Reputation; record saved Sites.","type":"Optional","partyEquipment":true},"Q059":{"xp":350,"gold":300,"equip":"Epic","item":null,"text":"350 XP; 300 Gold; draw 1 Epic Equipment.","type":"Main","partyEquipment":true},"Q060":{"xp":450,"gold":0,"equip":"LegendaryEach","item":"LT184","text":"450 XP each; 1 Legendary/Mythic-compatible Equipment per Hero; +3 General Reputation; gain LT184 Stormwarden Sigil; complete Campaign V.","type":"Final Quest","partyEquipment":true},"Q061":{"xp":250,"gold":200,"equip":null,"item":null,"text":"250 XP; 200 Gold; +1 Dune Wardens Reputation.","type":"Main","partyEquipment":true},"Q062":{"xp":175,"gold":150,"equip":null,"item":"LT185","text":"175 XP; 150 Gold; gain LT185 Sunscar Wayglass; +1 Glasswright Enclave Reputation if Survivor saved.","type":"Optional","partyEquipment":true},"Q063":{"xp":300,"gold":250,"equip":"Epic","item":"LT186","text":"300 XP; 250 Gold; draw 1 Epic Equipment; gain LT186 Crownshard of Dawn.","type":"Main","partyEquipment":true},"Q064":{"xp":300,"gold":250,"equip":null,"item":null,"text":"300 XP; 250 Gold; +1 Glasswright Enclave Reputation.","type":"Main","partyEquipment":true},"Q065":{"xp":200,"gold":175,"equip":null,"item":"LT187","text":"200 XP; 175 Gold; gain LT187 Oasis Covenant Seal; +1 Sunspire Concord Reputation.","type":"Optional","partyEquipment":true},"Q066":{"xp":350,"gold":300,"equip":"Epic","item":null,"text":"350 XP; 300 Gold; draw 1 Epic Equipment.","type":"Main","partyEquipment":true},"Q067":{"xp":350,"gold":300,"equip":null,"item":null,"text":"350 XP; 300 Gold; +1 Order of First Dawn Reputation.","type":"Main","partyEquipment":true},"Q068":{"xp":225,"gold":200,"equip":null,"item":"LT188","text":"225 XP; 200 Gold; gain LT188 First Dawn Prism; +1 Order of First Dawn Reputation.","type":"Optional","partyEquipment":true},"Q069":{"xp":400,"gold":350,"equip":"Epic","item":"LT189","text":"400 XP; 350 Gold; draw 1 Epic Equipment; gain LT189 Black Sun Key.","type":"Main","partyEquipment":true},"Q070":{"xp":250,"gold":225,"equip":null,"item":null,"text":"250 XP; 225 Gold; +1 General Reputation; record saved Sites.","type":"Optional","partyEquipment":true},"Q071":{"xp":400,"gold":350,"equip":"Epic","item":null,"text":"400 XP; 350 Gold; draw 1 Epic Equipment.","type":"Main","partyEquipment":true},"Q072":{"xp":550,"gold":0,"equip":"MythicEach","item":"LT190","text":"550 XP each; 1 Mythic-compatible Equipment per Hero; +3 General Reputation; gain LT190 Dawnbearer Sigil; unlock Dawnbearers of Sunspire; complete Campaign VI and the initial six-campaign saga.","type":"Final Quest","partyEquipment":true}};
 const EQUIPMENT={"EQ001":{"rarity":"Common","name":"Rusted Shortsword"},"EQ002":{"rarity":"Common","name":"Iron Shortsword"},"EQ003":{"rarity":"Common","name":"Iron Longsword"},"EQ004":{"rarity":"Uncommon","name":"Steel Longsword"},"EQ005":{"rarity":"Rare","name":"Knight's Longsword"},"EQ006":{"rarity":"Epic","name":"Flaming Longsword"},"EQ007":{"rarity":"Epic","name":"Vampiric Longsword"},"EQ008":{"rarity":"Legendary","name":"Dragonsteel Longsword"},"EQ009":{"rarity":"Rare","name":"Defender's Bastard Sword"},"EQ010":{"rarity":"Rare","name":"Duelist's Rapier"},"EQ011":{"rarity":"Epic","name":"Greatsword of the Vanguard"},"EQ012":{"rarity":"Legendary Artifact","name":"Blade of Ascendance"},"EQ013":{"rarity":"Common","name":"Woodcutter's Axe"},"EQ014":{"rarity":"Common","name":"Iron Hand Axe"},"EQ015":{"rarity":"Uncommon","name":"Steel Battle Axe"},"EQ016":{"rarity":"Rare","name":"Berserker's Greataxe"},"EQ017":{"rarity":"Rare","name":"Executioner's Axe"},"EQ018":{"rarity":"Epic","name":"Stormcleaver"},"EQ019":{"rarity":"Epic","name":"Bloodletter Axe"},"EQ020":{"rarity":"Legendary Artifact","name":"Worldsplitter"},"EQ021":{"rarity":"Common","name":"Iron Mace"},"EQ022":{"rarity":"Uncommon","name":"Steel Warhammer"},"EQ023":{"rarity":"Rare","name":"Maul of the Mountain"},"EQ024":{"rarity":"Rare","name":"Blessed Morningstar"},"EQ025":{"rarity":"Epic","name":"Skullcrusher"},"EQ026":{"rarity":"Epic","name":"Hammer of Justice"},"EQ027":{"rarity":"Legendary","name":"Titan's Maul"},"EQ028":{"rarity":"Legendary Artifact","name":"Relic of the First Forge"},"EQ029":{"rarity":"Common","name":"Iron Spear"},"EQ030":{"rarity":"Uncommon","name":"Steel Spear"},"EQ031":{"rarity":"Rare","name":"Pike of the Watch"},"EQ032":{"rarity":"Rare","name":"Halberd of the Vanguard"},"EQ033":{"rarity":"Epic","name":"Dragon Lance"},"EQ034":{"rarity":"Epic","name":"Trident of the Tides"},"EQ035":{"rarity":"Legendary","name":"Glaive of the Eclipse"},"EQ036":{"rarity":"Legendary Artifact","name":"Spear of the First King"},"EQ037":{"rarity":"Common","name":"Iron Dagger"},"EQ038":{"rarity":"Uncommon","name":"Steel Dagger"},"EQ039":{"rarity":"Rare","name":"Assassin's Dirk"},"EQ040":{"rarity":"Epic","name":"Venomfang"},"EQ041":{"rarity":"Epic","name":"Twinfang Blades"},"EQ042":{"rarity":"Epic","name":"Shadowfang"},"EQ043":{"rarity":"Legendary","name":"King's Mercy"},"EQ044":{"rarity":"Legendary Artifact","name":"Night's Whisper"},"EQ045":{"rarity":"Common","name":"Hunting Bow"},"EQ046":{"rarity":"Common","name":"Longbow"},"EQ047":{"rarity":"Rare","name":"Elven Longbow"},"EQ048":{"rarity":"Rare","name":"Recurve Bow"},"EQ049":{"rarity":"Epic","name":"Storm Bow"},"EQ050":{"rarity":"Epic","name":"Phoenix Bow"},"EQ051":{"rarity":"Legendary","name":"Starfall Longbow"},"EQ052":{"rarity":"Legendary Artifact","name":"Bow of the World Tree"},"EQ053":{"rarity":"Common","name":"Light Crossbow"},"EQ054":{"rarity":"Uncommon","name":"Heavy Crossbow"},"EQ055":{"rarity":"Rare","name":"Repeating Crossbow"},"EQ056":{"rarity":"Rare","name":"Sniper Crossbow"},"EQ057":{"rarity":"Epic","name":"Explosive Crossbow"},"EQ058":{"rarity":"Epic","name":"Arcane Ballista"},"EQ059":{"rarity":"Legendary","name":"Dragonkiller Crossbow"},"EQ060":{"rarity":"Legendary Artifact","name":"Heaven's Judgment"},"EQ061":{"rarity":"Common","name":"Apprentice's Staff"},"EQ062":{"rarity":"Uncommon","name":"Staff of Embers"},"EQ063":{"rarity":"Rare","name":"Staff of Frost"},"EQ064":{"rarity":"Rare","name":"Stormcaller's Staff"},"EQ065":{"rarity":"Epic","name":"Staff of Renewal"},"EQ066":{"rarity":"Epic","name":"Staff of the Ancient Grove"},"EQ067":{"rarity":"Legendary","name":"Archmage's Staff"},"EQ068":{"rarity":"Legendary Artifact","name":"Worldheart Staff"},"EQ069":{"rarity":"Common","name":"Apprentice's Wand"},"EQ070":{"rarity":"Uncommon","name":"Wand of Sparks"},"EQ071":{"rarity":"Rare","name":"Wand of Illusions"},"EQ072":{"rarity":"Rare","name":"Wand of Shadows"},"EQ073":{"rarity":"Epic","name":"Wand of Curses"},"EQ074":{"rarity":"Epic","name":"Wand of Time"},"EQ075":{"rarity":"Legendary","name":"Wand of the Phoenix"},"EQ076":{"rarity":"Mythic Artifact","name":"Scepter of Ascendance"},"EQ077":{"rarity":"Common","name":"Wooden Buckler"},"EQ078":{"rarity":"Common","name":"Iron Shield"},"EQ079":{"rarity":"Uncommon","name":"Tower Shield"},"EQ080":{"rarity":"Rare","name":"Spiked Shield"},"EQ081":{"rarity":"Common","name":"Padded Gambeson"},"EQ082":{"rarity":"Common","name":"Leather Jerkin"},"EQ083":{"rarity":"Uncommon","name":"Studded Leather"},"EQ084":{"rarity":"Rare","name":"Shadowleather Coat"},"EQ085":{"rarity":"Epic","name":"Warden's Hide"},"EQ086":{"rarity":"Common","name":"Chain Shirt"},"EQ087":{"rarity":"Uncommon","name":"Scale Mail"},"EQ088":{"rarity":"Rare","name":"Goblinbreaker Mail"},"EQ089":{"rarity":"Rare","name":"Blessed Chain"},"EQ090":{"rarity":"Epic","name":"Stormwoven Mail"},"EQ091":{"rarity":"Uncommon","name":"Iron Plate"},"EQ092":{"rarity":"Rare","name":"Knight's Plate"},"EQ093":{"rarity":"Epic","name":"Fortress Plate"},"EQ094":{"rarity":"Legendary","name":"Dragonhide Cuirass"},"EQ095":{"rarity":"Common","name":"Robes of the Adept"},"EQ096":{"rarity":"Rare","name":"Runed Battlerobes"},"EQ097":{"rarity":"Common","name":"Amulet of Vigor"},"EQ098":{"rarity":"Common","name":"Traveler's Charm"},"EQ099":{"rarity":"Uncommon","name":"Band of Recovery"},"EQ100":{"rarity":"Uncommon","name":"Scout's Compass"},"EQ101":{"rarity":"Uncommon","name":"Goblin Fang Talisman"},"EQ102":{"rarity":"Rare","name":"Ring of Guarding"},"EQ103":{"rarity":"Rare","name":"Lantern of True Paths"},"EQ104":{"rarity":"Rare","name":"Hunter's Quiver"},"EQ105":{"rarity":"Rare","name":"Consecrated Rosary"},"EQ106":{"rarity":"Rare","name":"Arcane Lens"},"EQ107":{"rarity":"Epic","name":"Belt of the Vanguard"},"EQ108":{"rarity":"Epic","name":"Cloak of Vanishing"},"EQ109":{"rarity":"Legendary","name":"Crown of Resolve"},"EQ110":{"rarity":"Mythic Artifact","name":"Relic of Ascendance"},"EQ111":{"rarity":"Common","name":"Militia Spear"},"EQ112":{"rarity":"Uncommon","name":"Goblin-Cleaver Falchion"},"EQ113":{"rarity":"Uncommon","name":"Watchtower Longbow"},"EQ114":{"rarity":"Rare","name":"Warg-Hunter Crossbow"},"EQ115":{"rarity":"Rare","name":"Sunhammer"},"EQ116":{"rarity":"Rare","name":"Arcane Channeling Staff"},"EQ117":{"rarity":"Epic","name":"Captain's Warblade"},"EQ118":{"rarity":"Epic","name":"Nightglass Daggers"},"EQ119":{"rarity":"Legendary","name":"Ashen Wardblade"},"EQ120":{"rarity":"Legendary","name":"Starfall Staff"},"EQ121":{"rarity":"Common","name":"Ember Wand"},"EQ122":{"rarity":"Common","name":"Storm Wand"},"EQ123":{"rarity":"Common","name":"Hexwood Wand"},"EQ124":{"rarity":"Common","name":"Oak Quarterstaff"},"EQ125":{"rarity":"Common","name":"Initiate's Scepter"},"EQ126":{"rarity":"Common","name":"Hunter's Shortbow"},"EQ127":{"rarity":"Common","name":"Longbow"},"EQ128":{"rarity":"Common","name":"Scout's Crossbow"},"EQ129":{"rarity":"Common","name":"Iron Greatsword"},"EQ130":{"rarity":"Common","name":"Raider's Greataxe"},"EQ131":{"rarity":"Common","name":"Smith's Hammer"},"EQ132":{"rarity":"Common","name":"Fighting Spear"},"EQ133":{"rarity":"Common","name":"Duelist's Foil"},"EQ134":{"rarity":"Common","name":"Balanced Daggers"},"EQ135":{"rarity":"Common","name":"Initiate's Robes"},"EQ136":{"rarity":"Common","name":"Channeler's Robes"},"EQ137":{"rarity":"Common","name":"Hardened Hide"},"EQ138":{"rarity":"Common","name":"Brigandine Vest"},"EQ139":{"rarity":"Common","name":"Apprentice Focus"},"EQ140":{"rarity":"Common","name":"Ember Charm"},"EQ141":{"rarity":"Common","name":"Carved Totem"},"EQ142":{"rarity":"Common","name":"Pilgrim's Holy Symbol"},"EQ143":{"rarity":"Common","name":"Duelist's Token"},"EQ144":{"rarity":"Common","name":"Field Toolkit"}};
 const EVENTS={"WE001":{"dayLimit":5,"next":"WE002","firstQuest":"Q001"},"WE002":{"dayLimit":6,"next":"WE003","firstQuest":"Q004"},"WE003":{"dayLimit":6,"next":"WE004","firstQuest":"Q007"},"WE004":{"dayLimit":null,"next":null,"firstQuest":"Q010"},"WE005":{"dayLimit":5,"next":"WE006","firstQuest":"Q013"},"WE006":{"dayLimit":6,"next":"WE007","firstQuest":"Q016"},"WE007":{"dayLimit":6,"next":"WE008","firstQuest":"Q019"},"WE008":{"dayLimit":null,"next":null,"firstQuest":"Q022"},"WE009":{"dayLimit":5,"next":"WE010","firstQuest":"Q025"},"WE010":{"dayLimit":6,"next":"WE011","firstQuest":"Q028"},"WE011":{"dayLimit":6,"next":"WE012","firstQuest":"Q031"},"WE012":{"dayLimit":null,"next":"WE013","firstQuest":"Q034"},"WE013":{"dayLimit":5,"next":"WE014","firstQuest":"Q037"},"WE014":{"dayLimit":6,"next":"WE015","firstQuest":"Q040"},"WE015":{"dayLimit":6,"next":"WE016","firstQuest":"Q043"},"WE016":{"dayLimit":null,"next":null,"firstQuest":"Q046"},"WE017":{"dayLimit":5,"next":"WE018","firstQuest":"Q049"},"WE018":{"dayLimit":6,"next":"WE019","firstQuest":"Q052"},"WE019":{"dayLimit":6,"next":"WE020","firstQuest":"Q055"},"WE020":{"dayLimit":null,"next":null,"firstQuest":"Q058"},"WE021":{"dayLimit":5,"next":"WE022","firstQuest":"Q061"},"WE022":{"dayLimit":6,"next":"WE023","firstQuest":"Q064"},"WE023":{"dayLimit":6,"next":"WE024","firstQuest":"Q067"},"WE024":{"dayLimit":null,"next":null,"firstQuest":"Q070"}};
 const XP_AT=[0,200,500,900,1400,2000,2700,3500,4400,5400,6500,7700,9000,10400,11900,13500];
 const ALIASES={'general':'general','stonebrook':'stonebrook','crown watch':'crownWatch','nightglass':'nightglass','archive of seven':'archiveSeven','deepdelver guild':'deepdelver','deepdelver':'deepdelver','ironhaven forge council':'forgeCouncil','forge council':'forgeCouncil','stone-singer circle':'stoneSinger','stone singer circle':'stoneSinger','eldergrove circle':'eldergroveCircle','rootwardens':'rootwardens','rootwarden':'rootwardens','lantern apothecary':'lanternApothecary','spirit court':'spiritCourt','ashenport admiralty':'ashenportAdmiralty','tidewarden order':'tidewardens','tidewarden':'tidewardens','tidewardens':'tidewardens','freewake consortium':'freewake','freewake':'freewake','beacon order':'beaconOrder','sunspire concord':'sunspireConcord','dune wardens':'duneWardens','dune warden':'duneWardens','glasswright enclave':'glasswrights','glasswrights':'glasswrights','glasswright':'glasswrights','order of first dawn':'firstDawn'};
 const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
 const party=g=>Array.isArray(g?.partyHeroes)?g.partyHeroes:[];
 const body=(g,h)=>h==='Aldric'?g:h==='Lyra'?g.lyra:h==='Seraphine'?g.seraphine:g.heroRuntimeStates?.[h]||g.extraHeroes?.[h];
 const surviving=g=>party(g).filter(h=>Number(body(g,h)?.hp||0)>0);
 function spec(id){return clone(SPECS[id]||null)}
 function instance(g){const c=g?.campaign||{};return String(c.instanceId32537||c.playerScaling32761?.current?.instance||'legacy')}
 function receiptKey(g,last){const c=g.campaign;return [instance(g),c.activeEvent||'NONE',last.quest,last.day,'Completed'].join('|')}
 function receipts(g){return g?.campaign?.questRewardReceipts33622||{}}
 function matchingReceipt(g,id){return Object.values(receipts(g)).find(row=>row.quest===id&&row.instance===instance(g))||null}
 const veiledCrownChoices=Object.freeze(['Destroy','Seal']);
 const mountainHeartChoices=Object.freeze(['Seal','Harmonize','Shatter']);
 const hollowBloomChoices=Object.freeze(['Purge','Seal','Reconcile']);
 const drownedTideChoices=Object.freeze(['Bind','Banish','Bargain']);
 const fallenSunChoices=Object.freeze(['Restore','Shatter','Bear']);
 const veiledCrown={quest:'Q024',event:'WE008',runtimeKey:'genericQuest',rewardKey:'c2Reward_Q024',proofField:'q024Sovereign',
  readEvidence:g=>worldRules()?.q024SovereignVictory(g)?clone(g.campaign.genericQuest.flags.q024SovereignDefeat1061):null,
  name:'Veiled Crown',objectives:'Crown Wards',bossName:'Veiled Sovereign',choices:veiledCrownChoices,
  choiceKey:'veiledCrownChoice',choiceField:'c2CrownOutcome',victoryField:'c2CampaignIIVictory',unlockField:'c2WardensUnlocked',
  rewardSource:'veiled-crown-choice',campaignNumber:'II',title:'Wardens of Valewatch',advanceDay:false};
 const mountainHeart={quest:'Q036',event:'WE012',location:'L124',firstBoss:'E067',finalBoss:'E068',
  name:'Mountain Heart',objectives:'Mountain Wards',bossName:'Heartforged King',choices:mountainHeartChoices,
  choiceKey:'mountainHeartChoice',choiceField:'c3MountainHeartChoice',defeatedFlag:'heartforgedDefeated',
  fateField:'c3KharvekFate',victoryField:'c3CampaignVictory',unlockField:'c3HeartwardensUnlocked',
  rewardSource:'mountain-heart-choice',campaignNumber:'III',title:'Heartwardens of Ironhaven'};
 const hollowBloom={quest:'Q048',event:'WE016',location:'L161',firstBoss:'E086',finalBoss:'E087',
  name:'Hollow Bloom',objectives:'Bloom Roots',bossName:'Hollow Bloom',choices:hollowBloomChoices,
  choiceKey:'hollowBloomChoice',choiceField:'c4HollowBloomChoice',defeatedFlag:'hollowBloomDefeated',
  fateField:'c4MaelorFate',victoryField:'c4CampaignVictory',unlockField:'c4WardensUnlocked',
  rewardSource:'hollow-bloom-choice',campaignNumber:'IV',title:'Wardens of the Verdant Reach',worldStateField:'c4FinaleState'};
 const drownedTide={quest:'Q060',event:'WE020',runtimeKey:'c56Quest',rewardKey:'c56Reward_Q060',proofField:'q060Leviathan',
  readEvidence:g=>worldRules()?.q060VictoryEvidence?.(g),
  name:'Leviathan Heart',objectives:'Deep Chains',bossName:'Leviathan Heart',choices:drownedTideChoices,
  choiceKey:'drownedTideChoice',choiceField:'c5LeviathanOutcome',fateField:'c5SerikFate',
  victoryField:'c5CampaignVictory',unlockField:'c5StormwardensUnlocked',rewardSource:'drowned-tide-choice',
  campaignNumber:'V',title:'Stormwardens of Ashenport',worldStateField:'c5FinaleState'};
 const fallenSun={quest:'Q072',event:'WE024',runtimeKey:'c56Quest',rewardKey:'c56Reward_Q072',proofField:'q072FallenSun',
  readEvidence:g=>worldRules()?.q072VictoryEvidence(g),name:'Fallen Crown',objectives:'Solar Crown Wards',
  bossName:'Fallen Sun',choices:fallenSunChoices,choiceKey:'fallenSunChoice',choiceField:'c6CrownOutcome',
  fateField:'c6AurelianFate',victoryField:'c6CampaignVictory',unlockField:'c6DawnbearersUnlocked',
  rewardSource:'fallen-sun-choice',campaignNumber:'VI',title:'Dawnbearers of Sunspire',worldStateField:'c6FinaleState'};
 const fallenSunReady=g=>finaleReady(g,fallenSun);
 const fallenSunChoiceReceipt=g=>finaleChoiceReceipt(g,fallenSun);
 const veiledCrownReady=g=>finaleReady(g,veiledCrown);
 const veiledCrownChoiceReceipt=g=>finaleChoiceReceipt(g,veiledCrown);
 const dawnbearerSigil='LT190';
 const isDawnbearerSigil=row=>(typeof row==='string'?row:row?.id)===dawnbearerSigil;
 function dawnbearerRecord(g){
  const record=g?.campaign?.q072Dawnbearer1061;
  return record?.instance===instance(g)&&fallenSunChoices.includes(record?.choice)&&
   ['fallen-sun-choice','prior-victory'].includes(record?.source)?record:null;
 }
 function recognizedDawnbearers(g){
  const c=g?.campaign;
  return c?.questStatus?.Q072==='Completed'&&c.campaignEnded===true&&c.c6CampaignVictory===true&&
   dawnbearerRecord(g)?.choice===c.c6CrownOutcome&&c.c6DawnbearersUnlocked===true&&
   (g.partyQuestItems||[]).some(isDawnbearerSigil);
 }
 function protectDawnbearerStock(g){
  for(const name of ['lootDeck','lootDiscard'])if(Array.isArray(g[name]))g[name]=g[name].filter(row=>!isDawnbearerSigil(row));
  for(const h of Object.keys(g.inventory||{}))if(Array.isArray(g.inventory[h]))g.inventory[h]=g.inventory[h].filter(row=>!isDawnbearerSigil(row));
  if(Array.isArray(g.partyQuestItems))g.partyQuestItems=g.partyQuestItems.filter(row=>!isDawnbearerSigil(row));
 }
 function preserveDawnbearerResources(before,after){
  protectDawnbearerStock(after);
  if(recognizedDawnbearers(before))(after.partyQuestItems??=[]).push(dawnbearerSigil);
 }
 function restoreDawnbearers(g){
  const c=g?.campaign;
  if(!c)return false;
  protectDawnbearerStock(g);
  const receipt=matchingReceipt(g,'Q072'),known=dawnbearerRecord(g);
  const choice=known?.choice??(receipt?.source===fallenSun.rewardSource?receipt.fallenSunChoice:c.c6CrownOutcome);
  if(c.questStatus?.Q072!=='Completed'||!fallenSunChoices.includes(choice)||
     !(known||receipt?.source===fallenSun.rewardSource||!c.q072LegacyChecked1061&&c.c6CampaignVictory===true&&
       c.history?.some(row=>row.quest==='Q072'&&row.event==='WE024'&&row.outcome==='Completed')))return false;
  c.c6DawnbearersUnlocked=true;c.c6CampaignVictory=true;c.campaignEnded=true;c.c6CrownOutcome=choice;
  c.c6InitialSagaCompleted=true;c.q072LegacyChecked1061=true;
  c.q072Dawnbearer1061={instance:instance(g),choice,source:known?.source??(receipt?.source===fallenSun.rewardSource?'fallen-sun-choice':'prior-victory')};
  (g.partyQuestItems??=[]).push(dawnbearerSigil);
  return true;
 }
 function preserveFallenSun(before,after,options){
  const c=after?.campaign;
  if(!c)return;
  const prior=before?.campaign,same=prior&&instance(before)===instance(after);
  const victory=same&&recognizedDawnbearers(before),currentFinale=same&&prior.currentQuest==='Q072'&&c.currentQuest==='Q072';
  const preservedDefeat=currentFinale&&prior.lastQuestOutcome?.q072Defeat===true&&prior.campaignEnded===true;
  const acceptedDefeat=currentFinale&&options?.phaseResult&&c.lastQuestOutcome?.q072Defeat===true&&
   c.questStatus?.Q072==='Failed'&&c.campaignEnded===true&&!surviving(after).length;
  const recap=acceptedDefeat?clone(c.c6FinaleState):null;
  preserveFinale(before,after,fallenSun,options);
  protectDawnbearerStock(after);
  if(c.currentQuest==='Q072'||c.questStatus?.Q072==='Completed')c.q072LegacyChecked1061=true;
  const victoryFields=['c6DawnbearersUnlocked','c6CampaignVictory','c6CrownOutcome','c6InitialSagaCompleted','q072Dawnbearer1061'];
  for(const key of victoryFields)if(victory)c[key]=clone(prior[key]);else delete c[key];
  for(const key of ['c6CampaignDefeat','c6BlackSunAscendant']){
   if(preservedDefeat)c[key]=true;else if(!acceptedDefeat)delete c[key];
  }
  if(victory){
   c.c6AurelianFate=prior.c6AurelianFate;c.c6FinaleState=clone(prior.c6FinaleState);
   (after.partyQuestItems??=[]).push(dawnbearerSigil);
  }else if(preservedDefeat){
   for(const key of ['c6AurelianFate','c6FinaleState','campaignEnded','downtime','day','history','lastQuestOutcome'])c[key]=clone(prior[key]);
   (c.questStatus??={}).Q072='Failed';
   if(c.c56Quest?.id==='Q072')c.c56Quest.resolved=true;
  }else if(recap){
   c.c6FinaleState=recap;
   if(recap.aurelianFate)c.c6AurelianFate=recap.aurelianFate;
  }else{
   delete c.c6FinaleState;delete c.c6AurelianFate;
  }
  if(currentFinale&&prior.campaignEnded===true)
   for(const key of ['afterQuestExplore32920','afterQuestExploreDismissed32920'])c[key]=clone(prior[key]);
 }
 function finaleReady(g,finale){
  const {quest,event,location,firstBoss,finalBoss,choiceField,victoryField,defeatedFlag,runtimeKey='c34Quest',rewardKey=`c34Reward_${quest}`,readEvidence}=finale;
  const c=g?.campaign,q=c?.[runtimeKey];
  if(c?.currentQuest!==quest||c.activeEvent!==event||c.campaignEnded||c.downtime||c[choiceField]||c[victoryField]||c[rewardKey]||
     c.questStatus?.[quest]!=='Available'||matchingReceipt(g,quest)||q?.id!==quest||q.resolved||
     g.phase!=='Hero Phase'||!surviving(g).length)return false;
  if(c.history?.some(entry=>entry.quest===quest&&entry.outcome==='Completed'))return false;
  if(readEvidence)return !!readEvidence(g);
  if(q.flags?.transformed!==true)return false;
  const tiles=Object.values(g.tiles||{}),wards=q.objectives||{},count=Object.keys(wards).length;
  // An existing solo save can have the older three-objective setup.
  if((count!==3&&(count!==2||party(g).length!==1))||!tiles.some(tile=>tile.id===location))return false;
  for(let index=0;index<count;index++){
   const ward=wards[`${location}#${index}`];
   if(ward?.loc!==location||ward.hp!==0||ward.max!==2)return false;
  }
  const bossId=enemy=>enemy.enemyId||enemy.workbookId||enemy.type;
  const bosses=tiles.flatMap(tile=>tile.enemies||[]).filter(enemy=>[firstBoss,finalBoss].includes(bossId(enemy)));
  return !bosses.some(enemy=>Number(enemy.hp)>0)&&
   (q.flags[defeatedFlag]===true||bosses.some(enemy=>bossId(enemy)===finalBoss&&enemy.hp===0));
 }
 const mountainHeartReady=g=>finaleReady(g,mountainHeart);
 const hollowBloomReady=g=>finaleReady(g,hollowBloom);
 const drownedTideReady=g=>finaleReady(g,drownedTide);
 function finaleChoiceReceipt(g,{quest,choiceKey}){
  const receipt=matchingReceipt(g,quest);
  return receipt?.[choiceKey]?clone(receipt):null;
 }
 const mountainHeartChoiceReceipt=g=>finaleChoiceReceipt(g,mountainHeart);
 const hollowBloomChoiceReceipt=g=>finaleChoiceReceipt(g,hollowBloom);
 const drownedTideChoiceReceipt=g=>finaleChoiceReceipt(g,drownedTide);
 function preserveFinale(before,after,finale,{phaseResult=false}={}){
  const c=before?.campaign,nc=after?.campaign;
  if(!c||!nc)return;
  const {quest,choiceField,fateField,victoryField,unlockField,defeatedFlag,worldStateField,runtimeKey='c34Quest',rewardKey=`c34Reward_${quest}`}=finale;
  const records=[choiceField,fateField,worldStateField].filter(Boolean);
  for(const key of records){
   if(Object.hasOwn(c,key))nc[key]=clone(c[key]);else delete nc[key];
  }
  if(c.currentQuest!==quest||nc.currentQuest!==quest)return;
  const flags=defeatedFlag&&nc[runtimeKey]?.id===quest?nc[runtimeKey].flags:null;
  if(flags&&c[runtimeKey]?.flags?.[defeatedFlag]===true)flags[defeatedFlag]=true;
  else if(flags&&!phaseResult)delete flags[defeatedFlag];
  if(c[choiceField]||(worldStateField&&c.questStatus?.[quest]==='Completed')){
   for(const key of [victoryField,unlockField,rewardKey,'campaignEnded','downtime','day','history','lastQuestOutcome'])nc[key]=clone(c[key]);
   if(nc[runtimeKey]?.id===quest)nc[runtimeKey].resolved=true;
  }
  if(c.questStatus?.[quest]==='Completed')(nc.questStatus??={})[quest]='Completed';
  else if(nc.questStatus?.[quest]==='Completed'){
   if(c.questStatus?.[quest])nc.questStatus[quest]=c.questStatus[quest];else delete nc.questStatus[quest];
  }
 }
 function preserveVeiledCrown(before,after){
  const c=after?.campaign;if(!c)return;
  if(before?.campaign&&instance(before)===instance(after)){
   preserveFinale(before,after,veiledCrown);
   constrainCrownFragment(before,after);
  }else delete c[veiledCrown.choiceField];
 }
 const preserveMountainHeart=(before,after,options)=>preserveFinale(before,after,mountainHeart,options);
 const preserveHollowBloom=(before,after,options)=>preserveFinale(before,after,hollowBloom,options);
 function preserveDrownedTide(before,after,options){
  const prior=before?.campaign,c=after?.campaign,last=c?.lastQuestOutcome;
  const currentFinale=prior?.currentQuest==='Q060'&&c?.currentQuest==='Q060';
  const defeated=options?.phaseResult&&currentFinale&&
   last?.quest==='Q060'&&last.outcome==='Failed'&&last.day===prior.day&&last.q060Defeat===true&&
   c.campaignEnded===true&&c.questStatus?.Q060==='Failed'&&!surviving(after).length;
  const defeatRecap=defeated?c.c5FinaleState:null;
  preserveFinale(before,after,drownedTide,options);
  if(defeatRecap){
   c.c5FinaleState=clone(defeatRecap);
   if(defeatRecap.serikFate)c.c5SerikFate=defeatRecap.serikFate;
  }
  if(currentFinale&&prior.campaignEnded===true){
   for(const key of ['afterQuestExplore32920','afterQuestExploreDismissed32920'])c[key]=clone(prior[key]);
   if(prior.lastQuestOutcome?.q060Defeat===true){
    for(const key of ['c5CampaignDefeat','c5AshenportDrowned','campaignEnded','downtime','day','history','lastQuestOutcome'])c[key]=clone(prior[key]);
    (c.questStatus??={}).Q060='Failed';
    if(c.c56Quest?.id==='Q060')c.c56Quest.resolved=true;
   }
  }
 }
 function finishFinale(before,choice,finale,{id,actor,now=new Date().toISOString()}={}){
  const {quest,event,name,choices,choiceKey,choiceField,fateField,victoryField,unlockField,rewardSource,campaignNumber,title,
   runtimeKey='c34Quest',rewardKey=`c34Reward_${quest}`,proofField,readEvidence,advanceDay=true}=finale;
  if(!choices.includes(choice)||typeof id!=='string'||!id||id.length>200||!party(before).includes(actor)){
   const available=choices.length===2?choices.join(' or '):`${choices[0]}, ${choices[1]}, or ${choices[2]}`;
   return {error:`Choose ${available} with a participating Hero.`};
  }
  const prior=finaleChoiceReceipt(before,finale);
  if(prior){
   if(prior.choiceCommandId===id&&prior.choiceActor===actor&&prior[choiceKey]===choice)return {duplicate:true,receipt:prior};
   return {error:`The ${name} decision is already recorded.`};
  }
  const day=before.campaign?.day;
  if(!finaleReady(before,finale)||!Number.isSafeInteger(day)||day<1)return {error:`Destroy all ${finale.objectives} and defeat the ${finale.bossName} before choosing.`};
  const game=clone(before),c=game.campaign;
  const outcome={quest,outcome:'Completed',day};
  if(proofField)outcome[proofField]=readEvidence(before);
  const history=[...(c.history||[]),{event,...outcome,at:now,heroes32548:[...party(game)],
   kills32548:Object.fromEntries(party(game).map(hero=>[hero,Number(game.heroKills3259?.[hero]||0)])),[choiceKey]:choice}];
  const questStatus={...c.questStatus,[quest]:'Completed'};
  const proposed={...game,campaign:{...c,questStatus,history,lastQuestOutcome:outcome}};
  const reward=awardTransition(game,proposed,{actor,now,[choiceKey]:choice});
  if(!reward.changed)return {error:reward.error||`The ${name} rewards could not be settled.`};

  const receipt={...reward.receipt,source:rewardSource,[choiceKey]:choice,choiceCommandId:id,choiceActor:actor};
  c.questRewardReceipts33622[receipt.key]=receipt;
  Object.assign(c,{questStatus,history,lastQuestOutcome:outcome,day:day+Number(advanceDay),downtime:true,campaignEnded:true,
   [choiceField]:choice,[victoryField]:true,[unlockField]:true,[rewardKey]:true});
  if(fateField)c[fateField]='Defeated';
  c[runtimeKey].resolved=true;
  c.afterQuestExplore32920={...c.afterQuestExplore32920,active:false,quest};
  c.afterQuestExploreDismissed32920={...c.afterQuestExploreDismissed32920,[quest]:true};
  c.effects=[...new Set([...(c.effects||[]),`${name} outcome: ${choice}.`,`Campaign ${campaignNumber} Victory — ${title} unlocked.`])];
  (game.adventureLog??=[]).unshift(`${name} outcome: ${choice}. Campaign ${campaignNumber} completed.`);
  return {game,receipt:clone(receipt),duplicate:false};
 }
 const crownFragment='LT165';
 const isCrownFragment=row=>(typeof row==='string'?row:row?.id)===crownFragment;
 function constrainCrownFragment(before,after,{allowCarriedChanges=false}={}){
  function retain(old,rows){
   const prior=Array.isArray(old)?old:[],incoming=Array.isArray(rows)?rows:[];
   if(!prior.some(isCrownFragment)&&!incoming.some(isCrownFragment))return rows;
   const kept=incoming.filter(row=>!isCrownFragment(row));
   for(const [index,row]of prior.entries())if(isCrownFragment(row))kept.splice(index,0,clone(row));
   return kept;
  }
  for(const field of ['lootDeck','lootDiscard','partyQuestItems']){
   const rows=retain(before[field],after[field]);if(rows!==undefined)after[field]=rows;
  }
  if(allowCarriedChanges){
   const held=inventory=>Object.values(inventory||{}).flat().filter(isCrownFragment);
   const total=rows=>rows.reduce((n,row)=>n+Number(row.qty??1),0);
   const proposed=held(after.inventory);
   if(proposed.every(row=>row.kind==='loot')&&total(proposed)===total(held(before.inventory)))return;
  }
  for(const hero of new Set([...Object.keys(before.inventory||{}),...Object.keys(after.inventory||{})])){
   const rows=retain(before.inventory?.[hero],after.inventory?.[hero]);if(rows!==undefined)(after.inventory??={})[hero]=rows;
  }
 }
 function finishVeiledCrown(before,choice,options){
  const result=finishFinale(before,choice,veiledCrown,options),g=result.game;
  if(!g||choice!=='Destroy')return result;
  const receipt=g.campaign.questRewardReceipts33622[result.receipt.key];
  const stash=(g.campaign.partyStash1061?.items||[]).map(entry=>entry?.item);
  const outside=[g.lootDiscard,g.partyQuestItems,stash,...Object.values(g.inventory||{})]
   .some(rows=>Array.isArray(rows)&&rows.some(isCrownFragment));
  const stock=stockRules(),deck=stock.lootStock(g),copies=deck.filter(isCrownFragment);
  let grant={item:crownFragment,status:outside?'already accounted for':'unavailable'};
  if(!outside&&copies.length===1&&stock.lootCopyCount(copies[0],crownFragment)===1){
   const living=surviving(g),hero=living.includes(options.actor)?options.actor:living[0];
   g.lootDeck=stock.takeLootCopies(deck,crownFragment,1);
   ((g.inventory??={})[hero]??=[]).push({key:'loot:'+crownFragment,kind:'loot',id:crownFragment,qty:1});
   grant={item:crownFragment,status:'awarded',hero};
   (g.adventureLog??=[]).unshift(hero+' recovers LT165 Veiled Crown Fragment.');
  }
  receipt.q024CrownFragment1061=grant;
  return {...result,receipt:clone(receipt)};
 }
 function finishMountainHeart(before,choice,options){
  const result=finishFinale(before,choice,mountainHeart,options);
  if(result.game&&restoreMountainHeartLoot(result.game).length)result.receipt=mountainHeartChoiceReceipt(result.game);
  return result;
 }
 function finishHollowBloom(before,choice,options){
  const result=finishFinale(before,choice,hollowBloom,options);
  const c=result.game?.campaign;
  if(c)c.c4FinaleState={finalBlight:c.c4Blight??2,savedSites:clone(c.c4SavedSites||[]),
   spiritAnchorsRestored:c.c4SpiritAnchorsRestored===true,freeSpiritsAllied:c.c4FreeSpiritsAllied===true,
   maelorFate:c.c4MaelorFate,hollowBloomChoice:c.c4HollowBloomChoice};
  return result;
 }
 function finishDrownedTide(before,choice,options){
  const result=finishFinale(before,choice,drownedTide,options);
  const c=result.game?.campaign;
  if(c)c.c5FinaleState={finalDoomtide:c.c5Doomtide??2,savedSites:clone(c.c5SavedSites||[]),
   factionReputation:clone(c.factionReputation3342||{}),serikFate:c.c5SerikFate,leviathanOutcome:c.c5LeviathanOutcome};
  return result;
 }
 function finishFallenSun(before,choice,options){
  const result=finishFinale(before,choice,fallenSun,options);
  const c=result.game?.campaign;
  if(c){
   c.q072LegacyChecked1061=true;c.c6InitialSagaCompleted=true;
   c.c6FinaleState={finalSunfall:c.c6Sunfall??2,savedSites:clone(c.c6SavedSites||[]),
    factionReputation:clone(c.factionReputation3342||{}),aurelianFate:c.c6AurelianFate,crownOutcome:c.c6CrownOutcome};
   restoreDawnbearers(result.game);
  }
  return result;
 }
 function breakwaterCompleted(before,after,options){
  const c=before.campaign,p=after.campaign,quest=c.c56Quest,result=p.lastQuestOutcome.q052Breakwater;
  const round=before.round,priorHold=quest?.counters?.hold??0;
  if(!options.phaseResult||c.activeEvent!=='WE018'||c.downtime||c.campaignEnded||quest?.id!=='Q052'||quest.resolved||
     !Number.isSafeInteger(round)||round<6||!Number.isSafeInteger(priorHold)||priorHold<5||priorHold>=round||
     (round>6&&priorHold<6)||result?.round!==round||result.hold!==round||result.outcome!=='Completed'||
     after.phase!=='Hero Phase'||(after.round!==round&&after.round!==round+1)||!surviving(after).length||
     p.c5BreakwaterHolds!==true||!result.sectionHealth||Array.isArray(result.sectionHealth))return false;
  const revealed=(g,loc)=>Object.values(g.tiles||{}).some(tile=>tile?.id===loc&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown);
  if(!revealed(before,'L169')||!revealed(after,'L169')||revealed(before,'L179')!==revealed(after,'L179'))return false;
  const sections=[['L169#0','L169'],['L169#1','L169']];
  if(party(before).length>1&&revealed(before,'L179'))sections.push(['L179#0','L179']);
  if(Object.keys(result.sectionHealth).length!==sections.length)return false;
  const settled=p.c56Quest;
  if(p.currentQuest==='Q052'&&(settled?.id!=='Q052'||settled.resolved!==true||settled.counters?.hold!==result.hold))return false;
  let alive=0;
  for(const [id,loc] of sections){
   const original=quest.objectives?.[id],hp=result.sectionHealth[id];
   if(original?.loc!==loc||original.max!==3||!Number.isInteger(original.hp)||original.hp<0||original.hp>3||
      !Number.isInteger(hp)||hp<0||hp>original.hp)return false;
   if(settled?.id==='Q052'){
    const section=settled.objectives?.[id];
    if(section?.loc!==loc||section.max!==3||section.hp!==hp)return false;
   }
   if(hp>0)alive++;
  }
  return alive>=2&&result.alive===alive&&result.destroyed===sections.length-alive;
 }
 function cathedralCompleted(before,after,{phaseResult}){
  const prior=before.campaign,c=after.campaign,proof=c.lastQuestOutcome.q054Cathedral;
  if(prior.activeEvent!=='WE018'||prior.downtime||prior.campaignEnded||prior.c56Quest?.id!=='Q054'||
     prior.c56Quest.resolved||!surviving(phaseResult?after:before).length||!proof||c.c5DrownedChoirSilenced!==true||
     (c.currentQuest==='Q054'&&(c.c56Quest?.id!=='Q054'||c.c56Quest.resolved!==true)))return false;
  const world=worldRules();
  if(phaseResult){
   if(!world?.q054VerifyPhaseVictory?.(before,after,proof))return false;
  }else{
   const evidence=world?.q054VictoryEvidence?.(before);
   if(!evidence||JSON.stringify(evidence)!==JSON.stringify(proof))return false;
  }
  // WE018's deadline can settle a separate event reward in the same transaction.
  if(c.activeEvent!==prior.activeEvent)return true;
  const expected=Math.max(0,Math.min(8,Number(prior.c5Doomtide??2)-Number(proof.reductionEligible)));
  return Number(c.c5Doomtide??2)===expected;
 }
 function maelstromAttempt(g){
  const q=g?.campaign?.c56Quest;
  if(q?.id!=='Q055')return null;
  const storm=q.counters?.storm,{q055RevealStorm:revealStorm,q055Guards:guards}=q.flags||{};
  if(!Number.isInteger(storm)||storm<0||storm>8||!Number.isInteger(revealStorm)||revealStorm<0||revealStorm>=8||
     revealStorm>storm||!Array.isArray(guards)||!guards.length||guards.some(uid=>typeof uid!=='string'||!uid)||
     new Set(guards).size!==guards.length)return null;
  if((locationRules()?.q055RouteIds?.(g)?.length??0)<3)return null;
  const endpoints=Object.entries(g.tiles||{}).filter(([,tile])=>tile?.id==='L189'&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown);
  if(endpoints.length!==1)return null;
  return {tileKey:endpoints[0][0],storm,revealStorm,guards};
 }
 function maelstromGuardStatus(g,guards){
  const living=new Set(),guardIds=new Set(guards);
  for(const tile of Object.values(g.tiles||{}))for(const enemy of tile?.enemies||[]){
   const uid=enemy?.enemyUid1074||enemy?.roomEnemyId3301||enemy?.uid;
   if(guardIds.has(uid)&&Number(enemy.hp)>0)living.add(uid);
  }
  const knownDefeats=g.campaign?.c56Quest?.flags?.q055DefeatedGuards;
  const defeated=new Set(Array.isArray(knownDefeats)?knownDefeats:[]);
  return {living,defeated};
 }
 function maelstromProof(g,attempt){
  const tile=g.tiles?.[attempt.tileKey],world=worldRules();
  if(tile?.id!=='L189'||tile.revealed===false||tile.unrevealed||tile.faceDown||tile.enemies?.some(enemy=>Number(enemy.hp)>0))return null;
  const hero=surviving(g).find(id=>world?.key(world.pos(g,id))===attempt.tileKey);
  return hero?{tileKey:attempt.tileKey,hero,storm:attempt.storm,revealStorm:attempt.revealStorm,
   guards:[...attempt.guards],reductionEligible:attempt.storm<=5}:null;
 }
 function maelstromActive(g){
  const c=g?.campaign;
  return c?.currentQuest==='Q055'&&c.activeEvent==='WE019'&&!c.downtime&&!c.campaignEnded&&
   (c.questStatus?.Q055??'Available')==='Available'&&!c.c56Quest?.resolved;
 }
 function q055VictoryEvidence(g){
  if(!maelstromActive(g))return null;
  const attempt=maelstromAttempt(g);
  if(!attempt)return null;
  const {living,defeated}=maelstromGuardStatus(g,attempt.guards);
  return !living.size&&attempt.guards.every(uid=>defeated.has(uid))?maelstromProof(g,attempt):null;
 }
 function maelstromPhaseProof(before,after,proof){
  const prior=maelstromAttempt(before);
  if(!prior||after.phase!=='Hero Phase'||(after.round!==before.round&&after.round!==before.round+1)||
     (proof.storm!==prior.storm&&proof.storm!==Math.min(8,prior.storm+1)))return null;
  const previous=maelstromGuardStatus(before,prior.guards);
  const actual=maelstromGuardStatus(after,prior.guards);
  if(actual.living.size||prior.guards.some(uid=>!previous.living.has(uid)&&!previous.defeated.has(uid)))return null;
  if(after.campaign.currentQuest==='Q055'){
   const attempt=maelstromAttempt(after);
   if(!attempt||attempt.tileKey!==prior.tileKey||attempt.storm!==proof.storm||attempt.revealStorm!==prior.revealStorm||
      JSON.stringify(attempt.guards)!==JSON.stringify(prior.guards)||prior.guards.some(uid=>!actual.defeated.has(uid)))return null;
  }
  return maelstromProof(after,{...prior,storm:proof.storm});
 }
 function maelstromCompleted(before,after,{phaseResult}){
  const prior=before.campaign,c=after.campaign,proof=c.lastQuestOutcome.q055Maelstrom;
  if(!maelstromActive(before)||!proof||c.c5MaelstromRouteCharted!==true||
     (c.currentQuest==='Q055'&&(c.c56Quest?.id!=='Q055'||c.c56Quest.resolved!==true)))return false;
  const evidence=phaseResult?maelstromPhaseProof(before,after,proof):q055VictoryEvidence(before);
  if(!evidence||JSON.stringify(evidence)!==JSON.stringify(proof))return false;
  // WE019 can also award its independent all-quests benefit when the event advances.
  if(c.activeEvent!==prior.activeEvent)return true;
  const doomtide=Math.max(0,Math.min(8,Number(prior.c5Doomtide??2)-Number(proof.reductionEligible)));
  return Number(c.c5Doomtide??2)===doomtide;
 }
 const stormCoastSettlement={
  Q056:{proof:'q056Beacon',effect:'c5BeaconRestored',error:'Q056 requires every Lens Segment to be restored, including the segment in Beacon Vault.'},
  Q057:{proof:'q057LeviathanChains',effect:'c5OuterChainsBroken',error:'Q057 requires every Chain Anchor to be destroyed and Admiral Serik Vane to be defeated.'},
 };
 function hasQuestItem(g,id){
  return Array.isArray(g.partyQuestItems)&&g.partyQuestItems.some(item=>(typeof item==='string'?item:item?.id)===id);
 }
 function goblinBannerVictoryReady(g){
  const c=g?.campaign,q=c?.genericQuest,authority=g?.q012BannerAuthority1061,proof=g?.q012GoblinKingDefeat1061;
  if(c?.currentQuest!=='Q012'||c.activeEvent!=='WE004'||c.downtime||c.campaignEnded||!surviving(g).length||
     (authority?.remaining??q?.counters?.banners)!==0||!proof?.uid||g.tiles?.[proof.tileKey]?.id!=='L021'||
     authority&&authority.tileKey!==proof.tileKey||g.roomAuthority3300&&!authority)return false;
  return !Object.values(g.tiles||{}).some(tile=>(tile.enemies||[]).some(enemy=>Number(enemy.hp)>0&&
    !enemy.summoned1074&&!enemy.encounterToken&&worldRules()?.enemyId(enemy)==='E032'));
 }
 const ancientBanner='LT134';
 const isAncientBanner=item=>(typeof item==='string'?item:item?.id)===ancientBanner;
 function gainAncientBanner(g,source,day){
  const c=g.campaign;
  if(c.ancientBanner1061)return false;
  const spent=Array.isArray(g.craftedSpecials)&&g.craftedSpecials.some(item=>item?.recipeId==='CR199');
  c.ancientBanner1061={quest:'Q012',event:'WE004',instance:instance(g),day,source};
  if(spent)return false;
  const held=hasQuestItem(g,ancientBanner)||Object.values(g.inventory||{}).some(rows=>rows.some(isAncientBanner))||
   c.partyStash1061?.items?.some(entry=>isAncientBanner(entry?.item));
  if(!held)(g.partyQuestItems??=[]).push(ancientBanner);
  for(const key of ['lootDeck','lootDiscard'])if(Array.isArray(g[key]))g[key]=g[key].filter(item=>!isAncientBanner(item));
  return true;
 }
 function historicalGoblinBanner(g){
  const c=g?.campaign;if(!c||c.ancientBanner1061||c.questStatus?.Q012!=='Completed')return false;
  const receipt=matchingReceipt(g,'Q012'),history=Array.isArray(c.history)&&c.history.find(row=>row?.quest==='Q012'&&row.event==='WE004'&&row.outcome==='Completed');
  const terminal=c.campaignEnded===true&&c.currentQuest==='Q012'&&c.activeEvent==='WE004'&&c.genericQuest?.id==='Q012'&&
   c.genericQuest.resolved===true&&c.genericQuest.counters?.banners===0&&Object.values(g.tiles||{}).some(tile=>tile.id==='L021')&&
   !Object.values(g.tiles||{}).some(tile=>(tile.enemies||[]).some(enemy=>Number(enemy.hp)>0&&worldRules()?.enemyId(enemy)==='E032'));
  if(receipt?.event!=='WE004'&&!(history&&terminal))return false;
  if(receipt?.questItems?.includes(ancientBanner)){
   c.ancientBanner1061={quest:'Q012',event:'WE004',instance:instance(g),day:receipt.day,source:'prior-receipt'};
   return false;
  }
  return gainAncientBanner(g,'prior-victory',receipt?.day??history?.day);
 }
 const goblinTrophyRecipes={LT094:['CR187','CR200'],LT160:['CR190']};
 const goblinTrophyIds=Object.keys(goblinTrophyRecipes);
 const trophyId=item=>typeof item==='string'?item:item?.id;
 const trophyCopies=(items,id)=>(Array.isArray(items)?items:[]).reduce((sum,item)=>{
  if(trophyId(item)!==id)return sum;
  const quantity=Number(item?.qty??1);
  return sum+(Number.isSafeInteger(quantity)&&quantity>0?quantity:0);
 },0);
 function trophyRecipient(g,actor){
  const eligible=surviving(g).filter(hero=>g.inventory?.[hero]==null||Array.isArray(g.inventory[hero]));
  return eligible.includes(actor)?actor:eligible[0];
 }
 function settlePhysicalTrophy(g,id,hero,stock,spentRecipes){
  const stash=g.campaign.partyStash1061?.items?.map(entry=>entry?.item)||[];
  const holder=Object.keys(g.inventory||{}).find(owner=>trophyCopies(g.inventory[owner],id)>0);
  if(holder||trophyCopies(stash,id)||trophyCopies(g.partyQuestItems,id))return {status:'held',...(holder?{hero:holder}:{})};
  if(trophyCopies(g.lootDiscard,id)||(Array.isArray(g.craftedSpecials)&&
     g.craftedSpecials.some(item=>spentRecipes.includes(item?.recipeId))))return {status:'spent'};
  if(!hero||trophyCopies(g.lootDeck,id)!==1||stock.lootStock(g).reduce((sum,item)=>sum+stock.lootCopyCount(item,id),0)!==1){
   return {status:'unavailable'};
  }
  g.lootDeck=stock.takeLootCopies(g.lootDeck,id,1);
  (g.inventory??={})[hero]??=[];
  g.inventory[hero].push({key:'loot:'+id,kind:'loot',id,qty:1});
  return {status:'awarded',hero};
 }
 const mountainHeartLoot=[
  {id:'LT155',field:'mountainHeartEmber1061',name:'the Eternal Forge Ember',spentRecipes:['CR198']},
  {id:'LT159',field:'mountainHeartCrystal1061',name:'the Crystal of Creation',spentRecipes:[]},
 ];
 function mountainHeartLootReceipt(g){
  const c=g?.campaign,receipt=matchingReceipt(g,mountainHeart.quest);
  if(c?.questStatus?.Q036!=='Completed'||c.c3CampaignVictory!==true||!receipt||
     receipt.event!==mountainHeart.event||receipt.source!==mountainHeart.rewardSource||
     !Number.isSafeInteger(receipt.day)||receipt.day<1||!mountainHeartChoices.includes(receipt.mountainHeartChoice)||
     c.c3MountainHeartChoice!==receipt.mountainHeartChoice||typeof receipt.choiceCommandId!=='string'||
     !receipt.choiceCommandId||receipt.choiceCommandId.length>200||
     !Array.isArray(c.history)||!c.history.some(entry=>entry?.quest===mountainHeart.quest&&entry.event===mountainHeart.event&&
      entry.outcome==='Completed'&&entry.day===receipt.day&&entry.mountainHeartChoice===receipt.mountainHeartChoice))return null;
  const key=[instance(g),mountainHeart.event,mountainHeart.quest,receipt.day,'Completed'].join('|');
  if(receipt.key!==key||receipts(g)[key]!==receipt)return null;
  return receipt;
 }
 const verifiedMountainHeartVictory=g=>!!mountainHeartLootReceipt(g);
 function restoreMountainHeartItem(g,receipt,{id,field,name,spentRecipes}){
  if(!receipt||receipt[field])return null;
  const stock=stockRules();if(!stock)return null;
  const award={itemId:id,...settlePhysicalTrophy(g,id,trophyRecipient(g,receipt.choiceActor),stock,spentRecipes)};
  receipt[field]=award;
  if(award.status==='awarded')(g.adventureLog??=[]).unshift(`Mountain Heart reward — ${award.hero} gains ${name}.`);
  return clone(award);
 }
 const restoreMountainHeartEmber=g=>restoreMountainHeartItem(g,mountainHeartLootReceipt(g),mountainHeartLoot[0]);
 function restoreMountainHeartLoot(g){
  const receipt=mountainHeartLootReceipt(g);
  return receipt?mountainHeartLoot.map(item=>restoreMountainHeartItem(g,receipt,item)).filter(Boolean):[];
 }
 function settleWarChiefSignet(g,day,{actor}={}){
  const c=g?.campaign,q005=q005Rules(),stock=stockRules();
  if(!c||c.q005WarChiefSignet1061||!q005||!stock||!Number.isSafeInteger(day)||day<1)return null;
  const item=settlePhysicalTrophy(g,q005.signet,trophyRecipient(g,actor),stock,['CR186','CR200']);
  return clone(c.q005WarChiefSignet1061={quest:'Q005',event:'WE002',instance:instance(g),day,...item});
 }
 function validGoblinProof(g,proof,sources){
  return proof?.quest==='Q012'&&proof.event==='WE004'&&proof.instance===instance(g)&&
   Number.isSafeInteger(proof.day)&&proof.day>0&&sources.includes(proof.source);
 }
 const heroWrit='LT135';
 function settleHeroWrit(g,source,day){
  const c=g?.campaign;
  if(!c||c.q012HeroWrit1061||!Number.isSafeInteger(day)||day<1||!['Q012-victory','prior-victory'].includes(source))return null;
  const stashed=c.partyStash1061?.items;
  const owned=hasQuestItem(g,heroWrit)||Object.values(g.inventory||{}).some(rows=>trophyCopies(rows,heroWrit)>0)||
   Array.isArray(stashed)&&stashed.some(entry=>trophyCopies([entry?.item],heroWrit)>0);
  const spent=trophyCopies(g.lootDiscard,heroWrit)>0||
   Array.isArray(g.craftedSpecials)&&g.craftedSpecials.some(entry=>entry?.recipeId==='CR200');
  const award={quest:'Q012',event:'WE004',instance:instance(g),day,source,itemId:heroWrit,status:'unavailable'};
  if(spent)award.status='spent';
  else if(owned)award.status='held';
  else if(g.partyQuestItems==null||Array.isArray(g.partyQuestItems)){
   // Named Quest rewards have one printed copy outside ordinary random stock.
   // Some older saves also recorded it in the physical Loot supply.
   const legacyDeck=Array.isArray(g.lootDeck)&&g.lootDeck.some(entry=>trophyId(entry)===heroWrit);
   const stock=legacyDeck?stockRules():null;
   if(!legacyDeck||(stock&&trophyCopies(g.lootDeck,heroWrit)===1&&
      stock.lootStock(g).reduce((sum,item)=>sum+stock.lootCopyCount(item,heroWrit),0)===1)){
    if(legacyDeck)g.lootDeck=stock.takeLootCopies(g.lootDeck,heroWrit,1);
    (g.partyQuestItems??=[]).push(heroWrit);
    award.status='awarded';
   }
  }
  c.q012HeroWrit1061=award;
  return clone(award);
 }
 function historicalHeroWrit(g){
  const c=g?.campaign;
  if(!c||c.q012HeroWrit1061||c.questStatus?.Q012!=='Completed')return null;
  const exact=[c.q012Trophies1061,c.ancientBanner1061].find(proof=>validGoblinProof(g,proof,['Q012-victory']));
  const receipt=matchingReceipt(g,'Q012');
  const canonical=Array.isArray(receipt?.questItems)&&receipt.questItems.includes(ancientBanner)&&
   validGoblinProof(g,receipt,['compatibility-transition','phase-result','solo-quest-reward']);
  return exact||canonical?settleHeroWrit(g,'prior-victory',(exact||receipt).day):null;
 }
 function goblinTrophyVictory(g){
  const c=g?.campaign,proof=c?.q012Trophies1061;
  return c?.questStatus?.Q012==='Completed'&&validGoblinProof(g,proof,['Q012-victory','prior-victory'])?clone(proof):null;
 }
 function settleGoblinTrophies(g,source,day,{actor}={}){
  const c=g?.campaign,stock=stockRules();
  if(!c||c.q012Trophies1061||!Number.isSafeInteger(day)||day<1||!stock||
     !['Q012-victory','prior-victory'].includes(source))return null;
  const hero=trophyRecipient(g,actor);
  const award={quest:'Q012',event:'WE004',instance:instance(g),day,source,items:{}};
  for(const id of goblinTrophyIds){
   award.items[id]=settlePhysicalTrophy(g,id,hero,stock,goblinTrophyRecipes[id]);
  }
  c.q012Trophies1061=award;
  c.q012TrophiesLegacyChecked1061=true;
  return clone(award);
 }
 function historicalGoblinTrophies(g){
  const c=g?.campaign,proof=c?.ancientBanner1061;
  if(!c||c.q012Trophies1061||c.q012TrophiesLegacyChecked1061||
     c.questStatus?.Q012!=='Completed'||!validGoblinProof(g,proof,['Q012-victory','prior-victory','prior-receipt']))return null;
  return settleGoblinTrophies(g,'prior-victory',proof.day);
 }
 function stormCoastCompleted(before,after,quest,{phaseResult,resourcesAlreadyApplied}){
  const prior=before.campaign,c=after.campaign,q=prior.c56Quest,settlement=stormCoastSettlement[quest];
  const proof=c.lastQuestOutcome[settlement.proof];
  if(prior.activeEvent!=='WE019'||prior.downtime||prior.campaignEnded||q?.id!==quest||q.resolved||
     (prior.questStatus?.[quest]??'Available')!=='Available'||!surviving(phaseResult?after:before).length||
     !proof||c[settlement.effect]!==true||
     (c.currentQuest===quest&&(c.c56Quest?.id!==quest||c.c56Quest.resolved!==true)))return false;
  const world=worldRules();
  // Restoring a Lens Segment is a paid Hero Action, so it must already be present before any phase settlement.
  if(quest==='Q057'&&phaseResult){
   if(!world?.q057VerifyPhaseVictory?.(before,after,proof))return false;
  }else{
   const evidence=quest==='Q056'?world?.q056VictoryEvidence?.(before):world?.q057VictoryEvidence?.(before);
   if(!evidence||JSON.stringify(evidence)!==JSON.stringify(proof))return false;
  }
  if(resourcesAlreadyApplied&&!hasQuestItem(after,SPECS[quest].item))return false;
  // A deadline may also settle WE019's independent reward or penalty in the same transaction.
  if(c.activeEvent!==prior.activeEvent)return true;
  const reduction=quest==='Q056'||proof.reductionEligible===true;
  const doomtide=Math.max(0,Math.min(8,Number(prior.c5Doomtide??2)-Number(reduction)));
  return Number(c.c5Doomtide??2)===doomtide;
 }
 const drownedTideSettlement={
  Q058:{proof:'q058Ashenport',error:'Q058 requires the confirmed rescue of the required Ashenport Sites before the Crisis deadline.'},
  Q059:{proof:'q059ShatteredDeep',error:'Q059 requires a timely arrival at Deepheart Gate and the confirmed defeat of its defenders.'},
 };
 function drownedTideCompleted(before,after,quest,{phaseResult}){
  const prior=before.campaign,c=after.campaign,q=prior.c56Quest;
  const proof=c.lastQuestOutcome[drownedTideSettlement[quest].proof];
  if(prior.activeEvent!=='WE020'||prior.downtime||prior.campaignEnded||q?.id!==quest||q.resolved||
     (prior.questStatus?.[quest]??'Available')!=='Available'||!surviving(phaseResult?after:before).length||
     c.c56Quest?.id!==quest||c.c56Quest.resolved!==true||!proof)return false;
  const world=worldRules();
  if(quest==='Q058'){
   // Saving a Site is a paid Hero Action, so a phase worker can only settle already recorded rescues.
   const evidence=world?.q058VictoryEvidence?.(before);
   return !!evidence&&JSON.stringify(evidence)===JSON.stringify(proof)&&
    JSON.stringify(c.c5SavedSites)===JSON.stringify(evidence.savedSites);
  }
  if((c.c5SwiftDescent===true)!==(proof.swiftDescent===true))return false;
  if(phaseResult)return !!world?.q059VerifyPhaseVictory?.(before,after,proof);
  const evidence=world?.q059VictoryEvidence?.(before);
  return !!evidence&&JSON.stringify(evidence)===JSON.stringify(proof);
 }
 function preserveDrownedTideCarryover(before,after,receipt){
  const prior=before.campaign,c=after.campaign;
  for(const quest of Object.keys(drownedTideSettlement)){
   if(prior.questStatus?.[quest]==='Completed')(c.questStatus??={})[quest]='Completed';
  }
  const sites=receipt?.q058Ashenport?.savedSites??matchingReceipt(before,'Q058')?.q058Ashenport?.savedSites??
   (prior.questStatus?.Q058==='Completed'?prior.c5SavedSites:null);
  if(Array.isArray(sites))c.c5SavedSites=clone(sites);
  else delete c.c5SavedSites;
  const descent=receipt?.q059ShatteredDeep??matchingReceipt(before,'Q059')?.q059ShatteredDeep;
  if(descent?.swiftDescent===true||(!descent&&prior.questStatus?.Q059==='Completed'&&prior.c5SwiftDescent===true))
   c.c5SwiftDescent=true;
  else delete c.c5SwiftDescent;
 }
 const crownshardFacts={Q063:'c6FirstCrownshard',Q064:'c6SecondCrownshard',Q066:'c6ThirdCrownshard'};
 function preserveCrownshardFacts(before,after,receipt){
  for(const [id,field] of Object.entries(crownshardFacts)){
   if(receipt?.quest===id||before.campaign.questStatus?.[id]==='Completed'||matchingReceipt(before,id))after.campaign[field]=true;
   else delete after.campaign[field];
  }
 }
 const wardensSignet='LT166',wardensField='q024Wardens1061';
 const wardensItem=row=>(typeof row==='string'?row:row?.id)===wardensSignet;
 function wardensRecord(g){
  const receipt=g?.campaign?.[wardensField];
  return receipt?.quest==='Q024'&&receipt.event==='WE008'&&receipt.instance===instance(g)&&
   ['sovereign-victory','prior-victory'].includes(receipt.source)&&Number.isSafeInteger(receipt.day)&&receipt.day>0?receipt:null;
 }
 function recognizedWardens(g){
  return !!(g?.campaign?.questStatus?.Q024==='Completed'&&wardensRecord(g)&&
   (Array.isArray(g.partyQuestItems)?g.partyQuestItems:[]).some(wardensItem));
 }
 function protectWardensStock(before,next){
  const receipt=wardensRecord(before);
  const retained=receipt&&(Array.isArray(before.partyQuestItems)?before.partyQuestItems:[]).find(wardensItem);
  if(Array.isArray(next.partyQuestItems)||retained){
   const incoming=Array.isArray(next.partyQuestItems)?next.partyQuestItems:[];
   next.partyQuestItems=incoming.filter(item=>!wardensItem(item));
   if(retained)next.partyQuestItems.push(clone(retained));
  }
  for(const key of ['lootDeck','lootDiscard'])if(Array.isArray(next[key]))next[key]=next[key].filter(item=>!wardensItem(item));
  for(const hero of Object.keys(next.inventory||{}))if(Array.isArray(next.inventory[hero]))
   next.inventory[hero]=next.inventory[hero].filter(item=>!wardensItem(item));
 }
 function applyWardensRecord(g,receipt){
  const c=g.campaign;
  c[wardensField]=clone(receipt);
  c.q024WardensLegacyChecked1061=true;
  c.c2WardensUnlocked=true;c.c2CampaignIIVictory=true;
  const message='Campaign II Victory — Wardens of Valewatch unlocked.';
  if(!(c.effects??=[]).includes(message))c.effects.push(message);
  protectWardensStock(null,g);
  (g.partyQuestItems??=[]).push(wardensSignet);
 }
 function settleWardens(g,day,{source='sovereign-victory'}={}){
  const existing=wardensRecord(g);
  if(existing){applyWardensRecord(g,existing);return clone(existing);}
  if(!g?.campaign||!Number.isSafeInteger(day)||day<1)return null;
  const receipt={quest:'Q024',event:'WE008',instance:instance(g),day,source};
  applyWardensRecord(g,receipt);
  return clone(receipt);
 }
 function restoreWardens(g){
  if(!g?.campaign)return false;
  const prior=wardensRecord(g),c=g.campaign;
  if(prior&&c.questStatus?.Q024==='Completed'){applyWardensRecord(g,prior);return true;}
  if(!c.q024WardensLegacyChecked1061&&c.questStatus?.Q024==='Completed'){
   const historic=matchingReceipt(g,'Q024')??(Array.isArray(c.history)?c.history:[]).find(row=>row.quest==='Q024'&&
    row.event==='WE008'&&row.outcome==='Completed'&&Number.isSafeInteger(row.day)&&row.day>0);
   if(historic?.event==='WE008'&&settleWardens(g,historic.day,{source:'prior-victory'}))return true;
  }
  if(c.currentQuest==='Q024'||c.questStatus?.Q024==='Completed')c.q024WardensLegacyChecked1061=true;
  protectWardensStock(null,g);
  return false;
 }
 function preserveWardens(before,next){
  if(!next?.campaign)return;
  const c=next.campaign,previous=wardensRecord(before);
  if(previous||c.currentQuest==='Q024'||c.questStatus?.Q024==='Completed')c.q024WardensLegacyChecked1061=true;
  if(previous&&instance(before)===instance(next)){
   applyWardensRecord(next,previous);
  }else{
   delete next.campaign[wardensField];
   delete next.campaign.c2WardensUnlocked;delete next.campaign.c2CampaignIIVictory;
   protectWardensStock(null,next);
  }
 }
 function completion(before,after,options={}){
  const c=before?.campaign,p=after?.campaign,last=p?.lastQuestOutcome;
  if(!c||!p||last?.outcome!=='Completed')return {ignored:true};
  const qid=String(last.quest||'');
  const prior=matchingReceipt(before,qid);if(prior)return {duplicate:true,receipt:clone(prior)};
  if(c.questStatus?.[qid]==='Completed')return {ignored:true,legacyCompleted:true};
  if(!SPECS[qid])return {error:'Quest rewards are not authored for this Quest.'};
  if(qid!==String(c.currentQuest||''))return {error:'Quest completion does not match the current Quest.'};
  if(qid==='Q003'&&before.roomAuthority3300&&!locationRules()?.beaconVictory(before))
   return {error:'Light the Beacon and clear all enemies at Fallen Watchtower before claiming Q003 victory.'};
  if(qid==='Q004'&&!(options.phaseResult?q004Rules()?.chiefPhaseProof(before,after,options.q004ChiefDefeat):q004Rules()?.chiefVictory(before)))
   return {error:'Q004 requires the confirmed defeat of its Goblin War Chief.'};
  if(qid==='Q006'&&before.roomAuthority3300&&!q006Rules()?.victory(before))
   return {error:'Escort four Prisoners to Stonebrook and defeat the Prison Pens Captain before completing Q006.'};
  if(qid==='Q013'&&before.roomAuthority3300&&!partyResourceSources()?.caravanAmbushVictory(before))
   return {error:'Rescue both Survivors with 2 Evidence and defeat their Veiled Agent before claiming the Black Wax Seal.'};
  if(qid==='Q017'&&before.roomAuthority3300&&!partyResourceSources()?.questLedgerVictory(before))
   return {error:'Destroy the Supply Caches, gain the Quiet Crown Ledger, and return to Urban ground.'};
  if(qid==='Q015'&&before.roomAuthority3300&&!partyResourceSources()?.witnessVictory(before))
   return {error:'Escort the living Witness to the unlocked Watch Barracks and resolve the current Hunters roll.'};
  if(qid==='Q024'){
   const proof=veiledCrownReady(before)&&veiledCrown.readEvidence(before);
   if(!proof)return {error:'Destroy all Crown Wards and defeat the actual Veiled Sovereign to earn the Warden’s Signet.'};
   if(options.phaseResult||!veiledCrownChoices.includes(options.veiledCrownChoice)||JSON.stringify(last.q024Sovereign)!==JSON.stringify(proof))
    return {error:'Destroy or Seal the Veiled Crown to record Q024 victory.'};
  }
  if(qid==='Q036'&&(!mountainHeartChoices.includes(options.mountainHeartChoice)||!mountainHeartReady(before)))return {error:'Resolve the Mountain Heart choice before completing Q036.'};
  if(qid==='Q038'&&before.roomAuthority3300&&!worldRules()?.q038Ready(before))return {error:'Recover the Cure Ingredients before completing Q038.'};
  if(qid==='Q039'&&before.roomAuthority3300&&!worldRules()?.q039Victory(options.phaseResult?after:before))return {error:'Destroy all Root Veins and defeat the Blightheart Matron before claiming the Sample.'};
  if(qid==='Q045'&&before.roomAuthority3300&&!worldRules()?.q045Victory(before)&&
     !(options.phaseResult&&worldRules()?.q045Victory(after,{settled:true})))return {error:'Destroy all Feeding Roots and defeat the Cathedral Treant before claiming the Heartseed Core.'};
  if(qid==='Q051'&&before.roomAuthority3300&&!worldRules()?.q051Victory(before)&&
     !(options.phaseResult&&worldRules()?.q051Victory(after,{settled:true})))return {error:'Destroy all Bell Locks and defeat the Bell-Keeper before claiming the Bellbreaker Key.'};
  if(qid==='Q063'&&before.roomAuthority3300&&!worldRules()?.q063Victory(before)&&
     !(options.phaseResult&&worldRules()?.q063Victory(after,{settled:true})))return {error:'Destroy all Solar Seals and defeat the Cinder Seer before claiming the Crownshard of Dawn.'};
  if(qid==='Q048'&&(!hollowBloomChoices.includes(options.hollowBloomChoice)||!hollowBloomReady(before)))return {error:'Resolve the Hollow Bloom choice before completing Q048.'};
  if(qid==='Q072'){
   const proof=fallenSunReady(before)&&fallenSun.readEvidence(before);
   if(options.phaseResult||!fallenSunChoices.includes(options.fallenSunChoice)||!proof||
      JSON.stringify(last.q072FallenSun)!==JSON.stringify(proof))
    return {error:'Resolve the Fallen Crown choice after every Solar Crown Ward and the confirmed Fallen Sun defeat.'};
  }
  if(qid==='Q060'){
   const proof=drownedTideReady(before)&&drownedTide.readEvidence(before);
   if(options.phaseResult||!drownedTideChoices.includes(options.drownedTideChoice)||!proof||
      JSON.stringify(last.q060Leviathan)!==JSON.stringify(proof))return {error:'Resolve the Leviathan Heart choice after the confirmed defeat of the Heart and destruction of every Deep Chain.'};
  }
  if(qid==='Q052'&&!breakwaterCompleted(before,after,options))return {error:'Q052 can complete only when the Enemy Phase confirms at least two revealed Breakwater Sections survived the six-round hold.'};
  if(qid==='Q053'&&before.roomAuthority3300&&!worldRules()?.q053Victory(before))return {error:'Resolve every placed Memory Anchor before claiming the Ghost Fleet Pennant.'};
  if(qid==='Q065'&&before.roomAuthority3300&&!worldRules()?.q065Victory(before))
   return {error:'Commune at every placed Echo Shrine before claiming the Oasis Covenant Seal.'};
  if(qid==='Q068'&&before.roomAuthority3300&&!worldRules()?.q068Victory(before))
   return {error:'Restore every placed Dawn Prism before claiming the First Dawn Prism.'};
  if(qid==='Q069'&&before.roomAuthority3300&&!worldRules()?.q069Victory(before)&&
     !(options.phaseResult&&worldRules()?.q069Victory(after,{settled:true})))
   return {error:'Destroy the Eclipse Anchors and defeat the Zenith Colossus before claiming the Black Sun Key.'};
  if(qid==='Q054'&&!cathedralCompleted(before,after,options))return {error:'Q054 requires the confirmed defeat of Sister Nerezza and destruction of every remaining Choir Bell.'};
  if(qid==='Q055'&&!maelstromCompleted(before,after,options))return {error:'Q055 requires a living Hero at Leviathan Chainworks, a timely Reveal and confirmed defeat of its defenders.'};
  if(stormCoastSettlement[qid]&&!stormCoastCompleted(before,after,qid,options))return {error:stormCoastSettlement[qid].error};
  if(drownedTideSettlement[qid]&&!drownedTideCompleted(before,after,qid,options))return {error:drownedTideSettlement[qid].error};
  if(String(p.currentQuest||'')!==qid||String(p.activeEvent||'')!==String(c.activeEvent||'')){
   // resolveQuestAttempt advances the authored World Event immediately when the
   // attempt uses its last day. The completion still belongs to the old Quest/day.
   const event=EVENTS[c.activeEvent],next=event?.next&&EVENTS[event.next];
   if(!event?.dayLimit||Number(c.day)<Number(event.dayLimit)||!next||String(p.activeEvent||'')!==String(event.next)||String(p.currentQuest||'')!==String(next.firstQuest)||Number(p.day)!==1)return {error:'Quest completion does not match an authored day-limit World Event transition.'};
  }
  if(instance(before)!==instance(after))return {error:'Quest completion belongs to another campaign instance.'};
  if(p.questStatus?.[qid]!=='Completed')return {error:'Quest completion must record Completed campaign status.'};
  if(!Number.isInteger(Number(last.day))||Number(last.day)!==Number(c.day))return {error:'Quest completion does not match the current Campaign Day.'};
  if(party(before).slice().sort().join('|')!==party(after).slice().sort().join('|'))return {error:'Quest completion cannot change the party roster.'};
  if(options.actor&&!party(before).includes(options.actor))return {error:'Only a participating Hero may resolve a Quest.'};
  if(!options.phaseResult&&options.turnHero&&options.actor!==options.turnHero)return {error:'Only the active Hero may complete this Quest.'};
  const history=c.history||[],proposed=p.history||[];
  if(proposed.length!==history.length+1||JSON.stringify(proposed.slice(0,history.length))!==JSON.stringify(history))return {error:'Quest completion must append exactly one current attempt to campaign history.'};
  const entry=proposed[history.length];
  if(entry?.quest!==qid||entry?.outcome!=='Completed'||Number(entry.day)!==Number(last.day)||String(entry.event||'')!==String(c.activeEvent||''))return {error:'Quest completion history does not match the current attempt.'};
  if(qid==='Q001'){
   const q=p.q001;
   if(!q?.resolved||q.captainDefeated!==true||!Number.isInteger(Number(q.rescued))||Number(q.rescued)<2||Number(q.rescued)>4||!Number.isFinite(Number(q.fires))||Number(q.fires)<0||Number(q.fires)>=5)return {error:'Q001 objective evidence does not establish completion.'};
   if(!options.phaseResult&&Object.values(before.tiles||{}).some(t=>(t.enemies||[]).some(en=>Number(en.hp)>0&&(/^(E006|Captain)$/i.test(String(en.workbookId||en.enemyId||en.id||en.type||''))||/goblin captain/i.test(String(en.name||''))))))return {error:'Q001 cannot complete while its Captain remains alive in the room.'};
  }
  return {quest:qid,last:clone(last),key:receiptKey(before,last),entry:clone(entry)};
 }
 function reputationAwards(row){
  const result={},text=row.text;
  for(const match of text.matchAll(/([+-]\d+)\s+([A-Za-z][A-Za-z '\-]+?)\s+Reputation\b/gi)){
   const name=match[2].toLowerCase().trim(),key=ALIASES[name];if(key)result[key]=(result[key]||0)+Number(match[1]);
  }
  for(const match of text.matchAll(/([+-]\d+)\s+Reputation\b/gi))result.general=(result.general||0)+Number(match[1]);
  return result;
 }
 function conditionalFaction(after,qid,key){
  const c=after.campaign;
  if(qid==='Q026'&&key==='deepdelver')return !!c.c34Quest?.flags?.optional?.survivor;
  if(qid==='Q038'&&key==='lanternApothecary')return !!c.c34Quest?.flags?.optional?.nemi;
  if(qid==='Q050'&&key==='freewake')return !!c.c56Quest?.flags?.optional?.survivor;
  if(qid==='Q062'&&key==='glasswrights')return !!c.c56Quest?.flags?.optional?.survivor;
  return true;
 }
 function forgottenKingCrownBonus(before,after,quest,awards){
  const row=SPECS[quest];
  if(row?.type!=='Main'||!party(before).some(hero=>(before.inventory?.[hero]||[]).some(item=>item.kind==='loot'&&item.id==='LT139'&&Number(item.qty)>0)))return 0;
  return Number(Object.entries(awards??reputationAwards(row)).some(([score,amount])=>
   amount>0&&(score==='general'||conditionalFaction(after,quest,score))));
 }
 function draw(g,hero,rarity,random,exactRarity=false){
  let deck=g.equipmentDecks?.[rarity],id;
  if(rarity==='AnyParty'){
   const choices=['Common','Uncommon','Rare','Epic','Legendary'].flatMap(t=>(g.equipmentDecks?.[t]||[]).map((id,index)=>({rarity:t,id,index})));
   if(!choices.length)return {owed:true,hero,rarity};
   const roll=Number(random());if(!Number.isFinite(roll)||roll<0||roll>=1)return {error:'Equipment reward selection failed.'};
   const picked=choices[Math.floor(roll*choices.length)];deck=g.equipmentDecks[picked.rarity];id=picked.id;deck.splice(picked.index,1);rarity=picked.rarity;
  }else{
   if(!Array.isArray(deck)||!deck.length)return {owed:true,hero,rarity};
   const printed=rarity==='Mythic'?'Mythic Artifact':rarity;
   const index=exactRarity?deck.findIndex(card=>EQUIPMENT[card]?.rarity===printed):0;
   if(index<0)return {owed:true,hero,rarity};
   id=deck[index];if(!EQUIPMENT[id])return {error:'The canonical Equipment Deck contains an unknown card.'};deck.splice(index,1);
  }
  if(!EQUIPMENT[id])return {error:'The canonical Equipment reward is unknown.'};
  g.inventory??={};g.inventory[hero]??=[];g.inventory[hero].push({key:'equipment:'+id,kind:'equipment',id,qty:1});
  return {hero,id,rarity};
 }
 function awardTransition(before,after,options={}){
  const found=completion(before,after,options);if(found.error||found.ignored||found.duplicate)return found;
  const survivorState=options.phaseResult?(options.survivorGame||after):before;
  const row=SPECS[found.quest],trial=clone(before),c=trial.campaign,alive=surviving(survivorState).filter(h=>party(before).includes(h)),n=Math.max(1,Math.min(4,party(before).length)),mult={1:.75,2:1,3:1.25,4:1.5}[n];
  const gold=5*Math.round(row.gold*mult/5)+(found.quest==='Q001'&&Number(after.campaign.q001.rescued)===4?15:0),xpByHero={},awards=[],owed=[],rep=reputationAwards(row),faction={};
  const receipt={quest:found.quest,instance:instance(before),event:c.activeEvent||'NONE',day:Number(found.last.day),key:found.key,source:options.phaseResult?'phase-result':'compatibility-transition',at:typeof options.now==='function'?options.now():options.now||new Date().toISOString()};
  if(found.quest==='Q039'){
   const evidence=(options.phaseResult?after:before).campaign.c34Quest?.flags?.q039MatronDefeat;
   if(evidence){
    receipt.q039Matron=clone(evidence);
    if(after.campaign.activeEvent===before.campaign.activeEvent){
     after.campaign.c4Blight=Math.max(0,Number(before.campaign.c4Blight??2)-Number(evidence.round<=7));
    }
   }
  }
  if(found.quest==='Q053'&&before.roomAuthority3300){
   if(after.campaign.activeEvent===before.campaign.activeEvent){
    after.campaign.c5Doomtide=Math.max(0,Math.min(8,Number(before.campaign.c5Doomtide??2)-1));
   }
   after.campaign.c5GhostFleetReleased=true;
  }
  if(found.quest==='Q065'&&before.roomAuthority3300){
   if(after.campaign.activeEvent===before.campaign.activeEvent){
    after.campaign.c6Sunfall=Math.max(0,Math.min(8,Number(before.campaign.c6Sunfall??2)-1));
   }
   after.campaign.c6OasisCovenant=true;
  }
  if(found.quest==='Q068'&&before.roomAuthority3300){
   after.campaign.c6DawnBeaconRestored=true;
   if(after.campaign.activeEvent===before.campaign.activeEvent){
    const alreadyReduced=before.campaign.c56Quest?.flags?.dawnTrackApplied===true;
    after.campaign.c6Sunfall=Math.max(0,Math.min(8,Number(before.campaign.c6Sunfall??2))-Number(!alreadyReduced));
   }
  }
  if(found.quest==='Q054')receipt.q054Cathedral=clone(found.last.q054Cathedral);
  if(found.quest==='Q055')receipt.q055Maelstrom=clone(found.last.q055Maelstrom);
  if(found.quest==='Q024')receipt.q024Sovereign=clone(found.last.q024Sovereign);
  if(found.quest==='Q060')receipt.q060Leviathan=clone(found.last.q060Leviathan);
  if(found.quest==='Q072')receipt.q072FallenSun=clone(found.last.q072FallenSun);
  const settlement=stormCoastSettlement[found.quest]||drownedTideSettlement[found.quest];
  if(settlement)receipt[settlement.proof]=clone(found.last[settlement.proof]);
  const heroInstances=stashRules()?.participatingInstances(before,alive);
  if(heroInstances&&Object.keys(heroInstances).length)receipt.heroInstances1061=heroInstances;
  if(options.resourcesAlreadyApplied){
   if(found.quest==='Q052')receipt.q052Breakwater=clone(found.last.q052Breakwater);
   if(found.quest==='Q002')locationRules().finishQ002StrongboxVictory(after,before);
   if(found.quest==='Q012'&&options.goblinBannerEvidence&&gainAncientBanner(after,'Q012-victory',receipt.day))receipt.questItems=[ancientBanner];
   if(found.quest==='Q024'){receipt.q024Wardens1061=settleWardens(after,receipt.day);receipt.questItems=[wardensSignet];}
   if(['Q051','Q063'].includes(found.quest)){
    after.partyQuestItems=(after.partyQuestItems||[]).filter(item=>(typeof item==='string'?item:item?.id)!==row.item);
    after.partyQuestItems.push(row.item);receipt.questItems=[row.item];
   }
   if(found.quest==='Q051')after.campaign.c5HarborBellsSilenced=true;
   after.campaign.questRewardReceipts33622={...receipts(before),[found.key]:{...receipt,adopted:true}};
   after.campaign.questRewardEquipmentOwed33622=clone(before.campaign.questRewardEquipmentOwed33622||[]);
   preserveDrownedTideCarryover(before,after,receipt);
   preserveCrownshardFacts(before,after,receipt);
   return {changed:true,adopted:true,receipt:clone(after.campaign.questRewardReceipts33622[found.key])};
  }
  trial.gold=Number(trial.gold||0)+gold;trial.xp??={};trial.levels??={};
  const xpHeroes=found.quest==='Q072'?party(before):alive;
  for(const h of xpHeroes){trial.xp[h]=Number(trial.xp[h]||0)+row.xp;xpByHero[h]=row.xp;trial.levels[h]=XP_AT.filter(x=>x<=trial.xp[h]).length}
  let general=Number(rep.general||0);
  if(Number(trial.reputation||0)+general<6)general+=forgottenKingCrownBonus(before,after,found.quest,rep);
  trial.reputation=Number(trial.reputation||0)+general;c.factionReputation3342??={};
  const rewardEvidence=found.quest==='Q038'&&before.roomAuthority3300?before:after;
  for(const [key,value]of Object.entries(rep))if(key!=='general'&&conditionalFaction(rewardEvidence,found.quest,key)){c.factionReputation3342[key]=Math.max(-5,Math.min(6,Number(c.factionReputation3342[key]||0)+value));faction[key]=value}
  const random=options.random||Math.random,first=alive[0]||party(before)[0];
  let recipients=[];
  if(row.equip?.endsWith('Each'))recipients=(found.quest==='Q060'?alive:party(before)).map(h=>({hero:h,rarity:row.equip.slice(0,-4)}));
  else if(row.equip){const count=row.partyEquipment&&n>=3?2:1;recipients=Array.from({length:count},(_,i)=>({hero:alive[i%Math.max(1,alive.length)]||first,rarity:row.equip}))}
  try{for(const recipient of recipients){const result=draw(trial,recipient.hero,recipient.rarity,random,['Q048','Q060','Q072'].includes(found.quest));if(result.error)return result;if(result.owed)owed.push({...result,quest:found.quest,receipt:found.key,count:1});else awards.push(result)}}catch(_){return {error:'Equipment reward selection failed.'}}
  trial.partyQuestItems??=[];
  if(found.quest==='Q002')locationRules().finishQ002StrongboxVictory(trial,before);
  if(row.item&&!hasQuestItem(trial,row.item))trial.partyQuestItems.push(row.item);
  const wardens=found.quest==='Q024'&&settleWardens(trial,receipt.day);
  const signet=found.quest==='Q005'&&q005Rules()?.signetVictory(before)&&settleWarChiefSignet(trial,receipt.day,{actor:options.actor});
  const provenGoblinVictory=found.quest==='Q012'&&goblinBannerVictoryReady(before);
  const banner=provenGoblinVictory&&gainAncientBanner(trial,'Q012-victory',receipt.day);
  const writ=provenGoblinVictory&&settleHeroWrit(trial,'Q012-victory',receipt.day);
  const trophies=provenGoblinVictory&&settleGoblinTrophies(trial,'Q012-victory',receipt.day,{actor:options.actor});
  c.questRewardEquipmentOwed33622=[...(c.questRewardEquipmentOwed33622||[]),...owed];
  const final={...receipt,gold,xpByHero,reputation:general,factionReputation:faction,equipment:awards,pendingEquipment:owed,questItems:banner?[ancientBanner]:row.item?[row.item]:[]};
  if(found.quest==='Q038'&&rewardEvidence.campaign.c34Quest?.flags?.optional?.nemi===true){
   before.campaign.c4FirstCureDistilled=true;
   before.campaign.c4MasterHerbalistSaved=true;
   final.nemiRescued=true;
  }
  if(writ){
   final.q012HeroWrit1061=writ;
   if(writ.status==='awarded')final.questItems.push(heroWrit);
  }
  c.questRewardReceipts33622={...receipts(before),[found.key]:final};
  for(const key of ['gold','xp','levels','reputation','inventory','equipmentDecks','partyQuestItems'])if(Object.prototype.hasOwnProperty.call(trial,key))before[key]=trial[key];
  if(found.quest==='Q002'&&Array.isArray(trial.lootDeck))before.lootDeck=trial.lootDeck;
  if(wardens){
   applyWardensRecord(before,wardens);applyWardensRecord(after,wardens);
   final.q024Wardens1061=wardens;
  }
  if(signet){
   if(Array.isArray(trial.lootDeck))before.lootDeck=trial.lootDeck;
   before.campaign.q005WarChiefSignet1061=c.q005WarChiefSignet1061;
   final.q005WarChiefSignet1061=signet;
  }
  if(banner){
   for(const key of ['lootDeck','lootDiscard'])if(Array.isArray(trial[key]))before[key]=trial[key];
   before.campaign.ancientBanner1061=c.ancientBanner1061;
  }
  if(writ){
   if(Array.isArray(trial.lootDeck))before.lootDeck=trial.lootDeck;
   before.campaign.q012HeroWrit1061=writ;
  }
  if(trophies){
   if(Array.isArray(trial.lootDeck))before.lootDeck=trial.lootDeck;
   before.campaign.q012Trophies1061=c.q012Trophies1061;
   before.campaign.q012TrophiesLegacyChecked1061=true;
   final.q012Trophies1061=trophies;
  }
  for(const key of ['factionReputation3342','questRewardReceipts33622','questRewardEquipmentOwed33622'])before.campaign[key]=c[key];
  if(found.quest==='Q051')after.campaign.c5HarborBellsSilenced=true;
  preserveCrownshardFacts(before,after,final);
  return {changed:true,receipt:clone(final),unavailableEquipment:clone(owed)};
 }
 function preserve(before,after){
  if(!before?.campaign||!after?.campaign)return after;
  after.campaign.questRewardReceipts33622=clone(before.campaign.questRewardReceipts33622||{});
  preserveWardens(before,after);
  preserveVeiledCrown(before,after);
  after.campaign.questRewardEquipmentOwed33622=clone(before.campaign.questRewardEquipmentOwed33622||[]);
  for(const field of ['c4FirstCureDistilled','c4MasterHerbalistSaved']){
   if(instance(before)===instance(after)&&before.campaign[field]===true)after.campaign[field]=true;
   else delete after.campaign[field];
  }
  if(instance(before)===instance(after)){
   if(before.campaign.q005WarChiefSignet1061)after.campaign.q005WarChiefSignet1061=clone(before.campaign.q005WarChiefSignet1061);
   else delete after.campaign.q005WarChiefSignet1061;
   if(before.campaign.c5BreakwaterHolds===true)after.campaign.c5BreakwaterHolds=true;
   else delete after.campaign.c5BreakwaterHolds;
   if(before.campaign.questStatus?.Q051==='Completed'||matchingReceipt(before,'Q051'))after.campaign.c5HarborBellsSilenced=true;
   else delete after.campaign.c5HarborBellsSilenced;
   if(before.campaign.c5GhostFleetReleased===true||before.campaign.questStatus?.Q053==='Completed'||matchingReceipt(before,'Q053'))after.campaign.c5GhostFleetReleased=true;
   else delete after.campaign.c5GhostFleetReleased;
   if(before.campaign.c6OasisCovenant===true||before.campaign.questStatus?.Q065==='Completed'||matchingReceipt(before,'Q065'))after.campaign.c6OasisCovenant=true;
   else delete after.campaign.c6OasisCovenant;
   if(before.campaign.c5DrownedChoirSilenced===true||matchingReceipt(before,'Q054')?.q054Cathedral)after.campaign.c5DrownedChoirSilenced=true;
   else delete after.campaign.c5DrownedChoirSilenced;
   if(before.campaign.c5MaelstromRouteCharted===true||matchingReceipt(before,'Q055')?.q055Maelstrom)after.campaign.c5MaelstromRouteCharted=true;
   else delete after.campaign.c5MaelstromRouteCharted;
   for(const [quest,{proof,effect}] of Object.entries(stormCoastSettlement)){
    if(before.campaign[effect]===true||matchingReceipt(before,quest)?.[proof])after.campaign[effect]=true;
    else delete after.campaign[effect];
   }
   preserveDrownedTideCarryover(before,after);
   preserveCrownshardFacts(before,after);
  }
  for(const receipt of Object.values(receipts(before)))if(receipt.instance===instance(before)){after.campaign.questStatus??={};after.campaign.questStatus[receipt.quest]='Completed'}
  return after;
 }
 function adoptPhaseResult(before,after,options={}){return awardTransition(before,after,{...options,phaseResult:true,resourcesAlreadyApplied:true})}
 return {version:'3.36.22',spec,questIds:Object.keys(SPECS),completion,awardTransition,forgottenKingCrownBonus,adoptPhaseResult,preserve,receipts,receiptKey,
  settleWarChiefSignet,wardensSignet,recognizedWardens,settleWardens,restoreWardens,preserveWardens,protectWardensStock,
  goblinBannerVictoryReady,gainAncientBanner,historicalGoblinBanner,goblinTrophyIds,goblinTrophyVictory,settleGoblinTrophies,historicalGoblinTrophies,
  heroWrit,settleHeroWrit,historicalHeroWrit,
  mountainHeartChoices,mountainHeartReady,mountainHeartChoiceReceipt,preserveMountainHeart,finishMountainHeart,verifiedMountainHeartVictory,restoreMountainHeartEmber,restoreMountainHeartLoot,
  hollowBloomChoices,hollowBloomReady,hollowBloomChoiceReceipt,preserveHollowBloom,finishHollowBloom,
  fallenSunChoices,fallenSunReady,fallenSunChoiceReceipt,finishFallenSun,recognizedDawnbearers,restoreDawnbearers,preserveDawnbearerResources,preserveFallenSun,
  veiledCrownChoices,veiledCrownReady,veiledCrownChoiceReceipt,finishVeiledCrown,constrainCrownFragment,
  drownedTideChoices,drownedTideReady,drownedTideChoiceReceipt,preserveDrownedTide,finishDrownedTide,q055VictoryEvidence,equipmentCatalog:clone(EQUIPMENT)};
});
