# Enemy display v10.73 — original rows, hidden scrollbar

## Requested correction

The user clarified that only the visible scrollbar inside Location tiles was unwanted. The v10.72 portrait-token redesign was not requested. Restore the original enemy-row appearance and use `R` plus the numeric Range for ranged enemies, or `M` for melee.

## Implemented

- Restore v10.71 full-width enemy rows, including names, Health, Attack, Armor, and conditions, together with the original stacked Hero markers.
- Render all living enemies. Hide only the Location list's scrollbar chrome with standard and WebKit CSS; preserve scrolling by wheel, touch, and keyboard. The map scrollbar is unaffected.
- Show `M` for melee, including Reach; show `R0`, `R1`, `R2`, etc. for ranged-capable enemies. Mixed melee/ranged enemies use the applicable `Rn` label and retain their full classification in the tooltip and inspector.
- Retain v10.59 printed behavior, printed attack reach, display-only legacy aliases, and the inspection reset/focus handling from v10.72.
- Remove the circular Location tokens, overflow roster, and their unused helpers/styles.
- Advance both service-worker caches to `ascendance-v1073-location-scrollbar`.

The source provenance remains in `audit/ENEMY_DISPLAY_V1072.md`. This correction changes presentation only; no target-selection, movement, combat, or synchronization rules changed.

## Verification

- All 94 inline JavaScript scripts parse; service-worker syntax and `git diff --check` pass.
- 12/12 party-resource/cache integration tests pass.
- Focused enemy-display browser scenario: 1 passed, no failures/skips/flaky results. It covers restored rows, M/Rn labels, actual wheel and touch scrolling, hidden scrollbar styles, access to every enemy, exact printed behavior, keyboard inspection, focus after refresh/removal, unchanged game state, mobile containment, four-Hero crowding, and new-adventure cleanup.
- Persistent PWA cache upgrade: 1 passed, no failures/skips/flaky results; offline, recovery, and unsaved-game coverage retained.
- Desktop/mobile screenshots reviewed against the preserved v10.71 appearance.
- Independent code review found no release blockers or unintended combat/AI changes.
