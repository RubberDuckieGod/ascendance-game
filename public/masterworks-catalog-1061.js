// Ascendance v10.61 workbook, Craft Exclusive Designs, Blueprint Offers and Salvage Map.
// XR IDs are reserved playtest records. This catalog does not register them in game supply.
(function(root){
 'use strict';
 const sourceSha256='b553522bf9d47d29b67ce9cfcbf6c210ac63cc68095e9cac7d91e929cd9c22de';
 const recipes=[
  {
    "id": "XR001",
    "name": "Worldbreaker",
    "profession": "Blacksmithing",
    "tier": "V",
    "slot": "Weapon / two-handed sword",
    "stats": "+6 Weapon Attack",
    "materials": [
      {
        "id": "LT037",
        "quantity": 1
      },
      {
        "id": "LT100",
        "quantity": 1
      },
      {
        "id": "LT040",
        "quantity": 2
      },
      {
        "id": "LT093",
        "quantity": 1
      }
    ],
    "tool": "Legendary Forge",
    "gold": 300,
    "craftActions": 5,
    "blueprint": {
      "id": "BP-XR001",
      "hub": "L088",
      "hubName": "Ironhaven"
    },
    "retained": [
      "LT155"
    ],
    "effect": "Attacks with this weapon ignore 3 Armor. Once per Round after a paid Attack damages a legal Enemy, other Enemies in its Location each suffer 3 direct damage. Once per Quest during your turn, make a free Basic Attack with this weapon against each legal Enemy in your Location, one at a time.",
    "limits": "Each free Attack must remain legal; snapshot targets on declaration. Free attacks do not trigger the splash, do not recursively generate free attacks, and cannot be used as paid triggers.",
    "copyAndSocketRules": "1 party copy; 1 socket; Quest ability receipt follows item",
    "referenceValue": "Artifact"
  },
  {
    "id": "XR002",
    "name": "Armor of the Eternal Guardian",
    "profession": "Blacksmithing",
    "tier": "IV",
    "slot": "Armor",
    "stats": "+3 Armor",
    "materials": [
      {
        "id": "LT100",
        "quantity": 1
      },
      {
        "id": "LT039",
        "quantity": 2
      },
      {
        "id": "LT070",
        "quantity": 1
      },
      {
        "id": "LT051",
        "quantity": 2
      }
    ],
    "tool": "Master Forge",
    "gold": 180,
    "craftActions": 4,
    "blueprint": {
      "id": "BP-XR002",
      "hub": "L088",
      "hubName": "Ironhaven"
    },
    "retained": [],
    "effect": "Reduce incoming Attack damage by 2 after Armor (minimum 0). Once per Round, redirect one legal Enemy Attack targeting another Hero in your Location to yourself. Once per Quest, declare during an Enemy Phase before an Attack resolves: prevent all Attack damage you would suffer until that Enemy Phase ends.",
    "limits": "Redirect only if the Attack remains legal; no redirect loops. The immunity is Attack damage only, not hazards or other direct damage. No resurrection.",
    "copyAndSocketRules": "1 party copy; 1 socket",
    "referenceValue": "650 Gold"
  },
  {
    "id": "XR003",
    "name": "Aegis of the Last Kingdom",
    "profession": "Blacksmithing",
    "tier": "V",
    "slot": "Shield / one-handed",
    "stats": "+3 Armor",
    "materials": [
      {
        "id": "LT037",
        "quantity": 1
      },
      {
        "id": "LT070",
        "quantity": 1
      },
      {
        "id": "LT068",
        "quantity": 1
      },
      {
        "id": "LT039",
        "quantity": 2
      }
    ],
    "tool": "Legendary Forge",
    "gold": 280,
    "craftActions": 5,
    "blueprint": {
      "id": "BP-XR003",
      "hub": "L088",
      "hubName": "Ironhaven"
    },
    "retained": [
      "LT155"
    ],
    "effect": "Other Heroes in your Location gain +1 Armor. Once per Quest, during the Enemy Phase, declare before an Attack resolves: each Hero currently in your Location gains a ward cancelling the next legal Enemy Attack targeting that Hero before this phase ends.",
    "limits": "One ward per snapshot recipient; remove on leaving this Location, consumption, or phase end. Cancel the Attack, not a direct damage effect or entire activation. No stacking duplicate aura.",
    "copyAndSocketRules": "1 party copy; 1 socket",
    "referenceValue": "Artifact"
  },
  {
    "id": "XR004",
    "name": "Phoenix Elixir",
    "profession": "Alchemy",
    "tier": "V",
    "slot": "Consumable",
    "stats": "1 general Action",
    "materials": [
      {
        "id": "LT030",
        "quantity": 1
      },
      {
        "id": "LT067",
        "quantity": 1
      },
      {
        "id": "LT059",
        "quantity": 2
      }
    ],
    "tool": "Arcane Alchemy Lab",
    "gold": 170,
    "craftActions": 4,
    "blueprint": {
      "id": "BP-XR004",
      "hub": "L125",
      "hubName": "Eldergrove"
    },
    "retained": [],
    "effect": "Use on self or a non-Dead co-located Hero. Until Quest resolution, the next time the recipient would become Downed, instead restore that Hero to full current maximum Health and remove eligible harmful Conditions.",
    "limits": "One armed effect per recipient; one Phoenix Elixir trigger per Hero per Quest. Cannot prevent immediate Death or revive a Dead Hero. No double trigger with another defeat-prevention effect; choose one.",
    "copyAndSocketRules": "1 available copy; discard on use",
    "referenceValue": "250 Gold"
  },
  {
    "id": "XR005",
    "name": "Titan's Blood",
    "profession": "Alchemy",
    "tier": "IV",
    "slot": "Consumable",
    "stats": "1 general Action",
    "materials": [
      {
        "id": "LT085",
        "quantity": 1
      },
      {
        "id": "LT058",
        "quantity": 2
      },
      {
        "id": "LT067",
        "quantity": 1
      }
    ],
    "tool": "Arcane Alchemy Lab",
    "gold": 110,
    "craftActions": 3,
    "blueprint": {
      "id": "BP-XR005",
      "hub": "L125",
      "hubName": "Eldergrove"
    },
    "retained": [],
    "effect": "Use on self or a non-Dead co-located Hero able to receive the effect. At the next three starts of that Hero's turn, grant +1 general Action and +3 Attack / +2 Armor through each corresponding turn and ensuing off-turn window until the next start; expire at the fourth start or adventure end.",
    "limits": "Does not retroactively grant AP on use. Cannot stack or refresh itself; no extra turn; +1 bonus AP at each of the three starts only. Remove at Quest resolution.",
    "copyAndSocketRules": "1 available copy; discard on use",
    "referenceValue": "175 Gold"
  },
  {
    "id": "XR006",
    "name": "Elixir of Ascension",
    "profession": "Alchemy",
    "tier": "V",
    "slot": "Consumable",
    "stats": "1 general Action",
    "materials": [
      {
        "id": "LT030",
        "quantity": 1
      },
      {
        "id": "LT068",
        "quantity": 1
      },
      {
        "id": "LT059",
        "quantity": 2
      },
      {
        "id": "LT062",
        "quantity": 1
      }
    ],
    "tool": "Arcane Alchemy Lab",
    "gold": 230,
    "craftActions": 5,
    "blueprint": {
      "id": "BP-XR006",
      "hub": "L125",
      "hubName": "Eldergrove"
    },
    "retained": [],
    "effect": "All non-Dead Heroes at your Location recover to current maximum Health, remove eligible harmful Conditions, and each draw two Hero cards using normal draw and hand rules.",
    "limits": "Ordinary healing restrictions apply, including legal revival of Downed but not Dead Heroes. Does not remove Wound or Quest markers or restore spent Actions.",
    "copyAndSocketRules": "1 available copy; discard on use",
    "referenceValue": "350 Gold"
  },
  {
    "id": "XR007",
    "name": "Hourglass of Eternity",
    "profession": "Enchanting",
    "tier": "V",
    "slot": "Accessory",
    "stats": "—",
    "materials": [
      {
        "id": "LT066",
        "quantity": 1
      },
      {
        "id": "LT062",
        "quantity": 1
      },
      {
        "id": "LT105",
        "quantity": 1
      },
      {
        "id": "LT069",
        "quantity": 2
      }
    ],
    "tool": "Enchanting Table",
    "gold": 300,
    "craftActions": 5,
    "blueprint": {
      "id": "BP-XR007",
      "hub": "L125",
      "hubName": "Eldergrove"
    },
    "retained": [],
    "effect": "Once per Quest, during your own legal turn before End Turn, gain 3 additional general Actions.",
    "limits": "No Action cost to activate; no activation off-turn, extra turn or AP carryover. Cannot be copied, refreshed, or reset by transferring, re-equipping, reconnecting or retrying the command.",
    "copyAndSocketRules": "1 party copy; 1 socket",
    "referenceValue": "Artifact"
  },
  {
    "id": "XR008",
    "name": "Ring of the Spellweaver",
    "profession": "Enchanting",
    "tier": "IV",
    "slot": "Accessory",
    "stats": "—",
    "materials": [
      {
        "id": "LT062",
        "quantity": 1
      },
      {
        "id": "LT098",
        "quantity": 1
      },
      {
        "id": "LT065",
        "quantity": 1
      },
      {
        "id": "LT069",
        "quantity": 2
      }
    ],
    "tool": "Enchanting Table",
    "gold": 180,
    "craftActions": 4,
    "blueprint": {
      "id": "BP-XR008",
      "hub": "L125",
      "hubName": "Eldergrove"
    },
    "retained": [],
    "effect": "Once per Round, reduce the base Action cost of one Magic Hero card by 1 (minimum 0). Once per Quest after a paid Magic Hero card deals damage, repeat one resolved damage instance against a different legal target, without paying an additional Action.",
    "limits": "No copied card play, healing, status, area damage, on-play effect or resource grant. Use original Attack/damage type and recompute target defenses; no repeat-on-repeat. Additional costs remain.",
    "copyAndSocketRules": "1 party copy; 1 socket",
    "referenceValue": "650 Gold"
  },
  {
    "id": "XR009",
    "name": "Crown of Divine Dominion",
    "profession": "Enchanting",
    "tier": "V",
    "slot": "Accessory",
    "stats": "—",
    "materials": [
      {
        "id": "LT098",
        "quantity": 1
      },
      {
        "id": "LT070",
        "quantity": 1
      },
      {
        "id": "LT068",
        "quantity": 1
      },
      {
        "id": "LT105",
        "quantity": 1
      }
    ],
    "tool": "Enchanting Table",
    "gold": 290,
    "craftActions": 5,
    "blueprint": {
      "id": "BP-XR009",
      "hub": "L125",
      "hubName": "Eldergrove"
    },
    "retained": [],
    "effect": "Once per Quest spend 1 Action: create a consecrated zone in your Location through End Phase of the third Round, counting the placement Round. Heroes there gain source-scoped SE053 and recover 2 Health at activation start; Enemies there suffer 2 direct Radiant damage at activation start.",
    "limits": "No immediate tick on placement or entry. Only one zone of this name per Location; remove source protection on exit/expiry, not independent status sources. Healing restrictions apply.",
    "copyAndSocketRules": "1 party copy; 1 socket; clickable zone",
    "referenceValue": "Artifact"
  },
  {
    "id": "XR010",
    "name": "Clockwork Dragon",
    "profession": "Artificing",
    "tier": "V",
    "slot": "Accessory / construct controller",
    "stats": "Construct: HP 12; Attack 6; Armor 3; Movement 2",
    "materials": [
      {
        "id": "LT100",
        "quantity": 1
      },
      {
        "id": "LT062",
        "quantity": 1
      },
      {
        "id": "LT037",
        "quantity": 1
      },
      {
        "id": "LT043",
        "quantity": 2
      }
    ],
    "tool": "Master Workbench",
    "gold": 320,
    "craftActions": 5,
    "blueprint": {
      "id": "BP-XR010",
      "hub": "L088",
      "hubName": "Ironhaven"
    },
    "retained": [],
    "effect": "Once per Quest spend 2 Actions to deploy at your revealed Location. At the end of each Hero Phase, before the Enemy Phase, activate once: move up to 2 legal connected steps, then make at most one legal melee Attack using fixed Attack Value 6 (normal Armor and prevention). It can be targeted, engages Enemies and remains until destroyed or adventure end.",
    "limits": "No Hero Action pool, extra activation or auto-attack in addition to this activation. Controller chooses; if permanently Dead the party designates an eligible controller. Follow engagement, terrain and gate rules. Cannot act if defeated.",
    "copyAndSocketRules": "1 party copy; no socket on construct/controller; clickable piece",
    "referenceValue": "Artifact"
  },
  {
    "id": "XR011",
    "name": "Arcane Siege Engine",
    "profession": "Artificing",
    "tier": "IV",
    "slot": "Accessory / deployable controller",
    "stats": "Object: HP 6; Armor 2; 3 shots",
    "materials": [
      {
        "id": "LT100",
        "quantity": 1
      },
      {
        "id": "LT061",
        "quantity": 2
      },
      {
        "id": "LT043",
        "quantity": 2
      },
      {
        "id": "LT062",
        "quantity": 1
      }
    ],
    "tool": "Master Workbench",
    "gold": 200,
    "craftActions": 4,
    "blueprint": {
      "id": "BP-XR011",
      "hub": "L088",
      "hubName": "Ironhaven"
    },
    "retained": [],
    "effect": "Once per Quest spend 2 Actions to deploy at your Location. While co-located, the equipped controller may spend 1 general Action to fire at one legal revealed Location within 2 connected steps: each Enemy there suffers 4 direct Force damage. Consume one shot, maximum 3 per Quest.",
    "limits": "No independent activation or Engagement; line/range/gate rules apply. Remove on destruction, third shot or adventure end. No firing through prohibited routes; no friendly damage.",
    "copyAndSocketRules": "1 party copy; no socket on construct/controller; clickable piece",
    "referenceValue": "700 Gold"
  },
  {
    "id": "XR012",
    "name": "Worldgate Generator",
    "profession": "Artificing",
    "tier": "V",
    "slot": "Accessory / deployable controller",
    "stats": "1 portal pair; 3 traversals",
    "materials": [
      {
        "id": "LT066",
        "quantity": 1
      },
      {
        "id": "LT062",
        "quantity": 1
      },
      {
        "id": "LT100",
        "quantity": 1
      },
      {
        "id": "LT063",
        "quantity": 2
      }
    ],
    "tool": "Master Workbench",
    "gold": 280,
    "craftActions": 5,
    "blueprint": {
      "id": "BP-XR012",
      "hub": "L088",
      "hubName": "Ironhaven"
    },
    "retained": [],
    "effect": "Once per Quest spend 2 Actions to open paired portal markers at your revealed Location and another eligible revealed Location on the connected accessible map. A Hero on either endpoint may spend 1 general Action to travel to the other endpoint; consume one traversal. Remove both endpoints at 3 traversals or adventure end.",
    "limits": "Does not reveal Locations, open locked routes, bypass mandatory Quest gates or grant voluntary movement out of Engagement. Validate underlying route accessibility and destination occupancy for each use. No Enemy travel.",
    "copyAndSocketRules": "1 party copy; no socket; two linked clickable endpoints",
    "referenceValue": "Artifact"
  },
  {
    "id": "XR013",
    "name": "Vampiric Rune",
    "profession": "Enchanting",
    "tier": "III",
    "slot": "Enhancement / weapon",
    "stats": "Socket",
    "materials": [
      {
        "id": "LT068",
        "quantity": 1
      },
      {
        "id": "LT063",
        "quantity": 1
      },
      {
        "id": "LT069",
        "quantity": 1
      }
    ],
    "tool": "Enchanting Table",
    "gold": 90,
    "craftActions": 3,
    "blueprint": null,
    "retained": [],
    "effect": "Once per turn after defeating an Enemy with a paid Attack using the enhanced weapon, recover 2 Health.",
    "limits": "No healing on direct damage or free copied Attack; normal recovery limits; no duplicate rune trigger.",
    "copyAndSocketRules": "1 installed per compatible weapon; same named benefit max 1 per Hero",
    "referenceValue": "150 Gold"
  },
  {
    "id": "XR014",
    "name": "Spell Echo Crystal",
    "profession": "Enchanting",
    "tier": "IV",
    "slot": "Enhancement / accessory or staff",
    "stats": "Socket",
    "materials": [
      {
        "id": "LT062",
        "quantity": 1
      },
      {
        "id": "LT065",
        "quantity": 1
      },
      {
        "id": "LT069",
        "quantity": 2
      }
    ],
    "tool": "Enchanting Table",
    "gold": 130,
    "craftActions": 4,
    "blueprint": {
      "id": "BP-XR014",
      "hub": "L125",
      "hubName": "Eldergrove"
    },
    "retained": [],
    "effect": "Once per Quest after a paid Magic Hero card damages a legal target, repeat one damage instance against another legal target using the original Attack/damage type and new target defenses.",
    "limits": "Shares one echo use per Quest across Spellweaver and Spell Echo; cannot repeat a repeat, copy full cards, statuses, rewards or area effects.",
    "copyAndSocketRules": "1 installed per compatible item; named benefit max 1 per Hero",
    "referenceValue": "220 Gold"
  },
  {
    "id": "XR015",
    "name": "Soulstone",
    "profession": "Enchanting",
    "tier": "V",
    "slot": "Enhancement / armor or accessory",
    "stats": "Socket",
    "materials": [
      {
        "id": "LT030",
        "quantity": 1
      },
      {
        "id": "LT068",
        "quantity": 1
      },
      {
        "id": "LT105",
        "quantity": 1
      }
    ],
    "tool": "Enchanting Table",
    "gold": 190,
    "craftActions": 4,
    "blueprint": {
      "id": "BP-XR015",
      "hub": "L125",
      "hubName": "Eldergrove"
    },
    "retained": [],
    "effect": "Once per Quest, when Attack damage would reduce you to 0 Health and cause Downed, remain at 1 Health instead.",
    "limits": "No immediate Death prevention; one prevention selected per damage event; used receipt remains on item through transfers. No duplicate Soulstone per Hero.",
    "copyAndSocketRules": "1 installed per compatible item; named benefit max 1 per Hero",
    "referenceValue": "300 Gold"
  },
  {
    "id": "XR016",
    "name": "Executioner's Edge",
    "profession": "Blacksmithing",
    "tier": "IV",
    "slot": "Enhancement / weapon",
    "stats": "Socket",
    "materials": [
      {
        "id": "LT037",
        "quantity": 1
      },
      {
        "id": "LT039",
        "quantity": 1
      },
      {
        "id": "LT085",
        "quantity": 1
      }
    ],
    "tool": "Master Forge",
    "gold": 140,
    "craftActions": 4,
    "blueprint": {
      "id": "BP-XR016",
      "hub": "L088",
      "hubName": "Ironhaven"
    },
    "retained": [],
    "effect": "Once per turn, when a paid Attack with the enhanced weapon targets an Enemy currently below half its maximum Health, that Attack deals +3 damage if it resolves legally.",
    "limits": "Check target Health on declaration; bonus once per paid Attack, not per secondary target or repeated hit.",
    "copyAndSocketRules": "1 installed per compatible weapon; named benefit max 1 per Hero",
    "referenceValue": "240 Gold"
  },
  {
    "id": "XR017",
    "name": "Eternal Steel",
    "profession": "Blacksmithing",
    "tier": "IV",
    "slot": "Enhancement / armor or shield",
    "stats": "Socket",
    "materials": [
      {
        "id": "LT100",
        "quantity": 1
      },
      {
        "id": "LT037",
        "quantity": 1
      },
      {
        "id": "LT039",
        "quantity": 2
      }
    ],
    "tool": "Master Forge",
    "gold": 155,
    "craftActions": 4,
    "blueprint": {
      "id": "BP-XR017",
      "hub": "L088",
      "hubName": "Ironhaven"
    },
    "retained": [],
    "effect": "While equipped, the enhanced Armor or Shield grants +2 additional Armor.",
    "limits": "Max one Eternal Steel armor bonus per Hero. Unequipping removes the bonus; does not change Armor slot or Heavy rules.",
    "copyAndSocketRules": "1 installed per compatible item; named benefit max 1 per Hero",
    "referenceValue": "250 Gold"
  },
  {
    "id": "XR018",
    "name": "Chrono Core",
    "profession": "Artificing",
    "tier": "V",
    "slot": "Enhancement / accessory",
    "stats": "Socket",
    "materials": [
      {
        "id": "LT066",
        "quantity": 1
      },
      {
        "id": "LT062",
        "quantity": 1
      },
      {
        "id": "LT100",
        "quantity": 1
      }
    ],
    "tool": "Master Workbench",
    "gold": 240,
    "craftActions": 5,
    "blueprint": {
      "id": "BP-XR018",
      "hub": "L088",
      "hubName": "Ironhaven"
    },
    "retained": [],
    "effect": "Once per Round at the start of your own turn, gain 1 additional general Action.",
    "limits": "One Chrono Core AP grant per Hero per Round. No immediate grant on equipping or transfer. Does not refresh Hourglass or other abilities.",
    "copyAndSocketRules": "1 installed per compatible accessory; named benefit max 1 per Hero",
    "referenceValue": "Artifact"
  },
  {
    "id": "XR019",
    "name": "Dragonfire Core",
    "profession": "Artificing",
    "tier": "IV",
    "slot": "Enhancement / weapon",
    "stats": "Socket",
    "materials": [
      {
        "id": "LT103",
        "quantity": 1
      },
      {
        "id": "LT061",
        "quantity": 2
      },
      {
        "id": "LT040",
        "quantity": 1
      }
    ],
    "tool": "Master Workbench",
    "gold": 135,
    "craftActions": 4,
    "blueprint": {
      "id": "BP-XR019",
      "hub": "L088",
      "hubName": "Ironhaven"
    },
    "retained": [],
    "effect": "Once per turn, after a paid Attack with the enhanced weapon deals damage to one legal Enemy, apply Burning to that Enemy.",
    "limits": "Apply SE Burning using its normal stacking/removal rules; no additional Fire Token, no duplicate source and no repeat-trigger on splash.",
    "copyAndSocketRules": "1 installed per compatible weapon; named benefit max 1 per Hero",
    "referenceValue": "230 Gold"
  }
];
 // Full Item Salvaging rules shared with Design Bible v4.9 and Excel v10.62.
 const salvageSourceSha256='f47ba90874b51ad4d17500b66b79f4ba5a34801d232072b762f264a565418ac5';
 const salvage=[
  {"inputId": "EQ001", "inputName": "Rusted Shortsword", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT031", "materialName": "Iron Ore", "quantity": 1, "notes": "Original v10.61 exact mapping."},
  {"inputId": "EQ002", "inputName": "Iron Shortsword", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT031", "materialName": "Iron Ore", "quantity": 1, "notes": "Original v10.61 exact mapping."},
  {"inputId": "EQ003", "inputName": "Iron Longsword", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT031", "materialName": "Iron Ore", "quantity": 1, "notes": "Original v10.61 exact mapping."},
  {"inputId": "EQ004", "inputName": "Steel Longsword", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Original v10.61 exact mapping."},
  {"inputId": "EQ005", "inputName": "Knight's Longsword", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR019."},
  {"inputId": "EQ006", "inputName": "Flaming Longsword", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR035."},
  {"inputId": "EQ007", "inputName": "Vampiric Longsword", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR036."},
  {"inputId": "EQ008", "inputName": "Dragonsteel Longsword", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT037", "materialName": "Mythril Ore", "quantity": 1, "notes": "Recovers one printed input from CR106."},
  {"inputId": "EQ009", "inputName": "Defender's Bastard Sword", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR020."},
  {"inputId": "EQ010", "inputName": "Duelist's Rapier", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR021."},
  {"inputId": "EQ011", "inputName": "Greatsword of the Vanguard", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR041."},
  {"inputId": "EQ012", "inputName": "Blade of Ascendance", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT070", "materialName": "Blessed Silver", "quantity": 1, "notes": "Actual unequipped copy only; honor active story, fixed or sealed protection."},
  {"inputId": "EQ013", "inputName": "Woodcutter's Axe", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT041", "materialName": "Oak Timber", "quantity": 1, "notes": "Original v10.61 exact mapping."},
  {"inputId": "EQ014", "inputName": "Iron Hand Axe", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT031", "materialName": "Iron Ore", "quantity": 1, "notes": "Original v10.61 exact mapping."},
  {"inputId": "EQ015", "inputName": "Steel Battle Axe", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Original v10.61 exact mapping."},
  {"inputId": "EQ016", "inputName": "Berserker's Greataxe", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR022."},
  {"inputId": "EQ017", "inputName": "Executioner's Axe", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR023."},
  {"inputId": "EQ018", "inputName": "Stormcleaver", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR037."},
  {"inputId": "EQ019", "inputName": "Bloodletter Axe", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR038."},
  {"inputId": "EQ020", "inputName": "Worldsplitter", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT040", "materialName": "Obsidian Chunk", "quantity": 1, "notes": "Actual unequipped copy only; honor active story, fixed or sealed protection."},
  {"inputId": "EQ021", "inputName": "Iron Mace", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT031", "materialName": "Iron Ore", "quantity": 1, "notes": "Original v10.61 exact mapping."},
  {"inputId": "EQ022", "inputName": "Steel Warhammer", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Original v10.61 exact mapping."},
  {"inputId": "EQ023", "inputName": "Maul of the Mountain", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR024."},
  {"inputId": "EQ024", "inputName": "Blessed Morningstar", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR025."},
  {"inputId": "EQ025", "inputName": "Skullcrusher", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR039."},
  {"inputId": "EQ026", "inputName": "Hammer of Justice", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR040."},
  {"inputId": "EQ027", "inputName": "Titan's Maul", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT038", "materialName": "Refined Iron", "quantity": 1, "notes": "Actual unequipped copy only; honor active story, fixed or sealed protection."},
  {"inputId": "EQ028", "inputName": "Relic of the First Forge", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT068", "materialName": "Spirit Essence", "quantity": 1, "notes": "Actual unequipped copy only; honor active story, fixed or sealed protection."},
  {"inputId": "EQ029", "inputName": "Iron Spear", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT031", "materialName": "Iron Ore", "quantity": 1, "notes": "Original v10.61 exact mapping."},
  {"inputId": "EQ030", "inputName": "Steel Spear", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR013."},
  {"inputId": "EQ031", "inputName": "Pike of the Watch", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR026."},
  {"inputId": "EQ032", "inputName": "Halberd of the Vanguard", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR027."},
  {"inputId": "EQ033", "inputName": "Dragon Lance", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR110."},
  {"inputId": "EQ034", "inputName": "Trident of the Tides", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR111."},
  {"inputId": "EQ035", "inputName": "Glaive of the Eclipse", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT066", "materialName": "Void Crystal", "quantity": 1, "notes": "Actual unequipped copy only; honor active story, fixed or sealed protection."},
  {"inputId": "EQ036", "inputName": "Spear of the First King", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT070", "materialName": "Blessed Silver", "quantity": 1, "notes": "Actual unequipped copy only; honor active story, fixed or sealed protection."},
  {"inputId": "EQ037", "inputName": "Iron Dagger", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT031", "materialName": "Iron Ore", "quantity": 1, "notes": "Recovers one printed input from CR006."},
  {"inputId": "EQ038", "inputName": "Steel Dagger", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR014."},
  {"inputId": "EQ039", "inputName": "Assassin's Dirk", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR028."},
  {"inputId": "EQ040", "inputName": "Venomfang", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT064", "materialName": "Enchanted Dust", "quantity": 1, "notes": "Recovers one printed input from CR114."},
  {"inputId": "EQ041", "inputName": "Twinfang Blades", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR115."},
  {"inputId": "EQ042", "inputName": "Shadowfang", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT066", "materialName": "Void Crystal", "quantity": 1, "notes": "Recovers one printed input from CR116."},
  {"inputId": "EQ043", "inputName": "King's Mercy", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT038", "materialName": "Refined Iron", "quantity": 1, "notes": "Actual unequipped copy only; honor active story, fixed or sealed protection."},
  {"inputId": "EQ044", "inputName": "Night's Whisper", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT066", "materialName": "Void Crystal", "quantity": 1, "notes": "Actual unequipped copy only; honor active story, fixed or sealed protection."},
  {"inputId": "EQ045", "inputName": "Hunting Bow", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT042", "materialName": "Pine Lumber", "quantity": 1, "notes": "Recovers one printed input from CR136."},
  {"inputId": "EQ046", "inputName": "Longbow", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT041", "materialName": "Oak Timber", "quantity": 1},
  {"inputId": "EQ047", "inputName": "Elven Longbow", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT044", "materialName": "Yew Branch", "quantity": 1, "notes": "Recovers one printed input from CR029."},
  {"inputId": "EQ048", "inputName": "Recurve Bow", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT043", "materialName": "Hardwood Plank", "quantity": 1, "notes": "Recovers one printed input from CR030."},
  {"inputId": "EQ049", "inputName": "Storm Bow", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT062", "materialName": "Mana Crystal", "quantity": 1, "notes": "Recovers one printed input from CR119."},
  {"inputId": "EQ050", "inputName": "Phoenix Bow", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT044", "materialName": "Yew Branch", "quantity": 1, "notes": "Recovers one printed input from CR120."},
  {"inputId": "EQ051", "inputName": "Starfall Longbow", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT037", "materialName": "Mythril Ore", "quantity": 1, "notes": "Actual unequipped copy only; honor active story, fixed or sealed protection."},
  {"inputId": "EQ052", "inputName": "Bow of the World Tree", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT045", "materialName": "Ancient Bark", "quantity": 1, "notes": "Actual unequipped copy only; honor active story, fixed or sealed protection."},
  {"inputId": "EQ053", "inputName": "Light Crossbow", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT038", "materialName": "Refined Iron", "quantity": 1, "notes": "Recovers one printed input from CR135."},
  {"inputId": "EQ054", "inputName": "Heavy Crossbow", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR015."},
  {"inputId": "EQ055", "inputName": "Repeating Crossbow", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR031."},
  {"inputId": "EQ056", "inputName": "Sniper Crossbow", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR032."},
  {"inputId": "EQ057", "inputName": "Explosive Crossbow", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR123."},
  {"inputId": "EQ058", "inputName": "Arcane Ballista", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT062", "materialName": "Mana Crystal", "quantity": 1, "notes": "Recovers one printed input from CR124."},
  {"inputId": "EQ059", "inputName": "Dragonkiller Crossbow", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT060", "materialName": "Nightshade", "quantity": 1, "notes": "Actual unequipped copy only; honor active story, fixed or sealed protection."},
  {"inputId": "EQ060", "inputName": "Heaven's Judgment", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT070", "materialName": "Blessed Silver", "quantity": 1, "notes": "Actual unequipped copy only; honor active story, fixed or sealed protection."},
  {"inputId": "EQ061", "inputName": "Apprentice's Staff", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT041", "materialName": "Oak Timber", "quantity": 1, "notes": "Recovers one printed input from CR127."},
  {"inputId": "EQ062", "inputName": "Staff of Embers", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT043", "materialName": "Hardwood Plank", "quantity": 1, "notes": "Recovers one printed input from CR084."},
  {"inputId": "EQ063", "inputName": "Staff of Frost", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT043", "materialName": "Hardwood Plank", "quantity": 1, "notes": "Recovers one printed input from CR085."},
  {"inputId": "EQ064", "inputName": "Stormcaller's Staff", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT043", "materialName": "Hardwood Plank", "quantity": 1, "notes": "Recovers one printed input from CR086."},
  {"inputId": "EQ065", "inputName": "Staff of Renewal", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT043", "materialName": "Hardwood Plank", "quantity": 1, "notes": "Recovers one printed input from CR128."},
  {"inputId": "EQ066", "inputName": "Staff of the Ancient Grove", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT045", "materialName": "Ancient Bark", "quantity": 1, "notes": "Recovers one printed input from CR129."},
  {"inputId": "EQ067", "inputName": "Archmage's Staff", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT062", "materialName": "Mana Crystal", "quantity": 1, "notes": "Actual unequipped copy only; honor active story, fixed or sealed protection."},
  {"inputId": "EQ068", "inputName": "Worldheart Staff", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1, "notes": "Actual unequipped copy only; honor active story, fixed or sealed protection."},
  {"inputId": "EQ069", "inputName": "Apprentice's Wand", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT047", "materialName": "Flexible Reed", "quantity": 1, "notes": "Recovers one printed input from CR132."},
  {"inputId": "EQ070", "inputName": "Wand of Sparks", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT047", "materialName": "Flexible Reed", "quantity": 1, "notes": "Recovers one printed input from CR087."},
  {"inputId": "EQ071", "inputName": "Wand of Illusions", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1, "notes": "Recovers one printed input from CR088."},
  {"inputId": "EQ072", "inputName": "Wand of Shadows", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT060", "materialName": "Nightshade", "quantity": 1, "notes": "Recovers one printed input from CR089."},
  {"inputId": "EQ073", "inputName": "Wand of Curses", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT066", "materialName": "Void Crystal", "quantity": 1, "notes": "Recovers one printed input from CR090."},
  {"inputId": "EQ074", "inputName": "Wand of Time", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT067", "materialName": "Aether Bloom", "quantity": 1, "notes": "Recovers one printed input from CR091."},
  {"inputId": "EQ075", "inputName": "Wand of the Phoenix", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT059", "materialName": "Sun Blossom", "quantity": 1, "notes": "Actual unequipped copy only; honor active story, fixed or sealed protection."},
  {"inputId": "EQ076", "inputName": "Scepter of Ascendance", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1, "notes": "Actual unequipped copy only; honor active story, fixed or sealed protection."},
  {"inputId": "EQ077", "inputName": "Wooden Buckler", "inputKind": "equipment", "inputCategory": "Shield", "materialId": "LT041", "materialName": "Oak Timber", "quantity": 1, "notes": "Original v10.61 exact mapping."},
  {"inputId": "EQ078", "inputName": "Iron Shield", "inputKind": "equipment", "inputCategory": "Shield", "materialId": "LT031", "materialName": "Iron Ore", "quantity": 1, "notes": "Original v10.61 exact mapping."},
  {"inputId": "EQ079", "inputName": "Tower Shield", "inputKind": "equipment", "inputCategory": "Shield", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR016."},
  {"inputId": "EQ080", "inputName": "Spiked Shield", "inputKind": "equipment", "inputCategory": "Shield", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR101."},
  {"inputId": "EQ081", "inputName": "Padded Gambeson", "inputKind": "equipment", "inputCategory": "Armor", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1, "notes": "Original v10.61 exact mapping."},
  {"inputId": "EQ082", "inputName": "Leather Jerkin", "inputKind": "equipment", "inputCategory": "Armor", "materialId": "LT049", "materialName": "Leather Hide", "quantity": 1, "notes": "Original v10.61 exact mapping."},
  {"inputId": "EQ083", "inputName": "Studded Leather", "inputKind": "equipment", "inputCategory": "Armor", "materialId": "LT051", "materialName": "Fine Leather", "quantity": 1, "notes": "Recovers one printed input from CR046."},
  {"inputId": "EQ084", "inputName": "Shadowleather Coat", "inputKind": "equipment", "inputCategory": "Armor", "materialId": "LT051", "materialName": "Fine Leather", "quantity": 1, "notes": "Recovers one printed input from CR053."},
  {"inputId": "EQ085", "inputName": "Warden's Hide", "inputKind": "equipment", "inputCategory": "Armor", "materialId": "LT068", "materialName": "Spirit Essence", "quantity": 1, "notes": "Recovers one printed input from CR102."},
  {"inputId": "EQ086", "inputName": "Chain Shirt", "inputKind": "equipment", "inputCategory": "Armor", "materialId": "LT031", "materialName": "Iron Ore", "quantity": 1, "notes": "Original v10.61 exact mapping."},
  {"inputId": "EQ087", "inputName": "Scale Mail", "inputKind": "equipment", "inputCategory": "Armor", "materialId": "LT038", "materialName": "Refined Iron", "quantity": 1, "notes": "Original v10.61 exact mapping."},
  {"inputId": "EQ088", "inputName": "Goblinbreaker Mail", "inputKind": "equipment", "inputCategory": "Armor", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR054."},
  {"inputId": "EQ089", "inputName": "Blessed Chain", "inputKind": "equipment", "inputCategory": "Armor", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR055."},
  {"inputId": "EQ090", "inputName": "Stormwoven Mail", "inputKind": "equipment", "inputCategory": "Armor", "materialId": "LT062", "materialName": "Mana Crystal", "quantity": 1, "notes": "Recovers one printed input from CR092."},
  {"inputId": "EQ091", "inputName": "Iron Plate", "inputKind": "equipment", "inputCategory": "Armor", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR048."},
  {"inputId": "EQ092", "inputName": "Knight's Plate", "inputKind": "equipment", "inputCategory": "Armor", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR056."},
  {"inputId": "EQ093", "inputName": "Fortress Plate", "inputKind": "equipment", "inputCategory": "Armor", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR093."},
  {"inputId": "EQ094", "inputName": "Dragonhide Cuirass", "inputKind": "equipment", "inputCategory": "Armor", "materialId": "LT060", "materialName": "Nightshade", "quantity": 1, "notes": "Actual unequipped copy only; honor active story, fixed or sealed protection."},
  {"inputId": "EQ095", "inputName": "Robes of the Adept", "inputKind": "equipment", "inputCategory": "Armor", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1, "notes": "Original v10.61 exact mapping."},
  {"inputId": "EQ096", "inputName": "Runed Battlerobes", "inputKind": "equipment", "inputCategory": "Armor", "materialId": "LT069", "materialName": "Runic Ink", "quantity": 1, "notes": "Recovers one printed input from CR057."},
  {"inputId": "EQ097", "inputName": "Amulet of Vigor", "inputKind": "equipment", "inputCategory": "Accessory", "materialId": "LT055", "materialName": "Moonleaf", "quantity": 1, "notes": "Recovers one printed input from CR050."},
  {"inputId": "EQ098", "inputName": "Traveler's Charm", "inputKind": "equipment", "inputCategory": "Accessory", "materialId": "LT047", "materialName": "Flexible Reed", "quantity": 1, "notes": "Recovers one printed input from CR049."},
  {"inputId": "EQ099", "inputName": "Band of Recovery", "inputKind": "equipment", "inputCategory": "Accessory", "materialId": "LT055", "materialName": "Moonleaf", "quantity": 1, "notes": "Recovers one printed input from CR058."},
  {"inputId": "EQ100", "inputName": "Scout's Compass", "inputKind": "equipment", "inputCategory": "Accessory", "materialId": "LT032", "materialName": "Copper Ore", "quantity": 1, "notes": "Recovers one printed input from CR051."},
  {"inputId": "EQ101", "inputName": "Goblin Fang Talisman", "inputKind": "equipment", "inputCategory": "Accessory", "materialId": "LT049", "materialName": "Leather Hide", "quantity": 1, "notes": "Recovers one printed input from CR052."},
  {"inputId": "EQ102", "inputName": "Ring of Guarding", "inputKind": "equipment", "inputCategory": "Accessory", "materialId": "LT064", "materialName": "Enchanted Dust", "quantity": 1, "notes": "Recovers one printed input from CR059."},
  {"inputId": "EQ103", "inputName": "Lantern of True Paths", "inputKind": "equipment", "inputCategory": "Accessory", "materialId": "LT057", "materialName": "Glow Moss", "quantity": 1, "notes": "Recovers one printed input from CR082."},
  {"inputId": "EQ104", "inputName": "Hunter's Quiver", "inputKind": "equipment", "inputCategory": "Accessory", "materialId": "LT051", "materialName": "Fine Leather", "quantity": 1, "notes": "Recovers one printed input from CR060."},
  {"inputId": "EQ105", "inputName": "Consecrated Rosary", "inputKind": "equipment", "inputCategory": "Accessory", "materialId": "LT070", "materialName": "Blessed Silver", "quantity": 1, "notes": "Recovers one printed input from CR061."},
  {"inputId": "EQ106", "inputName": "Arcane Lens", "inputKind": "equipment", "inputCategory": "Accessory", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1, "notes": "Recovers one printed input from CR081."},
  {"inputId": "EQ107", "inputName": "Belt of the Vanguard", "inputKind": "equipment", "inputCategory": "Accessory", "materialId": "LT051", "materialName": "Fine Leather", "quantity": 1, "notes": "Recovers one printed input from CR094."},
  {"inputId": "EQ108", "inputName": "Cloak of Vanishing", "inputKind": "equipment", "inputCategory": "Accessory", "materialId": "LT054", "materialName": "Spider Silk", "quantity": 1, "notes": "Recovers one printed input from CR095."},
  {"inputId": "EQ109", "inputName": "Crown of Resolve", "inputKind": "equipment", "inputCategory": "Accessory", "materialId": "LT068", "materialName": "Spirit Essence", "quantity": 1, "notes": "Actual unequipped copy only; honor active story, fixed or sealed protection."},
  {"inputId": "EQ110", "inputName": "Relic of Ascendance", "inputKind": "equipment", "inputCategory": "Accessory", "materialId": "LT068", "materialName": "Spirit Essence", "quantity": 1, "notes": "Actual unequipped copy only; honor active story, fixed or sealed protection."},
  {"inputId": "EQ111", "inputName": "Militia Spear", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT031", "materialName": "Iron Ore", "quantity": 1, "notes": "Recovers one printed input from CR009."},
  {"inputId": "EQ112", "inputName": "Goblin-Cleaver Falchion", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR017."},
  {"inputId": "EQ113", "inputName": "Watchtower Longbow", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT044", "materialName": "Yew Branch", "quantity": 1, "notes": "Recovers one printed input from CR018."},
  {"inputId": "EQ114", "inputName": "Warg-Hunter Crossbow", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR033."},
  {"inputId": "EQ115", "inputName": "Sunhammer", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR034."},
  {"inputId": "EQ116", "inputName": "Arcane Channeling Staff", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT043", "materialName": "Hardwood Plank", "quantity": 1, "notes": "Recovers one printed input from CR083."},
  {"inputId": "EQ117", "inputName": "Captain's Warblade", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Recovers one printed input from CR096."},
  {"inputId": "EQ118", "inputName": "Nightglass Daggers", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT040", "materialName": "Obsidian Chunk", "quantity": 1, "notes": "Recovers one printed input from CR097."},
  {"inputId": "EQ119", "inputName": "Ashen Wardblade", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT070", "materialName": "Blessed Silver", "quantity": 1, "notes": "Actual unequipped copy only; honor active story, fixed or sealed protection."},
  {"inputId": "EQ120", "inputName": "Starfall Staff", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT062", "materialName": "Mana Crystal", "quantity": 1, "notes": "Actual unequipped copy only; honor active story, fixed or sealed protection."},
  {"inputId": "EQ121", "inputName": "Ember Wand", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT041", "materialName": "Oak Timber", "quantity": 1},
  {"inputId": "EQ122", "inputName": "Storm Wand", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT041", "materialName": "Oak Timber", "quantity": 1},
  {"inputId": "EQ123", "inputName": "Hexwood Wand", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT041", "materialName": "Oak Timber", "quantity": 1},
  {"inputId": "EQ124", "inputName": "Oak Quarterstaff", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT041", "materialName": "Oak Timber", "quantity": 1},
  {"inputId": "EQ125", "inputName": "Initiate's Scepter", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT041", "materialName": "Oak Timber", "quantity": 1},
  {"inputId": "EQ126", "inputName": "Hunter's Shortbow", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT041", "materialName": "Oak Timber", "quantity": 1},
  {"inputId": "EQ127", "inputName": "Longbow", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT041", "materialName": "Oak Timber", "quantity": 1},
  {"inputId": "EQ128", "inputName": "Scout's Crossbow", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT041", "materialName": "Oak Timber", "quantity": 1},
  {"inputId": "EQ129", "inputName": "Iron Greatsword", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT031", "materialName": "Iron Ore", "quantity": 1},
  {"inputId": "EQ130", "inputName": "Raider's Greataxe", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT031", "materialName": "Iron Ore", "quantity": 1},
  {"inputId": "EQ131", "inputName": "Smith's Hammer", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT031", "materialName": "Iron Ore", "quantity": 1},
  {"inputId": "EQ132", "inputName": "Fighting Spear", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT031", "materialName": "Iron Ore", "quantity": 1},
  {"inputId": "EQ133", "inputName": "Duelist's Foil", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT031", "materialName": "Iron Ore", "quantity": 1},
  {"inputId": "EQ134", "inputName": "Balanced Daggers", "inputKind": "equipment", "inputCategory": "Weapon", "materialId": "LT031", "materialName": "Iron Ore", "quantity": 1},
  {"inputId": "EQ135", "inputName": "Initiate's Robes", "inputKind": "equipment", "inputCategory": "Armor", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1},
  {"inputId": "EQ136", "inputName": "Channeler's Robes", "inputKind": "equipment", "inputCategory": "Armor", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1},
  {"inputId": "EQ137", "inputName": "Hardened Hide", "inputKind": "equipment", "inputCategory": "Armor", "materialId": "LT049", "materialName": "Leather Hide", "quantity": 1},
  {"inputId": "EQ138", "inputName": "Brigandine Vest", "inputKind": "equipment", "inputCategory": "Armor", "materialId": "LT038", "materialName": "Refined Iron", "quantity": 1},
  {"inputId": "EQ139", "inputName": "Apprentice Focus", "inputKind": "equipment", "inputCategory": "Accessory", "materialId": "LT041", "materialName": "Oak Timber", "quantity": 1},
  {"inputId": "EQ140", "inputName": "Ember Charm", "inputKind": "equipment", "inputCategory": "Accessory", "materialId": "LT048", "materialName": "Resin Clump", "quantity": 1},
  {"inputId": "EQ141", "inputName": "Carved Totem", "inputKind": "equipment", "inputCategory": "Accessory", "materialId": "LT041", "materialName": "Oak Timber", "quantity": 1},
  {"inputId": "EQ142", "inputName": "Pilgrim's Holy Symbol", "inputKind": "equipment", "inputCategory": "Accessory", "materialId": "LT041", "materialName": "Oak Timber", "quantity": 1},
  {"inputId": "EQ143", "inputName": "Duelist's Token", "inputKind": "equipment", "inputCategory": "Accessory", "materialId": "LT041", "materialName": "Oak Timber", "quantity": 1},
  {"inputId": "EQ144", "inputName": "Field Toolkit", "inputKind": "equipment", "inputCategory": "Accessory", "materialId": "LT038", "materialName": "Refined Iron", "quantity": 1},
  {"inputId": "LT001", "inputName": "Minor Healing Potion", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT055", "materialName": "Moonleaf", "quantity": 1},
  {"inputId": "LT002", "inputName": "Healing Potion", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT056", "materialName": "Kingsroot", "quantity": 1},
  {"inputId": "LT003", "inputName": "Greater Healing Potion", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT055", "materialName": "Moonleaf", "quantity": 1},
  {"inputId": "LT004", "inputName": "Bandage Roll", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1},
  {"inputId": "LT005", "inputName": "Antidote", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT055", "materialName": "Moonleaf", "quantity": 1},
  {"inputId": "LT006", "inputName": "Burn Salve", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT057", "materialName": "Glow Moss", "quantity": 1},
  {"inputId": "LT007", "inputName": "Restorative Tonic", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT056", "materialName": "Kingsroot", "quantity": 1},
  {"inputId": "LT008", "inputName": "Smelling Salts", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT033", "materialName": "Tin Ore", "quantity": 1},
  {"inputId": "LT009", "inputName": "Focus Tonic", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT057", "materialName": "Glow Moss", "quantity": 1},
  {"inputId": "LT010", "inputName": "Guarding Draught", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT056", "materialName": "Kingsroot", "quantity": 1},
  {"inputId": "LT011", "inputName": "Stamina Draught", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT058", "materialName": "Bloodflower", "quantity": 1},
  {"inputId": "LT012", "inputName": "Traveler's Rations", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1},
  {"inputId": "LT013", "inputName": "Herbal Poultice", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT055", "materialName": "Moonleaf", "quantity": 1},
  {"inputId": "LT014", "inputName": "Purifying Herbs", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT055", "materialName": "Moonleaf", "quantity": 1},
  {"inputId": "LT015", "inputName": "Smoke Bomb", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT034", "materialName": "Coal", "quantity": 1},
  {"inputId": "LT016", "inputName": "Fire Flask", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT048", "materialName": "Resin Clump", "quantity": 1},
  {"inputId": "LT017", "inputName": "Frost Flask", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT047", "materialName": "Flexible Reed", "quantity": 1},
  {"inputId": "LT018", "inputName": "Thunderstone", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1},
  {"inputId": "LT019", "inputName": "Throwing Knife", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT031", "materialName": "Iron Ore", "quantity": 1},
  {"inputId": "LT020", "inputName": "Heavy Throwing Axe", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT038", "materialName": "Refined Iron", "quantity": 1},
  {"inputId": "LT021", "inputName": "Caltrops", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT031", "materialName": "Iron Ore", "quantity": 1},
  {"inputId": "LT022", "inputName": "Hunting Trap", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT038", "materialName": "Refined Iron", "quantity": 1},
  {"inputId": "LT023", "inputName": "Torch", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT042", "materialName": "Pine Lumber", "quantity": 1},
  {"inputId": "LT024", "inputName": "Lantern Oil", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT048", "materialName": "Resin Clump", "quantity": 1},
  {"inputId": "LT025", "inputName": "Rope & Grapnel", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT047", "materialName": "Flexible Reed", "quantity": 1},
  {"inputId": "LT026", "inputName": "Lockpick Set", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT038", "materialName": "Refined Iron", "quantity": 1},
  {"inputId": "LT027", "inputName": "Scout's Kit", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT049", "materialName": "Leather Hide", "quantity": 1},
  {"inputId": "LT028", "inputName": "Whetstone", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT033", "materialName": "Tin Ore", "quantity": 1},
  {"inputId": "LT029", "inputName": "Emergency Supplies", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1},
  {"inputId": "LT030", "inputName": "Phoenix Ash", "inputKind": "loot", "inputCategory": "Consumable", "materialId": "LT059", "materialName": "Sun Blossom", "quantity": 1},
  {"inputId": "LT031", "inputName": "Iron Ore", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT034", "materialName": "Coal", "quantity": 1},
  {"inputId": "LT032", "inputName": "Copper Ore", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT033", "materialName": "Tin Ore", "quantity": 1},
  {"inputId": "LT033", "inputName": "Tin Ore", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT034", "materialName": "Coal", "quantity": 1},
  {"inputId": "LT034", "inputName": "Coal", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT047", "materialName": "Flexible Reed", "quantity": 1},
  {"inputId": "LT035", "inputName": "Silver Ore", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT032", "materialName": "Copper Ore", "quantity": 1},
  {"inputId": "LT036", "inputName": "Gold Ore", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT035", "materialName": "Silver Ore", "quantity": 1},
  {"inputId": "LT037", "inputName": "Mythril Ore", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT031", "materialName": "Iron Ore", "quantity": 1},
  {"inputId": "LT038", "inputName": "Refined Iron", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT031", "materialName": "Iron Ore", "quantity": 1},
  {"inputId": "LT039", "inputName": "Steel Ingot", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT038", "materialName": "Refined Iron", "quantity": 1},
  {"inputId": "LT040", "inputName": "Obsidian Chunk", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT034", "materialName": "Coal", "quantity": 1},
  {"inputId": "LT041", "inputName": "Oak Timber", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT042", "materialName": "Pine Lumber", "quantity": 1},
  {"inputId": "LT042", "inputName": "Pine Lumber", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT047", "materialName": "Flexible Reed", "quantity": 1},
  {"inputId": "LT043", "inputName": "Hardwood Plank", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT041", "materialName": "Oak Timber", "quantity": 1},
  {"inputId": "LT044", "inputName": "Yew Branch", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT041", "materialName": "Oak Timber", "quantity": 1},
  {"inputId": "LT045", "inputName": "Ancient Bark", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT048", "materialName": "Resin Clump", "quantity": 1},
  {"inputId": "LT046", "inputName": "Ironwood Log", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT041", "materialName": "Oak Timber", "quantity": 1},
  {"inputId": "LT047", "inputName": "Flexible Reed", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT034", "materialName": "Coal", "quantity": 1},
  {"inputId": "LT048", "inputName": "Resin Clump", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT042", "materialName": "Pine Lumber", "quantity": 1},
  {"inputId": "LT049", "inputName": "Leather Hide", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1},
  {"inputId": "LT050", "inputName": "Thick Hide", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT049", "materialName": "Leather Hide", "quantity": 1},
  {"inputId": "LT051", "inputName": "Fine Leather", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT049", "materialName": "Leather Hide", "quantity": 1},
  {"inputId": "LT052", "inputName": "Linen Cloth", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT047", "materialName": "Flexible Reed", "quantity": 1},
  {"inputId": "LT053", "inputName": "Wool Cloth", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT047", "materialName": "Flexible Reed", "quantity": 1},
  {"inputId": "LT054", "inputName": "Spider Silk", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1},
  {"inputId": "LT055", "inputName": "Moonleaf", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT047", "materialName": "Flexible Reed", "quantity": 1},
  {"inputId": "LT056", "inputName": "Kingsroot", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT055", "materialName": "Moonleaf", "quantity": 1},
  {"inputId": "LT057", "inputName": "Glow Moss", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT047", "materialName": "Flexible Reed", "quantity": 1},
  {"inputId": "LT058", "inputName": "Bloodflower", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT055", "materialName": "Moonleaf", "quantity": 1},
  {"inputId": "LT059", "inputName": "Sun Blossom", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT057", "materialName": "Glow Moss", "quantity": 1},
  {"inputId": "LT060", "inputName": "Nightshade", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT055", "materialName": "Moonleaf", "quantity": 1},
  {"inputId": "LT061", "inputName": "Crystal Shard", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT040", "materialName": "Obsidian Chunk", "quantity": 1},
  {"inputId": "LT062", "inputName": "Mana Crystal", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1},
  {"inputId": "LT063", "inputName": "Runestone Fragment", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1},
  {"inputId": "LT064", "inputName": "Enchanted Dust", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT057", "materialName": "Glow Moss", "quantity": 1},
  {"inputId": "LT065", "inputName": "Arcane Resin", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT048", "materialName": "Resin Clump", "quantity": 1},
  {"inputId": "LT066", "inputName": "Void Crystal", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1},
  {"inputId": "LT067", "inputName": "Aether Bloom", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT059", "materialName": "Sun Blossom", "quantity": 1},
  {"inputId": "LT068", "inputName": "Spirit Essence", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT064", "materialName": "Enchanted Dust", "quantity": 1},
  {"inputId": "LT069", "inputName": "Runic Ink", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT057", "materialName": "Glow Moss", "quantity": 1},
  {"inputId": "LT070", "inputName": "Blessed Silver", "inputKind": "loot", "inputCategory": "Crafting Material", "materialId": "LT035", "materialName": "Silver Ore", "quantity": 1},
  {"inputId": "LT071", "inputName": "Goblin Ear", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT047", "materialName": "Flexible Reed", "quantity": 1},
  {"inputId": "LT072", "inputName": "Goblin Tooth", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT047", "materialName": "Flexible Reed", "quantity": 1},
  {"inputId": "LT073", "inputName": "Goblin Banner Scrap", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1},
  {"inputId": "LT074", "inputName": "Goblin Iron Token", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT031", "materialName": "Iron Ore", "quantity": 1},
  {"inputId": "LT075", "inputName": "Raider War Paint", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT034", "materialName": "Coal", "quantity": 1},
  {"inputId": "LT076", "inputName": "Scout Tracking Map", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1},
  {"inputId": "LT077", "inputName": "Archer Bowstring", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT047", "materialName": "Flexible Reed", "quantity": 1},
  {"inputId": "LT078", "inputName": "Captain Crest", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT038", "materialName": "Refined Iron", "quantity": 1},
  {"inputId": "LT079", "inputName": "Wolf Pelt", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT049", "materialName": "Leather Hide", "quantity": 1},
  {"inputId": "LT080", "inputName": "Wolf Fang", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT033", "materialName": "Tin Ore", "quantity": 1},
  {"inputId": "LT081", "inputName": "Bear Claw", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT049", "materialName": "Leather Hide", "quantity": 1},
  {"inputId": "LT082", "inputName": "Thick Beast Hide", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT049", "materialName": "Leather Hide", "quantity": 1},
  {"inputId": "LT083", "inputName": "Spider Silk Gland", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT048", "materialName": "Resin Clump", "quantity": 1},
  {"inputId": "LT084", "inputName": "Venom Sac", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT060", "materialName": "Nightshade", "quantity": 1},
  {"inputId": "LT085", "inputName": "Beast Heart", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT058", "materialName": "Bloodflower", "quantity": 1},
  {"inputId": "LT086", "inputName": "Warg Hide", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT050", "materialName": "Thick Hide", "quantity": 1},
  {"inputId": "LT087", "inputName": "Warg Fang", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT038", "materialName": "Refined Iron", "quantity": 1},
  {"inputId": "LT088", "inputName": "Cave Bear Paw", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT050", "materialName": "Thick Hide", "quantity": 1},
  {"inputId": "LT089", "inputName": "Owlbear Feather", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT053", "materialName": "Wool Cloth", "quantity": 1},
  {"inputId": "LT090", "inputName": "Owlbear Talon", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT049", "materialName": "Leather Hide", "quantity": 1},
  {"inputId": "LT091", "inputName": "Spider Matriarch Fang", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT054", "materialName": "Spider Silk", "quantity": 1},
  {"inputId": "LT092", "inputName": "Goblin Shaman Fetish", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT063", "materialName": "Runestone Fragment", "quantity": 1},
  {"inputId": "LT093", "inputName": "War Chief's Signet", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1},
  {"inputId": "LT094", "inputName": "Chieftain's Crown Fragment", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT036", "materialName": "Gold Ore", "quantity": 1},
  {"inputId": "LT095", "inputName": "Corrupted Totem Core", "inputKind": "loot", "inputCategory": "Monster Part", "materialId": "LT064", "materialName": "Enchanted Dust", "quantity": 1},
  {"inputId": "LT096", "inputName": "Copper Ingot", "inputKind": "loot", "inputCategory": "Trade Good", "materialId": "LT032", "materialName": "Copper Ore", "quantity": 1},
  {"inputId": "LT097", "inputName": "Silver Ingot", "inputKind": "loot", "inputCategory": "Trade Good", "materialId": "LT035", "materialName": "Silver Ore", "quantity": 1},
  {"inputId": "LT098", "inputName": "Gold Ingot", "inputKind": "loot", "inputCategory": "Trade Good", "materialId": "LT036", "materialName": "Gold Ore", "quantity": 1},
  {"inputId": "LT099", "inputName": "Ancient Coin", "inputKind": "loot", "inputCategory": "Trade Good", "materialId": "LT032", "materialName": "Copper Ore", "quantity": 1},
  {"inputId": "LT100", "inputName": "Dwarven Steel Bar", "inputKind": "loot", "inputCategory": "Trade Good", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1},
  {"inputId": "LT101", "inputName": "Rough Emerald", "inputKind": "loot", "inputCategory": "Trade Good", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1},
  {"inputId": "LT102", "inputName": "Polished Sapphire", "inputKind": "loot", "inputCategory": "Trade Good", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1},
  {"inputId": "LT103", "inputName": "Ruby Gemstone", "inputKind": "loot", "inputCategory": "Trade Good", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1},
  {"inputId": "LT104", "inputName": "Black Pearl", "inputKind": "loot", "inputCategory": "Trade Good", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1},
  {"inputId": "LT105", "inputName": "Moonstone", "inputKind": "loot", "inputCategory": "Trade Good", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1},
  {"inputId": "LT106", "inputName": "Fine Silk", "inputKind": "loot", "inputCategory": "Trade Good", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1},
  {"inputId": "LT107", "inputName": "Exotic Spices", "inputKind": "loot", "inputCategory": "Trade Good", "materialId": "LT055", "materialName": "Moonleaf", "quantity": 1},
  {"inputId": "LT108", "inputName": "Rare Wine", "inputKind": "loot", "inputCategory": "Trade Good", "materialId": "LT048", "materialName": "Resin Clump", "quantity": 1},
  {"inputId": "LT109", "inputName": "Ivory Carving", "inputKind": "loot", "inputCategory": "Trade Good", "materialId": "LT049", "materialName": "Leather Hide", "quantity": 1},
  {"inputId": "LT110", "inputName": "Artisan Tools", "inputKind": "loot", "inputCategory": "Trade Good", "materialId": "LT038", "materialName": "Refined Iron", "quantity": 1},
  {"inputId": "LT111", "inputName": "Dragon Incense", "inputKind": "loot", "inputCategory": "Trade Good", "materialId": "LT048", "materialName": "Resin Clump", "quantity": 1},
  {"inputId": "LT112", "inputName": "Ancient Map Fragment", "inputKind": "loot", "inputCategory": "Trade Good", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1},
  {"inputId": "LT113", "inputName": "Royal Seal", "inputKind": "loot", "inputCategory": "Trade Good", "materialId": "LT036", "materialName": "Gold Ore", "quantity": 1},
  {"inputId": "LT114", "inputName": "Merchant Ledger", "inputKind": "loot", "inputCategory": "Trade Good", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1},
  {"inputId": "LT115", "inputName": "Sealed Trade Contract", "inputKind": "loot", "inputCategory": "Trade Good", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1},
  {"inputId": "LT116", "inputName": "Stonebrook Gate Key", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT031", "materialName": "Iron Ore", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT117", "inputName": "Goblin Lookout Key", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT038", "materialName": "Refined Iron", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT118", "inputName": "Watchtower Vault Key", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT119", "inputName": "Merchant Strongbox Key", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT038", "materialName": "Refined Iron", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT120", "inputName": "Ancient Rune Seal", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT063", "materialName": "Runestone Fragment", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT121", "inputName": "Scout's Journal", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT122", "inputName": "Captain's Orders", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT123", "inputName": "Caravan Manifest", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT124", "inputName": "Royal Proclamation", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT125", "inputName": "Explorer's Field Notes", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT126", "inputName": "Beacon Crystal", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT127", "inputName": "Ancient Totem", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT041", "materialName": "Oak Timber", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT128", "inputName": "Corrupted Idol", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT064", "materialName": "Enchanted Dust", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT129", "inputName": "Moon Shrine Relic", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT063", "materialName": "Runestone Fragment", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT130", "inputName": "World Fragment", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT131", "inputName": "Bandit Ledger", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT132", "inputName": "Noble Signet Ring", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT035", "materialName": "Silver Ore", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT133", "inputName": "Lost Family Heirloom", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT032", "materialName": "Copper Ore", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT134", "inputName": "Ancient Banner", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT053", "materialName": "Wool Cloth", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT135", "inputName": "Hero's Writ", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT136", "inputName": "Explorer's Compass", "inputKind": "loot", "inputCategory": "Relic", "materialId": "LT032", "materialName": "Copper Ore", "quantity": 1},
  {"inputId": "LT137", "inputName": "Lantern of the First Watch", "inputKind": "loot", "inputCategory": "Relic", "materialId": "LT038", "materialName": "Refined Iron", "quantity": 1},
  {"inputId": "LT138", "inputName": "Cartographer's Journal", "inputKind": "loot", "inputCategory": "Relic", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1},
  {"inputId": "LT139", "inputName": "Crown of the Forgotten King", "inputKind": "loot", "inputCategory": "Relic", "materialId": "LT036", "materialName": "Gold Ore", "quantity": 1},
  {"inputId": "LT140", "inputName": "Ring of the Pathfinder", "inputKind": "loot", "inputCategory": "Relic", "materialId": "LT035", "materialName": "Silver Ore", "quantity": 1},
  {"inputId": "LT141", "inputName": "Chalice of Renewal", "inputKind": "loot", "inputCategory": "Relic", "materialId": "LT070", "materialName": "Blessed Silver", "quantity": 1},
  {"inputId": "LT142", "inputName": "Banner of Unity", "inputKind": "loot", "inputCategory": "Relic", "materialId": "LT053", "materialName": "Wool Cloth", "quantity": 1},
  {"inputId": "LT143", "inputName": "Priest's Reliquary", "inputKind": "loot", "inputCategory": "Relic", "materialId": "LT035", "materialName": "Silver Ore", "quantity": 1},
  {"inputId": "LT144", "inputName": "Saint's Icon", "inputKind": "loot", "inputCategory": "Relic", "materialId": "LT063", "materialName": "Runestone Fragment", "quantity": 1},
  {"inputId": "LT145", "inputName": "Tome of Forgotten Lore", "inputKind": "loot", "inputCategory": "Relic", "materialId": "LT069", "materialName": "Runic Ink", "quantity": 1},
  {"inputId": "LT146", "inputName": "Heart of the Mountain", "inputKind": "loot", "inputCategory": "Relic", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1},
  {"inputId": "LT147", "inputName": "Dragonfire Ember", "inputKind": "loot", "inputCategory": "Relic", "materialId": "LT040", "materialName": "Obsidian Chunk", "quantity": 1},
  {"inputId": "LT148", "inputName": "Worldroot Seed", "inputKind": "loot", "inputCategory": "Relic", "materialId": "LT045", "materialName": "Ancient Bark", "quantity": 1},
  {"inputId": "LT149", "inputName": "Shard of the Ascendant", "inputKind": "loot", "inputCategory": "Relic", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1},
  {"inputId": "LT150", "inputName": "Orb of Ages", "inputKind": "loot", "inputCategory": "Relic", "materialId": "LT062", "materialName": "Mana Crystal", "quantity": 1},
  {"inputId": "LT151", "inputName": "Crown of the First King", "inputKind": "loot", "inputCategory": "Legendary Treasure", "materialId": "LT036", "materialName": "Gold Ore", "quantity": 1},
  {"inputId": "LT152", "inputName": "Heart of the World Tree", "inputKind": "loot", "inputCategory": "Legendary Treasure", "materialId": "LT045", "materialName": "Ancient Bark", "quantity": 1},
  {"inputId": "LT153", "inputName": "Dragonlord's Hoard", "inputKind": "loot", "inputCategory": "Legendary Treasure", "materialId": "LT036", "materialName": "Gold Ore", "quantity": 1},
  {"inputId": "LT154", "inputName": "Blade of the Ascendant", "inputKind": "loot", "inputCategory": "Legendary Treasure", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1},
  {"inputId": "LT155", "inputName": "Eternal Forge Ember", "inputKind": "loot", "inputCategory": "Legendary Treasure", "materialId": "LT040", "materialName": "Obsidian Chunk", "quantity": 1, "notes": "Actual owned copy only when no active story, fixed, sealed or controller use protects it."},
  {"inputId": "LT156", "inputName": "Orb of the Celestial Gate", "inputKind": "loot", "inputCategory": "Legendary Treasure", "materialId": "LT062", "materialName": "Mana Crystal", "quantity": 1, "notes": "Actual owned copy only when no active story, fixed, sealed or controller use protects it."},
  {"inputId": "LT157", "inputName": "Phoenix Heart", "inputKind": "loot", "inputCategory": "Legendary Treasure", "materialId": "LT067", "materialName": "Aether Bloom", "quantity": 1},
  {"inputId": "LT158", "inputName": "Codex of Eternity", "inputKind": "loot", "inputCategory": "Legendary Treasure", "materialId": "LT069", "materialName": "Runic Ink", "quantity": 1},
  {"inputId": "LT159", "inputName": "Crystal of Creation", "inputKind": "loot", "inputCategory": "Legendary Treasure", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1, "notes": "Actual owned copy only when no active story, fixed, sealed or controller use protects it."},
  {"inputId": "LT160", "inputName": "Ascendant Keystone", "inputKind": "loot", "inputCategory": "Legendary Treasure", "materialId": "LT063", "materialName": "Runestone Fragment", "quantity": 1, "notes": "Actual owned copy only when no active story, fixed, sealed or controller use protects it."},
  {"inputId": "LT161", "inputName": "Black Wax Seal", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT048", "materialName": "Resin Clump", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT162", "inputName": "Witness Testimony", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT163", "inputName": "Quiet Crown Ledger", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT164", "inputName": "Royal Seal of the First King", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT036", "materialName": "Gold Ore", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT165", "inputName": "Veiled Crown Fragment", "inputKind": "loot", "inputCategory": "Relic", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1},
  {"inputId": "LT166", "inputName": "Warden's Signet", "inputKind": "loot", "inputCategory": "Relic", "materialId": "LT035", "materialName": "Silver Ore", "quantity": 1},
  {"inputId": "LT167", "inputName": "Deepdelver Survey Map", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT168", "inputName": "Ember Relay Core", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT040", "materialName": "Obsidian Chunk", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT169", "inputName": "Clan Key of Emberdeep", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT170", "inputName": "Heartstone Regulator", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT171", "inputName": "Worldforge Master Key", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT172", "inputName": "Heartwarden Sigil", "inputKind": "loot", "inputCategory": "Relic", "materialId": "LT063", "materialName": "Runestone Fragment", "quantity": 1},
  {"inputId": "LT173", "inputName": "Bloomward Tonic Formula", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT174", "inputName": "Blightheart Sample", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT058", "materialName": "Bloodflower", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT175", "inputName": "Thornsigil", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT045", "materialName": "Ancient Bark", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT176", "inputName": "Heartseed Ward", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT068", "materialName": "Spirit Essence", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT177", "inputName": "Heartseed Core", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT067", "materialName": "Aether Bloom", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT178", "inputName": "Verdant Warden Sigil", "inputKind": "loot", "inputCategory": "Relic", "materialId": "LT063", "materialName": "Runestone Fragment", "quantity": 1},
  {"inputId": "LT179", "inputName": "Tideglass Chart", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT052", "materialName": "Linen Cloth", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT180", "inputName": "Bellbreaker Key", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT181", "inputName": "Ghost Fleet Pennant", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT053", "materialName": "Wool Cloth", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT182", "inputName": "Beacon Lens", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT183", "inputName": "Leviathan Chain Sigil", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT184", "inputName": "Stormwarden Sigil", "inputKind": "loot", "inputCategory": "Relic", "materialId": "LT063", "materialName": "Runestone Fragment", "quantity": 1},
  {"inputId": "LT185", "inputName": "Sunscar Wayglass", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT186", "inputName": "Crownshard of Dawn", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT187", "inputName": "Oasis Covenant Seal", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT036", "materialName": "Gold Ore", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT188", "inputName": "First Dawn Prism", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT189", "inputName": "Black Sun Key", "inputKind": "loot", "inputCategory": "Quest Item", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Actual owned Quest copy only after all active story, fixed and sealed protection has been released."},
  {"inputId": "LT190", "inputName": "Dawnbearer Sigil", "inputKind": "loot", "inputCategory": "Relic", "materialId": "LT063", "materialName": "Runestone Fragment", "quantity": 1},
  {"inputId": "XR001", "inputName": "Worldbreaker", "inputKind": "masterworks", "inputCategory": "Weapon / two-handed sword", "materialId": "LT040", "materialName": "Obsidian Chunk", "quantity": 1, "notes": "Actual unequipped crafted copy only; honor active story, fixed and sealed protection."},
  {"inputId": "XR002", "inputName": "Armor of the Eternal Guardian", "inputKind": "masterworks", "inputCategory": "Armor", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Actual unequipped crafted copy only; honor active story, fixed and sealed protection."},
  {"inputId": "XR003", "inputName": "Aegis of the Last Kingdom", "inputKind": "masterworks", "inputCategory": "Shield / one-handed", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Actual unequipped crafted copy only; honor active story, fixed and sealed protection."},
  {"inputId": "XR004", "inputName": "Phoenix Elixir", "inputKind": "masterworks", "inputCategory": "Consumable", "materialId": "LT059", "materialName": "Sun Blossom", "quantity": 1, "notes": "Actual crafted copy only; consumed or actively armed effects are not additional copies."},
  {"inputId": "XR005", "inputName": "Titan's Blood", "inputKind": "masterworks", "inputCategory": "Consumable", "materialId": "LT058", "materialName": "Bloodflower", "quantity": 1, "notes": "Actual crafted copy only; consumed or actively armed effects are not additional copies."},
  {"inputId": "XR006", "inputName": "Elixir of Ascension", "inputKind": "masterworks", "inputCategory": "Consumable", "materialId": "LT059", "materialName": "Sun Blossom", "quantity": 1, "notes": "Actual crafted copy only; consumed or actively armed effects are not additional copies."},
  {"inputId": "XR007", "inputName": "Hourglass of Eternity", "inputKind": "masterworks", "inputCategory": "Accessory", "materialId": "LT069", "materialName": "Runic Ink", "quantity": 1, "notes": "Actual unequipped crafted copy only; honor active story, fixed and sealed protection."},
  {"inputId": "XR008", "inputName": "Ring of the Spellweaver", "inputKind": "masterworks", "inputCategory": "Accessory", "materialId": "LT069", "materialName": "Runic Ink", "quantity": 1, "notes": "Actual unequipped crafted copy only; honor active story, fixed and sealed protection."},
  {"inputId": "XR009", "inputName": "Crown of Divine Dominion", "inputKind": "masterworks", "inputCategory": "Accessory", "materialId": "LT070", "materialName": "Blessed Silver", "quantity": 1, "notes": "Actual unequipped crafted copy only; honor active story, fixed and sealed protection."},
  {"inputId": "XR010", "inputName": "Clockwork Dragon", "inputKind": "masterworks", "inputCategory": "Accessory / construct controller", "materialId": "LT043", "materialName": "Hardwood Plank", "quantity": 1, "notes": "Actual crafted copy only after active controller use has been released."},
  {"inputId": "XR011", "inputName": "Arcane Siege Engine", "inputKind": "masterworks", "inputCategory": "Accessory / deployable controller", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1, "notes": "Actual crafted copy only after active controller use has been released."},
  {"inputId": "XR012", "inputName": "Worldgate Generator", "inputKind": "masterworks", "inputCategory": "Accessory / deployable controller", "materialId": "LT063", "materialName": "Runestone Fragment", "quantity": 1, "notes": "Actual crafted copy only after active controller use has been released."},
  {"inputId": "XR013", "inputName": "Vampiric Rune", "inputKind": "masterworks", "inputCategory": "Enhancement / weapon", "materialId": "LT063", "materialName": "Runestone Fragment", "quantity": 1, "notes": "Actual enhancement copy only. If mounted, salvage that attachment without removing the base equipment."},
  {"inputId": "XR014", "inputName": "Spell Echo Crystal", "inputKind": "masterworks", "inputCategory": "Enhancement / accessory or staff", "materialId": "LT069", "materialName": "Runic Ink", "quantity": 1, "notes": "Actual enhancement copy only. If mounted, salvage that attachment without removing the base equipment."},
  {"inputId": "XR015", "inputName": "Soulstone", "inputKind": "masterworks", "inputCategory": "Enhancement / armor or accessory", "materialId": "LT068", "materialName": "Spirit Essence", "quantity": 1, "notes": "Actual enhancement copy only. If mounted, salvage that attachment without removing the base equipment."},
  {"inputId": "XR016", "inputName": "Executioner's Edge", "inputKind": "masterworks", "inputCategory": "Enhancement / weapon", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Actual enhancement copy only. If mounted, salvage that attachment without removing the base equipment."},
  {"inputId": "XR017", "inputName": "Eternal Steel", "inputKind": "masterworks", "inputCategory": "Enhancement / armor or shield", "materialId": "LT039", "materialName": "Steel Ingot", "quantity": 1, "notes": "Actual enhancement copy only. If mounted, salvage that attachment without removing the base equipment."},
  {"inputId": "XR018", "inputName": "Chrono Core", "inputKind": "masterworks", "inputCategory": "Enhancement / accessory", "materialId": "LT062", "materialName": "Mana Crystal", "quantity": 1, "notes": "Actual enhancement copy only. If mounted, salvage that attachment without removing the base equipment."},
  {"inputId": "XR019", "inputName": "Dragonfire Core", "inputKind": "masterworks", "inputCategory": "Enhancement / weapon", "materialId": "LT061", "materialName": "Crystal Shard", "quantity": 1, "notes": "Actual enhancement copy only. If mounted, salvage that attachment without removing the base equipment."},
];
 const catalog={sourceSha256,salvageSourceSha256,recipes,salvage};
 if(typeof module==='object'&&module.exports)module.exports=catalog;
 else root.ascMasterworksCatalog1061=catalog;
})(globalThis);
