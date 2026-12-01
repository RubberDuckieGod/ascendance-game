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
 // System 039 DT09 names each eligible ordinary Equipment card and its exact yield.
 const salvage=[
  {inputId: 'EQ001', materialId: 'LT031', quantity: 1},
  {inputId: 'EQ002', materialId: 'LT031', quantity: 1},
  {inputId: 'EQ003', materialId: 'LT031', quantity: 1},
  {inputId: 'EQ004', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ005', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ006', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ007', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ008', materialId: 'LT037', quantity: 1},
  {inputId: 'EQ009', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ010', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ011', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ013', materialId: 'LT041', quantity: 1},
  {inputId: 'EQ014', materialId: 'LT031', quantity: 1},
  {inputId: 'EQ015', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ016', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ017', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ018', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ019', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ021', materialId: 'LT031', quantity: 1},
  {inputId: 'EQ022', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ023', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ024', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ025', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ026', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ029', materialId: 'LT031', quantity: 1},
  {inputId: 'EQ030', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ031', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ032', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ033', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ034', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ037', materialId: 'LT031', quantity: 1},
  {inputId: 'EQ038', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ039', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ040', materialId: 'LT064', quantity: 1},
  {inputId: 'EQ041', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ042', materialId: 'LT066', quantity: 1},
  {inputId: 'EQ045', materialId: 'LT042', quantity: 1},
  {inputId: 'EQ046', materialId: 'LT041', quantity: 1},
  {inputId: 'EQ047', materialId: 'LT044', quantity: 1},
  {inputId: 'EQ048', materialId: 'LT043', quantity: 1},
  {inputId: 'EQ049', materialId: 'LT062', quantity: 1},
  {inputId: 'EQ050', materialId: 'LT044', quantity: 1},
  {inputId: 'EQ053', materialId: 'LT038', quantity: 1},
  {inputId: 'EQ054', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ055', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ056', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ057', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ058', materialId: 'LT062', quantity: 1},
  {inputId: 'EQ061', materialId: 'LT041', quantity: 1},
  {inputId: 'EQ062', materialId: 'LT043', quantity: 1},
  {inputId: 'EQ063', materialId: 'LT043', quantity: 1},
  {inputId: 'EQ064', materialId: 'LT043', quantity: 1},
  {inputId: 'EQ065', materialId: 'LT043', quantity: 1},
  {inputId: 'EQ066', materialId: 'LT045', quantity: 1},
  {inputId: 'EQ069', materialId: 'LT047', quantity: 1},
  {inputId: 'EQ070', materialId: 'LT047', quantity: 1},
  {inputId: 'EQ071', materialId: 'LT061', quantity: 1},
  {inputId: 'EQ072', materialId: 'LT060', quantity: 1},
  {inputId: 'EQ073', materialId: 'LT066', quantity: 1},
  {inputId: 'EQ074', materialId: 'LT067', quantity: 1},
  {inputId: 'EQ077', materialId: 'LT041', quantity: 1},
  {inputId: 'EQ078', materialId: 'LT031', quantity: 1},
  {inputId: 'EQ079', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ080', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ081', materialId: 'LT052', quantity: 1},
  {inputId: 'EQ082', materialId: 'LT049', quantity: 1},
  {inputId: 'EQ083', materialId: 'LT051', quantity: 1},
  {inputId: 'EQ084', materialId: 'LT051', quantity: 1},
  {inputId: 'EQ085', materialId: 'LT068', quantity: 1},
  {inputId: 'EQ086', materialId: 'LT031', quantity: 1},
  {inputId: 'EQ087', materialId: 'LT038', quantity: 1},
  {inputId: 'EQ088', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ089', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ090', materialId: 'LT062', quantity: 1},
  {inputId: 'EQ091', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ092', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ093', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ095', materialId: 'LT052', quantity: 1},
  {inputId: 'EQ096', materialId: 'LT069', quantity: 1},
  {inputId: 'EQ097', materialId: 'LT055', quantity: 1},
  {inputId: 'EQ098', materialId: 'LT047', quantity: 1},
  {inputId: 'EQ099', materialId: 'LT055', quantity: 1},
  {inputId: 'EQ100', materialId: 'LT032', quantity: 1},
  {inputId: 'EQ101', materialId: 'LT049', quantity: 1},
  {inputId: 'EQ102', materialId: 'LT064', quantity: 1},
  {inputId: 'EQ103', materialId: 'LT057', quantity: 1},
  {inputId: 'EQ104', materialId: 'LT051', quantity: 1},
  {inputId: 'EQ105', materialId: 'LT070', quantity: 1},
  {inputId: 'EQ106', materialId: 'LT061', quantity: 1},
  {inputId: 'EQ107', materialId: 'LT051', quantity: 1},
  {inputId: 'EQ108', materialId: 'LT054', quantity: 1},
  {inputId: 'EQ111', materialId: 'LT031', quantity: 1},
  {inputId: 'EQ112', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ113', materialId: 'LT044', quantity: 1},
  {inputId: 'EQ114', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ115', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ116', materialId: 'LT043', quantity: 1},
  {inputId: 'EQ117', materialId: 'LT039', quantity: 1},
  {inputId: 'EQ118', materialId: 'LT040', quantity: 1},
  {inputId: 'EQ121', materialId: 'LT041', quantity: 1},
  {inputId: 'EQ122', materialId: 'LT041', quantity: 1},
  {inputId: 'EQ123', materialId: 'LT041', quantity: 1},
  {inputId: 'EQ124', materialId: 'LT041', quantity: 1},
  {inputId: 'EQ125', materialId: 'LT041', quantity: 1},
  {inputId: 'EQ126', materialId: 'LT041', quantity: 1},
  {inputId: 'EQ127', materialId: 'LT041', quantity: 1},
  {inputId: 'EQ128', materialId: 'LT041', quantity: 1},
  {inputId: 'EQ129', materialId: 'LT031', quantity: 1},
  {inputId: 'EQ130', materialId: 'LT031', quantity: 1},
  {inputId: 'EQ131', materialId: 'LT031', quantity: 1},
  {inputId: 'EQ132', materialId: 'LT031', quantity: 1},
  {inputId: 'EQ133', materialId: 'LT031', quantity: 1},
  {inputId: 'EQ134', materialId: 'LT031', quantity: 1},
  {inputId: 'EQ135', materialId: 'LT052', quantity: 1},
  {inputId: 'EQ136', materialId: 'LT052', quantity: 1},
  {inputId: 'EQ137', materialId: 'LT049', quantity: 1},
  {inputId: 'EQ138', materialId: 'LT038', quantity: 1},
  {inputId: 'EQ139', materialId: 'LT041', quantity: 1},
  {inputId: 'EQ140', materialId: 'LT048', quantity: 1},
  {inputId: 'EQ141', materialId: 'LT041', quantity: 1},
  {inputId: 'EQ142', materialId: 'LT041', quantity: 1},
  {inputId: 'EQ143', materialId: 'LT041', quantity: 1},
  {inputId: 'EQ144', materialId: 'LT038', quantity: 1},
]; const catalog={sourceSha256,recipes,salvage};
 if(typeof module==='object'&&module.exports)module.exports=catalog;
 else root.ascMasterworksCatalog1061=catalog;
})(globalThis);
