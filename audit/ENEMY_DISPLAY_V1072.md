# Enemy display v10.72 — workbook provenance

## Governing source

- Workbook: `Ascendance_v10.59_Command_Bone_Servant.xlsx`, Library version 1, 741,453 bytes.
- SHA-256: `bfbfc744b657a74422c53830d503adf32356d1a7b4701034a4985b9e5d36eb0b`.
- Read directly on 2026-11-29. The workbook was not edited.
- `Enemies!A2:A126`: 125 Enemy IDs, E001–E125.
- `Enemies!E2:E126`: Behavior Profile labels, with 25 distinct labels.
- `Enemies!P2:P126`: individual Enemy Behavior instructions.
- `Enemies!M2:M126`: printed Range descriptions.

## Verified content

All **125/125** individual Behavior strings exactly match the existing `behaviorText` values in `public/workbook-parity-runtime-33628.js`. All **125/125** Range strings exactly match its `rangeText` values. Although that file's header identifies the earlier v10.52 metadata import, these two fields remain identical in the requested v10.59 source. The display can therefore expose the existing per-Enemy descriptions without duplicating their data or inventing a uniform rule for every Enemy sharing a profile label.

| Enemy | Profile cell | Behavior cell | Source behavior |
| --- | --- | --- | --- |
| E001 Goblin Raider | E2 | P2 | Target nearest Hero; move by shortest path; attack nearest; continue advancing. |
| E002 Goblin Archer | E3 | P3 | Target nearest Hero within Range; maintain ranged distance; move only to gain valid target; reposition if engaged. |
| E005 Goblin Shaman | E6 | P6 | Support wounded Goblins; stay behind frontline; use Crude Hex whenever possible. |
| E018 Goblin Chieftain's Bodyguard | E19 | P19 | Remain with War Chief; attack Heroes threatening Leader; return to Leader if separated. |
| E055 Runic Sentry | E56 | P56 | Remain at the nearest Forge/Relay objective; engage Heroes who interact with it; do not chase distant targets. |

Guardian illustrates why the individual instructions matter: the Bodyguard protects its Leader, whereas the Runic Sentry protects a Forge/Relay objective. Aggressive also has different target priorities across individual cards. The profile label alone is not a substitute for column P.

## Related rules and limits

- `System Rules!B5`: Enemies activate during the World Phase after the Hero Phase.
- `System Rules!B6`: Enemy activation proceeds through start, status check, target selection via Behavior Profile, movement, attack, special abilities, then end.
- `System Rules!B3`: movement follows connected revealed Locations; leaving Difficult Terrain costs an Enemy 1 additional Movement; special and forced movement follow their own permissions.
- `System Rules!B11`: the game uses Location connections, not a tactical grid or measured-space movement.
- `Keywords!C13`: Reach is melee targeting beyond the usual current-Location range, as defined by the card.

The workbook does not provide one complete universal target/tie-break definition for every profile label. The panel should retain each Enemy's own instructions and identify them as its printed behavior. This content verification does not certify execution of every printed AI clause. The display change does not alter target selection, movement, combat, or the approved v10.71 concealment, Totem, Bone Servant, and Unyielding Stand rules.

Behavior and Range were the verified fields for this change. Ten separate Ability paragraphs differ from the earlier metadata import (E004, E016, E017, E019, E020, E022, E023, E027, E029, E031); those differences are outside this display-only behavior verification and were not silently used to rewrite gameplay.

## Implemented display

- Location tiles show two compact portrait buttons, small attack-style/range and current-Health markers, and a `+N` button when more enemies are present. The overflow button opens a roster of every living enemy at that Location. No Location-internal scrollbar is used.
- Portrait inspection presents each enemy's printed behavior as readable instructions, with a v10.59 source label and the exact printed attack-reach description. Reach remains classified as melee; mixed attacks and ranged attacks within the current Location retain their distinct classifications.
- Legacy enemy aliases resolve only for display, without changing combat identity. The inspector retains current stats, traits, abilities, and conditions.
- Crowded Hero markers fit within the Location. Inspection supports click, Enter, Space, and Escape; focus survives map rerenders and falls back to a surviving portrait if the overflow button disappears. A new adventure closes the old inspector.
- Both service workers advance to `ascendance-v1072-compact-enemy-behavior`.

## Verification

| Check | Result |
| --- | --- |
| Inline JavaScript syntax | All 94 scripts parsed successfully |
| Service-worker syntax | Passed |
| Party resource and cache integration tests | 12 passed |
| Focused enemy-display browser scenario | 1 passed, no skips or flaky results |
| Persistent PWA cache-upgrade scenario | 1 passed, no skips or flaky results |
| Desktop and mobile visual review | Passed at 1280×900 and 375×812 |
| Whitespace/diff validation | Passed |

The browser scenario covers exact Raider, Archer, and Shaman behavior; Reach, mixed, and current-Location ranged classifications; legacy portraits; the complete overflow roster; keyboard controls; focus after rerenders and enemy removal; crowded four-Hero Locations; new-adventure cleanup; and unchanged game state after inspection. The PWA scenario retains offline, recovery, and unsaved-game checks.

Read-only implementation review also identified pre-existing gaps between some printed AI clauses and current automated behavior, including Goblin Archer repositioning while engaged and several target-priority overrides. This release exposes the source instructions; it does not certify or rewrite the complete enemy AI dispatcher.
