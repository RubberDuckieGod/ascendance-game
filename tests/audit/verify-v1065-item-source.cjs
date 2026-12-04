'use strict';
// Source comparison only. Never writes the active audit reference or evidence.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'audit/workbook-v10.65-item-source-delta.json'), 'utf8'));
const bytes = fs.readFileSync(path.join(root, manifest.baseline.reference));
const blob = crypto.createHash('sha1').update(Buffer.from('blob ' + bytes.length + '\0')).update(bytes).digest('hex');
assert.equal(blob, manifest.baseline.blob, 'legacy reference changed: recompare against the supplied workbook');
const old = JSON.parse(bytes);
const norm = v => String(v ?? '').normalize('NFC').replace(/\r\n?/g, '\n').trim();
function verify(source, delta) {
  assert.deepEqual(source.userOverrides, delta.retainedUserOverrides, 'user overrides must remain explicit');
  const names = ['Hero Deck Cards', 'Equipment', 'Loot Deck'];
  assert.deepEqual(Object.keys(delta.expected), names);
  assert.deepEqual(Object.keys(delta.columns), names);
  const sheets = Object.fromEntries(names.map(name => [name, structuredClone(source.sheets[name])]));
  const touched = new Set(), fields = new Set();
  for (const change of delta.changes) {
    const row = sheets.Equipment.find(r => r['Card ID'] === change.id);
    assert.ok(row, 'unknown Equipment ID');
    assert.ok(['Ability 1', 'Ability 2', 'Design Notes'].includes(change.field), 'unexpected changed field');
    const key = change.id + ':' + change.field;
    assert.ok(!fields.has(key), 'duplicate change');
    fields.add(key);
    assert.deepEqual(row[change.field], change.before, 'stale old text for ' + key);
    assert.notEqual(change.before, change.after, 'no-op delta');
    row[change.field] = change.after;
    touched.add(change.id);
  }
  assert.deepEqual([...touched].sort(), ['EQ002','EQ040','EQ043','EQ044','EQ068','EQ071']);
  const counts = {'Hero Deck Cards':323, Equipment:144, 'Loot Deck':190};
  for (const name of names) {
    const rows = sheets[name];
    assert.equal(rows.length, counts[name]);
    assert.equal(rows.length, delta.expected[name].count);
    const ids = rows.map(r => r['Card ID']);
    assert.equal(new Set(ids).size, ids.length, 'duplicate item ID');
    assert.deepEqual(Object.keys(rows[0]), delta.columns[name], 'unexpected columns');
    for (const row of rows) assert.deepEqual(Object.keys(row), delta.columns[name], 'unexpected row schema');
    rows.sort((a,b) => norm(a['Card ID']) < norm(b['Card ID']) ? -1 : norm(a['Card ID']) > norm(b['Card ID']) ? 1 : 0);
    const projection = rows.map(row => delta.columns[name].map(field => norm(row[field])));
    const sha = crypto.createHash('sha256').update(JSON.stringify(projection), 'utf8').digest('hex');
    assert.equal(sha, delta.expected[name].sha256, name + ' differs from independently extracted workbook projection');
  }
  return sheets;
}
verify(old, manifest);
for (const mutate of [
  d => { d.changes.pop(); },
  d => { d.changes[0].before = 'stale'; },
  d => { d.changes[0].after = 'incorrect'; },
  d => { d.changes.push(d.changes[0]); },
  d => { d.retainedUserOverrides.Bleeding = 'silently replaced'; }
]) {
  const invalid = structuredClone(manifest);
  mutate(invalid);
  assert.throws(() => verify(old, invalid));
}
console.log('Source-only comparison: 657 normalized item rows; six changed Equipment IDs; five rejection checks passed. No gameplay effect certified.');

// Additional source-only comparison: preserve printed workbook rows independently
// of governing Bible corrections and existing explicit overrides. In particular,
// workbook SE011 and SE102 still contain older concealment rules; Bible pp. 30–31
// explicitly governs their current behavior. SE003 conflicts with the old user
// override; keep that conflict visible and do not change active rules here.
// Row indices refer exclusively to the pinned legacy blob, not arbitrary input.
const statusDelta = [
  [
    3,
    [
      "SE004",
      "Stunned",
      "Harmful",
      "Control",
      "You cannot perform Actions or Reactions. If applied during your activation, immediately end that activation. At your next scheduled activation, resolve mandatory start/end effects but skip the normal card draw, Action gain, movement, Attacks and activated abilities. That skipped activation still reaches its end for duration tracking.",
      "Until the end of your next scheduled activation after application, unless the source explicitly gives another duration.",
      "Remove at the end of that next scheduled activation, even though its active steps were skipped, or when an effect removes Stunned.",
      "No",
      "Control; Condition",
      "Playtest"
    ]
  ],
  [
    102,
    [
      "SE103",
      "Invisible",
      "Beneficial",
      "Targeting",
      "Enemy Behavior Profiles ignore you when choosing a target unless you are their only legal target or an effect explicitly allows them to target Invisible units. Invisible is distinct from Hidden and Stealth.",
      "Until immediately after you perform an Attack, its source expires, or another effect removes it.",
      "Remove immediately after you perform an Attack unless the granting effect explicitly says otherwise.",
      "No",
      "Stealth; Targeting",
      "Playtest v10.55"
    ]
  ]
];
const keywordDelta = [
  [
    3,
    [
      "General Rule",
      "Duration",
      "An immediate effect resolves once. A Status with no duration printed by its source uses the Duration and Removal rules in Status Effects. A continuous non-Status effect lasts only for its printed duration or while its source applies.",
      "Playtest"
    ]
  ],
  [
    8,
    [
      "Core Action",
      "Reaction",
      "A Reaction requires its stated trigger and normally costs 1 Action from the Hero's normal Action pool, plus any additional printed costs, unless explicitly free or given a different cost. Retained Actions may pay for valid Reactions through End Phase resolution. There is no separate Reaction resource or universal one-Reaction-per-Round limit; printed limits and the same-named-Reaction restriction for one triggering event still apply.",
      "Playtest v10.56"
    ]
  ],
  [
    14,
    [
      "Condition",
      "Bleeding",
      "SE003 Bleeding — suffer 1 damage each time you perform an Attack. It remains until removed by Rest, an appropriate cure or another effect.",
      "Playtest"
    ]
  ],
  [
    15,
    [
      "Condition",
      "Burning",
      "SE002 Burning — suffer 1 damage at the end of your activation. It remains until an appropriate extinguishing or removal effect ends it; it does not stack.",
      "Playtest"
    ]
  ],
  [
    16,
    [
      "Condition",
      "Poisoned",
      "SE001 Poisoned — suffer 1 damage at the start of your activation. It remains until an Antidote, Purifying Herbs or another effect removes it; it does not stack and does not itself prohibit Health recovery.",
      "Playtest"
    ]
  ],
  [
    18,
    [
      "Condition",
      "Stunned",
      "SE004 Stunned — you cannot perform Actions or Reactions. If applied during your activation, end it immediately. Your next scheduled activation resolves required start/end effects but skips normal draw, Action gain, movement, Attacks and activated abilities; remove Stunned at its end. An explicitly printed source duration overrides the default duration.",
      "Playtest"
    ]
  ],
  [
    23,
    [
      "Hero Mechanic",
      "Faith (Cleric)",
      "Faith is thematic terminology, not a tracked resource. Sister Elara uses the normal Action and Hero-card systems, with Consecrated, Inspired and other effects exactly as printed on her current cards.",
      "Needs Reconciliation"
    ]
  ],
  [
    42,
    [
      "Combat",
      "Basic Attack",
      "A Hero Basic Attack automatically hits: Hero Attack + equipped Weapon Bonus + applicable modifiers, then subtract target Armor using System 004. Do not roll 1d6 for a Hero Attack. An Enemy Basic Attack uses its printed Attack Dice and normal Enemy combat rules.",
      "Draft"
    ]
  ],
  [
    46,
    [
      "Core Action",
      "Explore",
      "Standard Action costing 1 Action: from the current revealed Location choose an unused Open Connection, find and legally place a Location from the Quest Location Stack or an eligible unlocked Gated Location, and resolve Reveal effects. The Hero remains at the origin. Cannot normally Explore while Engaged. Use directional origin compatibility and temporary skipped-tile rules; if no legal placement exists through that edge, spend no Action. Explore does not draw a Search card.",
      "Playtest v10.56"
    ]
  ],
  [
    47,
    [
      "Search",
      "Search Deck",
      "The deck of discoveries, opportunities, hazards, Encounters, NPCs, story effects and rewards used when a Search effect or another rule instructs a Search card draw. Apply the current Location eligibility, temporary skip, resolution, discard or Keep, and reshuffle rules. Explore instead uses the Quest Location Stack.",
      "Playtest v10.56"
    ]
  ],
  [
    48,
    [
      "Search",
      "Valid Search Card",
      "A Search card is valid when its exact printed eligibility matches an applicable Terrain, Trait, Keyword, Location Type, Point of Interest, Resource Node or other stated condition of the current Location. Any is valid at any searchable Location; Any Outdoor requires the Outdoor Trait. Temporarily set invalid cards aside, find and resolve a valid card, then return skipped cards and shuffle. Invalid cards do not resolve or become permanently discarded for failing eligibility.",
      "Playtest v10.56"
    ]
  ],
  [
    49,
    [
      "Exploration",
      "Free Explore",
      "An explicit free Explore or Explore without spending an Action places a Location through the normal Explore procedure at 0 Action cost. An instruction merely to Explore does not waive its normal 1-Action cost. All unwaived placement, gate, connection and Hero restrictions remain. This does not Move the Hero or perform a Search.",
      "Playtest v10.56"
    ]
  ],
  [
    63,
    [
      "Condition",
      "Exposed",
      "SE101 Exposed — the next Attack against the affected unit gains +1 Attack; remove Exposed after that Attack resolves, or when another effect removes it.",
      "Playtest"
    ]
  ],
  [
    65,
    [
      "Standard Action",
      "Rest",
      "Spend 2 Actions to recover 3 Health, up to maximum Health and subject to normal recovery modifiers. Cannot normally Rest while Engaged. Apply explicit Rest Status and card effects. An explicitly free Rest or Prepared waives the normal Action cost; other requirements remain. Separate Downtime and village recovery services use their own instructions. Rest does not remove a Wound Token; recovery uses its reduced maximum-Health cap.",
      "Playtest v10.57"
    ]
  ],
  [
    66,
    [
      "Quest Marker",
      "Wound Token",
      "Quest marker; maximum 1 per Hero. Reduce maximum Health by 1 after other current modifiers, minimum 1; clamp current Health only if above that cap. This is neither damage nor recovery and cannot Revive a Hero. Rest and ordinary healing do not remove it. Condition-only prevention and cleansing do not apply. Recovery uses the reduced maximum. Remove at the committed Quest result or other Quest end, or through explicit Wound Token removal. Restoring maximum Health alone grants no Health. WE003 applies once at the first affected Q010 setup; loading and otherwise permitted retries do not reapply the consumed penalty. See System Rules: Wound Token.",
      "Playtest v10.57"
    ]
  ],
  [
    67,
    [
      "Resource",
      "Lore",
      "Shared persistent party knowledge resource; cap 12; start 0; gain and spend with Lore cards under System 031. Never substitute for Evidence or Quest Items.",
      "Playtest v10.58"
    ]
  ],
  [
    68,
    [
      "Resource",
      "Evidence",
      "Shared Quest-bound clue/proof resource; clears at Quest end unless explicitly retained. No generic spend ability. Distinct from persistent Quest Items such as LT161.",
      "Playtest v10.58"
    ]
  ],
  [
    69,
    [
      "Resource",
      "Supply (Party)",
      "Shared persistent party provisions; cap 9; start 0. Setup use limited to 2 Supply total and the listed effects under System 033.",
      "Playtest v10.58"
    ]
  ],
  [
    70,
    [
      "Quest Objective",
      "Supply Token (Quest)",
      "Wagon cargo, crate supplies and objective Supply Tokens are Quest components, not Party Supply unless an effect expressly grants Party Supply.",
      "Playtest v10.58"
    ]
  ],
  [
    71,
    [
      "Quest Objective",
      "Trail / Lead marker",
      "An investigation marker on a Quest/Location; it counts as Evidence only if its printed Quest says so.",
      "Playtest v10.58"
    ]
  ],
  [
    72,
    [
      "Quest Objective",
      "Follower Token",
      "Noncombat unit/objective (Witness, Survivor, Prisoner, Crew, etc.) with movement, harm and removal governed by the creating Quest.",
      "Playtest v10.58"
    ]
  ],
  [
    73,
    [
      "Quest Objective",
      "Suspect Token",
      "Face-down investigation marker revealed to Cult or Innocent only at the Quest's reveal step. Use separate hidden token pairing if double-sided printing unavailable.",
      "Playtest v10.58"
    ]
  ],
  [
    74,
    [
      "Quest Objective",
      "Track Marker",
      "A counter on a named Quest Track (Suspicion, Murder, Collapse, etc.). Initialization and thresholds always follow the creating Quest or World Event.",
      "Playtest v10.58"
    ]
  ],
  [
    75,
    [
      "Resource",
      "Lore / Evidence choice",
      "A combined Lore/Evidence award grants one resource, never both: choose Evidence for a currently active Quest Evidence objective; otherwise Lore. Does not create a persistent Quest Item.",
      "Playtest v10.58"
    ]
  ]
];
function verifyAdditional(name, columns, beforeCount, afterCount, delta, expectedHash, keyWidth) {
  const rows = old.sheets[name].map(r => columns.map(c => norm(r[c])));
  assert.equal(rows.length, beforeCount);
  assert.deepEqual(Object.keys(old.sheets[name][0]), columns);
  const changed = new Set();
  for (const [index, value] of delta) {
    assert.ok(Number.isInteger(index) && index >= 0 && index <= rows.length);
    assert.ok(!changed.has(index), 'duplicate source row change');
    changed.add(index);
    assert.equal(value.length, columns.length);
    assert.notDeepEqual(rows[index], value, 'no-op source row change');
    rows[index] = value;
  }
  assert.equal(rows.length, afterCount);
  assert.equal(new Set(rows.map(r => JSON.stringify(r.slice(0,keyWidth)))).size, afterCount);
  assert.equal(crypto.createHash('sha256').update(JSON.stringify(rows),'utf8').digest('hex'), expectedHash);
}
const statusCols = ['Status ID','Name','Type','Category','Effect','Duration','Removal','Stacks','Keywords','Status'];
const keywordCols = ['Category','Keyword / Rule','Definition','Status'];
const runStatus = d => verifyAdditional('Status Effects',statusCols,102,103,d,'f46dda550b39bbe16839d909fce2f3076f6f1dc051b29dd485b2572fc9d52a30',1);
const runKeywords = d => verifyAdditional('Keywords',keywordCols,65,76,d,'aec69b2cb4accb9f4e16c7f6be372f8996bddcd34ad7ddfa5a2f3b03169cfb96',2);
for (const [run, delta] of [[runStatus,statusDelta],[runKeywords,keywordDelta]]) {
  run(delta);
  assert.throws(() => run(delta.slice(0,-1)));
  assert.throws(() => run([...delta,delta[0]]));
  const corrupted = structuredClone(delta);
  corrupted[0][1][2] = 'incorrect';
  assert.throws(() => run(corrupted));
}
console.log('Source-only: 103 Status and 76 Keyword rows reconstructed; 6 additional rejection checks passed. Bible precedence and effect certification remain separate.');


 // Independently extracted from the exact v10.65 OOXML workbook, SHA-256
 // fc78a805405d96240570093ddd0285df7962c9dfcd21fafef7f0ee675848e843.
 // Source-only checks; neither a runtime claim nor an audit gate migration.
const recipeCols = ['Recipe ID','Recipe Name','Profession','Tier','Required Materials','Required Tool','Craft Time','Gold Cost','Result ID','Result','Unlock Requirement','Flavor Text','Status'];
const searchCols = ['Card ID','Name','Category','Terrain','Rarity','Trigger','Effect','Follow-up','Flavor Text','Copies','Status'];
const searchDelta = [[79,["SD080","Lost Merchant","NPC","Road; Forest; Settlement","Uncommon","Explore","You may immediately buy 1 currently stocked Common non-Quest Loot or Common Equipment card for 10 Gold less than its normal modified price, minimum 0 Gold. Normal merchant access, stock, copy and stack restrictions apply. If no legal purchase is available, this offer expires.","Trade","The merchant insists this was supposed to be the safe road.","1","Playtest"]]];
assert.equal(old.sheets['Search Deck'][79]['Card ID'], 'SD080');
assert.equal(old.sheets['Search Deck'][79].Effect, 'You may buy one Common Item or Equipment for 10 Gold less than its normal cost, minimum 0.');
const runSearch = d => verifyAdditional('Search Deck',searchCols,100,100,d,'a3896b1a74290b4fe61ea8a20409fea54ec6d4507d0f57a68853a1821cc537c4',1);
verifyAdditional('Crafting Recipes',recipeCols,200,200,[],'0c2278576ccdc9e9c9c3e20ef6aaa61f5474297db74fe616b895280d632934ea',1);
runSearch(searchDelta);
assert.throws(() => runSearch([]));
assert.throws(() => runSearch([...searchDelta,searchDelta[0]]));
const badSearch = structuredClone(searchDelta);
badSearch[0][1][6] = 'Free purchase of any Equipment.';
assert.throws(() => runSearch(badSearch));
console.log('Source-only: 200 ordinary crafting recipes unchanged, 100 Search rows reconstructed, SD080 updated, three additional rejection checks passed. No runtime or evidence changes.');


// Independently extracted normalized workbook projections, v10.65 SHA-256
// fc78a805405d96240570093ddd0285df7962c9dfcd21fafef7f0ee675848e843.
// The source differences do not constitute implementation or browser proof.
const enemySourceCols = ["Card ID","Name","Enemy Type","Role","Behavior Profile","Difficulty","Traits","Keywords","Health","Attack","Attack Dice","Armor","Range","Movement","Abilities","Behavior","Flavor Text","Recommended Uses","Threat Rating","Status"];
const encounterSourceCols = ["Copies","Card ID","Name","Encounter Type","Terrain","Trigger","Severity 1-2","Severity 3-4","Severity 5–6","Severity 7+","Reward","Failure / Consequence","World Event Scaling","Flavor Text","Status"];
const enemySourceChanges = [
  [
    3,
    "E004",
    "Scout Ahead — If activation begins unengaged, gain Hidden until this Scout attacks or becomes Engaged. Swarm — gain +1 Attack for each other allied Goblin Enemy in this Location."
  ],
  [
    15,
    "E016",
    "Construct Barricade — Instead of attacking, place 1 Barricade Token in this Location, maximum 1 per Location. Allied Goblins here gain +2 Armor while it remains. A Hero must pay 1 additional Action before voluntarily entering this Location; Forced Movement pays no Action cost. A Hero here may spend 1 Action to remove the Barricade. Remove it when the encounter ends. Demolition Expert — gain +2 damage against Objectives, Structures and Destructible Terrain."
  ],
  [
    16,
    "E017",
    "Vile Hex — Instead of attacking, choose a Hero within Range; that Hero gains Weakened and Vulnerable until the end of their next activation. Dark Ritual — whenever a Hero currently affected by both Weakened and Vulnerable is Defeated, this Witch Doctor recovers 3 Health."
  ],
  [
    18,
    "E019",
    "Dark Ritual — At the start of the World Phase, choose one allied Goblin in this or a connected Location; it gains +2 Attack or +2 Armor until the end of that phase. The same named bonus cannot be applied to that Goblin twice in the phase. Curse of Weakness — Instead of a Basic Attack, choose a Hero within Range; that Hero gains Weakened and Vulnerable until the end of their next activation. Totem of the Tribe — once per encounter, place one Totem here with 5 Health and 0 Armor. It is a hostile destructible object that can be targeted by Attacks, cannot Move or Attack, and is removed at 0 Health or encounter end. While it remains, Goblins here gain +1 Attack and recover 1 Health at the start of the World Phase."
  ],
  [
    19,
    "E020",
    "Pack Hunter — While another allied Beast is in this or a connected Location, gain +1 Attack. Hamstring Bite — a Hero damaged by this Wolf's Attack must pay 1 additional Action for their next voluntary Move before the end of their next activation. This named movement penalty does not stack with itself and expires after that Move."
  ],
  [
    21,
    "E022",
    "Web Shot — Instead of a Basic Attack, choose a Hero in this or a connected Location. That Hero gains Rooted until the end of their next activation; during their turn they may spend 1 Action to remove this Web Shot's Rooted effect. Venomous Bite — a Hero damaged by this Spider's Attack gains Poisoned. Poisoned does not stack."
  ],
  [
    22,
    "E023",
    "Brood Call — once per encounter, spawn 2 Spiderling Enemy tokens in legally connected revealed Locations. Each is a Summoned Beast with Spider trait, 2 Health, 0 Armor, Attack 1, Attack Dice 1d6, Melee Range and Movement 1; it activates normally in the World Phase, pursuing the nearest Hero and attacking if able. Spiderlings grant no XP or Loot and are removed when the encounter ends. Massive Web — instead of a Basic Attack, place one Web Zone in this or a connected Location, maximum 1 per Location. A Hero entering ends that movement and cannot perform further Move Actions that turn; Heroes here suffer -1 Armor, minimum 0. A Hero here may spend 1 Action to remove the zone; remove all such zones at encounter end. Paralyzing Venom — a Hero damaged by this Matriarch's Attack gains Poisoned. If already Poisoned before that Attack, the Hero also gains Stunned until the end of their next activation. Poisoned never stacks."
  ],
  [
    26,
    "E027",
    "Constrict — after damaging a Hero, this Snake may apply Restrained to that Hero. Constrict begins only if that application succeeds; immunity or prevention such as Unstoppable prevents Constrict. While constricted, the Hero suffers 1 damage at the start of their activation. A Hero in their Location may spend 1 Action to remove this Constrict's Restrained and release them; the victim may pay during their own turn. Constrict ends if its Restrained is removed by any effect, either figure is Defeated, or the Snake and victim no longer share a Location; remove this Constrict's Restrained when it ends. The Snake may constrict only one Hero; successfully constricting another releases the previous victim. Venomous Fangs — a Hero damaged by this Snake's Attack gains Poisoned. Poisoned does not stack and is not removed merely by escaping Constrict."
  ],
  [
    28,
    "E029",
    "Coordinated Hunt — when this Warg attacks a Hero, allied Beasts in this or connected Locations gain +1 Attack against that Hero until the end of the World Phase. Crippling Bite — a damaged Hero gains Vulnerable until the end of their next activation and must pay 1 additional Action for their next voluntary Move before then. This named Move penalty does not stack with itself and expires after that Move."
  ],
  [
    30,
    "E031",
    "Nature's Wrath — Instead of a Basic Attack, choose a Location within Range; all Heroes there suffer 3 Nature damage and, if it is Forest terrain, gain Rooted until the end of their next activation. Blessing of the Wild — at the start of the World Phase, one allied Beast in this or a connected Location recovers 2 Health and gains +1 Armor until phase end. Ethereal Form — the first Attack each Round that would deal damage to this Spirit deals 0 damage instead."
  ]
];
const encounterSourceChanges = [
  [
    4,
    "EN005",
    "1 E020",
    "1 E029",
    "1 E029 + 1 E020",
    "2 E029 + 1 E013",
    "25 Gold or draw 1 source-matched Loot card."
  ],
  [
    6,
    "EN007",
    "Extinguish: spend 1 Action; gain 10 Gold",
    "1 Fire Token + 1 E001",
    "2 Fire Tokens + 1 E014",
    "2 Fire Tokens + 1 E014 + 1 E002",
    "25 Gold; draw 1 source-matched Loot card if all Fire Tokens from this Encounter were removed."
  ],
  [
    7,
    "EN008",
    "Draw 1 source-matched Loot card.",
    "Choose: give 10 Gold to gain +1 Reputation, or continue",
    "Escort them through 1 E001 + 1 E004 to gain +1 Reputation",
    "Escort them through 1 E006 + 2 E001 to gain +2 Reputation",
    "Reputation as listed; 15 Gold if escort succeeds"
  ],
  [
    8,
    "EN009",
    "Gain 10 Gold",
    "Draw 1 Loot card",
    "Draw 2 source-matched Loot cards.",
    "Draw 1 Loot and 1 Equipment; then spawn 1 E011",
    "As listed"
  ],
  [
    11,
    "EN012",
    "Clear webs; no combat",
    "1 E022",
    "2 E022",
    "1 E023 + 2 E022",
    "Draw 1 source-matched Loot card; draw 1 additional source-matched Loot card if the resolved Encounter Severity was 5 or higher."
  ],
  [
    12,
    "EN013",
    "1 E024",
    "1 E024 + each Hero may move 1 Location after encounter",
    "2 E024",
    "2 E024 + 1 E020",
    "Draw 1 source-matched Loot card or gain 20 Gold."
  ],
  [
    16,
    "EN017",
    "Draw 1 source-matched Loot card.",
    "Gain 20 Gold",
    "Gain 1 Equipment; then 1 E011 appears",
    "Gain 1 Equipment; 1 E011 + 1 E012 appear",
    "Rewards as listed"
  ],
  [
    20,
    "EN021",
    "Cross safely",
    "Each Hero rolls 1d6; on 1 suffers 1 damage",
    "One Hero may discard 1 LT025 Rope & Grapnel from their Inventory to help the party cross safely. If none is discarded, each Hero suffers 1 damage. Discarding it here replaces its normal use effect.",
    "1 E027 appears during crossing; all Heroes begin Slowed",
    "None"
  ],
  [
    26,
    "EN027",
    "Gain 10 Gold",
    "Draw 1 source-matched Loot card.",
    "Draw 1 source-matched Loot card and gain 20 Gold.",
    "Gain 1 Equipment, then draw another Encounter and resolve it at 3-4 severity",
    "Rewards as listed"
  ],
  [
    28,
    "EN029",
    "Buy/sell Common Equipment",
    "Buy/sell Common or Uncommon Equipment",
    "Buy or sell eligible Equipment up to Rare rarity. One Hero may also gain 1 currently stocked Common Consumable Loot card for free; normal stock, copy and stack limits apply.",
    "Buy/sell any non-Unique Equipment; one purchase costs 25 Gold less",
    "Merchant access"
  ],
  [
    36,
    "EN037",
    "Cross safely",
    "Next Move from this Location costs +1 Action",
    "Each Hero chooses separately: suffer 1 damage, or discard 1 eligible non-Quest Consumable or Crafting Material Loot card from their own Inventory without resolving its effect.",
    "1 E039 + each Hero suffers 1 damage before combat",
    "None"
  ],
  [
    37,
    "EN038",
    "Buy 1 Consumable at -10 Gold",
    "Buy/sell normally",
    "Choose: pay 25 Gold to draw 1 source-matched Uncommon Loot card, or fight 1 E033 and 1 E036. The purchase option is unavailable if no eligible Loot remains.",
    "Choose: pay 40 Gold for 1 Rare-eligible Equipment draw or fight 1 E037 + 1 E036",
    "Merchant access or combat rewards"
  ],
  [
    42,
    "EN043",
    "1 E045",
    "1 E045 + 1 E040",
    "2 E045",
    "1 E046 + 2 E045",
    "Choose: gain 30 Gold from recovered salvage, or draw 1 source-matched Loot card."
  ]
];
function verifyCombatSource(name, cols, count, changes, indexes, hash) {
  const sourceRows = old.sheets[name];
  assert.equal(new Set(sourceRows.map(row => row['Card ID'])).size, count);
  const delta = changes.map(([index,id,...values]) => {
    assert.equal(sourceRows[index]?.['Card ID'],id,'changed source row identity');
    assert.equal(values.length,indexes.length,'wrong changed column count');
    const row = cols.map(c => norm(sourceRows[index][c]));
    indexes.forEach((c,i) => {row[c]=values[i];});
    return [index,row];
  });
  verifyAdditional(name,cols,count,count,delta,hash,cols.indexOf('Card ID')+1);
}
const runEnemySource = d => verifyCombatSource('Enemies',enemySourceCols,125,d,[14],'86e34979ebdd5d115ed550bba756475b4c24294d5467a8bcbc13fbd7ff62883b');
const runEncounterSource = d => verifyCombatSource('Encounter Deck',encounterSourceCols,105,d,[6,7,8,9,10],'a786355f6f44f34d6cf9e1b98474d8efff01c5d4df889a7a57aa7d079e7fe78f');
for (const [run,delta] of [[runEnemySource,enemySourceChanges],[runEncounterSource,encounterSourceChanges]]) {
  run(delta);
  assert.throws(() => run(delta.slice(0,-1)));
  assert.throws(() => run([...delta,delta[0]]));
  const wrongId=structuredClone(delta);
  wrongId[0][1]='INVALID';
  assert.throws(() => run(wrongId));
  const wrongText=structuredClone(delta);
  wrongText[0][2]='incorrect';
  assert.throws(() => run(wrongText));
}
console.log('Source-only: 125 Enemy and 105 Encounter rows reconstructed; 10 Enemy and 13 Encounter records changed; eight additional rejection checks passed. No runtime or evidence changes.');

// Hero progression source only. Full normalized SHA-256 independently extracted
// from the original workbook, including inline and shared strings. Preserve
// authored levels and other columns; no runtime mechanics or evidence changes.
const heroSourceCols = ["Card ID","Hero Name","Class","Species","Complexity","Primary Role","Secondary Role","Health","Traits","Equipment Capacity","Starting Equipment","Innate Ability","Core Mechanic","Level","XP Requirement","Attack","Armor"];
const miraSourceAbilities = [
  "Field Engineer — Once per round when Mira uses a Consumable Loot card, roll 1d6. On a 5–6, do not discard that Loot card after resolving it.",
  "Field Engineer — Once per Round when Mira uses a Consumable Loot card, roll 1d6. On a 5–6, do not discard that Loot card after resolving it. Field Tinkering — Once per Round, after Mira uses a Consumable Loot card, she may draw 1 card, then discard 1 card.",
  "Improved Field Engineer — Once per Round when Mira uses a Consumable Loot card, roll 1d6. On a 4–6, do not discard that Loot card after resolving it. After Mira uses a Consumable Loot card, she may draw 1 card, then discard 1 card once per Round.",
  "Improved Field Engineer — Once per Round when Mira uses a Consumable Loot card, roll 1d6. On a 4–6, do not discard that Loot card after resolving it. After Mira uses a Consumable Loot card, she may draw 1 card, then discard 1 card once per Round. Emergency Repair — Once per Round, when Mira or another Hero in her Location would lose, discard, or disable a piece of Equipment because of an Enemy or Encounter effect, Mira may spend 1 Action to prevent that Equipment effect.",
  "Improved Field Engineer — Once per Round when Mira uses a Consumable Loot card, roll 1d6. On a 4–6, do not discard that Loot card after resolving it. After Mira uses a Consumable Loot card, she may draw 1 card, then discard 1 card once per Round. Emergency Repair — Once per Round, when Mira or another Hero in her Location would lose, discard, or disable a piece of Equipment because of an Enemy or Encounter effect, Mira may spend 1 Action to prevent that Equipment effect. Masterwork — At the start of each Quest, choose 1 Equipment card Mira has equipped or 1 non-Quest Loot card she is carrying. It is Masterworked for the Quest. The first time each Round Mira uses its printed effect, she may draw 1 card, then discard 1 card.",
  "Masterwork — At the start of each Quest, choose 1 Equipment card Mira has equipped or 1 non-Quest Loot card she is carrying. It is Masterworked for the Quest. The first time each Round Mira uses its printed effect, she may draw 1 card, then discard 1 card. Emergency Repair — Once per Round, when Mira or another Hero in her Location would lose, discard, or disable a piece of Equipment because of an Enemy or Encounter effect, Mira may spend 1 Action to prevent that Equipment effect. Perfect Invention — Once per Quest, when Mira uses a non-Quest Loot, Equipment, or Gadget effect, she may resolve that effect twice. Perfect Invention cannot duplicate an effect already limited to once per Quest and cannot permanently create or duplicate a Loot or Equipment card.",
  "Masterwork — At the start of each Quest, choose 1 Equipment card Mira has equipped or 1 non-Quest Loot card she is carrying. It is Masterworked for the Quest. The first time each Round Mira uses its printed effect, she may draw 1 card, then discard 1 card. Emergency Repair — Once per Round, when Mira or another Hero in her Location would lose, discard, or disable a piece of Equipment because of an Enemy or Encounter effect, Mira may spend 1 Action to prevent that Equipment effect. Perfect Invention — Once per Quest, when Mira uses a non-Quest Loot, Equipment, or Gadget effect, she may resolve that effect twice. Perfect Invention cannot duplicate an effect already limited to once per Quest and cannot permanently create or duplicate a Loot or Equipment card. Prototype Network — Mira may have up to 2 Masterworked cards each Quest, each an equipped Equipment card or a non-Quest Loot card she is carrying. The same printed effect cannot trigger Masterwork more than once per Round.",
  "Masterwork — At the start of each Quest, choose 1 Equipment card Mira has equipped or 1 non-Quest Loot card she is carrying. It is Masterworked for the Quest. The first time each Round Mira uses its printed effect, she may draw 1 card, then discard 1 card. Emergency Repair — Once per Round, when Mira or another Hero in her Location would lose, discard, or disable a piece of Equipment because of an Enemy or Encounter effect, Mira may spend 1 Action to prevent that Equipment effect. Perfect Invention — Once per Quest, when Mira uses a non-Quest Loot, Equipment, or Gadget effect, she may resolve that effect twice. Perfect Invention cannot duplicate an effect already limited to once per Quest and cannot permanently create or duplicate a Loot or Equipment card. Prototype Network — Mira may have up to 2 Masterworked cards each Quest, each an equipped Equipment card or a non-Quest Loot card she is carrying. The same printed effect cannot trigger Masterwork more than once per Round. Supreme Artificer — Once per Quest after Mira resolves a non-Quest Loot, Equipment, or Gadget effect, she may immediately refresh one of her once-per-Round non-Quest Loot, Equipment, Gadget, or Masterwork triggers for that Round.",
  "Masterwork — At the start of each Quest, choose 1 Equipment card Mira has equipped or 1 non-Quest Loot card she is carrying. It is Masterworked for the Quest. The first time each Round Mira uses its printed effect, she may draw 1 card, then discard 1 card. Emergency Repair — Once per Round, when Mira or another Hero in her Location would lose, discard, or disable a piece of Equipment because of an Enemy or Encounter effect, Mira may spend 1 Action to prevent that Equipment effect. Perfect Invention — Once per Quest, when Mira uses a non-Quest Loot, Equipment, or Gadget effect, she may resolve that effect twice. Perfect Invention cannot duplicate an effect already limited to once per Quest and cannot permanently create or duplicate a Loot or Equipment card. Prototype Network — Mira may have up to 2 Masterworked cards each Quest, each an equipped Equipment card or a non-Quest Loot card she is carrying. The same printed effect cannot trigger Masterwork more than once per Round. Supreme Artificer — Once per Quest after Mira resolves a non-Quest Loot, Equipment, or Gadget effect, she may immediately refresh one of her once-per-Round non-Quest Loot, Equipment, Gadget, or Masterwork triggers for that Round. Linked Constructs — Mira may have up to 2 Hero-created Construct pieces in play. Once per Round when one of her Constructs resolves an effect, Mira may draw 1 card, then discard 1 card.",
  "Masterwork — At the start of each Quest, choose 1 Equipment card Mira has equipped or 1 non-Quest Loot card she is carrying. It is Masterworked for the Quest. The first time each Round Mira uses its printed effect, she may draw 1 card, then discard 1 card. Emergency Repair — Once per Round, when Mira or another Hero in her Location would lose, discard, or disable a piece of Equipment because of an Enemy or Encounter effect, Mira may spend 1 Action to prevent that Equipment effect. Perfect Invention — Once per Quest, when Mira uses a non-Quest Loot, Equipment, or Gadget effect, she may resolve that effect twice. Perfect Invention cannot duplicate an effect already limited to once per Quest and cannot permanently create or duplicate a Loot or Equipment card. Prototype Network — Mira may have up to 2 Masterworked cards each Quest, each an equipped Equipment card or a non-Quest Loot card she is carrying. The same printed effect cannot trigger Masterwork more than once per Round. Supreme Artificer — Once per Quest after Mira resolves a non-Quest Loot, Equipment, or Gadget effect, she may immediately refresh one of her once-per-Round non-Quest Loot, Equipment, Gadget, or Masterwork triggers for that Round. Linked Constructs — Mira may have up to 2 Hero-created Construct pieces in play. Once per Round when one of her Constructs resolves an effect, Mira may draw 1 card, then discard 1 card. Masterwork Engine — Once per Quest, spend 1 Action. Choose one non-Quest Loot card, Equipment card, Turret, or other Mira-created Construct in play. Until the end of the Quest, its numeric damage, healing, Armor, or Attack bonus increases by 1; choose one applicable numeric value when this ability is used.",
  "Masterwork — At the start of each Quest, choose 1 Equipment card Mira has equipped or 1 non-Quest Loot card she is carrying. It is Masterworked for the Quest. The first time each Round Mira uses its printed effect, she may draw 1 card, then discard 1 card. Emergency Repair — Once per Round, when Mira or another Hero in her Location would lose, discard, or disable a piece of Equipment because of an Enemy or Encounter effect, Mira may spend 1 Action to prevent that Equipment effect. Perfect Invention — Once per Quest, when Mira uses a non-Quest Loot, Equipment, or Gadget effect, she may resolve that effect twice. Perfect Invention cannot duplicate an effect already limited to once per Quest and cannot permanently create or duplicate a Loot or Equipment card. Prototype Network — Mira may have up to 2 Masterworked cards each Quest, each an equipped Equipment card or a non-Quest Loot card she is carrying. The same printed effect cannot trigger Masterwork more than once per Round. Supreme Artificer — Once per Quest after Mira resolves a non-Quest Loot, Equipment, or Gadget effect, she may immediately refresh one of her once-per-Round non-Quest Loot, Equipment, Gadget, or Masterwork triggers for that Round. Linked Constructs — Mira may have up to 2 Hero-created Construct pieces in play. Once per Round when one of her Constructs resolves an effect, Mira may draw 1 card, then discard 1 card. Masterwork Engine — Once per Quest, spend 1 Action. Choose one non-Quest Loot card, Equipment card, Turret, or other Mira-created Construct in play. Until the end of the Quest, its numeric damage, healing, Armor, or Attack bonus increases by 1; choose one applicable numeric value when this ability is used. Grand Artificer — Mira may maintain up to 3 Hero-created Constructs. Once per Round after a Construct deals damage or restores Health, Mira may draw 1 card.",
  "Masterwork — At the start of each Quest, choose 1 Equipment card Mira has equipped or 1 non-Quest Loot card she is carrying. It is Masterworked for the Quest. The first time each Round Mira uses its printed effect, she may draw 1 card, then discard 1 card. Emergency Repair — Once per Round, when Mira or another Hero in her Location would lose, discard, or disable a piece of Equipment because of an Enemy or Encounter effect, Mira may spend 1 Action to prevent that Equipment effect. Perfect Invention — Once per Quest, when Mira uses a non-Quest Loot, Equipment, or Gadget effect, she may resolve that effect twice. Perfect Invention cannot duplicate an effect already limited to once per Quest and cannot permanently create or duplicate a Loot or Equipment card. Prototype Network — Mira may have up to 2 Masterworked cards each Quest, each an equipped Equipment card or a non-Quest Loot card she is carrying. The same printed effect cannot trigger Masterwork more than once per Round. Supreme Artificer — Once per Quest after Mira resolves a non-Quest Loot, Equipment, or Gadget effect, she may immediately refresh one of her once-per-Round non-Quest Loot, Equipment, Gadget, or Masterwork triggers for that Round. Linked Constructs — Mira may have up to 2 Hero-created Construct pieces in play. Once per Round when one of her Constructs resolves an effect, Mira may draw 1 card, then discard 1 card. Masterwork Engine — Once per Quest, spend 1 Action. Choose one non-Quest Loot card, Equipment card, Turret, or other Mira-created Construct in play. Until the end of the Quest, its numeric damage, healing, Armor, or Attack bonus increases by 1; choose one applicable numeric value when this ability is used. Grand Artificer — Mira may maintain up to 3 Hero-created Constructs. Once per Round after a Construct deals damage or restores Health, Mira may draw 1 card. Impossible Device — Once per Quest, spend 1 Action. Choose damage, healing, movement, or protection. Until the end of the Quest, Mira's Constructs and Gadgets gain +2 to one applicable numeric effect of that chosen type.",
  "Masterwork — At the start of each Quest, choose 1 Equipment card Mira has equipped or 1 non-Quest Loot card she is carrying. It is Masterworked for the Quest. The first time each Round Mira uses its printed effect, she may draw 1 card, then discard 1 card. Emergency Repair — Once per Round, when Mira or another Hero in her Location would lose, discard, or disable a piece of Equipment because of an Enemy or Encounter effect, Mira may spend 1 Action to prevent that Equipment effect. Perfect Invention — Once per Quest, when Mira uses a non-Quest Loot, Equipment, or Gadget effect, she may resolve that effect twice. Perfect Invention cannot duplicate an effect already limited to once per Quest and cannot permanently create or duplicate a Loot or Equipment card. Prototype Network — Mira may have up to 2 Masterworked cards each Quest, each an equipped Equipment card or a non-Quest Loot card she is carrying. The same printed effect cannot trigger Masterwork more than once per Round. Supreme Artificer — Once per Quest after Mira resolves a non-Quest Loot, Equipment, or Gadget effect, she may immediately refresh one of her once-per-Round non-Quest Loot, Equipment, Gadget, or Masterwork triggers for that Round. Linked Constructs — Mira may have up to 2 Hero-created Construct pieces in play. Once per Round when one of her Constructs resolves an effect, Mira may draw 1 card, then discard 1 card. Masterwork Engine — Once per Quest, spend 1 Action. Choose one non-Quest Loot card, Equipment card, Turret, or other Mira-created Construct in play. Until the end of the Quest, its numeric damage, healing, Armor, or Attack bonus increases by 1; choose one applicable numeric value when this ability is used. Grand Artificer — Mira may maintain up to 3 Hero-created Constructs. Once per Round after a Construct deals damage or restores Health, Mira may draw 1 card. Impossible Device — Once per Quest, spend 1 Action. Choose damage, healing, movement, or protection. Until the end of the Quest, Mira's Constructs and Gadgets gain +2 to one applicable numeric effect of that chosen type. Mira-created Constructs may activate from connected Locations when an effect normally requires Mira's Location.",
  "Masterwork — At the start of each Quest, choose 1 Equipment card Mira has equipped or 1 non-Quest Loot card she is carrying. It is Masterworked for the Quest. The first time each Round Mira uses its printed effect, she may draw 1 card, then discard 1 card. Emergency Repair — Once per Round, when Mira or another Hero in her Location would lose, discard, or disable a piece of Equipment because of an Enemy or Encounter effect, Mira may spend 1 Action to prevent that Equipment effect. Perfect Invention — Once per Quest, when Mira uses a non-Quest Loot, Equipment, or Gadget effect, she may resolve that effect twice. Perfect Invention cannot duplicate an effect already limited to once per Quest and cannot permanently create or duplicate a Loot or Equipment card. Prototype Network — Mira may have up to 2 Masterworked cards each Quest, each an equipped Equipment card or a non-Quest Loot card she is carrying. The same printed effect cannot trigger Masterwork more than once per Round. Supreme Artificer — Once per Quest after Mira resolves a non-Quest Loot, Equipment, or Gadget effect, she may immediately refresh one of her once-per-Round non-Quest Loot, Equipment, Gadget, or Masterwork triggers for that Round. Linked Constructs — Mira may have up to 2 Hero-created Construct pieces in play. Once per Round when one of her Constructs resolves an effect, Mira may draw 1 card, then discard 1 card. Masterwork Engine — Once per Quest, spend 1 Action. Choose one non-Quest Loot card, Equipment card, Turret, or other Mira-created Construct in play. Until the end of the Quest, its numeric damage, healing, Armor, or Attack bonus increases by 1; choose one applicable numeric value when this ability is used. Grand Artificer — Mira may maintain up to 3 Hero-created Constructs. Once per Round after a Construct deals damage or restores Health, Mira may draw 1 card. Impossible Device — Once per Quest, spend 1 Action. Choose damage, healing, movement, or protection. Until the end of the Quest, Mira's Constructs and Gadgets gain +2 to one applicable numeric effect of that chosen type. Mira-created Constructs may activate from connected Locations when an effect normally requires Mira's Location. At start of each Quest choose offense, defense, or support; Mira's Constructs gain +1 Attack, +1 Armor, or +1 healing respectively for the Quest.",
  "Masterwork — At the start of each Quest, choose 1 Equipment card Mira has equipped or 1 non-Quest Loot card she is carrying. It is Masterworked for the Quest. The first time each Round Mira uses its printed effect, she may draw 1 card, then discard 1 card. Emergency Repair — Once per Round, when Mira or another Hero in her Location would lose, discard, or disable a piece of Equipment because of an Enemy or Encounter effect, Mira may spend 1 Action to prevent that Equipment effect. Perfect Invention — Once per Quest, when Mira uses a non-Quest Loot, Equipment, or Gadget effect, she may resolve that effect twice. Perfect Invention cannot duplicate an effect already limited to once per Quest and cannot permanently create or duplicate a Loot or Equipment card. Prototype Network — Mira may have up to 2 Masterworked cards each Quest, each an equipped Equipment card or a non-Quest Loot card she is carrying. The same printed effect cannot trigger Masterwork more than once per Round. Supreme Artificer — Once per Quest after Mira resolves a non-Quest Loot, Equipment, or Gadget effect, she may immediately refresh one of her once-per-Round non-Quest Loot, Equipment, Gadget, or Masterwork triggers for that Round. Linked Constructs — Mira may have up to 2 Hero-created Construct pieces in play. Once per Round when one of her Constructs resolves an effect, Mira may draw 1 card, then discard 1 card. Masterwork Engine — Once per Quest, spend 1 Action. Choose one non-Quest Loot card, Equipment card, Turret, or other Mira-created Construct in play. Until the end of the Quest, its numeric damage, healing, Armor, or Attack bonus increases by 1; choose one applicable numeric value when this ability is used. Grand Artificer — Mira may maintain up to 3 Hero-created Constructs. Once per Round after a Construct deals damage or restores Health, Mira may draw 1 card. Impossible Device — Once per Quest, spend 1 Action. Choose damage, healing, movement, or protection. Until the end of the Quest, Mira's Constructs and Gadgets gain +2 to one applicable numeric effect of that chosen type. Mira-created Constructs may activate from connected Locations when an effect normally requires Mira's Location. At start of each Quest choose offense, defense, or support; Mira's Constructs gain +1 Attack, +1 Armor, or +1 healing respectively for the Quest. Once per Quest create a Grand Construct token with 8 Health, 3 Armor, Move 1, Attack equal to Mira's Attack; it may activate once per Round.",
  "Masterwork — At the start of each Quest, choose 1 Equipment card Mira has equipped or 1 non-Quest Loot card she is carrying. It is Masterworked for the Quest. The first time each Round Mira uses its printed effect, she may draw 1 card, then discard 1 card. Emergency Repair — Once per Round, when Mira or another Hero in her Location would lose, discard, or disable a piece of Equipment because of an Enemy or Encounter effect, Mira may spend 1 Action to prevent that Equipment effect. Perfect Invention — Once per Quest, when Mira uses a non-Quest Loot, Equipment, or Gadget effect, she may resolve that effect twice. Perfect Invention cannot duplicate an effect already limited to once per Quest and cannot permanently create or duplicate a Loot or Equipment card. Prototype Network — Mira may have up to 2 Masterworked cards each Quest, each an equipped Equipment card or a non-Quest Loot card she is carrying. The same printed effect cannot trigger Masterwork more than once per Round. Supreme Artificer — Once per Quest after Mira resolves a non-Quest Loot, Equipment, or Gadget effect, she may immediately refresh one of her once-per-Round non-Quest Loot, Equipment, Gadget, or Masterwork triggers for that Round. Linked Constructs — Mira may have up to 2 Hero-created Construct pieces in play. Once per Round when one of her Constructs resolves an effect, Mira may draw 1 card, then discard 1 card. Masterwork Engine — Once per Quest, spend 1 Action. Choose one non-Quest Loot card, Equipment card, Turret, or other Mira-created Construct in play. Until the end of the Quest, its numeric damage, healing, Armor, or Attack bonus increases by 1; choose one applicable numeric value when this ability is used. Grand Artificer — Mira may maintain up to 3 Hero-created Constructs. Once per Round after a Construct deals damage or restores Health, Mira may draw 1 card. Impossible Device — Once per Quest, spend 1 Action. Choose damage, healing, movement, or protection. Until the end of the Quest, Mira's Constructs and Gadgets gain +2 to one applicable numeric effect of that chosen type. Mira-created Constructs may activate from connected Locations when an effect normally requires Mira's Location. At start of each Quest choose offense, defense, or support; Mira's Constructs gain +1 Attack, +1 Armor, or +1 healing respectively for the Quest. Once per Quest create a Grand Construct token with 8 Health, 3 Armor, Move 1, Attack equal to Mira's Attack; it may activate once per Round. Once per Quest, spend 1 Action. Refresh every Mira-created Construct/Gadget and allow each to immediately activate once without spending Mira's Actions."
];
const mordrenCommandSource = "Command Bone Servant — Once per Round, during Mordren's own turn, spend 1 general Action. Choose one Bone Servant you control within 2 connections of Mordren. It may Move to a connected revealed Location or deal 1 damage to one Enemy in its Location.";
function heroSourceDelta(abilities, command) {
  assert.equal(abilities.length,16);
  const seen = new Set();
  const changes = [];
  old.sheets.Heroes.forEach((entry,index)=>{
    const id = entry['Card ID'];
    const match = /^H(010|014)-L([0-9]+)$/.exec(id);
    if (!match) return;
    const level = Number(match[2]);
    assert.ok(level>=1 && level<=16 && !seen.has(id));
    seen.add(id);
    const row = heroSourceCols.map(c=>norm(entry[c]));
    if(match[1]==='010') { row[11]=abilities[level-1]; row[12]='Loot; crafting; gadgets; ranged utility'; }
    else { row[11]+=' '+command; }
    changes.push([index,row]);
  });
  assert.equal(seen.size,32);
  return changes;
}
const heroSourceHash='b88d673f787a965767eb0cb4651842f536b882d6aa7fcb94a25d6eee88ade95c';
const checkHeroSource = delta => verifyAdditional('Heroes',heroSourceCols,256,256,delta,heroSourceHash,1);
const heroesDelta = heroSourceDelta(miraSourceAbilities,mordrenCommandSource);
checkHeroSource(heroesDelta);
assert.throws(()=>checkHeroSource(heroesDelta.slice(0,-1)));
assert.throws(()=>checkHeroSource([...heroesDelta,heroesDelta[0]]));
assert.throws(()=>checkHeroSource(heroSourceDelta(miraSourceAbilities.slice(0,-1),mordrenCommandSource)));
assert.throws(()=>checkHeroSource(heroSourceDelta(miraSourceAbilities,'wrong command')));
console.log('Source-only: 256 Hero progression rows reconstructed; 32 Mira/Mordren rows changed; four rejection checks passed. No runtime or evidence changes.');


// Independently extracted Location projection from the supplied v10.65 workbook.
// Partial reconciliation: only seven named complete rows are reconstructed;
// all 236 rows are checked for unchanged non-delta columns. Never certify the
// other Location effects or replace the active audit source with this subset.
const locationColumns = ["Card ID","Location","Terrain","Can Connect To (Terrain)","Difficulty","North","East","South","West","Traits","Keywords","Special Rules","Flavor Text","Threat Rating","Required Connection","Region","Location Type","Reveal Effect","First Visit Effect","Ongoing Effect","Search","Search Deck","Search Limit","Encounter Deck","Encounter Level","Points of Interest","Resource Node","Story Entry","Design Notes","Recommended Uses","Status"];
const locationChangedFields = new Set(["Special Rules","Reveal Effect","First Visit Effect","Ongoing Effect","Design Notes"]);
const locationRows = old.sheets.Locations.slice().sort((a,b)=>norm(a["Card ID"]).localeCompare(norm(b["Card ID"])));
const locationHash = x => crypto.createHash('sha256').update(JSON.stringify(x),'utf8').digest('hex');
assert.equal(locationRows.length,236);
assert.deepEqual(locationRows.map(r=>r["Card ID"]),Array.from({length:236},(_,i)=>'L'+String(i).padStart(3,'0')));
for(const row of locationRows) assert.deepEqual(Object.keys(row),locationColumns);
const stableLocationColumns = locationColumns.filter(c=>!locationChangedFields.has(c));
assert.equal(locationHash(locationRows.map(r=>stableLocationColumns.map(c=>norm(r[c])))),'ea3d275bf18cd8bce975821b6ca036318568fe78cfc90e6e48b2221bca387812','unchanged Location projection differs');
const locationPriorityDelta = [
  [
    "L017",
    "Broken High Ground — figures here gain +1 connection of Range on Ranged Attacks whose printed Range already reaches a connected Location. Unstable Structure — after the first Heavy Attack made by a figure here each Round resolves, roll a separate 1d6 hazard die; on 6, all figures here suffer 1 damage. This is not an Attack roll.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 2. After the Encounter resolves: Forgotten Armory — choose: draw 1 Equipment Card, or draw 1 source-matched Loot card. Arrival — Shelter Behind the Parapet: Gain Evasive until the end of your next turn or until you leave this Location, whichever comes first."
  ],
  [
    "L018",
    "Weak Supports — after the first Heavy Attack made by a figure here each Round resolves, roll a separate 1d6 hazard die. On 5–6, place a Rubble marker here if none is present. While present, this Location has Difficult Terrain; additional Rubble markers do not stack. Remove it when the Quest ends unless an effect removes it earlier. Echoing Tunnels — an Enemy summoned or reinforced into this Location may instead be placed in one legally connected revealed Location that the effect allows it to occupy; Quest-fixed placement still takes precedence.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 3. After the Encounter resolves: Miner's Cache — roll 1d6: 1–2 gain nothing; 3–4 gain 25 Gold; 5–6 draw 1 source-matched Loot card and gain 25 Gold. Once clear — The Miners' Maintenance Kit: One Hero here may discard 1 Hero card from their own hand to remove Cracked Armor or Corroded from themselves."
  ],
  [
    "L029",
    "Blocked Passage — the first Hero entry each Quest reveals a blockage. While blocked, Heroes cannot voluntarily leave through this Location's connections. A Hero here may spend 1 Action during their turn to clear it; clearing remains effective for the rest of the Quest. Entry, Forced Movement and Special Movement still obey their own rules. Falling Debris — after a figure is forcibly moved into this Location, roll 1d6; on 3–6, that figure suffers 1 damage.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 3. After the Encounter resolves: Buried Supplies — after Blocked Passage has been cleared, roll 1d6: 1–2 gain nothing; 3–4 gain 25 Gold; 5–6 draw 1 Equipment Card. Once clear — Make a Safe Foothold: This feature's window opens only after Blocked Passage has also been cleared. One Hero here gains Protected until the end of their next turn. Its normal consumption trigger still applies. Clearing the passage still requires its printed cost."
  ],
  [
    "L031",
    "Forced Labor — at the start of each Round, every Goblin here gains +1 Movement until the end of the Round. Explosive Charges — once per encounter, after the first Heavy Attack made by a figure here resolves, roll a separate 1d6 hazard die; on 4–6, all figures here suffer 1 damage. This is not an Attack roll.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 4. After the Encounter resolves: Miner's Storehouse — after the Location is clear, choose: draw 1 Equipment Card; draw 2 source-matched Loot cards; or gain 75 Gold. Once clear — Salvage a Working Shield: One Hero here chooses: remove Corroded from themselves, or gain Protected until the end of their next turn. Protected retains its normal consumption trigger."
  ],
  [
    "L033",
    "Scorching Heat — at the end of each Round, all figures here suffer 1 Fire damage. Volcanic Burst — after a figure here resolves an Attack, roll a separate 1d6 hazard die; on 1, the attacker suffers 1 additional Fire damage. This hazard check does not determine whether the Attack hits and does not modify the Attack's damage.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 4. After the Encounter resolves: Obsidian Deposit — choose: draw 1 Equipment Card; gain 75 Gold; or gain 1 LT040 Obsidian Chunk from the available Loot supply. Arrival — A Screen of Cool Stone: Gain Fireproof until the end of your next turn or until you leave this Location, whichever comes first. This does not undo damage already suffered or remove existing Burning."
  ],
  [
    "L040",
    "Ancient Power — the first Hero entering this Location each Round chooses: gain +1 Attack until Round end; gain +1 Armor until Round end; or have their next Move Action this turn cost no base Action. All additional Move costs, gates and Engagement restrictions still apply. Ley Line Nexus — once per Round, one Hero here may reroll 1 die they just rolled for a Location or Search hazard resolved here; use the new result. This does not reroll Attack dice, Encounter Severity or scripted Quest rolls.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 1. After the Encounter resolves: Weathered Monolith — choose: resolve 1 Search card without spending the Location's Search Limit; draw 1 source-matched Loot card; or gain 1 LT063 Runestone Fragment from the available Loot supply. Arrival — Trace a Protective Rune: Choose Focused or Ward for yourself until the end of your next turn or until you leave this Location, whichever comes first. The chosen Status retains its normal consumption trigger."
  ],
  [
    "L092",
    "Stone-Singer Rite — Once per Downtime, if the party has access to Edda Runevoice, spend 25 Gold to remove one temporary Campaign hazard marker created by a prior Quest; this cannot directly reduce Instability unless an effect says so.",
    "Encounter — No random First Visit Encounter during WE009. Arrival — Resonant Breath: During an active Quest, choose: remove Silenced or Mana Burn from yourself, or gain Consecrated until the end of your next turn or until you leave this Location, whichever comes first."
  ]
];
const expectedLocationPriorityIds = ['L017','L018','L029','L031','L033','L040','L092'];
function verifyPriorityLocationSource(changes) {
  assert.deepEqual(changes.map(r=>r[0]),expectedLocationPriorityIds);
  const projection = changes.map(([id,special,firstVisit])=>{
    const row = {...locationRows.find(r=>r['Card ID']===id)};
    assert.equal(row['Card ID'],id);
    row['Special Rules']=special;
    row['Ongoing Effect']=special;
    row['First Visit Effect']=firstVisit;
    return locationColumns.map(c=>norm(row[c]));
  });
  assert.equal(locationHash(projection),'96cc922dc54516a2ff4505e2e86cb73177124b3137314be5f5a79cd9e398fd9b');
}
verifyPriorityLocationSource(locationPriorityDelta);
assert.throws(()=>verifyPriorityLocationSource(locationPriorityDelta.slice(0,-1)));
assert.throws(()=>verifyPriorityLocationSource([...locationPriorityDelta,locationPriorityDelta[0]]));
const wrongLocation=structuredClone(locationPriorityDelta);
wrongLocation[4][1]='Apply Heat after retained Actions expire';
assert.throws(()=>verifyPriorityLocationSource(wrongLocation));
// Target fingerprint for a FUTURE complete reconciliation, NOT an assertion
// that the seven-row patch reconstructs the entire source.
const targetFullLocationSourceSha256='3ec43b7e1af577effd39a0a66bcbecdfd5314e28d16c232c6de0f8851ffd7c6f';
console.log('Source-only: 236 Location IDs and 26 unchanged fields per row verified; seven priority Location rows reconstructed; three rejection checks passed. Full Location source still pending.');


// Additional independent workbook Location slice. Keep Special Rules and
// Ongoing Effect distinct when the printed cells differ (L047).
const additionalLocationDelta = [
  [
    "L000",
    "Safe Haven — Heroes may not be targeted by random encounter effects while in Stonebrook unless a Quest states otherwise. Village Services — outside a Quest, Heroes may purchase/sell Equipment, recover all Health, and remove all Conditions. Gather Information — once per visit, one Hero may draw 1 Search card.",
    "Home Base — The first time Stonebrook is revealed each Quest, each Hero there may recover 1 Health.",
    "None — Stonebrook is the starting hub and does not trigger a first-visit Encounter.",
    "Primary Campaign 1 starting hub. Quest rules may temporarily override Safe Haven during attacks or sieges."
  ],
  [
    "L014",
    "Uneasy Silence — Heroes cannot recover Health here. Disturbed Graves — once per party per Quest, on the first Hero entry here, spawn 1 E026 Giant Bat from the available Enemy supply. Resolve this compulsory entry spawn before checking First Visit eligibility; if the Bat is placed, the First Visit remains unused until a later qualifying re-entry. Quest-specific spawn restrictions take precedence.",
    "Uneasy Presence — The revealing Hero cannot recover Health until the end of the round.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 2. After the Encounter resolves: Weathered Headstone — choose: resolve 1 Search card without spending the Location's Search Limit, or gain 1 LT099 Ancient Coin from the available Loot supply. Arrival — Remember the Living: Gain Steadfast until the end of your next turn or until you leave this Location, whichever comes first. This feature grants no Health recovery.",
    "Foreshadows undead content."
  ],
  [
    "L015",
    "Predator's Territory — Warg and Wolf Enemies here gain +1 Attack during the first Round of each encounter here. Bone-Strewn Ground — once per party per Quest, after a Hero enters while Searching here is legal and its Search Limit is unused, that Hero immediately Searches it without spending an Action. This uses the normal Search Limit; an ineligible entry does not consume this opportunity. Resolve this compulsory Search before checking First Visit eligibility; any hostile Enemies it creates can block that First Visit.",
    "Gnawed Remains — Draw 1 source-matched Loot.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 3. After the Encounter resolves: Fresh Kill — roll 1d6: 1–2 gain nothing; 3–4 gain 25 Gold; 5–6 draw 1 source-matched Loot card. Arrival — Bind the Bite: Choose: remove Bleeding from yourself, or gain Protected until the end of your next turn or until you leave this Location, whichever comes first. Protected retains its normal consumption trigger.",
    "Beast lair; branching cave."
  ],
  [
    "L020",
    "Reinforced Gate — North connection blocked until Gate destroyed/unlocked/Quest removes. Defender's Advantage — Goblins here gain Cover and +1 Armor.",
    "Survey the Defenses — The revealing Hero gains +1 Attack against Objectives and Structures until the end of the round.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 4. After the Encounter resolves: Breach the Gate — after the Location is clear, choose: draw 1 Equipment Card, or gain 75 Gold. This does not open the Gate or bypass its normal access conditions. Arrival — Take Shelter at the Gate: Gain Shielded until the end of your next turn or until you leave this Location, whichever comes first. Its normal consumption trigger still applies; the blocked connection remains blocked.",
    "Climactic threshold and objective."
  ],
  [
    "L021",
    "Seat of the Chieftain — E032 The Goblin King and E019 Goblin High Shaman gain +1 Armor while here and cannot be forcibly moved. Fight to the Last — Goblins here cannot voluntarily retreat.",
    "Seat of Power — The revealing Hero gains +1 Armor until the start of their next turn.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level Boss. After the Encounter resolves: The Chieftain's Hoard — after all Enemies here are defeated, draw 2 Equipment Cards and gain 100 Gold. Additional Quest-named Relics are gained only through their printed Quest rewards, without duplication. Arrival — Challenge the Chieftain: You may discard 1 Hero card from your own hand to gain Inspired until the end of your next turn or until you leave this Location, whichever comes first.",
    "Campaign finale battlefield."
  ],
  [
    "L025",
    "Sealed Vault — this Location cannot be Searched until all hostile Enemies here are defeated and any Quest access conditions are satisfied. Hidden Traps — the first Hero entering this Location each Quest rolls 1d6: on 1–3, suffer 2 damage and perform no further Move Actions that turn; on 4–6, avoid the trap. This is a hazard check, not an Attack or attribute test.",
    "Glimmering Riches — The revealing Hero gains 10 Gold. This does not count as Searching the Location.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 4. After the Encounter resolves: The Goblin Hoard — after the vault has been secured and its access restrictions satisfied, draw 1 Equipment Card, draw 2 source-matched Loot cards, and gain 100 Gold. Additional Quest-named Relics are gained only through their printed Quest rewards, without duplication. Once clear — A Pause Behind the Vault Door: One Hero here may draw 2 Hero cards, then discard 2 Hero cards from their own hand. This does not count as Searching or grant an additional vault reward.",
    "High-reward optional dead end."
  ],
  [
    "L026",
    "Crystal Reflections — first ranged attack each round here gains +1 Attack. Resonating Crystals — Area Damage causes all figures here to suffer +1 damage from shards.",
    "Resonating Crystal — The revealing Hero gains +1 Attack on their next Attack this round.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 3. After the Encounter resolves: Rare Crystal Vein — choose: draw 1 Equipment Card; gain 50 Gold; or gain 1 LT061 Crystal Shard from the available Loot supply. Arrival — Catch the Resonance: You may discard 1 Hero card from your own hand to gain Empowered until the end of your next turn or until you leave this Location, whichever comes first. Its normal consumption trigger still applies.",
    "Open crossroads; AoE risk/reward."
  ],
  [
    "L028",
    "Glowing Fungi — this Location is Illuminated; ignore Dark and visibility penalties caused only by darkness here. Spore Clouds — the first Hero entering this Location each Quest rolls 1d6: on 1–3, gain Poisoned; on 4–6, avoid the spores. This is a hazard check, not an attribute or Attack roll.",
    "Restorative Fungi — The revealing Hero may recover 1 Health.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 2. After the Encounter resolves: Rare Mushrooms — choose: draw 1 source-matched Loot card; remove Poisoned from any non-Defeated Hero; or gain 1 LT057 Glow Moss from the available Loot supply. Once clear — A Careful Herbal Preparation: One Hero here may discard 1 Hero card from their own hand to remove Poisoned or Weakened from themselves.",
    "Environmental risk with utility reward."
  ],
  [
    "L032",
    "Deathly Silence — Heroes cannot recover Health here. Restless Dead — once per party per Quest, after the first Search here resolves, draw 1 card from the active Travel Encounter deck and roll its normal Severity with current modifiers. Resolve that Encounter only if the resulting band would spawn at least one Undead Enemy; otherwise discard it without effect or reward. Use only the active regional deck, never import another region's cards, and obey Encounter suppression and Quest restrictions.",
    "Funerary Offering — The revealing Hero may immediately Search this Location without spending an Action.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 3. After the Encounter resolves: Forgotten Sarcophagus — roll 1d6: 1–2 gain nothing; 3–4 draw 1 source-matched Loot card; 5–6 draw 1 Equipment Card and gain 50 Gold. Arrival — Speak the Burial Rite: Gain Consecrated until the end of your next turn or until you leave this Location, whichever comes first. Existing Cursed or Hexed is not removed; Health recovery remains prohibited here.",
    "High-risk optional Search; undead foreshadowing."
  ],
  [
    "L035",
    "Forge Fire — at the start of each Round, each Hero here may choose +1 Attack or +1 Armor until the end of the Round. A Hero accepting the bonus rolls 1d6; on 1, they suffer 1 Fire damage. Masterwork Anvil — the first Hero to spend 1 Action to Interact with the anvil each Quest chooses: remove Broken from 1 Equipment they own, or reset 1 used once-per-Round ability on Equipment they own. This never resets a once-per-Quest, Scenario or Campaign limit.",
    "Ancient Embers — The revealing Hero chooses +1 Attack or +1 Armor until the end of the round.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 3. After the Encounter resolves: Forgotten Smith's Workshop — choose: draw 1 Equipment Card; draw 2 source-matched Loot cards; or gain 1 LT100 Dwarven Steel Bar from the available Loot supply. Once clear — A Simple Anvil Repair: If the anvil is accessible, one Hero here may discard 1 Hero card from their own hand to remove Broken from 1 Common non-Quest Equipment in their own Inventory. This grants no new Equipment and does not refresh an Equipment ability.",
    "Equipment/preparation reward site."
  ],
  [
    "L045",
    "Guardian of the Forest — the first Hero entering each Round may remove 1 Harmful Condition from themselves or another Hero here. Ancient Wisdom — once per party per Quest, a Hero here may reroll any one die just rolled to resolve an effect in this Location; use the second result. This permits rerolling an existing die, never creates an Attack roll for a Hero.",
    "Ancient Blessing — The revealing Hero may recover 2 Health or remove 1 negative Condition.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 1. After the Encounter resolves: Roots of Ages — choose: draw 1 Equipment Card; draw 1 source-matched Loot card and let one Hero here recover 2 Health; or gain 1 LT045 Ancient Bark from the available Loot supply. Once clear — Rest Beneath the Old Branches: One Hero here gains Regrouped until the end of their next turn. Their next legal Rest triggers and removes it normally; this does not itself grant a Rest Action.",
    "Reusable sacred landmark and recovery."
  ],
  [
    "L047",
    "Quest Trigger (Q001, Q002). Traveling Merchants — Heroes may buy, sell and trade only while this Location has no hostile Enemies and the Quest permits trading. Friendly Faces — once per Quest, the first Hero to spend 1 Action to Interact with the available merchants chooses: gain 1 currently stocked Common Consumable Loot card, or draw 1 source-matched Loot card. Respect normal stock, copy, stack and Quest Item restrictions.",
    "Friendly Merchants — if trading here is currently permitted, the revealing Hero may gain 1 currently stocked Common Consumable Loot card. Normal copy and stack limits apply.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 1. After the Encounter resolves: Merchant's Wares — choose: draw 1 Equipment Card; draw 2 source-matched Loot cards; or make one currently permitted purchase from available merchant stock now for 25 Gold less than its normal modified price, minimum 0 Gold. This discount creates no token, cannot be saved, and obeys normal trading and stock restrictions. Once clear — A Traveler's Exchange: First Campaign visit: if caravan trading is available, one Hero here may trade 1 eligible Common non-Quest Consumable from their own Inventory for 1 currently stocked Common non-Quest Consumable of equal or lower listed Value. No change is paid. Normal access, stock, copy and stack limits apply.",
    "Trading hub and respite.",
    "Traveling Merchants — Heroes may buy, sell and trade only while this Location has no hostile Enemies and the Quest permits trading. Friendly Faces — once per Quest, the first Hero to spend 1 Action to Interact with the available merchants chooses: gain 1 currently stocked Common Consumable Loot card, or draw 1 source-matched Loot card. Respect normal stock, copy, stack and Quest Item restrictions."
  ],
  [
    "L049",
    "Dormant Gateway — inactive until a Hero spends 1 Action to activate it. Arcane Conduit — once active, a Hero here may spend 1 Action to Teleport to any revealed Ancient Portal. This is Special Movement and does not require adjacency.",
    "Arcane Resonance — The revealing Hero may remove 1 negative Condition or recover 1 Health.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 3. After the Encounter resolves: Forgotten Runes — on this portal's first activation, choose: draw 1 Equipment Card; draw 1 source-matched Loot card and let one Hero here recover 2 Health; or gain 75 Gold. Pay the normal portal activation cost. Once clear — Read the Living Runes: This feature's window opens only after Dormant Gateway has also been activated. One Hero here may inspect up to 3 cards from the top of their own Hero deck and return them on top in any order. The normal activation cost and teleport restrictions remain.",
    "Fast-travel infrastructure for larger maps."
  ]
];
const additionalLocationIds = ['L000','L014','L015','L020','L021','L025','L026','L028','L032','L035','L045','L047','L049'];
function verifyAdditionalLocationSource(changes) {
  assert.deepEqual(changes.map(r=>r[0]), additionalLocationIds);
  assert.ok(changes.every(r=>!expectedLocationPriorityIds.includes(r[0])));
  const projection=changes.map(([id,special,reveal,firstVisit,notes,ongoing=special])=>{
    const row={...locationRows.find(r=>r['Card ID']===id)};
    assert.equal(row['Card ID'],id);
    Object.assign(row,{'Special Rules':special,'Reveal Effect':reveal,'First Visit Effect':firstVisit,'Ongoing Effect':ongoing,'Design Notes':notes});
    return locationColumns.map(c=>norm(row[c]));
  });
  assert.equal(locationHash(projection),'a62b94e11b2ceb6bcec4ad6a08244e30c3c8792af17ac0703cd1d3225482ff5d');
}
verifyAdditionalLocationSource(additionalLocationDelta);
assert.throws(()=>verifyAdditionalLocationSource(additionalLocationDelta.slice(1)));
assert.throws(()=>verifyAdditionalLocationSource([...additionalLocationDelta,additionalLocationDelta[0]]));
const wrongAdditionalLocation=structuredClone(additionalLocationDelta);
wrongAdditionalLocation.find(r=>r[0]==='L047').pop(); // would conflate the two fields
assert.throws(()=>verifyAdditionalLocationSource(wrongAdditionalLocation));
console.log('Source-only: 13 additional complete Location rows checked; three rejection cases. 20 of 236 complete Location rows reconciled; full source migration remains pending.');


const stonebrookEarlyLocationDelta = [
  [
    "L001",
    "None.",
    "Fresh Tracks — Choose 1 Enemy in a connected revealed Location. That Enemy gets −1 Movement until the end of the round.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 1. Arrival — Trailside Bearings: You may draw 1 Hero card, then discard 1 Hero card from your own hand.",
    "Baseline Forest connector; no combat modifiers.",
    "Open Trail — This Location has no inherent ongoing modifier. Apply only its Reveal, Encounter, Search, and Quest effects."
  ],
  [
    "L002",
    "Dense Undergrowth — this Location has Difficult Terrain. Limited Visibility — ranged attacks into/out suffer -1 Attack.",
    "Concealing Brush — The revealing Hero may Hide.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 1. Arrival — An Opening in the Brush: Gain Focused until the end of your next turn or until you leave this Location, whichever comes first. Its normal consumption trigger still applies.",
    "Tactical chokepoint; slows movement and ranged combat."
  ],
  [
    "L003",
    "Open Sightlines — ranged attacks within/into/out gain +1 Attack. No Cover — figures here cannot benefit from Cover.",
    "Quiet Respite — Each Hero here may recover 1 Health.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 1. Once clear — A Moment in the Sun: One Hero here chooses: recover 1 Health, or draw 1 Hero card and then discard 1 Hero card from their own hand.",
    "Four-way hub; opposite of Dense Woods."
  ],
  [
    "L004",
    "Swift Current — this Location has Difficult Terrain. Exposed Crossing — no Cover.",
    "Fresh Water — The revealing Hero may recover 1 Health or remove Poisoned.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 1. Arrival — Wash in the Ford: You may remove Burning or Corroded from yourself. If you remove one, gain Wet until the end of this Round.",
    "Natural chokepoint; slows and exposes."
  ],
  [
    "L005",
    "Crumbling Walls — figures gain Cover vs ranged. Unstable Masonry — first Push/Knockback each round is prevented.",
    "Forgotten Remains — The revealing Hero may immediately Search this Location without spending an Action.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 1. After the Encounter resolves: Forgotten Cache — draw 1 source-matched Loot card; if no eligible Loot card is available, gain 25 Gold instead. Once clear — Read the Fallen Masonry: One Hero here may inspect up to 2 cards from the top of their own Hero deck and return them on top in either order.",
    "First defensive terrain and Search reward."
  ],
  [
    "L006",
    "Quest Trigger (Q001, Q003). High Ground — Ranged Attacks made from this Location gain +1 Attack. Raised Alarm — the first Enemy revealed here each Quest gains Alerted and +1 Movement until the end of the Round. This creates no Quest Alarm Token and does not advance scripted alarms.",
    "Abandoned Supplies — Gain 10 Gold.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 2. After the Encounter resolves: Abandoned Supplies — choose: draw 1 source-matched Loot card, or draw 1 source-matched Consumable Loot card. Arrival — Watch the Signal Line: You may inspect the top card of the active shuffled random Encounter deck without moving it. Never inspect fixed, sealed or scripted cards. This does not prevent or reverse Raised Alarm.",
    "Enemy-controlled structure; alarm pressure.",
    "High Ground — Ranged Attacks made from this Location gain +1 Attack. Raised Alarm — the first Enemy revealed here each Quest gains Alerted and +1 Movement until the end of the Round. This creates no Quest Alarm Token and does not advance scripted alarms."
  ],
  [
    "L007",
    "Temporary Shelter — at the end of their activation here, a Hero may recover 1 Health. Old Fire Pit — the first Hero to Search this Location each Quest gains Inspired until the end of their next turn.",
    "Left-Behind Supplies — Draw 1 source-matched Loot.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 1. After the Encounter resolves: Left Behind — the entering Hero resolves 1 Search card and claims any Loot it grants. This reward does not spend the Location's Search Limit. Once clear — Rekindle the Old Fire: One Hero here may discard 1 Hero card from their own hand to choose: recover 2 Health, or remove Bleeding from themselves.",
    "Respite and story Location; recovery uses Health and the first Search grants a bounded Inspired effect."
  ],
  [
    "L008",
    "Sticky Webs — after the first Hero enters this Location during their turn, that Hero cannot perform another Move Action that turn. Webbed Terrain — Heroes here cannot benefit from effects that grant free Move Actions.",
    "Sticky Webs — The revealing Hero's next Move Action this turn costs 1 additional Action.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 2. After the Encounter resolves: Wrapped Remains — roll 1d6: 1–2 gain nothing; 3–5 draw 1 source-matched Loot card; 6 draw 1 source-matched Loot card and gain 25 Gold. Arrival — A Silk-Wrapped Mask: Gain Venomproof until the end of your next turn or until you leave this Location, whichever comes first. Existing Poisoned and the web movement restrictions remain.",
    "Movement interruption; pairs with Spiders."
  ],
  [
    "L009",
    "Narrow Passage — only one Hero and one Enemy may be engaged in melee here at a time. Stone Cover — defenders gain Cover vs ranged.",
    "Loose Stones — The revealing Hero may choose: suffer 1 Damage or end their movement for this turn.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 2. After the Encounter resolves: Loose Stones — resolve 1 Search card without spending the Location's Search Limit. If no eligible Search card is available, gain 10 Gold instead. Arrival — Brace Between the Rocks: Gain Unstoppable until the end of your next turn or until you leave this Location, whichever comes first. Its normal consumption trigger still applies.",
    "True tactical bottleneck."
  ],
  [
    "L010",
    "Home Territory — Goblins here gain +1 Armor. Battle Ready — the first Goblin revealed here each Quest may immediately Move to one legally connected revealed Location following its normal behavior and movement restrictions. This extra Move does not grant an Attack.",
    "Scattered Supplies — Draw 1 source-matched Loot.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 3. After the Encounter resolves: Loot the Camp — after the Location is clear, draw 2 source-matched Loot cards and gain 50 Gold. Once clear — Sort the Captured Stores: One Hero here may immediately use 1 Common non-Quest Consumable from their own Inventory without spending an Action. Pay all other printed costs and discard it normally.",
    "Major enemy camp; multi-enemy encounter."
  ],
  [
    "L011",
    "Blessed Ground — the first time each Hero enters this Location each Quest, that Hero recovers 2 Health. Ancient Ward — Undead and Demonic Enemies here suffer -1 Attack.",
    "Lingering Blessing — The revealing Hero may recover 2 Health or remove 1 negative Condition.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 1. After the Encounter resolves: Ancient Offering — choose: draw 1 source-matched Loot card; one Hero here draws 1 Hero card; or one Hero here gains Blessed until the end of their next turn. Arrival — A Quiet Vow: Choose: remove Frightened from yourself, or discard 1 Hero card from your own hand to gain Ward until the end of your next turn or until you leave this Location, whichever comes first.",
    "Recovery/foreshadowing site."
  ],
  [
    "L012",
    "Dark Interior — Ranged Attacks made from or targeting this Location have their Range reduced by 1 connection, minimum 0. An effect that ignores Dark or visibility restrictions ignores this penalty. Echoing Sounds — the first Enemy revealed here each Quest gains +1 Attack until the end of the Round.",
    "Sounds Below — Look at 1 unrevealed Cave, Mine, or Underground Location Tile in the Quest Location Pool. Return it unrevealed.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 2. After the Encounter resolves: Into the Darkness — roll 1d6: 1–2 gain nothing; 3–4 resolve 1 Search card without spending the Location's Search Limit; 5–6 draw 1 source-matched Loot card. Arrival — Let Your Eyes Adjust: Choose: gain True Sight until the end of your next turn or until you leave this Location, whichever comes first; or inspect up to 2 cards from the top of your own Hero deck and return them on top in either order.",
    "Wilderness-to-underground transition."
  ]
];
const stonebrookEarlyIds = Array.from({length:12},(_,i)=>'L'+String(i+1).padStart(3,'0'));
function verifyStonebrookEarlyLocationSource(changes) {
  assert.deepEqual(changes.map(r=>r[0]),stonebrookEarlyIds);
  assert.ok(changes.every(r=>!expectedLocationPriorityIds.includes(r[0])&&!additionalLocationIds.includes(r[0])));
  const projection=changes.map(([id,special,reveal,firstVisit,notes,ongoing=special])=>{
    const row={...locationRows.find(r=>r['Card ID']===id)};
    assert.equal(row['Card ID'],id);
    Object.assign(row,{'Special Rules':special,'Reveal Effect':reveal,'First Visit Effect':firstVisit,'Ongoing Effect':ongoing,'Design Notes':notes});
    return locationColumns.map(c=>norm(row[c]));
  });
  assert.equal(locationHash(projection),'8e60419430aee549dbe31b471e6b5381e67ba25a104c7978f0b3cc127956fa48');
}
verifyStonebrookEarlyLocationSource(stonebrookEarlyLocationDelta);
assert.throws(()=>verifyStonebrookEarlyLocationSource(stonebrookEarlyLocationDelta.slice(1)));
assert.throws(()=>verifyStonebrookEarlyLocationSource([...stonebrookEarlyLocationDelta,stonebrookEarlyLocationDelta[0]]));
for (const id of ['L001','L006']) {
  const incorrect=structuredClone(stonebrookEarlyLocationDelta);
  incorrect.find(r=>r[0]===id).pop();
  assert.throws(()=>verifyStonebrookEarlyLocationSource(incorrect));
}
console.log('Source-only: L001–L012 reconstructed against independent workbook fingerprint; four rejection cases. 32 of 236 complete Location rows reconciled; full source migration remains pending.');
// Independently extracted full v10.65 Location projection SHA-256 for eventual complete reconstruction:
// 3ec43b7e1af577effd39a0a66bcbecdfd5314e28d16c232c6de0f8851ffd7c6f
// Not asserted as complete until every remaining row has its source delta.


const stonebrookMidLocationDelta = [
  [
    "L013",
    "Narrow Crossing — only two characters per side may occupy at once. No Escape — figures here cannot voluntarily retreat except through a connected Location.",
    "Safe Crossing — The revealing Hero may immediately Move 1 Location without spending an Action.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 2. After the Encounter resolves: Traveler's Offering — choose: draw 1 source-matched Loot card, or gain 25 Gold. Arrival — Pass a Helping Hand: If not Engaged, you may transfer 1 Common non-Quest Consumable from your own Inventory to another unengaged Hero in an adjacent, connected revealed Location reached through one open legal connection. Alternatively, draw 1 Hero card, then discard 1 from your own hand. No Action is required.",
    "Occupation limit is a special exception specific to this Location."
  ],
  [
    "L016",
    "Refreshing Waters — end of Hero activation here may recover 1 Health. Roaring Falls — no Opportunity Attacks into/out.",
    "Refreshing Mist — Each Hero here may recover 1 Health.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 1. After the Encounter resolves: Hidden Grotto — roll 1d6: 1–2 gain nothing; 3–5 resolve 1 Search card without spending the Location's Search Limit; 6 draw 1 source-matched Loot card and gain 25 Gold. Once clear — Stand in the Spray: One Hero here may remove Burning or Corroded from themselves. If they remove one, they also recover 1 Health, subject to normal recovery restrictions.",
    "Scenic recovery and Search."
  ],
  [
    "L019",
    "Organized Defense — Goblins here gain +1 Attack. Call to Arms — the first time combat begins in this Location each Quest, spawn 1 E001 Goblin Raider here from the available Enemy supply. This is an additional reinforcement, not another Travel Encounter draw.",
    "Battle Plans — The revealing Hero gains +1 Attack against Goblins until the end of the round.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 4. After the Encounter resolves: War Supplies — after the Location is clear, draw 1 Equipment Card and gain 50 Gold. Arrival — Read the Enemy's Intent: Choose: gain Braced until the end of this Round, or discard 1 Hero card from your own hand to remove Marked from yourself. Braced retains its normal trigger and consumption rules.",
    "Late-campaign military staging area."
  ],
  [
    "L022",
    "Nature's Blessing — first Hero ending activation here each round may remove 1 negative Condition from self or ally in Location. Peaceful Sanctuary — enemies cannot be placed here during setup unless Quest directs.",
    "Sanctuary Discovered — The revealing Hero may remove 1 negative Condition.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 1. After the Encounter resolves: Ancient Tree — choose: resolve 1 Search card without spending the Location's Search Limit; one Hero here recovers 2 Health; or one Hero here gains Inspired until the end of their next turn. Once clear — A Leaf-Cup Remedy: One Hero here chooses: remove Poisoned from themselves, or recover 1 Health.",
    "Sanctuary and branching hub."
  ],
  [
    "L023",
    "Locked Cells — this Location cannot be Searched while a hostile Enemy is here. Rescue the Prisoners — follow the Quest's printed prisoner release, Action costs and escort requirements. If no Quest defines prisoners here, they are freed the first time this Location becomes clear. Once per Quest after the prisoners here have been legally freed, choose one: one Hero here gains Inspired until the end of their next turn; distribute 2 Health recovery among non-Defeated Heroes here; or resolve 1 Search card without spending the Location's Search Limit.",
    "Cries for Help — The revealing Hero gains +1 Attack until the end of the round.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 3. After the Encounter resolves: Confiscated Belongings — after the prisoners have been legally freed, choose: draw 1 Equipment Card, or draw 2 source-matched Loot cards. The Quest's prisoner release and escort requirements still apply. Once clear — A Shared Escape Plan: One Hero here may draw 1 Hero card, then discard 1 Hero card from their own hand. This does not free prisoners, open cells or satisfy a Quest objective.",
    "Rescue/story location."
  ],
  [
    "L024",
    "Dark Ritual — at the end of each Round while an Enemy Shaman or Spellcaster is here, place 1 Ritual Token here. When the total reaches 3, spawn 1 E001 Goblin Raider here from the available Enemy supply, then remove those 3 Ritual Tokens. Disrupt Ritual — a Hero here may spend 1 Action to remove 1 Ritual Token. Quest-specific Ritual Tokens and objectives follow their own printed rules.",
    "Unstable Magic — The revealing Hero may remove 1 Ritual Token from this Location, if present.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 4. After the Encounter resolves: Desecrated Altar — after all Ritual Tokens here have been removed, choose: draw 1 Equipment Card; draw 1 source-matched Loot card; or remove 1 Harmful Condition from any non-Defeated Hero. Searching remains prohibited while Ritual Tokens remain. Arrival — Protective Chalk: You may discard 1 Hero card from your own hand to choose: remove Hexed from yourself, or gain Ward until the end of your next turn or until you leave this Location, whichever comes first. Ritual Tokens and Search restrictions are unchanged.",
    "Dynamic objective with time pressure."
  ]
];
const stonebrookMidIds = ['L013','L016','L019','L022','L023','L024'];
function verifyStonebrookMidLocationSource(changes) {
  assert.deepEqual(changes.map(r=>r[0]),stonebrookMidIds);
  assert.ok(changes.every(r=>r.length===5 && !expectedLocationPriorityIds.includes(r[0]) && !additionalLocationIds.includes(r[0]) && !stonebrookEarlyIds.includes(r[0])));
  const projection=changes.map(([id,special,reveal,firstVisit,notes])=>{
    const row={...locationRows.find(r=>r['Card ID']===id)};
    assert.equal(row['Card ID'],id);
    Object.assign(row,{'Special Rules':special,'Reveal Effect':reveal,'First Visit Effect':firstVisit,'Ongoing Effect':special,'Design Notes':notes});
    return locationColumns.map(c=>norm(row[c]));
  });
  assert.equal(locationHash(projection),'05976eb71420fc78b49cb403f75b3acbc2feca5d6df9874a675c0e86adae3a6e');
}
verifyStonebrookMidLocationSource(stonebrookMidLocationDelta);
assert.throws(()=>verifyStonebrookMidLocationSource(stonebrookMidLocationDelta.slice(1)));
assert.throws(()=>verifyStonebrookMidLocationSource([...stonebrookMidLocationDelta,stonebrookMidLocationDelta[0]]));
const wrongRitualDelta=structuredClone(stonebrookMidLocationDelta);
wrongRitualDelta[5][1]=wrongRitualDelta[5][1].replace('reaches 3','reaches 2');
assert.throws(()=>verifyStonebrookMidLocationSource(wrongRitualDelta));
console.log('Source-only: six more complete Location rows match workbook fingerprint; 38 of 236 complete rows reconciled, three rejection cases. Not gameplay certification.');


const stonebrookLateLocationDelta = [
  [
    "L027",
    "Swift Current — a Pushed/Knocked Back figure moves one additional Location if possible. Slippery Stone — this Location has Difficult Terrain.",
    "Cold Water — The revealing Hero may remove 1 negative Condition but cannot perform another free Move this turn.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 3. After the Encounter resolves: Sunken Satchel — roll 1d6: 1–2 gain nothing; 3–4 gain 25 Gold; 5–6 draw 1 source-matched Loot card. Arrival — Keep the River's Chill at Bay: Gain Coldproof until the end of your next turn or until you leave this Location, whichever comes first. Existing Chilled or Frozen is not removed.",
    "Forced-movement hazard."
  ],
  [
    "L030",
    "Web-Choked Passages — the first Hero entering this Location each Round gains Rooted until the start of their next turn. That Hero may spend 1 Action during their turn to remove this Rooted effect by cutting free. From the Shadows — the first Spider revealed here each Quest gains +1 Attack on its first Attack that Round; the bonus then expires.",
    "Web-Choked Passage — The revealing Hero cannot perform a free Move Action this turn.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 4. After the Encounter resolves: Web-Wrapped Victims — roll 1d6: 1–2 gain nothing; 3–4 draw 1 source-matched Loot card; 5–6 draw 1 Equipment Card. Arrival — Tear a Clean Strip: You may discard 1 Hero card from your own hand to remove Poisoned or Bleeding from yourself. This does not remove Rooted or waive the cost to cut free.",
    "Major spider encounter area."
  ],
  [
    "L034",
    "Echoing Sounds — Sound/Command abilities gain +1 range. Disorienting Echoes — first ranged attack against a target here each round suffers -1 Attack.",
    "Distant Echoes — Look at 1 unrevealed Location Tile in the Quest Location Pool. Return it unrevealed.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 3. After the Encounter resolves: Hidden Alcove — roll 1d6: 1–2 gain nothing; 3–4 draw 1 source-matched Loot card; 5–6 draw 1 Equipment Card. Arrival — Listen Between the Echoes: You may inspect up to 2 cards from the top of your own Hero deck and return them on top in either order.",
    "Crossroads; sound interaction."
  ],
  [
    "L036",
    "Well-Stocked Cabin — the first Hero to Search this Location each Quest draws 1 additional source-matched Loot card after resolving that Search. Defensible Position — Heroes here gain Cover against Ranged Attacks.",
    "Hunter's Supplies — Draw 1 source-matched Loot.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 1. After the Encounter resolves: Hunter's Journal — choose: resolve 1 Search card without spending the Location's Search Limit; draw 1 source-matched Loot card; or reveal 1 Location through an open legal connection using the normal Quest Location Stack, placement rules and gates. This reveal costs no Action and does not Move a Hero. Once clear — The Hunter's Lesson: One Hero here may choose 1 Hero card already in their own discard pile and place it on top of their own Hero deck.",
    "Secure waypoint and clue source."
  ],
  [
    "L037",
    "Steep Drop — Pushed/Knocked Back figure here suffers 1 additional Damage. Commanding View — Heroes here gain +1 Range with ranged attacks.",
    "High Ground — The revealing Hero gains +1 Range until the end of the round.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 2. After the Encounter resolves: Eagle's Nest — roll 1d6: 1–2 gain nothing; 3–4 draw 1 source-matched Loot card; 5–6 draw 1 Equipment Card. Arrival — The Old Rope Handhold: Gain Protected until the end of your next turn or until you leave this Location, whichever comes first. Its normal consumption trigger still applies.",
    "Forced movement danger plus ranged advantage."
  ],
  [
    "L038",
    "Deep Mud — this Location has Difficult Terrain. Unstable Ground — Heroes here cannot ignore Difficult Terrain more than once per turn.",
    "Sucking Mud — The revealing Hero's next voluntary Move Action this turn costs 1 additional Action.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 2. After the Encounter resolves: Forgotten Wagon — roll 1d6: 1–2 gain nothing; 3–4 draw 1 source-matched Loot card; 5–6 draw 1 Equipment Card and gain 25 Gold. Arrival — Follow the Reed Markers: Gain Surefooted until the end of your next turn. This does not override Unstable Ground's limit on ignoring Difficult Terrain more than once per turn.",
    "Slows fast builds; ambush terrain."
  ],
  [
    "L039",
    "Ground of Fallen Heroes — the first Hero entering this Location each Round gains Inspired until the end of that Round. Scattered Debris — when a Hero Searches this Location, draw 2 eligible Search cards, choose 1 to resolve, and discard the other without resolving it. This is one Search and uses one unit of the Location's Search Limit.",
    "Remnants of War — The revealing Hero may immediately Search this Location without spending an Action.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 2. After the Encounter resolves: Forgotten Relics — roll 1d6: 1–2 gain 25 Gold; 3–4 draw 1 source-matched Loot card; 5–6 draw 1 Equipment Card. Once clear — Raise the Fallen Standard: One Hero here chooses: remove Shaken from themselves, or gain Inspired until the end of their next turn.",
    "Four-way story hub; the first entrant each Round gains Inspired and Searching offers a two-card choice."
  ],
  [
    "L041",
    "Prepared Defenses — Heroes here gain Cover. Signal Beacon — once per party per Quest, one Hero here may reveal 1 Location through an open legal connection without spending an Action. Use the normal Quest Location Stack, placement rules and gates; this does not Move a Hero.",
    "Scout's Report — Look at 1 unrevealed Location Tile in the Quest Location Pool. Return it unrevealed.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 1. After the Encounter resolves: Abandoned Supplies — choose: draw 1 Equipment Card; draw 1 source-matched Loot card and let one Hero here recover 1 Health; or gain 50 Gold. Once clear — Compare the Patrol Notes: One Hero here may inspect up to 2 cards from the top of the active shuffled random Encounter deck and return them in their original order. Do not resolve them; exclude fixed, sealed and scripted cards.",
    "Recon waypoint and defensive hub."
  ],
  [
    "L042",
    "Territorial Beast — the first Bear or Large Beast revealed here each Quest gains +1 Attack until the end of the Round. Confined Space — Heroes cannot benefit from Flanking here.",
    "Abandoned Pack — Draw 1 source-matched Loot.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 3. After the Encounter resolves: Hidden Cache — after the Location is clear, roll 1d6: 1–2 gain nothing; 3–4 draw 1 source-matched Loot card; 5–6 draw 1 Equipment Card and gain 25 Gold. Arrival — Keep Your Guard Against the Den: You may discard 1 Hero card from your own hand to gain Guarded until the end of your next turn or until you leave this Location, whichever comes first.",
    "Large Beast encounter space."
  ],
  [
    "L043",
    "Dense Fog — ranged attacks may only target current or adjacent Location. Hidden Movement — first Hero entering each activation may Hide if able or gain +1 Armor until start of next turn.",
    "Blanketing Fog — The revealing Hero gains +1 Armor until the start of their next turn.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 2. After the Encounter resolves: Lost Traveler — roll 1d6: 1–2 gain nothing; 3–4 draw 1 source-matched Loot card; 5–6 choose: draw 1 Equipment Card, or gain 50 Gold. Arrival — Find Your Bearings in the Mist: You may place 1 Hero card from your own hand on the bottom of your own Hero deck, then draw 1 Hero card.",
    "Limits range; favors stealth."
  ],
  [
    "L044",
    "Natural Barricade — figures here gain Cover vs ranged. Climb the Trunk — Hero may spend 1 Action; until start next turn gain +1 Range/+1 Attack with ranged attacks.",
    "Natural Vantage — The revealing Hero gains +1 Range until the end of the round.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 1. After the Encounter resolves: Hollow Trunk — roll 1d6: 1–2 gain nothing; 3–4 draw 1 source-matched Loot card; 5–6 choose: draw 1 Equipment Card, or gain 50 Gold. Arrival — Settle Behind the Trunk: Gain Entrenched until the end of your next turn or until you leave this Location, whichever comes first. Its normal removal on voluntary movement still applies.",
    "Cover plus optional ranged perch."
  ],
  [
    "L046",
    "Twisting Paths — first Hero entering this Location each round may immediately perform 1 Move Action without spending an Action; this Move ignores Difficult Terrain. Fey Glamour — first Enemy targeting a Hero here each round suffers -1 Attack.",
    "Twisting Path — The revealing Hero may immediately Move 1 Location without spending an Action.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 2. After the Encounter resolves: Fair Folk's Gift — choose: draw 1 Equipment Card; draw 2 source-matched Loot cards; or remove all Harmful Conditions from one non-Defeated Hero. Arrival — The Silver-Leaf Bargain: You may place 1 Hero card from your own hand on the bottom of your own Hero deck, then draw 2 Hero cards and discard 1 Hero card from your own hand.",
    "Secret mobility hub and Fey foreshadowing."
  ],
  [
    "L048",
    "Concealed Entrance — this Location is not placed during setup unless the Quest or a Search effect discovers it. Natural Sanctuary — at the start of their activation here, a Hero may recover 2 Health.",
    "Hidden Sanctuary — Each Hero here may recover 1 Health.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 1. After the Encounter resolves: Forgotten Treasure — choose: draw 1 Equipment Card; draw 2 source-matched Loot cards; or gain 75 Gold. Once clear — Tend Wounds Behind the Curtain: One Hero here may discard 1 Hero card from their own hand to remove Bleeding and Burning from themselves.",
    "Secret reward Location; beginning an activation here recovers 2 Health under normal recovery limits."
  ],
  [
    "L050",
    "Highest Ground — figures here gain +2 Range with ranged attacks. Dominating Position — first attack by a figure here each round gains +1 Attack.",
    "Dominating View — The revealing Hero gains +1 Attack and +1 Range until the end of the round.",
    "Encounter — Draw 1 Travel Encounter when the first Hero enters this Location. Resolve it at Encounter Level 4. After the Encounter resolves: Ancient Dragon Hoard — choose: draw 1 Legendary Equipment Card (or 1 Equipment Card if no eligible Legendary Equipment remains); draw 2 source-matched Loot cards; or gain 100 Gold. Arrival — Weather the Summit: You may discard 1 Hero card from your own hand to gain Steadfast and Protected until the end of your next turn or until you leave this Location, whichever comes first. Protected retains its normal consumption trigger.",
    "Legendary landmark and future dragon foreshadowing."
  ]
];
const stonebrookLateIds = ['L027','L030','L034','L036','L037','L038','L039','L041','L042','L043','L044','L046','L048','L050'];
function verifyStonebrookLateLocationSource(changes) {
  assert.deepEqual(changes.map(r=>r[0]),stonebrookLateIds);
  const earlier = new Set([...expectedLocationPriorityIds,...additionalLocationIds,...stonebrookEarlyIds,...stonebrookMidIds]);
  assert.ok(changes.every(r=>r.length===5 && !earlier.has(r[0])));
  const projection=changes.map(([id,special,reveal,firstVisit,notes])=>{
    const row={...locationRows.find(r=>r['Card ID']===id)};
    assert.equal(row['Card ID'],id);
    Object.assign(row,{'Special Rules':special,'Reveal Effect':reveal,'First Visit Effect':firstVisit,'Ongoing Effect':special,'Design Notes':notes});
    return locationColumns.map(c=>norm(row[c]));
  });
  assert.equal(locationHash(projection),'4180cc73db458291d63cbe9437df3039bf36894b5c8ca14a296377880e0b72ef');
}
verifyStonebrookLateLocationSource(stonebrookLateLocationDelta);
assert.throws(()=>verifyStonebrookLateLocationSource(stonebrookLateLocationDelta.slice(1)));
assert.throws(()=>verifyStonebrookLateLocationSource([...stonebrookLateLocationDelta,stonebrookLateLocationDelta[0]]));
const wrongSearchLimit=structuredClone(stonebrookLateLocationDelta);
wrongSearchLimit.find(r=>r[0]==='L039')[1]=wrongSearchLimit.find(r=>r[0]==='L039')[1].replace('one unit','two units');
assert.throws(()=>verifyStonebrookLateLocationSource(wrongSearchLimit));
const wrongHoard=structuredClone(stonebrookLateLocationDelta);
wrongHoard.find(r=>r[0]==='L050')[3]=wrongHoard.find(r=>r[0]==='L050')[3].replace('Legendary Equipment','Equipment');
assert.throws(()=>verifyStonebrookLateLocationSource(wrongHoard));
const combinedLocationIds=[...expectedLocationPriorityIds,...additionalLocationIds,...stonebrookEarlyIds,...stonebrookMidIds,...stonebrookLateIds];
assert.equal(combinedLocationIds.length,52);
assert.equal(new Set(combinedLocationIds).size,52);
assert.ok(Array.from({length:51},(_,i)=>'L'+String(i).padStart(3,'0')).every(id=>combinedLocationIds.includes(id)));
console.log('Source-only: fourteen more complete Location rows match the independent workbook fingerprint; L000–L050 and L092 covered (52 of 236); four rejection cases. Not gameplay certification.');


// Losslessly packed independent workbook extract, not runtime data.
// Decode with node:zlib inflateSync; SHA-256 protects the extracted cells and
// the independently calculated full 31-column projection protects reconstruction.
const valewatchSourceBytes = require('node:zlib').inflateSync(Buffer.from(
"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", 'base64'));
assert.equal(crypto.createHash('sha256').update(valewatchSourceBytes).digest('hex'),'1e79a6b8d78390cc0f75d9d649fc7ff85f068e83408ab27dd13b4094e58fce80');
const valewatchLocationDelta=JSON.parse(valewatchSourceBytes.toString('utf8'));
const valewatchLocationIds=Array.from({length:40},(_,i)=>'L'+String(i+51).padStart(3,'0'));
function verifyValewatchLocationSource(changes) {
  assert.deepEqual(changes.map(r=>r[0]),valewatchLocationIds);
  assert.ok(changes.every(r=>r.length===6 && r.every(v=>typeof v==='string') && !combinedLocationIds.includes(r[0])));
  const projection=changes.map(([id,special,reveal,firstVisit,ongoing,notes])=>{
    const row={...locationRows.find(r=>r['Card ID']===id)};
    assert.equal(row['Card ID'],id);
    Object.assign(row,{'Special Rules':special,'Reveal Effect':reveal,'First Visit Effect':firstVisit,'Ongoing Effect':ongoing,'Design Notes':notes});
    return locationColumns.map(c=>norm(row[c]));
  });
  assert.equal(locationHash(projection),'c4fb9584658ad9d00abe6ac591a30335d27ee74b683405cbbdc031bbcbe5689f');
  return projection;
}
verifyValewatchLocationSource(valewatchLocationDelta);
assert.throws(()=>verifyValewatchLocationSource(valewatchLocationDelta.slice(1)));
assert.throws(()=>verifyValewatchLocationSource([...valewatchLocationDelta,valewatchLocationDelta[0]]));
const wrongValewatchLocation=structuredClone(valewatchLocationDelta);
wrongValewatchLocation[0][4]+=' incorrect';
assert.throws(()=>verifyValewatchLocationSource(wrongValewatchLocation));
const combinedValewatchIds=[...combinedLocationIds,...valewatchLocationIds];
assert.equal(combinedValewatchIds.length,92);
assert.equal(new Set(combinedValewatchIds).size,92);
console.log('Source-only: 40 complete Location rows L051–L090 independently reconstructed; 92 of 236 total; three rejection checks. No gameplay certification.');


// Source-only next Location tranche, extracted from the SHA-256-verified v10.65 workbook.
const location106SourceBytes=require('node:zlib').inflateSync(Buffer.from(
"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" +
"3bjA+vV/h3+Szg==",'base64'));
assert.equal(crypto.createHash('sha256').update(location106SourceBytes).digest('hex'),'ea4731854ab47b5d439d2aebf0cead295bed34588c1016b5ce925a1f2a7375f8');
const location106Delta=JSON.parse(location106SourceBytes.toString('utf8'));
const location106Ids=['L091',...Array.from({length:13},(_,i)=>'L'+String(i+93).padStart(3,'0'))];
function verifyLocation106Source(changes) {
  assert.deepEqual(changes.map(r=>r[0]),location106Ids);
  assert.ok(changes.every(r=>r.length===6 && r.every(v=>typeof v==='string') && !combinedValewatchIds.includes(r[0])));
  const projection=changes.map(([id,special,reveal,firstVisit,ongoing,notes])=>{
    const row={...locationRows.find(r=>r['Card ID']===id)};
    assert.equal(row['Card ID'],id);
    Object.assign(row,{'Special Rules':special,'Reveal Effect':reveal,'First Visit Effect':firstVisit,'Ongoing Effect':ongoing,'Design Notes':notes});
    return locationColumns.map(c=>norm(row[c]));
  });
  assert.equal(locationHash(projection),'b71a04e75ea82358a91602bbd6e1bf516723e7b7ff12b7b489a813307f394cb0');
  return projection;
}
verifyLocation106Source(location106Delta);
assert.throws(()=>verifyLocation106Source(location106Delta.slice(1)));
assert.throws(()=>verifyLocation106Source([...location106Delta,location106Delta[0]]));
const wrongLocation106=structuredClone(location106Delta);
wrongLocation106[0][4]+=' incorrect';
assert.throws(()=>verifyLocation106Source(wrongLocation106));
const combined106Ids=[...combinedValewatchIds,...location106Ids];
assert.equal(combined106Ids.length,106);
assert.equal(new Set(combined106Ids).size,106);
assert.ok(Array.from({length:106},(_,i)=>'L'+String(i).padStart(3,'0')).every(id=>combined106Ids.includes(id)));
console.log('Source-only: 14 complete Location rows L091 and L093–L105; 106 of 236 total; three rejection checks. No gameplay certification.');


// L106–L115: exact normalized five-field extract from original verified workbook.
const location116SourceBytes=require('node:zlib').inflateSync(Buffer.from(
"eNrVWMlyHLkR/ZUMXXyYZqubHMkWdaK5iIqgNpJhhWNiDuiq7C6YVUAbhSLVPvkj/IX+Er9MoKoXUaJmYrT4WAuAXF6+fMhffnl0MZ08fTR6dMmtd8ZFOg6r" +
"Npqa/vvv/9AbVzAtOdC7jts4IjOPeDB0zsHTwljX4mHGjue2sFhzFU3sWqo48IhixStqzIrKYO5oSoUJpbx0VNpWH6ZjHPzKOg5Yex0MDpNTX2Bjmk7oha9L" +
"8gFLr7rlsl6N6apgZ4L1dMm3nG08ZxNiG73jjS0WugVd+MDPqeyCdQt6N9l/hvNtS4V3cxuaVqyhV75zUX7Xjf7UUmBTVGLZqSvkGzyWLU+SFy+Dd+0SNtP6" +
"s4l0AYNq+nlMRyHY22zaEZ0bBxecHrQ29JCOK+9bpjNfdC2rk2+Dj1xEPMzxtPJdaLmeEw6wtS5n2WmuX8jxh0ixC05Wpl/wnmo2t5xcvPCFida7Ed1Vtqhg" +
"XYDbDbcEz9s4/p4ZPzWhXm3mLWg2x49+HSkc/4x/jmBHGwUXZz4seO/SRs7pDp7TgVhXdgVrdNQrOrOBH2PjSKVpzIKp7eZz/FmS5JQuka+SZiuajqixzjZd" +
"QxOx6AL4YAXJiwFCbxwnr4sKqXKyTA5Ktsqv+lG8DVx4ie9UfKpjdT9OT9YoHNErbnxY0ZV8BBpb/mfH4rHu1y7NnUO+ubHZ09+HxoNtNF7D+mMpKY0o/c0u" +
"bN0j8TBVzHvJ0VeC3HNZOOAgh1YB4hHBBhGkV8YZ+qucIWVzzh+kGoJvhnIYf3NkXAlA964UH/SYito4qsEqkqSCB8j+Bb++NuIr4nXazDiUzEs1S3egU6Bo" +
"K6VUSeD2pkgRoCAhq5kurqdPn+FLS85HWnFEqQF6GWBcKlYR5hqJ7ICalNiXgACoQ72NfrkBBYnv85wjG5WI8B3HLWuBeX6FZTMfo28eBG5et4nea3/DQgoI" +
"3+nk6RNqOXbLj/H6WoKwScSdq7lNDKxUQwV4NyI4OUg7TOoo5d0HMPSRa+84HNLLucbJ1Fhawp7KwJaR4lLqSCGdXj4IaoAwk9YAzOfpjXcgKzvvNwLQDZqR" +
"RTLoqIZ7DqBHta1GD4A7r/8Iz98INm+WUpsIZ+DaFuRn/wBkYPgOkJ/h1+NKAnfJNWIoplwiuTB6SGhLpdeTYrALqYtkxbvJwUTDo/uOKW0DuN4oOmYe6Q5d" +
"Lc7CqmBLxiahgUmMUixiK2Zec7PUspTuVN/ywFw7vJta0U99HNbpRScLUcKJB7uR4QewDdMTttdWD6CefBmoDyb38a3+fcd2UUW6rFaxag6TwMmfZO1XbPK7" +
"uXx/T6pGfR7CQ4nWXvRRiDYya5R7NXN4z3Nhyrx5byxZ2VpORusa05sutgIFMWmUO6wYC+tEGMaeKAzswPEZK8ly5Qurfr4/nUAxqiWwAW1EDJOXU8Q0hlUP" +
"8OlEJKdH4TrxwzmuWw1MaoraIVJ953pDUJ2U/875d75DJ02ugR9aCNQgZvpQWqAMWgEQlzBV5l/ggXa0JjyckDcR2rYQUltb4OC1LeLaORIgff4TpQA+VKQc" +
"xWhQagqMoO1sXSP66aEKmOYKOIINzQwWXYiuGIjiD1HEqSa8Gn8Jmw7pKAnMugZlu9JEaSyasdyoR6K/VKH0PFr4AKyraBatIFttkeros0JjV6r9XZpFh/6D" +
"7SVfCBzPpRMpa/5/IeVM0o4d9WsHk8AZA7VPpyJnGpaeBaFX3/TcvkAsjSJE5CdK0RRB60iUqUt3knTOuoQXTiobiPGoZmEsDetjCZ1rpav0TjW+hN04EYER" +
"tuQPtk1M/96Hm4RhuPkJlk+p38CwpPYe0s+0qewhMfjkTTEKZNp0Hh6gnKKZ2drGFT39aZS1oh7NPTknodjC2c6ZW29LMwODZhWpwEs0Y7fFSKZMLlMeVWD+" +
"YSV0BtxLqV5JW0G4eKgjt9qoo7XDfRXRac1Cm1o9V5XluuTya/afHwhw1wGGh1ZvXM0Mkdmqjn38cSJFiu3PgmqyPtoJFcdIUQydFiPuZ7AxVb1cH5KC5dQz" +
"72ysYGlGiBLCDqdmIdcmmVbKdcavEuGcJIcEYi8Si38rAfS16F8nCgVQk1ZJ2bcVbiGXPLcx4vDD9VVbAyPSna1S6OcV9TFUxA3ykCKgpYhVDXrALbepC+xI" +
"+tHONGL9ZfxjpH99yjJ4XGEV/FsKfXogkkBmJ5QHOMO8Ik9u0l12a3CT78RaM21ufRvjmhzPKYqoWfogTakyoZl3w3xHyQ0J5kaVWT+TwJ3Mwm3h0SJYvWHc" +
"eyPd37mTJt0YOF29kDNoPeUuNEUODyF1PyP1Wmd+6/vnOh4yCLx5UK/v95025y/dQrbHL9vcq9exdPs9TMoB0UvGbEJ0kCMI43r+l+7YA73q7yWLZPN9KAyg" +
"qWMJF+/drgfuUkQ8lg1njH8gUAw3zau+tz6eQ+nUvGdsSXWm9AHPP4vMMovG9CpLDT/2YG2lt1QDcFYbz1iGqlv9OV0+Uw/ekGbD7aa/j2wLqnw3Ucwltaaa" +
"M339PvLki6lYAm8zT/DvFBVPPiLmXpZfVdDQw4Tab1EzspCZuRfS+xk44nlGzJYoXxPy+MfM8zkk1F6sZPgkk/fFoCQGgD5RZS1fXvOHrv2NI5GDzZFI3saX" +
"PAwXnuabczQ3LMK94FImwd91FnKQ8XevuV82C9mZPR/D3FlIWu4ttB8HtyZQm7tFt5T09z3jIHeKj/hyTG8z46pngtL85xbPbncYQUfc3H674Zyk7Kle0Nca" +
"s2Z8T+rf35PZ3zpB+QwOvmSC0s/LNocnB2l44tTONAokU5Y2c7F3Cy+pGeTxMFb53ERlujFRQT38+j+UBQLU",'base64'));
assert.equal(crypto.createHash('sha256').update(location116SourceBytes).digest('hex'),'bfca44d81cbfa1bf4bb79ec88929a47b9d0f3eef462ced4e8285f3fe4d8982b4');
const location116Delta=JSON.parse(location116SourceBytes.toString('utf8'));
const location116Ids=Array.from({length:10},(_,i)=>'L'+String(i+106).padStart(3,'0'));
function verifyLocation116Source(changes) {
  assert.deepEqual(changes.map(r=>r[0]),location116Ids);
  assert.ok(changes.every(r=>r.length===6 && r.every(v=>typeof v==='string') && !combined106Ids.includes(r[0])));
  const projection=changes.map(([id,special,reveal,firstVisit,ongoing,notes])=>{
    const row={...locationRows.find(r=>r['Card ID']===id)};
    assert.equal(row['Card ID'],id);
    Object.assign(row,{'Special Rules':special,'Reveal Effect':reveal,'First Visit Effect':firstVisit,'Ongoing Effect':ongoing,'Design Notes':notes});
    return locationColumns.map(c=>norm(row[c]));
  });
  assert.equal(locationHash(projection),'c2ac0273b7620c1555c783f3f58aaa22c21486a39c80ac87916fe9b6f907bbf3');
  return projection;
}
verifyLocation116Source(location116Delta);
assert.throws(()=>verifyLocation116Source(location116Delta.slice(1)));
assert.throws(()=>verifyLocation116Source([...location116Delta,location116Delta[0]]));
const wrongLocation116=structuredClone(location116Delta);
wrongLocation116[0][3]+=' incorrect';
assert.throws(()=>verifyLocation116Source(wrongLocation116));
const combined116Ids=[...combined106Ids,...location116Ids];
assert.equal(combined116Ids.length,116);
assert.equal(new Set(combined116Ids).size,116);
assert.ok(Array.from({length:116},(_,i)=>'L'+String(i).padStart(3,'0')).every(id=>combined116Ids.includes(id)));
console.log('Source-only: ten complete Location rows L106–L115; 116 of 236 total; three rejection checks. No gameplay certification.');


// L116–L125: independently extracted from the SHA-256-verified v10.65 workbook.
// Reconcile printed source only, not gameplay certification.
const location126Delta=[["L116","Heartshaft Descent — When Q035 is active, movement through this Location follows Descent rules. Outside Q035, deeper Core Locations remain Gated.","Hot Iron — The revealing Hero's next Attack this round gains +1 Attack. Scenario Reveal — Begin Q035 Descent Track here.","Encounter — No random Encounter during WE012 unless a Quest explicitly calls for one. Arrival — Safety Harness: Choose one Hero here to gain Shielded until the end of their next turn or until they leave this Location, whichever comes first.","Heartshaft Descent — When Q035 is active, movement through this Location follows Descent rules. Outside Q035, deeper Core Locations remain Gated.","WE012 descent gateway."],["L117","Broken Crucibles — Once per Quest, a Hero may spend 1 Action here to gain 1 Common crafting material instead of Searching.","Working Heat — The revealing Hero chooses +1 Attack or +1 Armor until the end of the round. Scenario Reveal — During Q035, may receive Pursuit spawn.","Encounter — No random Travel Encounter during WE012 final descent. Once clear — Unstable Workbench: One Hero here with at least 2 Health may discard 1 Hero card and roll 1d6: on 1–2, they suffer 1 unavoidable damage; on 3–6, they draw 2 Hero cards.","Broken Crucibles — Once per Quest, a Hero may spend 1 Action here to gain 1 Common crafting material instead of Searching.","Final descent attrition tile."],["L118","Core Lift — If LT171 is held, once per Quest a Hero here may spend 1 Action to move themselves and one Hero in their Location to a revealed Heartshaft/Core Location within 2 connections.","Tempered Resolve — The revealing Hero gains +1 Armor until the start of their next turn. Scenario Reveal — During Q035, counts toward the reveal requirement for L122.","Encounter — No random Travel Encounter during WE012 final descent. Arrival — Counterweight Poise: Choose one: remove Dazed from yourself; or gain Focused until the end of your next turn or until you leave this Location, whichever comes first.","Core Lift — If LT171 is held, once per Quest a Hero here may spend 1 Action to move themselves and one Hero in their Location to a revealed Heartshaft/Core Location within 2 connections.","Master Key shortcut payoff."],["L119","Heartstone Pulse — First time each Round a Hero gains Inspired or Guarded here, they recover 1 Health.","Hidden Seam — The revealing Hero may immediately Search this Location without spending an Action. Scenario Reveal — During Q035, may receive Pursuit spawn.","Encounter — No random Travel Encounter during WE012 final descent. Arrival — Heartstone Accord: You may discard 1 Hero card to gain Inspired or Guarded until the end of your next turn or until you leave this Location, whichever comes first.","Heartstone Pulse — First time each Round a Hero gains Inspired or Guarded here, they recover 1 Health.","Pre-finale lore/benefit tile."],["L120","Crucible Span — Costs +1 Action to leave while Instability is 6+. Enemy movement ignores this extra Action cost.","Working Heat — The revealing Hero chooses +1 Attack or +1 Armor until the end of the round. Scenario Reveal — During Q035, may become Unstable from Descent.","Encounter — No random Travel Encounter during WE012 final descent. Arrival — Railside Dressing: You may remove Bleeding or Crippled from yourself.","Crucible Span — Costs +1 Action to leave while Instability is 6+. Enemy movement ignores this extra Action cost.","High-pressure traversal tile."],["L121","Core Threshold — Enemies guarding objectives here reduce the first damage they suffer each Round by 1.","Tempered Resolve — The revealing Hero gains +1 Armor until the start of their next turn. Scenario Reveal — During Q035/Q036, resolve printed guard setup.","Encounter — No random Travel Encounter during WE012 final descent. Arrival — Command Syntax: Choose one: spend 1 Action to draw 1 Hero card; or gain Focused until the end of your next turn or until you leave this Location, whichever comes first.","Core Threshold — Enemies guarding objectives here reduce the first damage they suffer each Round by 1.","Final approach defensive space."],["L122","Core Machinery — Normal random Encounters do not occur during WE012. Quest-specific pursuit/guard rules take precedence.","Hot Iron — The revealing Hero's next Attack this round gains +1 Attack. Scenario Reveal — During Q035, reaching here opens the route toward L123.","Encounter — None during WE012 unless scripted. Arrival — Machinery Cadence: You may gain Shielded or Protected until the end of your next turn or until you leave this Location, whichever comes first.","Core Machinery — During WE012, normal random Encounters do not occur here. Apply all pursuit, guard, and Core objective rules before normal Location effects. Outside WE012, the machinery has no additional ongoing modifier unless a Quest or marker activates it.","Core transition location."],["L123","Last Threshold — While Q035 is active, the Quest cannot complete until all Quest-spawned enemies here are defeated.","Read the Route — Look at the top Location Tile of the active Quest Location Stack; leave it on top or place it on the bottom. Scenario Reveal — During Q035 place the printed final guard. During Q036, this is the approach to L124.","Encounter — None during WE012. Arrival — One Last Breath: You may place up to 2 Hero cards from your hand on the bottom of your Hero deck, then draw the same number of Hero cards.","Last Threshold — While Q035 is active, the Quest cannot complete until all Quest-spawned enemies here are defeated. Normal random Encounters do not trigger here unless Q035 explicitly creates them.","Gauntlet endpoint."],["L124","Mountain Heart — Normal random Encounters never occur here during Q036. Mountain Wards, boss phases, final Instability, and Heart's Choice take precedence over all other effects.","Tempered Resolve — The revealing Hero gains +1 Armor until the start of their next turn. Scenario Reveal — During Q036 place Mountain Wards and E067 setup.","Encounter — None during Q036. Arrival — Pulse of Defiance: You may discard 1 Hero card to draw 1 Hero card and gain Focused until the end of your next turn or until you leave this Location, whichever comes first.","Mountain Heart — During Q036, normal random Encounters do not trigger here. Mountain Wards, boss phases, final Instability effects, and the Heart's Choice are resolved before normal Location effects. Outside Q036, this Location has no additional finale modifier.","Campaign III final arena."],["L125","ELDERGROVE HUB — No normal Travel Encounters. Between Quests use unlocked services and display Blight 0–8.","Hidden Trail — Inspect the top 2 Location Tiles in the active Quest Location Stack and return them in any order. Scenario Reveal — Standalone Campaign IV initializes here at Blight 2.","Encounter — No Encounter. Once clear — Route Sketches: First Campaign visit: while hub services are available, accept 10 Gold for the Party Treasury for sharing your route observations with the city’s scouts.","Safe Hub — Normal random Travel Encounters do not trigger in Eldergrove. Between Quests, while no hostile Enemy is present, Heroes may use all Campaign services currently unlocked at the hub. An active Quest may suspend or replace those services. Track current Blight (0–8) here.","Persistent regional hub."]];
assert.equal(locationHash(location126Delta),'3679b2a7165e051dba03e04634fb5e2bd56b2cf233d13da707986619586f6a8f');
const location126Ids=Array.from({length:10},(_,i)=>'L'+String(i+116).padStart(3,'0'));
function verifyLocation126Source(changes) {
  assert.deepEqual(changes.map(r=>r[0]),location126Ids);
  assert.ok(changes.every(r=>r.length===6 && r.every(v=>typeof v==='string') && !combined116Ids.includes(r[0])));
  const projection=changes.map(([id,special,reveal,firstVisit,ongoing,notes])=>{
    const row={...locationRows.find(r=>r['Card ID']===id)};
    assert.equal(row['Card ID'],id);
    Object.assign(row,{'Special Rules':special,'Reveal Effect':reveal,'First Visit Effect':firstVisit,'Ongoing Effect':ongoing,'Design Notes':notes});
    return locationColumns.map(c=>norm(row[c]));
  });
  assert.equal(locationHash(projection),'e83e931a05a2ebf78446cf00fd780df17f4082db0d86f2c37fbd65351ba3c76d');
  return projection;
}
verifyLocation126Source(location126Delta);
assert.throws(()=>verifyLocation126Source(location126Delta.slice(1)));
assert.throws(()=>verifyLocation126Source([...location126Delta,location126Delta[0]]));
const wrongLocation126=structuredClone(location126Delta);
wrongLocation126[0][3]+=' incorrect';
assert.throws(()=>verifyLocation126Source(wrongLocation126));
const combined126Ids=[...combined116Ids,...location126Ids];
assert.equal(combined126Ids.length,126);
assert.equal(new Set(combined126Ids).size,126);
assert.ok(Array.from({length:126},(_,i)=>'L'+String(i).padStart(3,'0')).every(id=>combined126Ids.includes(id)));
console.log('Source-only: ten complete Location rows L116–L125; 126 of 236 total; three rejection checks. No gameplay certification.');
