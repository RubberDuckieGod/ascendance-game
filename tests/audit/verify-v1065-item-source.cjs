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
