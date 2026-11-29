# Gameplay corrections v10.71 — rules and release checks

- Mordren's Bone Servants are persistent figures with 2 Health, 0 Armor. Each has a stable identity. They engage enemies at their own Location and stop voluntary movement. Ordinary enemies sharing or entering that Location attack a Servant before moving onward; ranged enemies may still attack from a different Location as normally allowed. Printed quest-objective attack priorities (including Villagers and Wagons at their objective) remain unchanged. Servants never attack automatically; existing command and card effects still apply. Damage removes only the defeated piece and its count.
- Unyielding Stand costs 2 Actions (subject to the existing discount), grants Aldric +2 Armor, and every other living Hero sharing his Location +1 Armor. Benefits follow Aldric and expire at the start of his next activation. The normal phase worker can offer the free redirect for any eligible ally; it is not a permanent status token.
- Asha's Spirit Totems are stationary support tokens, not blockers or enemy targets. Place Spirit Totem and Grand Totem create tokens in her current Location; Totem Recall is an explicit, range-checked relocation. Moving Asha or a peer's state update cannot relocate an existing Totem. Existing caps and effects remain, including the temporary Grand Totem allowance.
- The room owns these card transactions and preserves canonical Totem positions, aura state, and existing Bone Health on compatibility snapshots. Legacy Bone placement/sacrifice card paths remain compatibility paths, not fully independent server-authored reducers. Existing Enemy Phase worker resolves attacks using the room seed and validates surviving Bone identities and Health. This does not certify every printed reaction or advanced Hero ability.

## Hidden and Stealth

- Every Hero with Hidden, Stealth, or the legacy Stealthed alias may take an ordinary paid Move while Engaged. A normal Move still costs 1 Action; terrain and hazard surcharges remain. Concealment does not bypass Rooted, Stunned, Frozen, Restrained, Knocked Down, or an effect that has ended movement.
- Enemies cannot select concealed Heroes as direct targets, including Heroes in their own Location. An all-concealed party supplies no legal Hero target. Concealed Heroes also do not hold an Enemy in engagement; Bone Servants still do. Location hazards and other effects that do not select a Hero remain applicable.
- An actual Attack removes both Hidden and Stealth, including the legacy flag and aliased status-duration records. This applies to basic, card, reaction, progression, and objective Attacks even when damage is zero. Eligibility and concealment bonuses are determined first; cancelled target selection does not reveal a Hero.
- Movement and ordinary non-attack cards preserve concealment. Explicit reveal text still applies. Hit and Run, Death from the Shadows, and other effects that explicitly grant concealment after an Attack may grant it anew. Vanish's independent printed protection retains its own duration.
- True Sight ignores Camouflaged; it does not override the approved Hidden/Stealth targeting protection. Unyielding Stand, Interpose, and Last Bastion cannot redirect an Enemy Attack onto concealed Aldric.
- Room Hero commands carry explicit concealment removals. A stale compatibility snapshot cannot restore a cleared flag, and a legitimate postattack Stealth grant survives synchronization and reconnect. The combat-diff protocol does not infer an Attack from arbitrary enemy stat changes.

## Enemy inspection

Each map enemy and the corresponding **Enemies on Map** card shows **Melee** or **Ranged · Range N**, based on its current numeric Range. Click, Enter, or Space opens an inspection panel with current Health, Armor, Attack, Movement, Range, type, Location, behavior, traits, abilities, and conditions. Inspection spends no Actions and does not move the Hero. Escape or the close button dismisses the panel. Crowded tiles keep enemy cards in a scrollable list inside the tile. The panel fits desktop and mobile viewports.

## Regression coverage

- `tests/stealth-v1071-rules.test.cjs`: shared aliases and Hero storage layouts, movement restrictions/costs, targeting, and attack reveal.
- `tests/stealth-v1071-server-rules.test.cjs`: real two-client room commands, stale snapshots, persistence/reconnect, duplicate replay, and separate or same-resolution Stealth regrants.
- `tests/stealth-paths-v1071-rules.test.cjs`: actual progression and Q010 objective Attacks, Crownstorm targeting, C56 immediate Bone attacks, Q052 movement blockers, and concealed Aldric redirects.
- `tests/battlefield-runtime-v1071-rules.test.cjs`: actual delayed card-parity installation followed by canonical Totem placement and Recall, for solo and room dispatch.
- `tests/audit/stealth-v1071.spec.cjs`: actual solo/two-client paid movement, targeting and Enemy Phases, zero-damage Basic Attacks, Backstab, utility cards, reaction Attacks, explicit regrants, and Bone Servant targeting while Heroes are concealed.
- `tests/audit/battlefield-support-v1071.spec.cjs`: solo/two-client Unyielding Stand, Totem placement/movement/save-sync/Recall identity, and Bone Servant interception/damage/removal.
- `tests/audit/enemy-display-v1071.spec.cjs`: actual map/HUD clicks, keyboard access, live enemy details, no gameplay side effects, crowded-tile containment, and mobile panel bounds.
- The v10.71 GitHub workflow runs the focused shared/server rules and browser scenarios, including the existing summons suite, and uploads the browser evidence.

### Executed release checks — 2026-11-29

| Check | Result |
| --- | --- |
| `npm test` simulation suite | 44 passed, 0 failed |
| `npm test` rules/server suite | 979 passed, 0 failed |
| Combined stealth, enemy display, battlefield support, and summons browser suites | 30 passed, 0 failed, 0 skipped, 0 flaky |
| Persistent PWA upgrade / offline recovery, repeated three times | 3 passed; unsaved live game retained |
| Desktop/mobile enemy inspector | Visually checked; keyboard inspection and crowded-tile bounds verified |
| `git diff --check` | Passed |

The browser run used Chromium through `CHROMIUM_PATH`. It included 19 concealment cases, 1 enemy-display case, 6 battlefield-support cases, and 4 existing summon cases. The separate PWA upgrade test's expected cache name was updated to the new release cache; all legacy-cache removal, online/offline asset, cache-pressure navigation, and persistent-profile checks passed unchanged in three repetitions.

The combined checks reproduced two defects and passed after their corrections. First, same-resolution postattack Stealth grants were being cleared when the server retired old condition metadata; flag changes now follow the explicit Hero ledger. Second, the delayed Hero-card parity installer overrode the canonical Totem wrapper. The battlefield runtime now installs only after card parity and the mechanics dispatcher are ready, so Place, Recall, and Grand Totem use the intended authoritative transaction. The previously failing solo Recall identity and multiplayer movement-persistence cases both pass.

### Deployment preflight correction

The wider Encounter CI found that removing absent Stealth materialized unrelated `stealth: false` fields, causing the strict EN061 Blight outcome boundary to reject valid resolutions. Cleanup now preserves the absence of the legacy flag and still writes explicit `false` when an existing flag is cleared. The server's canonical stale-snapshot protection and the strict Blight mutation boundary remain unchanged.

Eight added regressions reproduced the failure before the correction: no-op cleanup across Hero storage layouts and EN061 Severities 1–7. They now pass, and control assertions prove the outcome validator still rejects invented flags. The focused shared-status, two-client concealment, and strict Blight outcome suites pass **86/86**, including same-resolution Stealth regrants and stale-snapshot rejection. Actual Encounter and concealment browser gates are recorded in the PR checks before deployment.

The actual browser gate then exposed a second source of the same mismatch: `HERO_STATE` projected an absent flag as explicit `false` while the canonical room still omitted it. The Hero store now normalizes that default before publication, persistence, and strict outcome validation. Five additional real WebSocket regressions cover old-save snapshot consistency and authored EN061 commands at Severities 1, 3, 5, and 7. The expanded focused suites pass **91/91**, and the previously rejected two-player EN061 browser reproduction now resolves with its authored discard and Herb reward. Existing true flags, attack removals, and postattack grants remain intact; the outcome whitelist was not broadened.

This is validation of the patch branch, not a production deployment or a claim that every printed card and campaign has been manually played through.

The editable Design Bible is maintained separately. Its v4.5 update records these approved v10.71 rule corrections while retaining the v10.59 master-workbook baseline; it does not imply that the master workbook or production game has been deployed.
